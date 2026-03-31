import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';
import prisma from '@/lib/prisma';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const userId = session.id;

    // 1. Existing Study Hours & Items Viewed
    const sql = `
      SELECT 
        SUM(CASE WHEN action_type = 'POMODORO' AND created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) THEN duration_seconds ELSE 0 END) / 3600 AS current_study_hours,
        SUM(CASE WHEN action_type = 'POMODORO' AND created_at >= DATE_SUB(CURDATE(), INTERVAL 14 DAY) AND created_at < DATE_SUB(CURDATE(), INTERVAL 7 DAY) THEN duration_seconds ELSE 0 END) / 3600 AS previous_study_hours,
        COUNT(CASE WHEN action_type IN ('VIEW_NOTE', 'WATCH_VIDEO') AND created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY) THEN 1 END) AS current_items_viewed,
        COUNT(CASE WHEN action_type IN ('VIEW_NOTE', 'WATCH_VIDEO') AND created_at >= DATE_SUB(CURDATE(), INTERVAL 14 DAY) AND created_at < DATE_SUB(CURDATE(), INTERVAL 7 DAY) THEN 1 END) AS previous_items_viewed
      FROM activity_log
      WHERE user_id = ?
    `;

    const results = await query<any[]>(sql, [userId]);
    const row = results[0] || {};

    // 2. Upload Trends (Notes + Videos uploaded)
    const [currentNotes, prevNotes, currentVideos, prevVideos] = await Promise.all([
      prisma.notes.count({ where: { uploaded_by: userId, created_at: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } }),
      prisma.notes.count({ where: { uploaded_by: userId, created_at: { gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } }),
      prisma.videos.count({ where: { uploaded_by: userId, created_at: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } }),
      prisma.videos.count({ where: { uploaded_by: userId, created_at: { gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } } })
    ]);
    const currentUploads = currentNotes + currentVideos;
    const prevUploads = prevNotes + prevVideos;
    const uploadTrendsChange = currentUploads - prevUploads;

    // 3. Revision Completion %
    // Find how many revision logs completed in last 7 days vs topics due
    const currentRevisions = await prisma.revision_log.count({
      where: {
        revision_topics: { user_id: userId },
        revised_at: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
      }
    });
    // Simplified revision logic: completed / (completed + pending) * 100
    const pendingRevisions = await prisma.revision_topics.count({
      where: { user_id: userId, status: 'PENDING', next_revision_at: { lte: new Date() } }
    });
    const revisionTotal = currentRevisions + pendingRevisions;
    const revisionPercentage = revisionTotal > 0 ? Math.round((currentRevisions / revisionTotal) * 100) : 0;
    
    // Calculate previous 7 days revision percentage
    const prevCurrentRevisions = await prisma.revision_log.count({
      where: {
        revision_topics: { user_id: userId },
        revised_at: { 
          gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), 
          lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) 
        }
      }
    });
    
    // For previous pending, we estimate by taking topics that were due before 7 days ago
    const prevPendingRevisions = await prisma.revision_topics.count({
      where: { 
        user_id: userId, 
        status: 'PENDING', 
        next_revision_at: { lte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } 
      }
    });
    
    const prevRevisionTotal = prevCurrentRevisions + prevPendingRevisions;
    const prevRevisionPercentage = prevRevisionTotal > 0 ? Math.round((prevCurrentRevisions / prevRevisionTotal) * 100) : 0;
    const revisionChange = revisionPercentage - prevRevisionPercentage;

    // 4. Bookmarking Activity
    const currentBookmarks = await prisma.bookmarks.count({
      where: { user_id: userId, created_at: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } }
    });
    const prevBookmarks = await prisma.bookmarks.count({
      where: { user_id: userId, created_at: { gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } }
    });
    const bookmarkChange = currentBookmarks - prevBookmarks;

    const overview = {
      study_hours: parseFloat(row.current_study_hours || 0).toFixed(1),
      study_hours_change: parseFloat(row.current_study_hours || 0) - parseFloat(row.previous_study_hours || 0),
      items_viewed: Number(row.current_items_viewed || 0),
      items_viewed_change: Number(row.current_items_viewed || 0) - Number(row.previous_items_viewed || 0),
      upload_trends: currentUploads,
      upload_trends_change: uploadTrendsChange,
      revision_completion: revisionPercentage,
      revision_completion_change: revisionChange,
      bookmarks_count: currentBookmarks,
      bookmarks_change: bookmarkChange,
    };

    return NextResponse.json(JSON.parse(JSON.stringify(overview, (k, v) => typeof v === 'bigint' ? Number(v) : v)));
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
