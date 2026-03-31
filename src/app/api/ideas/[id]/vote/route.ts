import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const ideaId = parseInt(id);
    const { voteType } = await req.json();

    if (!['UP', 'DOWN'].includes(voteType)) {
      return NextResponse.json({ error: 'Invalid vote type' }, { status: 400 });
    }

    // Check existing vote
    const existing = await query<{ id: number; vote_type: string }[]>(
      'SELECT id, vote_type FROM idea_votes WHERE idea_id = ? AND user_id = ?',
      [ideaId, session.id]
    );

    if (existing.length > 0) {
      if (existing[0].vote_type === voteType) {
        // Remove vote (toggle off)
        await query('DELETE FROM idea_votes WHERE id = ?', [existing[0].id]);
        const delta = voteType === 'UP' ? -1 : 1;
        await query('UPDATE ideas SET upvotes = upvotes + ? WHERE id = ?', [delta, ideaId]);
      } else {
        // Change vote
        await query('UPDATE idea_votes SET vote_type = ? WHERE id = ?', [voteType, existing[0].id]);
        const delta = voteType === 'UP' ? 2 : -2;
        await query('UPDATE ideas SET upvotes = upvotes + ? WHERE id = ?', [delta, ideaId]);
      }
    } else {
      // New vote
      await query(
        'INSERT INTO idea_votes (idea_id, user_id, vote_type) VALUES (?, ?, ?)',
        [ideaId, session.id, voteType]
      );
      const delta = voteType === 'UP' ? 1 : -1;
      await query('UPDATE ideas SET upvotes = upvotes + ? WHERE id = ?', [delta, ideaId]);

      // Award reputation to idea author for upvote
      if (voteType === 'UP') {
        const ideas = await query<{ author_id: number }[]>(
          'SELECT author_id FROM ideas WHERE id = ?',
          [ideaId]
        );
        if (ideas.length > 0 && ideas[0].author_id !== session.id) {
          await query(
            'INSERT INTO reputation_log (user_id, points, reason) VALUES (?, 3, ?)',
            [ideas[0].author_id, 'Idea was upvoted']
          );
          await query(
            'UPDATE users SET reputation_points = reputation_points + 3 WHERE id = ?',
            [ideas[0].author_id]
          );
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Vote error:', error);
    return NextResponse.json({ error: 'Failed to vote' }, { status: 500 });
  }
}
