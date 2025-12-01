import React, { createContext, useState, useContext } from 'react';
import { mockCurrentUser } from '../../mockData';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const login = async (username, password) => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (username === 'user' && password === 'password') {
          setUser(mockCurrentUser);
          resolve(mockCurrentUser);
        } else {
          reject(new Error('Invalid username or password'));
        }
      }, 1000);
    });
  };

  const register = async (username, password, email) => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        if (username === 'user') {
          reject(new Error('Username is already taken'));
        } else {
          const newUser = { 
            id: `u${Date.now()}`,
            name: username, 
            username: username,
            email: email,
            avatar: '👤',
            bio: 'New member of the Game of Life community.'
          };
          setUser(newUser);
          resolve(newUser);
        }
      }, 1000);
    });
  };

  const logout = () => {
    setUser(null);
  };

  const value = {
    user,
    login,
    logout,
    register,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}