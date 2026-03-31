import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const isWindows = process.platform === 'win32';

const nextConfig: NextConfig = {
  // Remove the X-Powered-By header to avoid leaking framework info
  poweredByHeader: false,
  reactStrictMode: true,
  ...(isWindows ? {} : { output: 'standalone' }),

  serverExternalPackages: ['officeparser'],
  experimental: {
    serverActions: {
      bodySizeLimit: '50mb',
    },
  },

  // Defense-in-depth: security headers applied at the config level as well.
  // These complement the headers set in middleware.ts.
  async headers() {
    return [
      {
        // CORS headers for API routes (mobile app access).
        // In production, set the `ALLOWED_ORIGIN` env var to the allowed origin
        // (e.g. https://app.example.com). THIS IS REQUIRED - no fallback to '*'.
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: process.env.ALLOWED_ORIGIN || '' },
          { key: 'Access-Control-Allow-Methods', value: 'GET, POST, PUT, DELETE, OPTIONS' },
          { key: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization' },
          { key: 'Access-Control-Max-Age', value: '86400' },
          { key: 'Vary', value: 'Origin' },
        ],
      },
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()',
          },
        ],
      },
    ];
  },
};

const sentryBuildEnabled = Boolean(process.env.SENTRY_AUTH_TOKEN)
  && Boolean(process.env.SENTRY_ORG)
  && Boolean(process.env.SENTRY_PROJECT);

export default sentryBuildEnabled
  ? withSentryConfig(nextConfig, {
      silent: !process.env.CI,
      org: process.env.SENTRY_ORG!,
      project: process.env.SENTRY_PROJECT!,
      authToken: process.env.SENTRY_AUTH_TOKEN,
      widenClientFileUpload: true,
    })
  : nextConfig;
