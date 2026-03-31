import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = session.id;
    const today = new Date();
    
    // Day of week matches enum 'MONDAY', 'TUESDAY', etc.
    const dayOfWeek = today.toLocaleString('en-US', { weekday: 'long' }).toUpperCase() as any;

    // 1. Fetch user's enrolled subject IDs
    const enrollments = await prisma.enrollments.findMany({
      where: { student_id: userId },
      select: { subject_id: true }
    });
    const enrolledSubjectIds = enrollments.map(e => e.subject_id);

    // 2. Today's Study Plan
    const studyPlan = await prisma.study_plans.findMany({
      where: {
        user_id: userId,
        day_of_week: dayOfWeek
      },
      include: { subjects: true },
      orderBy: { start_time: 'asc' }
    });

    // ─────────────────────────────────────────────────────────────────────────
    // 3. SINGLE SOURCE OF TRUTH: Revision Due Today
    //    IMPORTANT: We query `revision_topics` here (same table the /revision
    //    page uses). Previously this read from `note_reviews` (a different table)
    //    causing the "1 topic vs All caught up" contradiction. Now both the
    //    dashboard widget AND the revision page derive counts from the same data.
    // ─────────────────────────────────────────────────────────────────────────
    const revisionDueRaw = await query<any[]>(
      `SELECT r.id, r.topic_name, r.next_revision_at, r.revision_count,
              s.name as subject_name, s.course_code
       FROM revision_topics r
       LEFT JOIN subjects s ON r.subject_id = s.id
       WHERE r.user_id = ? AND r.status = 'PENDING' AND r.next_revision_at <= CURDATE()
       ORDER BY r.next_revision_at ASC
       LIMIT 5`,
      [userId]
    );

    // 4. Overall Study Streak (with freshness validation using strictly UTC matching)
    const streakResult = await prisma.study_streaks.findUnique({
      where: { user_id: userId }
    });

    let validatedStreak = { current_streak: 0, longest_streak: 0 };
    if (streakResult) {
      const now = new Date();
      const todayStr = now.toISOString().split('T')[0];
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      let lastStr: string | null = null;
      if (streakResult.last_study_date) {
        lastStr = new Date(streakResult.last_study_date).toISOString().split('T')[0];
      }

      validatedStreak = {
        current_streak: (lastStr === todayStr || lastStr === yesterdayStr) ? (streakResult.current_streak ?? 0) : 0,
        longest_streak: streakResult.longest_streak ?? 0
      };
    }

    // 5. Active Community Polls (Filter by enrolled subjects if applicable, or general)
    const activePolls = await prisma.polls.findMany({
      where: {
        expires_at: { gt: new Date() },
        ...(enrolledSubjectIds.length > 0
          ? {
              OR: [
                { subject_id: null },
                { subject_id: { in: enrolledSubjectIds } }
              ]
            }
          : {})
      },
      include: { users: true, _count: { select: { poll_votes: true } } },
      orderBy: { created_at: 'desc' },
      take: 3
    });

    // 6. Recent Doubts from Space (Filtered by enrollments, or all public if no enrollments)
    const recentDoubts = await prisma.doubts.findMany({
      where: {
        is_public: true,
        ...(enrolledSubjectIds.length > 0
          ? { subject_id: { in: enrolledSubjectIds } }
          : {})
      },
      include: {
        users_doubts_asked_byTousers: true,
        subjects: true
      },
      orderBy: { created_at: 'desc' },
      take: 3
    });

    // 7. Upcoming Events
    const upcomingEvents = await prisma.events.findMany({
      where: {
        date_time: { gte: new Date() }
      },
      orderBy: { date_time: 'asc' },
      take: 3
    });

    // 8. Recent Bookmarks
    const recentBookmarksRaw = await prisma.bookmarks.findMany({
      where: { user_id: userId },
      orderBy: { created_at: 'desc' },
      take: 4
    });

    // 9. Study Goals
    const studyGoals = await prisma.study_goals.findMany({
      where: { user_id: userId },
      include: { subjects: true },
      orderBy: { target_date: 'asc' },
      take: 4
    });

    // 10. Study Stats (Weekly Hours, Peak Hour)
    const weeklyHoursRes = await query<any[]>(`
      SELECT SUM(duration_seconds)/3600 as hours 
      FROM activity_log 
      WHERE user_id = ? AND action_type = 'POMODORO' AND created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
    `, [userId]);
    const peakHourRes = await query<any[]>(`
      SELECT HOUR(created_at) as h, COUNT(*) as c 
      FROM activity_log 
      WHERE user_id = ? AND created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) 
      GROUP BY HOUR(created_at) 
      ORDER BY c DESC LIMIT 1
    `, [userId]);
    
    // Attempt to find a favorite subject from pomodoros, else fallback
    const favSubjectRes = await query<any[]>(`
      SELECT s.name as subject_name
      FROM activity_log a
      JOIN subjects s ON a.item_id = s.id
      WHERE a.user_id = ? AND a.action_type = 'POMODORO' AND a.created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
      GROUP BY s.id, s.name
      ORDER BY SUM(a.duration_seconds) DESC LIMIT 1
    `, [userId]);

    let favSubjectName = favSubjectRes[0]?.subject_name;
    if (!favSubjectName && enrolledSubjectIds.length > 0) {
      favSubjectName = (await prisma.subjects.findUnique({ where: { id: enrolledSubjectIds[0] }, select: { name: true } }))?.name || "General Studies";
    }

    const studyStats = {
      weekly_hours: weeklyHoursRes[0]?.hours ? parseFloat(weeklyHoursRes[0].hours).toFixed(1) : "0.0",
      peak_hour: peakHourRes[0] ? peakHourRes[0].h : null,
      favorite_subject: favSubjectName || "General Studies"
    };

    // 11. Course Progress (Real calculation based on enrollment and activity log)
    const courseProgressRaw = await prisma.subjects.findMany({
      where: { id: { in: enrolledSubjectIds } },
      select: { id: true, name: true, course_code: true }
    });

    const courseProgress = await Promise.all(courseProgressRaw.map(async s => {
      // Get total notes + videos for this subject
      const totalNotes = await prisma.notes.count({ where: { subject_id: s.id } });
      const totalVideos = await prisma.videos.count({ where: { subject_id: s.id } });
      const totalItems = totalNotes + totalVideos;

      // Get viewed notes + videos for this subject by user
      const viewedItemsRaw = await query<any[]>(`
        SELECT COUNT(DISTINCT a.item_id, a.action_type) as viewed_count
        FROM activity_log a
        WHERE a.user_id = ? AND (
          (a.action_type = 'VIEW_NOTE' AND a.item_id IN (SELECT id FROM notes WHERE subject_id = ?))
          OR
          (a.action_type = 'WATCH_VIDEO' AND a.item_id IN (SELECT id FROM videos WHERE subject_id = ?))
        )
      `, [userId, s.id, s.id]);
      
      const viewedItems = Number(viewedItemsRaw[0]?.viewed_count || 0);
      const progress = totalItems > 0 ? Math.round((viewedItems / totalItems) * 100) : 0;

      return {
        subject_id: s.id,
        subject_name: s.name,
        course_code: s.course_code,
        progress_percentage: progress
      };
    }));

    // Safely map BigInt and Date values
    const safeStringify = (obj: any) =>
      JSON.parse(
        JSON.stringify(obj, (key, value) => {
          if (typeof value === 'bigint') return Number(value);
          return value;
        })
      );

    const mappedStudyPlan = studyPlan.map(sp => {
      // Extract HH:MM from TIME columns (come as strings like "09:00:00" or Date objects)
      const extractTime = (val: any): string => {
        if (!val) return '00:00';
        const str = val.toString();
        // Match HH:MM from "HH:MM:SS" or similar time strings
        const timeMatch = str.match(/(\d{1,2}:\d{2})/);
        if (timeMatch) return timeMatch[1].padStart(5, '0');
        // Fallback: try Date parsing
        const d = new Date(str);
        if (!isNaN(d.getTime())) return d.toLocaleTimeString('en-US', { timeZone: 'UTC', hour12: false, hour: '2-digit', minute: '2-digit' });
        return '00:00';
      };

      let hash = 0;
      const code = sp.subjects?.course_code || '';
      for (let i = 0; i < code.length; i++) hash = code.charCodeAt(i) + ((hash << 5) - hash);
      const color = code ? '#' + Math.floor(Math.abs((Math.sin(hash) * 16777215) % 16777215)).toString(16).padStart(6, '0') : '#6366f1';

      return {
        ...sp,
        subject_name: sp.subjects?.name || '',
        subject_color: color,
        start_time: extractTime(sp.start_time),
        end_time: extractTime(sp.end_time)
      };
    });

    // Map revision due items – now sourced from revision_topics (matches the revision page)
    const mappedRevisionDue = revisionDueRaw.map((r: any) => ({
      id: r.id,
      topic_name: r.topic_name,
      subject_name: r.subject_name || 'Unknown Subject',
      next_revision_at: r.next_revision_at,
      revision_count: r.revision_count ?? 0
    }));

    const mappedActivePolls = activePolls.map(p => ({
      id: p.id,
      question: p.question,
      poll_type: p.poll_type,
      author_name: p.users?.name || 'Unknown user',
      total_votes: p._count.poll_votes
    }));

    const mappedStudyGoals = studyGoals.map(g => ({
      id: g.id,
      title: g.title,
      is_completed: g.is_completed,
      target_date: g.target_date,
      subject_name: g.subjects?.name || 'General Goal'
    }));

    const mappedRecentDoubts = recentDoubts.map(d => ({
      id: d.id,
      title: d.title,
      created_at: d.created_at,
      asked_by_name: d.users_doubts_asked_byTousers?.name || 'Anonymous',
      subject_name: d.subjects?.name || 'General'
    }));

    const mappedUpcomingEvents = upcomingEvents.map(e => ({
      id: e.id,
      title: e.title,
      start_time: e.date_time,
      event_type: e.event_type,
      cover_image: e.cover_image
    }));

    // Enhance bookmarks with titles
    const enhancedBookmarks = await Promise.all(recentBookmarksRaw.map(async (bk) => {
      let title = 'Unknown Item';
      let link = '#';
      if (bk.item_type === 'NOTE') {
        const n = await prisma.notes.findUnique({ where: { id: bk.item_id }, select: { title: true }});
        if (n) { title = n.title; link = `/notes/${bk.item_id}`; }
      } else if (bk.item_type === 'VIDEO') {
        const v = await prisma.videos.findUnique({ where: { id: bk.item_id }, select: { title: true }});
        if (v) { title = v.title; link = '/videos'; }
      } else if (bk.item_type === 'DOUBT') {
        const d = await prisma.doubts.findUnique({ where: { id: bk.item_id }, select: { title: true }});
        if (d) { title = d.title || 'Untitled'; link = '/space'; }
      } else if (bk.item_type === 'TRAIL') {
        const t = await prisma.knowledge_trails.findUnique({ where: { id: bk.item_id }, select: { title: true }});
        if (t) { title = t.title; link = '/hub?tab=trails'; }
      }
      return { ...bk, title, link };
    }));

    return NextResponse.json(safeStringify({
      success: true,
      data: {
        userName: session.name,
        role: session.role,
        studyPlan: mappedStudyPlan,
        revisionDue: mappedRevisionDue,
        // Single source of truth count — derived from the same array, never from a separate query
        revisionDueCount: mappedRevisionDue.length,
        streak: validatedStreak,
        activePolls: mappedActivePolls,
        recentDoubts: mappedRecentDoubts,
        upcomingEvents: mappedUpcomingEvents,
        recentBookmarks: enhancedBookmarks,
        studyGoals: mappedStudyGoals,
        studyStats,
        courseProgress
      }
    }));

  } catch (error: any) {
    console.error('Dashboard Error:', error);
    return NextResponse.json({ error: 'Failed to fetch dashboard data' }, { status: 500 });
  }
}

