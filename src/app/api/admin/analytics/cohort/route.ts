import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { HttpError } from '@/lib/errors';

export async function GET() {
  try {
    await requireAdmin();

    // 1. Real user cohort data grouped by signup month
    const users = await prisma.users.findMany({
      select: { id: true, role: true, created_at: true },
      orderBy: { created_at: 'asc' }
    });

    const monthCohorts: Record<string, { newUsers: number }> = {};

    users.forEach(u => {
      if (!u.created_at) return;
      const date = new Date(u.created_at);
      const monthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      if (!monthCohorts[monthYear]) {
        monthCohorts[monthYear] = { newUsers: 0 };
      }
      monthCohorts[monthYear].newUsers++;
    });

    // For each cohort month, check how many of those users have activity_log entries
    // in the 30 days AFTER their signup month
    const cohortData = await Promise.all(
      Object.entries(monthCohorts).map(async ([month, stats]) => {
        const [year, mon] = month.split('-').map(Number);
        const cohortStart = new Date(year, mon - 1, 1);
        const cohortEnd = new Date(year, mon, 0, 23, 59, 59); // Last day of that month
        const retentionWindowEnd = new Date(year, mon, 30); // 30 days after month end

        // Get user IDs who signed up in this month
        const cohortUserIds = users
          .filter(u => {
            if (!u.created_at) return false;
            const d = new Date(u.created_at);
            return d >= cohortStart && d <= cohortEnd;
          })
          .map(u => u.id);

        if (cohortUserIds.length === 0) {
          return { month, newUsers: 0, retentionRate: 0 };
        }

        // Count how many of those users had any activity after the cohort month
        const retainedCount = await prisma.activity_log.findMany({
          where: {
            user_id: { in: cohortUserIds },
            created_at: { gt: cohortEnd, lte: retentionWindowEnd }
          },
          select: { user_id: true },
          distinct: ['user_id']
        });

        return {
          month,
          newUsers: stats.newUsers,
          retentionRate: Math.round((retainedCount.length / stats.newUsers) * 100)
        };
      })
    );

    // 2. Real Feature Adoption by Action Type — from actual activity_log data
    const allActivity = await prisma.activity_log.findMany({
      select: { user_id: true, action_type: true },
    });

    // Group by action type and count unique users
    const actionUsers: Record<string, Set<number>> = {};
    allActivity.forEach(log => {
      if (!actionUsers[log.action_type]) actionUsers[log.action_type] = new Set();
      actionUsers[log.action_type].add(log.user_id);
    });

    const totalActiveUsers = new Set(allActivity.map(a => a.user_id)).size || 1;

    const adoptionData = [
      {
        category: 'View Notes',
        users: actionUsers['VIEW_NOTE']?.size || 0,
        percentage: Math.round(((actionUsers['VIEW_NOTE']?.size || 0) / totalActiveUsers) * 100)
      },
      {
        category: 'Watch Videos',
        users: actionUsers['WATCH_VIDEO']?.size || 0,
        percentage: Math.round(((actionUsers['WATCH_VIDEO']?.size || 0) / totalActiveUsers) * 100)
      },
      {
        category: 'Ask Doubts',
        users: actionUsers['ASK_DOUBT']?.size || 0,
        percentage: Math.round(((actionUsers['ASK_DOUBT']?.size || 0) / totalActiveUsers) * 100)
      },
      {
        category: 'Answer Doubts',
        users: actionUsers['ANSWER_DOUBT']?.size || 0,
        percentage: Math.round(((actionUsers['ANSWER_DOUBT']?.size || 0) / totalActiveUsers) * 100)
      },
      {
        category: 'Pomodoro',
        users: actionUsers['POMODORO']?.size || 0,
        percentage: Math.round(((actionUsers['POMODORO']?.size || 0) / totalActiveUsers) * 100)
      },
      {
        category: 'Quizzes',
        users: actionUsers['TAKE_QUIZ']?.size || 0,
        percentage: Math.round(((actionUsers['TAKE_QUIZ']?.size || 0) / totalActiveUsers) * 100)
      },
    ];

    return NextResponse.json({
      status: 'success',
      cohortData,
      adoptionData,
      totalActiveUsers
    });
  } catch (err) {
    if (err instanceof HttpError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error('Cohort Analytics Error:', err);
    return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 });
  }
}
