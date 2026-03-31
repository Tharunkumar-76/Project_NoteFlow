import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { HttpError } from '@/lib/errors';

const ENTITY_MAP: Record<string, any> = {
  users: {
    model: () => prisma.users,
    select: { id: true, user_id: true, email: true, name: true, role: true, department: true, reputation_points: true, created_at: true },
    dateField: 'created_at',
  },
  notes: {
    model: () => prisma.notes,
    select: { id: true, title: true, description: true, file_url: true, subject_id: true, uploaded_by: true, page_count: true, created_at: true },
    dateField: 'created_at',
  },
  doubts: {
    model: () => prisma.doubts,
    select: { id: true, title: true, question: true, subject_id: true, asked_by: true, difficulty: true, urgency: true, is_public: true, created_at: true },
    dateField: 'created_at',
  },
  events: {
    model: () => prisma.events,
    select: { id: true, title: true, event_type: true, date_time: true, location: true, pricing: true, created_by: true, created_at: true },
    dateField: 'created_at',
  },
  activity_log: {
    model: () => prisma.activity_log,
    select: { id: true, user_id: true, action_type: true, item_id: true, duration_seconds: true, created_at: true },
    dateField: 'created_at',
  },
  enrollments: {
    model: () => prisma.enrollments,
    select: { id: true, student_id: true, subject_id: true, enrolled_at: true },
    dateField: 'enrolled_at',
  },
  videos: {
    model: () => prisma.videos,
    select: { id: true, title: true, youtube_url: true, video_type: true, subject_id: true, uploaded_by: true, created_at: true },
    dateField: 'created_at',
  },
  ideas: {
    model: () => prisma.ideas,
    select: { id: true, title: true, content: true, author_id: true, upvotes: true, created_at: true },
    dateField: 'created_at',
  },
};

function jsonToCSV(data: any[]): string {
  if (data.length === 0) return '';
  const headers = Object.keys(data[0]);
  const rows = data.map(row => headers.map(h => {
    const val = row[h];
    if (val === null || val === undefined) return '';
    const str = String(val);
    return str.includes(',') || str.includes('"') || str.includes('\n')
      ? `"${str.replace(/"/g, '""')}"` : str;
  }).join(','));
  return [headers.join(','), ...rows].join('\n');
}

export async function GET(request: Request) {
  try {
    await requireAdmin();

    const { searchParams } = new URL(request.url);
    const entity = searchParams.get('entity');
    const format = searchParams.get('format') || 'json';
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    if (!entity || !ENTITY_MAP[entity]) {
      return NextResponse.json({ error: 'Invalid entity' }, { status: 400 });
    }

    const config = ENTITY_MAP[entity];
    const where: any = {};

    if (from || to) {
      where[config.dateField] = {};
      if (from) where[config.dateField].gte = new Date(from);
      if (to) where[config.dateField].lte = new Date(to + 'T23:59:59');
    }

    const data = await config.model().findMany({
      where,
      select: config.select,
      orderBy: { [config.dateField]: 'desc' },
      take: 10000,
    });

    if (format === 'csv') {
      const csv = jsonToCSV(data);
      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="${entity}_export.csv"`,
        },
      });
    }

    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Export API Error:', error);
    return NextResponse.json({ error: 'Failed to export data' }, { status: 500 });
  }
}
