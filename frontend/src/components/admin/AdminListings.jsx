import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../../config';

export default function AdminListings({ token }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [searchId, setSearchId] = useState('');

  const fetchListings = () => {
    fetch(`${API_BASE_URL}/api/listings/my-listings`, { headers: { Authorization: `Bearer ${token}` } })
      .then(res => res.json())
      .then(data => {
        // We actually want all listings. The admin endpoint for all listings should be added, 
        // but for now we'll fetch them from the public endpoint.
        return fetch(`${API_BASE_URL}/api/listings`);
      })
      .then(res => res.json())
      .then(data => {
        if (data.success) setListings(data.data);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchListings();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this ad?")) return;
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/listings/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) fetchListings();
    } catch (e) { console.error(e); }
  };

  const handleEdit = (listing) => {
    setEditingId(listing._id);
    setEditForm(listing);
  };

  const handleSave = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/listings/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(editForm)
      });
      if (res.ok) {
        setEditingId(null);
        fetchListings();
      }
    } catch (e) { console.error(e); }
  };

  const filteredListings = listings.filter(l => {
    const q = searchId.trim().toLowerCase();
    if (!q) return true;
    return (l.adId && l.adId.toLowerCase().includes(q)) || (l.title && l.title.toLowerCase().includes(q));
  });

  if (loading) return <div style={{ padding: '2rem' }}>Loading ads...</div>;

  return (
    <div style={{ padding: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', gap: '1rem', flexWrap: 'wrap' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#111827', margin: 0 }}>Manage Ads</h2>
        <input
          type="text"
          value={searchId}
          onChange={e => setSearchId(e.target.value)}
          placeholder="Search by Ad ID (e.g. 35322578) or title..."
          style={{ padding: '0.5rem 0.75rem', borderRadius: '0.5rem', border: '1px solid #d1d5db', fontSize: '0.875rem', minWidth: '260px' }}
        />
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', borderRadius: '0.5rem', overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <thead style={{ backgroundColor: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
          <tr>
            <th style={{ padding: '1rem', textAlign: 'left' }}>Ad ID</th>
            <th style={{ padding: '1rem', textAlign: 'left' }}>Ad Title</th>
            <th style={{ padding: '1rem', textAlign: 'left' }}>Price/Salary</th>
            <th style={{ padding: '1rem', textAlign: 'left' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {filteredListings.map(l => (
            <tr key={l._id} style={{ borderBottom: '1px solid #e5e7eb' }}>
              <td style={{ padding: '1rem', fontFamily: 'monospace', fontSize: '0.875rem', color: '#4b5563' }}>
                {l.adId || '—'}
              </td>
              <td style={{ padding: '1rem' }}>
                {editingId === l._id ? (
                  <input type="text" value={editForm.title} onChange={e => setEditForm({...editForm, title: e.target.value})} style={{ width: '100%', padding: '0.25rem' }} />
                ) : (
                  <div>{l.title}</div>
                )}
              </td>
              <td style={{ padding: '1rem' }}>
                {editingId === l._id ? (
                  <input type="number" value={editForm.price} onChange={e => setEditForm({...editForm, price: e.target.value})} style={{ width: '100px', padding: '0.25rem' }} />
                ) : (
                  <div>{l.price ? `₹${l.price}` : 'N/A'}</div>
                )}
              </td>
              <td style={{ padding: '1rem', display: 'flex', gap: '0.5rem' }}>
                {editingId === l._id ? (
                  <>
                    <button onClick={handleSave} style={{ padding: '0.25rem 0.5rem', backgroundColor: '#10b981', color: '#fff', border: 'none', borderRadius: '0.25rem' }}>Save</button>
                    <button onClick={() => setEditingId(null)} style={{ padding: '0.25rem 0.5rem', backgroundColor: '#9ca3af', color: '#fff', border: 'none', borderRadius: '0.25rem' }}>Cancel</button>
                  </>
                ) : (
                  <>
                    <button onClick={() => handleEdit(l)} style={{ padding: '0.25rem 0.5rem', border: '1px solid #d1d5db', borderRadius: '0.25rem', cursor: 'pointer' }}>Edit</button>
                    <button onClick={() => handleDelete(l._id)} style={{ padding: '0.25rem 0.5rem', backgroundColor: '#ef4444', color: '#fff', border: 'none', borderRadius: '0.25rem', cursor: 'pointer' }}>Delete</button>
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
