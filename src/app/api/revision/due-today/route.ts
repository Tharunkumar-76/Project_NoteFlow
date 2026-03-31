import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const topics = await query<any[]>(
      `SELECT r.*, s.name as subject_name, s.course_code,
        CASE WHEN s.id IS NULL THEN 1 ELSE 0 END as is_deleted
       FROM revision_topics r
       LEFT JOIN subjects s ON r.subject_id = s.id
       WHERE r.user_id = ? AND r.status = 'PENDING' AND r.next_revision_at <= CURDATE()
       ORDER BY r.next_revision_at ASC`,
      [session.id]
    );

    return NextResponse.json({ topics });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
