import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

// GET - List all trails (optionally by subject)
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const subjectId = url.searchParams.get('subjectId');

    let sql = `
      SELECT kt.id, kt.title, kt.description, kt.created_at, kt.is_public, kt.subject_id, kt.created_by,
        kt.difficulty, kt.estimated_time,
        u.name AS author_name, u.avatar_url AS author_avatar,
        s.name AS subject_name,
        (SELECT COUNT(*) FROM trail_nodes WHERE trail_id = kt.id) AS node_count
      FROM knowledge_trails kt
      JOIN users u ON kt.created_by = u.id
      LEFT JOIN subjects s ON kt.subject_id = s.id
      WHERE kt.is_public = TRUE
    `;
    const params: any[] = [];

    if (subjectId) {
      sql += ` AND kt.subject_id = ?`;
      params.push(parseInt(subjectId));
    }

    sql += ` ORDER BY kt.created_at DESC`;

    const rawTrails = await query<any[]>(sql, params);
    
    // Normalize bigint values before serializing JSON.
    const trails = rawTrails.map((trail: any) => {
      const cleaned: any = {};
      for (const [key, value] of Object.entries(trail)) {
        cleaned[key] = typeof value === 'bigint' ? Number(value) : value;
      }
      return cleaned;
    });
    
    return NextResponse.json({ trails });
  } catch (error: any) {
    console.error('Fetch trails error:', error?.message || error);
    return NextResponse.json({ trails: [] });
  }
}

// POST - Create a new knowledge trail
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { title, subject_id, description, difficulty, estimated_time, nodes } = await req.json();

    if (!title || !nodes || nodes.length === 0) {
      return NextResponse.json({ error: 'Title and at least one node required' }, { status: 400 });
    }

    const result = await query<any>(
      `INSERT INTO knowledge_trails (title, subject_id, description, difficulty, estimated_time, created_by) VALUES (?, ?, ?, ?, ?, ?)`,
      [title, subject_id || null, description || '', difficulty || 'Beginner', estimated_time || '30 mins', session.id]
    );

    const trailId = result.insertId;

    // Insert trail nodes
    for (let i = 0; i < nodes.length; i++) {
      await query(
        `INSERT INTO trail_nodes (trail_id, doubt_id, sort_order, note) VALUES (?, ?, ?, ?)`,
        [trailId, nodes[i].doubt_id, i, nodes[i].note || '']
      );
    }

    return NextResponse.json({ success: true, trailId });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
