import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

// GET — List all quick notes for the authenticated user
export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const notes = await query<any[]>(
      `SELECT id, user_id, content, color, pinned, created_at, updated_at
       FROM quick_notes
       WHERE user_id = ?
       ORDER BY pinned DESC, updated_at DESC`,
      [session.id]
    );

    return NextResponse.json({ notes });
  } catch (err) {
    console.error('GET /api/quick-notes error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST — Create a new quick note
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { content, color, pinned } = body;

    const result = await query<{ insertId: number }>(
      `INSERT INTO quick_notes (user_id, content, color, pinned, created_at, updated_at)
       VALUES (?, ?, ?, ?, NOW(), NOW())`,
      [session.id, content || '', color || '#dbeafe', pinned ? 1 : 0]
    );

    const notes = await query<any[]>(
      `SELECT id, user_id, content, color, pinned, created_at, updated_at
       FROM quick_notes WHERE id = ?`,
      [result.insertId]
    );

    return NextResponse.json({ note: notes[0] }, { status: 201 });
  } catch (err) {
    console.error('POST /api/quick-notes error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT — Update an existing quick note
export async function PUT(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { id, content, color, pinned } = body;

    if (!id) return NextResponse.json({ error: 'Note ID is required' }, { status: 400 });

    // Verify ownership
    const existing = await query<any[]>(
      `SELECT id FROM quick_notes WHERE id = ? AND user_id = ?`,
      [id, session.id]
    );

    if (!existing.length) return NextResponse.json({ error: 'Note not found' }, { status: 404 });

    // Build dynamic SET clause
    const setClauses: string[] = ['updated_at = NOW()'];
    const params: unknown[] = [];

    if (content !== undefined) { setClauses.push('content = ?'); params.push(content); }
    if (color !== undefined) { setClauses.push('color = ?'); params.push(color); }
    if (pinned !== undefined) { setClauses.push('pinned = ?'); params.push(pinned ? 1 : 0); }

    params.push(id);

    await query(
      `UPDATE quick_notes SET ${setClauses.join(', ')} WHERE id = ?`,
      params
    );

    const notes = await query<any[]>(
      `SELECT id, user_id, content, color, pinned, created_at, updated_at
       FROM quick_notes WHERE id = ?`,
      [id]
    );

    return NextResponse.json({ note: notes[0] });
  } catch (err) {
    console.error('PUT /api/quick-notes error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE — Delete a quick note
export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { id } = body;

    if (!id) return NextResponse.json({ error: 'Note ID is required' }, { status: 400 });

    // Verify ownership
    const existing = await query<any[]>(
      `SELECT id FROM quick_notes WHERE id = ? AND user_id = ?`,
      [id, session.id]
    );

    if (!existing.length) return NextResponse.json({ error: 'Note not found' }, { status: 404 });

    await query(`DELETE FROM quick_notes WHERE id = ?`, [id]);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/quick-notes error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
