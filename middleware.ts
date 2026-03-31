import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Default CORS components
const DEFAULT_CORS = {
  methods: 'GET, POST, PUT, DELETE, OPTIONS',
  headers: 'Content-Type, Authorization',
  maxAge: '86400',
};

export function middleware(request: NextRequest) {
  const origin = request.headers.get('origin');

  // Read allowlist from env (comma-separated). REQUIRED in production.
  const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',').map(s => s.trim());
  const allowCredentials = process.env.ALLOW_CREDENTIALS === 'true';

  const corsAllowOrigin = (() => {
    // Production: origin is required and must be in allowlist
    if (process.env.NODE_ENV === 'production') {
      if (!origin || !allowedOrigins?.includes(origin)) {
        return undefined; // Deny request
      }
      return origin;
    }

    // Development: allow localhost for local development
    if (!origin) return undefined;
    if (allowedOrigins && allowedOrigins.length > 0) {
      // If allowlist is configured, use it even in dev
      return allowedOrigins.includes(origin) ? origin : undefined;
    }
    // Default dev behavior: allow localhost only
    return origin.includes('localhost') ? origin : undefined;
  })();

  const corsHeaders: Record<string, string> = {};
  if (corsAllowOrigin) {
    corsHeaders['Access-Control-Allow-Origin'] = corsAllowOrigin;
    if (allowCredentials) corsHeaders['Access-Control-Allow-Credentials'] = 'true';
    corsHeaders['Access-Control-Allow-Methods'] = DEFAULT_CORS.methods;
    corsHeaders['Access-Control-Allow-Headers'] = DEFAULT_CORS.headers;
    corsHeaders['Access-Control-Max-Age'] = DEFAULT_CORS.maxAge;
    corsHeaders['Vary'] = 'Origin';
  }

  // Handle preflight
  if (request.method === 'OPTIONS') {
    return new NextResponse(null, { status: 204, headers: corsHeaders });
  }

  const response = NextResponse.next();
  Object.entries(corsHeaders).forEach(([key, value]) => response.headers.set(key, value));
  return response;
}

export const config = {
  matcher: '/api/:path*',
};
