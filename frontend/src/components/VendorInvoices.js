import React, { useState, useEffect } from 'react';

const VendorInvoices = ({ token }) => {
  const [invoices, setInvoices] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
        setError("No authentication token. Please log in again.");
        setLoading(false);
        return;
    }

    fetch('http://localhost:5000/api/vendor/invoices', {
        headers: { Authorization: `Bearer ${token}` }
    })
    .then(async res => {
        if (!res.ok) {
            const text = await res.text();
            throw new Error(`Failed to load invoices: ${res.status} ${text}`);
        }
        return res.json();
    })
    .then(data => {
        setInvoices(data);
        setLoading(false);
    })
    .catch(err => {
        console.error(err);
        setError(err.message);
        setLoading(false);
    });
  }, [token]);

  if (loading) return <div className="text-gray-300 p-6">Loading invoices...</div>;
  if (error) return <div className="text-red-300 p-6 bg-slate-900 rounded border border-red-900/60">{error}</div>;

  return (
    <div className="bg-slate-900 p-6 rounded-lg border border-slate-800">
      <h3 className="text-lg font-semibold text-white mb-4 tracking-tight">Invoices & Pending Orders</h3>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-gray-400">
            <thead className="bg-slate-900 text-gray-200 uppercase font-medium border-b border-slate-800">
                <tr>
                    <th className="px-4 py-3">Order ID</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Due Date</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
                {invoices.map(inv => (
                    <tr key={inv.id} className="hover:bg-slate-800/40">
                        <td className="px-4 py-3 text-white font-medium">{inv.order_id}</td>
                        <td className="px-4 py-3">${inv.amount.toLocaleString()}</td>
                        <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded text-xs font-bold ${
                                inv.status === 'Paid' ? 'bg-green-900 text-green-300' :
                                inv.status === 'Pending' ? 'bg-yellow-900 text-yellow-300' :
                                'bg-blue-900 text-blue-300'
                            }`}>
                                {inv.status}
                            </span>
                        </td>
                        <td className="px-4 py-3">{inv.due_date}</td>
                    </tr>
                ))}
                {invoices.length === 0 && (
                    <tr><td colSpan="4" className="text-center py-4">No invoices found</td></tr>
                )}
            </tbody>
        </table>
      </div>
    </div>
  );
};
export default VendorInvoices;
