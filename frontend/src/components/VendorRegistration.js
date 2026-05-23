import React, { useState, useEffect } from 'react';
import { vendorAPI, pakistanAPI } from '../services/api';
import CameraInput from './CameraInput';

const VendorRegistration = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '', // New field for secure access
    company: '',
    category: 'logistics',
    country: 'Pakistan',
    kyc_status: false,
    years_in_business: 0,
    employee_count: 0,
    annual_revenue: 0,
    previous_breaches: 0,
    certifications: {},
    // Pakistan-specific fields
    vendor_ntn: '',
    city: '',
    sector: ''
  });

  const [files, setFiles] = useState({
    selfie: null,
    cnic: null,
    license: null,
    tax_certificate: null
  });
  
  const [pakistaniCities, setPakistaniCities] = useState([]);
  const [pakistaniSectors, setPakistaniSectors] = useState([]);
  const [showCamera, setShowCamera] = useState(false);
  
  useEffect(() => {
    loadPakistaniData();
  }, []);
  
  const loadPakistaniData = async () => {
    try {
      const [citiesRes, sectorsRes] = await Promise.all([
        pakistanAPI.getCities(),
        pakistanAPI.getSectors()
      ]);
      setPakistaniCities(citiesRes.data.cities || []);
      setPakistaniSectors(sectorsRes.data.sectors || []);
    } catch (err) {
      console.error('Error loading Pakistani data:', err);
    }
  };
  
  
  
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleFileChange = (e, type) => {
    if (e.target.files[0]) {
      setFiles(prev => ({ ...prev, [type]: e.target.files[0] }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);

    try {
      // 1. Register Vendor
      // Add a flag to indicate documents are being uploaded immediately
      const dataToSend = { ...formData };
      if (files.selfie || files.cnic) {
          dataToSend.documents_uploaded = true; 
      }

      const response = await vendorAPI.register(dataToSend);
      const newVendorId = response.data.vendor_id;
      
      // 2. Upload Documents if any
      const uploadPromises = [];
      if (files.selfie) uploadPromises.push(vendorAPI.uploadDocument(newVendorId, 'selfie', files.selfie));
      if (files.cnic) uploadPromises.push(vendorAPI.uploadDocument(newVendorId, 'cnic', files.cnic));
      if (files.license) uploadPromises.push(vendorAPI.uploadDocument(newVendorId, 'license', files.license));
      if (files.tax_certificate) uploadPromises.push(vendorAPI.uploadDocument(newVendorId, 'tax_certificate', files.tax_certificate));

      if (uploadPromises.length > 0) {
          await Promise.all(uploadPromises);
      }

      setResult(response.data);
      // Reset form on success
      setFormData({
        name: '',
        email: '',
        company: '',
        category: 'logistics',
        country: 'Pakistan',
        kyc_status: false,
        years_in_business: 0,
        employee_count: 0,
        annual_revenue: 0,
        previous_breaches: 0,
        certifications: {},
        vendor_ntn: '',
        city: '',
        sector: '',
        password: ''
      });
      setFiles({ selfie: null, cnic: null, license: null, tax_certificate: null });

    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || 'Registration failed. Please check your inputs.');
    } finally {
      setLoading(false);
    }
  };

  const StatusIcon = ({ kind, className }) => {
    const common = { className, viewBox: '0 0 24 24', fill: 'none', xmlns: 'http://www.w3.org/2000/svg' };
    if (kind === 'success') {
      return (
        <svg {...common}>
          <path d="M12 2.8l7 3.6v6.6c0 4.6-3 7.9-7 9.2-4-1.3-7-4.6-7-9.2V6.4l7-3.6Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M9.2 12.1l1.8 1.8 3.9-4.1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    }
    if (kind === 'camera') {
      return (
        <svg {...common}>
          <path d="M8.5 7.5 10 6h4l1.5 1.5H19A2 2 0 0 1 21 9.5v8A2 2 0 0 1 19 19.5H5A2 2 0 0 1 3 17.5v-8A2 2 0 0 1 5 7.5h3.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      );
    }
    return null;
  };

  return (
    <div className="bg-slate-900 rounded-lg p-6 border border-slate-800">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-semibold text-white tracking-tight">Vendor Registration</h2>
          <p className="text-sm text-gray-400 mt-1">
            Create your vendor account and optionally upload verification documents.
          </p>
        </div>
        <div className="h-10 w-10 rounded-lg bg-blue-600/10 border border-blue-500/20 flex items-center justify-center text-blue-300">
          <StatusIcon kind="success" className="h-6 w-6" />
        </div>
      </div>
      
      {error && (
        <div className="mb-4 p-3 bg-red-900/20 border border-red-900/60 text-red-200 rounded-md text-sm">
          {error}
        </div>
      )}
      
      {result && (
        <div className="mb-4 p-4 bg-emerald-900/20 border border-emerald-900/60 text-emerald-100 rounded-md">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-white">Registration successful</div>
              <div className="text-sm text-gray-200 mt-1">Save your Vendor ID to access your dashboard.</div>
            </div>
            <div className="h-9 w-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-300">
              <StatusIcon kind="success" className="h-5 w-5" />
            </div>
          </div>
          <div className="bg-slate-950 p-3 rounded-md mt-4 border border-slate-800">
            <p className="text-xs text-gray-400 uppercase tracking-wide">Vendor ID</p>
            <p className="text-xl font-semibold text-white mt-1">{result.vendor_id}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 text-sm">
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">Risk Score</p>
                <p className="text-sm font-medium text-white mt-1">{result.risk_score ? result.risk_score.toFixed(3) : 'N/A'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wide">Risk Level</p>
                <p className="text-sm font-medium text-white mt-1">{result.risk_level}</p>
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              localStorage.setItem('vendorId', result.vendor_id);
              window.location.reload();
            }}
            className="mt-4 bg-blue-600/90 text-white px-4 py-2.5 rounded-md hover:bg-blue-600 text-sm font-medium transition-colors duration-200"
          >
            Go to My Dashboard
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wide">Vendor Name *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              className="mt-1 block w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-white focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wide">Email *</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              className="mt-1 block w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-white focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wide">Create Password *</label>
          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            required
            placeholder="Create a secure password for your dashboard"
            className="mt-1 block w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-white placeholder-gray-500 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wide">Company</label>
            <input
              type="text"
              name="company"
              value={formData.company}
              onChange={handleChange}
              className="mt-1 block w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-white focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wide">Category</label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="mt-1 block w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-white focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="logistics">Logistics</option>
              <option value="it">IT Services</option>
              <option value="healthcare">Healthcare</option>
              <option value="manufacturing">Manufacturing</option>
              <option value="finance">Finance</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wide">Years in Business</label>
            <input
              type="number"
              name="years_in_business"
              value={formData.years_in_business}
              onChange={handleChange}
              min="0"
              className="mt-1 block w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-white focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wide">Employee Count</label>
            <input
              type="number"
              name="employee_count"
              value={formData.employee_count}
              onChange={handleChange}
              min="0"
              className="mt-1 block w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-white focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wide">Annual Revenue ($)</label>
            <input
              type="number"
              name="annual_revenue"
              value={formData.annual_revenue}
              onChange={handleChange}
              min="0"
              step="1000"
              className="mt-1 block w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-white focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wide">Previous Security Breaches</label>
            <input
              type="number"
              name="previous_breaches"
              value={formData.previous_breaches}
              onChange={handleChange}
              min="0"
              className="mt-1 block w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-white focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Pakistan-Specific Fields */}
        <div className="border-t border-slate-800 pt-4 mt-4">
          <h3 className="text-sm font-semibold mb-4 text-white">Pakistan-Specific Information</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wide">Country</label>
              <input
                type="text"
                name="country"
                value={formData.country}
                onChange={handleChange}
                className="mt-1 block w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-white focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wide">City (Pakistan)</label>
              <div className="relative">
                  <input 
                      list="city-options" 
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      placeholder="Search or Select City"
                      className="mt-1 block w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-white focus:ring-blue-500 focus:border-blue-500 placeholder-gray-500"
                  />
                  <datalist id="city-options">
                    {pakistaniCities.map(city => (
                      <option key={city} value={city} />
                    ))}
                  </datalist>
              </div>
            </div>
            
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wide">Sector (Pakistan)</label>
              <div className="relative">
                  <input 
                      list="sector-options" 
                      name="sector"
                      value={formData.sector}
                      onChange={handleChange}
                      placeholder="Search or Select Sector"
                      className="mt-1 block w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-white focus:ring-blue-500 focus:border-blue-500 placeholder-gray-500"
                  />
                  <datalist id="sector-options">
                    {pakistaniSectors.map(sector => (
                      <option key={sector} value={sector} />
                    ))}
                  </datalist>
              </div>
            </div>
          </div>
          
          {/* NTN Field */}
          <div className="mb-4">
            <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wide">NTN (National Tax Number)</label>
            <input
              type="text"
              name="vendor_ntn"
              value={formData.vendor_ntn}
              onChange={handleChange}
              placeholder="e.g., 1234567-1"
              className="mt-1 block w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-white focus:ring-blue-500 focus:border-blue-500 placeholder-gray-500"
            />
          </div>
        </div>

        {/* Document Upload Section (Combined) */}
        <div className="border-t border-slate-800 pt-4 mt-4">
          <h3 className="text-sm font-semibold mb-2 text-white">Upload Verification Documents</h3>
          <p className="text-sm text-gray-400 mb-4">
            Upload your documents now to speed up verification. (Optional - can be done later)
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wide mb-2">Selfie (Live Capture Only) *</label>
              
              {!showCamera && !files.selfie ? (
                  <button
                    type="button"
                    onClick={() => setShowCamera(true)}
                    className="w-full border border-dashed border-slate-700 rounded-md p-6 flex flex-col items-center justify-center text-gray-400 hover:border-blue-500 hover:text-blue-300 transition-colors bg-slate-950"
                  >
                    <span className="h-10 w-10 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-200 mb-3">
                      <StatusIcon kind="camera" className="h-6 w-6" />
                    </span>
                    <span className="text-sm font-medium">Open Camera</span>
                  </button>
              ) : showCamera ? (
                  <CameraInput 
                    onCapture={(file) => {
                        setFiles(prev => ({ ...prev, selfie: file }));
                        setShowCamera(false);
                    }}
                    onCancel={() => setShowCamera(false)}
                  />
              ) : (
                  <div className="bg-emerald-900/20 border border-emerald-900/60 rounded-md p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <span className="h-9 w-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-300">
                          <StatusIcon kind="success" className="h-5 w-5" />
                        </span>
                        <div>
                            <p className="text-emerald-200 font-medium text-sm">Live selfie captured</p>
                            <p className="text-xs text-gray-400">{files.selfie.name}</p>
                        </div>
                    </div>
                    <button 
                        type="button"
                        onClick={() => setFiles(prev => ({ ...prev, selfie: null }))}
                        className="text-red-300 hover:text-red-200 text-sm underline"
                    >
                        Retake
                    </button>
                  </div>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wide mb-2">CNIC Front (JPG/PNG)</label>
              <input
                type="file"
                accept=".jpg,.jpeg,.png"
                onChange={(e) => handleFileChange(e, 'cnic')}
                className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-900/30 file:text-blue-400 hover:file:bg-blue-800/50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wide mb-2">Business License (Optional)</label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => handleFileChange(e, 'license')}
                className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-900/30 file:text-blue-400 hover:file:bg-blue-800/50"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-300 uppercase tracking-wide mb-2">Tax Certificate (Optional)</label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => handleFileChange(e, 'tax_certificate')}
                className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-900/30 file:text-blue-400 hover:file:bg-blue-800/50"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end space-x-3 pt-6 border-t border-slate-800">
          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600/90 text-white px-6 py-2.5 rounded-md hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-slate-900 disabled:opacity-50 font-medium text-sm transition-colors duration-200"
          >
            {loading ? 'Processing...' : 'Register & Upload'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default VendorRegistration;
