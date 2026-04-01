const REQUIRED_VARS = ['DATABASE_URL', 'JWT_SECRET'] as const;

const INSECURE_PLACEHOLDERS = [
  'CHANGE_ME',
  'CHANGE_ME_TO_A_STRONG_RANDOM_SECRET',
  'noteflow-super-secret-key-change-me',
] as const;

function isPlaceholder(value: string): boolean {
  return INSECURE_PLACEHOLDERS.some((placeholder) => value.includes(placeholder));
}

function getRequiredEnv(name: (typeof REQUIRED_VARS)[number]): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. Copy .env.example to .env.local and fill in the real values.`
    );
  }
  return value;
}

function validateEnv(): void {
  const missing: string[] = [];
  const insecure: string[] = [];

  for (const key of REQUIRED_VARS) {
    const value = process.env[key]?.trim();
    if (!value) {
      missing.push(key);
      continue;
    }

    if (isPlaceholder(value)) {
      insecure.push(key);
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}. Copy .env.example to .env.local and provide real values.`
    );
  }

  if (process.env.NODE_ENV === 'production' && insecure.length > 0) {
    throw new Error(
      `Refusing to start in production with placeholder secrets: ${insecure.join(', ')}.`
    );
  }
}

validateEnv();

export const env = {
  DATABASE_URL: getRequiredEnv('DATABASE_URL'),
  JWT_SECRET: getRequiredEnv('JWT_SECRET'),
  HF_API_TOKEN: process.env.HF_API_TOKEN?.trim() || '',
  NODE_ENV: process.env.NODE_ENV?.trim() || 'development',
  APP_URL: process.env.NEXT_PUBLIC_APP_URL?.trim() || 'http://localhost:3000',
  SESSION_EXPIRY_HOURS: Number.parseInt(process.env.SESSION_EXPIRY_HOURS || '24', 10),
} as const;
