import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const sql = `
      SELECT g.*, s.name as subject_name, s.course_code 
      FROM study_goals g
      LEFT JOIN subjects s ON g.subject_id = s.id
      WHERE g.user_id = ?
      ORDER BY g.is_completed ASC, g.target_date ASC, g.created_at DESC
    `;
    const goals = await query<any[]>(sql, [session.id]);
    
    return NextResponse.json({ goals });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { title, subjectId, targetDate } = await req.json();

    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    const sql = `
      INSERT INTO study_goals (user_id, subject_id, title, target_date)
      VALUES (?, ?, ?, ?)
    `;
    const result = await query<any>(sql, [session.id, subjectId || null, title, targetDate || null]);

    return NextResponse.json({ success: true, id: result.insertId });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id, isCompleted } = await req.json();

    if (!id) return NextResponse.json({ error: 'Goal ID is required' }, { status: 400 });

    const sql = `UPDATE study_goals SET is_completed = ? WHERE id = ? AND user_id = ?`;
    await query(sql, [isCompleted ? 1 : 0, id, session.id]);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

    await query('DELETE FROM study_goals WHERE id = ? AND user_id = ?', [id, session.id]);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
