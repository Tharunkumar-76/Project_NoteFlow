import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Fetch count of upcoming revisions grouped by date for the next 14 days
    const sql = `
      SELECT DATE(next_revision_at) as rev_date, COUNT(*) as count
      FROM revision_topics
      WHERE user_id = ? AND status = 'PENDING' 
        AND next_revision_at >= CURDATE()
        AND next_revision_at <= DATE_ADD(CURDATE(), INTERVAL 14 DAY)
      GROUP BY DATE(next_revision_at)
      ORDER BY rev_date ASC
    `;
    const forecast = await query<any[]>(sql, [session.id]);
    
    return NextResponse.json({ forecast });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
