import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { subjectId, durationMinutes } = await req.json();

    if (!durationMinutes) {
      return NextResponse.json({ error: 'Duration is required' }, { status: 400 });
    }

    // 1. Insert Pomodoro session
    await query(
      'INSERT INTO pomodoro_sessions (user_id, subject_id, duration_minutes) VALUES (?, ?, ?)',
      [session.id, subjectId || null, durationMinutes]
    );

    // 2. Handle Study Streak
    const streaks = await query<any[]>('SELECT * FROM study_streaks WHERE user_id = ?', [session.id]);
    
    // Determine if we need to update streak
    // To handle timezones correctly visually, we use the DB's CURRENT_DATE or format the date properly
    // It's safer to let the DB handle it if possible, but we can do it in JS.
    const now = new Date();
    // Use local Date string format YYYY-MM-DD for simpler comparison
    const tzOffset = now.getTimezoneOffset() * 60000;
    const localISOTime = (new Date(now.getTime() - tzOffset)).toISOString().slice(0, -1);
    const todayStr = localISOTime.split('T')[0]; 
    
    if (streaks.length === 0) {
      // First time studying
      await query(
        'INSERT INTO study_streaks (user_id, current_streak, longest_streak, last_study_date) VALUES (?, 1, 1, ?)',
        [session.id, todayStr]
      );
    } else {
      const streak = streaks[0];
      const lastStudyDate = streak.last_study_date ? new Date(streak.last_study_date) : null;
      let lastStudyStr = null;
      
      if (lastStudyDate) {
         // Format from DB Date object
         const lastTzOffset = lastStudyDate.getTimezoneOffset() * 60000;
         lastStudyStr = (new Date(lastStudyDate.getTime() - lastTzOffset)).toISOString().split('T')[0];
      }

      if (lastStudyStr !== todayStr) {
        // Did they study yesterday?
        const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const yTzOffset = yesterday.getTimezoneOffset() * 60000;
        const yesterdayStr = (new Date(yesterday.getTime() - yTzOffset)).toISOString().split('T')[0];

        let newCurrent = 1; // Broken streak, reset to 1
        if (lastStudyStr === yesterdayStr) {
          newCurrent = streak.current_streak + 1; // Continued streak
        }

        const newLongest = Math.max(newCurrent, streak.longest_streak);

        await query(
          'UPDATE study_streaks SET current_streak = ?, longest_streak = ?, last_study_date = ? WHERE user_id = ?',
          [newCurrent, newLongest, todayStr, session.id]
        );
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
