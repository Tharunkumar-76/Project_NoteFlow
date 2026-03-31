import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Fetch trending notes (most recently uploaded with subject/uploader info)
    const trendingNotes = await prisma.notes.findMany({
      orderBy: { created_at: 'desc' },
      take: 3,
      include: {
        subjects: { select: { name: true, course_code: true } },
        users: { select: { name: true } },
      }
    });

    // Fetch trending doubts (most recent public ones, with answers count)
    const trendingDoubts = await prisma.doubts.findMany({
      where: { is_public: true },
      orderBy: { created_at: 'desc' },
      take: 3,
      include: {
        subjects: { select: { name: true, course_code: true } },
        users_doubts_asked_byTousers: { select: { name: true } },
        doubt_answers: { select: { id: true } },
      }
    });

    // Fetch trending videos (most recently uploaded)
    const trendingVideos = await prisma.videos.findMany({
      orderBy: { created_at: 'desc' },
      take: 2,
      include: {
        subjects: { select: { name: true, course_code: true } },
        users: { select: { name: true } },
      }
    });

    const feed = [
      ...trendingNotes.map(n => ({
        type: 'note' as const,
        id: n.id,
        title: n.title,
        author: n.users?.name || 'Unknown',
        subject: n.subjects?.name || null,
        course_code: n.subjects?.course_code || null,
        metric: 0,
        metric_label: 'saves',
        link: `/notes/${n.id}`,
        created_at: n.created_at ?? new Date(0)
      })),
      ...trendingDoubts.map(d => ({
        type: 'doubt' as const,
        id: d.id,
        title: d.title || 'Untitled Doubt',
        author: d.is_anonymous ? 'Anonymous' : (d.users_doubts_asked_byTousers?.name || 'Anonymous'),
        subject: d.subjects?.name || null,
        course_code: d.subjects?.course_code || null,
        metric: d.doubt_answers?.length || 0,
        metric_label: 'answers',
        link: `/hub`,
        created_at: d.created_at ?? new Date(0)
      })),
      ...trendingVideos.map(v => ({
        type: 'video' as const,
        id: v.id,
        title: v.title,
        author: v.users?.name || 'Unknown',
        subject: v.subjects?.name || null,
        course_code: v.subjects?.course_code || null,
        metric: 0,
        metric_label: 'views',
        link: `/videos/${v.id}`,
        created_at: v.created_at ?? new Date(0)
      })),
    ]
    // Sort by most recent
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 8);

    return NextResponse.json({ feed });
  } catch (error: any) {
    console.error('Trending API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
