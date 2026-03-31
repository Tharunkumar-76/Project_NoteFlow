import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const streaks = await query<any[]>('SELECT * FROM study_streaks WHERE user_id = ?', [session.id]);
    
    const now = new Date();
    const tzOffset = now.getTimezoneOffset() * 60000;
    const todayStr = (new Date(now.getTime() - tzOffset)).toISOString().split('T')[0];
    
    let current = 0;
    let longest = 0;
    
    if (streaks.length > 0) {
      const s = streaks[0];
      longest = s.longest_streak;
      
      const lastDate = s.last_study_date ? new Date(s.last_study_date) : null;
      let lastStr = null;
      
      if (lastDate) {
         const lastTzOffset = lastDate.getTimezoneOffset() * 60000;
         lastStr = (new Date(lastDate.getTime() - lastTzOffset)).toISOString().split('T')[0];
      }
      
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const yTzOffset = yesterday.getTimezoneOffset() * 60000;
      const yesterdayStr = (new Date(yesterday.getTime() - yTzOffset)).toISOString().split('T')[0];

      if (lastStr === todayStr || lastStr === yesterdayStr) {
        current = s.current_streak;
      } else {
        // Streak broken
        current = 0;
      }
    }

    // Get today's pomodoro total minutes
    const todaySessions = await query<any[]>(
      `SELECT SUM(duration_minutes) as total_minutes 
       FROM pomodoro_sessions 
       WHERE user_id = ? AND DATE(completed_at) = CURDATE()`, 
      [session.id]
    );

    return NextResponse.json({ 
      current_streak: current, 
      longest_streak: longest,
      today_minutes: parseInt(todaySessions[0]?.total_minutes || 0, 10)
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
