import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { HttpError } from '@/lib/errors';

export async function GET(request: Request) {
  try {
    await requireAdmin();

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type'); // OPINION, KNOWLEDGE_CHECK or null for all

    const where: any = {};
    if (type) where.poll_type = type;

    const polls = await prisma.polls.findMany({
      where,
      orderBy: { created_at: 'desc' },
      take: 50,
      include: {
        users: { select: { name: true, role: true } },
        subjects: { select: { name: true, course_code: true } },
        poll_options: {
          select: {
            id: true,
            option_text: true,
            sort_order: true,
            _count: { select: { poll_votes: true } }
          },
          orderBy: { sort_order: 'asc' }
        },
        _count: { select: { poll_votes: true } }
      }
    });

    const formatted = polls.map(p => {
      const totalVotes = p._count.poll_votes;
      return {
        id: p.id,
        question: p.question,
        type: p.poll_type,
        isAnonymous: p.is_anonymous,
        author: p.users.name,
        authorRole: p.users.role,
        subject: p.subjects ? `${p.subjects.course_code} - ${p.subjects.name}` : null,
        totalVotes,
        createdAt: p.created_at,
        expiresAt: p.expires_at,
        options: p.poll_options.map(o => ({
          id: o.id,
          text: o.option_text,
          votes: o._count.poll_votes,
          percentage: totalVotes > 0 ? Math.round((o._count.poll_votes / totalVotes) * 100) : 0,
        })),
      };
    });

    // Summary stats
    const totalPolls = await prisma.polls.count();
    const totalVotes = await prisma.poll_votes.count();
    const opinionCount = await prisma.polls.count({ where: { poll_type: 'OPINION' } });
    const knowledgeCount = await prisma.polls.count({ where: { poll_type: 'KNOWLEDGE_CHECK' } });

    return NextResponse.json({
      polls: formatted,
      summary: {
        totalPolls,
        totalVotes,
        opinionCount,
        knowledgeCount,
        avgVotesPerPoll: totalPolls > 0 ? (totalVotes / totalPolls).toFixed(1) : '0',
      }
    });
  } catch (error) {
    if (error instanceof HttpError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error('Poll Results API Error:', error);
    return NextResponse.json({ error: 'Failed to fetch poll data' }, { status: 500 });
  }
}
