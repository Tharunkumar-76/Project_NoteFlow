import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { createSession } from '@/lib/auth';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import { securityLog } from '@/lib/security-logger';
import { validateString, validationError } from '@/lib/validators';

export async function POST(request: Request) {
  const ip = getClientIp(request);

  try {
    const limiter = await rateLimit(`login:${ip}`, 30, 15 * 60 * 1000);
    if (!limiter.allowed) {
      securityLog.rateLimitHit(ip, '/api/auth/login');
      return NextResponse.json(
        { error: 'Too many login attempts. Try again later.', retryAfterMs: limiter.retryAfterMs },
        { status: 429, headers: { 'Retry-After': String(Math.ceil(limiter.retryAfterMs / 1000)) } }
      );
    }

    const body = await request.json();

    const userIdV = validateString(body.user_id, 'User ID', { minLength: 1, maxLength: 50, sanitize: false });
    if (!userIdV.valid) return validationError(userIdV.error!);

    const passwordV = validateString(body.password, 'Password', { minLength: 1, maxLength: 128, sanitize: false });
    if (!passwordV.valid) return validationError(passwordV.error!);

    const user_id = userIdV.value;
    const password = passwordV.value;

    // Find the user in the database
    const user = await prisma.users.findUnique({
      where: { user_id },
    });

    if (!user) {
      securityLog.loginFailure(ip, user_id, 'User not found');
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    const use_grace = body.use_grace === true;

    // Check account suspension
    if (user.is_suspended) {
      if (user.suspended_until && new Date() < new Date(user.suspended_until)) {
        securityLog.loginFailure(ip, user_id, 'Account suspended by admin');
        return NextResponse.json(
          {
            error: 'ACCOUNT_SUSPENDED',
            isSuspended: true,
            suspendedUntil: user.suspended_until,
            suspensionReason: (user as any).suspension_reason || 'Violation of community guidelines'
          },
          { status: 403 } // Forbidden
        );
      } else if (user.suspended_until && new Date() >= new Date(user.suspended_until)) {
        // Auto-lift expired suspension
        await prisma.users.update({
          where: { id: user.id },
          data: { is_suspended: false, suspended_until: null, suspension_reason: null } as any
        });
        user.is_suspended = false;
        user.suspended_until = null;
        (user as any).suspension_reason = null;
      }
    }

    // Check account lockout
    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      const isLongLock = (user.login_attempts || 0) >= 9;

      if (isLongLock) {
        securityLog.loginFailure(ip, user_id, 'Account locked for 60 minutes');
        const retryAfterMs = new Date(user.locked_until).getTime() - Date.now();
        return NextResponse.json(
          { error: 'Account temporarily locked for 1 hour.', retryAfterMs, isLongLock: true },
          { status: 423 }
        );
      }

      // If attempts is >= 6, they have already bypassed the 15m lock.
      // If attempts == 5 and they pass use_grace, we allow bypass.
      const isGracePeriodActive = (user.login_attempts || 0) >= 5 && use_grace;
      const isAlreadyInGrace = (user.login_attempts || 0) >= 6;

      if (!isAlreadyInGrace && !isGracePeriodActive) {
        securityLog.loginFailure(ip, user_id, 'Account is locked (15 mins)');
        const retryAfterMs = new Date(user.locked_until).getTime() - Date.now();
        return NextResponse.json(
          { error: 'Account temporarily locked. Try again later.', retryAfterMs, isShortLock: true },
          { status: 423 }
        );
      }
      // Allowed to proceed with grace attempts.
    }

    // Verify the password
    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
      let attempts = (user.login_attempts || 0) + 1;
      let willTempLock = false;
      let lockedUntil = null;
      let isLongLock = false;

      if (attempts === 5) {
        willTempLock = true;
        lockedUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 mins
      } else if (attempts >= 9) {
        willTempLock = true;
        lockedUntil = new Date(Date.now() + 60 * 60 * 1000); // 60 mins
        isLongLock = true;
        attempts = 9; // cap at 9 to maintain state
      }

      await prisma.users.update({
        where: { id: user.id },
        data: {
          login_attempts: attempts,
          locked_until: lockedUntil || user.locked_until
        }
      });

      if (willTempLock) {
        securityLog.accountLockout(ip, user_id);
        return NextResponse.json(
          {
            error: isLongLock ? 'Account locked for 1 hour due to too many failed attempts.' : 'Account temporarily locked due to too many failed attempts.',
            retryAfterMs: isLongLock ? 60 * 60 * 1000 : 15 * 60 * 1000,
            isLongLock,
            isShortLock: !isLongLock
          },
          { status: 423 }
        );
      } else {
        const remaining = attempts < 5 ? 5 - attempts : 9 - attempts;
        securityLog.loginFailure(ip, user_id, `Wrong password (attempt ${attempts})`);
        return NextResponse.json(
          {
            error: 'Invalid credentials',
            attemptsRemaining: remaining
          },
          { status: 401 }
        );
      }
    }

    // Successful login - reset attempts
    await prisma.users.update({
      where: { id: user.id },
      data: {
        login_attempts: 0,
        locked_until: null,
        last_login_at: new Date()
      }
    });

    // Create the session JWT cookie (returns raw token for mobile)
    const token = await createSession({
      id: user.id,
      user_id: user.user_id,
      role: user.role,
      name: user.name,
      avatar_url: user.avatar_url,
      reputation_points: user.reputation_points ?? undefined,
    });

    securityLog.loginSuccess(ip, user.user_id);

    return NextResponse.json({
      success: true,
      message: 'Logged in successfully',
      token, // JWT for mobile clients
      user: {
        id: user.id,
        user_id: user.user_id,
        role: user.role,
        name: user.name,
        avatar_url: user.avatar_url,
      }
    });
  } catch (error) {
    securityLog.apiError(ip, '/api/auth/login', 'POST', 500, String(error));
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
