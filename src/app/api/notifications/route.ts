import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { query } from '@/lib/db';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    // Use raw query to bypass Prisma Client enum validation issues on Windows
    const notifications = await query<any[]>(
      `SELECT n.id, n.type, n.title, n.message, n.link, n.is_read, n.created_at
       FROM notifications n
       WHERE n.user_id = ?
       ORDER BY n.created_at DESC
       LIMIT 50`,
      [session.id]
    );

    const unreadCountResult = await query<any[]>(
      `SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0`,
      [session.id]
    );
    const unreadCount = Number(unreadCountResult[0]?.count || 0);

    return NextResponse.json({
      success: true,
      notifications,
      unreadCount
    });
  } catch (error) {
    console.error('Failed to fetch notifications:', error);
    return NextResponse.json({ error: 'Failed to fetch notifications' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const body = await req.json();
    const { action, notificationId } = body;

    if (action === 'read' && notificationId) {
      await prisma.notifications.updateMany({
        where: {
          id: notificationId,
          user_id: session.id
        },
        data: { is_read: true }
      });
    } else if (action === 'read_all') {
      await prisma.notifications.updateMany({
        where: { user_id: session.id },
        data: { is_read: true }
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to update notifications:', error);
    return NextResponse.json({ error: 'Failed to update notifications' }, { status: 500 });
  }
}
