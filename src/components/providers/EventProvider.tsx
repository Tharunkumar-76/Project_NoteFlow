'use client';

import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';

type EventHandler = (data: any) => void;

interface EventContextType {
  subscribe: (eventType: string, handler: EventHandler) => () => void;
  isConnected: boolean;
}

const EventContext = createContext<EventContextType>({
  subscribe: () => () => {},
  isConnected: false,
});

export function useEvents() {
  return useContext(EventContext);
}

/**
 * Subscribes to a specific SSE event type.
 * Returns cleanup automatically on unmount.
 */
export function useEventListener(eventType: string, handler: EventHandler) {
  const { subscribe } = useEvents();
  
  useEffect(() => {
    const unsubscribe = subscribe(eventType, handler);
    return unsubscribe;
  }, [eventType, handler, subscribe]);
}

export function EventProvider({ children }: { children: React.ReactNode }) {
  const [isConnected, setIsConnected] = useState(false);
  const listenersRef = useRef<Map<string, Set<EventHandler>>>(new Map());
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const connect = useCallback(() => {
    // Don't create duplicate connections
    if (eventSourceRef.current?.readyState === EventSource.OPEN) return;

    try {
      const es = new EventSource('/api/sse');
      eventSourceRef.current = es;

      es.onopen = () => {
        setIsConnected(true);
      };

      es.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          const { type, data } = parsed;

          // Dispatch to all listeners of this type
          const handlers = listenersRef.current.get(type);
          if (handlers) {
            handlers.forEach(handler => {
              try { handler(data); } catch (e) { console.error('[SSE] Handler error:', e); }
            });
          }

          // Also dispatch to wildcard listeners
          const wildcardHandlers = listenersRef.current.get('*');
          if (wildcardHandlers) {
            wildcardHandlers.forEach(handler => {
              try { handler({ type, data }); } catch (e) { console.error('[SSE] Wildcard handler error:', e); }
            });
          }
        } catch {
          // Non-JSON message (keepalive), ignore
        }
      };

      es.onerror = () => {
        setIsConnected(false);
        es.close();
        eventSourceRef.current = null;

        // Reconnect after 3 seconds
        if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = setTimeout(connect, 3000);
      };
    } catch {
      // SSE not supported or connection failed
      setIsConnected(false);
    }
  }, []);

  useEffect(() => {
    connect();

    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [connect]);

  const subscribe = useCallback((eventType: string, handler: EventHandler) => {
    if (!listenersRef.current.has(eventType)) {
      listenersRef.current.set(eventType, new Set());
    }
    listenersRef.current.get(eventType)!.add(handler);

    // Return unsubscribe function
    return () => {
      const handlers = listenersRef.current.get(eventType);
      if (handlers) {
        handlers.delete(handler);
        if (handlers.size === 0) {
          listenersRef.current.delete(eventType);
        }
      }
    };
  }, []);

  return (
    <EventContext.Provider value={{ subscribe, isConnected }}>
      {children}
    </EventContext.Provider>
  );
}
