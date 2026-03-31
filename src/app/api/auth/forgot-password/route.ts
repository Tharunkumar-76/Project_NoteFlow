import { NextResponse } from 'next/server';
import crypto from 'crypto';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { getClientIp, rateLimitByTier, createRateLimitResponse } from '@/lib/rate-limit';
import { securityLog } from '@/lib/security-logger';
import { validateString, validationError } from '@/lib/validators';

export async function POST(request: Request) {
  const ip = getClientIp(request);

  try {
    // Rate limit: 3 requests per 15 minutes per IP
    const limiter = await rateLimitByTier('forgot-password', ip, 'AUTH_STRICT');
    if (!limiter.allowed) {
      securityLog.rateLimitHit(ip, '/api/auth/forgot-password');
      return createRateLimitResponse(limiter.retryAfterMs, 'Too many password reset requests. Try again later.');
    }

    const body = await request.json();

    const userIdV = validateString(body.user_id, 'User ID', { minLength: 1, maxLength: 50, sanitize: false });
    if (!userIdV.valid) return validationError(userIdV.error!);

    const user_id = userIdV.value;

    const user = await prisma.users.findUnique({
      where: { user_id },
    });

    if (!user) {
      // Return success even if user doesn't exist to prevent enumeration
      return NextResponse.json({ success: true, message: 'If an account exists, a password reset instruction has been generated.' });
    }

    // Generate secure token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = await bcrypt.hash(resetToken, 10);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await prisma.users.update({
      where: { id: user.id },
      data: {
        password_reset_token: tokenHash,
        password_reset_expires: expiresAt
      }
    });

    // In production this token must be delivered by email or another trusted out-of-band channel.
    if (process.env.NODE_ENV !== 'production') {
      console.info(`[PASSWORD RESET DEV ONLY] Token for ${user_id}: ${resetToken}`);
    }

    return NextResponse.json({
      success: true,
      message: 'If an account exists, a password reset instruction has been generated.',
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
