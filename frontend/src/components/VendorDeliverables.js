import React, { useState, useEffect } from 'react';

const VendorDeliverables = ({ token }) => {
  const [deliverables, setDeliverables] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadData = () => {
    if (!token) {
        setError("No token provided");
        setLoading(false);
        return;
    }

    fetch('http://localhost:5000/api/vendor/deliverables', {
        headers: { Authorization: `Bearer ${token}` }
    })
    .then(async res => {
        if (!res.ok) throw new Error(await res.text());
        return res.json();
    })
    .then(data => {
        setDeliverables(data);
        setLoading(false);
    })
    .catch(err => {
        setError(err.message);
        setLoading(false);
    });
  };

  useEffect(loadData, [token]);

  const downloadAsset = async (deliverableId, kind) => {
      try {
          const res = await fetch(`http://localhost:5000/api/vendor/deliverables/${deliverableId}/download/${kind}`, {
              headers: { Authorization: `Bearer ${token}` }
          });
          if (!res.ok) throw new Error(await res.text());
          const blob = await res.blob();
          const url = window.URL.createObjectURL(blob);
          window.open(url, '_blank', 'noopener,noreferrer');
      } catch (err) {
          setError(`Download failed: ${err.message}`);
      }
  };

  const handleUpload = async (e) => {
      e.preventDefault();
      const formData = new FormData(e.target);
      setUploading(true);
      setError('');
      
      try {
          const res = await fetch('http://localhost:5000/api/vendor/deliverables/upload', {
              method: 'POST',
              headers: { Authorization: `Bearer ${token}` },
              body: formData
          });
          if (!res.ok) throw new Error(await res.text());
          e.target.reset();
          loadData();
      } catch (err) {
          setError(`Upload failed: ${err.message}`);
      } finally {
          setUploading(false);
      }
  };

  const handleUpdate = async (e) => {
      e.preventDefault();
      if (!selected) return;
      const formData = new FormData(e.target);
      setSaving(true);
      setError('');
      try {
          const res = await fetch(`http://localhost:5000/api/vendor/deliverables/${selected.id}`, {
              method: 'PUT',
              headers: { Authorization: `Bearer ${token}` },
              body: formData
          });
          if (!res.ok) throw new Error(await res.text());
          setSelected(null);
          loadData();
      } catch (err) {
          setError(`Update failed: ${err.message}`);
      } finally {
          setSaving(false);
      }
  };

  const handleDelete = async (d) => {
      if (!d) return;
      const ok = window.confirm(`Delete deliverable "${d.title}"?`);
      if (!ok) return;
      setSaving(true);
      setError('');
      try {
          const res = await fetch(`http://localhost:5000/api/vendor/deliverables/${d.id}`, {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${token}` }
          });
          if (!res.ok) throw new Error(await res.text());
          if (selected && selected.id === d.id) setSelected(null);
          loadData();
      } catch (err) {
          setError(`Delete failed: ${err.message}`);
      } finally {
          setSaving(false);
      }
  };

  if (loading) return <div className="text-gray-300">Loading deliverables...</div>;

  return (
    <div className="bg-slate-900 p-6 rounded-lg border border-slate-800">
      <h3 className="text-lg font-semibold text-white mb-6 tracking-tight">Project Deliverables</h3>
      
      {error && <div className="bg-red-900/30 text-red-200 p-3 rounded-md mb-4 text-sm border border-red-900/60">{error}</div>}
      
      {/* Upload Form */}
      <form onSubmit={handleUpload} className="mb-8 bg-slate-900 p-4 rounded-md border border-slate-800">
          <h4 className="text-sm font-bold text-gray-300 mb-3 uppercase">Submit New Deliverable</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input name="title" placeholder="Deliverable Title" required className="bg-slate-950 border border-slate-800 rounded-md px-3 py-2 text-white" />
              <input name="order_id" placeholder="Linked Order ID" required className="bg-slate-950 border border-slate-800 rounded-md px-3 py-2 text-white" />
              <textarea name="general_info" placeholder="General info (required)" required rows={3} className="bg-slate-950 border border-slate-800 rounded-md px-3 py-2 text-white md:col-span-2" />
              <div className="flex flex-col gap-2 md:col-span-2">
                  <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-300 w-36">Attach file</span>
                      <input type="file" name="file" className="text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-blue-600 file:text-white" />
                  </div>
                  <div className="flex items-center gap-3">
                      <span className="text-xs text-gray-300 w-36">Upload picture</span>
                      <input type="file" name="picture" accept="image/png,image/jpeg" className="text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-slate-600 file:text-white" />
                  </div>
                  <div>
                      <button disabled={uploading} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded font-medium disabled:opacity-50">
                          {uploading ? 'Uploading...' : 'Submit'}
                      </button>
                  </div>
              </div>
          </div>
      </form>

      {/* List */}
      <div className="space-y-4">
          {deliverables.map(d => (
              <div key={d.id} className="flex items-center justify-between bg-slate-900 p-4 rounded-md border border-slate-800">
                  <div>
                      <h4 className="text-white font-bold">{d.title}</h4>
                      {d.general_info && (
                        <p className="text-xs text-gray-300 mt-1">
                          {d.general_info}
                        </p>
                      )}
                      <p className="text-xs text-gray-400">Order: {d.order_id} • Submitted: {d.submission_date}</p>
                      {(d.file_path || d.picture_path) && (
                        <div className="flex gap-2 mt-2">
                          {d.file_path && (
                            <button onClick={() => downloadAsset(d.id, 'file')} className="text-xs bg-slate-800 hover:bg-slate-900 text-gray-200 px-2 py-1 rounded border border-slate-600">
                              Open File
                            </button>
                          )}
                          {d.picture_path && (
                            <button onClick={() => downloadAsset(d.id, 'picture')} className="text-xs bg-slate-800 hover:bg-slate-900 text-gray-200 px-2 py-1 rounded border border-slate-600">
                              Open Picture
                            </button>
                          )}
                        </div>
                      )}
                  </div>
                  <div className="text-right">
                      <span className={`px-2 py-1 rounded text-xs font-bold block mb-1 ${
                          d.status === 'Approved' ? 'bg-green-900 text-green-300' :
                          d.status === 'Revision Required' ? 'bg-red-900 text-red-300' :
                          'bg-blue-900 text-blue-300'
                      }`}>
                          {d.status}
                      </span>
                      <div className="flex gap-2 justify-end mt-2">
                          <button
                              disabled={saving}
                              onClick={() => setSelected(d)}
                              className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded font-medium disabled:opacity-50"
                          >
                              Edit
                          </button>
                          <button
                              disabled={saving}
                              onClick={() => handleDelete(d)}
                              className="text-xs bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded font-medium disabled:opacity-50"
                          >
                              Delete
                          </button>
                      </div>
                  </div>
              </div>
          ))}
      </div>

      {selected && (
        <div className="mt-6 bg-slate-700/50 p-4 rounded border border-slate-600">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-bold text-gray-300 uppercase">Edit Deliverable</h4>
            <button onClick={() => setSelected(null)} className="text-gray-300 hover:text-white text-sm">Close</button>
          </div>
          <form onSubmit={handleUpdate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input name="title" defaultValue={selected.title || ''} placeholder="Deliverable Title" className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-white" />
            <input name="order_id" defaultValue={selected.order_id || ''} placeholder="Linked Order ID" className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-white" />
            <textarea name="general_info" defaultValue={selected.general_info || ''} placeholder="General info (required)" required rows={3} className="bg-slate-800 border border-slate-600 rounded px-3 py-2 text-white md:col-span-2" />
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
              <button disabled={saving} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded font-medium disabled:opacity-50">
                {saving ? 'Saving...' : 'Save'}
              </button>
              <button type="button" disabled={saving} onClick={() => handleDelete(selected)} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded font-medium disabled:opacity-50">
                Delete
              </button>
              <button type="button" onClick={() => setSelected(null)} className="bg-slate-800 hover:bg-slate-900 text-gray-200 px-4 py-2 rounded font-medium border border-slate-600">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
export default VendorDeliverables;
