import React, { useState } from 'react';
import { vendorAPI } from '../services/api';

const FaceVerification = () => {
  const [selfie, setSelfie] = useState(null);
  const [idCard, setIdCard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleVerify = async () => {
    if (!selfie || !idCard) {
      setError("Please upload both Selfie and ID Card image.");
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await vendorAPI.verifyFace(selfie, idCard);
      setResult(response.data);
    } catch (err) {
      setError(err.response?.data?.error || "Verification failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-slate-800 shadow rounded-lg p-6 mb-6 border border-slate-700 mt-6">
        <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-semibold text-white">AI Face Verification</h3>
            <span className="bg-purple-900/50 text-purple-300 text-xs px-2 py-1 rounded border border-purple-700">
                AI Powered
            </span>
        </div>
        <p className="text-gray-400 mb-6 text-sm">
            Verify your identity by uploading a selfie and your ID card photo. 
            Our AI system compares facial features to ensure authenticity.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            {/* Selfie Upload */}
            <div className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                selfie ? 'border-green-500 bg-green-900/10' : 'border-slate-600 hover:border-blue-500'
            }`}>
                <div className="mb-2 text-4xl">📸</div>
                <h4 className="text-lg font-medium text-white mb-2">Upload Selfie</h4>
                <input 
                    type="file" 
                    accept="image/*"
                    onChange={(e) => setSelfie(e.target.files[0])}
                    className="block w-full text-sm text-gray-400
                        file:mr-4 file:py-2 file:px-4
                        file:rounded-full file:border-0
                        file:text-sm file:font-semibold
                        file:bg-blue-600 file:text-white
                        hover:file:bg-blue-700
                        cursor-pointer
                    "
                />
                {selfie && <p className="mt-2 text-green-400 text-sm font-medium">Selected: {selfie.name}</p>}
            </div>

            {/* ID Card Upload */}
            <div className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
                idCard ? 'border-green-500 bg-green-900/10' : 'border-slate-600 hover:border-blue-500'
            }`}>
                <div className="mb-2 text-4xl">🆔</div>
                <h4 className="text-lg font-medium text-white mb-2">Upload ID Card</h4>
                <input 
                    type="file" 
                    accept="image/*"
                    onChange={(e) => setIdCard(e.target.files[0])}
                    className="block w-full text-sm text-gray-400
                        file:mr-4 file:py-2 file:px-4
                        file:rounded-full file:border-0
                        file:text-sm file:font-semibold
                        file:bg-blue-600 file:text-white
                        hover:file:bg-blue-700
                        cursor-pointer
                    "
                />
                {idCard && <p className="mt-2 text-green-400 text-sm font-medium">Selected: {idCard.name}</p>}
            </div>
        </div>

        <button
            onClick={handleVerify}
            disabled={loading}
            className={`w-full py-3 px-4 rounded-lg text-white font-bold text-lg transition-all shadow-lg ${
                loading 
                ? 'bg-slate-600 cursor-not-allowed opacity-70' 
                : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 transform hover:scale-[1.01]'
            }`}
        >
            {loading ? (
                <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing Verification...
                </span>
            ) : 'Verify Identity'}
        </button>

        {error && (
            <div className="mt-4 p-4 bg-red-900/30 border border-red-800 rounded-lg text-red-300 flex items-center">
                <span className="text-xl mr-2">⚠️</span> {error}
            </div>
        )}

        {result && (
            <div className="mt-6 p-6 bg-slate-900 rounded-lg border border-slate-700 animate-fade-in ring-1 ring-slate-600">
                <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-4">
                    <h4 className="text-lg font-semibold text-white">Verification Result</h4>
                    <span className={`px-4 py-1.5 rounded-full text-sm font-bold shadow-sm ${
                        result.risk_level === 'LOW' ? 'bg-green-600 text-white' :
                        result.risk_level === 'MEDIUM' ? 'bg-yellow-600 text-white' :
                        'bg-red-600 text-white'
                    }`}>
                        Risk Level: {result.risk_level}
                    </span>
                </div>
                
                <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="bg-slate-800 p-4 rounded-lg text-center">
                        <p className="text-gray-400 text-xs uppercase tracking-wide mb-1">Similarity Score</p>
                        <div className="relative inline-flex items-center justify-center">
                            <svg className="w-20 h-20 transform -rotate-90">
                                <circle className="text-slate-700" strokeWidth="8" stroke="currentColor" fill="transparent" r="30" cx="40" cy="40"/>
                                <circle 
                                    className={result.similarity >= 0.8 ? "text-green-500" : result.similarity >= 0.65 ? "text-yellow-500" : "text-red-500"}
                                    strokeWidth="8" 
                                    strokeDasharray={30 * 2 * Math.PI}
                                    strokeDashoffset={30 * 2 * Math.PI * (1 - result.similarity)}
                                    strokeLinecap="round"
                                    stroke="currentColor" 
                                    fill="transparent" 
                                    r="30" cx="40" cy="40"
                                />
                            </svg>
                            <span className="absolute text-xl font-bold text-white">{(result.similarity * 100).toFixed(0)}%</span>
                        </div>
                    </div>
                    <div className="bg-slate-800 p-4 rounded-lg flex flex-col items-center justify-center">
                        <p className="text-gray-400 text-xs uppercase tracking-wide mb-2">Match Status</p>
                        <p className={`text-2xl font-bold flex items-center ${result.match ? 'text-green-400' : 'text-red-400'}`}>
                            {result.match ? (
                                <>
                                    <span className="mr-2">✅</span> MATCHED
                                </>
                            ) : (
                                <>
                                    <span className="mr-2">❌</span> MISMATCH
                                </>
                            )}
                        </p>
                    </div>
                </div>

                <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                    <p className="text-gray-300 italic mb-2">"{result.remarks}"</p>
                    <div className="flex items-start text-xs text-gray-500 border-t border-slate-700 pt-3 mt-1">
                        <span className="mr-1">ℹ️</span>
                        <p>{result.disclaimer}</p>
                    </div>
                </div>
            </div>
        )}
    </div>
  );
};

export default FaceVerification;
