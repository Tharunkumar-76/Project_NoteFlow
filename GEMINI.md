# NoteFlow Project: GEMINI.md

This document provides a comprehensive overview of the NoteFlow project, designed to serve as an instructional context for team members and future contributors.

## Project Overview

NoteFlow is a specialized academic platform for Vel Tech, built using the Next.js framework with TypeScript. The application features distinct user-facing interfaces, including public marketing pages, authenticated dashboards for students and faculty, and a comprehensive admin panel.

### Key Features:
- **Core Functionality:** The platform includes modules for managing notes, resolving doubts, sharing educational videos, organizing events, and planning academic activities.
- **Advanced Capabilities:** NoteFlow integrates with Hugging Face for RAG (Retrieval-Augmented Generation) and other AI-assisted workflows, enhancing its educational tools.
- **Analytics and Monitoring:** The application uses PostHog for product analytics and Sentry for error monitoring and performance tracking.

### Technical Stack:
- **Frontend:** Next.js (App Router) and React 19 with Tailwind CSS for styling.
- **Backend:** Node.js with Prisma ORM for database interactions with a MySQL database.
- **Database:** MySQL, managed via Prisma for schema migrations and queries.
- **DevOps:** The project is configured for standalone output in non-Windows environments and includes detailed security headers for protection against common web vulnerabilities.

## Building and Running

To get the NoteFlow application running locally, follow these steps:

1. **Environment Setup:**
   - Copy the `.env.example` file to `.env.local`.
   - Populate `.env.local` with the necessary secrets, including `DATABASE_URL` and `JWT_SECRET`.

2. **Database Initialization:**
   - Sync the database schema with the Prisma definition by running:
     ```bash
     npm run db:init
     ```
   - Optionally, seed the database with initial data:
     ```bash
     npm run db:seed
     ```

3. **Running the Application:**
   - Start the development server:
     ```bash
     npm run dev
     ```
   - The application will be accessible at `http://localhost:3000`.

### Available Scripts:
- `npm run dev`: Starts the Next.js development server.
- `npm run build`: Creates a production build of the application.
- `npm run start`: Starts the production server.
- `npm run lint`: Runs ESLint to check for code quality issues.
- `npm run typecheck`: Runs the TypeScript compiler to check for type errors.
- `npm run check`: A consolidated script that runs `lint`, `typecheck`, and `build`.

## Development Conventions

### Codebase Structure:
- `src/app`: Contains all the routes, layouts, and API handlers for the application.
- `src/components`: Home to shared UI elements and feature-specific components.
- `src/lib`: Includes modules for authentication, database helpers, validation logic, and other server-side utilities.
- `prisma/schema.prisma`: The definitive source of truth for the application's database schema.
- `docs/`: Product and deployment-related documentation.
- `scripts/`: One-off scripts for maintenance and administrative tasks.

### Testing:
- The repository does not currently have a formal automated test suite.
- Ad-hoc database checks are available in the `test-db*.ts` files at the root of the project.

## Key Files

- **`package.json`**: Defines the project's dependencies, scripts, and metadata.
- **`next.config.ts`**: Configures the Next.js application, including security headers, server actions, and build settings.
- **`prisma/schema.prisma`**: The central schema definition for the Prisma ORM.
- **`src/lib/auth.ts`**: Contains the authentication logic for the application.
- **`src/lib/db.ts`**: Manages the database connection and query execution.
- **`src/app/layout.tsx`**: The main layout component for the application.

This `GEMINI.md` file should provide a solid foundation for understanding the NoteFlow project. For more detailed information, refer to the `docs/` directory and the source code.
