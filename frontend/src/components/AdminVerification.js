import React, { useState, useEffect } from 'react';
import { vendorAPI } from '../services/api';
import PakistanNTNVerification from './PakistanNTNVerification';
import BusinessVerification from './BusinessVerification';

const AdminVerification = () => {
  const [vendors, setVendors] = useState([]);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [notes, setNotes] = useState('');
  
  // Modal State
  const [showIdentityModal, setShowIdentityModal] = useState(false);
  const [identityResult, setIdentityResult] = useState(null);
  const [isVerifyingIdentity, setIsVerifyingIdentity] = useState(false);

  // Audit Log State
  const [auditLogs, setAuditLogs] = useState([]);
  const [integrityStatus, setIntegrityStatus] = useState(null); // VALID, TAMPERED
  const [integrityMessage, setIntegrityMessage] = useState('');

  useEffect(() => {
    loadVendors();
  }, []);

  useEffect(() => {
    if (selectedVendor) {
      loadAuditLogs();
    }
  }, [selectedVendor]);

  const loadAuditLogs = async () => {
    try {
      const response = await fetch(`http://localhost:5000/api/logs?vendor_id=${selectedVendor.id}`);
      const data = await response.json();
      setAuditLogs(data.logs || []);
      setIntegrityStatus(data.integrity_status);
      setIntegrityMessage(data.integrity_check);
    } catch (error) {
      console.error('Error loading logs:', error);
    }
  };

  const loadVendors = async () => {
    try {
      const response = await vendorAPI.getAll();
      const allVendors = response.data || [];
      // Filter vendors that need verification
      setVendors(allVendors.filter(v => 
        v.document_status === 'pending' || 
        v.document_status === 'not_submitted' ||
        !v.document_status
      ));
    } catch (error) {
      console.error('Error loading vendors:', error);
    }
  };

  const handleVerification = async (vendorId, status) => {
    try {
      const response = await vendorAPI.verify(vendorId, { 
        status, 
        notes,
        verified_by: 'Admin'
      });
      
      if (response.data && response.data.message) {
        alert(`✅ ${response.data.message}`);
      } else {
        alert(`✅ Vendor ${status} successfully!`);
      }
      
      setNotes('');
      setSelectedVendor(null);
      loadVendors();
    } catch (error) {
      console.error('Verification error:', error);
      const errorMessage = error.response?.data?.error || error.message || 'Verification failed.';
      alert(`❌ Error: ${errorMessage}`);
    }
  };

  const handleFaceVerification = async () => {
    if (!selectedVendor) return;
    
    // Open Modal immediately
    setShowIdentityModal(true);
    setIdentityResult(null);
    setIsVerifyingIdentity(true);
    
    try {
      const response = await fetch(`http://localhost:5000/api/verify/vendor_face/${selectedVendor.id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });
      
      const result = await response.json();
      
      if (response.ok) {
        setIdentityResult(result);
        // Optionally auto-fill notes
        setNotes(prev => prev + `\n[AI Verification]: Score ${result.similarity}, Risk ${result.risk_level}. ${result.remarks}`);
      } else {
        setIdentityResult({ error: result.error || 'Verification Failed' });
      }
      
    } catch (error) {
      console.error('Face verification error:', error);
      setIdentityResult({ error: 'Network or Server Error' });
    } finally {
      setIsVerifyingIdentity(false);
    }
  };

  const renderDocumentLinks = () => {
    if (!selectedVendor.document_paths || Object.keys(selectedVendor.document_paths).length === 0) {
      return <p className="text-sm text-gray-400">No documents uploaded yet</p>;
    }

    return (
      <div className="space-y-2">
        {Object.entries(selectedVendor.document_paths).map(([type, path]) => (
          <div key={type} className="flex justify-between items-center p-2 bg-slate-700 border border-slate-600 rounded">
            <span className="font-medium capitalize text-gray-200">{type.replace('_', ' ')}</span>
            <a 
              href={`http://localhost:5000/api/vendor/${selectedVendor.id}/document/${type}`} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-blue-400 hover:text-blue-300 text-sm flex items-center font-medium"
            >
              📄 View Document
            </a>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div>
      {/* Identity Verification Modal */}
      {showIdentityModal && selectedVendor && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-800 rounded-lg shadow-2xl border border-slate-600 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-4 border-b border-slate-700">
              <h3 className="text-xl font-bold text-white">Identity Verification Check</h3>
              <button 
                onClick={() => setShowIdentityModal(false)}
                className="text-gray-400 hover:text-white text-2xl"
              >
                &times;
              </button>
            </div>
            
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                {/* Selfie Side */}
                <div className="text-center">
                  <h4 className="text-blue-400 font-medium mb-2">Live Selfie</h4>
                  <div className="relative aspect-square bg-black/50 rounded-lg overflow-hidden border-2 border-slate-600">
                    <img 
                      src={`http://localhost:5000/api/vendor/${selectedVendor.id}/document/selfie`} 
                      alt="Selfie" 
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>

                {/* CNIC Side */}
                <div className="text-center">
                  <h4 className="text-blue-400 font-medium mb-2">CNIC Document</h4>
                  <div className="relative aspect-square bg-black/50 rounded-lg overflow-hidden border-2 border-slate-600">
                    <img 
                      src={`http://localhost:5000/api/vendor/${selectedVendor.id}/document/cnic`} 
                      alt="CNIC" 
                      className="w-full h-full object-contain"
                    />
                  </div>
                </div>
              </div>

              {/* Results Section */}
              <div className="bg-slate-900/50 rounded-lg p-6 text-center border border-slate-700">
                {isVerifyingIdentity ? (
                  <div className="flex flex-col items-center py-4">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
                    <p className="text-blue-300 animate-pulse">Running AI Face Analysis...</p>
                  </div>
                ) : identityResult ? (
                  identityResult.error ? (
                    <div className="text-red-400">
                      <p className="font-bold text-lg">Error</p>
                      <p>{identityResult.error}</p>
                    </div>
                  ) : (
                    <div>
                      <div className="flex justify-center items-center gap-4 mb-4">
                        <div className={`text-4xl font-bold ${
                          identityResult.match ? 'text-green-500' : 
                          identityResult.risk_level === 'MEDIUM' ? 'text-yellow-500' : 'text-red-500'
                        }`}>
                          {identityResult.match ? 'MATCH CONFIRMED' : 'MISMATCH DETECTED'}
                        </div>
                      </div>
                      
                      <p className="text-gray-300 italic">"{identityResult.remarks}"</p>
                      <p className="text-xs text-gray-500 mt-2">{identityResult.disclaimer}</p>
                    </div>
                  )
                ) : null}
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button 
                  onClick={() => setShowIdentityModal(false)}
                  className="px-4 py-2 bg-slate-700 text-white rounded hover:bg-slate-600 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <h2 className="text-2xl font-semibold mb-6 text-white">Document Verification</h2>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Vendors List */}
        <div className="bg-slate-800 rounded-lg shadow p-6 border border-slate-700">
          <h3 className="text-lg font-medium mb-4 text-white">Pending Verification ({vendors.length})</h3>
          
          {vendors.length === 0 ? (
            <p className="text-gray-400">No vendors pending verification</p>
          ) : (
            <div className="space-y-3 max-h-[600px] overflow-y-auto">
              {vendors.map(vendor => (
                <div 
                  key={vendor.id} 
                  className={`border border-slate-700 rounded-lg p-4 cursor-pointer transition-colors ${
                    selectedVendor?.id === vendor.id ? 'bg-blue-900/30 border-blue-500/50' : 'hover:bg-slate-700'
                  }`}
                  onClick={() => {
                    setSelectedVendor(vendor);
                    setNotes(vendor.verification_notes || '');
                  }}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="text-xs font-medium text-blue-200 bg-blue-900/50 px-2 py-1 rounded">
                          ID: {vendor.id}
                        </span>
                        <h4 className="font-medium text-white">{vendor.name}</h4>
                      </div>
                      <p className="text-sm text-gray-400">{vendor.company || 'N/A'}</p>
                      <div className="mt-2 flex space-x-2">
                        <span className={`px-2 py-1 text-xs rounded-full ${
                          vendor.risk_level === 'low' ? 'bg-green-900/40 text-green-200' :
                          vendor.risk_level === 'medium' ? 'bg-yellow-900/40 text-yellow-200' :
                          vendor.risk_level === 'high' ? 'bg-orange-900/40 text-orange-200' :
                          'bg-red-900/40 text-red-200'
                        }`}>
                          Risk: {vendor.risk_level || 'unknown'}
                        </span>
                        <span className="px-2 py-1 text-xs rounded-full bg-slate-700 text-gray-300">
                          {vendor.document_status || 'not_submitted'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Verification Panel */}
        <div className="bg-slate-800 rounded-lg shadow p-6 border border-slate-700">
          <h3 className="text-lg font-medium mb-4 text-white">
            {selectedVendor ? `Verify ${selectedVendor.name}` : 'Select a vendor to verify'}
          </h3>
          
          {selectedVendor ? (
            <div className="space-y-4">
              {/* Vendor Details */}
              <div className="border-b border-slate-700 pb-4">
                <h4 className="font-medium mb-3 text-gray-200">Vendor Information</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                  <div className="col-span-2 md:col-span-1">
                    <p className="mb-1"><span className="font-semibold text-gray-400">Vendor ID:</span> <span className="font-bold text-blue-400">{selectedVendor.id}</span></p>
                    <p className="mb-1"><span className="font-semibold text-gray-400">Name:</span> <span className="text-gray-200">{selectedVendor.name}</span></p>
                    <p className="mb-1"><span className="font-semibold text-gray-400">Email:</span> <span className="text-gray-200">{selectedVendor.email}</span></p>
                    <p className="mb-1"><span className="font-semibold text-gray-400">Company:</span> <span className="text-gray-200">{selectedVendor.company || 'N/A'}</span></p>
                    <p className="mb-1"><span className="font-semibold text-gray-400">Category:</span> <span className="text-gray-200">{selectedVendor.category || 'N/A'}</span></p>
                  </div>
                  
                  <div className="col-span-2 md:col-span-1">
                    <p className="mb-1"><span className="font-semibold text-gray-400">Country:</span> <span className="text-gray-200">{selectedVendor.country || 'N/A'}</span></p>
                    <p className="mb-1"><span className="font-semibold text-gray-400">City:</span> <span className="text-gray-200">{selectedVendor.city || 'N/A'}</span></p>
                    <p className="mb-1"><span className="font-semibold text-gray-400">NTN:</span> <span className="text-gray-200">{selectedVendor.vendor_ntn || 'N/A'}</span></p>
                    <p className="mb-1"><span className="font-semibold text-gray-400">Risk Level:</span> <span className="text-gray-200">{selectedVendor.risk_level || 'unknown'}</span></p>
                    <p className="mb-1"><span className="font-semibold text-gray-400">Risk Score:</span> <span className="text-gray-200">{selectedVendor.risk_score ? selectedVendor.risk_score.toFixed(3) : 'N/A'}</span></p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-dashed border-slate-600">
                  <h5 className="font-medium text-xs text-gray-500 uppercase tracking-wider mb-2">Business Metrics</h5>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <p><span className="font-semibold text-gray-400">Years in Business:</span> <span className="text-gray-200">{selectedVendor.years_in_business || 0}</span></p>
                    <p><span className="font-semibold text-gray-400">Employees:</span> <span className="text-gray-200">{selectedVendor.employee_count || 0}</span></p>
                    <p><span className="font-semibold text-gray-400">Revenue:</span> <span className="text-gray-200">{selectedVendor.annual_revenue ? `$${selectedVendor.annual_revenue.toLocaleString()}` : 'N/A'}</span></p>
                    <p><span className="font-semibold text-gray-400">Breaches:</span> <span className={selectedVendor.previous_breaches > 0 ? "text-red-400 font-bold" : "text-gray-200"}>{selectedVendor.previous_breaches || 0}</span></p>
                  </div>
                </div>

                {selectedVendor.certifications && Object.keys(selectedVendor.certifications).length > 0 && (
                  <div className="mt-4 pt-3 border-t border-dashed border-slate-600">
                    <h5 className="font-medium text-xs text-gray-500 uppercase tracking-wider mb-2">Certifications</h5>
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(selectedVendor.certifications).map(([cert, date]) => (
                        <span key={cert} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-900/40 text-blue-200">
                          {cert}: {date}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Uploaded Documents */}
              <div className="border border-slate-700 rounded p-4 bg-slate-700/30">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-medium text-gray-200">Uploaded Documents</h4>
                  <button
                    onClick={handleFaceVerification}
                    className="bg-indigo-600 text-white text-xs px-3 py-1.5 rounded hover:bg-indigo-700 transition-colors flex items-center"
                    title="Run AI Face Verification on Selfie & CNIC"
                  >
                    🔍 Run Identity Check
                  </button>
                </div>
                {renderDocumentLinks()}
              </div>

              <div className="mt-6">
                <h4 className="font-medium mb-3 text-gray-200">Pakistan Verification Tools</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <PakistanNTNVerification />
                  <BusinessVerification />
                </div>
              </div>

                {/* Forensic Audit Logs - Enhanced View */}
              <div className="mt-8 border-t border-slate-700 pt-6">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="font-medium text-white flex items-center">
                    🔒 Forensic Audit Trail (Vendor ID: {selectedVendor.id})
                    {integrityStatus && (
                      <span className={`ml-3 px-2 py-0.5 text-xs rounded uppercase font-bold ${
                        integrityStatus === 'VALID' ? 'bg-green-900/50 text-green-400 border border-green-800' : 'bg-red-900/50 text-red-400 border border-red-800 animate-pulse'
                      }`}>
                        {integrityStatus === 'VALID' ? '✔ Integrity Verified' : '🚨 TAMPERED'}
                      </span>
                    )}
                  </h4>
                </div>
                
                {integrityStatus === 'TAMPERED' && (
                   <div className="mb-4 p-3 bg-red-900/20 border border-red-500/50 rounded text-red-200 text-sm">
                     <strong>⚠️ SECURITY ALERT:</strong> {integrityMessage}
                     <br/>This vendor's data integrity is compromised. Verification blocked.
                   </div>
                )}

                <div className="bg-slate-900 rounded-lg overflow-hidden border border-slate-700">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-800 text-gray-400">
                      <tr>
                        <th className="p-2">Time</th>
                        <th className="p-2">Actor</th>
                        <th className="p-2">Action</th>
                        <th className="p-2">Resource</th>
                        <th className="p-2">IP / Location</th>
                        <th className="p-2">Res. Access #</th>
                        <th className="p-2">Hash Chain</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 text-gray-300">
                      {auditLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-slate-800/50">
                          <td className="p-2 text-gray-500 whitespace-nowrap">{new Date(log.timestamp).toLocaleString()}</td>
                          <td className="p-2">
                            <span className={`px-1.5 py-0.5 rounded ${
                              log.actor_role === 'admin' ? 'bg-indigo-900/50 text-indigo-300' :
                              log.actor_role === 'vendor' ? 'bg-blue-900/50 text-blue-300' :
                              'bg-gray-800 text-gray-400'
                            }`}>
                              {log.actor_role || 'system'}
                            </span>
                          </td>
                          <td className="p-2">
                            <div className="font-medium text-white">{log.action}</div>
                            <div className="text-gray-500 truncate max-w-[150px]" title={log.details}>{log.details}</div>
                          </td>
                          <td className="p-2">
                            <div className="text-blue-300 font-mono text-xs">{log.resource_name !== 'N/A' ? log.resource_name : '-'}</div>
                          </td>
                          <td className="p-2">
                            <div className="text-gray-300 font-mono text-xs">{log.ip_address}</div>
                            <div className="text-gray-500 text-[10px] truncate max-w-[100px]" title={log.geo_location}>{log.geo_location}</div>
                          </td>
                          <td className="p-2 text-center text-gray-400 font-mono text-xs">
                            {log.resource_access_count > 0 ? log.resource_access_count : '-'}
                          </td>
                          <td className="p-2 font-mono text-[10px]">
                            <div className="flex items-center space-x-2">
                              <span className={log.tamper_proof === '✅' ? 'text-green-500' : 'text-red-500'}>
                                {log.tamper_proof}
                              </span>
                              <span className="text-gray-600" title={log.current_hash}>{log.current_hash}</span>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {auditLogs.length === 0 && (
                        <tr>
                          <td colSpan="6" className="p-4 text-center text-gray-500">No audit logs found</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Verification Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Verification Notes
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add notes about the verification decision..."
                  className="w-full bg-slate-700 border border-slate-600 rounded p-2 text-sm text-white placeholder-gray-400 focus:ring-blue-500 focus:border-blue-500"
                  rows="4"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-3 pt-4">
                <button
                  onClick={() => handleVerification(selectedVendor.id, 'verified')}
                  className="flex-1 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition-colors"
                >
                  ✅ Approve
                </button>
                <button
                  onClick={() => handleVerification(selectedVendor.id, 'rejected')}
                  className="flex-1 bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition-colors"
                >
                  ❌ Reject
                </button>
                <button
                  onClick={() => {
                    setSelectedVendor(null);
                    setNotes('');
                  }}
                  className="bg-slate-600 text-gray-200 px-4 py-2 rounded hover:bg-slate-500 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center text-gray-500 py-12">
              <p>Select a vendor from the list to begin verification</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminVerification;