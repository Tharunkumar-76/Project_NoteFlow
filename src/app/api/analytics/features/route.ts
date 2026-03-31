import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const userId = session.id;

    // 1. Productivity Score Base (Past 30 days vs Today)
    const progResult = await query<any[]>(`
      SELECT 
        (SELECT SUM(duration_seconds) FROM activity_log WHERE user_id = ? AND action_type = 'POMODORO' AND DATE(created_at) = CURDATE()) as today_focus,
        (SELECT COUNT(*) FROM activity_log WHERE user_id = ? AND action_type IN ('VIEW_NOTE', 'WATCH_VIDEO') AND DATE(created_at) = CURDATE()) as today_items,
        AVG(daily_focus) as avg_focus,
        AVG(daily_items) as avg_items
      FROM (
        SELECT DATE(created_at) as date, 
               SUM(CASE WHEN action_type = 'POMODORO' THEN duration_seconds ELSE 0 END) as daily_focus,
               SUM(CASE WHEN action_type IN ('VIEW_NOTE', 'WATCH_VIDEO') THEN 1 ELSE 0 END) as daily_items
        FROM activity_log
        WHERE user_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY) AND created_at < CURDATE()
        GROUP BY DATE(created_at)
      ) daily_stats
    `, [userId, userId, userId]);
    

    const stats = progResult[0] || {};
    const todayFocus = Number(stats.today_focus || 0);
    const todayItems = Number(stats.today_items || 0);
    const avgFocus = Number(stats.avg_focus || 1); // Avoid div by 0
    const avgItems = Number(stats.avg_items || 1);
    
    // Normalize productivity score max 100
    const focusIndx = Math.min((todayFocus / avgFocus) * 50, 60); 
    const itemIndx = Math.min((todayItems / avgItems) * 50, 40);
    let productivityScore = Math.max(Math.round(focusIndx + itemIndx), 5); // baseline 5

    if (avgFocus === 1 && avgItems === 1 && todayFocus === 0 && todayItems === 0) productivityScore = 0;


    // 2. Activity Breakdown (Past 30 days)
    const breakdownSql = `
      SELECT action_type, COUNT(*) as count, SUM(duration_seconds) as duration
      FROM activity_log
      WHERE user_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
      GROUP BY action_type
    `;
    const breakdownRes = await query<any[]>(breakdownSql, [userId]);
    let notesRead = 0, videosWatched = 0, focusSessions = 0;
    
    breakdownRes.forEach(row => {
      if (row.action_type === 'VIEW_NOTE') notesRead = Number(row.count);
      if (row.action_type === 'WATCH_VIDEO') videosWatched = Number(row.count);
      if (row.action_type === 'POMODORO') focusSessions = Number(row.count); 
    });


    // 3. Time of Day Distribution (Past 30 Days)
    const timeOfDaySql = `
      SELECT 
        SUM(CASE WHEN HOUR(created_at) >= 5 AND HOUR(created_at) < 12 THEN 1 ELSE 0 END) as morning,
        SUM(CASE WHEN HOUR(created_at) >= 12 AND HOUR(created_at) < 17 THEN 1 ELSE 0 END) as afternoon,
        SUM(CASE WHEN HOUR(created_at) >= 17 AND HOUR(created_at) < 22 THEN 1 ELSE 0 END) as evening,
        SUM(CASE WHEN HOUR(created_at) >= 22 OR HOUR(created_at) < 5 THEN 1 ELSE 0 END) as night
      FROM activity_log
      WHERE user_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
    `;
    const todRes = await query<any[]>(timeOfDaySql, [userId]);
    const tod = todRes[0] || { morning: 0, afternoon: 0, evening: 0, night: 0 };


    // 4. Advanced Beta Features
    // A. Flow State Index: Look for back-to-back pomodoros (within 15 mins of each other)
    // We'll simplify this by calculating average pomodoros per active day as a proxy for flow state.
    const flowSql = `
      SELECT COUNT(*) as total_pomodoros, COUNT(DISTINCT DATE(created_at)) as active_days
      FROM activity_log
      WHERE user_id = ? AND action_type = 'POMODORO' AND created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
    `;
    const flowRes = await query<any[]>(flowSql, [userId]);
    const flowIndex = flowRes[0]?.active_days > 0 
      ? (flowRes[0].total_pomodoros / flowRes[0].active_days).toFixed(1) 
      : 0;

    // B. Knowledge Decay Tracker: Subjects studied more than 14 days ago, but not in last 7 days.
    const decaySql = `
      SELECT s.name, MAX(a.created_at) as last_studied
      FROM activity_log a
      JOIN subjects s ON a.item_id = s.id
      WHERE a.user_id = ? AND a.action_type = 'POMODORO'
      GROUP BY s.id, s.name
      HAVING last_studied < DATE_SUB(CURDATE(), INTERVAL 7 DAY)
      ORDER BY last_studied ASC
      LIMIT 3
    `;
    const decayRes = await query<any[]>(decaySql, [userId]);
    const decaySubjects = decayRes.map(r => r.name);


    // C. Active vs Passive Ratio
    const activePassiveSql = `
      SELECT 
        SUM(CASE WHEN action_type = 'POMODORO' THEN 1 ELSE 0 END) as active_count,
        SUM(CASE WHEN action_type IN ('VIEW_NOTE', 'WATCH_VIDEO') THEN 1 ELSE 0 END) as passive_count
      FROM activity_log
      WHERE user_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
    `;
    const apRes = await query<any[]>(activePassiveSql, [userId]);
    const active = Number(apRes[0]?.active_count || 0);
    const passive = Number(apRes[0]?.passive_count || 0);

    const totalActions = active + passive;
    const activeRatio = totalActions > 0 ? Math.round((active / totalActions) * 100) : 0;
    const passiveRatio = totalActions > 0 ? Math.round((passive / totalActions) * 100) : 0;

    // D. Monthly Study Comparison (User vs Class Average)
    const monthlySql = `
      SELECT SUM(duration_seconds) / 3600 as user_hours
      FROM activity_log
      WHERE user_id = ? AND action_type = 'POMODORO' AND created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
    `;
    const monthlyRes = await query<any[]>(monthlySql, [userId]);
    const userHours = Math.round(Number(monthlyRes[0]?.user_hours || 0));
    
    // Class Average Calculation
    const classAvgSql = `
      SELECT AVG(total_hours) as avg_hours
      FROM (
        SELECT SUM(duration_seconds) / 3600 as total_hours
        FROM activity_log
        WHERE action_type = 'POMODORO' AND created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
        GROUP BY user_id
      ) t
    `;
    const classAvgRes = await query<any[]>(classAvgSql, []);
    const avgHours = Math.round(Number(classAvgRes[0]?.avg_hours || 0));

    return NextResponse.json(JSON.parse(JSON.stringify({
      productivityScore,
      breakdown: { notesRead, videosWatched, focusSessions },
      timeOfDay: { 
        morning: Number(tod.morning || 0), 
        afternoon: Number(tod.afternoon || 0), 
        evening: Number(tod.evening || 0), 
        night: Number(tod.night || 0) 
      },
      betaFeatures: {
        flowStateIndex: Number(flowIndex),
        decaySubjects,
        learningRatio: { active: activeRatio, passive: passiveRatio },
        monthlyComparison: { userHours, avgHours }
      }
    }, (k, v) => typeof v === 'bigint' ? Number(v) : v)));

  } catch (error: any) {
    console.error("Features API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
