import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';
import { enforceApiFeature } from '@/lib/feature-guard';
import { validateString, validateEnum, validateOptionalString, sanitizeText, validationError } from '@/lib/validators';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const featureCheck = await enforceApiFeature('enable_hub');
    if (featureCheck) return featureCheck;

    const { searchParams } = new URL(req.url);
    // Validate sort against allowlist
    const VALID_SORTS = ['recent', 'top'] as const;
    const sort = VALID_SORTS.includes(searchParams.get('sort') as any) ? searchParams.get('sort')! : 'recent';
    const rawTag = searchParams.get('tag');
    const tag = rawTag ? sanitizeText(rawTag) : null;

    let sql = `
      SELECT i.*, u.name as author_name, u.avatar_url as author_avatar,
        (SELECT vote_type FROM idea_votes iv WHERE iv.idea_id = i.id AND iv.user_id = ?) as user_vote
      FROM ideas i
      JOIN users u ON i.author_id = u.id
      WHERE 1=1
    `;
    const params: unknown[] = [session.id];

    if (tag) {
      sql += ` AND JSON_CONTAINS(i.tags, ?)`;
      params.push(JSON.stringify(tag));
    }

    if (sort === 'top') {
      sql += ' ORDER BY i.upvotes DESC, i.created_at DESC';
    } else {
      sql += ' ORDER BY i.created_at DESC';
    }

    sql += ' LIMIT 50';

    const ideas = await query(sql, params);
    return NextResponse.json({ ideas });
  } catch (error) {
    console.error('Ideas fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch ideas' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const featureCheck = await enforceApiFeature('enable_hub');
    if (featureCheck) return featureCheck;

    const body = await req.json();

    // Validate and sanitize title/content
    const titleV = validateString(body.title, 'Title', { minLength: 1, maxLength: 200 });
    if (!titleV.valid) return validationError(titleV.error!);

    const contentV = validateString(body.content, 'Content', { minLength: 1, maxLength: 50000 });
    if (!contentV.valid) return validationError(contentV.error!);

    const title = titleV.value;
    const content = contentV.value;

    // Sanitize optional text fields
    const tags = Array.isArray(body.tags) ? body.tags.map((t: unknown) => sanitizeText(String(t || ''))).filter((t: string) => t.length > 0) : [];
    const tech_stack = body.tech_stack ? sanitizeText(String(body.tech_stack)) : null;
    const use_cases = body.use_cases ? sanitizeText(String(body.use_cases)) : null;

    const result = await query<{ insertId: number }>(
      'INSERT INTO ideas (title, content, author_id, tags, tech_stack, use_cases) VALUES (?, ?, ?, ?, ?, ?)',
      [title, content, session.id, JSON.stringify(tags || []), tech_stack || null, use_cases || null]
    );

    const ideaId = (result as unknown as { insertId: number }).insertId;

    // Award reputation for posting an idea
    await query(
      'INSERT INTO reputation_log (user_id, points, reason) VALUES (?, 5, ?)',
      [session.id, 'Posted a new idea']
    );
    await query(
      'UPDATE users SET reputation_points = reputation_points + 5 WHERE id = ?',
      [session.id]
    );

    return NextResponse.json({
      idea: { id: ideaId, title, content, tags },
    });
  } catch (error) {
    console.error('Idea create error:', error);
    return NextResponse.json({ error: 'Failed to create idea' }, { status: 500 });
  }
}
