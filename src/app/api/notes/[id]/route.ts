import { NextRequest, NextResponse } from 'next/server';
import { getSession, requireRole } from '@/lib/auth';
import { query } from '@/lib/db';
import { unlink } from 'fs/promises';
import path from 'path';

interface NoteRow {
  id: number;
  title: string;
  description: string | null;
  file_url: string;
  uploaded_by: number;
}

// GET /api/notes/[id] — Fetch single note details
export async function GET(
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

    const sql = `
      SELECT n.*, s.course_code, s.name as subject_name, u.name as uploader_name,
        (SELECT COUNT(*) FROM bookmarks WHERE item_type = 'NOTE' AND item_id = n.id) as bookmark_count,
        (SELECT IFNULL(AVG(rating), 0) FROM note_ratings WHERE note_id = n.id) as average_rating,
        (SELECT COUNT(*) FROM note_ratings WHERE note_id = n.id) as rating_count,
        (SELECT rating FROM note_ratings WHERE note_id = n.id AND user_id = ?) as user_rating
      FROM notes n
      JOIN subjects s ON n.subject_id = s.id
      JOIN users u ON n.uploaded_by = u.id
      WHERE n.id = ?
    `;

    const notes = await query<any[]>(sql, [session.id, noteId]);
    
    if (notes.length === 0) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    }

    const note = notes[0];
    const serializedNote = {
      ...note,
      bookmark_count: Number(note.bookmark_count || 0),
      average_rating: Number(note.average_rating || 0),
      rating_count: Number(note.rating_count || 0),
      user_rating: note.user_rating ? Number(note.user_rating) : 0
    };

    return NextResponse.json({ note: serializedNote });
  } catch (error) {
    console.error('Note fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch note' }, { status: 500 });
  }
}

// PUT /api/notes/[id] — Edit title & description
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!requireRole(session.role, 'TEACHER', 'ADMIN')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const noteId = parseInt(id);
    if (isNaN(noteId)) {
      return NextResponse.json({ error: 'Invalid note ID' }, { status: 400 });
    }

    // Verify the note exists and belongs to this teacher
    const rows = await query<NoteRow[]>(
      'SELECT id, title, description, file_url, uploaded_by FROM notes WHERE id = ?',
      [noteId]
    );
    const note = rows[0];
    if (!note) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    }
    if (note.uploaded_by !== session.id && session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'You can only edit your own notes' }, { status: 403 });
    }

    const body = await req.json();
    const title = body.title?.trim();
    const description = body.description?.trim() || null;

    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    await query(
      'UPDATE notes SET title = ?, description = ? WHERE id = ?',
      [title, description, noteId]
    );

    return NextResponse.json({
      success: true,
      note: { id: noteId, title, description },
    });
  } catch (error) {
    console.error('Note update error:', error);
    return NextResponse.json({ error: 'Failed to update note' }, { status: 500 });
  }
}

// DELETE /api/notes/[id] — Permanently delete note + file
export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!requireRole(session.role, 'TEACHER', 'ADMIN')) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const noteId = parseInt(id);
    if (isNaN(noteId)) {
      return NextResponse.json({ error: 'Invalid note ID' }, { status: 400 });
    }

    // Verify the note exists and belongs to this teacher
    const rows = await query<NoteRow[]>(
      'SELECT id, file_url, uploaded_by FROM notes WHERE id = ?',
      [noteId]
    );
    const note = rows[0];
    if (!note) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    }
    if (note.uploaded_by !== session.id && session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'You can only delete your own notes' }, { status: 403 });
    }

    // Delete embedded data first (via cascade), then the note row
    // note_chunks ON DELETE CASCADE → note_embeddings ON DELETE CASCADE
    await query('DELETE FROM notes WHERE id = ?', [noteId]);

    // Delete the physical file from disk
    try {
      const filePath = path.join(process.cwd(), 'public', note.file_url);
      await unlink(filePath);
    } catch {
      // File may already be deleted or missing — non-fatal
      console.warn(`Could not delete file: ${note.file_url}`);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Note delete error:', error);
    return NextResponse.json({ error: 'Failed to delete note' }, { status: 500 });
  }
}
