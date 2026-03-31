import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const userId = session.id;
    const body = await req.json();
    const { note_id, quality } = body; // Quality 0-5

    if (!note_id || typeof quality !== 'number' || quality < 0 || quality > 5) {
      return NextResponse.json({ error: 'Invalid input. Please provide note_id and quality (0-5).' }, { status: 400 });
    }

    const review = await prisma.note_reviews.findUnique({
      where: {
        user_id_note_id: {
          user_id: userId,
          note_id: note_id
        }
      }
    });

    // Default SM-2 initialization if creating new
    let easeFactor = 2.5;
    let repetitions = 0;
    let interval = 0;

    if (review) {
      easeFactor = review.ease_factor;
      repetitions = review.repetitions;
      interval = review.interval;
    }

    // 2. Apply SuperMemo-2 (SM-2) Algorithm
    if (quality >= 3) {
      if (repetitions === 0) {
        interval = 1;
      } else if (repetitions === 1) {
        interval = 6;
      } else {
        interval = Math.round(interval * easeFactor);
      }
      repetitions += 1;
    } else {
      repetitions = 0;
      interval = 1; // 1 day interval for bad answers
    }

    // Calculate new ease factor
    easeFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
    if (easeFactor < 1.3) easeFactor = 1.3;

    // Calculate next review date
    const nextReviewDate = new Date();
    nextReviewDate.setUTCDate(nextReviewDate.getUTCDate() + interval);
    
    // We only care about the date for daily repetitions, zero out time for DB storage
    nextReviewDate.setUTCHours(0, 0, 0, 0);

    const updatedReview = await prisma.note_reviews.upsert({
      where: {
        user_id_note_id: {
          user_id: userId,
          note_id: note_id
        }
      },
      update: {
        ease_factor: easeFactor,
        interval: interval,
        repetitions: repetitions,
        next_review_date: nextReviewDate,
        last_reviewed_at: new Date()
      },
      create: {
        user_id: userId,
        note_id: note_id,
        ease_factor: easeFactor,
        interval: interval,
        repetitions: repetitions,
        next_review_date: nextReviewDate,
        last_reviewed_at: new Date()
      }
    });

    return NextResponse.json({
      success: true,
      data: updatedReview
    });

  } catch (error: any) {
    console.error('Review SRS API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
