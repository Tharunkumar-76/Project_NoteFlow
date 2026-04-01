import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { rateLimit, getClientIp, createRateLimitResponse, RATE_LIMIT_TIERS, type RateLimitTierName } from '@/lib/rate-limit';
import { securityLog } from '@/lib/security-logger';

interface GuardOptions {
  /** Rate limit tier to apply. Defaults to 'WRITE'. */
  tier?: RateLimitTierName;
  /** Whether authentication is required. Defaults to true. */
  requireAuth?: boolean;
  /** Custom rate limit key prefix. Defaults to the request pathname. */
  keyPrefix?: string;
}

interface GuardResultBlocked {
  blocked: true;
  response: NextResponse;
  session: null;
  ip: string;
}

interface GuardResultAllowed {
  blocked: false;
  response: null;
  session: { id: number; user_id: string; role: string; name: string; [key: string]: unknown };
  ip: string;
}

interface GuardResultAllowedNoAuth {
  blocked: false;
  response: null;
  session: null;
  ip: string;
}

type GuardResult = GuardResultBlocked | GuardResultAllowed | GuardResultAllowedNoAuth;

/**
 * Reusable API route guard combining authentication and rate limiting.
 *
 * @example
 * ```ts
 * const guard = await apiGuard(request, { tier: 'WRITE' });
 * if (guard.blocked) return guard.response;
 * // guard.session is guaranteed to exist
 * ```
 */
export async function apiGuard(
  request: Request,
  options: GuardOptions = {}
): Promise<GuardResult> {
  const { tier = 'WRITE', requireAuth = true, keyPrefix } = options;
  const ip = getClientIp(request);
  const path = new URL(request.url).pathname;
  const prefix = keyPrefix || path;

  // 1. Check authentication if required
  if (requireAuth) {
    const session = await getSession();
    if (!session) {
      return {
        blocked: true,
        response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
        session: null,
        ip,
      };
    }

    // 2. Rate limit by user ID for authenticated endpoints
    const tierConfig = RATE_LIMIT_TIERS[tier];
    const limiter = await rateLimit(`${prefix}:user:${session.id}`, tierConfig.maxAttempts, tierConfig.windowMs);

    if (!limiter.allowed) {
      securityLog.rateLimitHit(ip, path);
      return {
        blocked: true,
        response: createRateLimitResponse(limiter.retryAfterMs),
        session: null,
        ip,
      };
    }

    return {
      blocked: false,
      response: null,
      session: session as GuardResultAllowed['session'],
      ip,
    };
  }

  // Unauthenticated endpoint: rate limit by IP
  const tierConfig = RATE_LIMIT_TIERS[tier];
  const limiter = await rateLimit(`${prefix}:ip:${ip}`, tierConfig.maxAttempts, tierConfig.windowMs);

  if (!limiter.allowed) {
    securityLog.rateLimitHit(ip, path);
    return {
      blocked: true,
      response: createRateLimitResponse(limiter.retryAfterMs),
      session: null,
      ip,
    };
  }

  return {
    blocked: false,
    response: null,
    session: null,
    ip,
  };
}
