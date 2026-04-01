import { createHash } from 'crypto';
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
let lastCleanupAt = 0;

export interface RateLimitTierConfig {
  maxAttempts: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
}

export const RATE_LIMIT_TIERS = {
  AUTH: { maxAttempts: 15, windowMs: 15 * 60 * 1000 } as RateLimitTierConfig,
  AUTH_STRICT: { maxAttempts: 10, windowMs: 15 * 60 * 1000 } as RateLimitTierConfig,
  AI_GENERATION: { maxAttempts: 30, windowMs: 60 * 1000 } as RateLimitTierConfig,
  WRITE: { maxAttempts: 60, windowMs: 60 * 1000 } as RateLimitTierConfig,
  UPLOAD: { maxAttempts: 15, windowMs: 15 * 60 * 1000 } as RateLimitTierConfig,
  READ: { maxAttempts: 200, windowMs: 60 * 1000 } as RateLimitTierConfig,
  ADMIN_AI: { maxAttempts: 30, windowMs: 60 * 1000 } as RateLimitTierConfig,
} as const;

export type RateLimitTierName = keyof typeof RATE_LIMIT_TIERS;

function getWindowStart(now: number, windowMs: number): number {
  return Math.floor(now / windowMs) * windowMs;
}

function getKeyHash(key: string, windowStart: number, windowMs: number): string {
  return createHash('sha256')
    .update(`${key}:${windowStart}:${windowMs}`)
    .digest('hex');
}

async function cleanupExpiredWindows(now: number): Promise<void> {
  if (now - lastCleanupAt < CLEANUP_INTERVAL_MS) {
    return;
  }

  lastCleanupAt = now;

  try {
    await prisma.rate_limit_windows.deleteMany({
      where: {
        expires_at: {
          lt: new Date(now),
        },
      },
    });
  } catch (error) {
    console.error('Rate limit cleanup failed:', error);
  }
}

export async function rateLimit(key: string, maxAttempts: number, windowMs: number): Promise<RateLimitResult> {
  const now = Date.now();
  const windowStart = getWindowStart(now, windowMs);
  const windowEndsAt = windowStart + windowMs;
  const keyHash = getKeyHash(key, windowStart, windowMs);

  await cleanupExpiredWindows(now);

  const record = await prisma.rate_limit_windows.upsert({
    where: { key_hash: keyHash },
    create: {
      key_hash: keyHash,
      limiter_key: key.slice(0, 191),
      count: 1,
      window_started_at: new Date(windowStart),
      expires_at: new Date(windowEndsAt),
    },
    update: {
      count: { increment: 1 },
      expires_at: new Date(windowEndsAt),
    },
    select: {
      count: true,
    },
  });

  const allowed = record.count <= maxAttempts;

  return {
    allowed,
    remaining: Math.max(0, maxAttempts - record.count),
    retryAfterMs: allowed ? 0 : Math.max(0, windowEndsAt - now),
  };
}

export async function rateLimitByTier(
  prefix: string,
  identifier: string,
  tier: RateLimitTierName
): Promise<RateLimitResult> {
  const config = RATE_LIMIT_TIERS[tier];
  return rateLimit(`${prefix}:${identifier}`, config.maxAttempts, config.windowMs);
}

export function getClientIp(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
}

export function createRateLimitResponse(
  retryAfterMs: number,
  message = 'Too many requests. Please try again later.'
): NextResponse {
  const retryAfterSeconds = Math.ceil(retryAfterMs / 1000);

  return NextResponse.json(
    { error: message },
    {
      status: 429,
      headers: {
        'Retry-After': String(retryAfterSeconds),
        'X-RateLimit-Remaining': '0',
      },
    }
  );
}
