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

    let sql = `
      SELECT d.*, u.name as asker_name, s.course_code,
        (SELECT JSON_ARRAYAGG(
          JSON_OBJECT(
            'id', da.id,
            'answer', da.answer,
            'is_ai_generated', da.is_ai_generated,
            'upvotes', da.upvotes,
            'created_at', da.created_at
          )
        ) FROM doubt_answers da WHERE da.doubt_id = d.id) as answers
      FROM doubts d
      JOIN users u ON d.asked_by = u.id
      JOIN subjects s ON d.subject_id = s.id
      WHERE 1=1
    `;
    const params: unknown[] = [];

    if (subjectId) {
      sql += ' AND d.subject_id = ?';
      params.push(subjectId);
    }

    sql += ' ORDER BY d.created_at DESC LIMIT 50';

    const doubts = await query(sql, params);
    return NextResponse.json({ doubts });
  } catch (error) {
    console.error('Doubts fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch doubts' }, { status: 500 });
  }
}
