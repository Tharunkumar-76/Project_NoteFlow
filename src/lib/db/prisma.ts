import { PrismaClient } from '@prisma/client';
import { env } from '@/lib/env';

const prismaClientSingleton = () => {
  return new PrismaClient({
    // In development, log queries for debugging.
    // In production, only log errors and warnings.
    log:
      env.NODE_ENV === 'production'
        ? ['error', 'warn']
        : ['query', 'error', 'warn'],
  });
};

declare global {
  var prismaGlobal3: undefined | ReturnType<typeof prismaClientSingleton>;
}

const prisma = globalThis.prismaGlobal3 ?? prismaClientSingleton();

export default prisma;

if (env.NODE_ENV !== 'production') globalThis.prismaGlobal3 = prisma;
