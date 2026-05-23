import React, { useState, useEffect } from 'react';
import { vendorAPI } from '../services/api';
import AdminVendorManagement from './AdminVendorManagement';
import AdminVerification from './AdminVerification';
import AdminRiskDashboard from './AdminRiskDashboard';
import AdminAccessControl from './AdminAccessControl';
import AuditLogs from './AuditLogs';
import AdminSettings from './AdminSettings';
import AdminDeliverables from './AdminDeliverables';

const Icon = ({ name, className }) => {
  const common = { className, viewBox: '0 0 24 24', fill: 'none', xmlns: 'http://www.w3.org/2000/svg' };

  if (name === 'dashboard') {
    return (
      <svg {...common}>
        <path d="M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z" fill="currentColor" />
      </svg>
    );
  }

  if (name === 'users') {
    return (
      <svg {...common}>
        <path d="M16 11a4 4 0 1 0-3.2-6.4A4 4 0 0 0 16 11Z" stroke="currentColor" strokeWidth="1.8" />
        <path d="M3.5 20.2c.7-3.5 3.8-6.2 7.5-6.2 3.7 0 6.8 2.7 7.5 6.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M8.2 10.8a3.4 3.4 0 1 1 0-6.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (name === 'check-badge') {
    return (
      <svg {...common}>
        <path d="M12 2.8l2.3 1.2 2.6-.2 1.3 2.3 2.2 1.4-.2 2.6 1.1 2.4-1.1 2.4.2 2.6-2.2 1.4-1.3 2.3-2.6-.2-2.3 1.2-2.3-1.2-2.6.2-1.3-2.3-2.2-1.4.2-2.6L2.8 12l1.1-2.4-.2-2.6 2.2-1.4 1.3-2.3 2.6.2L12 2.8Z" fill="currentColor" opacity="0.15" />
        <path d="M9.2 12.2l1.9 1.9 3.8-4.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M12 2.8l2.3 1.2 2.6-.2 1.3 2.3 2.2 1.4-.2 2.6 1.1 2.4-1.1 2.4.2 2.6-2.2 1.4-1.3 2.3-2.6-.2-2.3 1.2-2.3-1.2-2.6.2-1.3-2.3-2.2-1.4.2-2.6L2.8 12l1.1-2.4-.2-2.6 2.2-1.4 1.3-2.3 2.6.2L12 2.8Z" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    );
  }

  if (name === 'warning') {
    return (
      <svg {...common}>
        <path d="M12 3.2 22 20.5a1.2 1.2 0 0 1-1 1.8H3a1.2 1.2 0 0 1-1-1.8L12 3.2Z" fill="currentColor" opacity="0.12" />
        <path d="M12 9v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M12 17.6h.01" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <path d="M12 3.2 22 20.5a1.2 1.2 0 0 1-1 1.8H3a1.2 1.2 0 0 1-1-1.8L12 3.2Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    );
  }

  if (name === 'hourglass') {
    return (
      <svg {...common}>
        <path d="M7 3h10M7 21h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M8 3c0 4 4 5 4 9s-4 5-4 9M16 3c0 4-4 5-4 9s4 5 4 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (name === 'box') {
    return (
      <svg {...common}>
        <path d="M21 8.5 12 3 3 8.5 12 14l9-5.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M3 8.5v7L12 21l9-5.5v-7" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M12 14v7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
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

  if (name === 'clipboard') {
    return (
      <svg {...common}>
        <path d="M9 4.5h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M9 3h6a2 2 0 0 1 2 2v16H7V5a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M9 9h6M9 13h6M9 17h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (name === 'gear') {
    return (
      <svg {...common}>
        <path d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z" stroke="currentColor" strokeWidth="1.8" />
        <path d="M19.4 13.1v-2.2l-2-.7a7.4 7.4 0 0 0-.8-1.4l1-1.9-1.6-1.6-1.9 1a7.4 7.4 0 0 0-1.4-.8L13.1 2.6h-2.2l-.7 2a7.4 7.4 0 0 0-1.4.8l-1.9-1L5.3 6l1 1.9a7.4 7.4 0 0 0-.8 1.4l-2 .7v2.2l2 .7c.2.5.5 1 .8 1.4l-1 1.9L6.9 20l1.9-1c.4.3.9.6 1.4.8l.7 2h2.2l.7-2c.5-.2 1-.5 1.4-.8l1.9 1 1.6-1.6-1-1.9c.3-.4.6-.9.8-1.4l2-.7Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    );
  }

  return null;
};

const AdminDashboard = ({ onLogout }) => {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [stats, setStats] = useState({
    totalVendors: 0,
    pendingVerification: 0,
    highRisk: 0,
    verified: 0
  });
  const [recentVendors, setRecentVendors] = useState([]);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await vendorAPI.getAll();
      const vendors = response.data || [];
      
      setStats({
        totalVendors: vendors.length,
        pendingVerification: vendors.filter(v => v.document_status === 'pending' || v.document_status === 'not_submitted').length,
        highRisk: vendors.filter(v => v.risk_level === 'high' || v.risk_level === 'critical').length,
        verified: vendors.filter(v => v.document_status === 'verified').length
      });

      // Sort by registration date descending and take top 5
      const sorted = [...vendors].sort((a, b) => new Date(b.registration_date) - new Date(a.registration_date));
      setRecentVendors(sorted.slice(0, 5));
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const sections = [
    { id: 'dashboard', name: 'Dashboard', icon: 'dashboard' },
    { id: 'vendors', name: 'Vendors', icon: 'users' },
    { id: 'verification', name: 'Verification', icon: 'check-badge' },
    { id: 'risk', name: 'Risk Analysis', icon: 'warning' },
    { id: 'deliverables', name: 'Deliverables', icon: 'box' },
    { id: 'access', name: 'Access Control', icon: 'lock' },
    { id: 'audits', name: 'Audit Logs', icon: 'clipboard' },
    { id: 'settings', name: 'Settings', icon: 'gear' }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-gray-100 text-sm">
      {/* Header */}
      <header className="bg-slate-900 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3">
            <h1 className="text-xl font-semibold text-white tracking-tight">Admin Dashboard</h1>
            <div className="flex items-center space-x-4">
              <span className="text-xs text-gray-400">Admin</span>
              <button 
                onClick={onLogout || (() => {
                  localStorage.removeItem('isAdmin');
                  localStorage.removeItem('adminUser');
                  window.location.href = '/';
                })}
                className="bg-red-600 text-white px-3 py-1.5 rounded-md hover:bg-red-700 transition-colors text-xs font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className="w-64 bg-slate-900 min-h-screen border-r border-slate-800">
          <nav className="p-4">
            <ul className="space-y-1.5">
              {sections.map(section => (
                <li key={section.id}>
                  <button
                    onClick={() => setActiveSection(section.id)}
                    className={`w-full text-left px-3 py-2 rounded-md transition-colors flex items-center gap-2 ${
                      activeSection === section.id
                        ? 'bg-blue-600/90 text-white'
                        : 'text-gray-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <Icon name={section.icon} className={`h-4 w-4 ${activeSection === section.id ? 'text-white' : 'text-slate-300'}`} />
                    <span className="text-sm font-medium">{section.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6">
          {activeSection === 'dashboard' && (
            <div>
              <h2 className="text-xl font-semibold mb-5 text-white tracking-tight">Overview</h2>
              
              {/* Statistics Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
                <div className="bg-slate-900 rounded-lg p-5 border border-slate-800">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wide">Total Vendors</p>
                      <p className="text-2xl font-semibold text-white mt-1">{stats.totalVendors}</p>
                    </div>
                    <div className="h-9 w-9 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-200">
                      <Icon name="users" className="h-5 w-5" />
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900 rounded-lg p-5 border border-slate-800">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wide">Pending Verification</p>
                      <p className="text-2xl font-semibold text-amber-300 mt-1">{stats.pendingVerification}</p>
                    </div>
                    <div className="h-9 w-9 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-300">
                      <Icon name="hourglass" className="h-5 w-5" />
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900 rounded-lg p-5 border border-slate-800">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wide">High Risk Vendors</p>
                      <p className="text-2xl font-semibold text-red-300 mt-1">{stats.highRisk}</p>
                    </div>
                    <div className="h-9 w-9 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-300">
                      <Icon name="warning" className="h-5 w-5" />
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900 rounded-lg p-5 border border-slate-800">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wide">Verified Vendors</p>
                      <p className="text-2xl font-semibold text-emerald-300 mt-1">{stats.verified}</p>
                    </div>
                    <div className="h-9 w-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-300">
                      <Icon name="check-badge" className="h-5 w-5" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent Registrations */}
              <div className="mb-8">
                <h3 className="text-base font-semibold mb-3 text-white">New Vendor Registrations</h3>
                <div className="bg-slate-900 rounded-lg border border-slate-800 overflow-hidden">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-900 text-gray-300 border-b border-slate-800">
                      <tr>
                        <th className="p-3 text-xs font-semibold uppercase tracking-wide">Vendor</th>
                        <th className="p-3 text-xs font-semibold uppercase tracking-wide">Company</th>
                        <th className="p-3 text-xs font-semibold uppercase tracking-wide">Registered</th>
                        <th className="p-3 text-xs font-semibold uppercase tracking-wide">Status</th>
                        <th className="p-3 text-xs font-semibold uppercase tracking-wide">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-gray-300">
                      {recentVendors.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="p-4 text-center text-gray-500">No recent registrations</td>
                        </tr>
                      ) : (
                        recentVendors.map(vendor => (
                          <tr key={vendor.id} className="hover:bg-slate-800/40 transition-colors">
                            <td className="p-3 font-medium text-white">{vendor.name}</td>
                            <td className="p-3">{vendor.company || 'N/A'}</td>
                            <td className="p-3 text-gray-400">
                              {new Date(vendor.registration_date).toLocaleDateString()}
                            </td>
                            <td className="p-3">
                              <span className={`px-2 py-1 text-xs rounded-full ${
                                vendor.document_status === 'verified' ? 'bg-green-900/50 text-green-300' :
                                vendor.document_status === 'pending' ? 'bg-yellow-900/50 text-yellow-300' :
                                'bg-gray-800 text-gray-400'
                              }`}>
                                {vendor.document_status || 'not_submitted'}
                              </span>
                            </td>
                            <td className="p-3">
                              <button 
                                onClick={() => setActiveSection('verification')}
                                className="text-blue-300 hover:text-blue-200 text-xs font-medium"
                              >
                                Review
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-slate-900 rounded-lg p-5 border border-slate-800">
                <h3 className="text-base font-semibold mb-3 text-white">Quick Actions</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <button
                    onClick={() => setActiveSection('verification')}
                    className="bg-blue-600/90 text-white px-5 py-2.5 rounded-md hover:bg-blue-600 transition-colors text-sm font-medium"
                  >
                    Review Pending Verifications
                  </button>
                  <button
                    onClick={() => setActiveSection('risk')}
                    className="bg-red-600/90 text-white px-5 py-2.5 rounded-md hover:bg-red-600 transition-colors text-sm font-medium"
                  >
                    View High Risk Vendors
                  </button>
                  <button
                    onClick={() => setActiveSection('vendors')}
                    className="bg-emerald-600/90 text-white px-5 py-2.5 rounded-md hover:bg-emerald-600 transition-colors text-sm font-medium"
                  >
                    Manage All Vendors
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'vendors' && <AdminVendorManagement />}
          {activeSection === 'verification' && <AdminVerification />}
          {activeSection === 'risk' && <AdminRiskDashboard />}
          {activeSection === 'deliverables' && <AdminDeliverables />}
          {activeSection === 'access' && <AdminAccessControl />}
          {activeSection === 'audits' && <AuditLogs />}
          {activeSection === 'settings' && <AdminSettings />}
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;
