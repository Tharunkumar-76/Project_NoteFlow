import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const trails = await query<any[]>(
      `SELECT kt.*, u.name AS author_name, u.avatar_url AS author_avatar, s.name AS subject_name
       FROM knowledge_trails kt
       JOIN users u ON kt.created_by = u.id
       LEFT JOIN subjects s ON kt.subject_id = s.id
       WHERE kt.id = ?`,
      [parseInt(id)]
    );

    if (trails.length === 0) {
      return NextResponse.json({ error: 'Trail not found' }, { status: 404 });
    }

    // Get trail nodes with their linked doubts and any verified answer
    const nodes = await query<any[]>(
      `SELECT tn.*, d.title AS doubt_title, d.question AS doubt_content, 
        u.name AS doubt_author, d.subject_id,
        (SELECT answer FROM doubt_answers WHERE doubt_id = d.id AND is_verified = TRUE ORDER BY upvotes DESC LIMIT 1) AS verified_answer
       FROM trail_nodes tn
       JOIN doubts d ON tn.doubt_id = d.id
       JOIN users u ON d.asked_by = u.id
       WHERE tn.trail_id = ?
       ORDER BY tn.sort_order ASC`,
      [parseInt(id)]
    );

    // Convert BigInt values to Numbers for JSON serialization
    const cleanBigInt = (obj: any) => {
      const cleaned: any = {};
      for (const [key, value] of Object.entries(obj)) {
        cleaned[key] = typeof value === 'bigint' ? Number(value) : value;
      }
      return cleaned;
    };

    const trail = cleanBigInt(trails[0]);
    const cleanedNodes = nodes.map(cleanBigInt);

    // Record a view for analytics (non-blocking, one per user per day)
    try {
      const session = await getSession();
      if (session) {
        await query(
          `INSERT IGNORE INTO trail_views (trail_id, user_id, viewed_at) VALUES (?, ?, CURDATE())`,
          [parseInt(id), session.id]
        );
      }
    } catch { /* silently fail — view tracking should never block trail loading */ }

    return NextResponse.json({ trail: { ...trail, nodes: cleanedNodes } });
  } catch (error: any) {
    console.error('Fetch trail detail error:', error?.message || error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { getSession } = await import('@/lib/auth');
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    const trailResult = await query<any[]>('SELECT created_by FROM knowledge_trails WHERE id = ?', [parseInt(id)]);
    if (trailResult.length === 0) {
      return NextResponse.json({ error: 'Trail not found' }, { status: 404 });
    }

    const created_by = trailResult[0].created_by;
    if (session.id !== created_by && session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await query('DELETE FROM trail_nodes WHERE trail_id = ?', [parseInt(id)]);
    await query('DELETE FROM knowledge_trails WHERE id = ?', [parseInt(id)]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Delete trail error:', error);
    return NextResponse.json({ error: 'Failed to delete trail' }, { status: 500 });
  }
}
