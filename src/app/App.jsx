import React from 'react';
import BoardView from '../features/boards/components/BoardView';

export default function App() {
  // boardId будем брать из API — пока захардкодим 1
  return (
    <div style={{ padding: '1rem', fontFamily: 'sans-serif' }}>
      <h1>Life Board</h1>
      <BoardView boardId="1" cols={32} rows={24} />
    </div>
  );
}
