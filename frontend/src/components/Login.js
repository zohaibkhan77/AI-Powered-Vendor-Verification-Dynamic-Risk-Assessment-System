import React, { useState } from 'react';

const Login = ({ onLogin, onRegisterClick }) => {
  const [view, setView] = useState('login'); // 'login', 'forgot', 'reset'
  const [credentials, setCredentials] = useState({
    username: '',
    password: ''
  });
  const [resetData, setResetData] = useState({
    email: '',
    code: '',
    newPassword: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoCode, setDemoCode] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    // ... rest of handleLogin remains same ...
    try {
      const response = await fetch('http://localhost:5000/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('role', data.role);
        localStorage.setItem('username', data.username);
        
        if (data.role === 'vendor' && data.vendor_id) {
          localStorage.setItem('vendorId', data.vendor_id);
        }

        if (onLogin) {
          onLogin(data.role);
        }
      } else {
        setError(data.error || 'Invalid credentials');
      }
    } catch (err) {
      console.error('Login error:', err);
      setError('Server connection failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const response = await fetch('http://localhost:5000/api/forgot_password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetData.email }),
      });

      const data = await response.json();
      if (response.ok) {
        setSuccess(data.message);
        if (data.demo_code) setDemoCode(data.demo_code);
        setView('reset');
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError('Failed to send reset request.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const response = await fetch('http://localhost:5000/api/reset_password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: resetData.email,
          new_password: resetData.newPassword,
          code: resetData.code
        }),
      });

      const data = await response.json();
      if (response.ok) {
        setSuccess('Password updated! You can now login.');
        setView('login');
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError('Failed to reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
      <div className="bg-slate-900 border border-slate-800 rounded-lg p-8 max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-semibold text-white tracking-tight mb-2">
            {view === 'login' ? 'AVRAS Login' : view === 'forgot' ? 'Forgot Password' : 'Reset Password'}
          </h1>
        </div>

        {error && (
          <div className="bg-red-900/20 border border-red-900/60 text-red-200 px-4 py-3 rounded-md text-sm mb-6">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-900/20 border border-green-900/60 text-green-200 px-4 py-3 rounded-md text-sm mb-6">
            {success} {demoCode && <strong>(Demo Code: {demoCode})</strong>}
          </div>
        )}

        {view === 'login' && (
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wide mb-2">Username / Email</label>
              <input
                type="text"
                value={credentials.username}
                onChange={(e) => setCredentials({ ...credentials, username: e.target.value })}
                required
                className="w-full bg-slate-700 border border-slate-600 rounded-md px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter username"
              />
            </div>

            <div>
              <div className="flex justify-between mb-2">
                <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wide">Password</label>
                <button
                  type="button"
                  onClick={() => { setView('forgot'); setError(''); setSuccess(''); }}
                  className="text-xs text-blue-400 hover:text-blue-300"
                >
                  Forgot password?
                </button>
              </div>
              <input
                type="password"
                value={credentials.password}
                onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                required
                className="w-full bg-slate-700 border border-slate-600 rounded-md px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter secure password"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 font-medium transition-colors duration-200"
            >
              {loading ? 'Authenticating...' : 'Login'}
            </button>
          </form>
        )}

        {view === 'forgot' && (
          <form onSubmit={handleForgotPassword} className="space-y-6">
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wide mb-2">Registered Email</label>
              <input
                type="email"
                value={resetData.email}
                onChange={(e) => setResetData({ ...resetData, email: e.target.value })}
                required
                className="w-full bg-slate-700 border border-slate-600 rounded-md px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter your email"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setView('login')}
                className="flex-1 bg-slate-800 text-gray-300 py-2 px-4 rounded-md hover:bg-slate-700 transition-colors duration-200 text-sm font-medium"
              >
                Back to Login
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 font-medium transition-colors duration-200"
              >
                {loading ? 'Sending...' : 'Reset Password'}
              </button>
            </div>
          </form>
        )}

        {view === 'reset' && (
          <form onSubmit={handleResetPassword} className="space-y-6">
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wide mb-2">Reset Code</label>
              <input
                type="text"
                value={resetData.code}
                onChange={(e) => setResetData({ ...resetData, code: e.target.value })}
                required
                className="w-full bg-slate-700 border border-slate-600 rounded-md px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter code"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wide mb-2">New Password</label>
              <input
                type="password"
                value={resetData.newPassword}
                onChange={(e) => setResetData({ ...resetData, newPassword: e.target.value })}
                required
                className="w-full bg-slate-700 border border-slate-600 rounded-md px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Min 6 characters"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setView('forgot')}
                className="flex-1 bg-slate-800 text-gray-300 py-2 px-4 rounded-md hover:bg-slate-700 transition-colors duration-200 text-sm font-medium"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-green-600 text-white py-2 px-4 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 disabled:opacity-50 font-medium transition-colors duration-200"
              >
                {loading ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        )}

        {view === 'login' && (
          <div className="mt-6 border-t border-slate-700 pt-4 text-center">
            <p className="text-gray-400 text-sm mb-2">New vendor?</p>
            <button
              onClick={onRegisterClick}
              className="w-full bg-slate-700 text-blue-300 py-2 px-4 rounded-md hover:bg-slate-600 border border-slate-600 transition-colors duration-200 text-sm font-medium"
            >
              Register Vendor Account
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;
