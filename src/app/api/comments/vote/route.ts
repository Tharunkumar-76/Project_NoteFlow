import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

// POST /api/comments/vote — Upvote or downvote a comment
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { commentId, voteType } = await req.json();
    if (!commentId || !['UP', 'DOWN'].includes(voteType)) {
      return NextResponse.json({ error: 'commentId and voteType (UP/DOWN) required' }, { status: 400 });
    }

    // Check existing vote
    const existing = await query<any[]>(
      'SELECT id, vote_type FROM comment_votes WHERE user_id = ? AND comment_id = ?',
      [session.id, commentId]
    );

    if (existing.length > 0) {
      if (existing[0].vote_type === voteType) {
        // Remove vote (toggle off)
        await query('DELETE FROM comment_votes WHERE id = ?', [existing[0].id]);
        return NextResponse.json({ success: true, action: 'removed' });
      } else {
        // Change vote
        await query('UPDATE comment_votes SET vote_type = ? WHERE id = ?', [voteType, existing[0].id]);
        return NextResponse.json({ success: true, action: 'changed' });
      }
    } else {
      // New vote
      await query(
        'INSERT INTO comment_votes (user_id, comment_id, vote_type) VALUES (?, ?, ?)',
        [session.id, commentId, voteType]
      );
      return NextResponse.json({ success: true, action: 'voted' });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
