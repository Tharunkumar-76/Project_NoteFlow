import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';
import { enforceApiFeature } from '@/lib/feature-guard';

export async function DELETE(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const featureCheck = await enforceApiFeature('enable_hub');
    if (featureCheck) return featureCheck;

    const params = await props.params;
    const { id } = params;

    const ideaResult = await query<any[]>('SELECT author_id FROM ideas WHERE id = ?', [parseInt(id)]);
    if (ideaResult.length === 0) {
      return NextResponse.json({ error: 'Idea not found' }, { status: 404 });
    }

    const author_id = ideaResult[0].author_id;
    if (session.id !== author_id && session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await query('DELETE FROM ideas WHERE id = ?', [parseInt(id)]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete idea error:', error);
    return NextResponse.json({ error: 'Failed to delete idea' }, { status: 500 });
  }
}
