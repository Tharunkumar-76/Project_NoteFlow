import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const sql = `
      SELECT p.*, s.name as subject_name, s.course_code 
      FROM study_plans p
      LEFT JOIN subjects s ON p.subject_id = s.id
      WHERE p.user_id = ?
      ORDER BY FIELD(day_of_week, 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'), start_time ASC
    `;
    const plans = await query<any[]>(sql, [session.id]);
    
    const sqlRev = `
      SELECT r.id, r.topic_name, r.next_revision_at, s.name as subject_name, s.course_code
      FROM revision_topics r
      JOIN subjects s ON r.subject_id = s.id
      WHERE r.user_id = ? AND r.status = 'PENDING' AND r.next_revision_at <= DATE_ADD(CURDATE(), INTERVAL 7 DAY)
    `;
    const revisions = await query<any[]>(sqlRev, [session.id]);
    
    const extractTime = (val: any): string => {
      if (!val) return '00:00';
      const str = val.toString();
      const timeMatch = str.match(/(\d{1,2}:\d{2})/);
      if (timeMatch) return timeMatch[1].padStart(5, '0');
      const d = new Date(str);
      if (!isNaN(d.getTime())) return d.toLocaleTimeString('en-US', { timeZone: 'UTC', hour12: false, hour: '2-digit', minute: '2-digit' });
      return '00:00';
    };

    const formattedPlans = plans.map(p => ({
      ...p,
      start_time: extractTime(p.start_time),
      end_time: extractTime(p.end_time)
    }));
    
    return NextResponse.json({ plans: formattedPlans, revisions });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { dayOfWeek, startTime, endTime, subjectId, label, color } = await req.json();

    if (!dayOfWeek || !startTime || !endTime || !label) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const sql = `
      INSERT INTO study_plans (user_id, day_of_week, start_time, end_time, subject_id, label, color)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;
    const result = await query<any>(sql, [session.id, dayOfWeek, startTime, endTime, subjectId || null, label, color || '#6366f1']);

    return NextResponse.json({ success: true, id: result.insertId });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });

    await query('DELETE FROM study_plans WHERE id = ? AND user_id = ?', [id, session.id]);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
