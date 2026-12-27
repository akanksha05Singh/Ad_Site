import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../../config';

export default function AdminUsers({ token }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchEmail, setSearchEmail] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [userAds, setUserAds] = useState({});
  const [suspendDays, setSuspendDays] = useState(15);

  const getToken = () => token || localStorage.getItem('token');

  const fetchUsers = () => {
    fetch(`${API_BASE_URL}/api/admin/users`, {
      headers: { Authorization: `Bearer ${getToken()}` }
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) setUsers(data.data || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleExpandUser = async (u) => {
    if (expandedId === u._id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(u._id);
    if (!userAds[u._id] && u.email) {
      try {
        const res = await fetch(`${API_BASE_URL}/api/listings?contactEmail=${encodeURIComponent(u.email)}&limit=50`, {
          headers: { Authorization: `Bearer ${getToken()}` }
        });
        const data = await res.json();
        if (data.success) {
          setUserAds(prev => ({ ...prev, [u._id]: data.data || [] }));
        }
      } catch (e) {}
    }
  };

  const handleStatusChange = async (userId, status, days = 0) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/users/${userId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`
        },
        body: JSON.stringify({ status, days })
      });
      if (res.ok) fetchUsers();
    } catch (e) {
      console.error(e);
    }
  };

  const getStatusDisplay = (u) => {
    if (u.status === 'blocked') return { text: 'BLOCKED', color: 'text-rose-600' };
    if (u.status === 'deleted') return { text: 'DELETED', color: 'text-slate-400' };
    if (u.status === 'suspended') {
      const days = u.suspendedDays || 15;
      return { text: `SUSPENDED FOR ${days} DAYS`, color: 'text-amber-500' };
    }
    return { text: 'ACTIVE', color: 'text-emerald-600' };
  };

  const filteredUsers = users.filter(u => {
    const q = searchEmail.trim().toLowerCase();
    if (!q) return true;
    return (u.email && u.email.toLowerCase().includes(q)) || (u.name && u.name.toLowerCase().includes(q));
  });

  if (loading) return <div className="py-8 text-sm text-slate-500">Loading users...</div>;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <svg className="w-5 h-5 text-slate-800" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          <h3 className="font-outfit text-base font-medium text-slate-900">User Management</h3>
        </div>

        <input
          type="text"
          value={searchEmail}
          onChange={e => setSearchEmail(e.target.value)}
          placeholder="Search by Email ID"
          className="w-full sm:w-64 rounded-full border border-slate-300 bg-white px-4 py-1.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-500"
        />
      </div>

      <div className="overflow-x-auto border-t border-slate-200">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 uppercase tracking-wider">
              <th className="py-3 pr-4">EMAIL ID</th>
              <th className="py-3">STATUS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm">
            {filteredUsers.map(u => {
              const status = getStatusDisplay(u);
              const isExpanded = expandedId === u._id;
              const ads = userAds[u._id] || [];

              return (
                <React.Fragment key={u._id}>
                  <tr
                    onClick={() => handleExpandUser(u)}
                    className="hover:bg-slate-50/70 cursor-pointer transition-colors"
                  >
                    <td className="py-3 pr-4 text-slate-900">{u.email}</td>
                    <td className={`py-3 text-xs font-medium ${status.color}`}>{status.text}</td>
                  </tr>

                  {isExpanded && (
                    <tr className="bg-slate-50/80">
                      <td colSpan={2} className="p-4 space-y-4 text-xs text-slate-600">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div><strong className="text-slate-800">Name:</strong> {u.name || '—'}</div>
                          <div><strong className="text-slate-800">Role:</strong> {u.role || 'user'}</div>
                          <div><strong className="text-slate-800">Phone:</strong> {u.phone || '—'}</div>
                          <div><strong className="text-slate-800">WhatsApp:</strong> {u.whatsapp || '—'}</div>
                          <div><strong className="text-slate-800">Location:</strong> {u.location || '—'}</div>
                          <div><strong className="text-slate-800">Joined:</strong> {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}</div>
                        </div>

                        <div>
                          <strong className="text-slate-800 block mb-1">Ads Posted ({ads.length}):</strong>
                          {ads.length === 0 ? (
                            <span className="text-slate-400">No ads posted by this user.</span>
                          ) : (
                            <ul className="space-y-1 list-disc list-inside">
                              {ads.map(ad => (
                                <li key={ad._id}>
                                  <span className="font-mono text-slate-500 mr-1.5">{ad.adId || '—'}</span>
                                  <span className="text-slate-800">{ad.title}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleStatusChange(u._id, 'active'); }}
                            className="px-4 py-1.5 rounded-full bg-emerald-600 text-white hover:bg-emerald-700"
                          >
                            Activate
                          </button>

                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min="1"
                              value={suspendDays}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => setSuspendDays(Number(e.target.value) || 1)}
                              className="w-14 rounded-full border border-slate-300 bg-white px-2.5 py-1 text-center text-xs"
                            />
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handleStatusChange(u._id, 'suspended', suspendDays); }}
                              className="px-4 py-1.5 rounded-full border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                            >
                              Suspend ({suspendDays}d)
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleStatusChange(u._id, 'blocked'); }}
                            className="px-4 py-1.5 rounded-full border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
                          >
                            Block
                          </button>
                        </div>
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
