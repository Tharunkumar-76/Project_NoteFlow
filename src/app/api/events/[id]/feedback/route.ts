import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: eventId } = await params;
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const events: any = await query(
      `SELECT created_by FROM events WHERE id = ?`,
      [eventId]
    );

    if (events.length === 0) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    // Role-based: Creators/Admins/Teachers see all feedback; Students see only their own
    if (events[0].created_by === session.id || session.role === 'ADMIN' || session.role === 'TEACHER') {
      const feedbacks: any = await query(
        `SELECT f.*, u.name as student_name, u.avatar_url as student_avatar
         FROM event_feedbacks f
         JOIN users u ON f.student_id = u.id
         WHERE f.event_id = ?
         ORDER BY f.created_at DESC`,
        [eventId]
      );
      return NextResponse.json({ feedbacks });
    } else {
      const myFeedback: any = await query(
        `SELECT * FROM event_feedbacks WHERE event_id = ? AND student_id = ?`,
        [eventId, session.id]
      );
      return NextResponse.json({ myFeedback: myFeedback[0] || null });
    }
  } catch (error) {
    console.error('Failed to fetch event feedback:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: eventId } = await params;
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { rating, feedback_text } = await request.json();

    if (!rating || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Rating must be between 1 and 5' }, { status: 400 });
    }

    // Ensure event exists and has feedback enabled
    const events: any = await query(
      `SELECT is_feedback_enabled FROM events WHERE id = ?`,
      [eventId]
    );

    if (events.length === 0) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    if (!events[0].is_feedback_enabled) {
      return NextResponse.json({ error: 'Feedback is not enabled for this event' }, { status: 403 });
    }

    // Insert feedback — UNIQUE KEY prevents duplicates
    try {
      await query(
        `INSERT INTO event_feedbacks (event_id, student_id, rating, feedback_text) VALUES (?, ?, ?, ?)`,
        [eventId, session.id, rating, feedback_text || null]
      );
    } catch (dbError: any) {
      if (dbError.code === 'ER_DUP_ENTRY') {
        return NextResponse.json({ error: 'You have already submitted feedback for this event' }, { status: 409 });
      }
      throw dbError;
    }

    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error('Failed to submit event feedback:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
