import React, { useState } from 'react';
import api from '../services/api';

const PakistanNTNVerification = () => {
  const [ntn, setNtn] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleVerify = async () => {
    if (!ntn) {
      setError('Please enter NTN number');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await api.post('/verify-pakistan-ntn', {
        ntn: ntn,
        business_name: businessName || undefined
      });

      setResult(response.data);
    } catch (err) {
      setError(err.response?.data?.error || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-800 shadow rounded-lg p-6 border border-slate-700">
      <div className="flex items-center mb-4">
        <span className="text-2xl mr-2">🇵🇰</span>
        <h2 className="text-xl font-semibold text-white">NTN Verification</h2>
      </div>
      <p className="text-sm text-gray-400 mb-4">
        Verify against 2.74M taxpayer records from Pakistan Tax Directory 2018
      </p>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            NTN Number *
          </label>
          <input
            type="text"
            value={ntn}
            onChange={(e) => setNtn(e.target.value)}
            placeholder="e.g., 1234567-1"
            className="w-full border rounded px-3 py-2 bg-slate-700 border-slate-600 text-white placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500"
            onKeyPress={(e) => e.key === 'Enter' && handleVerify()}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Business Name (Optional - for cross-checking)
          </label>
          <input
            type="text"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="Enter business name"
            className="w-full border rounded px-3 py-2 bg-slate-700 border-slate-600 text-white placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500"
            onKeyPress={(e) => e.key === 'Enter' && handleVerify()}
          />
        </div>

        <button
          onClick={handleVerify}
          disabled={loading}
          className="w-full bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50"
        >
          {loading ? 'Verifying...' : 'Verify NTN'}
        </button>

        {error && (
          <div className="p-3 bg-red-900/50 border border-red-800 text-red-200 rounded">
            {error}
          </div>
        )}

        {result && (
          <div className={`p-4 rounded-lg ${
            result.verified ? 'bg-green-900/30 border border-green-800' : 'bg-red-900/30 border border-red-800'
          }`}>
            <div className="flex items-center justify-between mb-2">
              <h3 className={`font-semibold ${
                result.verified ? 'text-green-400' : 'text-red-400'
              }`}>
                {result.verified ? '✅ NTN Verified' : '❌ NTN Not Found'}
              </h3>
              <span className={`px-2 py-1 rounded text-xs ${
                result.verified ? 'bg-green-900 text-green-200' : 'bg-red-900 text-red-200'
              }`}>
                Confidence: {(result.confidence * 100).toFixed(0)}%
              </span>
            </div>

            {result.verified && (
              <div className="space-y-2 text-sm text-gray-300">
                <p><strong className="text-white">NTN:</strong> {result.ntn}</p>
                <p><strong className="text-white">Registered Name:</strong> {result.registered_name}</p>
                {result.name_match !== undefined && (
                  <p>
                    <strong className="text-white">Name Match:</strong>{' '}
                    <span className={result.name_match ? 'text-green-400' : 'text-yellow-400'}>
                      {result.name_match ? '✅ Matched' : '⚠️ Not Matched'}
                    </span>
                    {result.name_similarity && (
                      <span className="ml-2 text-gray-400">
                        ({Math.round(result.name_similarity * 100)}% similar)
                      </span>
                    )}
                  </p>
                )}
                <p className="text-xs text-gray-500 mt-2">
                  Source: {result.source} ({result.total_records?.toLocaleString()} records)
                </p>
              </div>
            )}

            {!result.verified && result.error && (
              <p className="text-sm text-red-400">{result.error}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PakistanNTNVerification;


