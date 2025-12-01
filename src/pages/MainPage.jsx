import React, { useState, useEffect } from 'react';
import BoardView from '../features/boards/components/BoardView';
import ControlPanel from '../features/boards/components/ControlPanel';
import PatternPanel from '../features/boards/components/PatternPanel';
import Footer from '../features/boards/components/Footer';
import useBoardState from '../features/boards/hooks/useBoardState';
import { usePattern } from '../app/context/PatternContext';

const BOARD_ID = "1";

const mainStyles = {
  display: 'grid',
  gridTemplateColumns: '220px 1fr 280px',
  gap: '20px',
  padding: '20px',
  height: '100%',
  overflow: 'hidden'
};

const pageContainerStyles = {
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
};

export default function MainPage() {
  const [boardSize, setBoardSize] = useState({ width: 50, height: 30 });
  const { selectedPattern, setSelectedPattern } = usePattern();

  const { state, patchCells, control, setSpeed, resize } = useBoardState(
    BOARD_ID,
    { initialWidth: boardSize.width, initialHeight: boardSize.height }
  );

  const handleResize = (widthStep, heightStep) => {
    const newWidth = Math.max(10, boardSize.width + widthStep);
    const newHeight = Math.max(10, boardSize.height + heightStep);
    setBoardSize({ width: newWidth, height: newHeight });
    resize(newWidth, newHeight);
  };

  const handleSetSize = (newWidth, newHeight) => {
    const w = Math.max(10, newWidth);
    const h = Math.max(10, newHeight);
    setBoardSize({ width: w, height: h });
    resize(w, h);
  };

  useEffect(() => {
    if (selectedPattern && state) {
      let maxX = 0;
      let maxY = 0;
      selectedPattern.forEach(p => {
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      });

      const requiredW = Math.max(50, maxX + 10);
      const requiredH = Math.max(30, maxY + 10);

      if (requiredW > boardSize.width || requiredH > boardSize.height) {
        handleSetSize(requiredW, requiredH);
      }

      control('reset');
      
      const patch = selectedPattern.map(cell => ({ ...cell, value: 1 }));
      
      setTimeout(() => {
        patchCells(patch);
      }, 100);
      
      setSelectedPattern(null);
    }
  }, [selectedPattern, state, patchCells, control, setSelectedPattern, boardSize.width, boardSize.height]);

  const [speed, setLocalSpeed] = useState(300);

  const onSpeedChange = (e) => {
    const v = Number(e.target.value);
    setLocalSpeed(v);
    setSpeed(1050 - v);
  };

  return (
    <div style={pageContainerStyles}>
      <div style={mainStyles}>
        <PatternPanel control={control} />
        <BoardView
          cols={boardSize.width}
          rows={boardSize.height}
          state={state}
          patchCells={patchCells}
        />
        <ControlPanel
          state={state}
          speed={speed}
          onSpeedChange={onSpeedChange}
          onResize={handleResize}
          onSetSize={handleSetSize}
        />
      </div>
      <Footer control={control} />
    </div>
  );
}