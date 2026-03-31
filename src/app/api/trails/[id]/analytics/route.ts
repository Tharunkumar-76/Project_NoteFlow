import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

// GET - Fetch real analytics for a trail (curator only)
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const trailId = parseInt(id);

    // Verify this user is the trail creator
    const trailRows = await query<any[]>(
      `SELECT created_by FROM knowledge_trails WHERE id = ?`,
      [trailId]
    );
    if (trailRows.length === 0) {
      return NextResponse.json({ error: 'Trail not found' }, { status: 404 });
    }
    if (Number(trailRows[0].created_by) !== session.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // 1. Total Views
    const viewRows = await query<any[]>(
      `SELECT COUNT(*) as total_views FROM trail_views WHERE trail_id = ?`,
      [trailId]
    );
    const totalViews = Number(viewRows[0]?.total_views || 0);

    // 2. Completion Rate
    // Users who completed ALL nodes vs users who started at least one node
    const nodeCountRows = await query<any[]>(
      `SELECT COUNT(*) as total_nodes FROM trail_nodes WHERE trail_id = ?`,
      [trailId]
    );
    const totalNodes = Number(nodeCountRows[0]?.total_nodes || 0);

    let completionRate = 0;
    if (totalNodes > 0) {
      const completionRows = await query<any[]>(
        `SELECT 
          COUNT(DISTINCT tp_started.user_id) as started_users,
          (SELECT COUNT(*) FROM (
            SELECT user_id FROM trail_progress WHERE trail_id = ? GROUP BY user_id HAVING COUNT(DISTINCT node_id) = ?
          ) as completers) as completed_users
         FROM trail_progress tp_started
         WHERE tp_started.trail_id = ?`,
        [trailId, totalNodes, trailId]
      );
      const started = Number(completionRows[0]?.started_users || 0);
      const completed = Number(completionRows[0]?.completed_users || 0);
      completionRate = started > 0 ? Math.round((completed / started) * 100) : 0;
    }

    // 3. Bookmark Count
    const bookmarkRows = await query<any[]>(
      `SELECT COUNT(*) as total_bookmarks FROM bookmarks WHERE item_type = 'TRAIL' AND item_id = ?`,
      [trailId]
    );
    const totalBookmarks = Number(bookmarkRows[0]?.total_bookmarks || 0);

    // 4. Weekly chart data (last 7 days)
    const chartRows = await query<any[]>(
      `SELECT DATE(viewed_at) as view_date, COUNT(*) as views
       FROM trail_views
       WHERE trail_id = ? AND viewed_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
       GROUP BY DATE(viewed_at)
       ORDER BY view_date ASC`,
      [trailId]
    );

    // Build full 7-day array (fill missing days with 0)
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const chartData = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const match = chartRows.find((r: any) => {
        const rd = r.view_date instanceof Date ? r.view_date.toISOString().split('T')[0] : String(r.view_date);
        return rd === dateStr;
      });
      chartData.push({
        name: dayNames[d.getDay()],
        views: match ? Number(match.views) : 0,
      });
    }

    return NextResponse.json({
      totalViews,
      completionRate,
      totalBookmarks,
      chartData,
    });
  } catch (error: any) {
    console.error('Fetch trail analytics error:', error?.message || error);
    return NextResponse.json({ error: 'Failed to load analytics' }, { status: 500 });
  }
}
