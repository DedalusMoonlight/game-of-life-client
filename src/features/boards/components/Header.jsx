import React from 'react';
import { NavLink } from 'react-router-dom';
import styles from './Header.module.css';
import { CommunityIcon, ChatIcon, FolderIcon, UserIcon } from '../../../icons';

export default function Header() {
  return (
    <header className={styles.header}>
      <NavLink to="/game" className={styles.logo}>
        <h1>Game of Life</h1>
      </NavLink>
      <nav className={styles.nav}>
        <NavLink to="/community" className={({ isActive }) => `${styles.navButton} ${isActive ? styles.active : ''}`} title="Community">
          <CommunityIcon className={styles.icon} />
        </NavLink>
        <NavLink to="/chat" className={({ isActive }) => `${styles.navButton} ${isActive ? styles.active : ''}`} title="Chat">
          <ChatIcon className={styles.icon} />
        </NavLink>
        <NavLink to="/my-patterns" className={({ isActive }) => `${styles.navButton} ${isActive ? styles.active : ''}`} title="My Patterns">
          <FolderIcon className={styles.icon} />
        </NavLink>
        <NavLink to="/profile" className={({ isActive }) => `${styles.navButton} ${isActive ? styles.active : ''}`} title="Profile">
          <UserIcon className={styles.icon} />
        </NavLink>
      </nav>
    </header>
  );
}