import React, { createContext, useState, useContext, useEffect } from 'react';
import api from '../../lib/axios';

const AuthContext = createContext({
  user: null,
  login: async () => {},
  register: async () => {},
  logout: () => {},
  loading: true,
});

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkUser = async () => {
      const token = localStorage.getItem('token');
      
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const { data } = await api.get('/auth/me');
        setUser(data);
      } catch (error) {
        console.error("Session check failed", error);
        localStorage.removeItem('token');
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    
    checkUser();
  }, []);

  const login = async (username, password) => {
    const { data } = await api.post('/auth/login', { username, password });
    localStorage.setItem('token', data.access_token);
    
    const userRes = await api.get('/auth/me');
    setUser(userRes.data);
    return userRes.data;
  };

  const register = async (username, password, email) => {
    try {
      // Отправляем данные на бэкенд
      const { data } = await api.post('/auth/signup', { username, password, email }); 
      
      if (!data || !data.access_token) {
        throw new Error('Registration failed: No token received');
      }
      
      localStorage.setItem('token', data.access_token);
      
      // Получаем информацию о пользователе
      try {
        const userRes = await api.get('/auth/me');
        setUser(userRes.data);
        return userRes.data;
      } catch (meError) {
        console.warn('Failed to fetch user info after registration, but registration was successful', meError);
        // Регистрация успешна, но не удалось получить данные пользователя
        // Это не критично, пользователь может обновить страницу
        return { username, email };
      }
    } catch (error) {
      console.error('Registration error:', error);
      // Пробрасываем ошибку дальше для обработки в компоненте
      throw error;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  const value = {
    user,
    login,
    logout,
    register,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}