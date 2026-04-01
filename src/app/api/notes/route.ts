import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';
import type { Note } from '@/types';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const courseCode = searchParams.get('courseCode');
    const department = searchParams.get('department');
    const subjectId = searchParams.get('subjectId');

    let sql = `
      SELECT n.*, s.course_code, s.name as subject_name, s.department, COALESCE(n.semester, s.semester) as semester, u.name as uploader_name,
        (SELECT COUNT(*) FROM bookmarks WHERE item_type = 'NOTE' AND item_id = n.id) as bookmark_count,
        (SELECT IFNULL(AVG(rating), 0) FROM note_ratings WHERE note_id = n.id) as average_rating,
        (SELECT COUNT(*) FROM note_ratings WHERE note_id = n.id) as rating_count
      FROM notes n
      JOIN subjects s ON n.subject_id = s.id
      JOIN users u ON n.uploaded_by = u.id
      WHERE 1=1
    `;
    const params: unknown[] = [];

    if (courseCode) {
      sql += ' AND s.course_code = ?';
      params.push(courseCode);
    }

    if (department) {
      sql += ' AND s.department = ?';
      params.push(department);
    }

    if (subjectId) {
      sql += ' AND n.subject_id = ?';
      params.push(subjectId);
    }

    sql += ' ORDER BY n.created_at DESC';

    const notes = await query<any[]>(sql, params);
    
    const serializedNotes = notes.map(note => ({
      ...note,
      bookmark_count: Number(note.bookmark_count || 0),
      average_rating: Number(note.average_rating || 0),
      rating_count: Number(note.rating_count || 0)
    }));
    
    return NextResponse.json({ notes: serializedNotes });
  } catch (error) {
    console.error('Notes fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch notes' }, { status: 500 });
  }
}
