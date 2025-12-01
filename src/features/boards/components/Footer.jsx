import React from 'react';
import styles from './Footer.module.css';
import { PlayIcon, PauseIcon, StepIcon } from '../../../icons';

export default function Footer({ control }) {
  return (
    <footer className={styles.footer}>
      <div className={styles.playbackControls}>
        <button onClick={() => control('start')} title="Start">
          <PlayIcon className={styles.icon} />
        </button>
        <button onClick={() => control('pause')} title="Pause">
          <PauseIcon className={styles.icon} />
        </button>
        <button onClick={() => control('step')} title="Step">
          <StepIcon className={styles.icon} />
        </button>
      </div>
    </footer>
  );
}