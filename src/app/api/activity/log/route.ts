import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { actionType, itemId, durationSeconds } = body;

    if (!actionType) {
      return NextResponse.json({ error: 'Missing actionType' }, { status: 400 });
    }

    const sql = `
      INSERT INTO activity_log (user_id, action_type, item_id, duration_seconds)
      VALUES (?, ?, ?, ?)
    `;

    const result = await query<any>(sql, [session.id, actionType, itemId || null, durationSeconds || 0]);

    return NextResponse.json({ success: true, id: result.insertId });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
