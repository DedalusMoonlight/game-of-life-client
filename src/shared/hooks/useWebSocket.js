import { useEffect, useRef, useCallback, useState } from 'react';

export default function useWebSocket({ url, onMessage, onOpen, onClose, reconnect = true }) {
  const wsRef = useRef(null);
  const pendingAcks = useRef(new Map());
  const retries = useRef(0);
  const timer = useRef(null);
  const connectingRef = useRef(false);
  const [ready, setReady] = useState(false);
  const urlRef = useRef(url);
  const onMessageRef = useRef(onMessage);
  const onOpenRef = useRef(onOpen);
  const onCloseRef = useRef(onClose);
  const reconnectRef = useRef(reconnect);

  // Обновляем refs при изменении
  useEffect(() => {
    urlRef.current = url;
    onMessageRef.current = onMessage;
    onOpenRef.current = onOpen;
    onCloseRef.current = onClose;
    reconnectRef.current = reconnect;
  }, [url, onMessage, onOpen, onClose, reconnect]);

  const connect = useCallback(() => {
    if (!urlRef.current || urlRef.current === 'ws://localhost' || urlRef.current === 'ws://localhost/') {
      console.log('WebSocket: Invalid URL, skipping connection', urlRef.current);
      return;
    }
    
    // Предотвращаем множественные попытки подключения
    if (wsRef.current) {
      // Если уже есть соединение, проверяем его состояние
      if (wsRef.current.readyState === WebSocket.CONNECTING || wsRef.current.readyState === WebSocket.OPEN) {
        console.log('WebSocket: Already connecting/connected, skipping');
        return;
      }
      // Если соединение закрыто, очищаем его
      if (wsRef.current.readyState === WebSocket.CLOSED) {
        wsRef.current = null;
      }
    }
    
    if (connectingRef.current) {
      console.log('WebSocket: Already attempting to connect, skipping');
      return;
    }

    // Ограничиваем количество попыток переподключения
    if (retries.current > 10) {
      console.warn('WebSocket: Too many reconnection attempts, stopping');
      return;
    }
    
    connectingRef.current = true;
    console.log('WebSocket: Attempting to connect to', urlRef.current);
    
    try {
        const ws = new WebSocket(urlRef.current);
        wsRef.current = ws;

        ws.onopen = () => {
          console.log('WebSocket: Connected successfully');
          retries.current = 0;
          connectingRef.current = false;
          setReady(true);
          if (onOpenRef.current) onOpenRef.current();
        };

        ws.onmessage = (ev) => {
          let msg;
          try { msg = JSON.parse(ev.data); }
          catch (e) {
            console.error('Invalid WS JSON', e, ev.data);
            return;
          }

          if (msg.correlationId && pendingAcks.current.has(msg.correlationId)) {
            const entry = pendingAcks.current.get(msg.correlationId);
            clearTimeout(entry._timeout);
            pendingAcks.current.delete(msg.correlationId);
            entry.resolve(msg);
          }

          if (onMessageRef.current) {
            try { onMessageRef.current(msg); }
            catch (e) { console.error('onMessage handler crashed', e); }
          }
        };

        ws.onclose = (ev) => {
          wsRef.current = null;
          connectingRef.current = false;
          setReady(false);
          if (onCloseRef.current) onCloseRef.current(ev);
          pendingAcks.current.forEach(e => {
            clearTimeout(e._timeout);
            e.reject(new Error('ws-closed'));
          });
          pendingAcks.current.clear();

          // Переподключение только если это не было намеренное закрытие
          if (reconnectRef.current && ev.code !== 1000) {
            const delay = Math.min(10000, 1000 * (1 + retries.current));
            retries.current += 1;
            timer.current = setTimeout(() => {
              if (urlRef.current && !connectingRef.current && !wsRef.current) {
                connect();
              }
            }, delay);
          }
        };

        ws.onerror = (err) => {
          connectingRef.current = false;
          console.error('WebSocket error:', err);
          console.error('WebSocket URL:', urlRef.current);
          console.error('WebSocket state:', ws.readyState);
        };
    } catch (e) {
        connectingRef.current = false;
        console.error("Failed to create WebSocket", e);
    }
  }, []); // Без зависимостей, используем refs

  const disconnect = useCallback(() => {
    if (timer.current) { 
      clearTimeout(timer.current); 
      timer.current = null; 
    }
    if (wsRef.current) { 
      wsRef.current.close(1000, 'Manual disconnect'); 
      wsRef.current = null; 
    }
    connectingRef.current = false;
    retries.current = 0;
    pendingAcks.current.forEach(e => { 
      clearTimeout(e._timeout); 
      e.reject(new Error('manual-disconnect')); 
    });
    pendingAcks.current.clear();
    setReady(false);
  }, []);

  const send = useCallback((obj, opts = {}) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error('ws-not-open'));
    }
    const correlationId = obj.correlationId || (Date.now().toString(36) + Math.random().toString(36).slice(2,8));
    obj.correlationId = correlationId;

    try {
      wsRef.current.send(JSON.stringify(obj));
    } catch (e) {
      return Promise.reject(e);
    }

    const timeout = opts.timeout || 5000;
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => {
        pendingAcks.current.delete(correlationId);
        reject(new Error('ack-timeout'));
      }, timeout);
      pendingAcks.current.set(correlationId, { resolve, reject, _timeout: t });
    });
  }, []);

  useEffect(() => {
    // Подключаемся только если URL валидный
    if (url && url !== 'ws://localhost' && url !== 'ws://localhost/') {
      // Небольшая задержка для предотвращения множественных подключений в StrictMode
      const timeoutId = setTimeout(() => {
        if (urlRef.current === url && !wsRef.current && !connectingRef.current) {
          connect();
        }
      }, 100);
      
      return () => {
        clearTimeout(timeoutId);
        disconnect();
      };
    }
    return () => {
      disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]); // Подключаемся только при изменении URL

  return { send, ready, disconnect };
}