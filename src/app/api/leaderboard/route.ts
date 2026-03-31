import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';
import { enforceApiFeature } from '@/lib/feature-guard';

// Safely convert BigInt values from Prisma raw queries to Numbers for JSON serialization
const safeStringify = (obj: any) =>
  JSON.parse(
    JSON.stringify(obj, (_key, value) => {
      if (typeof value === 'bigint') return Number(value);
      return value;
    })
  );

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const featureCheck = await enforceApiFeature('enable_leaderboard');
  if (featureCheck) return featureCheck;

  const { searchParams } = new URL(req.url);
  const period = searchParams.get('period') || 'all';
  const roleFilter = searchParams.get('role') || 'ALL';

  try {
    let dateCondition = '';
    if (period === 'week') {
      dateCondition = 'AND rl.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)';
    } else if (period === 'month') {
      dateCondition = 'AND rl.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)';
    }

    let roleCondition = '';
    let roleConditionNoAlias = '';
    if (roleFilter === 'STUDENT') { roleCondition = "AND u.role = 'STUDENT'"; roleConditionNoAlias = "AND role = 'STUDENT'"; }
    else if (roleFilter === 'TEACHER') { roleCondition = "AND u.role = 'TEACHER'"; roleConditionNoAlias = "AND role = 'TEACHER'"; }

    let rankings: any[];

    if (period === 'all') {
      // For all-time, just use the stored reputation_points
      rankings = await query(
        `SELECT u.id, u.name, u.role, u.department, u.avatar_url,
                u.reputation_points as points
         FROM users u
         WHERE u.role IN ('STUDENT','TEACHER') ${roleCondition}
         ORDER BY u.reputation_points DESC
         LIMIT 50`,
        []
      );
    } else {
      // For week/month, aggregate from reputation_log
      rankings = await query(
        `SELECT u.id, u.name, u.role, u.department, u.avatar_url,
                COALESCE(SUM(rl.points), 0) as points
         FROM users u
         LEFT JOIN reputation_log rl ON rl.user_id = u.id ${dateCondition}
         WHERE u.role IN ('STUDENT','TEACHER') ${roleCondition}
         GROUP BY u.id
         HAVING points > 0
         ORDER BY points DESC
         LIMIT 50`,
        []
      );
    }

    // Find the requesting user's rank
    let myRank = null;
    const myIndex = rankings.findIndex((r: any) => Number(r.id) === session.id);
    if (myIndex !== -1) {
      myRank = { rank: myIndex + 1, ...rankings[myIndex] };
    } else {
      // User not in top 50, find their rank
      let myPoints: any[];
      if (period === 'all') {
        myPoints = await query(
          `SELECT reputation_points as points FROM users WHERE id = ?`,
          [session.id]
        );
      } else {
        myPoints = await query(
          `SELECT COALESCE(SUM(points), 0) as points FROM reputation_log WHERE user_id = ? ${dateCondition.replace('AND ', '')}`,
          [session.id]
        );
      }
      const pts = Number(myPoints[0]?.points) || 0;
      
      let countAbove: any[];
      if (period === 'all') {
        countAbove = await query(
          `SELECT COUNT(*) as cnt FROM users WHERE reputation_points > ? AND role IN ('STUDENT','TEACHER') ${roleConditionNoAlias}`,
          [pts]
        );
      } else {
        countAbove = await query(
          `SELECT COUNT(*) as cnt FROM (
            SELECT u.id, COALESCE(SUM(rl.points), 0) as pts
            FROM users u
            LEFT JOIN reputation_log rl ON rl.user_id = u.id ${dateCondition}
            WHERE u.role IN ('STUDENT','TEACHER') ${roleCondition}
            GROUP BY u.id
            HAVING pts > ?
          ) sub`,
          [pts]
        );
      }

      myRank = {
        rank: Number(countAbove[0]?.cnt || 0) + 1,
        id: session.id,
        name: session.name,
        role: session.role,
        department: session.department,
        avatar_url: session.avatar_url,
        points: pts
      };
    }

    // Total users for percentile
    const totalUsers = await query<any[]>(
      `SELECT COUNT(*) as cnt FROM users WHERE role IN ('STUDENT','TEACHER') ${roleConditionNoAlias}`,
      []
    );
    const total = Number(totalUsers[0]?.cnt) || 1;
    const percentile = Math.round(((total - (myRank?.rank || total)) / total) * 100);

    return NextResponse.json(safeStringify({
      success: true,
      rankings,
      myRank: { ...myRank, percentile },
      total
    }));
  } catch (error: any) {
    console.error('Leaderboard error:', error);
    return NextResponse.json({ error: 'Failed to load leaderboard' }, { status: 500 });
  }
}
