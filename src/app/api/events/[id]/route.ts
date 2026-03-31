import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

// GET single event
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const events = await query<any[]>(
      `SELECT e.*, u.name as author_name, u.avatar_url as author_avatar, u.role as author_role
       FROM events e
       JOIN users u ON e.created_by = u.id
       WHERE e.id = ?`,
      [id]
    );
    if (!events || events.length === 0) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }
    return NextResponse.json({ event: events[0] });
  } catch (error) {
    console.error('Failed to fetch event:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// PUT update event
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Check ownership or admin
    const events = await query<any[]>('SELECT created_by FROM events WHERE id = ?', [id]);
    if (!events || events.length === 0) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }
    if (session.role !== 'ADMIN' && events[0].created_by !== session.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json();
    const {
      title, event_type, description, date_time, end_date_time,
      location, pricing, perks, prerequisites,
      speakers, max_team_size, registration_link,
      cover_image, capacity,
      is_external, external_organizer, hostel_accommodations, contact_info,
      registration_deadline, transport_provided, requires_approval,
      food_provided, certificates_provided, social_links,
      eligibility_criteria, selection_process, prize_pool,
      entry_fee, requires_team, itinerary
    } = body;

    if (!title || !event_type || !description || !date_time || !location || !pricing) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    await query(
      `UPDATE events SET
        title=?, event_type=?, description=?, date_time=?, end_date_time=?,
        location=?, pricing=?, perks=?, prerequisites=?, speakers=?, max_team_size=?,
        registration_link=?, cover_image=?, capacity=?,
        is_external=?, external_organizer=?, hostel_accommodations=?, contact_info=?,
        registration_deadline=?, transport_provided=?, requires_approval=?,
        food_provided=?, certificates_provided=?, social_links=?,
        eligibility_criteria=?, selection_process=?, prize_pool=?,
        entry_fee=?, requires_team=?, itinerary=?
       WHERE id=?`,
      [
        title, event_type, description, new Date(date_time),
        end_date_time ? new Date(end_date_time) : null,
        location, pricing,
        perks || null, prerequisites || null, speakers || null, max_team_size || null,
        registration_link || null, cover_image || null, capacity || null,
        is_external || false, external_organizer || null, hostel_accommodations || null, contact_info || null,
        registration_deadline ? new Date(registration_deadline) : null,
        transport_provided || false, requires_approval || false,
        food_provided || null, certificates_provided || false, social_links || null,
        eligibility_criteria || null, selection_process || null, prize_pool || null,
        entry_fee || null, requires_team || false, itinerary || null,
        id
      ]
    );

    return NextResponse.json({ message: 'Event updated successfully' });
  } catch (error) {
    console.error('Failed to update event:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

// DELETE event
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Check ownership or admin
    const events = await query<any[]>('SELECT created_by FROM events WHERE id = ?', [id]);
    if (!events || events.length === 0) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }
    if (session.role !== 'ADMIN' && events[0].created_by !== session.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await query('DELETE FROM events WHERE id = ?', [id]);
    return NextResponse.json({ message: 'Event deleted successfully' });
  } catch (error) {
    console.error('Failed to delete event:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
