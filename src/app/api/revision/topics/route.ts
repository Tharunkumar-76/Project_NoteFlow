import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

// POST - Create a new revision topic
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { subjectId, topicName } = await req.json();
    if (!subjectId || !topicName) {
      return NextResponse.json({ error: 'Subject ID and Topic Name required' }, { status: 400 });
    }

    const nextRevisionDate = new Date();
    nextRevisionDate.setDate(nextRevisionDate.getDate() + 1);
    const tzOffset = nextRevisionDate.getTimezoneOffset() * 60000;
    const nextRevisionStr = (new Date(nextRevisionDate.getTime() - tzOffset)).toISOString().split('T')[0];

    await query(
      `INSERT INTO revision_topics (user_id, subject_id, topic_name, next_revision_at) 
       VALUES (?, ?, ?, ?)`,
      [session.id, subjectId, topicName, nextRevisionStr]
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// GET - Retrieve revision topics with optional filter
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const filter = req.nextUrl.searchParams.get('filter') || 'all';

    let sql = '';
    const params: any[] = [session.id];

    switch (filter) {
      case 'due':
        sql = `SELECT rt.*, s.name as subject_name, s.course_code
               FROM revision_topics rt 
               LEFT JOIN subjects s ON rt.subject_id = s.id
               WHERE rt.user_id = ? AND rt.status = 'PENDING' AND rt.next_revision_at <= CURDATE()
               ORDER BY rt.next_revision_at ASC`;
        break;
      case 'upcoming':
        sql = `SELECT rt.*, s.name as subject_name, s.course_code
               FROM revision_topics rt 
               LEFT JOIN subjects s ON rt.subject_id = s.id
               WHERE rt.user_id = ? AND rt.status = 'PENDING' AND rt.next_revision_at > CURDATE()
               ORDER BY rt.next_revision_at ASC`;
        break;
      case 'mastered':
        sql = `SELECT rt.*, s.name as subject_name, s.course_code
               FROM revision_topics rt 
               LEFT JOIN subjects s ON rt.subject_id = s.id
               WHERE rt.user_id = ? AND rt.status = 'DONE'
               ORDER BY rt.topic_name ASC`;
        break;
      default: // 'all'
        sql = `SELECT rt.*, s.name as subject_name, s.course_code
               FROM revision_topics rt 
               LEFT JOIN subjects s ON rt.subject_id = s.id
               WHERE rt.user_id = ?
               ORDER BY rt.next_revision_at ASC`;
        break;
    }

    const topics = await query<any[]>(sql, params);
    return NextResponse.json({ topics });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT - Edit topic name
export async function PUT(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id, topicName } = await req.json();
    if (!id || !topicName?.trim()) {
      return NextResponse.json({ error: 'Topic ID and new name required' }, { status: 400 });
    }

    const result = await query<any>(
      `UPDATE revision_topics SET topic_name = ? WHERE id = ? AND user_id = ?`,
      [topicName.trim(), id, session.id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: 'Topic not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE - Permanently remove a topic
export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const id = req.nextUrl.searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Topic ID required' }, { status: 400 });
    }

    // Delete logs first (foreign key dependency)
    await query('DELETE FROM revision_log WHERE topic_id = ?', [id]);

    const result = await query<any>(
      `DELETE FROM revision_topics WHERE id = ? AND user_id = ?`,
      [id, session.id]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ error: 'Topic not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
