import React, { useState, useEffect } from 'react';
import api from '../services/api';

const SectorRiskDashboard = () => {
  const [sector, setSector] = useState('');
  const [employeeCount, setEmployeeCount] = useState('');
  const [annualRevenue, setAnnualRevenue] = useState('');
  const [sectors, setSectors] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadSectors();
  }, []);

  const loadSectors = async () => {
    try {
      const response = await api.get('/pakistan-sectors');
      setSectors(response.data.sectors || []);
    } catch (err) {
      console.error('Error loading sectors:', err);
    }
  };

  const handleCalculate = async () => {
    if (!sector) {
      setError('Please select a sector');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await api.post('/calculate-sector-risk', {
        sector: sector,
        employee_count: employeeCount ? parseInt(employeeCount) : undefined,
        annual_revenue: annualRevenue ? parseFloat(annualRevenue) : undefined
      });

      setResult(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Calculation failed');
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (riskLevel) => {
    switch (riskLevel) {
      case 'low': return 'bg-green-900/30 text-green-400';
      case 'medium': return 'bg-yellow-900/30 text-yellow-400';
      case 'high': return 'bg-orange-900/30 text-orange-400';
      case 'critical': return 'bg-red-900/30 text-red-400';
      default: return 'bg-slate-700 text-gray-300';
    }
  };

  return (
    <div className="bg-slate-800 shadow rounded-lg p-6 border border-slate-700">
      <div className="flex items-center mb-4">
        <span className="text-2xl mr-2">⚠️</span>
        <h2 className="text-xl font-semibold text-white">Sector Risk Analysis</h2>
      </div>
      <p className="text-sm text-gray-400 mb-4">
        Analyze risk based on Pakistani business sectors
      </p>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Sector *
          </label>
          <select
            value={sector}
            onChange={(e) => setSector(e.target.value)}
            className="w-full bg-slate-700 border border-slate-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Select Sector</option>
            {sectors.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Employee Count (Optional)
            </label>
            <input
              type="number"
              value={employeeCount}
              onChange={(e) => setEmployeeCount(e.target.value)}
              placeholder="e.g., 50"
              className="w-full bg-slate-700 border border-slate-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Annual Revenue (PKR) (Optional)
            </label>
            <input
              type="number"
              value={annualRevenue}
              onChange={(e) => setAnnualRevenue(e.target.value)}
              placeholder="e.g., 5000000"
              className="w-full bg-slate-700 border border-slate-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <button
          onClick={handleCalculate}
          disabled={loading}
          className="w-full bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700 disabled:opacity-50 transition-colors"
        >
          {loading ? 'Calculating...' : 'Calculate Risk'}
        </button>

        {error && (
          <div className="p-3 bg-red-900/30 border border-red-800/30 text-red-400 rounded">
            {error}
          </div>
        )}

        {result && (
          <div className="p-4 bg-slate-700/50 border border-slate-600 rounded-lg">
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-white">Risk Assessment</h3>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getRiskColor(result.risk_level)}`}>
                  {result.risk_level.toUpperCase()}
                </span>
              </div>
              
              <div className="space-y-2 text-sm text-gray-300">
                <p><strong>Sector:</strong> {result.sector}</p>
                <p><strong>Final Risk Score:</strong> {result.final_risk.toFixed(3)}</p>
                <p><strong>Base Risk:</strong> {result.base_risk.toFixed(3)}</p>
                <p><strong>Fraud Risk:</strong> {result.fraud_risk.toFixed(3)}</p>
                <p><strong>Volatility:</strong> {result.volatility.toFixed(3)}</p>
                {result.size_adjustment !== 0 && (
                  <p><strong>Size Adjustment:</strong> {result.size_adjustment > 0 ? '+' : ''}{result.size_adjustment.toFixed(3)}</p>
                )}
              </div>
            </div>

            {result.fraud_indicators && result.fraud_indicators.length > 0 && (
              <div className="mb-4 p-3 bg-yellow-900/30 border border-yellow-800/30 rounded">
                <h4 className="font-medium text-yellow-400 mb-2">⚠️ Fraud Indicators:</h4>
                <ul className="list-disc list-inside text-sm text-yellow-300">
                  {result.fraud_indicators.map((indicator, idx) => (
                    <li key={idx}>{indicator}</li>
                  ))}
                </ul>
              </div>
            )}

            {result.revenue_warning && (
              <div className="mb-4 p-3 bg-orange-900/30 border border-orange-800/30 rounded">
                <p className="text-sm text-orange-400">⚠️ {result.revenue_warning}</p>
              </div>
            )}

            {result.required_documents && (
              <div>
                <h4 className="font-medium text-white mb-2">Required Documents:</h4>
                <ul className="list-disc list-inside text-sm text-gray-300">
                  {result.required_documents.map((doc, idx) => (
                    <li key={idx}>{doc}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SectorRiskDashboard;

