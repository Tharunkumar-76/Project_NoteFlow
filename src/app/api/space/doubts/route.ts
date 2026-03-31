import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const subjectId = searchParams.get('subjectId');
    const courseCode = searchParams.get('courseCode');
    const search = searchParams.get('search');
    const sort = searchParams.get('sort') || 'recent'; // 'recent', 'most_answered'

    let sql = `
      SELECT 
        d.id, d.title, d.module, d.topic, d.difficulty, d.tags, d.urgency, d.related_to, d.due_date, d.what_i_tried, d.expected_format, d.resource_link, d.image_url, d.is_anonymous, d.target_faculty_id, d.question, d.created_at,
        IF(d.is_anonymous, 'Anonymous Student', u.name) as author_name, 
        IF(d.is_anonymous, NULL, u.avatar_url) as author_avatar, 
        CASE WHEN d.asked_by = CAST(? AS UNSIGNED) THEN 1 ELSE 0 END as is_owner,
        u.role as author_role, u.reputation_points as author_reputation,
        s.course_code, s.name as subject_name,
        (SELECT COUNT(*) FROM doubt_answers WHERE doubt_id = d.id) as answer_count,
        (SELECT COUNT(*) FROM doubt_answers WHERE doubt_id = d.id AND teacher_status = 'CORRECT') as verified_answer_count
      FROM doubts d
      JOIN users u ON d.asked_by = u.id
      JOIN subjects s ON d.subject_id = s.id
      WHERE d.is_public = TRUE
    `;

    const params: any[] = [session.id];

    if (subjectId) {
      sql += ` AND d.subject_id = ?`;
      params.push(parseInt(subjectId));
    }

    if (courseCode) {
      sql += ` AND s.course_code = ?`;
      params.push(courseCode);
    }

    if (search) {
      sql += ` AND (d.title LIKE ? OR d.question LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }

    if (sort === 'most_answered') {
      sql += ` ORDER BY answer_count DESC, d.created_at DESC`;
    } else {
      sql += ` ORDER BY d.created_at DESC`;
    }

    const rawDoubts = await query<any[]>(sql, params);
    
    // Convert BigInts from COUNT(*) and CASE to Numbers so JSON.stringify doesn't throw errors
    const doubts = rawDoubts.map(d => ({
      ...d,
      is_owner: Boolean(Number(d.is_owner || 0)),
      answer_count: Number(d.answer_count || 0),
      verified_answer_count: Number(d.verified_answer_count || 0)
    }));

    // If a request wants the detailed view (specific doubt ID with answers)
    const doubtId = searchParams.get('doubtId');
    if (doubtId) {
      const specificDoubtSql = `
        SELECT 
          d.id, d.title, d.module, d.topic, d.difficulty, d.tags, d.urgency, d.related_to, d.due_date, d.what_i_tried, d.expected_format, d.resource_link, d.image_url, d.is_anonymous, d.target_faculty_id, d.question, d.created_at,
          IF(d.is_anonymous, NULL, u.id) as author_id, 
          IF(d.is_anonymous, 'Anonymous Student', u.name) as author_name, 
          IF(d.is_anonymous, NULL, u.avatar_url) as author_avatar, 
          CASE WHEN d.asked_by = CAST(? AS UNSIGNED) THEN 1 ELSE 0 END as is_owner,
          u.role as author_role, u.reputation_points,
          s.course_code, s.name as subject_name
        FROM doubts d
        JOIN users u ON d.asked_by = u.id
        JOIN subjects s ON d.subject_id = s.id
        WHERE d.id = ? AND d.is_public = TRUE
      `;
      const specificDoubt = await query<any[]>(specificDoubtSql, [session.id, parseInt(doubtId)]);
      
      if (specificDoubt.length === 0) {
        return NextResponse.json({ error: 'Doubt not found' }, { status: 404 });
      }

      // Format BigInt values
      const formattedDoubt = {
        ...specificDoubt[0],
        is_owner: Boolean(Number(specificDoubt[0].is_owner || 0))
      };

      const answersSql = `
        SELECT 
          da.id, da.answer, da.created_at, da.teacher_status, da.is_ai_generated, da.upvotes,
          u.id as author_id, u.name as author_name, u.avatar_url as author_avatar, u.role as author_role, u.reputation_points
        FROM doubt_answers da
        LEFT JOIN users u ON da.answered_by = u.id
        WHERE da.doubt_id = ?
        ORDER BY 
          CASE da.teacher_status WHEN 'CORRECT' THEN 1 WHEN 'NONE' THEN 2 ELSE 3 END,
          da.is_ai_generated ASC,
          da.created_at DESC
      `;
      const answers = await query(answersSql, [parseInt(doubtId)]);

      return NextResponse.json({ doubt: formattedDoubt, answers });
    }

    return NextResponse.json({ doubts });
  } catch (error: any) {
    console.error('Fetch public doubts error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch public doubts', details: error?.message || 'Unknown error' }, 
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { 
      title, question, subjectId, module, topic, difficulty, tags, 
      urgency, relatedTo, dueDate, whatITried, expectedFormat, 
      resourceLink, imageUrl, isAnonymous, targetFacultyId 
    } = await req.json();

    if (!question || !subjectId || !title || !module || !topic || !difficulty || !urgency || !relatedTo) {
      return NextResponse.json({ error: 'Missing required configuration fields' }, { status: 400 });
    }

    const tagsJson = tags ? JSON.stringify(tags) : null;
    const formattedDueDate = dueDate ? new Date(dueDate).toISOString().split('T')[0] : null;

    // Store the public doubt in DB
    const doubtResult = await query<{ insertId: number }>(
      `INSERT INTO doubts (
        title, question, subject_id, module, topic, difficulty, tags, urgency, 
        related_to, due_date, what_i_tried, expected_format, resource_link, 
        image_url, asked_by, is_public, is_anonymous, target_faculty_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE, ?, ?)`,
      [
        title, question, subjectId, module, topic, difficulty, tagsJson, urgency,
        relatedTo, formattedDueDate, whatITried || null, expectedFormat || 'BRIEF', 
        resourceLink || null, imageUrl || null, session.id, isAnonymous ? 1 : 0, 
        targetFacultyId || null
      ]
    );
    const doubtId = (doubtResult as unknown as { insertId: number }).insertId;

    // Award reputation points for asking a public doubt
    await query(
      'INSERT INTO reputation_log (user_id, points, reason) VALUES (?, 2, ?)',
      [session.id, 'Asked a public doubt']
    );
    await query(
      'UPDATE users SET reputation_points = reputation_points + 2 WHERE id = ?',
      [session.id]
    );

    return NextResponse.json({
      success: true,
      doubtId,
      message: 'Doubt posted successfully to Space!',
    });
  } catch (error: any) {
    console.error('Post public doubt error:', error);
    return NextResponse.json(
      { error: 'Failed to post public doubt', details: error?.message || 'Unknown error' }, 
      { status: 500 }
    );
  }
}
