import React, { useState, useEffect } from 'react';
import { vendorAPI } from '../services/api';
import axios from 'axios';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

const AdminRiskDashboard = () => {
  const [vendors, setVendors] = useState([]);
  const [riskDistribution, setRiskDistribution] = useState({});
  const [selectedVendorId, setSelectedVendorId] = useState('');
  const [trendView, setTrendView] = useState('daily');
  const [riskHistory, setRiskHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');

  useEffect(() => {
    loadVendors();
  }, []);

  const loadVendors = async () => {
    try {
      const response = await vendorAPI.getAll();
      const allVendors = response.data || [];
      setVendors(allVendors);
      
      // Calculate risk distribution
      const distribution = {
        low: 0,
        medium: 0,
        high: 0,
        critical: 0,
        unknown: 0
      };
      
      allVendors.forEach(v => {
        const level = v.risk_level || 'unknown';
        if (distribution.hasOwnProperty(level)) {
          distribution[level]++;
        } else {
          distribution.unknown++;
        }
      });
      
      setRiskDistribution(distribution);

      if (!selectedVendorId && allVendors.length > 0) {
        setSelectedVendorId(String(allVendors[0].id));
      }
    } catch (error) {
      console.error('Error loading vendors:', error);
    }
  };

  const loadRiskHistory = async (vendorId, view) => {
    if (!vendorId) return;
    setHistoryError('');
    setHistoryLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`http://localhost:5000/api/admin/vendors/${vendorId}/risk-history`, {
        params: { view },
        headers: { Authorization: `Bearer ${token}` }
      });
      setRiskHistory(res.data?.points || []);
    } catch (e) {
      const msg = e?.response?.data?.msg || e?.response?.data?.error || 'Failed to load risk history';
      setHistoryError(msg);
      setRiskHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (!selectedVendorId) return;
    loadRiskHistory(selectedVendorId, trendView);
  }, [selectedVendorId, trendView]);

  const highRiskVendors = vendors.filter(v => 
    v.risk_level === 'high' || v.risk_level === 'critical'
  ).sort((a, b) => (b.risk_score || 0) - (a.risk_score || 0));

  const totalVendors = vendors.length;
  const getPercentage = (count) => totalVendors > 0 ? ((count / totalVendors) * 100).toFixed(1) : 0;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-semibold text-white">Risk Analysis Dashboard</h2>
        <button className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors">
          Export Risk Report
        </button>
      </div>

      {/* Risk Distribution Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-slate-800 rounded-lg shadow p-6 border border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Low Risk</p>
              <p className="text-3xl font-bold text-green-500">{riskDistribution.low}</p>
              <p className="text-xs text-gray-500">{getPercentage(riskDistribution.low)}%</p>
            </div>
            <div className="text-4xl">✅</div>
          </div>
        </div>

        <div className="bg-slate-800 rounded-lg shadow p-6 border border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Medium Risk</p>
              <p className="text-3xl font-bold text-yellow-500">{riskDistribution.medium}</p>
              <p className="text-xs text-gray-500">{getPercentage(riskDistribution.medium)}%</p>
            </div>
            <div className="text-4xl">⚠️</div>
          </div>
        </div>

        <div className="bg-slate-800 rounded-lg shadow p-6 border border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">High Risk</p>
              <p className="text-3xl font-bold text-orange-500">{riskDistribution.high}</p>
              <p className="text-xs text-gray-500">{getPercentage(riskDistribution.high)}%</p>
            </div>
            <div className="text-4xl">🔴</div>
          </div>
        </div>

        <div className="bg-slate-800 rounded-lg shadow p-6 border border-slate-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-400">Critical Risk</p>
              <p className="text-3xl font-bold text-red-500">{riskDistribution.critical}</p>
              <p className="text-xs text-gray-500">{getPercentage(riskDistribution.critical)}%</p>
            </div>
            <div className="text-4xl">🚨</div>
          </div>
        </div>
      </div>

      {/* Risk Distribution Chart (Simple Bar) */}
      <div className="bg-slate-800 rounded-lg shadow p-6 mb-8 border border-slate-700">
        <h3 className="text-lg font-semibold mb-4 text-white">Risk Distribution</h3>
        <div className="space-y-4">
          {Object.entries(riskDistribution).map(([level, count]) => {
            if (level === 'unknown' && count === 0) return null;
            const percentage = getPercentage(count);
            const colorClass = {
              low: 'bg-green-600',
              medium: 'bg-yellow-600',
              high: 'bg-orange-600',
              critical: 'bg-red-600',
              unknown: 'bg-gray-600'
            }[level] || 'bg-gray-600';
            
            return (
              <div key={level}>
                <div className="flex justify-between text-sm mb-1 text-gray-300">
                  <span className="capitalize">{level}</span>
                  <span>{count} vendors ({percentage}%)</span>
                </div>
                <div className="w-full bg-slate-700 rounded-full h-4">
                  <div
                    className={`${colorClass} h-4 rounded-full transition-all`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-slate-800 rounded-lg shadow p-6 mb-8 border border-slate-700">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
          <h3 className="text-lg font-semibold text-white">Vendor Risk Trend</h3>

          <div className="flex flex-col sm:flex-row gap-3">
            <select
              value={selectedVendorId}
              onChange={(e) => setSelectedVendorId(e.target.value)}
              className="bg-slate-700 border border-slate-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {vendors.map(v => (
                <option key={v.id} value={String(v.id)}>
                  ID {v.id} — {v.name}
                </option>
              ))}
            </select>

            <div className="inline-flex rounded-md overflow-hidden border border-slate-600">
              <button
                type="button"
                onClick={() => setTrendView('daily')}
                className={`px-3 py-2 text-sm ${trendView === 'daily' ? 'bg-blue-600 text-white' : 'bg-slate-700 text-gray-200 hover:bg-slate-600'}`}
              >
                Daily
              </button>
              <button
                type="button"
                onClick={() => setTrendView('weekly')}
                className={`px-3 py-2 text-sm ${trendView === 'weekly' ? 'bg-blue-600 text-white' : 'bg-slate-700 text-gray-200 hover:bg-slate-600'}`}
              >
                Weekly
              </button>
            </div>

            <button
              type="button"
              onClick={() => loadRiskHistory(selectedVendorId, trendView)}
              className="bg-slate-700 text-gray-200 px-3 py-2 rounded hover:bg-slate-600 transition-colors text-sm"
            >
              Refresh
            </button>
          </div>
        </div>

        {historyError && (
          <div className="mb-3 text-sm text-red-200 bg-red-900/30 border border-red-800 rounded px-3 py-2">
            {historyError}
          </div>
        )}

        {historyLoading ? (
          <div className="text-sm text-gray-300">Loading trend...</div>
        ) : riskHistory.length === 0 ? (
          <div className="text-sm text-gray-300">No risk history available yet.</div>
        ) : (
          <Line
            data={{
              labels: riskHistory.map(p => p.t),
              datasets: [
                {
                  label: 'Risk Score',
                  data: riskHistory.map(p => p.risk_score),
                  borderColor: 'rgba(59, 130, 246, 0.9)',
                  backgroundColor: 'rgba(59, 130, 246, 0.2)',
                  pointRadius: 2,
                  tension: 0.25
                }
              ]
            }}
            options={{
              responsive: true,
              plugins: {
                legend: { display: false },
                title: { display: false }
              },
              scales: {
                y: {
                  min: 0,
                  max: 1,
                  ticks: { color: '#cbd5e1' },
                  grid: { color: 'rgba(148, 163, 184, 0.12)' }
                },
                x: {
                  ticks: { color: '#cbd5e1' },
                  grid: { color: 'rgba(148, 163, 184, 0.08)' }
                }
              }
            }}
          />
        )}
      </div>

      {/* High Risk Vendors Alert */}
      <div className="bg-slate-800 rounded-lg shadow p-6 border border-slate-700">
        <h3 className="text-lg font-semibold mb-4 text-red-500">
          ⚠️ High Risk Vendors ({highRiskVendors.length})
        </h3>
        
        {highRiskVendors.length === 0 ? (
          <p className="text-gray-400">No high-risk vendors found. Great job! 🎉</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-700">
              <thead className="bg-slate-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Vendor ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Vendor</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Company</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Risk Score</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Risk Level</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="bg-slate-800 divide-y divide-slate-700">
                {highRiskVendors.slice(0, 10).map(vendor => (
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
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-red-400">
                      {vendor.risk_score ? vendor.risk_score.toFixed(3) : 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs rounded-full border ${
                        vendor.risk_level === 'high' ? 'bg-orange-900/50 text-orange-200 border-orange-800' :
                        'bg-red-900/50 text-red-200 border-red-800'
                      }`}>
                        {vendor.risk_level}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs rounded-full border ${
                        vendor.document_status === 'verified' ? 'bg-green-900/50 text-green-200 border-green-800' :
                        vendor.document_status === 'pending' ? 'bg-yellow-900/50 text-yellow-200 border-yellow-800' :
                        'bg-slate-700 text-gray-300 border-slate-600'
                      }`}>
                        {vendor.document_status || 'not_submitted'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminRiskDashboard;
