import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== 'TEACHER' && session.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { answerId, status } = await req.json();

    if (!answerId || !status || !['CORRECT', 'INCORRECT', 'NONE'].includes(status)) {
      return NextResponse.json({ error: 'Invalid data' }, { status: 400 });
    }

    // Get current answer
    const currentAnswer = await prisma.doubt_answers.findUnique({
      where: { id: answerId }
    });
    
    if (!currentAnswer) {
      return NextResponse.json({ error: 'Answer not found' }, { status: 404 });
    }

    // Update teacher_status
    await prisma.doubt_answers.update({
      where: { id: answerId },
      data: { teacher_status: status as any }
    });

    // Reward/Penalize points if human user changed state from NONE/INCORRECT to CORRECT
    if (currentAnswer.answered_by && !currentAnswer.is_ai_generated) {
      if (currentAnswer.teacher_status !== 'CORRECT' && status === 'CORRECT') {
        const rewardPoints = 10;
        await prisma.reputation_log.create({
          data: {
            user_id: currentAnswer.answered_by,
            points: rewardPoints,
            reason: 'Answer verified by teacher'
          }
        });
        await prisma.users.update({
          where: { id: currentAnswer.answered_by },
          data: { reputation_points: { increment: rewardPoints } }
        });
      } else if (currentAnswer.teacher_status !== 'INCORRECT' && status === 'INCORRECT') {
        const penaltyPoints = -2;
        await prisma.reputation_log.create({
          data: {
            user_id: currentAnswer.answered_by,
            points: penaltyPoints,
            reason: 'Answer marked incorrect by teacher'
          }
        });
        // We can't specify GREATEST(0, reputation + penalty) easily with Prisma increment,
        // so we just decrement. Users can go below zero initially (rare).
        await prisma.users.update({
          where: { id: currentAnswer.answered_by },
          data: { reputation_points: { decrement: Math.abs(penaltyPoints) } }
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Status updated successfully!',
    });
  } catch (error: any) {
    console.error('Vote answer error:', error);
    return NextResponse.json(
      { error: 'Failed to vote on answer', details: error?.message || 'Unknown error' }, 
      { status: 500 }
    );
  }
}

