import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';
import { enforceApiFeature } from '@/lib/feature-guard';
import { validateEnum, validateId, validateOptionalInt, validationError } from '@/lib/validators';

// GET /api/bookmarks — List user bookmarks
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const featureCheck = await enforceApiFeature('enable_bookmarks');
    if (featureCheck) return featureCheck;

    const { searchParams } = new URL(req.url);
    const itemType = searchParams.get('itemType'); // NOTE, VIDEO, DOUBT, IDEA, TRAIL
    const collectionId = searchParams.get('collectionId');

    let sql = `
      SELECT b.*, c.name as collection_name, c.color as collection_color
      FROM bookmarks b
      LEFT JOIN collections c ON b.collection_id = c.id
      WHERE b.user_id = ?
    `;
    const params: unknown[] = [session.id];

    const VALID_ITEM_TYPES = ['NOTE', 'VIDEO', 'DOUBT', 'IDEA', 'TRAIL'] as const;
    
    if (itemType) {
      const typeV = validateEnum(itemType, 'itemType', VALID_ITEM_TYPES);
      if (!typeV.valid) return validationError(typeV.error!);
      sql += ` AND b.item_type = ?`;
      params.push(typeV.value);
    }

    if (collectionId) {
      const cid = parseInt(collectionId, 10);
      if (isNaN(cid) || cid < 1) return validationError('Invalid collection ID');
      sql += ` AND b.collection_id = ?`;
      params.push(cid);
    }

    sql += ` ORDER BY b.created_at DESC`;

    const rawBookmarks = await query<any[]>(sql, params);
    const bookmarks = rawBookmarks.map((bm) => {
      const out: Record<string, any> = {};
      for (const [k, v] of Object.entries(bm)) {
        out[k] = typeof v === 'bigint' ? Number(v) : v;
      }
      return out;
    });

    // Enrich bookmarks with item details
    const enriched = await Promise.all(
      bookmarks.map(async (bm: any) => {
        let itemData: any = null;
        try {
          if (bm.item_type === 'NOTE') {
            const rows = await query<any[]>(
              `SELECT n.id, n.title, n.description, n.file_url, n.page_count, n.created_at,
                s.course_code, s.name as subject_name, u.name as uploader_name
              FROM notes n JOIN subjects s ON n.subject_id = s.id JOIN users u ON n.uploaded_by = u.id
              WHERE n.id = ?`, [bm.item_id]
            );
            itemData = rows[0] || null;
          } else if (bm.item_type === 'VIDEO') {
            const rows = await query<any[]>(
              `SELECT v.id, v.title, v.description, v.youtube_url, v.youtube_id, v.video_type, v.thumbnail_url, v.created_at,
                s.course_code, s.name as subject_name, u.name as uploader_name
              FROM videos v JOIN subjects s ON v.subject_id = s.id JOIN users u ON v.uploaded_by = u.id
              WHERE v.id = ?`, [bm.item_id]
            );
            itemData = rows[0] || null;
          } else if (bm.item_type === 'DOUBT') {
            const rows = await query<any[]>(
              `SELECT d.id, d.title, d.question, d.topic, d.difficulty, d.created_at,
                s.course_code, s.name as subject_name,
                IF(d.is_anonymous, 'Anonymous', u.name) as author_name
              FROM doubts d JOIN subjects s ON d.subject_id = s.id JOIN users u ON d.asked_by = u.id
              WHERE d.id = ?`, [bm.item_id]
            );
            itemData = rows[0] || null;
          } else if (bm.item_type === 'IDEA') {
            const rows = await query<any[]>(
              `SELECT i.id, i.title, i.content, i.tags, i.upvotes, i.created_at,
                u.name as author_name
              FROM ideas i JOIN users u ON i.author_id = u.id
              WHERE i.id = ?`, [bm.item_id]
            );
            itemData = rows[0] || null;
          } else if (bm.item_type === 'TRAIL') {
            const rows = await query<any[]>(
              `SELECT kt.id, kt.title, kt.description, kt.difficulty, kt.estimated_time, kt.created_at,
                s.name as subject_name, s.course_code,
                u.name as author_name,
                (SELECT COUNT(*) FROM trail_nodes WHERE trail_id = kt.id) AS node_count
              FROM knowledge_trails kt
              LEFT JOIN subjects s ON kt.subject_id = s.id
              JOIN users u ON kt.created_by = u.id
              WHERE kt.id = ?`, [bm.item_id]
            );
            const row = rows[0];
            if (row) {
              for (const [k, v] of Object.entries(row)) {
                if (typeof v === 'bigint') (row as any)[k] = Number(v);
              }
            }
            itemData = row || null;
          }
        } catch { /* item may have been deleted */ }
        return { ...bm, item: itemData, is_deleted: itemData === null };
      })
    );

    return NextResponse.json({ bookmarks: enriched });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/bookmarks — Toggle bookmark (add/remove)
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();

    // Validate itemType against allowlist
    const VALID_ITEM_TYPES = ['NOTE', 'VIDEO', 'DOUBT', 'IDEA', 'TRAIL'] as const;
    const itemTypeV = validateEnum(body.itemType, 'itemType', VALID_ITEM_TYPES);
    if (!itemTypeV.valid) return validationError(itemTypeV.error!);

    // Validate itemId as integer
    const itemIdV = validateId(body.itemId, 'itemId');
    if (!itemIdV.valid) return validationError(itemIdV.error!);

    const itemType = itemTypeV.value;
    const itemId = itemIdV.value;
    const collectionIdV = validateOptionalInt(body.collectionId, 'collectionId', { min: 1 });
    const collectionId = collectionIdV.valid ? collectionIdV.value : null;

    // Check if already bookmarked
    const existing = await query<any[]>(
      'SELECT id FROM bookmarks WHERE user_id = ? AND item_type = ? AND item_id = ?',
      [session.id, itemType, itemId]
    );

    if (existing.length > 0) {
      // Remove bookmark
      await query('DELETE FROM bookmarks WHERE id = ?', [existing[0].id]);
      return NextResponse.json({ bookmarked: false, message: 'Bookmark removed' });
    } else {
      // Add bookmark
      await query(
        'INSERT INTO bookmarks (user_id, item_type, item_id, collection_id) VALUES (?, ?, ?, ?)',
        [session.id, itemType, itemId, collectionId || null]
      );
      return NextResponse.json({ bookmarked: true, message: 'Bookmarked!' });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT /api/bookmarks — Move bookmark to a collection
export async function PUT(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();

    // Validate bookmarkId
    const bmIdV = validateId(body.bookmarkId, 'bookmarkId');
    if (!bmIdV.valid) return validationError(bmIdV.error!);

    const bookmarkId = bmIdV.value;
    const collectionIdV = validateOptionalInt(body.collectionId, 'collectionId', { min: 1 });
    const collectionId = collectionIdV.valid ? collectionIdV.value : null;

    await query(
      'UPDATE bookmarks SET collection_id = ? WHERE id = ? AND user_id = ?',
      [collectionId || null, bookmarkId, session.id]
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
