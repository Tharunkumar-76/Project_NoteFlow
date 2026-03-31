import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { query } from '@/lib/db';
import { askDoubt } from '@/lib/rag';
import { getPlatformSettings } from '@/lib/settings';
import { enforceApiFeature } from '@/lib/feature-guard';
import { getClientIp, rateLimitByTier, createRateLimitResponse } from '@/lib/rate-limit';
import { securityLog } from '@/lib/security-logger';
import { validateString, validateId, validationError } from '@/lib/validators';

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Rate limit: 10 AI requests per minute per user
    const ip = getClientIp(req);
    const limiter = await rateLimitByTier('doubts-ask', String(session.id), 'AI_GENERATION');
    if (!limiter.allowed) {
      securityLog.rateLimitHit(ip, '/api/doubts/ask');
      return createRateLimitResponse(limiter.retryAfterMs, 'Too many AI requests. Please wait before asking another doubt.');
    }

    const featureCheck = await enforceApiFeature('enable_doubts');
    if (featureCheck) return featureCheck;

    const flags = await getPlatformSettings();
    if (!flags.ai_features) {
      return NextResponse.json({ error: 'AI features are currently disabled by the administrator.' }, { status: 403 });
    }

    const body = await req.json();

    // Validate and sanitize question
    const questionV = validateString(body.question, 'Question', { minLength: 1, maxLength: 2000 });
    if (!questionV.valid) return validationError(questionV.error!);

    // Validate subjectId as integer
    const subjectIdV = validateId(body.subjectId, 'Subject ID');
    if (!subjectIdV.valid) return validationError(subjectIdV.error!);

    const question = questionV.value;
    const subjectId = subjectIdV.value;
    const courseCode = body.courseCode ? String(body.courseCode) : undefined;
    const noteId = body.noteId ? Number(body.noteId) || undefined : undefined;

    // Store the doubt in DB
    const doubtResult = await query<{ insertId: number }>(
      'INSERT INTO doubts (question, subject_id, note_id, asked_by) VALUES (?, ?, ?, ?)',
      [question, subjectId, noteId || null, session.id]
    );
    const doubtId = (doubtResult as unknown as { insertId: number }).insertId;

    // Run RAG pipeline
    const { answer, chunks } = await askDoubt(question, subjectId, courseCode, noteId);

    // Store AI answer
    await query(
      'INSERT INTO doubt_answers (doubt_id, answer, is_ai_generated, context_chunks) VALUES (?, ?, TRUE, ?)',
      [doubtId, answer, JSON.stringify(chunks.map((c) => c.chunk.id))]
    );

    // Award reputation points for asking a doubt
    await query(
      'INSERT INTO reputation_log (user_id, points, reason) VALUES (?, 2, ?)',
      [session.id, 'Asked a doubt']
    );
    await query(
      'UPDATE users SET reputation_points = reputation_points + 2 WHERE id = ?',
      [session.id]
    );

    return NextResponse.json({
      doubtId,
      answer,
      sources: chunks.map((c) => ({
        content: c.chunk.content,
        similarity: Math.round(c.similarity * 100) / 100,
      })),
    });
  } catch (error: any) {
    console.error('Doubt ask error:', error);
    return NextResponse.json(
      { error: 'Failed to process doubt', details: error?.message || 'Unknown error' }, 
      { status: 500 }
    );
  }
}
