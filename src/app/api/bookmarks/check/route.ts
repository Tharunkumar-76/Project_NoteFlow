import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

// GET /api/bookmarks/check?itemType=NOTE&itemId=1 — Check if user has bookmarked
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const itemType = searchParams.get('itemType');
    const itemId = searchParams.get('itemId');

    if (!itemType || !itemId) {
      return NextResponse.json({ error: 'itemType and itemId required' }, { status: 400 });
    }

    const existing = await query<any[]>(
      'SELECT id, collection_id FROM bookmarks WHERE user_id = ? AND item_type = ? AND item_id = ?',
      [session.id, itemType, parseInt(itemId)]
    );

    return NextResponse.json({
      bookmarked: existing.length > 0,
      bookmarkId: existing[0]?.id || null,
      collectionId: existing[0]?.collection_id || null,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
