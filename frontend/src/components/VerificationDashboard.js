import React, { useState, useEffect } from 'react';
import { vendorAPI } from '../services/api';

const VerificationDashboard = () => {
  const [vendors, setVendors] = useState([]);
  const [selectedVendor, setSelectedVendor] = useState(null);

  useEffect(() => {
    loadVendors();
  }, []);

  const loadVendors = async () => {
    try {
      const response = await vendorAPI.getAll();
      setVendors(response.data.filter(v => v.document_status !== 'verified'));
    } catch (error) {
      console.error('Error loading vendors:', error);
    }
  };

  const handleVerification = async (vendorId, status, notes) => {
    try {
      const response = await vendorAPI.verify(vendorId, { 
        status, 
        notes,
        verified_by: 'Admin' // Default admin name
      });
      
      if (response.data && response.data.message) {
        alert(`✅ ${response.data.message}`);
      } else {
        alert(`✅ Vendor ${status} successfully!`);
      }
      
      loadVendors();
      setSelectedVendor(null);
    } catch (error) {
      console.error('Verification error:', error);
      const errorMessage = error.response?.data?.error || error.message || 'Verification failed. Please try again.';
      alert(`❌ Error: ${errorMessage}`);
    }
  };

  return (
    <div className="bg-slate-800 shadow rounded-lg p-6 border border-slate-700">
      <h2 className="text-xl font-semibold text-white mb-6">Vendor Document Verification</h2>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Vendors List */}
        <div>
          <h3 className="text-lg font-medium text-white mb-4">Pending Verification</h3>
          {vendors.length === 0 ? (
            <p className="text-gray-400">No vendors pending verification</p>
          ) : (
            <div className="space-y-3">
              {vendors.map(vendor => (
                <div key={vendor.id} className="border border-slate-700 rounded-lg p-4 bg-slate-700/50 hover:bg-slate-700 transition-colors">
                  <div className="flex justify-between items-center">
                    <div>
                      <h4 className="font-medium text-white">{vendor.name}</h4>
                      <p className="text-sm text-gray-300">{vendor.company}</p>
                      <p className="text-sm text-gray-400">Risk: {vendor.risk_level}</p>
                      <p className="text-sm text-gray-400">Status: {vendor.document_status}</p>
                    </div>
                    <button
                      onClick={() => setSelectedVendor(vendor)}
                      className="bg-blue-600 text-white px-4 py-1 rounded text-sm hover:bg-blue-700 transition-colors"
                    >
                      Review
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Selected Vendor Details */}
        <div>
          {selectedVendor ? (
            <div className="border border-slate-700 rounded-lg p-4 bg-slate-700/30">
              <h3 className="text-lg font-medium text-white mb-4">Document Review</h3>
              
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-medium text-gray-300">Company Details</h4>
                  <p className="text-white">{selectedVendor.company}</p>
                  <p className="text-sm text-gray-400">Reg: {selectedVendor.registration_number}</p>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-gray-300 mb-2">Submitted Documents</h4>
                  <div className="space-y-2">
                    {/* Mock Documents List */}
                    {['Certificate of Incorporation', 'Tax Registration', 'Bank Statement'].map((doc, idx) => (
                      <div key={idx} className="flex justify-between items-center p-2 bg-slate-800 rounded border border-slate-600">
                        <span className="text-sm text-gray-300">{doc}</span>
                        <div className="flex gap-2">
                          <button className="text-blue-400 text-sm hover:text-blue-300">View</button>
                          <button 
                            onClick={() => handleVerifyDocument(selectedVendor.id, doc)}
                            className="text-green-400 text-sm hover:text-green-300"
                          >
                            Approve
                          </button>
                          <button className="text-red-400 text-sm hover:text-red-300">Reject</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-700">
                  <button
                    onClick={() => handleVerifyDocument(selectedVendor.id, 'all')}
                    className="w-full bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition-colors"
                  >
                    Approve All Documents
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center border-2 border-dashed border-slate-700 rounded-lg p-8 text-gray-500">
              Select a vendor to review documents
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VerificationDashboard;

