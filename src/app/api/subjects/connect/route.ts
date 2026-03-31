import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { subject_a_id, subject_b_id, connection_type, description } = body;

    // Validate
    if (!subject_a_id || !subject_b_id || !connection_type) {
      return NextResponse.json({ error: 'Missing required connection data' }, { status: 400 });
    }

    // Insert
    const sql = `
      INSERT INTO subject_connections (subject_a_id, subject_b_id, connection_type, description, created_by)
      VALUES (?, ?, ?, ?, ?)
    `;

    await query(sql, [subject_a_id, subject_b_id, connection_type, description || '', session.id]);

    return NextResponse.json({ success: true, message: 'Connection created' });
  } catch (error: any) {
    // Handle unique constraint error gracefully
    if (error.code === 'ER_DUP_ENTRY') {
       return NextResponse.json({ error: 'This subject connection already exists.' }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
