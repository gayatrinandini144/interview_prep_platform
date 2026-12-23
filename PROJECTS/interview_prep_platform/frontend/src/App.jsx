import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import AppShell from './components/AppShell';

import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Home from './pages/Home';
import Setup from './pages/Setup';
import Practice from './pages/Practice';
import InterviewStart from './pages/InterviewStart';
import InterviewChat from './pages/InterviewChat';
import Results from './pages/Results';
import History from './pages/History';
import Learn from './pages/Learn';

function ProtectedShell() {
  const { user, loading } = useAuth();
  if (loading) return null;
  return user ? <AppShell /> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedShell />}>
        <Route path="/home" element={<Home />} />
        <Route path="/setup" element={<Setup />} />
        <Route path="/session/:sessionId" element={<Practice />} />
        <Route path="/interview" element={<InterviewStart />} />
        <Route path="/interview/:id" element={<InterviewChat />} />
        <Route path="/results/:sessionId" element={<Results />} />
        <Route path="/history" element={<History />} />
        <Route path="/learn" element={<Learn />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
