import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const { trailId, nodeId } = await req.json();

    if (!trailId || !nodeId) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    // In a real app, you would get the user ID from the session token.
    // For this prototype, we'll assume a dummy user ID if not provided, or fetch from headers/cookies if you map it.
    // Let's check headers for x-user-id or default to 1 for demonstration, or we should get it properly if this uses next-auth.
    const userIdHeader = req.headers.get('x-user-id');
    const userId = userIdHeader ? parseInt(userIdHeader) : 1; // Fallback to 1 for development/testing if no auth provided.

    const progress = await prisma.trail_progress.upsert({
      where: {
        user_id_node_id: {
          user_id: userId,
          node_id: nodeId,
        },
      },
      update: {
        completed_at: new Date(),
      },
      create: {
        user_id: userId,
        trail_id: trailId,
        node_id: nodeId,
      },
    });

    return NextResponse.json({ success: true, progress });
  } catch (error) {
    console.error('Failed to update trail progress:', error);
    return NextResponse.json(
      { error: 'Internal server error while updating trail progress' },
      { status: 500 }
    );
  }
}
