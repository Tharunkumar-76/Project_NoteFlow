import { query } from './db';
import { eventBus } from './event-bus';

/**
 * Creates a notification for a user and sends it via SSE if connected.
 * Call this from API routes when noteworthy events happen.
 */
export async function createNotification(
  userId: number,
  type: 'DOUBT_REPLY' | 'EVENT' | 'REPUTATION' | 'NOTE_UPLOAD' | 'SYSTEM' | 'GROUP_JOIN' | 'GROUP_MESSAGE',
  title: string,
  message: string,
  link?: string
) {
  try {
    // 1. Persist to DB
    await query(
      `INSERT INTO notifications (user_id, type, title, message, link) VALUES (?, ?, ?, ?, ?)`,
      [userId, type, title, message, link || null]
    );

    // 2. Send via SSE for real-time update
    eventBus.sendToUser(userId, 'notification', {
      type,
      title,
      message,
      link: link || null,
    });
  } catch (error) {
    console.error('Failed to create notification:', error);
  }
}

/**
 * Creates notifications for multiple users at once.
 * Useful for broadcast events (new event, new note, etc.)
 */
export async function broadcastNotification(
  userIds: number[],
  type: 'DOUBT_REPLY' | 'EVENT' | 'REPUTATION' | 'NOTE_UPLOAD' | 'SYSTEM' | 'GROUP_JOIN' | 'GROUP_MESSAGE',
  title: string,
  message: string,
  link?: string
) {
  if (userIds.length === 0) return;
  try {
    for (const userId of userIds) {
      await createNotification(userId, type, title, message, link);
    }
  } catch (error) {
    console.error('Failed to broadcast notification:', error);
  }
}
