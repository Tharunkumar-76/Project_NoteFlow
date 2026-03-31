import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

// POST - Link two doubts together
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { source_doubt_id, target_doubt_id, link_type } = await req.json();

    if (!source_doubt_id || !target_doubt_id || !link_type) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    await query(
      `INSERT INTO doubt_links (source_doubt_id, target_doubt_id, link_type, created_by) VALUES (?, ?, ?, ?)`,
      [source_doubt_id, target_doubt_id, link_type, session.id]
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error.code === 'ER_DUP_ENTRY') {
      return NextResponse.json({ error: 'This link already exists' }, { status: 409 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// GET - Get all linked doubts for a specific doubt
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const url = new URL(req.url);
    const doubtId = url.searchParams.get('doubtId');

    if (!doubtId) {
      return NextResponse.json({ error: 'doubtId required' }, { status: 400 });
    }

    // Get both directions of links
    const links = await query<any[]>(
      `SELECT dl.*, 
        d_source.title AS source_title, d_source.id AS source_id,
        d_target.title AS target_title, d_target.id AS target_id,
        u.name AS created_by_name
      FROM doubt_links dl
      JOIN doubts d_source ON dl.source_doubt_id = d_source.id
      JOIN doubts d_target ON dl.target_doubt_id = d_target.id
      JOIN users u ON dl.created_by = u.id
      WHERE dl.source_doubt_id = ? OR dl.target_doubt_id = ?
      ORDER BY dl.created_at DESC`,
      [doubtId, doubtId]
    );

    return NextResponse.json({ links });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
