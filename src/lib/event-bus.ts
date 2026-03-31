/**
 * In-memory event bus for server-sent events.
 * Stores connected clients and broadcasts events to them.
 * Works within a single Node.js process (dev server / single instance).
 */

export interface SSEClient {
  id: string;
  userId: number;
  controller: ReadableStreamDefaultController;
}

export type SSEEventType = 
  | 'notification'
  | 'group_message'
  | 'group_message_deleted'
  | 'group_message_pinned'
  | 'group_member_joined'
  | 'group_member_left'
  | 'group_join_request'
  | 'group_join_approved'
  | 'focus_update'
  | 'reputation_update';

export interface SSEvent {
  type: SSEEventType;
  data: any;
  targetUserIds?: number[];  // If set, only these users receive it
  targetGroupId?: number;    // If set, all members of this group receive it
}

class EventBus {
  private clients: Map<string, SSEClient> = new Map();

  addClient(client: SSEClient) {
    this.clients.set(client.id, client);
    if (process.env.NODE_ENV !== 'production') {
      console.info(`[SSE] Client connected: user=${client.userId} (${this.clients.size} total)`);
    }
  }

  removeClient(id: string) {
    this.clients.delete(id);
    if (process.env.NODE_ENV !== 'production') {
      console.info(`[SSE] Client disconnected (${this.clients.size} total)`);
    }
  }

  /**
   * Broadcast an event to specific users or all users.
   */
  broadcast(event: SSEvent) {
    const payload = `data: ${JSON.stringify({ type: event.type, data: event.data })}\n\n`;
    
    this.clients.forEach((client) => {
      // If targetUserIds is set, only send to those users
      if (event.targetUserIds && !event.targetUserIds.includes(client.userId)) {
        return;
      }
      try {
        const encoder = new TextEncoder();
        client.controller.enqueue(encoder.encode(payload));
      } catch {
        // Client may have disconnected
        this.removeClient(client.id);
      }
    });
  }

  /**
   * Send to a single user.
   */
  sendToUser(userId: number, type: SSEEventType, data: any) {
    this.broadcast({ type, data, targetUserIds: [userId] });
  }

  /**
   * Send to all connected users.
   */
  sendToAll(type: SSEEventType, data: any) {
    this.broadcast({ type, data });
  }

  getClientCount(): number {
    return this.clients.size;
  }
}

// Singleton — survives hot reload in dev via global
const globalForSSE = globalThis as unknown as { eventBus: EventBus };
export const eventBus = globalForSSE.eventBus || new EventBus();
if (process.env.NODE_ENV !== 'production') globalForSSE.eventBus = eventBus;
