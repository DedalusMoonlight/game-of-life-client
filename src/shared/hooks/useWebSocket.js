import { useEffect, useRef, useCallback, useState } from 'react';

/**
 * useWebSocket - улучшенный ws hook
 *
 * Пара ключевых возможностей:
 * - reconnect с экспоненциальной задержкой
 * - send(obj, { onAck }) -> если сервер вернёт ack с correlationId, вызовем onAck
 * - onMessage общий обработчик для входящих сообщений
 * - guarantees: не создаёт duplicate connections, аккуратно очищает таймеры
 *
 * NOTE: url должен быть с протоколом ws:// или wss://
 */
export default function useWebSocket({ url, onMessage, onOpen, onClose, reconnect = true }) {
  const wsRef = useRef(null);
  const pendingAcks = useRef(new Map()); // correlationId -> {resolve, reject, timeout}
  const retries = useRef(0);
  const timer = useRef(null);
  const [ready, setReady] = useState(false);

  const connect = useCallback(() => {
    if (wsRef.current) return;
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      retries.current = 0;
      setReady(true);
      if (onOpen) onOpen();
    };

    ws.onmessage = (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); }
      catch (e) {
        console.error('Invalid WS JSON', e, ev.data);
        return;
      }

      // If message is ack for correlationId -> resolve promise
      if (msg.correlationId && pendingAcks.current.has(msg.correlationId)) {
        const entry = pendingAcks.current.get(msg.correlationId);
        clearTimeout(entry._timeout);
        pendingAcks.current.delete(msg.correlationId);
        entry.resolve(msg);
      }

      // generic handler
      if (onMessage) {
        try { onMessage(msg); }
        catch (e) { console.error('onMessage handler crashed', e); }
      }
    };

    ws.onclose = (ev) => {
      wsRef.current = null;
      setReady(false);
      if (onClose) onClose(ev);
      // reject all pending acks (they won't arrive)
      pendingAcks.current.forEach(e => {
        clearTimeout(e._timeout);
        e.reject(new Error('ws-closed'));
      });
      pendingAcks.current.clear();

      if (reconnect) {
        const delay = Math.min(10000, 500 * (2 ** retries.current));
        retries.current += 1;
        timer.current = setTimeout(connect, delay);
      }
    };

    ws.onerror = (err) => {
      // onerror usually precedes onclose — не дублируем логику
      console.warn('WS error', err);
    };
  }, [url, onMessage, onOpen, onClose, reconnect]);

  const disconnect = useCallback(() => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    if (wsRef.current) { wsRef.current.close(); wsRef.current = null; }
    // reject outstanding acks
    pendingAcks.current.forEach(e => { clearTimeout(e._timeout); e.reject(new Error('manual-disconnect')); });
    pendingAcks.current.clear();
    setReady(false);
  }, []);

  /**
   * send(obj, opts)
   * - opts.timeout (ms) default 5000
   * - returns promise which resolves with server message that contains same correlationId (if any)
   * - if ws not open, returns Promise.reject
   */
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
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  return { send, ready, disconnect };
}
