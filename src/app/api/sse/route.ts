import { getSession } from '@/lib/auth';
import { eventBus } from '@/lib/event-bus';

export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await getSession();
  if (!session) {
    return new Response('Unauthorized', { status: 401 });
  }

  const clientId = `${session.id}_${Date.now()}`;

  const stream = new ReadableStream({
    start(controller) {
      // Register this client
      eventBus.addClient({
        id: clientId,
        userId: session.id,
        controller,
      });

      // Send initial heartbeat
      const encoder = new TextEncoder();
      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'connected', data: { clientId } })}\n\n`));

      // Keep-alive ping every 30s
      const keepAlive = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: keepalive\n\n`));
        } catch {
          clearInterval(keepAlive);
        }
      }, 30000);

      // Cleanup on close
      const cleanup = () => {
        clearInterval(keepAlive);
        eventBus.removeClient(clientId);
      };

      // Store cleanup so we can call it from cancel
      (controller as any).__cleanup = cleanup;
    },
    cancel(controller: any) {
      if (controller?.__cleanup) controller.__cleanup();
      else eventBus.removeClient(clientId);
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
