import { useCallback, useEffect, useRef, useState } from 'react';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8080';


export function useWebSocket(onMessage) {
  const wsRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);

  
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  const connect = useCallback(() => {
    const existing = wsRef.current;
    if (existing && (existing.readyState === WebSocket.OPEN || existing.readyState === WebSocket.CONNECTING)) {
      return existing;
    }

    const ws = new WebSocket(WS_URL);

    ws.onopen = () => setIsConnected(true);
    ws.onclose = () => setIsConnected(false);
    ws.onerror = () => {
      
      console.error('[ws] connection error');
    };
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        onMessageRef.current(data);
      } catch (err) {
        console.error('[ws] failed to parse message', err);
      }
    };

    wsRef.current = ws;
    return ws;
  }, []);

  const send = useCallback(
    (payload) => {
      const ws = connect();
      const json = JSON.stringify(payload);

      if (ws.readyState === WebSocket.OPEN) {
        ws.send(json);
      } else {
        
        ws.addEventListener('open', () => ws.send(json), { once: true });
      }
    },
    [connect]
  );

  useEffect(() => {
    connect();
    return () => {
      wsRef.current?.close();
    };
  }, [connect]);

  return { send, isConnected };
}
