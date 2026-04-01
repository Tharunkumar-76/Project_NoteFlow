import * as jose from 'jose';
import { cookies, headers } from 'next/headers';
import { env } from '@/lib/env';
import { HttpError } from '@/lib/errors';

const SECRET_KEY = env.JWT_SECRET;
const encodedSecret = new TextEncoder().encode(SECRET_KEY);

const SESSION_EXPIRY_HOURS = env.SESSION_EXPIRY_HOURS;

export type SessionPayload = {
  id: number;
  user_id: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN';
  name: string;
  reputation_points?: number;
  avatar_url?: string | null;
  department?: string | null;
};

export async function encrypt(payload: SessionPayload) {
  return new jose.SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_EXPIRY_HOURS}h`)
    .sign(encodedSecret);
}

export async function decrypt(session: string | undefined = '') {
  try {
    const { payload } = await jose.jwtVerify(session, encodedSecret, {
      algorithms: ['HS256'],
    });
    return payload as SessionPayload;
  } catch {
    return null;
  }
}

export async function createSession(user: SessionPayload) {
  const expiresAt = new Date(Date.now() + SESSION_EXPIRY_HOURS * 60 * 60 * 1000);
  const session = await encrypt(user);

  (await cookies()).set('session', session, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    expires: expiresAt,
    sameSite: 'lax',
    path: '/',
  });

  return session; // Return raw JWT for mobile clients
}

export async function getSession() {
  // 1. Try cookie-based session (web)
  const sessionToken = (await cookies()).get('session')?.value;
  if (sessionToken) return await decrypt(sessionToken);

  // 2. Fallback to Authorization: Bearer header (mobile)
  const authHeader = (await headers()).get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    return await decrypt(token);
  }

  return null;
}

export async function deleteSession() {
  (await cookies()).delete('session');
}

export function validatePassword(password: string): { valid: boolean; message: string } {
  if (password.length < 8) return { valid: false, message: 'Password must be at least 8 characters long.' };
  if (!/[A-Z]/.test(password)) return { valid: false, message: 'Password must contain at least one uppercase letter (A-Z).' };
  if (!/[a-z]/.test(password)) return { valid: false, message: 'Password must contain at least one lowercase letter (a-z).' };
  if (!/[0-9]/.test(password)) return { valid: false, message: 'Password must contain at least one number (0-9).' };
  // Optionally check for special characters
  // if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) return { valid: false, message: 'Password must contain at least one special character.' };
  
  return { valid: true, message: '' };
}

export async function requireAdmin() {
  const session = await getSession();
  if (!session || session.role !== 'ADMIN') {
    throw new HttpError(401, 'Unauthorized');
  }
  return session;
}

export function requireRole(userRole: string | undefined, ...allowedRoles: string[]) {
  if (!userRole) return false;
  return allowedRoles.includes(userRole);
}
