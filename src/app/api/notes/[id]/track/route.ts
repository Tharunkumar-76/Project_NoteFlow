import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const noteId = parseInt(id);
    if (isNaN(noteId)) {
      return NextResponse.json({ error: 'Invalid note ID' }, { status: 400 });
    }

    const body = await req.json();
    const { action } = body; // 'view' or 'download'

    if (action === 'view') {
      await query('UPDATE notes SET view_count = view_count + 1 WHERE id = ?', [noteId]);
    } else if (action === 'download') {
      await query('UPDATE notes SET download_count = download_count + 1 WHERE id = ?', [noteId]);
    } else {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Note tracking error:', error);
    return NextResponse.json({ error: 'Failed to track note' }, { status: 500 });
  }
}
