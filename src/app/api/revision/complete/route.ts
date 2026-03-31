import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

// ─────────────────────────────────────────────────────────────────────────────
// SM-2 (SuperMemo 2) Algorithm
//
// Maps the user's 5-button confidence rating to SM-2 quality (0-5):
//   Button 1 (Forgot)   → quality 0  → reset to 1 day
//   Button 2 (Hard)     → quality 2  → reduce interval, ease_factor drops
//   Button 3 (Good)     → quality 3  → normal progression
//   Button 4 (Easy)     → quality 4  → accelerated progression
//   Button 5 (Mastered) → quality 5  → fastest progression, ease_factor rises
//
// Fields used in `revision_topics`:
//   ease_factor   – Float (starts at 2.5, min 1.3) — controls interval growth rate
//   interval_days – Int  (days until next review)
//   revision_count – Int (number of successful repetitions at quality >= 3)
// ─────────────────────────────────────────────────────────────────────────────

function calculateSM2(
  quality: number,         // 0–5
  repetitions: number,     // successful reps so far
  easeFactor: number,      // current ease factor
  interval: number         // current interval in days
): { repetitions: number; easeFactor: number; interval: number } {
  if (quality >= 3) {
    // Successful recall — extend interval
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * easeFactor);
    }
    repetitions += 1;
  } else {
    // Failed recall — reset
    repetitions = 0;
    interval = 1;
  }

  // SM-2 ease factor adjustment formula
  easeFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (easeFactor < 1.3) easeFactor = 1.3; // enforce minimum ease

  return { repetitions, easeFactor, interval };
}

// Map the UI's 5-button scale (1-5) to SM-2 quality (0-5)
function confidenceToSM2Quality(confidence: number): number {
  switch (confidence) {
    case 1: return 0; // Forgot       → complete blackout
    case 2: return 2; // Hard         → serious difficulty
    case 3: return 3; // Good         → correct with some hesitation
    case 4: return 4; // Easy         → correct with little effort
    case 5: return 5; // Mastered     → perfect recall
    default: return 3;
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { topicId, confidence } = await req.json();
    if (!topicId || !confidence) {
      return NextResponse.json({ error: 'Topic ID and Confidence required' }, { status: 400 });
    }

    // Fetch current topic with SM-2 state
    const topics = await query<any[]>(
      'SELECT * FROM revision_topics WHERE id = ? AND user_id = ?',
      [topicId, session.id]
    );
    if (topics.length === 0) return NextResponse.json({ error: 'Topic not found' }, { status: 404 });
    const topic = topics[0];

    // Pull existing SM-2 state (with safe defaults for topics created before this upgrade)
    const currentRepetitions = topic.revision_count ?? 0;
    const currentEaseFactor  = topic.ease_factor   ?? 2.5;
    const currentInterval    = topic.interval_days  ?? 1;

    const quality = confidenceToSM2Quality(confidence);
    const { repetitions, easeFactor, interval } = calculateSM2(
      quality, currentRepetitions, currentEaseFactor, currentInterval
    );

    // Calculate next review date (local date, timezone-safe)
    const nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + interval);
    const tzOffset = nextDate.getTimezoneOffset() * 60000;
    const nextDateStr = new Date(nextDate.getTime() - tzOffset).toISOString().split('T')[0];

    // Mark DONE only if highly confident AND has gone through enough repetitions
    // (quality 5 = Mastered, and >= 5 successful repetitions)
    const newStatus = (quality === 5 && repetitions >= 5) ? 'DONE' : 'PENDING';

    await query(
      `UPDATE revision_topics 
       SET next_revision_at = ?, revision_count = ?, status = ?,
           ease_factor = ?, interval_days = ?
       WHERE id = ?`,
      [nextDateStr, repetitions, newStatus, easeFactor, interval, topicId]
    );

    // Log this revision for history (existing revision_log table)
    await query(
      'INSERT INTO revision_log (topic_id, confidence) VALUES (?, ?)',
      [topicId, confidence]
    );

    return NextResponse.json({
      success: true,
      nextDate: nextDateStr,
      interval,
      easeFactor: Math.round(easeFactor * 100) / 100,
      status: newStatus
    });
  } catch (error: any) {
    console.error('Revision Complete Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
