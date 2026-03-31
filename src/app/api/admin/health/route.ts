import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { HttpError } from '@/lib/errors';

export async function GET() {
  try {
    await requireAdmin();

    // Run all count queries in parallel for performance
    const [
      users,
      subjects,
      notes,
      doubts,
      events,
      enrollments,
      activityLogs,
      connections,
      ideas,
      bookmarks,
      notifications,
      polls
    ] = await Promise.all([
      prisma.users.count(),
      prisma.subjects.count(),
      prisma.notes.count(),
      prisma.doubts.count(),
      prisma.events.count(),
      prisma.enrollments.count(),
      prisma.activity_log.count(),
      prisma.subject_connections.count(),
      prisma.ideas.count(),
      prisma.bookmarks.count(),
      prisma.notifications.count(),
      prisma.polls.count()
    ]);

    // Real API health check based on env vars
    const hfStatus = process.env.HF_API_TOKEN ? 'OPERATIONAL' : 'OFFLINE';

    return NextResponse.json({
      database: {
        users,
        subjects,
        notes,
        doubts,
        events,
        enrollments,
        activityLogs,
        connections,
        ideas,
        bookmarks,
        notifications,
        polls
      },
      api: {
        hugging_face: hfStatus,
        posthog: process.env.NEXT_PUBLIC_POSTHOG_KEY ? 'OPERATIONAL' : 'OFFLINE',
        cloudinary: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ? 'OPERATIONAL' : 'OFFLINE',
      },
      server: {
        uptime: process.uptime(),
        memoryUsage: process.memoryUsage().heapUsed,
        totalMemory: process.memoryUsage().heapTotal
      }
    });

  } catch (err) {
    if (err instanceof HttpError) return NextResponse.json({ error: err.message }, { status: err.status });
    console.error('Health Check Error:', err);
    return NextResponse.json({ error: 'Failed to fetch health metrics' }, { status: 500 });
  }
}
