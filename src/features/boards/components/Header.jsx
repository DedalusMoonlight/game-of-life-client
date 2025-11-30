import React from 'react';
import { NavLink } from 'react-router-dom';
import styles from './Header.module.css';
import { GameIcon, CommunityIcon, ChatIcon, UserIcon, SunIcon, MoonIcon } from '../../../icons';
import { useTheme } from '../../../app/context/ThemeContext';

export default function Header() {
  const { theme, toggleTheme } = useTheme();

  return (
    <header className={styles.header}>
      <NavLink to="/game" className={styles.logo}>
        <GameIcon className={styles.logoIcon} />
        <h1>Game of Life</h1>
      </NavLink>
      <nav className={styles.nav}>
        <button onClick={toggleTheme} className={styles.navButton} title="Toggle Theme">
          {theme === 'light' ? <MoonIcon className={styles.icon} /> : <SunIcon className={styles.icon} />}
        </button>
        <div className={styles.separator} />
        <NavLink to="/community" className={({ isActive }) => `${styles.navButton} ${isActive ? styles.active : ''}`} title="Community">
          <CommunityIcon className={styles.icon} />
        </NavLink>
        <NavLink to="/chat" className={({ isActive }) => `${styles.navButton} ${isActive ? styles.active : ''}`} title="Chat">
          <ChatIcon className={styles.icon} />
        </NavLink>
        <NavLink to="/profile" className={({ isActive }) => `${styles.navButton} ${isActive ? styles.active : ''}`} title="Profile">
          <UserIcon className={styles.icon} />
        </NavLink>
      </nav>
    </header>
  );
}