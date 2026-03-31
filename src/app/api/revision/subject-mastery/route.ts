import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Get per-subject mastery percentage based on revision_topics
    // mastery % = (DONE topics / total topics) * 100 per subject
    const sql = `
      SELECT 
        MAX(s.name) as subject_name,
        MAX(s.course_code) as course_code,
        COUNT(*) as total,
        SUM(CASE WHEN rt.status = 'DONE' THEN 1 ELSE 0 END) as mastered
      FROM revision_topics rt
      JOIN subjects s ON rt.subject_id = s.id
      WHERE rt.user_id = ?
      GROUP BY s.name, s.course_code
      ORDER BY s.name ASC
    `;

    const subjects = await query<any[]>(sql, [session.id]);

    const formatted = subjects.map(s => ({
      name: s.subject_name,
      course_code: s.course_code,
      total: parseInt(s.total || 0, 10),
      mastered: parseInt(s.mastered || 0, 10),
      progress: s.total > 0 ? Math.round((parseInt(s.mastered || 0, 10) / parseInt(s.total, 10)) * 100) : 0,
    }));

    return NextResponse.json({ subjects: formatted });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
