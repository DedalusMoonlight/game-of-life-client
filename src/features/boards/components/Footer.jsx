import React from 'react';
import styles from './Footer.module.css';

const PlayIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"></path></svg>
);
const PauseIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"></path></svg>
);
const StepIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"></path></svg>
);

export default function Footer({ control }) {
  return (
    <footer className={styles.footer}>
      <div className={styles.playbackControls}>
        <button onClick={() => control('start')} title="Start"><PlayIcon /></button>
        <button onClick={() => control('pause')} title="Pause"><PauseIcon /></button>
        <button onClick={() => control('step')} title="Step"><StepIcon /></button>
      </div>
    </footer>
  );
}