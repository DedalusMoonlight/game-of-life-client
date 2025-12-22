import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

const api = axios.create({
  baseURL: baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Добавляем токен к каждому запросу, если он есть
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Обработка ошибок (например, если токен протух - разлогиниваем)
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Логируем только серьезные ошибки
    if (error.response && error.response.status >= 500) {
      console.error('API Server Error:', error.response.status, error.config?.url);
    } else if (!error.response) {
      console.error('API Network Error:', error.message);
    }
    
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      // Опционально: можно сделать редирект на /login через window.location
    }
    return Promise.reject(error);
  }
);

export default api;