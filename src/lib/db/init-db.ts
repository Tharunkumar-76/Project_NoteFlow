import path from 'path';
import { spawnSync } from 'child_process';
import dotenv from 'dotenv';

dotenv.config({ path: path.join(process.cwd(), '.env.local') });
dotenv.config({ path: path.join(process.cwd(), '.env') });

function runPrismaDbPush(): void {
  const command = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const result = spawnSync(command, ['prisma', 'db', 'push'], {
    stdio: 'inherit',
    cwd: process.cwd(),
    env: process.env,
  });

  if (result.status !== 0) {
    throw new Error(`prisma db push failed with exit code ${result.status ?? 'unknown'}`);
  }
}

function initDatabase(): void {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('db:init uses prisma db push and is only intended for local development. Use `npm run db:deploy` in production.');
  }

  console.log('Syncing local development schema from prisma/schema.prisma...');

  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is required before running db:init.');
  }

  runPrismaDbPush();
  console.log('Development database schema sync completed.');
}

try {
  initDatabase();
} catch (error) {
  console.error('Database initialization failed:', error);
  process.exit(1);
}
