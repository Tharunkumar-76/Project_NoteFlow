import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';
import { validateString, validateId, validateEnum, validateOptionalInt, validationError } from '@/lib/validators';

const VALID_ITEM_TYPES = ['NOTE', 'IDEA', 'PAPER', 'EVENT', 'DOUBT', 'VIDEO', 'POLL'] as const;

// GET /api/comments?itemType=NOTE&itemId=1 — Fetch comments for an item
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    
    // Validate itemType against allowlist
    const itemTypeV = validateEnum(searchParams.get('itemType'), 'itemType', VALID_ITEM_TYPES);
    if (!itemTypeV.valid) return validationError(itemTypeV.error!);
    
    // Validate itemId as integer
    const itemIdV = validateId(searchParams.get('itemId'), 'itemId');
    if (!itemIdV.valid) return validationError(itemIdV.error!);

    const comments = await query<any[]>(
      `SELECT c.*, u.name as author_name, u.avatar_url as author_avatar, u.role as author_role,
        (SELECT COALESCE(SUM(CASE WHEN cv.vote_type = 'UP' THEN 1 WHEN cv.vote_type = 'DOWN' THEN -1 ELSE 0 END), 0)
         FROM comment_votes cv WHERE cv.comment_id = c.id) as vote_score,
        (SELECT cv.vote_type FROM comment_votes cv WHERE cv.comment_id = c.id AND cv.user_id = ?) as user_vote
      FROM comments c
      JOIN users u ON c.user_id = u.id
      WHERE c.item_type = ? AND c.item_id = ?
      ORDER BY c.parent_id IS NULL DESC, vote_score DESC, c.created_at ASC`,
      [session.id, itemTypeV.value, itemIdV.value]
    );

    // Build threaded structure
    const topLevel: any[] = [];
    const childMap: Record<number, any[]> = {};

    comments.forEach((c: any) => {
      c.replies = [];
      if (c.parent_id === null) {
        topLevel.push(c);
      } else {
        if (!childMap[c.parent_id]) childMap[c.parent_id] = [];
        childMap[c.parent_id].push(c);
      }
    });

    topLevel.forEach((c: any) => {
      c.replies = childMap[c.id] || [];
    });

    return NextResponse.json({ comments: topLevel, total: comments.length });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/comments — Create a comment
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    
    // Validate itemType against allowlist
    const itemTypeV = validateEnum(body.itemType, 'itemType', VALID_ITEM_TYPES);
    if (!itemTypeV.valid) return validationError(itemTypeV.error!);
    
    // Validate itemId as integer
    const itemIdV = validateId(body.itemId, 'itemId');
    if (!itemIdV.valid) return validationError(itemIdV.error!);
    
    // Validate and sanitize content (max 2000 chars)
    const contentV = validateString(body.content, 'Content', { minLength: 1, maxLength: 2000 });
    if (!contentV.valid) return validationError(contentV.error!);
    
    // Validate optional parentId
    const parentIdV = validateOptionalInt(body.parentId, 'Parent ID', { min: 1 });
    if (!parentIdV.valid) return validationError(parentIdV.error!);

    const result = await query<any>(
      'INSERT INTO comments (user_id, item_type, item_id, parent_id, content) VALUES (?, ?, ?, ?, ?)',
      [session.id, itemTypeV.value, itemIdV.value, parentIdV.value, contentV.value]
    );

    // Award 1 reputation point for commenting
    await query('UPDATE users SET reputation_points = reputation_points + 1 WHERE id = ?', [session.id]);
    await query(
      'INSERT INTO reputation_log (user_id, points, reason) VALUES (?, 1, ?)',
      [session.id, `Commented on a ${itemTypeV.value.toLowerCase()}`]
    );

    return NextResponse.json({ success: true, commentId: result.insertId });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE /api/comments — Delete own comment
export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    
    // Validate commentId as integer
    const commentIdV = validateId(body.commentId, 'commentId');
    if (!commentIdV.valid) return validationError(commentIdV.error!);

    // Only allow deleting own comment or admin
    const comment = await query<any[]>('SELECT user_id FROM comments WHERE id = ?', [commentIdV.value]);
    if (comment.length === 0) {
      return NextResponse.json({ error: 'Comment not found' }, { status: 404 });
    }
    if (comment[0].user_id !== session.id && session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
    }

    await query('DELETE FROM comments WHERE id = ?', [commentIdV.value]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
