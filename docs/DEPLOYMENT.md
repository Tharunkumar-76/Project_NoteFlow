# NoteFlow Secure Deployment Guide

This document covers the minimum production setup for NoteFlow.

## 1. Environment Variables

1. Copy `.env.example` to `.env.local`, or configure the same values in your hosting platform.
2. Set real values for every required secret.
3. Generate a strong JWT secret:

```bash
openssl rand -base64 64
```

4. Never commit `.env`, `.env.local`, or any file containing real credentials.

The application validates required environment variables during server startup, so missing or placeholder secrets fail fast.

## 2. Database Schema

Use Prisma as the schema authority.

```bash
npm run db:init
```

`db:init` pushes `prisma/schema.prisma` to the configured database and regenerates the Prisma client. Do not maintain a separate hand-edited SQL schema snapshot.

## 3. Enforce HTTPS

In production, the middleware redirects HTTP traffic to HTTPS when `x-forwarded-proto` is set by your proxy or platform.

- Vercel: HTTPS is automatic.
- Reverse proxies such as Nginx, Caddy, or Cloudflare: ensure they forward `x-forwarded-proto: https`.

If you run a custom server, terminate TLS at the load balancer or reverse proxy.

## 4. Restrict Database Access

Bind MySQL to private interfaces only and block public access to port `3306`.

Example MySQL config:

```ini
[mysqld]
bind-address = 127.0.0.1
```

For production database URLs, require SSL when your provider supports it:

```text
mysql://user:password@host:3306/noteflow?ssl-mode=REQUIRED
```

## 5. Security Headers

The middleware injects these headers:

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), browsing-topics=()`
- `Content-Security-Policy` in production
- `Strict-Transport-Security` in production

`X-Powered-By` is also disabled in `next.config.ts`.

## 6. Rate Limiting

API rate limiting is backed by shared database state so limits remain consistent across multiple app instances. The edge middleware no longer relies on per-instance in-memory request counters.

## 7. Security Logging

Security-sensitive events are logged as structured JSON to `stderr`, including login failures, lockouts, rate-limit hits, and server-side API errors.

Route `stderr` to your log aggregation platform and alert on repeated auth failures, lockouts, and suspicious activity.

## 8. Pre-Deployment Checklist

- [ ] Required environment variables are set
- [ ] `JWT_SECRET` is strong and not a placeholder
- [ ] Database access is private and SSL-enabled where applicable
- [ ] HTTPS is enforced by the platform or proxy
- [ ] `npm run db:init` has been run against the target environment
- [ ] Centralized log collection is enabled
