import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';
import { validateId, validateEnum, validateString, validateOptionalString, validateColor, validateOptionalInt, sanitizeText, validationError } from '@/lib/validators';

// GET - Fetch annotations for a note
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const url = new URL(req.url);
    const rawNoteId = url.searchParams.get('noteId');
    const rawView = url.searchParams.get('view') || 'mine';

    // Validate noteId as integer
    const noteIdV = validateId(rawNoteId, 'noteId');
    if (!noteIdV.valid) return validationError(noteIdV.error!);
    const noteId = noteIdV.value;

    // Validate view against allowlist
    const VALID_VIEWS = ['mine', 'community'] as const;
    const viewV = validateEnum(rawView, 'View', VALID_VIEWS);
    if (!viewV.valid) return validationError(viewV.error!);
    const view = viewV.value;

    let sql: string;
    let params: any[];

    if (view === 'community') {
      sql = `
        SELECT a.*, u.name AS author_name, u.avatar AS author_avatar
        FROM annotations a
        JOIN users u ON a.user_id = u.id
        WHERE a.note_id = ? AND a.is_public = 1
        ORDER BY a.start_offset ASC
      `;
      params = [noteId];
    } else {
      sql = `
        SELECT a.*, u.name AS author_name, u.avatar AS author_avatar
        FROM annotations a
        JOIN users u ON a.user_id = u.id
        WHERE a.note_id = ? AND a.user_id = ?
        ORDER BY a.start_offset ASC
      `;
      params = [noteId, session.id];
    }

    const annotations = await query<any[]>(sql, params);

    // Get highlight counts per section for social indicator
    const counts = await query<any[]>(
      `SELECT highlight_text, COUNT(DISTINCT user_id) AS student_count
       FROM annotations
       WHERE note_id = ? AND is_public = 1
       GROUP BY highlight_text
       HAVING student_count > 1
       ORDER BY student_count DESC
       LIMIT 20`,
      [noteId]
    );

    return NextResponse.json({ annotations, popularHighlights: counts });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST - Create a new annotation
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();

    // Validate noteId
    const noteIdV = validateId(body.note_id, 'note_id');
    if (!noteIdV.valid) return validationError(noteIdV.error!);

    // Validate and sanitize highlight text
    const highlightV = validateString(body.highlight_text, 'Highlight text', { minLength: 1, maxLength: 2000 });
    if (!highlightV.valid) return validationError(highlightV.error!);

    // Sanitize optional comment
    const commentV = validateOptionalString(body.comment, 'Comment', { maxLength: 2000 });
    if (!commentV.valid) return validationError(commentV.error!);

    // Validate optional color
    const color = body.color && validateColor(body.color).valid ? body.color : '#fbbf24';

    // Validate offsets as integers
    const startOffset = typeof body.start_offset === 'number' ? Math.floor(body.start_offset) : 0;
    const endOffset = typeof body.end_offset === 'number' ? Math.floor(body.end_offset) : 0;
    const isPublic = body.is_public !== false;

    await query(
      `INSERT INTO annotations (user_id, note_id, highlight_text, comment, color, start_offset, end_offset, is_public)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [session.id, noteIdV.value, highlightV.value, commentV.value || '', color, startOffset, endOffset, isPublic]
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE - Remove an annotation
export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const url = new URL(req.url);
    const rawId = url.searchParams.get('id');

    // Validate id as integer
    const idV = validateId(rawId, 'id');
    if (!idV.valid) return validationError(idV.error!);

    await query(`DELETE FROM annotations WHERE id = ? AND user_id = ?`, [idV.value, session.id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
