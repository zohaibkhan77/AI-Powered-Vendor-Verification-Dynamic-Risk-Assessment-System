import React, { useState, useEffect } from 'react';
import VendorApp from './components/VendorApp';
import AdminApp from './components/AdminApp';
import Login from './components/Login';
import VendorRegistration from './components/VendorRegistration';
import './App.css';

function App() {
  const [userRole, setUserRole] = useState(null);
  const [currentView, setCurrentView] = useState('login'); // login, register, dashboard

  useEffect(() => {
    // Check session on load
    const role = localStorage.getItem('role');
    const token = localStorage.getItem('token');

    const isTokenValid = (t) => {
      try {
        const parts = String(t).split('.');
        if (parts.length !== 3) return false;
        const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
        if (!payload || typeof payload.exp !== 'number') return false;
        const now = Math.floor(Date.now() / 1000);
        return payload.exp > now;
      } catch {
        return false;
      }
    };

    if (token && role && isTokenValid(token)) {
      setUserRole(role);
      setCurrentView('dashboard');
      return;
    }

    localStorage.clear();
    setUserRole(null);
    setCurrentView('login');
  }, []);

  const handleLogin = (role) => {
    setUserRole(role);
    setCurrentView('dashboard');
  };

  const handleLogout = () => {
    localStorage.clear();
    setUserRole(null);
    setCurrentView('login');
  };

  // 1. Registration View
  if (currentView === 'register') {
    return (
      <div className="min-h-screen bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <button 
            onClick={() => setCurrentView('login')}
            className="mb-4 text-blue-400 hover:text-blue-300 flex items-center"
          >
            ← Back to Login
          </button>
          <VendorRegistration />
        </div>
      </div>
    );
  }

  // 2. Dashboard View (Protected)
  if (currentView === 'dashboard' && userRole) {
    if (userRole === 'admin') {
      return <AdminApp onLogout={handleLogout} />;
    }
    if (userRole === 'vendor') {
      return <VendorApp onLogout={handleLogout} />;
    }
  }

  // 3. Login View (Default)
  return (
    <Login 
      onLogin={handleLogin} 
      onRegisterClick={() => setCurrentView('register')} 
    />
  );
}

export default App;

