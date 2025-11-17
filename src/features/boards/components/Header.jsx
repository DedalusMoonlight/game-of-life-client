import React from 'react';
import styles from './Header.module.css';

export default function Header() {
  return (
    <header className={styles.header}>
      <h1 className={styles.logo}>Game of Life</h1>
      <nav className={styles.nav}>
        <button className={styles.navButton} title="Community">👥</button>
        <button className={styles.navButton} title="Chat">💬</button>
        <button className={styles.navButton} title="Profile">👤</button>
      </nav>
    </header>
  );
}