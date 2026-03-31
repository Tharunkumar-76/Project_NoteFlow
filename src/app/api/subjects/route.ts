import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';
import type { Subject } from '@/types';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const department = searchParams.get('department');

    let sql = `
      SELECT s.*, u.name as faculty_name 
      FROM subjects s 
      JOIN users u ON s.faculty_id = u.id
      WHERE 1=1
    `;
    const params: unknown[] = [];

    if (department) {
      sql += ' AND s.department = ?';
      params.push(department);
    }

    // If teacher, only show their subjects
    if (session.role === 'TEACHER') {
      sql += ' AND s.faculty_id = ?';
      params.push(session.id);
    }

    sql += ' ORDER BY s.course_code ASC';

    const subjects = await query<Subject[]>(sql, params);
    return NextResponse.json({ subjects });
  } catch (error) {
    console.error('Subjects fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch subjects' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Only teachers can create subjects' }, { status: 403 });
    }

    const { course_code, section, name, department, semester } = await req.json();

    if (!course_code || !section || !name || !department) {
      return NextResponse.json({ error: 'Course code, section, name, and department are required' }, { status: 400 });
    }

    const result = await query<{ insertId: number }>(
      'INSERT INTO subjects (course_code, section, name, department, semester, faculty_id) VALUES (?, ?, ?, ?, ?, ?)',
      [course_code, section, name, department, semester || null, session.id]
    );

    return NextResponse.json({
      subject: {
        id: (result as unknown as { insertId: number }).insertId,
        course_code,
        section,
        name,
        department,
        semester,
        faculty_id: session.id,
      },
    });
  } catch (error) {
    console.error('Subject create error:', error);
    return NextResponse.json({ error: 'Failed to create subject' }, { status: 500 });
  }
}
