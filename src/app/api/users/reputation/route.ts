import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

interface UserRow {
  reputation_points: number;
  avatar_url: string | null;
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const rows = await query<UserRow[]>(
      'SELECT reputation_points, avatar_url FROM users WHERE id = ?',
      [session.id]
    );

    if (!rows || rows.length === 0) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    return NextResponse.json({ reputation_points: rows[0].reputation_points, avatar_url: rows[0].avatar_url });
  } catch (error) {
    console.error('Failed to fetch reputation points:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
