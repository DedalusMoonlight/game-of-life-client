import React from 'react';

export default function Cell({ cell, onToggle }) {
  const style = {
    width: 20,
    height: 20,
    backgroundColor: cell.value ? '#333' : '#eee',
    border: '1px solid #ccc',
    cursor: 'pointer',
  };
  return (
    <div
      style={style}
      onClick={() => onToggle(cell)}
      title={`(${cell.x}, ${cell.y}) = ${cell.value}`}
    />
  );
}
