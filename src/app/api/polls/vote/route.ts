import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

// POST /api/polls/vote — Cast a vote on a poll
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { pollId, optionId } = await req.json();
    if (!pollId || !optionId) {
      return NextResponse.json({ error: 'pollId and optionId required' }, { status: 400 });
    }

    // Check if poll is still active (not expired)
    const poll = await query<any[]>('SELECT expires_at FROM polls WHERE id = ?', [pollId]);
    if (poll.length === 0) {
      return NextResponse.json({ error: 'Poll not found' }, { status: 404 });
    }
    if (poll[0].expires_at && new Date(poll[0].expires_at) < new Date()) {
      return NextResponse.json({ error: 'Poll has expired' }, { status: 400 });
    }

    // Check if already voted
    const existingVote = await query<any[]>(
      'SELECT id FROM poll_votes WHERE poll_id = ? AND user_id = ?',
      [pollId, session.id]
    );

    if (existingVote.length > 0) {
      // Update vote
      await query(
        'UPDATE poll_votes SET option_id = ? WHERE poll_id = ? AND user_id = ?',
        [optionId, pollId, session.id]
      );
      return NextResponse.json({ success: true, action: 'changed' });
    } else {
      // New vote
      await query(
        'INSERT INTO poll_votes (poll_id, option_id, user_id) VALUES (?, ?, ?)',
        [pollId, optionId, session.id]
      );
      return NextResponse.json({ success: true, action: 'voted' });
    }
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
