import 'server-only';

import prisma from '@/lib/prisma';

export async function getUserById(id: number) {
  if (!id) return null;

  return prisma.users.findUnique({
    where: { id },
  });
}
