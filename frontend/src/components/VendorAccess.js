import React, { useState } from 'react';
import { riskAPI } from '../services/api';

const VendorAccess = () => {
  const [vendorId, setVendorId] = useState(localStorage.getItem('vendorId'));
  const [action, setAction] = useState('view_data');
  const [decision, setDecision] = useState(null);
  const [loading, setLoading] = useState(false);

  // 1. Existing Logic: Simulate Access Check
  const handleAccessRequest = async () => {
    if (!vendorId) {
      alert('Please set your Vendor ID in the Dashboard');
      return;
    }

    setLoading(true);
    setDecision(null);

    try {
      const response = await riskAPI.evaluateAccess({
        vendor_id: parseInt(vendorId),
        action: action,
        ip_address: '192.168.1.1', // In real app, get from request
        request_count: 1
      });

      setDecision(response.data);
    } catch (error) {
      console.error('Access decision error:', error);
      setDecision({
        decision: 'denied',
        reason: error.response?.data?.error || 'Error evaluating access'
      });
    } finally {
      setLoading(false);
    }
  };

  // 2. New Logic: Request Access from Admin
  const handleRequestAccess = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
        alert("Authentication required. Please log in.");
        return;
    }
    
    try {
        const response = await fetch('http://localhost:5000/api/vendor/support', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}` 
            },
            body: JSON.stringify({ 
                issue_type: 'Access Control', 
                message: `Requesting elevated privileges for action: ${action}` 
            })
        });
        
        if (response.ok) {
            alert("✅ Access request submitted successfully. The Admin will review your risk profile.");
        } else {
            const errorText = await response.text();
            alert(`❌ Failed to submit request: ${response.status} ${errorText}`);
        }
    } catch (e) {
        alert("❌ Network error.");
    }
  };

  if (!vendorId) {
    return (
      <div className="bg-slate-800 shadow rounded-lg p-6 border border-slate-700">
        <h2 className="text-xl font-semibold mb-4 text-white">Access Control</h2>
        <p className="text-gray-300">
          Please set your Vendor ID in the Dashboard to check access control.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-semibold text-white">Access Control</h2>
        {vendorId && (
          <div className="bg-blue-900/30 px-4 py-2 rounded-lg border border-blue-800/30">
            <p className="text-xs text-gray-300">Vendor ID</p>
            <p className="text-lg font-bold text-blue-400">{vendorId}</p>
          </div>
        )}
      </div>

      <div className="bg-slate-800 shadow rounded-lg p-6 border border-slate-700">
        <h3 className="text-lg font-semibold mb-4 text-white">Request Access</h3>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Select Action
            </label>
            <select
              value={action}
              onChange={(e) => setAction(e.target.value)}
              className="w-full bg-slate-700 border border-slate-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="view_data">View Data</option>
              <option value="edit_data">Edit Data</option>
              <option value="delete_data">Delete Data</option>
              <option value="export_data">Export Data</option>
              {/* Removed Admin Access */}
            </select>
          </div>

          <div className="flex gap-4">
              <button
                onClick={handleAccessRequest}
                disabled={loading}
                className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {loading ? 'Checking Access...' : 'Check Access Permission'}
              </button>
              
              <button
                onClick={handleRequestAccess}
                className="bg-indigo-600 text-white px-6 py-2 rounded hover:bg-indigo-700 transition-colors"
              >
                Request Special Access
              </button>
          </div>

          {decision && (
            <div className={`mt-4 p-4 rounded-lg border ${
              (decision.decision === 'allowed' || decision.decision === 'allow') ? 'bg-green-900/30 border-green-800/30' : 'bg-red-900/30 border-red-800/30'
            }`}>
              <div className="flex items-center justify-between">
                <div>
                  <h4 className={`font-semibold ${
                    (decision.decision === 'allowed' || decision.decision === 'allow') ? 'text-green-400' : 'text-red-400'
                  }`}>
                    {(decision.decision === 'allowed' || decision.decision === 'allow') ? '✅ Access Granted' : '❌ Access Denied'}
                  </h4>
                  <p className={`text-sm mt-1 ${
                    (decision.decision === 'allowed' || decision.decision === 'allow') ? 'text-green-300' : 'text-red-300'
                  }`}>
                    {decision.reason || 'No reason provided'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 p-4 bg-slate-700/50 rounded-lg border border-slate-600">
          <h4 className="font-medium mb-2 text-white">How Access Control Works</h4>
          <ul className="text-sm text-gray-300 space-y-1 list-disc list-inside">
            <li>Access decisions are based on your vendor risk score</li>
            <li>High-risk vendors may have restricted access</li>
            <li>Time-based restrictions may apply during non-business hours</li>
            <li>Request frequency is monitored for security</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default VendorAccess;