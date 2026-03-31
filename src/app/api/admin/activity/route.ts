import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { HttpError } from '@/lib/errors';

export async function GET() {
  try {
    const user = await requireAdmin();

    const logs = await prisma.activity_log.findMany({
      take: 200,
      orderBy: { created_at: 'desc' },
      include: {
        users: {
          select: { name: true, email: true, role: true }
        }
      }
    });

    return NextResponse.json({ logs });
  } catch (error) {
    if (error instanceof HttpError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error('Failed to fetch activity logs:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
