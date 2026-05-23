import React, { useState, useEffect } from 'react';
import { vendorAPI } from '../services/api';
import CameraCapture from './CameraCapture';

const VendorDocuments = () => {
  const [vendorId, setVendorId] = useState(localStorage.getItem('vendorId'));
  const [vendorData, setVendorData] = useState(null);
  const [showCamera, setShowCamera] = useState(false);
  
  const [selectedFiles, setSelectedFiles] = useState({
    selfie: null,
    cnic: null,
    license: null,
    tax_certificate: null
  });
  
  const [uploadStatus, setUploadStatus] = useState({
    selfie: 'pending', // pending, uploading, success, error
    cnic: 'pending',
    license: 'pending',
    tax_certificate: 'pending'
  });

  const [globalStatus, setGlobalStatus] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (vendorId) {
      loadVendorData();
    }
  }, [vendorId]);

  const loadVendorData = async () => {
    try {
      const response = await vendorAPI.getById(vendorId);
      setVendorData(response.data);
      // If documents already uploaded, update status
      if (response.data.document_paths) {
        setUploadStatus(prev => ({
          ...prev,
          selfie: response.data.document_paths.selfie ? 'success' : 'pending',
          cnic: response.data.document_paths.cnic ? 'success' : 'pending',
          license: response.data.document_paths.license ? 'success' : 'pending',
          tax_certificate: response.data.document_paths.tax_certificate ? 'success' : 'pending'
        }));
      }
    } catch (error) {
      console.error('Error loading vendor data:', error);
    }
  };

  const handleFileSelect = (type, file) => {
    setSelectedFiles(prev => ({
      ...prev,
      [type]: file
    }));
    // Reset status for this file if re-selected
    setUploadStatus(prev => ({
      ...prev,
      [type]: 'pending'
    }));
  };

  const handleSubmit = async () => {
    if (!vendorId) {
      alert('Vendor ID missing');
      return;
    }

    // Validation
    // Check if files are selected OR if they are already uploaded (success status)
    const hasSelfie = selectedFiles.selfie || uploadStatus.selfie === 'success';
    const hasCNIC = selectedFiles.cnic || uploadStatus.cnic === 'success';

    if (!hasSelfie || !hasCNIC) {
      setGlobalStatus('⚠️ Please upload both Selfie and CNIC before submitting.');
      return;
    }

    setIsSubmitting(true);
    setGlobalStatus('Uploading documents...');

    // Only upload files that are selected and not already uploaded (unless re-selected)
    const filesToUpload = Object.entries(selectedFiles).filter(([_, file]) => file !== null);

    if (filesToUpload.length === 0) {
      setGlobalStatus('✅ All required documents are already uploaded.');
      setIsSubmitting(false);
      return;
    }

    for (const [type, file] of filesToUpload) {
      // Update status to uploading
      setUploadStatus(prev => ({ ...prev, [type]: 'uploading' }));

      try {
        await vendorAPI.uploadDocument(vendorId, type, file);
        setUploadStatus(prev => ({ ...prev, [type]: 'success' }));
        // Clear the selected file from state to prevent re-upload
        setSelectedFiles(prev => ({ ...prev, [type]: null }));
      } catch (error) {
        console.error(`Error uploading ${type}:`, error);
        setUploadStatus(prev => ({ ...prev, [type]: 'error' }));
        setGlobalStatus(`❌ Failed to upload ${type}. Please try again.`);
        setIsSubmitting(false);
        return; // Stop on first error
      }
    }

    setGlobalStatus('✅ All documents submitted successfully! Admin will verify shortly.');
    setIsSubmitting(false);
    loadVendorData();
  };

  if (!vendorId) {
    return (
      <div className="bg-slate-800 shadow rounded-lg p-6 border border-slate-700">
        <h2 className="text-xl font-semibold mb-4 text-white">My Documents</h2>
        <p className="text-gray-300">
          Please set your Vendor ID in the Dashboard to upload documents.
        </p>
      </div>
    );
  }

  return (
    <div className="p-6">
      {showCamera && (
        <CameraCapture 
            onCapture={(file) => {
                handleFileSelect('selfie', file);
                setShowCamera(false);
            }}
            onCancel={() => setShowCamera(false)}
        />
      )}

      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-white">My Documents</h2>
        <div className="bg-blue-900/30 px-4 py-2 rounded-lg border border-blue-800/30">
          <p className="text-xs text-gray-300">Vendor ID</p>
          <p className="text-lg font-bold text-blue-400">{vendorId}</p>
        </div>
      </div>

      {/* Document Status */}
      {vendorData && (
        <div className="bg-slate-800 shadow rounded-lg p-6 mb-6 border border-slate-700">
          <h3 className="text-lg font-semibold mb-4 text-white">Verification Status</h3>
          <div className="flex items-center justify-between">
            <span className="text-gray-300">Status:</span>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
              vendorData.document_status === 'verified' ? 'bg-green-900/30 text-green-400' :
              vendorData.document_status === 'pending' ? 'bg-yellow-900/30 text-yellow-400' :
              vendorData.document_status === 'rejected' ? 'bg-red-900/30 text-red-400' :
              'bg-slate-700 text-gray-300'
            }`}>
              {vendorData.document_status || 'Not Submitted'}
            </span>
          </div>
        </div>
      )}

      {/* Upload Section */}
      <div className="bg-slate-800 shadow rounded-lg p-6 border border-slate-700">
        <h3 className="text-lg font-semibold mb-4 text-white">Upload Verification Documents</h3>
        
        {globalStatus && (
          <div className={`mb-4 p-3 rounded ${
            globalStatus.includes('✅') ? 'bg-green-900/30 text-green-400 border border-green-800/30' : 
            globalStatus.includes('⚠️') ? 'bg-yellow-900/30 text-yellow-400 border border-yellow-800/30' :
            'bg-red-900/30 text-red-400 border border-red-800/30'
          }`}>
            {globalStatus}
          </div>
        )}

        <div className="space-y-6">
          {/* Selfie Upload */}
          <div className="border-b border-slate-700 pb-4">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              1. Live Selfie Capture *
            </label>
            <div className="flex flex-col space-y-3">
              <div className="flex items-center space-x-4">
                 {/* Only allow Camera Capture for Selfie */}
                 <button
                  onClick={() => setShowCamera(true)}
                  disabled={isSubmitting || uploadStatus.selfie === 'success'}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm px-6 py-3 rounded flex items-center gap-2 transition-colors disabled:opacity-50 font-medium"
                >
                   <span className="text-lg">📸</span> 
                   {uploadStatus.selfie === 'success' ? 'Selfie Verified' : 'Start Camera & Capture'}
                </button>
                
                {uploadStatus.selfie === 'success' && <span className="text-green-400 font-medium whitespace-nowrap">✅ Captured</span>}
                {uploadStatus.selfie === 'uploading' && <span className="text-blue-400 font-medium whitespace-nowrap">⏳ Uploading...</span>}
              </div>
              
              {selectedFiles.selfie && uploadStatus.selfie !== 'success' && (
                  <div className="flex items-center gap-3 bg-slate-900/50 p-2 rounded w-fit border border-slate-600">
                    <span className="text-indigo-400 text-sm italic">Live selfie captured!</span>
                    <button onClick={() => setShowCamera(true)} className="text-xs text-gray-400 hover:text-white underline">Retake</button>
                  </div>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-2">Strict Policy: Only live camera captures are accepted for identity verification.</p>
          </div>

          {/* CNIC Upload */}
          <div className="border-b border-slate-700 pb-4">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              2. Upload CNIC (Front) *
            </label>
            <div className="flex items-center space-x-4">
              <input
                type="file"
                accept=".jpg,.jpeg,.png"
                onChange={(e) => handleFileSelect('cnic', e.target.files[0])}
                disabled={isSubmitting}
                className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-900/30 file:text-blue-400 hover:file:bg-blue-800/50 disabled:opacity-50 transition-colors"
              />
              {uploadStatus.cnic === 'success' && <span className="text-green-400 font-medium">✅ Uploaded</span>}
              {uploadStatus.cnic === 'uploading' && <span className="text-blue-400 font-medium">⏳ Uploading...</span>}
            </div>
            <p className="text-xs text-gray-500 mt-1">Accepted formats: JPG, PNG. Ensure text is readable.</p>
          </div>

          {/* Business License */}
          <div className="border-b border-slate-700 pb-4">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              3. Business License/Certificate (Optional)
            </label>
            <div className="flex items-center space-x-4">
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => handleFileSelect('license', e.target.files[0])}
                disabled={isSubmitting}
                className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-900/30 file:text-blue-400 hover:file:bg-blue-800/50 disabled:opacity-50 transition-colors"
              />
              {uploadStatus.license === 'success' && <span className="text-green-400 font-medium">✅ Uploaded</span>}
              {uploadStatus.license === 'uploading' && <span className="text-blue-400 font-medium">⏳ Uploading...</span>}
            </div>
          </div>

          {/* Tax Certificate */}
          <div className="border-b border-slate-700 pb-4">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              4. Tax Registration Certificate (Optional)
            </label>
            <div className="flex items-center space-x-4">
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => handleFileSelect('tax_certificate', e.target.files[0])}
                disabled={isSubmitting}
                className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-900/30 file:text-blue-400 hover:file:bg-blue-800/50 disabled:opacity-50 transition-colors"
              />
              {uploadStatus.tax_certificate === 'success' && <span className="text-green-400 font-medium">✅ Uploaded</span>}
              {uploadStatus.tax_certificate === 'uploading' && <span className="text-blue-400 font-medium">⏳ Uploading...</span>}
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-4">
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="w-full bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-lg shadow-lg"
            >
              {isSubmitting ? 'Submitting Documents...' : 'Submit Documents for Verification'}
            </button>
            <p className="text-center text-xs text-gray-500 mt-2">
              By clicking submit, you confirm that the uploaded documents are authentic and valid.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VendorDocuments;