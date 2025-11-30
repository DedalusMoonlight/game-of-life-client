import { useCallback, useEffect, useRef, useState } from 'react';
import useWebSocket from '../../../shared/hooks/useWebSocket';
import { boardsApi } from '../api';

const PATCH_DEBOUNCE_MS = 200;
const STEP_INTERVAL_DEFAULT = 300; // ms

export default function useBoardState(boardId, opts = {}) {
  const { initialSpeed = STEP_INTERVAL_DEFAULT, initialWidth = 32, initialHeight = 24 } = opts;
  const [state, setState] = useState(null);
  const [status, setStatus] = useState('idle');

  const runningRef = useRef(false);
  const intervalRef = useRef(null);
  const stepIntervalRef = useRef(initialSpeed);
  const batchRef = useRef([]);
  const batchTimerRef = useRef(null);
  const mounted = useRef(true);
  const lastSeqRef = useRef(-1);

  const wsUrl = (import.meta.env.VITE_WS_BASE || 'ws://localhost:8000') + '/v1/ws';
  const handleMessage = useCallback((msg) => {
    if (!msg || msg.boardId !== boardId) return;

    if (msg.type === 'state') {
      const snap = msg.payload;
      lastSeqRef.current = typeof msg.seq === 'number' ? msg.seq : lastSeqRef.current;
      const liveSet = new Set((snap.cells || []).map(c => `${c.x},${c.y}`));
      setState({
        seq: msg.seq,
        generation: snap.generation || 0,
        width: snap.width || 64,
        height: snap.height || 48,
        liveSet,
        cellsArray: (snap.cells || []).slice()
      });
      setStatus(prev => prev === 'loading' ? 'idle' : prev);
    } else if (msg.type === 'diff') {
      const seq = typeof msg.seq === 'number' ? msg.seq : lastSeqRef.current + 1;
      if (seq <= lastSeqRef.current) return;
      lastSeqRef.current = seq;

      setState(prev => {
        if (!prev) return prev;
        const nextLive = new Set(prev.liveSet);
        if (msg.payload.patches) {
          msg.payload.patches.forEach(p => {
            const key = `${p.x},${p.y}`;
            if (p.value) nextLive.add(key);
            else nextLive.delete(key);
          });
        }
        return {
          ...prev,
          seq,
          generation: typeof msg.payload.generation === 'number' ? msg.payload.generation : prev.generation,
          width: msg.payload.width || prev.width,
          height: msg.payload.height || prev.height,
          liveSet: nextLive,
          cellsArray: Array.from(nextLive).map(k => {
            const [x,y] = k.split(',').map(Number);
            return { x, y, value: 1 };
          })
        };
      });
    } else if (msg.type === 'status') {
    } else if (msg.type === 'error') {
      console.warn('WS error', msg);
    }
  }, [boardId]);

  const { send, ready } = useWebSocket({ url: wsUrl, onMessage: handleMessage });

  useEffect(() => {
    mounted.current = true;
    setStatus('loading');
    lastSeqRef.current = -1;
    (async () => {
      try {
        const snap = await boardsApi.getState(boardId);
        if (!mounted.current) return;
        const liveSet = new Set((snap.cells || []).map(c => `${c.x},${c.y}`));
        setState({
          seq: typeof snap.seq === 'number' ? snap.seq : lastSeqRef.current,
          generation: snap.generation || 0,
          width: snap.width || initialWidth,
          height: snap.height || initialHeight,
          liveSet,
          cellsArray: (snap.cells || []).slice()
        });
        setStatus('idle');
      } catch (err) {
        console.warn('getState failed, starting local', err);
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
  }, [boardId, initialWidth, initialHeight]);

  useEffect(() => {
    if (!ready) return;
    try { send({ action: 'subscribe', boardId }); }
    catch (e) { /* ignore */ }
    return () => { try { send({ action: 'unsubscribe', boardId }); } catch (e) {} };
  }, [ready, send, boardId]);

  const computeNextLiveSet = useCallback((liveSet, width, height, ruleset = null) => {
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

  const stepOnce = useCallback(() => {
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

  const reset = useCallback(() => {
    setState(prev => {
      if (!prev) return prev;
      const liveSet = new Set();
      return { ...prev, generation: 0, liveSet, cellsArray: [] };
    });
  }, []);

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

  const toggleCell = useCallback((cell) => {
    setState(prev => {
      if (!prev) return prev;
      const key = `${cell.x},${cell.y}`;
      const nextLive = new Set(prev.liveSet);
      const newVal = cell.value ? 0 : 1;
      if (newVal) nextLive.add(key);
      else nextLive.delete(key);
      const cellsArray = Array.from(nextLive).map(k => {
        const [x,y] = k.split(',').map(Number);
        return { x, y, value: 1 };
      });
      enqueuePatch([{ x: cell.x, y: cell.y, value: newVal }]);
      return { ...prev, liveSet: nextLive, cellsArray };
    });
  }, []);

  const patchCells = useCallback((patch) => {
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
      return { ...prev, liveSet: nextLive, cellsArray };
    });
    enqueuePatch(patch);
  }, []);

  const control = useCallback((cmd) => {
    if (cmd === 'start') start();
    else if (cmd === 'pause') pause();
    else if (cmd === 'step') step();
    else if (cmd === 'reset') {
      pause();
      reset();
    }
  }, [start, pause, step, reset]);

  const refresh = useCallback(async () => {
    setStatus('loading');
    try {
      const snap = await boardsApi.getState(boardId);
      const liveSet = new Set((snap.cells || []).map(c => `${c.x},${c.y}`));
      setState({
        seq: typeof snap.seq === 'number' ? snap.seq : lastSeqRef.current,
        generation: snap.generation || 0,
        width: snap.width || (state?.width || 64),
        height: snap.height || (state?.height || 48),
        liveSet,
        cellsArray: (snap.cells || []).slice()
      });
      setStatus('idle');
    } catch (err) {
      console.error('refresh failed', err);
      setStatus('error');
    }
  }, [boardId, state?.width, state?.height]);

  useEffect(() => {
    return () => {
      mounted.current = false;
      cleanupInterval();
      if (batchTimerRef.current) clearTimeout(batchTimerRef.current);
    };
  }, []);

  const resize = useCallback((newWidth, newHeight) => {
    setState(prev => ({
      ...prev,
      width: newWidth,
      height: newHeight,
      generation: 0,
      liveSet: new Set(),
      cellsArray: [],
    }));
  }, []);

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
    toggleCell,
    patchCells,
    control,
    start,
    pause,
    step,
    reset,
    refresh,
    setSpeed,
    resize
  };
}
