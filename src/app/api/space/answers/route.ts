import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { doubtId, answer } = await req.json();

    if (!doubtId || !answer) {
      return NextResponse.json({ error: 'Doubt ID and answer are required' }, { status: 400 });
    }

    // Verify it's a public doubt
    const doubtCheck = await query<any[]>('SELECT id FROM doubts WHERE id = ? AND is_public = TRUE', [doubtId]);
    if (doubtCheck.length === 0) {
      return NextResponse.json({ error: 'Doubt not found or not public' }, { status: 404 });
    }

    // Store human answer
    await query(
      'INSERT INTO doubt_answers (doubt_id, answer, answered_by, is_ai_generated) VALUES (?, ?, ?, FALSE)',
      [doubtId, answer, session.id]
    );

    // Award reputation points for answering
    await query(
      'INSERT INTO reputation_log (user_id, points, reason) VALUES (?, 5, ?)',
      [session.id, 'Answered a public doubt']
    );
    await query(
      'UPDATE users SET reputation_points = reputation_points + 5 WHERE id = ?',
      [session.id]
    );

    return NextResponse.json({
      success: true,
      message: 'Answer posted successfully!',
    });
  } catch (error: any) {
    console.error('Space answer post error:', error);
    return NextResponse.json(
      { error: 'Failed to post answer', details: error?.message || 'Unknown error' }, 
      { status: 500 }
    );
  }
}
