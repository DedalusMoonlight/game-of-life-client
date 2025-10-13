import React, { useMemo, useCallback, useState } from 'react';
import useBoardState from '../hooks/useBoardState';
import Cell from './Cell';

export default function BoardView({ boardId, cols = 32, rows = 24 }) {
  const { state, status, toggleCell, control, refresh, ready, setSpeed } = useBoardState(boardId, { cols, rows });
  const [speed, setLocalSpeed] = useState(300);

  // derive grid - if state absent, build empty grid of given size
  const grid = useMemo(() => {
    const width = state?.width || cols;
    const height = state?.height || rows;
    const map = new Map();
    (state?.cells || []).forEach(c => map.set(`${c.x},${c.y}`, c));
    const result = [];
    for (let y = 0; y < height; y++) {
      const row = [];
      for (let x = 0; x < width; x++) {
        row.push(map.get(`${x},${y}`) || { x, y, value: 0 });
      }
      result.push(row);
    }
    return result;
  }, [state, cols, rows]);

  const onToggle = useCallback((cell) => toggleCell(cell), [toggleCell]);

  const onSpeedChange = (e) => {
    const v = Number(e.target.value);
    setLocalSpeed(v);
    setSpeed(v);
  };

  return (
    <div>
      <div style={{ marginBottom: 10 }}>
        <button onClick={() => control('start')}>Start</button>
        <button onClick={() => control('pause')}>Pause</button>
        <button onClick={() => control('step')}>Step</button>
        <button onClick={() => control('reset')}>Reset</button>
        <button onClick={refresh}>Refresh</button>
        <span style={{ marginLeft: 12 }}>Speed (ms): </span>
        <input type="range" min="50" max="1000" step="10" value={speed} onChange={onSpeedChange} />
        <span style={{ marginLeft: 8 }}>{speed} ms</span>
      </div>

      <div style={{ marginBottom: 8 }}>
        WS: {ready ? 'connected' : 'disconnected'} • Status: {status} • Generation: {state?.generation ?? 0}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${grid[0]?.length || cols}, 20px)`,
          gap: 0,
          marginTop: 10,
        }}
      >
        {grid.flat().map(cell => (
          <Cell key={`${cell.x}:${cell.y}`} cell={cell} onToggle={onToggle} />
        ))}
      </div>
    </div>
  );
}
