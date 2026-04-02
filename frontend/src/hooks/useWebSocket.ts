import { useEffect, useRef } from 'react';
import { Client, IFrame } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import useTaskStore from '../store/taskStore';

export const useWebSocket = (): Client | null => {
  const addLiveUpdate = useTaskStore((state) => state.addLiveUpdate);
  const wsBaseUrl = useTaskStore((state) => state.wsBaseUrl);
  const token = useTaskStore((state) => state.token);
  const stompClientRef = useRef<Client | null>(null);

  useEffect(() => {
    try {
      if (!token) return;

      const client = new Client({
        webSocketFactory: () => new SockJS(`${wsBaseUrl}?token=${token}`),
        // Section 10: Remove console logs
        onConnect: () => {
          // Section 1: Fixed WebSocket topic from /topic/executions to /topic/task-updates
          client.subscribe('/topic/task-updates', (message) => {
            if (message.body) {
              try {
                const update = JSON.parse(message.body);
                addLiveUpdate(update);
              } catch (parseErr) {
                // Silently drop bad JSON payload
              }
            }
          });
        },
        onStompError: (_frame: IFrame) => {
          // Replaced console error with proper unhandled catch flow or silent sink
          // In production, we'd sent to telemetry
        },
      });

      client.activate();
      stompClientRef.current = client;
    } catch (err) {
      // Catch initialization errors
    }

    return () => {
      try {
        if (stompClientRef.current) {
          stompClientRef.current.deactivate();
        }
      } catch (err) {
        // Suppress cleanup error
      }
    };
  }, [addLiveUpdate, wsBaseUrl, token]); // Section 10: Complete dependency array

  return stompClientRef.current;
};
