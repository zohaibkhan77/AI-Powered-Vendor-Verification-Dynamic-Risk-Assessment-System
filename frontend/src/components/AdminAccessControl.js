import React, { useState, useEffect } from 'react';
import { vendorAPI } from '../services/api';

const AdminAccessControl = () => {
  const [vendors, setVendors] = useState([]);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [overrides, setOverrides] = useState({});
  const [saving, setSaving] = useState(false);
  const [tickets, setTickets] = useState([]);

  const actions = [
    { id: 'view_data', name: 'View Data' },
    { id: 'edit_data', name: 'Edit Data' },
    { id: 'delete_data', name: 'Delete Data' },
    { id: 'export_data', name: 'Export Data' }
  ];

  useEffect(() => {
    loadVendors();
    loadTickets();
  }, []);

  const loadTickets = async () => {
      try {
          const res = await fetch('http://localhost:5000/api/admin/support_tickets');
          const data = await res.json();
          // Show Access Control tickets that are not resolved
          setTickets(data.filter(t => t.issue_type === 'Access Control' && !t.status.startsWith('Resolved')));
      } catch (e) {
          console.error("Error loading tickets", e);
      }
  };

  const handleApproveRequest = async (ticket) => {
      const actionMatch = ticket.message.match(/action: (\w+)/);
      const action = actionMatch ? actionMatch[1] : null;
      
      if (!action) {
          if (!window.confirm("Could not auto-detect action. Just resolve ticket?")) return;
      } else {
          // Update vendor override
          try {
             // We need to fetch current overrides first to not overwrite others? 
             // Ideally API should support PATCH or we fetch first.
             // We'll just update for now, assuming Admin handles others manually if needed.
             // But to be safe, let's fetch vendor details first
             const vRes = await vendorAPI.getById(ticket.vendor_id);
             const current = vRes.data.access_overrides || {};
             
             await vendorAPI.updateAccess(ticket.vendor_id, { ...current, [action]: 'allow' });
          } catch (e) {
              alert("Failed to update access: " + e.message);
              return;
          }
      }
      
      // Resolve Ticket
      await fetch(`http://localhost:5000/api/admin/support_tickets/${ticket.id}/resolve`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'Resolved (Approved)' })
      });
      
      alert("Access Granted & Ticket Resolved");
      loadTickets();
      if (selectedVendor && selectedVendor.id === ticket.vendor_id) handleVendorSelect(ticket.vendor_id);
  };

  const handleRejectRequest = async (ticket) => {
      if(!window.confirm("Reject this request?")) return;
      
      await fetch(`http://localhost:5000/api/admin/support_tickets/${ticket.id}/resolve`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'Resolved (Rejected)' })
      });
      loadTickets();
  };

  const loadVendors = async () => {
    try {
      const response = await vendorAPI.getAll();
      setVendors(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error loading vendors:', error);
      setLoading(false);
    }
  };

  const handleVendorSelect = async (vendorId) => {
    try {
      setLoading(true);
      const response = await vendorAPI.getById(vendorId);
      setSelectedVendor(response.data);
      setOverrides(response.data.access_overrides || {});
      setLoading(false);
    } catch (error) {
      console.error('Error loading vendor details:', error);
      setLoading(false);
    }
  };

  const handleOverrideChange = (actionId, value) => {
    const newOverrides = { ...overrides };
    if (value === 'default') {
      delete newOverrides[actionId];
    } else {
      newOverrides[actionId] = value;
    }
    setOverrides(newOverrides);
  };

  const saveChanges = async () => {
    if (!selectedVendor) return;
    
    setSaving(true);
    try {
      await vendorAPI.updateAccess(selectedVendor.id, overrides);
      alert('Access permissions updated successfully');
      // Refresh vendor data
      handleVendorSelect(selectedVendor.id);
    } catch (error) {
      console.error('Error saving permissions:', error);
      alert('Failed to update permissions');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-slate-800 shadow rounded-lg p-6 border border-slate-700">
      <h2 className="text-xl font-semibold mb-6 text-white">Access Control Management</h2>
      
      {/* Pending Requests Section */}
      {tickets.length > 0 && (
          <div className="mb-8 bg-slate-900/50 border border-blue-900/50 rounded-lg p-4">
              <h3 className="text-lg font-medium text-blue-400 mb-4 flex items-center">
                  🔔 Pending Access Requests
                  <span className="ml-2 bg-blue-600 text-white text-xs px-2 py-0.5 rounded-full">{tickets.length}</span>
              </h3>
              <div className="space-y-3">
                  {tickets.map(ticket => (
                      <div key={ticket.id} className="bg-slate-800 p-4 rounded border border-slate-700 flex justify-between items-center">
                          <div>
                              <p className="text-white font-medium">{ticket.vendor_name} <span className="text-gray-500 text-sm">(ID: {ticket.vendor_id})</span></p>
                              <p className="text-sm text-gray-300">{ticket.message}</p>
                              <p className="text-xs text-gray-500 mt-1">{ticket.timestamp}</p>
                          </div>
                          <div className="flex gap-2">
                              <button 
                                onClick={() => handleApproveRequest(ticket)}
                                className="bg-green-600 hover:bg-green-700 text-white text-sm px-3 py-1 rounded"
                              >
                                  Approve
                              </button>
                              <button 
                                onClick={() => handleRejectRequest(ticket)}
                                className="bg-red-600 hover:bg-red-700 text-white text-sm px-3 py-1 rounded"
                              >
                                  Reject
                              </button>
                          </div>
                      </div>
                  ))}
              </div>
          </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Vendor List */}
        <div className="border-r border-slate-700 pr-6">
          <h3 className="font-medium text-gray-300 mb-4">Select Vendor</h3>
          {loading && !selectedVendor ? (
            <p className="text-gray-400">Loading vendors...</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
              {vendors.map(vendor => (
                <button
                  key={vendor.id}
                  onClick={() => handleVendorSelect(vendor.id)}
                  className={`w-full text-left px-4 py-2 rounded transition-colors ${
                    selectedVendor?.id === vendor.id
                      ? 'bg-blue-900/50 text-blue-200 border border-blue-800'
                      : 'text-gray-300 hover:bg-slate-700'
                  }`}
                >
                  <div className="font-medium">{vendor.name}</div>
                  <div className="text-xs text-gray-500">ID: {vendor.id} | Risk: {vendor.risk_level}</div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Permission Settings */}
        <div className="col-span-2">
          {selectedVendor ? (
            <div>
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-lg font-medium text-white">{selectedVendor.name}</h3>
                  <p className="text-sm text-gray-400">
                    Risk Level: <span className={`font-semibold ${
                      selectedVendor.risk_level === 'high' ? 'text-red-400' : 'text-green-400'
                    }`}>{selectedVendor.risk_level}</span>
                  </p>
                </div>
                <button
                  onClick={saveChanges}
                  disabled={saving}
                  className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>

              <div className="bg-slate-900 rounded-lg overflow-hidden border border-slate-700">
                <table className="min-w-full divide-y divide-slate-700">
                  <thead className="bg-slate-800">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase">Action</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase">Permission Setting</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase">Current Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700">
                    {actions.map(action => (
                      <tr key={action.id}>
                        <td className="px-6 py-4 text-sm font-medium text-gray-200">
                          {action.name}
                        </td>
                        <td className="px-6 py-4">
                          <select
                            value={overrides[action.id] || 'default'}
                            onChange={(e) => handleOverrideChange(action.id, e.target.value)}
                            className={`block w-full pl-3 pr-10 py-2 text-base border-slate-600 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm rounded-md ${
                              overrides[action.id] === 'allow' ? 'bg-green-900/50 text-green-200 border-green-800' :
                              overrides[action.id] === 'deny' ? 'bg-red-900/50 text-red-200 border-red-800' :
                              'bg-slate-700 text-white'
                            }`}
                          >
                            <option value="default" className="bg-slate-700">Default (Risk Based)</option>
                            <option value="allow" className="bg-slate-700">Always Allow</option>
                            <option value="deny" className="bg-slate-700">Always Deny</option>
                          </select>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-400">
                          {overrides[action.id] ? (
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                              overrides[action.id] === 'allow' ? 'bg-green-900/50 text-green-200 border border-green-800' : 'bg-red-900/50 text-red-200 border border-red-800'
                            }`}>
                              {overrides[action.id] === 'allow' ? 'Explicitly Allowed' : 'Explicitly Denied'}
                            </span>
                          ) : (
                            <span className="text-gray-500 italic">Automatic</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              <div className="mt-4 p-4 bg-yellow-900/20 rounded text-sm text-yellow-200 border border-yellow-800/50">
                <p><strong>Note:</strong> "Default" setting allows the system to decide based on risk score and other factors. "Always Allow" and "Always Deny" override the automated system.</p>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-500">
              Select a vendor to manage permissions
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminAccessControl;