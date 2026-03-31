import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { HttpError } from '@/lib/errors';
import prisma from '@/lib/prisma';
import { users_role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { logAdminAction } from '../audit/route';
import { validateString, validateEnum, validateId, validateInt, validateOptionalString, validateArray, validationError } from '@/lib/validators';

export async function GET() {
  try {
    await requireAdmin();
    
    const users = await prisma.users.findMany({
      orderBy: { created_at: 'desc' },
      select: {
        id: true, user_id: true, email: true, name: true, role: true, department: true, reputation_points: true, created_at: true, current_streak: true,
        activity_log: {
          take: 5,
          orderBy: { created_at: 'desc' },
          select: { id: true, action_type: true, created_at: true }
        }
      }
    });
    return NextResponse.json({ success: true, users });
  } catch (error: unknown) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error(error);
    return NextResponse.json({ error: 'Server error fetching users' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();

    // Validate id
    const idV = validateId(body.id, 'User ID');
    if (!idV.valid) return validationError(idV.error!);

    // Validate role against allowlist
    const VALID_ROLES = ['STUDENT', 'TEACHER', 'ADMIN'] as const;
    const roleV = validateEnum(body.role, 'Role', VALID_ROLES);
    if (!roleV.valid) return validationError(roleV.error!);

    // Validate reputation_points as integer
    const repV = validateInt(body.reputation_points, 'Reputation points', { min: 0 });
    if (!repV.valid) return validationError(repV.error!);

    await prisma.users.update({
      where: { id: idV.value },
      data: { role: roleV.value, reputation_points: repV.value }
    });

    await logAdminAction(admin.id, 'UPDATED_USER', `Updated User ID: ${idV.value}, Role: ${roleV.value}, Rep: ${repV.value}`);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: 'Server error updating user' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json();

    // Validate required fields
    const userIdV = validateString(body.user_id, 'User ID', {
      minLength: 3, maxLength: 50, sanitize: false,
      pattern: /^[a-zA-Z0-9_]+$/, patternMessage: 'User ID must contain only letters, numbers, and underscores',
    });
    if (!userIdV.valid) return validationError(userIdV.error!);

    const nameV = validateString(body.name, 'Name', { minLength: 2, maxLength: 100 });
    if (!nameV.valid) return validationError(nameV.error!);

    const passwordV = validateString(body.password, 'Password', { minLength: 1, maxLength: 128, sanitize: false });
    if (!passwordV.valid) return validationError(passwordV.error!);

    const VALID_ROLES = ['STUDENT', 'TEACHER', 'ADMIN'] as const;
    const roleV = validateEnum(body.role, 'Role', VALID_ROLES);
    if (!roleV.valid) return validationError(roleV.error!);

    const deptV = validateOptionalString(body.department, 'Department', { maxLength: 100 });
    if (!deptV.valid) return validationError(deptV.error!);

    const user_id = userIdV.value;
    const name = nameV.value;
    const password = passwordV.value;
    const role = roleV.value as users_role;
    const email = body.email || null;
    const department = deptV.value;

    const existing = await prisma.users.findFirst({
      where: { OR: [{ user_id }, { email: email || '' }] }
    });
    
    if (existing) {
      return NextResponse.json({ error: 'User ID or Email already exists' }, { status: 400 });
    }

    const hash = await bcrypt.hash(password, 12);
    
    await prisma.users.create({
      data: {
        user_id,
        email: email || null,
        password_hash: hash,
        name,
        role,
        department: department || null
      }
    });

    await logAdminAction(admin.id, 'CREATED_USER', `Created new user: ${email || user_id} as ${role}`);

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Error creating user:', error);
    return NextResponse.json({ error: 'Server error creating user' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    
    const body = await req.json();

    // Validate ids as array of integers
    const idsV = validateArray<number>(body.ids, 'User IDs', {
      maxLength: 100,
      itemValidator: (item) => typeof item === 'number' && Number.isFinite(item) && item > 0,
    });
    if (!idsV.valid) return validationError(idsV.error!);
    const ids = idsV.value;

    await prisma.users.deleteMany({
      where: {
        id: { in: ids }
      }
    });

    await logAdminAction(admin.id, 'DELETED_USERS', `Deleted ${ids.length} users (IDs: ${ids.join(', ')})`);

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Failed to delete users:', error);
    return NextResponse.json({ error: 'Failed to delete users' }, { status: 500 });
  }
}
