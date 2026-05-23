import React, { useState, useEffect } from 'react';

const VendorNotifications = ({ token }) => {
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
        setError("No token");
        setLoading(false);
        return;
    }

    fetch('http://localhost:5000/api/vendor/notifications', {
        headers: { Authorization: `Bearer ${token}` }
    })
    .then(async res => {
        if (!res.ok) throw new Error(await res.text());
        return res.json();
    })
    .then(data => {
        setNotifications(data);
        setLoading(false);
    })
    .catch(err => {
        setError(err.message);
        setLoading(false);
    });
  }, [token]);

  const getIcon = (type) => {
    const common = { viewBox: '0 0 24 24', fill: 'none', xmlns: 'http://www.w3.org/2000/svg' };

    if (type === 'Success') {
      return (
        <span className="h-9 w-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-300">
          <svg {...common} className="h-5 w-5">
            <path d="M9.2 12.2l1.9 1.9 3.8-4.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      );
    }

    if (type === 'Warning') {
      return (
        <span className="h-9 w-9 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-300">
          <svg {...common} className="h-5 w-5">
            <path d="M12 3.2 22 20.5a1.2 1.2 0 0 1-1 1.8H3a1.2 1.2 0 0 1-1-1.8L12 3.2Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
            <path d="M12 9v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M12 17.6h.01" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </span>
      );
    }

    if (type === 'Alert') {
      return (
        <span className="h-9 w-9 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-300">
          <svg {...common} className="h-5 w-5">
            <path d="M12 9v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M12 17.6h.01" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            <path d="M12 3.2 22 20.5a1.2 1.2 0 0 1-1 1.8H3a1.2 1.2 0 0 1-1-1.8L12 3.2Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          </svg>
        </span>
      );
    }

    return (
      <span className="h-9 w-9 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-200">
        <svg {...common} className="h-5 w-5">
          <path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z" stroke="currentColor" strokeWidth="1.6" />
          <path d="M12 10.8v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 7.2h.01" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      </span>
    );
  };

  if (loading) return <div className="text-gray-300 p-6">Loading notifications...</div>;
  if (error) return <div className="text-red-300 p-6 bg-slate-900 rounded border border-red-900/60">{error}</div>;

  return (
    <div className="bg-slate-900 p-6 rounded-lg border border-slate-800">
      <h3 className="text-lg font-semibold text-white mb-4 tracking-tight">Notifications</h3>
      <div className="space-y-3">
          {notifications.map(n => (
              <div key={n.id} className={`flex gap-4 p-4 rounded-md border ${
                  n.severity === 'high' ? 'bg-red-900/20 border-red-800/60' :
                  n.severity === 'medium' ? 'bg-yellow-900/20 border-yellow-800/60' :
                  'bg-slate-900 border-slate-800'
              }`}>
                  <div>{getIcon(n.type)}</div>
                  <div>
                      <h4 className="text-white font-semibold text-sm">{n.type}</h4>
                      <p className="text-gray-300 text-sm">{n.message}</p>
                      <p className="text-xs text-gray-500 mt-1">{n.timestamp}</p>
                  </div>
              </div>
          ))}
          {notifications.length === 0 && <p className="text-gray-500 text-center">No notifications</p>}
      </div>
    </div>
  );
};
export default VendorNotifications;
