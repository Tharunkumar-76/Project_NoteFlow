import mysql, { type Pool, type ResultSetHeader } from 'mysql2/promise';
import { env } from '@/lib/env';

function buildPoolConfig() {
  const databaseUrl = new URL(env.DATABASE_URL);
  const sslMode = databaseUrl.searchParams.get('ssl-mode')?.toUpperCase();

  if (databaseUrl.protocol !== 'mysql:') {
    throw new Error(`Unsupported DATABASE_URL protocol: ${databaseUrl.protocol}`);
  }

  return {
    host: databaseUrl.hostname,
    port: databaseUrl.port ? Number.parseInt(databaseUrl.port, 10) : 3306,
    user: decodeURIComponent(databaseUrl.username),
    password: decodeURIComponent(databaseUrl.password),
    database: databaseUrl.pathname.replace(/^\//, ''),
    ssl: sslMode === 'REQUIRED' ? {} : undefined,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    supportBigNumbers: true,
    bigNumberStrings: false,
  };
}

declare global {
  var mysqlPoolGlobal: Pool | undefined;
}

const pool = globalThis.mysqlPoolGlobal ?? mysql.createPool(buildPoolConfig());

if (env.NODE_ENV !== 'production') {
  globalThis.mysqlPoolGlobal = pool;
}

function isResultSetHeader(value: unknown): value is ResultSetHeader {
  return typeof value === 'object' && value !== null && 'affectedRows' in value && 'insertId' in value;
}

export async function query<T = unknown>(sql: string, params: unknown[] = []): Promise<T> {
  const [result] = await pool.query(sql, params);

  if (isResultSetHeader(result) && sql.trim().toUpperCase().startsWith('INSERT')) {
    return { insertId: Number(result.insertId) } as T;
  }

  return result as T;
}

export default pool;
