import { NextResponse } from 'next/server';
import { getSession, validatePassword } from '@/lib/auth';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import { securityLog } from '@/lib/security-logger';
import { validateString, validationError } from '@/lib/validators';

export async function POST(request: Request) {
  const ip = getClientIp(request);
  
  try {
    const session = await getSession();
    if (!session?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const limiter = await rateLimit(`change_password:${session.id}`, 5, 15 * 60 * 1000);
    if (!limiter.allowed) {
      securityLog.rateLimitHit(ip, '/api/users/change-password');
      return NextResponse.json({ error: 'Too many requests. Try again later.' }, { status: 429 });
    }

    const body = await request.json();

    const currentPwV = validateString(body.currentPassword, 'Current Password', { minLength: 1, sanitize: false });
    if (!currentPwV.valid) return validationError(currentPwV.error!);

    const newPwV = validateString(body.newPassword, 'New Password', { minLength: 8, sanitize: false });
    if (!newPwV.valid) return validationError(newPwV.error!);
    
    const pwValidation = validatePassword(newPwV.value);
    if (!pwValidation.valid) return validationError(pwValidation.message!);

    const currentPassword = currentPwV.value;
    const newPassword = newPwV.value;

    const user = await prisma.users.findUnique({
      where: { id: session.id }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const isValid = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isValid) {
      securityLog.loginFailure(ip, user.user_id, 'Invalid current password during password change');
      return NextResponse.json({ error: 'Incorrect current password' }, { status: 401 });
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 12);

    await prisma.users.update({
      where: { id: session.id },
      data: { password_hash: hashedNewPassword }
    });

    console.info(`[SECURITY] Password changed successfully for user ${session.id.toString()} from IP ${ip}`);

    return NextResponse.json({ success: true, message: 'Password updated successfully, don\'t forget to save your password!' });
  } catch (error) {
    securityLog.apiError(ip, '/api/users/change-password', 'POST', 500, String(error));
    console.error('Change password error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
