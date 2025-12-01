import React, { createContext, useState, useContext } from 'react';

const PatternContext = createContext();

export function usePattern() {
  return useContext(PatternContext);
}

export function PatternProvider({ children }) {
  const [selectedPattern, setSelectedPattern] = useState(null);

  const value = {
    selectedPattern,
    setSelectedPattern,
  };

  return (
    <PatternContext.Provider value={value}>
      {children}
    </PatternContext.Provider>
  );
}