import React, { useState } from 'react';
import BoardView from '../features/boards/components/BoardView';
import Header from '../features/boards/components/Header';
import ControlPanel from '../features/boards/components/ControlPanel';
import PatternPanel from '../features/boards/components/PatternPanel';
import Footer from '../features/boards/components/Footer';
import useBoardState from '../features/boards/hooks/useBoardState';

const BOARD_ID = "1";

const appStyles = {
  display: 'flex',
  flexDirection: 'column',
  height: '100vh',
  width: '100vw',
  overflow: 'hidden',
};

const mainStyles = {
  flexGrow: 1,
  display: 'grid',
  gridTemplateColumns: '220px 1fr 280px',
  gap: '20px',
  padding: '20px',
  overflow: 'hidden'
};

export default function App() {
  const [boardSize, setBoardSize] = useState({ width: 50, height: 30 });

  const { state, patchCells, control, setSpeed, resize } = useBoardState(
    BOARD_ID,
    { initialWidth: boardSize.width, initialHeight: boardSize.height }
  );
  
  const [speed, setLocalSpeed] = useState(300);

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

  const onSpeedChange = (e) => {
    const v = Number(e.target.value);
    setLocalSpeed(v);
    setSpeed(1050 - v);
  };

  return (
    <div style={appStyles}>
      <Header />
      <main style={mainStyles}>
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
      </main>
      <Footer control={control} />
    </div>
  );
}
