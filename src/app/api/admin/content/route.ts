import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { HttpError } from '@/lib/errors';
import prisma from '@/lib/prisma';
import { logAdminAction } from '../audit/route';

export async function GET() {
  try {
    await requireAdmin();

    const [notes, doubts, ideas] = await Promise.all([
      prisma.notes.findMany({
        take: 100,
        orderBy: { created_at: 'desc' },
        include: { users: { select: { name: true } }, subjects: { select: { name: true } } }
      }),
      prisma.doubts.findMany({
        take: 100,
        orderBy: { created_at: 'desc' },
        include: { users_doubts_asked_byTousers: { select: { name: true } }, subjects: { select: { name: true } } }
      }),
      prisma.ideas.findMany({
        take: 100,
        orderBy: { created_at: 'desc' },
        include: { users: { select: { name: true } } }
      })
    ]);

    const formattedNotes = notes.map((n: any) => ({
      id: n.id, title: n.title, created_at: n.created_at, author: n.users?.name, type: 'NOTE',
      preview: n.description || 'No description provided.',
      subject: n.subjects?.name || 'N/A',
      file_path: n.file_url || n.file_path
    }));

    const formattedDoubts = doubts.map((d: any) => ({
      id: d.id, title: d.question, created_at: d.created_at, author: d.users_doubts_asked_byTousers?.name || 'Unknown', type: 'DOUBT',
      preview: d.what_i_tried || d.details || 'No additional details.',
      subject: d.subjects?.name || 'N/A'
    }));

    const formattedIdeas = ideas.map((i: any) => ({
      id: i.id, title: i.title, created_at: i.created_at, author: i.users?.name || 'Unknown', type: 'IDEA',
      preview: i.content || i.description || 'No description provided.',
      subject: 'N/A'
    }));

    const allContent = [...formattedNotes, ...formattedDoubts, ...formattedIdeas]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    return NextResponse.json({ success: true, content: allContent });

  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('API Error:', error);
    return NextResponse.json({ error: 'Server error fetching content' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const admin = await requireAdmin();

    const body = await req.json();
    const { items } = body; // items: Array<{ id: number, type: string }>

    if (!items || !Array.isArray(items)) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    // Process bulk deletes
    const deletes = items.map(async (item) => {
       if (item.type === 'NOTE') return prisma.notes.delete({ where: { id: item.id } });
       if (item.type === 'DOUBT') return prisma.doubts.delete({ where: { id: item.id } });
       if (item.type === 'IDEA') return prisma.ideas.delete({ where: { id: item.id } });
    });

    await Promise.all(deletes);

    await logAdminAction(admin.id, 'DELETED_CONTENT', `Deleted ${items.length} content items`);

    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Delete Error:', error);
    return NextResponse.json({ error: 'Server error deleting content' }, { status: 500 });
  }
}
