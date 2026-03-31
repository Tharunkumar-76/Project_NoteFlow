import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';
import { enforceApiFeature } from '@/lib/feature-guard';
import { validateEnum, validateString, validateOptionalString, validateDate, validateOptionalInt, validateUrl, validateBoolean, sanitizeText, validationError } from '@/lib/validators';

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const featureCheck = await enforceApiFeature('enable_events');
    if (featureCheck) return featureCheck;

    const { searchParams } = new URL(request.url);
    const filterType = searchParams.get('type');
    const filterTime = searchParams.get('time'); // 'upcoming' or 'past'
    
    const queryArgs: any[] = [];
    const conditions = [];
    
    // Base query
    let sql = `
      SELECT e.*, u.name as author_name, u.avatar_url as author_avatar, u.role as author_role
      FROM events e
      JOIN users u ON e.created_by = u.id
    `;
    
    const VALID_EVENT_TYPES = ['HACKATHON', 'WORKSHOP', 'SEMINAR', 'COMPETITION', 'CULTURAL', 'SPORTS', 'WEBINAR', 'CONFERENCE', 'MEETUP', 'OTHER'] as const;
    const VALID_TIME_FILTERS = ['upcoming', 'past'] as const;

    // Validate filterType if provided (allow 'All' or valid types)
    if (filterType && filterType !== 'All') {
      const typeV = validateEnum(filterType, 'Event type', VALID_EVENT_TYPES);
      if (!typeV.valid) return validationError(typeV.error!);
      conditions.push('e.event_type = ?');
      queryArgs.push(typeV.value);
    }
    
    if (filterTime === 'past') {
      conditions.push('e.date_time < NOW()');
    } else {
      // Default to upcoming/all future
      conditions.push('e.date_time >= NOW()');
    }
    
    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }
    
    sql += ' ORDER BY e.date_time ASC';
    
    const events = await query(sql, queryArgs);
    
    return NextResponse.json({ events });
  } catch (error) {
    console.error('Failed to fetch events:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    
    const featureCheck = await enforceApiFeature('enable_events');
    if (featureCheck) return featureCheck;

    // Only Teachers and Admins can create events
    if (session.role !== 'TEACHER' && session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden. Only Teachers and Admins can create events.' }, { status: 403 });
    }

    const body = await req.json();

    // Validate required text fields with sanitization
    const titleV = validateString(body.title, 'Title', { minLength: 1, maxLength: 200 });
    if (!titleV.valid) return validationError(titleV.error!);

    const VALID_EVENT_TYPES = ['HACKATHON', 'WORKSHOP', 'SEMINAR', 'COMPETITION', 'CULTURAL', 'SPORTS', 'WEBINAR', 'CONFERENCE', 'MEETUP', 'OTHER'] as const;
    const eventTypeV = validateEnum(body.event_type, 'Event type', VALID_EVENT_TYPES);
    if (!eventTypeV.valid) return validationError(eventTypeV.error!);

    const descV = validateString(body.description, 'Description', { minLength: 1, maxLength: 5000 });
    if (!descV.valid) return validationError(descV.error!);

    const dateV = validateDate(body.date_time, 'Date/Time');
    if (!dateV.valid) return validationError(dateV.error!);

    const locationV = validateString(body.location, 'Location', { minLength: 1, maxLength: 200 });
    if (!locationV.valid) return validationError(locationV.error!);

    const pricingV = validateString(body.pricing, 'Pricing', { minLength: 1, maxLength: 100 });
    if (!pricingV.valid) return validationError(pricingV.error!);

    // Sanitize optional text fields
    const title = titleV.value;
    const event_type = eventTypeV.value;
    const description = descV.value;
    const date_time = dateV.value;
    const location = locationV.value;
    const pricing = pricingV.value;
    const end_date_time = body.end_date_time ? new Date(body.end_date_time) : null;
    const perks = body.perks ? sanitizeText(String(body.perks)) : null;
    const prerequisites = body.prerequisites ? sanitizeText(String(body.prerequisites)) : null;
    const speakers = body.speakers ? sanitizeText(String(body.speakers)) : null;
    const max_team_size = body.max_team_size ? String(body.max_team_size) : null;
    const registration_link = body.registration_link || null;
    const cover_image = body.cover_image || null;
    const capacity = body.capacity ? String(body.capacity) : null;
    const is_external = body.is_external === true;
    const external_organizer = body.external_organizer ? sanitizeText(String(body.external_organizer)) : null;
    const hostel_accommodations = body.hostel_accommodations ? sanitizeText(String(body.hostel_accommodations)) : null;
    const contact_info = body.contact_info ? sanitizeText(String(body.contact_info)) : null;
    const registration_deadline = body.registration_deadline ? new Date(body.registration_deadline) : null;
    const transport_provided = !!body.transport_provided;
    const requires_approval = !!body.requires_approval;
    const food_provided = body.food_provided ? sanitizeText(String(body.food_provided)) : null;
    const certificates_provided = !!body.certificates_provided;
    const social_links = body.social_links ? sanitizeText(String(body.social_links)) : null;
    const eligibility_criteria = body.eligibility_criteria ? sanitizeText(String(body.eligibility_criteria)) : null;
    const selection_process = body.selection_process ? sanitizeText(String(body.selection_process)) : null;
    const prize_pool = body.prize_pool ? sanitizeText(String(body.prize_pool)) : null;
    const entry_fee = body.entry_fee ? sanitizeText(String(body.entry_fee)) : null;
    const requires_team = !!body.requires_team;
    const itinerary = body.itinerary ? sanitizeText(String(body.itinerary)) : null;

    const result: any = await query(
      `INSERT INTO events (
        title, event_type, description, date_time, end_date_time, location, pricing, 
        perks, prerequisites, speakers, max_team_size, registration_link, 
        cover_image, capacity, created_by,
        is_external, external_organizer, hostel_accommodations, contact_info,
        registration_deadline, transport_provided, requires_approval,
        food_provided, certificates_provided, social_links,
        eligibility_criteria, selection_process, prize_pool,
        entry_fee, requires_team, itinerary
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title, event_type, description, new Date(date_time), end_date_time, location, pricing,
        perks, prerequisites, speakers, max_team_size, 
        registration_link, cover_image, capacity, session.id,
        is_external, external_organizer, hostel_accommodations, contact_info,
        registration_deadline, transport_provided, requires_approval,
        food_provided, certificates_provided, social_links,
        eligibility_criteria, selection_process, prize_pool,
        entry_fee, requires_team, itinerary
      ]
    );

    return NextResponse.json({ 
      message: 'Event created successfully',
      eventId: result.insertId
    }, { status: 201 });
    
  } catch (error: any) {
    console.error('Failed to create event:', error?.message || error, error?.code, error?.sqlMessage);
    return NextResponse.json({ error: error?.sqlMessage || error?.message || 'Internal Server Error' }, { status: 500 });
  }
}
