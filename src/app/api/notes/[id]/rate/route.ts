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
    const noteId = parseInt(id);
    if (isNaN(noteId)) {
      return NextResponse.json({ error: 'Invalid note ID' }, { status: 400 });
    }

    const body = await req.json();
    const rating = parseInt(body.rating);
    const review = body.review?.trim() || null;

    if (isNaN(rating) || rating < 1 || rating > 5) {
      return NextResponse.json({ error: 'Invalid rating (must be 1-5)' }, { status: 400 });
    }

    // Check if user already rated
    const existing = await query<any[]>('SELECT id FROM note_ratings WHERE note_id = ? AND user_id = ?', [noteId, session.id]);
    
    if (existing.length > 0) {
      await query('UPDATE note_ratings SET rating = ?, review = ?, created_at = NOW() WHERE note_id = ? AND user_id = ?', [rating, review, noteId, session.id]);
    } else {
      await query('INSERT INTO note_ratings (note_id, user_id, rating, review) VALUES (?, ?, ?, ?)', [noteId, session.id, rating, review]);
    }

    // Get aggregated rating
    const agg = await query<any[]>('SELECT AVG(rating) as avg_rating, COUNT(*) as count FROM note_ratings WHERE note_id = ?', [noteId]);

    return NextResponse.json({ 
      success: true, 
      rating: parseFloat(agg[0].avg_rating), 
      count: Number(agg[0].count) 
    });
  } catch (error) {
    console.error('Note rating error:', error);
    return NextResponse.json({ error: 'Failed to submit rating' }, { status: 500 });
  }
}
