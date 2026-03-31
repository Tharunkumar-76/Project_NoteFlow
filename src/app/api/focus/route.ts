import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

// POST heartbeat — mark user as actively studying
export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const { action, sessionMinutes } = body;
    const today = new Date().toISOString().split('T')[0];

    if (action === 'start') {
      // Upsert focus session
      await query(
        `INSERT INTO focus_sessions (user_id, is_active, last_heartbeat, session_minutes, session_date, sessions_today, total_today_minutes)
         VALUES (?, TRUE, NOW(), ?, ?, 1, 0)
         ON DUPLICATE KEY UPDATE is_active = TRUE, last_heartbeat = NOW(), session_minutes = VALUES(session_minutes),
           sessions_today = IF(session_date = VALUES(session_date), sessions_today + 1, 1),
           total_today_minutes = IF(session_date = VALUES(session_date), total_today_minutes, 0),
           session_date = VALUES(session_date)`,
        [session.id, sessionMinutes || 25, today]
      );
    } else if (action === 'heartbeat') {
      await query(
        `UPDATE focus_sessions SET last_heartbeat = NOW(), is_active = TRUE WHERE user_id = ?`,
        [session.id]
      );
    } else if (action === 'complete') {
      // Session completed — increment stats
      await query(
        `UPDATE focus_sessions SET is_active = FALSE,
           total_today_minutes = total_today_minutes + ?,
           session_date = ?
         WHERE user_id = ?`,
        [sessionMinutes || 25, today, session.id]
      );
    } else if (action === 'stop') {
      await query(
        `UPDATE focus_sessions SET is_active = FALSE WHERE user_id = ?`,
        [session.id]
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Focus heartbeat error:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

// GET — return active student count + user's today stats
export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    // Active students = heartbeat within last 2 minutes
    const active = await query<any[]>(
      `SELECT COUNT(*) as cnt FROM focus_sessions WHERE is_active = TRUE AND last_heartbeat >= DATE_SUB(NOW(), INTERVAL 2 MINUTE)`,
      []
    );

    const today = new Date().toISOString().split('T')[0];
    const myStats = await query<any[]>(
      `SELECT sessions_today, total_today_minutes FROM focus_sessions WHERE user_id = ? AND session_date = ?`,
      [session.id, today]
    );

    return NextResponse.json({
      success: true,
      activeStudents: active[0]?.cnt || 0,
      todaySessions: myStats[0]?.sessions_today || 0,
      todayMinutes: myStats[0]?.total_today_minutes || 0
    });
  } catch (error) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
