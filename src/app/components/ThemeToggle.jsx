import React from 'react';
import { SunIcon, MoonIcon } from '../../icons';
import { useTheme } from '../context/ThemeContext';
import styles from './ThemeToggle.module.css';

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button 
      className={styles.themeButton} 
      onClick={toggleTheme}
      title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
    >
      {theme === 'light' ? <MoonIcon className={styles.themeIcon} /> : <SunIcon className={styles.themeIcon} />}
    </button>
  );
}

