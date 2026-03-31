import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getSession } from '@/lib/auth';

interface QuestionPaper {
  id: number;
  title: string;
  exam_type: string;
  year: number;
  file_url: string;
  has_solution: boolean;
  subject_id: number;
  uploaded_by: number;
  created_at: string;
  course_code?: string;
  subject_name?: string;
  uploader_name?: string;
}

// GET — List question papers with optional filters
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const subjectId = searchParams.get('subjectId');
    const courseCode = searchParams.get('courseCode');
    const department = searchParams.get('department');

    let sql = `
      SELECT qp.*, s.course_code, s.name as subject_name, u.name as uploader_name
      FROM question_papers qp
      JOIN subjects s ON qp.subject_id = s.id
      JOIN users u ON qp.uploaded_by = u.id
      WHERE 1=1
    `;
    const params: unknown[] = [];

    if (subjectId) {
      sql += ' AND qp.subject_id = ?';
      params.push(parseInt(subjectId));
    }

    if (courseCode) {
      sql += ' AND s.course_code = ?';
      params.push(courseCode);
    }

    if (department) {
      sql += ' AND s.department = ?';
      params.push(department);
    }

    sql += ' ORDER BY qp.year DESC, qp.created_at DESC';

    const papers = await query<QuestionPaper[]>(sql, params);
    return NextResponse.json({ papers });
  } catch (error) {
    console.error('Papers fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch question papers' }, { status: 500 });
  }
}
