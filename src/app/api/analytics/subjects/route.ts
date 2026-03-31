import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Join activity_log to subjects (assuming item_type isn't directly giving subject_id without a join, but POMODORO logs have item_id as subject_id... wait, in POMODORO action, item_id is the subject_id)
    // Actually, in Phase 2 the api/planner/pomodoro logs subjectId directly into item_id of activity_log? Wait. We just created activity_log. Let's check how we track subject time.
    
    // For now, let's aggregate POMODORO duration_seconds grouped by item_id (which acts as subject_id for pomodoros).
    const sql = `
      SELECT s.id, s.name, s.course_code, SUM(a.duration_seconds) / 3600 AS hours
      FROM activity_log a
      JOIN subjects s ON a.item_id = s.id
      WHERE a.user_id = ? AND a.action_type = 'POMODORO'
      GROUP BY s.id, s.name, s.course_code
      ORDER BY hours DESC
    `;

    const subjects = await query<any[]>(sql, [session.id]);
    
    // Convert string hours back to number
    const formatted = subjects.map(s => ({
      ...s,
      hours: parseFloat(s.hours || 0).toFixed(1)
    }));

    return NextResponse.json({ subjects: formatted });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
