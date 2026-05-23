import React, { useState } from 'react';
import api from '../services/api';

const CompleteVerificationReport = ({ vendorData, onComplete }) => {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCompleteVerification = async () => {
    if (!vendorData) {
      setError('Vendor data is required');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await api.post('/complete-vendor-verification', {
        vendor_data: vendorData,
        vendor_id: vendorData.id
      });

      setResult(response.data);
      if (onComplete) {
        onComplete(response.data);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (riskLevel) => {
    switch (riskLevel) {
      case 'low': return 'bg-green-100 text-green-800 border-green-400';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-400';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-400';
      case 'critical': return 'bg-red-100 text-red-800 border-red-400';
      default: return 'bg-gray-100 text-gray-800 border-gray-400';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'verified': return 'text-green-600';
      case 'pending_review': return 'text-yellow-600';
      case 'requires_attention': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <div className="bg-slate-800 shadow rounded-lg p-6 border border-slate-700">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center">
          <span className="text-2xl mr-2">🇵🇰</span>
          <h2 className="text-xl font-semibold text-white">Complete Verification Report</h2>
        </div>
        <button
          onClick={handleCompleteVerification}
          disabled={loading || !vendorData}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {loading ? 'Verifying...' : 'Run Complete Verification'}
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-900/50 border border-red-800 text-red-200 rounded">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-4">
          {/* Overall Status */}
          <div className={`p-4 rounded-lg border-2 ${getRiskColor(result.risk_level)}`}>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-lg font-semibold">Overall Verification Status</h3>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(result.verification_status)}`}>
                {result.verification_status.replace('_', ' ').toUpperCase()}
              </span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-gray-400">Risk Score</p>
                <p className="text-xl font-bold">{result.overall_risk.toFixed(3)}</p>
              </div>
              <div>
                <p className="text-gray-400">Risk Level</p>
                <p className="text-lg font-semibold">{result.risk_level.toUpperCase()}</p>
              </div>
              <div>
                <p className="text-gray-400">Confidence</p>
                <p className="text-xl font-bold">{(result.confidence * 100).toFixed(0)}%</p>
              </div>
              <div>
                <p className="text-gray-400">Status</p>
                <p className="text-lg font-semibold">{result.verification_status}</p>
              </div>
            </div>
          </div>

          {/* NTN Verification */}
          {result.ntn_verification && (
            <div className="border border-slate-700 rounded-lg p-4 bg-slate-700/30">
              <h4 className="font-semibold mb-2 text-white">NTN Verification</h4>
              <div className={`p-3 rounded border ${
                result.ntn_verification.verified ? 'bg-green-900/30 border-green-800' : 'bg-red-900/30 border-red-800'
              }`}>
                <p className={result.ntn_verification.verified ? 'text-green-400' : 'text-red-400'}>
                  {result.ntn_verification.verified ? '✅ Verified' : '❌ Not Verified'}
                </p>
                {result.ntn_verification.verified && (
                  <div className="text-sm mt-2 text-gray-300">
                    <p>NTN: {result.ntn_verification.ntn}</p>
                    <p>Registered Name: {result.ntn_verification.registered_name}</p>
                    <p>Confidence: {(result.ntn_verification.confidence * 100).toFixed(0)}%</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Business Verification */}
          {result.business_verification && (
            <div className="border border-slate-700 rounded-lg p-4 bg-slate-700/30">
              <h4 className="font-semibold mb-2 text-white">Business Verification</h4>
              <div className={`p-3 rounded border ${
                result.business_verification.verified ? 'bg-green-900/30 border-green-800' : 'bg-yellow-900/30 border-yellow-800'
              }`}>
                <p className={result.business_verification.verified ? 'text-green-400' : 'text-yellow-400'}>
                  {result.business_verification.verified ? '✅ Found' : '⚠️ Not Found'}
                </p>
                {result.business_verification.verified && (
                  <div className="text-sm mt-2 text-gray-300">
                    <p>Business: {result.business_verification.business_name}</p>
                    {result.business_verification.city && <p>City: {result.business_verification.city}</p>}
                    {result.business_verification.sector && <p>Sector: {result.business_verification.sector}</p>}
                    <p>Confidence: {(result.business_verification.confidence * 100).toFixed(0)}%</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Sector Risk */}
          {result.sector_risk && (
            <div className="border border-slate-700 rounded-lg p-4 bg-slate-700/30">
              <h4 className="font-semibold mb-2 text-white">Sector Risk Analysis</h4>
              <div className="p-3 bg-slate-700/50 rounded border border-slate-600">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-400">Sector</p>
                    <p className="font-medium text-white">{result.sector_risk.sector}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Risk Score</p>
                    <p className="font-medium text-white">{result.sector_risk.final_risk.toFixed(3)}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Base Risk</p>
                    <p className="font-medium text-white">{result.sector_risk.base_risk.toFixed(3)}</p>
                  </div>
                  <div>
                    <p className="text-gray-400">Risk Level</p>
                    <p className={`font-medium ${getRiskColor(result.sector_risk.risk_level).split(' ')[1]}`}>
                      {result.sector_risk.risk_level}
                    </p>
                  </div>
                </div>
                {result.sector_risk.fraud_indicators && result.sector_risk.fraud_indicators.length > 0 && (
                  <div className="mt-3 p-2 bg-yellow-900/30 border border-yellow-800 rounded">
                    <p className="text-xs font-medium text-yellow-400">Fraud Indicators:</p>
                    <ul className="list-disc list-inside text-xs text-yellow-300">
                      {result.sector_risk.fraud_indicators.map((ind, idx) => (
                        <li key={idx}>{ind}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Recommendations */}
          {result.recommendations && result.recommendations.length > 0 && (
            <div className="border border-slate-700 rounded-lg p-4 bg-slate-700/30">
              <h4 className="font-semibold mb-2 text-white">Recommendations</h4>
              <ul className="list-disc list-inside text-sm text-gray-300">
                {result.recommendations.map((rec, idx) => (
                  <li key={idx}>{rec}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Required Documents */}
          {result.required_documents && (
            <div className="border border-slate-700 rounded-lg p-4 bg-slate-700/30">
              <h4 className="font-semibold mb-2 text-white">Required Documents</h4>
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
  );
};

export default CompleteVerificationReport;


