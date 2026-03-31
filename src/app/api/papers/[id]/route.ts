import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    
    const paperResult = await query(
      `SELECT 
        qp.id, qp.title, qp.exam_type, qp.year, qp.file_url, qp.has_solution, qp.subject_id,
        qp.uploaded_by, qp.created_at,
        s.course_code, s.name as subject_name,
        u.name as uploader_name
      FROM question_papers qp
      JOIN subjects s ON qp.subject_id = s.id
      JOIN users u ON qp.uploaded_by = u.id
      WHERE qp.id = ?`,
      [id]
    );

    if (!paperResult || (paperResult as any).length === 0) {
      return NextResponse.json({ error: 'Question paper not found' }, { status: 404 });
    }

    const paper = (paperResult as any)[0];
    return NextResponse.json({ paper });
  } catch (error: any) {
    console.error('Error fetching paper:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
