# NoteFlow

NoteFlow is a Vel Tech-focused academic platform built with Next.js, TypeScript, Prisma, and MySQL. The app includes public marketing pages, authenticated student and faculty dashboards, an admin surface, and API flows for notes, doubts, videos, events, trails, planner features, analytics, and moderation.

## Stack

- Next.js App Router
- React 19
- TypeScript
- Prisma + MySQL
- Tailwind CSS
- PostHog + Sentry
- Hugging Face integrations for RAG and AI-assisted workflows

## Project Layout

- `src/app`: routes, layouts, and API handlers
- `src/components`: shared UI and feature components
- `src/lib`: auth, database helpers, validation, rate limiting, and server utilities
- `prisma/schema.prisma`: canonical application schema
- `docs/`: product and deployment documentation
- `scripts/`: one-off maintenance scripts

## Setup

1. Copy `.env.example` to `.env.local`.
2. Fill in the required secrets, especially `DATABASE_URL` and `JWT_SECRET`.
3. Sync the database schema:

```bash
npm run db:init
```

4. Optionally seed local data:

```bash
npm run db:seed
```

5. Start the app:

```bash
npm run dev
```

The app will be available at `http://localhost:3000`.

## Scripts

- `npm run dev`: start the Next.js dev server
- `npm run build`: production build
- `npm run start`: start the production server
- `npm run lint`: run ESLint
- `npm run db:init`: push the Prisma schema to the configured database
- `npm run db:seed`: seed users and enrollments from the local Excel input file

## Notes

- `prisma/schema.prisma` is the schema source of truth.
- The legacy `query(sql, params)` helper now uses parameterized MySQL queries instead of Prisma raw-string execution.
- There is no formal automated test suite in the repo yet; the root `test-db*.ts` files are ad hoc database checks.
