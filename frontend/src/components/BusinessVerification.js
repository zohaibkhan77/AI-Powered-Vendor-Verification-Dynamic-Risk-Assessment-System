import React, { useState, useEffect } from 'react';
import api from '../services/api';

const BusinessVerification = () => {
  const [businessName, setBusinessName] = useState('');
  const [city, setCity] = useState('');
  const [sector, setSector] = useState('');
  const [cities, setCities] = useState([]);
  const [sectors, setSectors] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadCitiesAndSectors();
  }, []);

  const loadCitiesAndSectors = async () => {
    try {
      const [citiesRes, sectorsRes] = await Promise.all([
        api.get('/pakistan-cities'),
        api.get('/pakistan-sectors')
      ]);
      setCities(citiesRes.data.cities || []);
      setSectors(sectorsRes.data.sectors || []);
    } catch (err) {
      console.error('Error loading cities/sectors:', err);
    }
  };

  const handleVerify = async () => {
    if (!businessName) {
      setError('Please enter business name');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await api.post('/verify-business', {
        business_name: businessName,
        city: city || undefined,
        sector: sector || undefined
      });

      const result = response.data;
      // Show percentage correctly (backend sends 0-100 float)
      if (result.verified) {
        // Ensure confidence is within 0-100 range and format
        const rawConf = parseFloat(result.confidence);
        const displayConf = rawConf > 100 ? 100 : rawConf.toFixed(1);
        
        setResult({
          ...result,
          confidence: displayConf
        });
      } else {
        setResult(result);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-800 shadow rounded-lg p-6 border border-slate-700">
      <div className="flex items-center mb-4">
        <span className="text-2xl mr-2">🏢</span>
        <h2 className="text-xl font-semibold text-white">Business Verification</h2>
      </div>
      <p className="text-sm text-gray-400 mb-4">
        Verify against 67k businesses from Yellow Pages of Pakistan
      </p>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Business Name *
          </label>
          <input
            type="text"
            value={businessName}
            onChange={(e) => setBusinessName(e.target.value)}
            placeholder="Enter business name"
            className="w-full bg-slate-700 border border-slate-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            onKeyPress={(e) => e.key === 'Enter' && handleVerify()}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              City (Optional)
            </label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full bg-slate-700 border border-slate-600 rounded px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select City</option>
              {cities.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Sector (Optional)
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
        </div>

        <button
          onClick={handleVerify}
          disabled={loading}
          className="w-full bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {loading ? 'Verifying...' : 'Verify Business'}
        </button>

        {error && (
          <div className="p-3 bg-red-900/30 border border-red-800/30 text-red-400 rounded">
            {error}
          </div>
        )}

        {result && (
          <div className={`p-4 rounded-lg border ${
            result.verified ? 'bg-green-900/30 border-green-800/30' : 'bg-yellow-900/30 border-yellow-800/30'
          }`}>
            <div className="flex items-center justify-between mb-2">
              <h3 className={`font-semibold ${
                result.verified ? 'text-green-400' : 'text-yellow-400'
              }`}>
                {result.verified ? '✅ Business Found' : '⚠️ Business Not Found'}
              </h3>
              {result.confidence && (
                <span className={`px-2 py-1 rounded text-xs ${
                  result.verified ? 'bg-green-900/50 text-green-400' : 'bg-yellow-900/50 text-yellow-400'
                }`}>
                  Confidence: {result.confidence}%
                </span>
              )}
            </div>

            {result.verified && (
              <div className="space-y-2 text-sm text-gray-300">
                <p><strong>Business Name:</strong> {result.business_name}</p>
                {result.city && <p><strong>City:</strong> {result.city}</p>}
                {result.sector && <p><strong>Sector:</strong> {result.sector}</p>}
                {result.address && <p><strong>Address:</strong> {result.address}</p>}
                {result.phone && <p><strong>Phone:</strong> {result.phone}</p>}
                {result.similarity && (
                  <p className="text-xs text-gray-400">
                    Name Similarity: {Math.round(result.similarity * 100)}%
                  </p>
                )}
                <p className="text-xs text-gray-400 mt-2">
                  Source: {result.source}
                </p>
              </div>
            )}

            {!result.verified && result.error && (
              <p className="text-sm text-yellow-400">{result.error}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default BusinessVerification;

