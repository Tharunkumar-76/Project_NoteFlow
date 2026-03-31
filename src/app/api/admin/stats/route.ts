import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { HttpError } from '@/lib/errors';

export async function GET() {
  try {
    await requireAdmin();

    const [totalUsers, totalNotes, totalDoubts, totalIdeas, totalEvents, totalEnrollments, recentActivity, topUsers] = await Promise.all([
      prisma.users.count(),
      prisma.notes.count(),
      prisma.doubts.count(),
      prisma.ideas.count(),
      prisma.events.count(),
      prisma.enrollments.count(),
      prisma.activity_log.findMany({
        take: 8,
        orderBy: { created_at: 'desc' },
        include: { users: { select: { name: true, role: true } } }
      }),
      prisma.users.findMany({
        take: 5,
        orderBy: { reputation_points: 'desc' },
        where: { role: { not: 'ADMIN' } },
        select: { id: true, name: true, reputation_points: true, role: true }
      })
    ]);

    // Build real weekly activity chart from the last 7 days of activity_log
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentLogs = await prisma.activity_log.findMany({
      where: { created_at: { gte: sevenDaysAgo } },
      select: { action_type: true, created_at: true }
    });

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dailyBuckets: Record<string, { active: number, content: number }> = {};

    // Initialize last 7 days
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = dayNames[d.getDay()];
      dailyBuckets[key] = { active: 0, content: 0 };
    }

    recentLogs.forEach(log => {
      if (!log.created_at) return;
      const key = dayNames[new Date(log.created_at).getDay()];
      if (!dailyBuckets[key]) return;
      
      dailyBuckets[key].active++;
      // Content-creation actions
      if (['ASK_DOUBT', 'ANSWER_DOUBT'].includes(log.action_type)) {
        dailyBuckets[key].content++;
      }
    });

    const activityChartData = Object.entries(dailyBuckets).map(([name, data]) => ({
      name,
      active: data.active,
      content: data.content
    }));

    // Real content distribution from actual database counts
    const contentDistribution = [
      { name: 'Notes', value: totalNotes, color: '#8b5cf6' },
      { name: 'Doubts', value: totalDoubts, color: '#f59e0b' },
      { name: 'Ideas', value: totalIdeas, color: '#10b981' },
      { name: 'Events', value: totalEvents, color: '#3b82f6' },
    ];

    // Real role distribution
    const studentCount = await prisma.users.count({ where: { role: 'STUDENT' } });
    const teacherCount = await prisma.users.count({ where: { role: 'TEACHER' } });
    const adminCount = await prisma.users.count({ where: { role: 'ADMIN' } });

    const roleDistribution = [
      { name: 'Students', value: studentCount, color: '#3b82f6' },
      { name: 'Teachers', value: teacherCount, color: '#8b5cf6' },
      { name: 'Admins', value: adminCount, color: '#ef4444' },
    ];

    return NextResponse.json({
      success: true,
      stats: {
        totalUsers,
        totalNotes,
        totalDoubts,
        totalIdeas,
        totalEvents,
        totalEnrollments
      },
      activityChartData,
      contentDistribution,
      roleDistribution,
      recentActivity,
      topUsers
    });

  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Admin Stats Error:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
