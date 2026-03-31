import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Heatmap needs activity count per day for the last 12 weeks (84 days)
    const sql = `
      SELECT DATE(created_at) as date, COUNT(*) as count
      FROM activity_log
      WHERE user_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 84 DAY)
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `;

    const heatmap = await query<any[]>(sql, [session.id]);

    // Format dates to string 'YYYY-MM-DD'
    const formatted = heatmap.map(h => {
      const d = new Date(h.date);
      // Ensure local timezone formatting doesn't shift the day
      const dateStr = new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
      return { date: dateStr, count: Number(h.count) };
    });

    return NextResponse.json({ heatmap: formatted });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
