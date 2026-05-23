import React, { useEffect, useState } from 'react';

const AdminDeliverables = () => {
  const [activeTab, setActiveTab] = useState('deliverables'); // 'deliverables' or 'scan_reports'
  const [deliverables, setDeliverables] = useState([]);
  const [scanReports, setScanReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const [vendors, setVendors] = useState([]); // To help with scan report upload

  const getToken = () => localStorage.getItem('token');

  const handleAuthError = (text) => {
    const msg = String(text || '');
    if (msg.includes('Token has expired') || msg.includes('token has expired')) {
      localStorage.clear();
      window.location.reload();
      return true;
    }
    return false;
  };

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      // Load deliverables
      const res = await fetch('http://localhost:5000/api/admin/deliverables', {
        headers: { Authorization: `Bearer ${getToken()}` }
      });
      if (!res.ok) {
        const text = await res.text();
        if (handleAuthError(text)) return;
        throw new Error(text);
      }
      const data = await res.json();
      setDeliverables(data || []);

      // Load scan reports
      const scanRes = await fetch('http://localhost:5000/api/admin/scan_reports', {
        headers: { Authorization: `Bearer ${getToken()}` }
      });
      if (scanRes.ok) {
        const scanData = await scanRes.json();
        setScanReports(scanData || []);
      }

      // Load vendors for dropdown
      const vendorRes = await fetch('http://localhost:5000/api/vendors', {
        headers: { Authorization: `Bearer ${getToken()}` }
      });
      if (vendorRes.ok) {
        const vendorData = await vendorRes.json();
        setVendors(vendorData || []);
      }

    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadScanReport = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const formData = new FormData(e.target);
      const res = await fetch('http://localhost:5000/api/admin/scan_reports/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${getToken()}` },
        body: formData
      });
      if (!res.ok) {
        const text = await res.text();
        if (handleAuthError(text)) return;
        throw new Error(text);
      }
      e.target.reset();
      await loadData();
    } catch (err) {
      setError(`Upload failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteScanReport = async (id) => {
    if (!window.confirm('Delete this scan report?')) return;
    setSaving(true);
    try {
      const res = await fetch(`http://localhost:5000/api/admin/scan_reports/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${getToken()}` }
      });
      if (!res.ok) throw new Error(await res.text());
      await loadData();
    } catch (err) {
      setError(`Delete failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const downloadScanReport = async (reportId) => {
    try {
      const res = await fetch(`http://localhost:5000/api/admin/scan_reports/download/${reportId}`, {
        headers: { Authorization: `Bearer ${getToken()}` }
      });
      if (!res.ok) throw new Error(await res.text());
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `scan_report_${reportId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      setError(`Download failed: ${err.message}`);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const downloadAsset = async (deliverableId, kind) => {
    try {
      const res = await fetch(`http://localhost:5000/api/admin/deliverables/${deliverableId}/download/${kind}`, {
        headers: { Authorization: `Bearer ${getToken()}` }
      });
      if (!res.ok) {
        const text = await res.text();
        if (handleAuthError(text)) return;
        throw new Error(text);
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(`Download failed: ${err.message}`);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!selected) return;

    setSaving(true);
    setError('');
    try {
      const formData = new FormData(e.target);
      const res = await fetch(`http://localhost:5000/api/admin/deliverables/${selected.id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${getToken()}` },
        body: formData
      });
      if (!res.ok) {
        const text = await res.text();
        if (handleAuthError(text)) return;
        throw new Error(text);
      }
      setSelected(null);
      await loadData();
    } catch (err) {
      setError(`Update failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (d) => {
    if (!d) return;
    const ok = window.confirm(`Delete deliverable "${d.title}" (ID: ${d.id})?`);
    if (!ok) return;

    setSaving(true);
    setError('');
    try {
      const res = await fetch(`http://localhost:5000/api/admin/deliverables/${d.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${getToken()}` }
      });
      if (!res.ok) {
        const text = await res.text();
        if (handleAuthError(text)) return;
        throw new Error(text);
      }
      if (selected && selected.id === d.id) setSelected(null);
      await loadData();
    } catch (err) {
      setError(`Delete failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-white p-6">Loading deliverables...</div>;

  return (
    <div className="space-y-6">
      <div className="flex gap-4 mb-2">
        <button
          onClick={() => setActiveTab('deliverables')}
          className={`px-4 py-2 rounded-t-lg font-medium transition-colors ${
            activeTab === 'deliverables' ? 'bg-slate-800 text-blue-400 border-b-2 border-blue-400' : 'bg-slate-900 text-gray-400 hover:text-white'
          }`}
        >
          Vendor Deliverables
        </button>
        <button
          onClick={() => setActiveTab('scan_reports')}
          className={`px-4 py-2 rounded-t-lg font-medium transition-colors ${
            activeTab === 'scan_reports' ? 'bg-slate-800 text-blue-400 border-b-2 border-blue-400' : 'bg-slate-900 text-gray-400 hover:text-white'
          }`}
        >
          Scan Reports
        </button>
      </div>

      {activeTab === 'deliverables' ? (
        <div className="bg-slate-800 p-6 rounded-lg border border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-semibold text-white">Vendor Deliverables</h2>
            <button onClick={loadData} className="bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded">
              Refresh
            </button>
          </div>

          {error && <div className="bg-red-900/50 text-red-200 p-3 rounded mb-4 text-sm">{error}</div>}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-300">
              <thead className="bg-slate-900 text-gray-200 uppercase font-medium">
                <tr>
                  <th className="p-3">Vendor</th>
                  <th className="p-3">Title</th>
                  <th className="p-3">Order</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Submitted</th>
                  <th className="p-3">Assets</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {deliverables.length === 0 ? (
                  <tr>
                    <td className="p-4 text-gray-400" colSpan={7}>No deliverables found.</td>
                  </tr>
                ) : (
                  deliverables.map(d => (
                    <tr key={d.id} className="hover:bg-slate-700/40">
                      <td className="p-3 font-medium text-white">{d.vendor_name} (#{d.vendor_id})</td>
                      <td className="p-3">{d.title}</td>
                      <td className="p-3 text-gray-400">{d.order_id}</td>
                      <td className="p-3">
                        <span className={`px-2 py-1 rounded text-xs font-bold ${
                          d.status === 'Approved' ? 'bg-green-900 text-green-300' :
                          d.status === 'Revision Required' ? 'bg-red-900 text-red-300' :
                          'bg-blue-900 text-blue-300'
                        }`}>
                          {d.status}
                        </span>
                      </td>
                      <td className="p-3 text-gray-400">{d.submission_date || 'N/A'}</td>
                      <td className="p-3">
                        <div className="flex gap-2">
                          <button
                            disabled={!d.file_path}
                            onClick={() => downloadAsset(d.id, 'file')}
                            className="text-xs bg-slate-700 hover:bg-slate-600 disabled:opacity-40 text-white px-2 py-1 rounded border border-slate-600"
                          >
                            File
                          </button>
                          <button
                            disabled={!d.picture_path}
                            onClick={() => downloadAsset(d.id, 'picture')}
                            className="text-xs bg-slate-700 hover:bg-slate-600 disabled:opacity-40 text-white px-2 py-1 rounded border border-slate-600"
                          >
                            Picture
                          </button>
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="flex gap-2">
                          <button
                            onClick={() => setSelected(d)}
                            className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded font-medium"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(d)}
                            className="text-xs bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded font-medium"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Upload Form */}
          <div className="bg-slate-800 p-6 rounded-lg border border-slate-700">
            <h3 className="text-xl font-semibold text-white mb-4">Upload New Scan Report</h3>
            <form onSubmit={handleUploadScanReport} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-400 px-1">Vendor</label>
                <select name="vendor_id" required className="bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white">
                  <option value="">Select Vendor</option>
                  {vendors.map(v => (
                    <option key={v.id} value={v.id}>{v.name} (#{v.id})</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-400 px-1">Product ID</label>
                <input name="product_id" required placeholder="e.g. PROD-001" className="bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-400 px-1">Report Name</label>
                <input name="report_name" required placeholder="e.g. Security Scan Q2" className="bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white" />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs text-gray-400 px-1">Risk Score (0-100)</label>
                <input name="extracted_risk_score" type="number" step="0.1" min="0" max="100" placeholder="Optional (auto-extract from report if empty)" className="bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white" />
              </div>
              <div className="md:col-span-2 flex flex-col gap-1">
                <label className="text-xs text-gray-400 px-1">Report File (PDF, DOCX, TXT)</label>
                <input type="file" name="file" required accept=".pdf,.docx,.doc,.txt" className="bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-blue-600 file:text-white" />
              </div>
              <div className="md:col-span-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded font-medium disabled:opacity-50"
                >
                  {saving ? 'Uploading...' : 'Upload & Recalculate Risk'}
                </button>
              </div>
            </form>
          </div>

          {/* Reports List */}
          <div className="bg-slate-800 p-6 rounded-lg border border-slate-700">
            <h3 className="text-xl font-semibold text-white mb-4">Uploaded Scan Reports</h3>
            {error && <div className="bg-red-900/50 text-red-200 p-3 rounded mb-4 text-sm">{error}</div>}
            
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-300">
                <thead className="bg-slate-900 text-gray-200 uppercase font-medium">
                  <tr>
                    <th className="p-3">Vendor</th>
                    <th className="p-3">Product</th>
                    <th className="p-3">Report Name</th>
                    <th className="p-3">Risk Score</th>
                    <th className="p-3">Uploaded By</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700">
                  {scanReports.length === 0 ? (
                    <tr>
                      <td className="p-4 text-gray-400" colSpan={7}>No scan reports found.</td>
                    </tr>
                  ) : (
                    scanReports.map(r => (
                      <tr key={r.id} className="hover:bg-slate-700/40">
                        <td className="p-3 font-medium text-white">{r.vendor_name}</td>
                        <td className="p-3">{r.product_id}</td>
                        <td className="p-3">{r.report_name}</td>
                        <td className="p-3">
                          <span className={`px-2 py-1 rounded text-xs font-bold ${
                            r.extracted_risk_score > 70 ? 'bg-red-900 text-red-300' :
                            r.extracted_risk_score > 40 ? 'bg-yellow-900 text-yellow-300' :
                            'bg-green-900 text-green-300'
                          }`}>
                            {r.extracted_risk_score}
                          </span>
                        </td>
                        <td className="p-3 text-gray-400">{r.uploaded_by}</td>
                        <td className="p-3 text-gray-400">{new Date(r.created_at).toLocaleDateString()}</td>
                        <td className="p-3">
                          <div className="flex gap-2">
                            <button
                              onClick={() => downloadScanReport(r.id)}
                              className="text-xs bg-slate-700 hover:bg-slate-600 text-white px-2 py-1 rounded border border-slate-600"
                            >
                              Download
                            </button>
                            <button
                              onClick={() => handleDeleteScanReport(r.id)}
                              className="text-xs bg-red-600 hover:bg-red-700 text-white px-2 py-1 rounded"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {selected && (
        <div className="bg-slate-800 p-6 rounded-lg border border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-white">Edit Deliverable (ID: {selected.id})</h3>
            <button onClick={() => setSelected(null)} className="text-gray-300 hover:text-white">Close</button>
          </div>

          <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2 text-sm text-gray-300">
              Vendor: <span className="text-white font-medium">{selected.vendor_name}</span> (#{selected.vendor_id})
            </div>

            <input
              name="title"
              defaultValue={selected.title || ''}
              placeholder="Title"
              className="bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white"
            />
            <input
              name="order_id"
              defaultValue={selected.order_id || ''}
              placeholder="Order ID"
              className="bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white"
            />

            <select
              name="status"
              defaultValue={selected.status || 'Submitted'}
              className="bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white"
            >
              <option value="Submitted">Submitted</option>
              <option value="Approved">Approved</option>
              <option value="Revision Required">Revision Required</option>
            </select>

            <div className="text-sm text-gray-400 flex items-center">
              Submitted: {selected.submission_date || 'N/A'}
            </div>

            <textarea
              name="general_info"
              defaultValue={selected.general_info || ''}
              placeholder="General info"
              rows={4}
              className="bg-slate-900 border border-slate-700 rounded px-3 py-2 text-white md:col-span-2"
            />

            <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="text-xs text-gray-300 mb-2">Replace file (optional)</div>
                <input type="file" name="file" className="text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-blue-600 file:text-white" />
              </div>
              <div>
                <div className="text-xs text-gray-300 mb-2">Replace picture (optional)</div>
                <input type="file" name="picture" accept="image/png,image/jpeg" className="text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-slate-600 file:text-white" />
              </div>
            </div>

            <div className="md:col-span-2 flex gap-3">
              <button
                type="submit"
                disabled={saving}
                className="bg-green-600 hover:bg-green-700 text-white px-5 py-2 rounded font-medium disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleDelete(selected)}
                className="bg-red-600 hover:bg-red-700 text-white px-5 py-2 rounded font-medium disabled:opacity-50"
              >
                Delete
              </button>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="bg-slate-700 hover:bg-slate-600 text-white px-5 py-2 rounded font-medium"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminDeliverables;
