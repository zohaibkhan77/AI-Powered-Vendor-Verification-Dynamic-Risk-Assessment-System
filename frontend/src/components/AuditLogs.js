import React, { useState, useEffect } from 'react';
import { logAPI } from '../services/api';

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [integrity, setIntegrity] = useState('');
  const [loading, setLoading] = useState(true);
  const [vendorFilter, setVendorFilter] = useState('');

  useEffect(() => {
    loadLogs();
  }, []);

  const loadLogs = async (vendorId = null) => {
    try {
      setLoading(true);
      const response = await logAPI.getLogs(vendorId);
      const logsData = Array.isArray(response?.data?.logs) ? response.data.logs : [];
      setLogs(logsData);
      const integrityMsg = typeof response?.data?.integrity_check === 'string' 
        ? response.data.integrity_check 
        : '';
      setIntegrity(integrityMsg);
    } catch (error) {
      console.error('Error loading logs:', error);
      setLogs([]);
      setIntegrity('Error loading logs');
    } finally {
      setLoading(false);
    }
  };

  const handleFilter = (e) => {
    const vendorId = e.target.value;
    setVendorFilter(vendorId);
    loadLogs(vendorId || null);
  };

  if (loading) return <div className="text-center py-8">Loading audit logs...</div>;

  return (
    <div className="bg-slate-800 shadow rounded-lg overflow-hidden border border-slate-700">
      <div className="px-6 py-4 border-b border-slate-700">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-xl font-semibold text-white">Audit Logs</h2>
            <p className="text-sm text-gray-400">
              Tamper-proof activity logging {integrity && integrity.includes('verified') ? '✅' : '❌'}
            </p>
          </div>
          
          <div className="flex items-center space-x-4">
            <div>
              <label className="text-sm font-medium text-gray-300 mr-2">Filter by Vendor:</label>
              <input
                type="number"
                value={vendorFilter}
                onChange={handleFilter}
                placeholder="Vendor ID"
                className="bg-slate-700 border border-slate-600 rounded px-3 py-1 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <button
              onClick={() => loadLogs(vendorFilter || null)}
              className="bg-blue-600 text-white px-4 py-1 rounded text-sm hover:bg-blue-700 transition-colors"
            >
              Refresh
            </button>
          </div>
        </div>
        
        <div className={`mt-2 text-sm ${
          integrity && integrity.includes('verified') ? 'text-green-400' : 'text-red-400'
        }`}>
          {integrity}
        </div>
      </div>
      
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-700">
          <thead className="bg-slate-700">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                Timestamp
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                Vendor ID
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                Action
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                Details
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                Resource
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                IP & Location
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                Res. Access #
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                Integrity / Hash
              </th>
            </tr>
          </thead>
          <tbody className="bg-slate-800 divide-y divide-slate-700">
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-slate-700 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                  {log.timestamp ? new Date(log.timestamp).toLocaleString() : 'N/A'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-white">
                  {log.vendor_id}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-900/50 text-blue-200 border border-blue-800">
                    {log.action}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-300 max-w-xs truncate" title={typeof log.details === 'object' ? JSON.stringify(log.details) : log.details}>
                  {typeof log.details === 'object' ? JSON.stringify(log.details) : log.details}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-blue-300 font-mono">
                  {log.resource_name !== 'N/A' ? log.resource_name : '-'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                  <div className="font-mono">{log.ip_address}</div>
                  <div className="text-xs text-gray-500">{log.geo_location}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400 text-center">
                  {log.resource_access_count > 0 ? log.resource_access_count : '-'}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                  <div className="flex items-center space-x-2">
                     <span>{log.tamper_proof}</span>
                     <span className="font-mono text-xs text-gray-600" title={log.current_hash}>
                       {log.current_hash ? log.current_hash.substring(0, 10) + '...' : 'N/A'}
                     </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {logs.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          No audit logs found.
        </div>
      )}
    </div>
  );
};

export default AuditLogs;
