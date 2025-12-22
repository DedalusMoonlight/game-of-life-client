import React, { useState, useEffect } from 'react';
import styles from './ControlPanel.module.css';

export default function ControlPanel(props) {
  const { state, speed, onSpeedChange, onResize, onSetSize } = props;
  const [sizeInput, setSizeInput] = useState('');

  useEffect(() => {
    if (state) {
      // Используем актуальный размер из state
      setSizeInput(`${state.width}x${state.height}`);
    }
  }, [state?.width, state?.height]);

  const handleSizeSubmit = () => {
    const match = sizeInput.match(/(\d+)[xX](\d+)/);
    if (match) {
      const width = parseInt(match[1], 10);
      const height = parseInt(match[2], 10);
      if (!isNaN(width) && !isNaN(height) && width > 0 && height > 0) {
        onSetSize(width, height);
      }
    } else {
      setSizeInput(`${state.width}x${state.height}`);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSizeSubmit();
      e.target.blur();
    }
  };

  return (
    <aside className={styles.panel}>
      <div className={styles.infoGroup}>
        <div className={styles.infoBox}>
          <span className={styles.label}>Population</span>
          <span className={styles.value}>{state?.cells?.length ?? 0}</span>
        </div>
        <div className={styles.infoBox}>
          <span className={styles.label}>Generation</span>
          <span className={styles.value}>{state?.generation ?? 0}</span>
        </div>
      </div>

      <div className={styles.controlSection}>
        <label className={styles.label} htmlFor="speed">Speed</label>
        <input
          id="speed"
          type="range"
          min="50"
          max="1000"
          step="10"
          value={speed}
          onChange={onSpeedChange}
        />
      </div>

      <div className={styles.controlSection}>
         <label className={styles.label}>Size (e.g., 80x60)</label>
         <div className={styles.buttonGroup}>
            <button onClick={() => onResize(-8, -6)}>−</button>
            <input
              type="text"
              className={styles.sizeInput}
              value={sizeInput}
              onChange={(e) => setSizeInput(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={handleSizeSubmit}
            />
            <button onClick={() => onResize(8, 6)}>+</button>
         </div>
      </div>
    </aside>
  );
}