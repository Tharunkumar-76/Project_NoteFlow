import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { validateString, validateEnum, validateId, validateOptionalInt, sanitizeText, validationError } from '@/lib/validators';

// GET /api/polls — List polls
export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const subjectId = searchParams.get('subjectId');
    const courseCode = searchParams.get('courseCode');

    const pollsOptions: any = {
      where: {},
      include: {
        users: { select: { name: true, avatar_url: true, role: true } },
        subjects: { select: { name: true, course_code: true } },
        poll_options: {
          include: {
            poll_votes: true
          },
          orderBy: { sort_order: 'asc' }
        },
        poll_votes: true
      },
      orderBy: { created_at: 'desc' }
    };

    if (subjectId) {
      const parsed = parseInt(subjectId, 10);
      if (!isNaN(parsed) && parsed > 0) {
        pollsOptions.where.subject_id = parsed;
      } else {
        return validationError('Invalid subjectId');
      }
    }

    if (courseCode) {
      pollsOptions.where.subjects = { course_code: courseCode };
    }

    const polls = await prisma.polls.findMany(pollsOptions);

    const enrichedPolls = polls.map((p: any) => {
      return {
        ...p,
        author_name: p.is_anonymous ? 'Anonymous' : p.users?.name,
        author_avatar: p.is_anonymous ? null : p.users?.avatar_url,
        author_role: p.users?.role,
        subject_name: p.subjects?.name,
        course_code: p.subjects?.course_code,
        total_votes: new Set(p.poll_votes.map((v: any) => v.user_id)).size,
        user_voted_option: p.poll_votes.find((v: any) => v.user_id === session.id)?.option_id || null,
        options: p.poll_options.map((opt: any) => ({
          ...opt,
          vote_count: opt.poll_votes.length
        }))
      };
    });

    return NextResponse.json({ polls: enrichedPolls });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST /api/polls — Create a poll
export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();

    // Validate and sanitize question
    const questionV = validateString(body.question, 'Question', { minLength: 1, maxLength: 500 });
    if (!questionV.valid) return validationError(questionV.error!);

    // Validate options as array of strings (2-6)
    const options = body.options;
    if (!Array.isArray(options) || options.length < 2) {
      return validationError('At least 2 options are required');
    }
    if (options.length > 6) {
      return validationError('Maximum 6 options allowed');
    }
    // Sanitize each option
    const sanitizedOptions = options.map((o: unknown) => sanitizeText(String(o || '')).trim()).filter((o: string) => o.length > 0);
    if (sanitizedOptions.length < 2) {
      return validationError('At least 2 valid options required');
    }

    // Validate optional pollType
    const VALID_POLL_TYPES = ['OPINION', 'QUIZ', 'FEEDBACK'] as const;
    const pollType = body.pollType && VALID_POLL_TYPES.includes(body.pollType) ? body.pollType : 'OPINION';
    const isAnonymous = !!body.isAnonymous;
    const subjectId = body.subjectId ? parseInt(String(body.subjectId), 10) : null;
    const expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;

    const newPoll = await prisma.$transaction(async (tx) => {
      const poll = await tx.polls.create({
        data: {
          author_id: session.id,
          subject_id: !isNaN(subjectId!) && subjectId! > 0 ? subjectId : null,
          question: questionV.value,
          poll_type: pollType,
          is_anonymous: isAnonymous,
          expires_at: expiresAt,
          poll_options: {
            create: sanitizedOptions.map((opt: string, idx: number) => ({
              option_text: opt,
              sort_order: idx
            }))
          }
        }
      });

      // Award 2 reputation points for creating a poll
      await tx.users.update({
        where: { id: session.id },
        data: { reputation_points: { increment: 2 } }
      });

      // We have no reputation_log in Prisma yet, but if it exists we can uncomment:
      // await tx.reputation_log.create({
      //   data: { user_id: session.id, points: 2, reason: 'Created a poll' }
      // });

      return poll;
    });

    return NextResponse.json({ success: true, pollId: newPoll.id });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE /api/polls — Delete own poll
export async function DELETE(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const pollIdV = validateId(body.pollId, 'pollId');
    if (!pollIdV.valid) return validationError(pollIdV.error!);
    const pollId = pollIdV.value;

    const poll = await prisma.polls.findUnique({ where: { id: pollId } });
    if (!poll) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    
    if (poll.author_id !== session.id && session.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
    }

    await prisma.polls.delete({ where: { id: pollId } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

