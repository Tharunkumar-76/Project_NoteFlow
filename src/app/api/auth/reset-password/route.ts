import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { validatePassword } from '@/lib/auth';
import { getClientIp, rateLimitByTier, createRateLimitResponse } from '@/lib/rate-limit';
import { securityLog } from '@/lib/security-logger';
import { validateString, validationError } from '@/lib/validators';

export async function POST(request: Request) {
  const ip = getClientIp(request);

  try {
    // Rate limit: 5 requests per 15 minutes per IP
    const limiter = await rateLimitByTier('reset-password', ip, 'AUTH');
    if (!limiter.allowed) {
      securityLog.rateLimitHit(ip, '/api/auth/reset-password');
      return createRateLimitResponse(limiter.retryAfterMs, 'Too many password reset attempts. Try again later.');
    }

    const body = await request.json();

    const userIdV = validateString(body.user_id, 'User ID', { minLength: 1, maxLength: 50, sanitize: false });
    if (!userIdV.valid) return validationError(userIdV.error!);

    const tokenV = validateString(body.token, 'Token', { minLength: 1, maxLength: 256, sanitize: false });
    if (!tokenV.valid) return validationError(tokenV.error!);

    const newPwV = validateString(body.new_password, 'New password', { minLength: 1, maxLength: 128, sanitize: false });
    if (!newPwV.valid) return validationError(newPwV.error!);

    const user_id = userIdV.value;
    const token = tokenV.value;
    const new_password = newPwV.value;

    const user = await prisma.users.findUnique({
      where: { user_id },
    });

    if (!user || !user.password_reset_token || !user.password_reset_expires) {
      return NextResponse.json({ error: 'Invalid or expired reset token' }, { status: 400 });
    }

    if (new Date() > new Date(user.password_reset_expires)) {
      return NextResponse.json({ error: 'Reset token has expired' }, { status: 400 });
    }

    const tokenValid = await bcrypt.compare(token, user.password_reset_token);
    if (!tokenValid) {
      return NextResponse.json({ error: 'Invalid reset token' }, { status: 400 });
    }

    const validation = validatePassword(new_password);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.message }, { status: 400 });
    }

    const new_password_hash = await bcrypt.hash(new_password, 12);

    await prisma.users.update({
      where: { id: user.id },
      data: {
        password_hash: new_password_hash,
        password_reset_token: null,
        password_reset_expires: null,
        login_attempts: 0,
        locked_until: null,
      }
    });

    return NextResponse.json({ success: true, message: 'Password has been reset successfully' });
  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
