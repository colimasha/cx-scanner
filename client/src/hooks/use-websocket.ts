import { useEffect, useState, useCallback } from "react";
import { wsClient } from "@/lib/websocket";
import type { WSMessage } from "@shared/schema";

export function useWebSocket() {
  const [isConnected, setIsConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<WSMessage | null>(null);

  useEffect(() => {
    wsClient.connect();

    const unsubscribe = wsClient.subscribe((message) => {
      setLastMessage(message);
    });

    const checkConnection = setInterval(() => {
      setIsConnected(wsClient.isConnected());
    }, 1000);

    return () => {
      unsubscribe();
      clearInterval(checkConnection);
    };
  }, []);

  const subscribe = useCallback((handler: (message: WSMessage) => void) => {
    return wsClient.subscribe(handler);
  }, []);

  return { isConnected, lastMessage, subscribe };
}
