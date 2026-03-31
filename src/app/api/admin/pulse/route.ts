import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { HttpError } from '@/lib/errors';

export async function GET(request: Request) {
  try {
    await requireAdmin();

    const { searchParams } = new URL(request.url);
    const filter = searchParams.get('filter'); // e.g. VIEW_NOTE, ASK_DOUBT, etc.

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const where: any = {};
    if (filter && filter !== 'ALL') {
      where.action_type = filter;
    }

    // Fetch latest 50 activity entries (real data)
    const feed = await prisma.activity_log.findMany({
      where,
      take: 50,
      orderBy: { created_at: 'desc' },
      include: {
        users: { select: { name: true, role: true, user_id: true } }
      }
    });

    // Today's aggregated stats (real data)
    const [activeToday, contentToday, answersToday, doubtsToday] = await Promise.all([
      prisma.activity_log.groupBy({
        by: ['user_id'],
        where: { created_at: { gte: todayStart } },
      }).then(r => r.length),
      prisma.activity_log.count({
        where: { created_at: { gte: todayStart }, action_type: 'VIEW_NOTE' }
      }),
      prisma.activity_log.count({
        where: { created_at: { gte: todayStart }, action_type: 'ANSWER_DOUBT' }
      }),
      prisma.activity_log.count({
        where: { created_at: { gte: todayStart }, action_type: 'ASK_DOUBT' }
      }),
    ]);

    return NextResponse.json({
      feed,
      stats: {
        activeToday,
        contentToday,
        answersToday,
        doubtsToday,
      }
    });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Pulse API Error:', error);
    return NextResponse.json({ error: 'Failed to fetch pulse data' }, { status: 500 });
  }
}
