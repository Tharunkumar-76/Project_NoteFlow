import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Get daily activity counts for the last 7 days
    const dailySql = `
      SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS day_str, COUNT(*) AS count,
        SUM(CASE WHEN action_type = 'POMODORO' THEN duration_seconds ELSE 0 END) / 60 AS focus_minutes,
        SUM(CASE WHEN action_type = 'REVISION_COMPLETED' THEN 1 ELSE 0 END) AS revisions
      FROM activity_log
      WHERE user_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
      GROUP BY day_str
      ORDER BY day_str ASC
    `;
    const daily = await query<any[]>(dailySql, [session.id]);

    // Compute current streak (consecutive days with at least 1 activity)
    const streakSql = `
      SELECT DISTINCT DATE(created_at) AS day
      FROM activity_log
      WHERE user_id = ?
      ORDER BY day DESC
      LIMIT 90
    `;
    const streakDays = await query<any[]>(streakSql, [session.id]);

    let currentStreak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < streakDays.length; i++) {
      const expected = new Date(today);
      expected.setDate(expected.getDate() - i);
      const dayDate = new Date(streakDays[i].day);
      dayDate.setHours(0, 0, 0, 0);
      
      if (dayDate.getTime() === expected.getTime()) {
        currentStreak++;
      } else {
        break;
      }
    }

    // Most active day of the week
    const mostActiveDaySql = `
      SELECT DAYNAME(created_at) AS day_name, COUNT(*) AS cnt
      FROM activity_log
      WHERE user_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
      GROUP BY DAYNAME(created_at)
      ORDER BY cnt DESC
      LIMIT 1
    `;
    const mostActive = await query<any[]>(mostActiveDaySql, [session.id]);

    // Peak hour
    const peakHourSql = `
      SELECT HOUR(created_at) AS hour, COUNT(*) AS cnt
      FROM activity_log
      WHERE user_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
      GROUP BY HOUR(created_at)
      ORDER BY cnt DESC
      LIMIT 1
    `;
    const peakHour = await query<any[]>(peakHourSql, [session.id]);

    // Total lifetime stats
    const lifetimeSql = `
      SELECT 
        COUNT(*) AS total_activities,
        SUM(CASE WHEN action_type = 'POMODORO' THEN duration_seconds ELSE 0 END) / 3600 AS total_hours,
        COUNT(DISTINCT DATE(created_at)) AS active_days
      FROM activity_log
      WHERE user_id = ?
    `;
    const lifetime = await query<any[]>(lifetimeSql, [session.id]);

    // Format daily data for the bar chart (fill missing days with 0)
    const chartData = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dStr = new Date(d.getTime() - (d.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
      const dayData = daily.find(row => row.day_str === dStr);
      chartData.push({
        label: d.toLocaleDateString('en-US', { weekday: 'short' }),
        date: dStr,
        count: dayData ? Number(dayData.count) : 0,
        focus_minutes: dayData ? Math.round(Number(dayData.focus_minutes || 0)) : 0,
        revisions: dayData ? Number(dayData.revisions || 0) : 0,
      });
    }

    return NextResponse.json({
      chart: chartData,
      streak: currentStreak,
      insights: {
        most_active_day: mostActive[0]?.day_name || null,
        peak_hour: peakHour[0]?.hour !== undefined ? Number(peakHour[0].hour) : null,
        total_activities: Number(lifetime[0]?.total_activities || 0),
        total_hours: parseFloat(lifetime[0]?.total_hours || 0).toFixed(1),
        active_days: Number(lifetime[0]?.active_days || 0),
      }
    });
  } catch (error: any) {
    console.error("Weekly API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
