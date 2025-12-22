<<<<<<< Updated upstream
=======
import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Header from '../features/boards/components/Header';
import MainPage from '../pages/MainPage';
import ChatPage from '../pages/ChatPage';
import ProfilePage from '../pages/ProfilePage';
import CommunityPage from '../pages/CommunityPage';
import MyPatternsPage from '../pages/MyPatternsPage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import ProtectedRoute from './components/ProtectedRoute';
import ThemeToggle from './components/ThemeToggle';
import { PatternProvider } from './context/PatternContext';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

const appStyles = {
  display: 'flex',
  flexDirection: 'column',
  height: '100vh',
  width: '100vw',
  overflow: 'hidden',
};

const contentStyles = {
  flexGrow: 1,
  overflow: 'hidden',
};

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <PatternProvider>
          <div style={appStyles}>
            <Header />
            <main style={contentStyles}>
              <Routes>
                <Route path="/" element={<Navigate to="/community" replace />} />
                <Route path="/game" element={<MainPage />} />
                <Route path="/community" element={<CommunityPage />} />
                <Route path="/chat" element={<ChatPage />} />
                
                {/* Исправление: Добавлен маршрут логина */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                
                <Route 
                  path="/profile" 
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/my-patterns" 
                  element={
                    <ProtectedRoute>
                      <MyPatternsPage />
                    </ProtectedRoute>
                  } 
                />
              </Routes>
            </main>
            <ThemeToggle />
          </div>
        </PatternProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
>>>>>>> Stashed changes
