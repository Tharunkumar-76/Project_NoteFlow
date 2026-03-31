import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const subjectId = searchParams.get('subjectId');
    const noteId = searchParams.get('noteId');

    if (!subjectId) {
      return NextResponse.json({ error: 'Subject ID is required' }, { status: 400 });
    }

    let sql = `
      SELECT d.id as doubt_id, d.question, d.created_at as doubt_time,
             da.answer, da.id as answer_id, da.is_ai_generated, da.created_at as answer_time, da.context_chunks
      FROM doubts d
      LEFT JOIN doubt_answers da ON d.id = da.doubt_id
      WHERE d.asked_by = ? AND d.subject_id = ?
    `;
    const params: any[] = [session.id, subjectId];

    if (noteId) {
      sql += ' AND d.note_id = ?';
      params.push(noteId);
    } else {
      sql += ' AND d.note_id IS NULL'; // If we are in the course view, only show general course doubts
    }

    sql += ' ORDER BY d.created_at ASC';

    const rows = await query<any[]>(sql, params);

    // Format for frontend message array
    const messages: any[] = [];
    rows.forEach(row => {
      // Push user question
      if (!messages.find(m => m.id === `user-${row.doubt_id}`)) {
         messages.push({
           id: `user-${row.doubt_id}`,
           role: 'user',
           content: row.question
         });
      }
      
      // Push AI or teacher answer if it exists
      if (row.answer) {
         messages.push({
           id: `ai-${row.answer_id}`,
           role: row.is_ai_generated ? 'ai' : 'teacher', // Not strictly needed but nice mapping
           content: row.answer,
           sources: [] // We don't hydrate chunks in history to save DB load, but we could
         });
      }
    });

    return NextResponse.json({ messages });
  } catch (error: any) {
    console.error('Fetch history error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch history', details: error?.message || 'Unknown error' }, 
      { status: 500 }
    );
  }
}
