import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

// GET - Fetch comments for a specific trail node
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const url = new URL(req.url);
    const nodeId = url.searchParams.get('nodeId');

    if (!nodeId) {
      return NextResponse.json({ error: 'nodeId is required' }, { status: 400 });
    }

    const comments = await query<any[]>(
      `SELECT tc.id, tc.content, tc.parent_id, tc.created_at, tc.user_id, tc.node_id,
        u.name AS author_name, u.avatar_url AS author_avatar,
        (SELECT kt.created_by FROM knowledge_trails kt WHERE kt.id = tc.trail_id) AS trail_creator_id
       FROM trail_comments tc
       JOIN users u ON tc.user_id = u.id
       WHERE tc.trail_id = ? AND tc.node_id = ?
       ORDER BY tc.created_at ASC`,
      [parseInt(id), parseInt(nodeId)]
    );

    // Convert BigInt
    const cleaned = comments.map((c: any) => {
      const obj: any = {};
      for (const [key, value] of Object.entries(c)) {
        obj[key] = typeof value === 'bigint' ? Number(value) : value;
      }
      return obj;
    });

    // Build threaded structure: top-level comments with nested replies
    const topLevel = cleaned.filter((c: any) => !c.parent_id);
    const replies = cleaned.filter((c: any) => c.parent_id);

    const threaded = topLevel.map((comment: any) => ({
      ...comment,
      replies: replies.filter((r: any) => r.parent_id === comment.id),
    }));

    return NextResponse.json({ comments: threaded });
  } catch (error: any) {
    console.error('Fetch trail comments error:', error?.message || error);
    return NextResponse.json({ comments: [] });
  }
}

// POST - Create a new comment on a trail node
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const { nodeId, content, parentId } = await req.json();

    if (!nodeId || !content?.trim()) {
      return NextResponse.json({ error: 'nodeId and content are required' }, { status: 400 });
    }

    await query(
      `INSERT INTO trail_comments (trail_id, node_id, user_id, content, parent_id) VALUES (?, ?, ?, ?, ?)`,
      [parseInt(id), parseInt(nodeId), session.id, content.trim(), parentId || null]
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Create trail comment error:', error?.message || error);
    return NextResponse.json({ error: 'Failed to post comment' }, { status: 500 });
  }
}
