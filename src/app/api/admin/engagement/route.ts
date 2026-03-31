import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { HttpError } from '@/lib/errors';

export async function GET() {
  try {
    await requireAdmin();

    // Top 10 subjects by total content (notes + doubts + videos)
    const subjects = await prisma.subjects.findMany({
      select: {
        id: true,
        name: true,
        course_code: true,
        department: true,
        _count: {
          select: {
            notes: true,
            doubts: true,
            videos: true,
            enrollments: true,
          }
        }
      },
      orderBy: { notes: { _count: 'desc' } },
      take: 10,
    });

    const topSubjects = subjects.map(s => ({
      name: `${s.course_code} - ${s.name}`,
      department: s.department,
      notes: s._count.notes,
      doubts: s._count.doubts,
      videos: s._count.videos,
      enrolled: s._count.enrollments,
      total: s._count.notes + s._count.doubts + s._count.videos,
    })).sort((a, b) => b.total - a.total);

    // Top 10 most active users by activity_log count
    const activeUsers = await prisma.activity_log.groupBy({
      by: ['user_id'],
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 10,
    });

    const userIds = activeUsers.map(u => u.user_id);
    const userDetails = await prisma.users.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, role: true, reputation_points: true, department: true },
    });

    const userMap = new Map(userDetails.map(u => [u.id, u]));
    const topUsers = activeUsers.map((u, i) => ({
      rank: i + 1,
      name: userMap.get(u.user_id)?.name || 'Unknown',
      role: userMap.get(u.user_id)?.role || 'STUDENT',
      department: userMap.get(u.user_id)?.department || '—',
      reputation: userMap.get(u.user_id)?.reputation_points || 0,
      actions: u._count.id,
    }));

    // Platform engagement overview
    const [totalUsers, totalNotes, totalDoubts, totalBookmarks, totalActivity] = await Promise.all([
      prisma.users.count({ where: { role: { not: 'ADMIN' } } }),
      prisma.notes.count(),
      prisma.doubts.count(),
      prisma.bookmarks.count(),
      prisma.activity_log.count(),
    ]);

    return NextResponse.json({
      topSubjects,
      topUsers,
      overview: {
        avgNotesPerUser: totalUsers > 0 ? (totalNotes / totalUsers).toFixed(1) : '0',
        avgDoubtsPerUser: totalUsers > 0 ? (totalDoubts / totalUsers).toFixed(1) : '0',
        avgBookmarksPerUser: totalUsers > 0 ? (totalBookmarks / totalUsers).toFixed(1) : '0',
        avgActionsPerUser: totalUsers > 0 ? (totalActivity / totalUsers).toFixed(1) : '0',
        totalUsers,
      }
    });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Engagement API Error:', error);
    return NextResponse.json({ error: 'Failed to fetch engagement data' }, { status: 500 });
  }
}
