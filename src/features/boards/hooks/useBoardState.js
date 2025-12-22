import { useCallback, useEffect, useRef, useState } from 'react';
import useWebSocket from '../../../shared/hooks/useWebSocket';
import { boardsApi } from '../api';

const PATCH_DEBOUNCE_MS = 200;
const STEP_INTERVAL_DEFAULT = 300;

export default function useBoardState(boardId, opts = {}) {
  const { initialSpeed = STEP_INTERVAL_DEFAULT, initialWidth = 50, initialHeight = 30 } = opts;
  const [state, setState] = useState(null);
  const [status, setStatus] = useState('idle');

  const runningRef = useRef(false);
  const intervalRef = useRef(null);
  const stepIntervalRef = useRef(initialSpeed);
  const batchRef = useRef([]);
  const batchTimerRef = useRef(null);
  const mounted = useRef(true);
  const ignoreWebSocketUpdatesRef = useRef(false);
  const lastGenerationRef = useRef(0);

  // Безопасное формирование URL для WebSocket
  const getWebSocketUrl = () => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    // Формируем URL из VITE_API_URL или используем дефолт
    let host = import.meta.env.VITE_API_URL?.replace(/^https?:\/\//, '') || 'localhost:8000';
    // Убираем /api из конца, если есть
    host = host.replace(/\/api\/?$/, '');
    return `${protocol}//${host}/api/realtime/sessions/${boardId}`;
  };
  
  const wsUrl = boardId ? getWebSocketUrl() : null;
  
  const handleMessage = useCallback((msg) => {
    if (!msg) return;
    if (msg.type === 'state_update') {
        // Игнорируем WebSocket обновления, если установлен флаг (например, во время применения паттерна)
        if (ignoreWebSocketUpdatesRef.current) {
          return;
        }
        
        const updateGeneration = msg.payload.generation || 0;
        
        // Игнорируем устаревшие обновления (generation меньше текущего)
        setState(prev => {
          if (!prev) return prev;
          if (updateGeneration < prev.generation) {
            // Устаревшее обновление - игнорируем
            return prev;
          }
          
          const snap = msg.payload.state;
          const liveSet = new Set((snap.alive_cells || []).map(c => `${c.x},${c.y}`));
          lastGenerationRef.current = updateGeneration;
          return {
              ...prev,
              generation: updateGeneration,
              liveSet,
              cellsArray: (snap.alive_cells || []).map(c => ({...c, value: 1}))
          };
        });
    }
  }, []);

  // Передаем null, если URL не определен, useWebSocket должен это обработать (или не подключаться)
  const { send, ready } = useWebSocket({ url: wsUrl || null, onMessage: handleMessage, reconnect: !!wsUrl });

  useEffect(() => {
    mounted.current = true;
    setStatus('loading');
    (async () => {
      try {
        let snap;
        try {
            snap = await boardsApi.getState(boardId);
        } catch (e) {
            await boardsApi.createBoard({ 
                name: "Demo Board", 
                width: initialWidth, 
                height: initialHeight,
                owner_id: 1
            });
            snap = { cells: [], width: initialWidth, height: initialHeight, generation: 0 };
        }

        if (!mounted.current) return;
        const liveSet = new Set((snap.cells || []).map(c => `${c.x},${c.y}`));
        
        const initialGeneration = snap.generation || 0;
        lastGenerationRef.current = initialGeneration;
        setState({
          seq: 0,
          generation: initialGeneration,
          width: snap.width || initialWidth,
          height: snap.height || initialHeight,
          liveSet,
          cellsArray: (snap.cells || []).slice()
        });
        setStatus('idle');
      } catch (err) {
        console.warn('Backend connection failed, falling back to local empty state', err);
        if (!mounted.current) return;
        setState({
          seq: undefined,
          generation: 0,
          width: initialWidth,
          height: initialHeight,
          liveSet: new Set(),
          cellsArray: []
        });
        setStatus('idle');
      }
    })();

    return () => { mounted.current = false; cleanupInterval(); };
  }, [boardId]); // Убрали initialWidth и initialHeight из зависимостей, чтобы не перезагружать при изменении размера

  const computeNextLiveSet = useCallback((liveSet, width, height) => {
    const counts = new Map();
    for (const key of liveSet) {
      const [x0, y0] = key.split(',').map(Number);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const x = x0 + dx;
          const y = y0 + dy;
          if (x < 0 || y < 0 || (width && x >= width) || (height && y >= height)) continue;
          const k = `${x},${y}`;
          counts.set(k, (counts.get(k) || 0) + 1);
        }
      }
    }
    const next = new Set();
    for (const [k, c] of counts.entries()) {
      if (c === 3) next.add(k);
      else if (c === 2 && liveSet.has(k)) next.add(k);
    }
    return next;
  }, []);

  const stepOnce = useCallback(async () => {
    setState(prev => {
      if (!prev) return prev;
      const nextLive = computeNextLiveSet(prev.liveSet, prev.width, prev.height);
      const nextCellsArray = Array.from(nextLive).map(k => {
        const [x, y] = k.split(',').map(Number);
        return { x, y, value: 1 };
      });
      return {
        ...prev,
        generation: (prev.generation || 0) + 1,
        liveSet: nextLive,
        cellsArray: nextCellsArray
      };
    });
  }, [computeNextLiveSet]);

  const start = useCallback((intervalMs = stepIntervalRef.current) => {
    if (runningRef.current) return;
    runningRef.current = true;
    setStatus('running');
    intervalRef.current = setInterval(() => {
      stepOnce();
    }, intervalMs);
  }, [stepOnce]);
  
  const cleanupInterval = () => {
    runningRef.current = false;
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const pause = useCallback(() => {
    cleanupInterval();
    setStatus('idle');
  }, []);

  const reset = useCallback(async () => {
    // Блокируем WebSocket обновления во время reset
    ignoreWebSocketUpdatesRef.current = true;
    try {
        await boardsApi.reset(boardId);
    } catch(e) { console.error("Reset failed on server", e); }

    setState(prev => {
      if (!prev) return prev;
      const liveSet = new Set();
      lastGenerationRef.current = 0;
      const newState = { ...prev, generation: 0, liveSet, cellsArray: [] };
      // Разблокируем WebSocket обновления после небольшой задержки
      setTimeout(() => {
        ignoreWebSocketUpdatesRef.current = false;
      }, 300);
      return newState;
    });
  }, [boardId]);

  const step = useCallback(() => {
    stepOnce();
  }, [stepOnce]);

  const setSpeed = useCallback((ms) => {
    stepIntervalRef.current = ms;
    if (runningRef.current) {
      cleanupInterval();
      start(ms);
    }
  }, [start]);

  function enqueuePatch(patch) {
    batchRef.current.push(...patch);
    if (batchTimerRef.current) return;
    batchTimerRef.current = setTimeout(async () => {
      batchTimerRef.current = null;
      const patches = batchRef.current.splice(0, batchRef.current.length);
      try {
        await boardsApi.patchCells(boardId, { patches });
      } catch (err) {
        console.warn('Persist patches failed', err);
      }
    }, PATCH_DEBOUNCE_MS);
  }

  const patchCells = useCallback((patch) => {
    // Блокируем WebSocket обновления во время применения патча
    ignoreWebSocketUpdatesRef.current = true;
    
    setState(prev => {
      if (!prev) return prev;
      const nextLive = new Set(prev.liveSet);
      for (const p of patch) {
        const key = `${p.x},${p.y}`;
        if (p.value) nextLive.add(key);
        else nextLive.delete(key);
      }
      const cellsArray = Array.from(nextLive).map(k => {
        const [x,y] = k.split(',').map(Number);
        return { x, y, value: 1 };
      });
      const newState = { ...prev, liveSet: nextLive, cellsArray };
      
      // Разблокируем WebSocket обновления после небольшой задержки
      setTimeout(() => {
        ignoreWebSocketUpdatesRef.current = false;
      }, 200);
      
      return newState;
    });
    enqueuePatch(patch);
  }, [boardId]);

  const control = useCallback((cmd) => {
    if (cmd === 'start') start();
    else if (cmd === 'pause') pause();
    else if (cmd === 'step') step();
    else if (cmd === 'reset') {
      pause();
      reset();
    }
  }, [start, pause, step, reset]);

  const resize = useCallback(async (newWidth, newHeight) => {
    // Блокируем WebSocket обновления во время resize
    ignoreWebSocketUpdatesRef.current = true;
    
    // Обновляем локальный state сразу для отзывчивости UI
    setState(prev => {
      if (!prev) return prev;
      lastGenerationRef.current = 0;
      const newState = {
        ...prev,
        width: newWidth,
        height: newHeight,
        generation: 0,
        liveSet: new Set(),
        cellsArray: [],
      };
      // Разблокируем WebSocket обновления после небольшой задержки
      setTimeout(() => {
        ignoreWebSocketUpdatesRef.current = false;
      }, 300);
      return newState;
    });
    
    // Сохраняем размер на сервер асинхронно, не блокируя UI
    boardsApi.updateBoard(boardId, {
      width: newWidth,
      height: newHeight
    }).catch(err => {
      console.warn('Failed to save board size to server', err);
      // Не блокируем UI, если сохранение не удалось
    });
  }, [boardId]);

  return {
    state: state ? {
      seq: state.seq,
      generation: state.generation,
      width: state.width,
      height: state.height,
      cells: state.cellsArray
    } : null,
    status,
    ready,
    patchCells,
    control,
    setSpeed,
    resize
  };
}