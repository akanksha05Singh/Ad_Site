import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../../config';

export default function AdminListings({ token }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchId, setSearchId] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});

  const getToken = () => token || localStorage.getItem('token');

  const fetchListings = () => {
    const authToken = getToken();
    fetch(`${API_BASE_URL}/api/listings?limit=200&status=all`, {
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) setListings(data.data || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchListings();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this ad?')) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/listings/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${getToken()}` }
      });
      if (res.ok) {
        setExpandedId(null);
        fetchListings();
      }
    } catch (e) { console.error(e); }
  };

  const handleBlockToggle = async (listing) => {
    const nextStatus = listing.status === 'rejected' ? 'active' : 'rejected';
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/listings/${listing._id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ status: nextStatus })
      });
      if (res.ok) fetchListings();
    } catch (e) { console.error(e); }
  };

  const handleSave = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/listings/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify(editForm)
      });
      if (res.ok) {
        setEditingId(null);
        fetchListings();
      }
    } catch (e) { console.error(e); }
  };

  const getStatusDisplay = (listing) => {
    if (listing.status === 'rejected') {
      return { text: 'Blocked', color: 'text-rose-600' };
    }
    const createdDate = new Date(listing.createdAt);
    const expiryDate = new Date(createdDate.getTime() + 30 * 24 * 60 * 60 * 1000);
    const daysLeft = Math.ceil((expiryDate - new Date()) / (1000 * 60 * 60 * 24));
    if (daysLeft < 0) return { text: 'Expired', color: 'text-rose-600' };
    if (daysLeft <= 15) return { text: `Expiring in ${daysLeft} Days`, color: 'text-amber-500' };
    return { text: 'Active', color: 'text-emerald-600' };
  };

  const filteredListings = listings.filter(l => {
    const q = searchId.trim().toLowerCase();
    if (!q) return true;
    return (l.adId && l.adId.toLowerCase().includes(q)) || (l.title && l.title.toLowerCase().includes(q));
  });

  if (loading) return <div className="py-8 text-sm text-slate-500">Loading ads...</div>;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <svg className="w-5 h-5 text-slate-800" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
          </svg>
          <h3 className="font-outfit text-base font-medium text-slate-900">All Listing</h3>
        </div>

        <input
          type="text"
          value={searchId}
          onChange={e => setSearchId(e.target.value)}
          placeholder="Search by AD ID"
          className="w-full sm:w-64 rounded-full border border-slate-300 bg-white px-4 py-1.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-500"
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto border-t border-slate-200">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 uppercase tracking-wider">
              <th className="py-3 pr-4">AD ID</th>
              <th className="py-3 pr-4">TITLE</th>
              <th className="py-3">STATUS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm">
            {filteredListings.map(l => {
              const status = getStatusDisplay(l);
              const isExpanded = expandedId === l._id;
              const isEditing = editingId === l._id;

              return (
                <React.Fragment key={l._id}>
                  <tr
                    onClick={() => setExpandedId(isExpanded ? null : l._id)}
                    className="hover:bg-slate-50/70 cursor-pointer transition-colors"
                  >
                    <td className="py-3 pr-4 font-mono text-xs text-slate-700">{l.adId || '—'}</td>
                    <td className="py-3 pr-4 text-slate-900">{l.title}</td>
                    <td className={`py-3 text-xs font-medium ${status.color}`}>{status.text}</td>
                  </tr>

                  {isExpanded && (
                    <tr className="bg-slate-50/80">
                      <td colSpan={3} className="p-4">
                        {isEditing ? (
                          <div className="space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <input
                                type="text"
                                value={editForm.title || ''}
                                onChange={e => setEditForm({ ...editForm, title: e.target.value })}
                                placeholder="Title"
                                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                              />
                              <input
                                type="number"
                                value={editForm.price || ''}
                                onChange={e => setEditForm({ ...editForm, price: e.target.value })}
                                placeholder="Price / Salary"
                                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                              />
                            </div>
                            <textarea
                              rows={3}
                              value={editForm.description || ''}
                              onChange={e => setEditForm({ ...editForm, description: e.target.value })}
                              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                            />
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={handleSave}
                                className="px-4 py-1.5 rounded-full bg-slate-900 text-white text-xs hover:bg-slate-800"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="px-4 py-1.5 rounded-full border border-slate-300 text-xs text-slate-700 hover:bg-white"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-3 text-xs text-slate-600">
                            <div className="flex flex-wrap gap-x-6 gap-y-1">
                              <span><strong className="text-slate-800">Category:</strong> {l.category === 'job' ? 'Job' : 'Ad'}</span>
                              {l.companyName && <span><strong className="text-slate-800">Company:</strong> {l.companyName}</span>}
                              {l.location && <span><strong className="text-slate-800">Location:</strong> {l.location}</span>}
                              <span><strong className="text-slate-800">Price/Salary:</strong> {l.price ? `₹${Number(l.price).toLocaleString('en-IN')}` : 'N/A'}</span>
                              {l.contactEmail && <span><strong className="text-slate-800">Email:</strong> {l.contactEmail}</span>}
                              {l.contactPhone && <span><strong className="text-slate-800">Phone:</strong> {l.contactPhone}</span>}
                            </div>
                            {l.description && (
                              <p className="text-slate-700 leading-relaxed whitespace-pre-line">{l.description}</p>
                            )}
                            <div className="flex items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); setEditingId(l._id); setEditForm(l); }}
                                className="px-4 py-1.5 rounded-full border border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); handleBlockToggle(l); }}
                                className="px-4 py-1.5 rounded-full border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                              >
                                {l.status === 'rejected' ? 'Unblock' : 'Block'}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); handleDelete(l._id); }}
                                className="px-4 py-1.5 rounded-full border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        )}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
