import React, { useState, useEffect } from 'react';
import { vendorAPI } from '../services/api';
import VendorInvoices from './VendorInvoices';
import VendorDeliverables from './VendorDeliverables';
import VendorNotifications from './VendorNotifications';
import VendorSupport from './VendorSupport';

const Icon = ({ name, className }) => {
  const common = { className, viewBox: '0 0 24 24', fill: 'none', xmlns: 'http://www.w3.org/2000/svg' };

  if (name === 'dashboard') {
    return (
      <svg {...common}>
        <path d="M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z" fill="currentColor" />
      </svg>
    );
  }

  if (name === 'invoice') {
    return (
      <svg {...common}>
        <path d="M7 3h10v18l-2-1-2 1-2-1-2 1-2-1-2 1V3Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M9 8h6M9 12h6M9 16h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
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

  if (name === 'bell') {
    return (
      <svg {...common}>
        <path d="M12 22a2.2 2.2 0 0 0 2.1-1.6H9.9A2.2 2.2 0 0 0 12 22Z" fill="currentColor" opacity="0.9" />
        <path d="M18 16.5H6c1-1.2 1.5-2.4 1.5-4V10a4.5 4.5 0 0 1 9 0v2.5c0 1.6.5 2.8 1.5 4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    );
  }

  if (name === 'support') {
    return (
      <svg {...common}>
        <path d="M12 3a7.5 7.5 0 0 0-7.5 7.5v2.7a2.8 2.8 0 0 0 2.8 2.8H8v-6H7.3a.8.8 0 0 0-.8.8v4.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M16 18h.7a2.8 2.8 0 0 0 2.8-2.8v-2.7A7.5 7.5 0 0 0 12 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M16 18a4 4 0 0 1-4 4h-2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (name === 'shield') {
    return (
      <svg {...common}>
        <path d="M12 2.8l7 3.6v6.6c0 4.6-3 7.9-7 9.2-4-1.3-7-4.6-7-9.2V6.4l7-3.6Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M9.2 12.1l1.8 1.8 3.9-4.1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (name === 'alert') {
    return (
      <svg {...common}>
        <path d="M12 3.2 22 20.5a1.2 1.2 0 0 1-1 1.8H3a1.2 1.2 0 0 1-1-1.8L12 3.2Z" fill="currentColor" opacity="0.12" />
        <path d="M12 9v5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M12 17.6h.01" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <path d="M12 3.2 22 20.5a1.2 1.2 0 0 1-1 1.8H3a1.2 1.2 0 0 1-1-1.8L12 3.2Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    );
  }

  return null;
};

const VendorDashboard = ({ onNavigate }) => {
  const [vendorId, setVendorId] = useState(null);
  const [inputVendorId, setInputVendorId] = useState('');
  const [vendorData, setVendorData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    // In a real app, get vendor ID from authentication/session
    // For demo, we'll use localStorage or prompt
    const storedVendorId = localStorage.getItem('vendorId');
    if (storedVendorId) {
      setVendorId(storedVendorId);
      setInputVendorId(storedVendorId);
      loadVendorData(storedVendorId);
    } else {
      setLoading(false);
    }
  }, []);

  const handleLoadDashboard = () => {
    if (inputVendorId && inputVendorId.trim() !== '') {
      const id = inputVendorId.trim();
      localStorage.setItem('vendorId', id);
      setVendorId(id);
      loadVendorData(id);
    } else {
      alert('Please enter a Vendor ID');
    }
  };

  const loadVendorData = async (id) => {
    try {
      setLoading(true);
      setVendorData(null); // Clear previous data first
      const response = await vendorAPI.getById(id);
      if (response.data && response.data.id) {
        setVendorData(response.data);
      } else {
        // Fallback: try to find vendor in the list
        // This fallback is dangerous if getById failed due to auth/permission
        // But for this demo app without strict auth, it's ok-ish. 
        // Better to rely on getById.
        setVendorData(null);
      }
    } catch (error) {
      console.error('Error loading vendor data:', error);
      setVendorData(null);
    } finally {
      setLoading(false);
    }
  };

  const isNewVendor = () => {
    if (!vendorData || !vendorData.registration_date) return false;
    const regDate = new Date(vendorData.registration_date);
    const now = new Date();
    const diffTime = Math.abs(now - regDate);
    const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
    return diffHours < 48; // Consider "new" if registered within last 48 hours
  };

  if (loading) {
    return <div className="text-center py-12 text-gray-300">Loading...</div>;
  }

  if (!vendorId) {
    return (
      <div className="bg-slate-900 rounded-lg p-6 border border-slate-800">
        <h2 className="text-lg font-semibold mb-3 text-white">Vendor Dashboard</h2>
        <p className="text-sm text-gray-300 mb-4">
          Please enter your Vendor ID to view your dashboard:
        </p>
        <div className="flex space-x-4">
          <input
            type="number"
            placeholder="Vendor ID (e.g., 1)"
            value={inputVendorId}
            onChange={(e) => setInputVendorId(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter' && inputVendorId) {
                handleLoadDashboard();
              }
            }}
            className="bg-slate-700 border border-slate-600 rounded px-3 py-2 flex-1 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleLoadDashboard}
            className="bg-blue-600/90 text-white px-4 py-2 rounded-md hover:bg-blue-600 transition-colors text-sm font-medium"
          >
            Load Dashboard
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-2">
          Tip: You can find your Vendor ID in the Vendors list or after registration.
        </p>
      </div>
    );
  }

  if (!vendorData) {
    return (
      <div className="bg-slate-900 rounded-lg p-6 border border-slate-800">
        <p className="text-sm text-red-300">Vendor not found. Please check your Vendor ID.</p>
      </div>
    );
  }

  return (
    <div>
      {isNewVendor() && (
        <div className="bg-slate-900 rounded-lg p-5 mb-6 border border-slate-800">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-white tracking-tight">Welcome, {vendorData.name}</h2>
              <p className="text-sm text-gray-300 mt-1">
                {vendorData.document_status === 'not_submitted'
                  ? "Your account is created. Upload your documents to complete verification."
                  : "Your registration is received and under review."}
              </p>
            </div>
            <div className="h-9 w-9 rounded-lg bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-300">
              <Icon name="shield" className="h-5 w-5" />
            </div>
          </div>
        </div>
      )}

      <div className="flex gap-2 mb-6 overflow-x-auto">
         {[
           { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
           { id: 'invoices', label: 'Invoices', icon: 'invoice' },
           { id: 'deliverables', label: 'Deliverables', icon: 'box' },
           { id: 'notifications', label: 'Notifications', icon: 'bell' },
           { id: 'support', label: 'Support', icon: 'support' }
         ].map(tab => (
           <button
             key={tab.id}
             type="button"
             onClick={(e) => {
               e.preventDefault();
               setActiveTab(tab.id);
             }}
             className={`px-3 py-2 rounded-md transition-colors flex items-center gap-2 whitespace-nowrap ${
               activeTab === tab.id
                 ? 'bg-blue-600/90 text-white'
                 : 'bg-slate-900 text-gray-300 border border-slate-800 hover:bg-slate-800 hover:text-white'
             }`}
           >
             <Icon name={tab.icon} className={`h-4 w-4 ${activeTab === tab.id ? 'text-white' : 'text-slate-300'}`} />
             <span className="text-sm font-medium">{tab.label}</span>
           </button>
         ))}
      </div>

      {activeTab === 'dashboard' && (
        <>
          <h2 className="text-xl font-semibold mb-5 text-white tracking-tight">Overview</h2>

          <div className="bg-slate-900 rounded-lg p-5 mb-6 border border-slate-800">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-base font-semibold text-white">Profile</h3>
              <div className="bg-slate-800 px-3 py-2 rounded-lg border border-slate-700">
                <p className="text-[11px] text-gray-300 uppercase tracking-wide">Vendor ID</p>
                <p className="text-lg font-semibold text-white">{vendorData.id || vendorId}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">Company</p>
                <p className="text-sm font-medium text-white mt-1">{vendorData.company || 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">Email</p>
                <p className="text-sm font-medium text-white mt-1">{vendorData.email}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">Category</p>
                <p className="text-sm font-medium capitalize text-white mt-1">{vendorData.category || 'N/A'}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="bg-slate-900 rounded-lg p-5 border border-slate-800">
              <div className="flex items-start justify-between">
                <h3 className="text-sm font-semibold text-white">Risk Assessment</h3>
                <div className="h-9 w-9 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-300">
                  <Icon name="alert" className="h-5 w-5" />
                </div>
              </div>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide mt-4">Risk Score</p>
                  <p className="text-2xl font-semibold text-white mt-1">
                    {vendorData.risk_score ? vendorData.risk_score.toFixed(3) : 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide">Risk Level</p>
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${
                    vendorData.risk_level === 'low' ? 'bg-green-900/30 text-green-400' :
                    vendorData.risk_level === 'medium' ? 'bg-yellow-900/30 text-yellow-400' :
                    vendorData.risk_level === 'high' ? 'bg-orange-900/30 text-orange-400' :
                    'bg-red-900/30 text-red-400'
                  }`}>
                    {vendorData.risk_level || 'Unknown'}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-slate-900 rounded-lg p-5 border border-slate-800">
              <div className="flex items-start justify-between">
                <h3 className="text-sm font-semibold text-white">Verification</h3>
                <div className="h-9 w-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-300">
                  <Icon name="shield" className="h-5 w-5" />
                </div>
              </div>
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-gray-400 uppercase tracking-wide mt-4">Verification Status</p>
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${
                    vendorData.document_status === 'verified' ? 'bg-green-900/30 text-green-400' :
                    vendorData.document_status === 'pending' ? 'bg-yellow-900/30 text-yellow-400' :
                    vendorData.document_status === 'rejected' ? 'bg-red-900/30 text-red-400' :
                    'bg-slate-700 text-gray-300'
                  }`}>
                    {vendorData.document_status || 'Not Submitted'}
                  </span>
                </div>
                {vendorData.verification_notes && (
                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wide">Notes</p>
                    <p className="text-sm text-white">{vendorData.verification_notes}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-slate-900 rounded-lg p-5 border border-slate-800">
            <h3 className="text-sm font-semibold mb-3 text-white">Quick Actions</h3>
            
            {vendorData.risk_level === 'critical' ? (
                <div className="bg-red-900/20 border border-red-800/60 p-4 rounded-md">
                    <p className="text-red-300 font-semibold">Account Restricted</p>
                    <p className="text-sm text-gray-300 mt-1">
                        Your account is in CRITICAL risk state. Access to document uploads and sensitive actions has been revoked. 
                        Please contact support.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <button
                    onClick={() => onNavigate && onNavigate('documents')}
                    className="bg-blue-600/90 text-white px-4 py-2.5 rounded-md hover:bg-blue-600 transition-colors text-sm font-medium"
                  >
                    Upload Documents
                  </button>
                  <button
                    onClick={() => onNavigate && onNavigate('access')}
                    className="bg-emerald-600/90 text-white px-4 py-2.5 rounded-md hover:bg-emerald-600 transition-colors text-sm font-medium"
                  >
                    Check Access Control
                  </button>
                </div>
            )}
          </div>
        </>
      )}

      {activeTab === 'invoices' && <VendorInvoices token={localStorage.getItem('token')} />}
      {activeTab === 'deliverables' && <VendorDeliverables token={localStorage.getItem('token')} />}
      {activeTab === 'notifications' && <VendorNotifications token={localStorage.getItem('token')} />}
      {activeTab === 'support' && <VendorSupport token={localStorage.getItem('token')} />}

    </div>
  );
};

export default VendorDashboard;
