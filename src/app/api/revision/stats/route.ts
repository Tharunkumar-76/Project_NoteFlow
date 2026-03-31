import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const stats = await query<any[]>(
      `SELECT 
        SUM(CASE WHEN status = 'DONE' THEN 1 ELSE 0 END) as mastered,
        SUM(CASE WHEN status = 'PENDING' AND next_revision_at <= CURDATE() THEN 1 ELSE 0 END) as due_today,
        SUM(CASE WHEN status = 'PENDING' AND next_revision_at > CURDATE() THEN 1 ELSE 0 END) as upcoming
       FROM revision_topics
       WHERE user_id = ?`,
      [session.id]
    );

    const result = stats[0] || { mastered: 0, due_today: 0, upcoming: 0 };

    return NextResponse.json({ 
      mastered: parseInt(result.mastered || 0, 10),
      due_today: parseInt(result.due_today || 0, 10),
      upcoming: parseInt(result.upcoming || 0, 10)
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
