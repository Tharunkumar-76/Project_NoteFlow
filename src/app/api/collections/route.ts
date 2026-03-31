import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

// GET /api/collections — List user collections
export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rawCollections = await query<any[]>(
      `SELECT c.*, 
        (SELECT COUNT(*) FROM bookmarks WHERE collection_id = c.id) as bookmark_count
      FROM collections c
      WHERE c.user_id = ?
      ORDER BY c.created_at DESC`,
      [session.id]
    );

    // Convert BigInt fields (e.g. bookmark_count from COUNT(*)) to Number
    const collections = rawCollections.map((col) => {
      const out: Record<string, any> = {};
      for (const [k, v] of Object.entries(col)) {
        out[k] = typeof v === 'bigint' ? Number(v) : v;
      }
      return out;
    });

    return NextResponse.json({ collections });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/collections — Create collection
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { name, description, color } = await req.json();
    if (!name) {
      return NextResponse.json({ error: 'Name required' }, { status: 400 });
    }

    const result = await query<any>(
      'INSERT INTO collections (user_id, name, description, color) VALUES (?, ?, ?, ?)',
      [session.id, name, description || null, color || '#6366f1']
    );

    return NextResponse.json({ success: true, id: result.insertId });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT /api/collections — Update collection
export async function PUT(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id, name, description, color } = await req.json();
    if (!id || !name) {
      return NextResponse.json({ error: 'id and name required' }, { status: 400 });
    }

    await query(
      'UPDATE collections SET name = ?, description = ?, color = ? WHERE id = ? AND user_id = ?',
      [name, description || null, color || '#6366f1', id, session.id]
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE /api/collections
export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await req.json();
    if (!id) {
      return NextResponse.json({ error: 'id required' }, { status: 400 });
    }

    // Move bookmarks to uncategorized before deleting collection
    await query('UPDATE bookmarks SET collection_id = NULL WHERE collection_id = ? AND user_id = ?', [id, session.id]);
    await query('DELETE FROM collections WHERE id = ? AND user_id = ?', [id, session.id]);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
