import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function DELETE(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const params = await props.params;
    const { id } = params;

    const doubtResult = await query<any[]>('SELECT asked_by FROM doubts WHERE id = ?', [parseInt(id)]);
    if (doubtResult.length === 0) {
      return NextResponse.json({ error: 'Doubt not found' }, { status: 404 });
    }

    const askedBy = doubtResult[0].asked_by;
    if (session.id !== askedBy && session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await query('DELETE FROM doubts WHERE id = ?', [parseInt(id)]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete doubt error:', error);
    return NextResponse.json({ error: 'Failed to delete doubt' }, { status: 500 });
  }
}
