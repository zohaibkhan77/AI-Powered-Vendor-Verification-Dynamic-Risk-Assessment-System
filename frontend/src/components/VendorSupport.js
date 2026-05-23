import React, { useState, useEffect } from 'react';

const VendorSupport = ({ token }) => {
  const [tickets, setTickets] = useState([]);
  const [msg, setMsg] = useState('');
  const [type, setType] = useState('Verification');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = () => {
    if (!token) {
        setError("No token");
        setLoading(false);
        return;
    }

    fetch('http://localhost:5000/api/vendor/support', {
        headers: { Authorization: `Bearer ${token}` }
    })
    .then(async res => {
        if (!res.ok) throw new Error(await res.text());
        return res.json();
    })
    .then(data => {
        setTickets(data);
        setLoading(false);
    })
    .catch(err => {
        setError(err.message);
        setLoading(false);
    });
  };

  useEffect(loadData, [token]);

  const handleSubmit = async (e) => {
      e.preventDefault();
      setError('');
      try {
          const res = await fetch('http://localhost:5000/api/vendor/support', {
              method: 'POST',
              headers: { 
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}` 
              },
              body: JSON.stringify({ issue_type: type, message: msg })
          });
          if (!res.ok) throw new Error(await res.text());
          setMsg('');
          loadData();
      } catch (err) {
          setError(`Failed to submit: ${err.message}`);
      }
  };

  if (loading) return <div className="text-gray-300">Loading support...</div>;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* New Ticket */}
        <div className="bg-slate-900 p-6 rounded-lg border border-slate-800 h-fit">
            <h3 className="text-lg font-semibold text-white mb-4 tracking-tight">Contact Support</h3>
            {error && <div className="text-red-300 mb-4 text-sm bg-red-900/20 border border-red-900/60 rounded-md p-3">{error}</div>}
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-gray-400 text-sm mb-1">Issue Type</label>
                    <select value={type} onChange={e => setType(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-white">
                        <option>Verification Issue</option>
                        <option>Payment / Invoice</option>
                        <option>Access Control</option>
                        <option>Technical Bug</option>
                    </select>
                </div>
                <div>
                    <label className="block text-gray-400 text-sm mb-1">Message</label>
                    <textarea value={msg} onChange={e => setMsg(e.target.value)} required rows="4" className="w-full bg-slate-950 border border-slate-800 rounded-md p-2 text-white"></textarea>
                </div>
                <button className="w-full bg-blue-600/90 hover:bg-blue-600 text-white py-2.5 rounded-md font-medium">Submit Ticket</button>
            </form>
        </div>

        {/* History */}
        <div className="bg-slate-900 p-6 rounded-lg border border-slate-800">
            <h3 className="text-lg font-semibold text-white mb-4 tracking-tight">Ticket History</h3>
            <div className="space-y-4 max-h-[500px] overflow-y-auto">
                {tickets.map(t => (
                    <div key={t.id} className="bg-slate-950 p-4 rounded-md border border-slate-800">
                        <div className="flex justify-between items-start mb-2">
                            <span className="bg-slate-900 text-xs px-2 py-1 rounded text-gray-300 border border-slate-800">{t.issue_type}</span>
                            <span className={`text-xs px-2 py-1 rounded font-bold ${t.status === 'Open' ? 'bg-blue-900 text-blue-300' : 'bg-green-900 text-green-300'}`}>{t.status}</span>
                        </div>
                        <p className="text-white text-sm mb-2">{t.message}</p>
                        <p className="text-xs text-gray-500">{t.timestamp}</p>
                    </div>
                ))}
                {tickets.length === 0 && <p className="text-gray-500 text-center">No support tickets yet.</p>}
            </div>
        </div>
    </div>
  );
};
export default VendorSupport;
