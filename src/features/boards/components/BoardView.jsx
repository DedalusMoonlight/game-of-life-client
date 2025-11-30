import React, { useCallback, useState, useEffect, useRef, useMemo } from 'react';
import Cell from './Cell';
import styles from './BoardView.module.css';

function getLine(x0, y0, x1, y1) {
  const points = [];
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = (x0 < x1) ? 1 : -1;
  const sy = (y0 < y1) ? 1 : -1;
  let err = dx - dy;

  while (true) {
    points.push({ x: x0, y: y0 });
    if ((x0 === x1) && (y0 === y1)) break;
    let e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x0 += sx; }
    if (e2 < dx) { err += dx; y0 += sy; }
  }
  return points;
}

export default function BoardView({ state, cols, rows, patchCells }) {
  const [isDragging, setIsDragging] = useState(false);
  const gridRef = useRef(null);
  const lastPosRef = useRef(null);
  const flippedInDragRef = useRef(new Set());

  const liveSet = useMemo(() => new Set((state?.cells || []).map(c => `${c.x},${c.y}`)), [state?.cells]);

  const getCellCoordsFromEvent = useCallback((e) => {
    if (!gridRef.current) return null;
    const rect = gridRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const cellWidth = rect.width / cols;
    const cellHeight = rect.height / rows;
    const col = Math.floor(x / cellWidth);
    const row = Math.floor(y / cellHeight);
    if (col >= 0 && col < cols && row >= 0 && row < rows) {
      return { x: col, y: row };
    }
    return null;
  }, [cols, rows]);

  const handleMouseDown = useCallback((e) => {
    e.preventDefault();
    setIsDragging(true);
    flippedInDragRef.current.clear();
    
    const coords = getCellCoordsFromEvent(e);
    if (coords) {
      const coordKey = `${coords.x},${coords.y}`;
      const isAlive = liveSet.has(coordKey);
      
      flippedInDragRef.current.add(coordKey);
      patchCells([{ ...coords, value: isAlive ? 0 : 1 }]);
      lastPosRef.current = coords;
    }
  }, [getCellCoordsFromEvent, liveSet, patchCells]);

  const handleMouseMove = useCallback((e) => {
    if (!isDragging) return;
    
    const currentPos = getCellCoordsFromEvent(e);
    if (!currentPos) return;

    const lastPos = lastPosRef.current;
    if (lastPos && (lastPos.x !== currentPos.x || lastPos.y !== currentPos.y)) {
      const line = getLine(lastPos.x, lastPos.y, currentPos.x, currentPos.y);
      const patchesToCommit = [];

      line.forEach(pos => {
        const coordKey = `${pos.x},${pos.y}`;
        if (!flippedInDragRef.current.has(coordKey)) {
          flippedInDragRef.current.add(coordKey);
          const isAlive = liveSet.has(coordKey);
          patchesToCommit.push({ ...pos, value: isAlive ? 0 : 1 });
        }
      });
      
      if (patchesToCommit.length > 0) {
        patchCells(patchesToCommit);
      }
    }
    lastPosRef.current = currentPos;
  }, [isDragging, getCellCoordsFromEvent, liveSet, patchCells]);
  
  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
    lastPosRef.current = null;
    flippedInDragRef.current.clear();
  }, []);
  
  useEffect(() => {
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseUp]);

  const cellPositions = useMemo(() => {
    const positions = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        positions.push({ x, y });
      }
    }
    return positions;
  }, [cols, rows]);

  return (
    <div className={styles.container}>
      <div
        ref={gridRef}
        className={styles.grid}
        style={{
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gridTemplateRows: `repeat(${rows}, 1fr)`,
          cursor: isDragging ? 'crosshair' : 'default',
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
      >
        {cellPositions.map(pos => (
          <Cell
            key={`${pos.x}:${pos.y}`}
            cell={{ ...pos, value: liveSet.has(`${pos.x},${pos.y}`) ? 1 : 0 }}
          />
        ))}
      </div>
    </div>
  );
}
