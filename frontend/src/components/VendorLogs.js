import React, { useState, useEffect } from 'react';
import { logAPI } from '../services/api';

const VendorLogs = () => {
  const [vendorId, setVendorId] = useState(localStorage.getItem('vendorId'));
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (vendorId) {
      loadLogs();
    }
  }, [vendorId]);

  const loadLogs = async () => {
    if (!vendorId) return;

    setLoading(true);
    try {
      const response = await logAPI.getLogs(parseInt(vendorId));
      setLogs(response.data.logs || []);
    } catch (error) {
      console.error('Error loading logs:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!vendorId) {
    return (
      <div className="bg-slate-800 shadow rounded-lg p-6 border border-slate-700">
        <h2 className="text-xl font-semibold mb-4 text-white">My Audit Logs</h2>
        <p className="text-gray-300">
          Please set your Vendor ID in the Dashboard to view audit logs.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center space-x-4">
          <h2 className="text-2xl font-semibold text-white">My Audit Logs</h2>
          {vendorId && (
            <div className="bg-blue-900/30 px-4 py-2 rounded-lg border border-blue-800/30">
              <p className="text-xs text-gray-300">Vendor ID</p>
              <p className="text-lg font-bold text-blue-400">{vendorId}</p>
            </div>
          )}
        </div>
        <button
          onClick={loadLogs}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors"
        >
          Refresh
        </button>
      </div>

      <div className="bg-slate-800 shadow rounded-lg overflow-hidden border border-slate-700">
        {loading ? (
          <div className="text-center py-12 text-white">Loading logs...</div>
        ) : logs.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            No audit logs found for your vendor account.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-700">
              <thead className="bg-slate-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase">Timestamp</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase">Action</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase">Details</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase">IP Address</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="bg-slate-800 divide-y divide-slate-700">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-700 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-white">
                      {log.action}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-400">
                      {log.details || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                      {log.ip_address || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        log.tamper_proof === '✅' ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'
                      }`}>
                        {log.tamper_proof || 'Unknown'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="mt-4 p-4 bg-blue-900/20 border border-blue-900/30 rounded-lg">
        <p className="text-sm text-blue-300">
          <strong>Note:</strong> These are your vendor-specific audit logs. All actions related to your vendor account are logged here for security and compliance purposes.
        </p>
      </div>
    </div>
  );
};

export default VendorLogs;
