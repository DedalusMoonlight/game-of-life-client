import React from 'react';
import styles from './PatternPanel.module.css';

export default function PatternPanel({ control }) {
  return (
    <aside className={styles.panel}>
      <h2 className={styles.title}>Patterns</h2>
      <button className={styles.button} onClick={() => control('reset')}>
        Clear Board
      </button>
      <button className={styles.button} disabled>
        Randomize
      </button>
      <button className={styles.button} disabled>
        Load Pattern
      </button>
       <button className={styles.button} disabled>
        Save Pattern
      </button>
    </aside>
  );
}