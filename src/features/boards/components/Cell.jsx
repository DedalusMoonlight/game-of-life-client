import React from 'react';
import styles from './Cell.module.css';

export default function Cell({ cell }) {
  const cellClass = `${styles.cell} ${cell.value ? styles.alive : styles.dead}`;

  return (
    <div className={cellClass} />
  );
}
