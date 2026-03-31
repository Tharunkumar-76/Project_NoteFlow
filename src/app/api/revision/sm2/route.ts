import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

interface SM2Input {
  noteId: number;
  quality: number; // 0-5
}

function calculateSM2(quality: number, repetitions: number, easeFactor: number, interval: number) {
  if (quality >= 3) {
    if (repetitions === 0) interval = 1;
    else if (repetitions === 1) interval = 6;
    else interval = Math.round(interval * easeFactor);
    repetitions += 1;
  } else {
    repetitions = 0;
    interval = 1;
  }
  
  easeFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (easeFactor < 1.3) easeFactor = 1.3;
  
  return { repetitions, easeFactor, interval };
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body: SM2Input = await req.json();
    const { noteId, quality } = body;

    if (quality < 0 || quality > 5) {
      return NextResponse.json({ error: 'Quality must be between 0 and 5' }, { status: 400 });
    }

    // Get current review data
    const existing = await query<any[]>('SELECT * FROM note_reviews WHERE user_id = ? AND note_id = ?', [session.id, noteId]);

    let repetitions = 0;
    let easeFactor = 2.5;
    let interval = 0;

    if (existing && existing.length > 0) {
      repetitions = existing[0].repetitions;
      easeFactor = existing[0].ease_factor;
      interval = existing[0].interval;
    }

    // Calculate new SM-2 values
    const newSM2 = calculateSM2(quality, repetitions, easeFactor, interval);

    // Calculate next review date
    const nextReview = new Date();
    nextReview.setDate(nextReview.getDate() + newSM2.interval);

    if (existing && existing.length > 0) {
      await query(
        'UPDATE note_reviews SET ease_factor = ?, interval = ?, repetitions = ?, next_review_date = ?, last_reviewed_at = NOW() WHERE user_id = ? AND note_id = ?',
        [newSM2.easeFactor, newSM2.interval, newSM2.repetitions, nextReview, session.id, noteId]
      );
    } else {
      await query(
        'INSERT INTO note_reviews (user_id, note_id, ease_factor, `interval`, repetitions, next_review_date, last_reviewed_at) VALUES (?, ?, ?, ?, ?, ?, NOW())',
        [session.id, noteId, newSM2.easeFactor, newSM2.interval, newSM2.repetitions, nextReview]
      );
    }

    // Update Daily Metrics
    await query(
      `INSERT INTO daily_metrics (user_id, date, revisions_completed) 
       VALUES (?, CURDATE(), 1) 
       ON DUPLICATE KEY UPDATE revisions_completed = revisions_completed + 1`,
      [session.id]
    );

    return NextResponse.json({ 
      success: true, 
      nextReviewDate: nextReview,
      interval: newSM2.interval,
      easeFactor: newSM2.easeFactor
    });

  } catch (error: any) {
    console.error("SM2 Revision API Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
