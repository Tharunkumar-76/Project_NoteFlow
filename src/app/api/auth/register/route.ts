import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { createSession, validatePassword } from '@/lib/auth';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import { securityLog } from '@/lib/security-logger';
import { validateString, validateEnum, validateOptionalString, validationError } from '@/lib/validators';

export async function POST(request: Request) {
  const ip = getClientIp(request);

  try {
    const limiter = await rateLimit(`register:${ip}`, 3, 15 * 60 * 1000);
    if (!limiter.allowed) {
      securityLog.rateLimitHit(ip, '/api/auth/register');
      return NextResponse.json({ error: 'Too many registration attempts. Try again later.' }, { status: 429 });
    }

    const body = await request.json();

    // Validate user_id: alphanumeric + underscores, 3-50 chars
    const userIdV = validateString(body.user_id, 'User ID', {
      minLength: 3, maxLength: 50, sanitize: false,
      pattern: /^[a-zA-Z0-9_]+$/, patternMessage: 'User ID must contain only letters, numbers, and underscores',
    });
    if (!userIdV.valid) return validationError(userIdV.error!);

    // Validate password (presence check, then auth lib validates strength)
    const passwordV = validateString(body.password, 'Password', { minLength: 1, maxLength: 128, sanitize: false });
    if (!passwordV.valid) return validationError(passwordV.error!);

    const pwValidation = validatePassword(passwordV.value);
    if (!pwValidation.valid) return validationError(pwValidation.message!);

    // Validate name: 2-100 chars, sanitized
    const nameV = validateString(body.name, 'Name', { minLength: 2, maxLength: 100 });
    if (!nameV.valid) return validationError(nameV.error!);

    // Validate role against strict allowlist
    const roleV = validateEnum(body.role, 'Role', ['STUDENT', 'TEACHER'] as const);
    if (!roleV.valid) return validationError(roleV.error!);

    // Validate optional department
    const deptV = validateOptionalString(body.department, 'Department', { maxLength: 100 });
    if (!deptV.valid) return validationError(deptV.error!);

    const user_id = userIdV.value;
    const password = passwordV.value;
    const name = nameV.value;
    const role = roleV.value;
    const department = deptV.value;

    // Check if user exists
    const existing = await prisma.users.findUnique({
      where: { user_id },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'User ID already registered' },
        { status: 409 }
      );
    }

    const password_hash = await bcrypt.hash(password, 12);
    const email = `${user_id.toLowerCase()}@veltech.edu.in`;

    // Create the user
    const newUser = await prisma.users.create({
      data: {
        user_id,
        email,
        password_hash,
        name,
        role,
        department: department || null,
        reputation_points: 0,
        avatar_url: null,
        email_verified: false,
      },
    });

    // Create the session JWT cookie
    await createSession({
      id: newUser.id,
      user_id: newUser.user_id,
      role: newUser.role,
      name: newUser.name,
    });

    securityLog.register(ip, newUser.user_id);

    return NextResponse.json({
      success: true,
      message: 'Registered successfully',
      user: {
        id: newUser.id,
        user_id: newUser.user_id,
        email: newUser.email,
        name: newUser.name,
        role: newUser.role,
        department: newUser.department,
        reputation_points: newUser.reputation_points,
        avatar_url: newUser.avatar_url,
      }
    });
  } catch (error) {
    securityLog.apiError(ip, '/api/auth/register', 'POST', 500, String(error));
    console.error('Register error:', error);
    return NextResponse.json(
      { error: 'Registration failed' },
      { status: 500 }
    );
  }
}
