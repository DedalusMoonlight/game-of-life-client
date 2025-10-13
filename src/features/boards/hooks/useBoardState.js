import { useCallback, useEffect, useRef, useState } from 'react';
import useWebSocket from '../../../shared/hooks/useWebSocket';
import { boardsApi } from '../api';

/**
 * useBoardState (client-side simulation)
 *
 * - Симуляция поколений происходит в браузере (локально).
 * - Поддерживает start/pause/step/reset.
 * - Хранит живые клетки как Set of "x,y" для производительности.
 * - При изменениях (toggle) делает optimistic update локально и
 *   батчит изменения для сохранения на сервере (PATCH /v1/boards/{id}/cells).
 * - Если сервер даёт authoritative snapshot при подключении, хук его подхватит.
 *
 * Формат локального state:
 * {
 *   seq: number | undefined,
 *   generation: number,
 *   width: number,
 *   height: number,
 *   liveSet: Set<string>,  // ключи "x,y"
 *   cells: [{x,y,value}, ...] // для совместимости с UI (рендер)
 * }
 */

const PATCH_DEBOUNCE_MS = 200;
const STEP_INTERVAL_DEFAULT = 300; // ms

export default function useBoardState(boardId, opts = {}) {
  const [state, setState] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | loading | running | error
  const { initialSpeed = STEP_INTERVAL_DEFAULT } = opts;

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
      // server authoritative snapshot: accept, but keep local simulation state
      const snap = msg.payload;
      lastSeqRef.current = typeof msg.seq === 'number' ? msg.seq : lastSeqRef.current;
      // convert cells array -> liveSet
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
      // server diff: merge into local authoritative state if seq is newer
      const seq = typeof msg.seq === 'number' ? msg.seq : lastSeqRef.current + 1;
      if (seq <= lastSeqRef.current) return;
      lastSeqRef.current = seq;

      // msg.payload expected to contain partial changes: { patches: [{x,y,value}, ...], generation?, width?, height? }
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
      // optional
      // ignore for local simulation
    } else if (msg.type === 'error') {
      console.warn('WS error', msg);
    }
  }, [boardId]);

  const { send, ready } = useWebSocket({ url: wsUrl, onMessage: handleMessage });

  // initial load: try REST, else create empty grid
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
          width: snap.width || 64,
          height: snap.height || 48,
          liveSet,
          cellsArray: (snap.cells || []).slice()
        });
        setStatus('idle');
      } catch (err) {
        // если сервер недоступен или нет доски — создаём пустую локальную
        console.warn('getState failed, starting local', err);
        if (!mounted.current) return;
        const w = opts.cols || 32;
        const h = opts.rows || 24;
        setState({
          seq: undefined,
          generation: 0,
          width: w,
          height: h,
          liveSet: new Set(),
          cellsArray: []
        });
        setStatus('idle');
      }
    })();

    return () => { mounted.current = false; cleanupInterval(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boardId]);

  // subscribe via WS on ready
  useEffect(() => {
    if (!ready) return;
    try { send({ action: 'subscribe', boardId }); }
    catch (e) { /* ignore */ }
    return () => { try { send({ action: 'unsubscribe', boardId }); } catch (e) {} };
  }, [ready, send, boardId]);

  // --------------------
  // Simulation core
  // --------------------

  const computeNextLiveSet = useCallback((liveSet, width, height, ruleset = null) => {
    // ruleset not used here (standard Conway). liveSet = Set of "x,y"
    // We'll compute neighbours counts via Map
    const counts = new Map(); // key -> neighbor count
    for (const key of liveSet) {
      const [x0, y0] = key.split(',').map(Number);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const x = x0 + dx;
          const y = y0 + dy;
          // optional: wrap-around? We'll treat edges as finite (no wrap). Ensure in bounds.
          if (x < 0 || y < 0 || (width && x >= width) || (height && y >= height)) continue;
          const k = `${x},${y}`;
          counts.set(k, (counts.get(k) || 0) + 1);
        }
      }
    }
    const next = new Set();
    // Survives: live cell with 2 or 3 neighbours
    // Born: dead cell with exactly 3 neighbours
    // iterate counts
    for (const [k, c] of counts.entries()) {
      if (c === 3) next.add(k);
      else if (c === 2 && liveSet.has(k)) next.add(k);
    }
    // Note: cells with 0 neighbors are not in counts; existing live cells with 0 or 1 neighbors die
    return next;
  }, []);

  // step once (local)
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

  // start / pause / reset controls
  const start = useCallback((intervalMs = stepIntervalRef.current) => {
    if (runningRef.current) return;
    runningRef.current = true;
    setStatus('running');
    intervalRef.current = setInterval(() => {
      stepOnce();
    }, intervalMs);
  }, [stepOnce]);

  const pause = useCallback(() => {
    cleanupInterval();
    setStatus('idle');
  }, []);

  const cleanupInterval = () => {
    runningRef.current = false;
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const reset = useCallback(() => {
    // reset to empty board locally
    setState(prev => {
      if (!prev) return prev;
      const liveSet = new Set();
      return { ...prev, generation: 0, liveSet, cellsArray: [] };
    });
  }, []);

  // manual step control that also pauses if running
  const step = useCallback(() => {
    // if running, do nothing or perform step—choose to step once without changing running state
    stepOnce();
  }, [stepOnce]);

  // adjust speed
  const setSpeed = useCallback((ms) => {
    stepIntervalRef.current = ms;
    if (runningRef.current) {
      cleanupInterval();
      start(ms);
    }
  }, [start]);

  // --------------------
  // Local edits -> patch batching & optional server persist
  // --------------------

  function enqueuePatch(patch) {
    // patch: [{x,y,value}]
    batchRef.current.push(...patch);
    if (batchTimerRef.current) return;
    batchTimerRef.current = setTimeout(async () => {
      batchTimerRef.current = null;
      const patches = batchRef.current.splice(0, batchRef.current.length);
      // optimistically we already applied changes to liveSet in toggleCell.
      // Try to persist via REST
      try {
        await boardsApi.patchCells(boardId, { patches });
      } catch (err) {
        console.warn('Persist patches failed', err);
        // best-effort: ignore or request server snapshot to reconcile
      }
    }, PATCH_DEBOUNCE_MS);
  }

  // toggle a cell locally and enqueue patch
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
      // enqueue patch for persistence
      enqueuePatch([{ x: cell.x, y: cell.y, value: newVal }]);
      return { ...prev, liveSet: nextLive, cellsArray };
    });
  }, []);

  // explicit patchCells api (batched)
  const patchCells = useCallback((patch) => {
    // apply locally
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

  // control helper: start/pause/step/reset
  const control = useCallback((cmd) => {
    if (cmd === 'start') start();
    else if (cmd === 'pause') pause();
    else if (cmd === 'step') step();
    else if (cmd === 'reset') reset();
  }, [start, pause, step, reset]);

  // refresh authoritative state from server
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

  // cleanup timers on unmount
  useEffect(() => {
    return () => {
      mounted.current = false;
      cleanupInterval();
      if (batchTimerRef.current) clearTimeout(batchTimerRef.current);
    };
  }, []);

  return {
    state: state ? {
      seq: state.seq,
      generation: state.generation,
      width: state.width,
      height: state.height,
      cells: state.cellsArray // UI expects array form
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
    setSpeed
  };
}
