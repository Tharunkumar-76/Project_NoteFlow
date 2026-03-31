import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: eventId } = await params;
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { is_feedback_enabled } = await request.json();

    if (typeof is_feedback_enabled !== 'boolean') {
      return NextResponse.json({ error: 'Invalid feedback configuration' }, { status: 400 });
    }

    // Verify user is the creator or an admin
    const events: any = await query(
      `SELECT created_by FROM events WHERE id = ?`,
      [eventId]
    );

    if (events.length === 0) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    if (events[0].created_by !== session.id && session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await query(
      `UPDATE events SET is_feedback_enabled = ? WHERE id = ?`,
      [is_feedback_enabled, eventId]
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to toggle event feedback:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
