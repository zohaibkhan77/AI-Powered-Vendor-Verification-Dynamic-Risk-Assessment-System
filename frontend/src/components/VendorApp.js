import React, { useState } from 'react';
import VendorDashboard from './VendorDashboard';
import VendorDocuments from './VendorDocuments';
import VendorAccess from './VendorAccess';

const Icon = ({ name, className }) => {
  const common = { className, viewBox: '0 0 24 24', fill: 'none', xmlns: 'http://www.w3.org/2000/svg' };

  if (name === 'dashboard') {
    return (
      <svg {...common}>
        <path d="M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z" fill="currentColor" />
      </svg>
    );
  }

  if (name === 'documents') {
    return (
      <svg {...common}>
        <path d="M8 3h8l3 3v15a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M16 3v3h3" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M9 11h6M9 15h6M9 19h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (name === 'lock') {
    return (
      <svg {...common}>
        <path d="M7.5 11V8.8a4.5 4.5 0 0 1 9 0V11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M6.5 11h11a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 17.5 21h-11A1.5 1.5 0 0 1 5 19.5v-7A1.5 1.5 0 0 1 6.5 11Z" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    );
  }

  return null;
};

const VendorApp = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState('dashboard');

  // Vendor/Public facing tabs - no admin features
  const tabs = [
    { id: 'dashboard', name: 'Dashboard', icon: 'dashboard', component: <VendorDashboard onNavigate={setActiveTab} /> },
    { id: 'documents', name: 'Documents', icon: 'documents', component: <VendorDocuments /> },
    { id: 'access', name: 'Access Control', icon: 'lock', component: <VendorAccess /> },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-gray-100 text-sm">
      <header className="bg-slate-900 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3">
            <div className="flex items-center">
              <h1 className="text-xl font-semibold text-white tracking-tight">Vendor Portal</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-xs text-gray-400">Secure Workspace</span>
              <button
                onClick={onLogout}
                className="bg-red-600 text-white px-3 py-1.5 rounded-md hover:bg-red-700 transition-colors text-xs font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <nav className="bg-slate-900 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-2 py-3 overflow-x-auto">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-2 rounded-md transition-colors flex items-center gap-2 whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-blue-600/90 text-white'
                    : 'text-gray-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon name={tab.icon} className={`h-4 w-4 ${activeTab === tab.id ? 'text-white' : 'text-slate-300'}`} />
                <span className="text-sm font-medium">{tab.name}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          {tabs.find(tab => tab.id === activeTab)?.component}
        </div>
      </main>
    </div>
  );
};

export default VendorApp;
