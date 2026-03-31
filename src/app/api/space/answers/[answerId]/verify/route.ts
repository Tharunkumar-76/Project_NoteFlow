import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(
  req: NextRequest,
  { params }: { params: any }
) {
  try {
    // Extract ID directly from the URL to bypass Next.js 15 dynamic param await issues
    const url = new URL(req.url);
    const parts = url.pathname.split('/');
    const answerIdStr = parts[parts.length - 2]; // '.../answers/20/verify' -> '20'
    const answerId = parseInt(answerIdStr);
    
    if (isNaN(answerId)) {
      return NextResponse.json({ error: 'Invalid answer ID' }, { status: 400 });
    }

    const { is_verified } = await req.json();

    // Check if the answer exists
    const answer = await prisma.doubt_answers.findUnique({
      where: { id: answerId },
      include: {
        doubts: true, // Need this to check ownership in a real app
      }
    });

    if (!answer) {
      return NextResponse.json({ error: 'Answer not found' }, { status: 404 });
    }

    // In a production app, verify the `req.headers.get('x-user-id')` matches `answer.doubts.asked_by` or is ADMIN.
    
    // Update the answer and award reputation if verified
    const updatedAnswer = await prisma.$transaction(async (tx) => {
      const updated = await tx.doubt_answers.update({
        where: { id: answerId },
        data: { is_verified },
      });

      // Award 15 reputation points if marking as verified and it's a real user
      if (is_verified && answer.answered_by) {
        
        // Check if we already awarded points for this to prevent infinite farming
        const existingLog = await tx.reputation_log.findFirst({
            where: {
                user_id: answer.answered_by,
                reason: `Verified Solution for Answer #${answerId}`
            }
        });

        if (!existingLog) {
            await tx.users.update({
            where: { id: answer.answered_by },
            data: { reputation_points: { increment: 15 } },
            });

            await tx.reputation_log.create({
            data: {
                user_id: answer.answered_by,
                points: 15,
                reason: `Verified Solution for Answer #${answerId}`,
            },
            });
        }
      }

      return updated;
    });

    return NextResponse.json({ success: true, answer: updatedAnswer });
  } catch (error) {
    console.error('Failed to verify answer:', error);
    return NextResponse.json(
      { error: 'Internal server error while verifying answer' },
      { status: 500 }
    );
  }
}
