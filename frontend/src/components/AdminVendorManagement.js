import React, { useState, useEffect } from 'react';
import { vendorAPI } from '../services/api';

const AdminVendorManagement = () => {
  const [vendors, setVendors] = useState([]);
  const [filteredVendors, setFilteredVendors] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterRisk, setFilterRisk] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedVendor, setSelectedVendor] = useState(null);

  useEffect(() => {
    loadVendors();
  }, []);

  useEffect(() => {
    filterVendors();
  }, [vendors, searchTerm, filterCategory, filterRisk, filterStatus]);

  const loadVendors = async () => {
    try {
      const response = await vendorAPI.getAll();
      setVendors(response.data || []);
    } catch (error) {
      console.error('Error loading vendors:', error);
    }
  };

  const filterVendors = () => {
    let filtered = vendors;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(v => 
        v.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.company?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        v.email?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Category filter
    if (filterCategory !== 'all') {
      filtered = filtered.filter(v => v.category === filterCategory);
    }

    // Risk filter
    if (filterRisk !== 'all') {
      filtered = filtered.filter(v => v.risk_level === filterRisk);
    }

    // Status filter
    if (filterStatus !== 'all') {
      filtered = filtered.filter(v => v.document_status === filterStatus);
    }

    setFilteredVendors(filtered);
  };

  const categories = ['all', 'logistics', 'it', 'healthcare', 'manufacturing', 'finance'];
  const riskLevels = ['all', 'low', 'medium', 'high', 'critical'];
  const statuses = ['all', 'not_submitted', 'pending', 'verified', 'rejected'];

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-semibold text-white">Vendor Management</h2>
        <button className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors">
          Export Data
        </button>
      </div>

      {/* Filters */}
      <div className="bg-slate-800 rounded-lg shadow p-4 mb-6 border border-slate-700">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <input
            type="text"
            placeholder="Search vendors..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-slate-700 border border-slate-600 rounded px-3 py-2 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="bg-slate-700 border border-slate-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {categories.map(cat => (
              <option key={cat} value={cat}>
                {cat === 'all' ? 'All Categories' : cat.charAt(0).toUpperCase() + cat.slice(1)}
              </option>
            ))}
          </select>

          <select
            value={filterRisk}
            onChange={(e) => setFilterRisk(e.target.value)}
            className="bg-slate-700 border border-slate-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {riskLevels.map(risk => (
              <option key={risk} value={risk}>
                {risk === 'all' ? 'All Risk Levels' : risk.charAt(0).toUpperCase() + risk.slice(1)}
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-slate-700 border border-slate-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {statuses.map(status => (
              <option key={status} value={status}>
                {status === 'all' ? 'All Statuses' : status.replace('_', ' ').charAt(0).toUpperCase() + status.replace('_', ' ').slice(1)}
              </option>
            ))}
          </select>

          <button
            onClick={() => {
              setSearchTerm('');
              setFilterCategory('all');
              setFilterRisk('all');
              setFilterStatus('all');
            }}
            className="bg-slate-600 text-white px-4 py-2 rounded hover:bg-slate-500 transition-colors"
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Vendors Table */}
      <div className="bg-slate-800 rounded-lg shadow overflow-hidden border border-slate-700">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-700">
            <thead className="bg-slate-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Vendor ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Company</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Category</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Risk Level</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-slate-800 divide-y divide-slate-700">
              {filteredVendors.map(vendor => (
                <tr key={vendor.id} className="hover:bg-slate-700 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-900/50 text-blue-200 border border-blue-800">
                      ID: {vendor.id}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-white">
                    {vendor.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                    {vendor.company || 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                    {vendor.category || 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs rounded-full border ${
                      vendor.risk_level === 'low' ? 'bg-green-900/50 text-green-200 border-green-800' :
                      vendor.risk_level === 'medium' ? 'bg-yellow-900/50 text-yellow-200 border-yellow-800' :
                      vendor.risk_level === 'high' ? 'bg-orange-900/50 text-orange-200 border-orange-800' :
                      'bg-red-900/50 text-red-200 border-red-800'
                    }`}>
                      {vendor.risk_level || 'unknown'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs rounded-full border ${
                      vendor.document_status === 'verified' ? 'bg-green-900/50 text-green-200 border-green-800' :
                      vendor.document_status === 'pending' ? 'bg-yellow-900/50 text-yellow-200 border-yellow-800' :
                      vendor.document_status === 'rejected' ? 'bg-red-900/50 text-red-200 border-red-800' :
                      'bg-slate-700 text-gray-300 border-slate-600'
                    }`}>
                      {vendor.document_status || 'not_submitted'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <button
                      onClick={() => {
                        setSelectedVendor(vendor);
                      }}
                      className="text-blue-400 hover:text-blue-300 mr-3 transition-colors"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Vendor Detail Modal */}
      {selectedVendor && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-slate-800 rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-slate-700 shadow-xl">
            <div className="flex justify-between items-center mb-4 border-b border-slate-700 pb-4">
              <h3 className="text-xl font-semibold text-white">Vendor Details</h3>
              <button 
                onClick={() => setSelectedVendor(null)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                ✕
              </button>
            </div>
            
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-400">ID</label>
                  <p className="mt-1 text-white">{selectedVendor.id}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400">Status</label>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium mt-1 ${
                    selectedVendor.document_status === 'verified' ? 'bg-green-900/30 text-green-400' :
                    selectedVendor.document_status === 'pending' ? 'bg-yellow-900/30 text-yellow-400' :
                    'bg-gray-700 text-gray-300'
                  }`}>
                    {selectedVendor.document_status}
                  </span>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400">Name</label>
                  <p className="mt-1 text-white">{selectedVendor.name}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400">Email</label>
                  <p className="mt-1 text-white">{selectedVendor.email}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400">Company</label>
                  <p className="mt-1 text-white">{selectedVendor.company}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400">Category</label>
                  <p className="mt-1 text-white">{selectedVendor.category}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400">Risk Level</label>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium mt-1 ${
                    selectedVendor.risk_level === 'low' ? 'bg-green-900/30 text-green-400' :
                    selectedVendor.risk_level === 'medium' ? 'bg-yellow-900/30 text-yellow-400' :
                    selectedVendor.risk_level === 'high' ? 'bg-orange-900/30 text-orange-400' :
                    selectedVendor.risk_level === 'critical' ? 'bg-red-900/30 text-red-400' :
                    'bg-gray-700 text-gray-300'
                  }`}>
                    {selectedVendor.risk_level || 'Unknown'}
                  </span>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400">Registration Date</label>
                  <p className="mt-1 text-white">
                    {selectedVendor.created_at ? new Date(selectedVendor.created_at).toLocaleDateString() : 'N/A'}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="border-t border-slate-700 pt-4 flex space-x-3 justify-end">
                <button
                  onClick={() => setSelectedVendor(null)}
                  className="bg-slate-700 text-gray-300 px-4 py-2 rounded hover:bg-slate-600 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminVendorManagement;
