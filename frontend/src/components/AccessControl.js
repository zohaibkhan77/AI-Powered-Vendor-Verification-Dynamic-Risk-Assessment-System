import React, { useState } from 'react';
import { riskAPI } from '../services/api';

const AccessControl = () => {
  const [formData, setFormData] = useState({
    vendor_id: '',
    action: 'view_document',
    ip_address: '192.168.1.100',
    request_count: 1
  });

  const [decision, setDecision] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      const response = await riskAPI.evaluateAccess({
        ...formData,
        vendor_id: parseInt(formData.vendor_id)
      });
      setDecision(response.data);
    } catch (error) {
      console.error('Error evaluating access:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDecisionColor = (decision) => {
    switch (decision) {
      case 'allow': return 'text-green-400';
      case 'deny': return 'text-red-400';
      case 'review': return 'text-yellow-400';
      default: return 'text-gray-400';
    }
  };

  return (
    <div className="bg-slate-800 shadow rounded-lg p-6 border border-slate-700">
      <h2 className="text-xl font-semibold mb-6 text-white">Access Control Evaluation</h2>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300">Vendor ID</label>
              <input
                type="number"
                value={formData.vendor_id}
                onChange={(e) => setFormData({...formData, vendor_id: e.target.value})}
                required
                className="mt-1 block w-full bg-slate-700 border border-slate-600 rounded-md shadow-sm p-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter vendor ID"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-300">Action</label>
              <select
                value={formData.action}
                onChange={(e) => setFormData({...formData, action: e.target.value})}
                className="mt-1 block w-full bg-slate-700 border border-slate-600 rounded-md shadow-sm p-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="view_document">View Document</option>
                <option value="upload_document">Upload Document</option>
                <option value="delete">Delete</option>
                <option value="admin_access">Admin Access</option>
                <option value="financial_transfer">Financial Transfer</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-300">IP Address</label>
              <input
                type="text"
                value={formData.ip_address}
                onChange={(e) => setFormData({...formData, ip_address: e.target.value})}
                className="mt-1 block w-full bg-slate-700 border border-slate-600 rounded-md shadow-sm p-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-300">Request Count (this hour)</label>
              <input
                type="number"
                value={formData.request_count}
                onChange={(e) => setFormData({...formData, request_count: parseInt(e.target.value)})}
                min="0"
                className="mt-1 block w-full bg-slate-700 border border-slate-600 rounded-md shadow-sm p-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <button
              type="submit"
              disabled={loading}
              className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 transition-colors"
            >
              {loading ? 'Evaluating...' : 'Evaluate Access'}
            </button>
          </form>
        </div>
        
        <div>
          {decision && (
            <div className="border rounded-lg p-6 bg-gray-50">
              <h3 className="text-lg font-semibold mb-4">Access Decision</h3>
              
              <div className="space-y-3">
                <div>
                  <span className="font-medium">Decision:</span>
                  <span className={`ml-2 font-bold ${getDecisionColor(decision.decision)}`}>
                    {decision.decision.toUpperCase()}
                  </span>
                </div>
                
                <div>
                  <span className="font-medium">Risk Score:</span>
                  <span className="ml-2">{decision.risk_score.toFixed(3)}</span>
                </div>
                
                <div>
                  <span className="font-medium">Reason:</span>
                  <div className="mt-1 p-3 bg-white border rounded text-sm">
                    {decision.reason}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AccessControl;


