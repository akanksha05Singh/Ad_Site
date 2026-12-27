import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../../config';

export default function AdminSettings({ token }) {
  const [settings, setSettings] = useState({ standardAdFee: '', featureAdFee: '' });
  const [loading, setLoading] = useState(true);
  const [savingField, setSavingField] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const authToken = token || localStorage.getItem('token');
    fetch(`${API_BASE_URL}/api/admin/settings`, {
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {}
    })
      .then(res => res.json())
      .then(data => {
        if (data.success && data.data) {
          const std = Number(data.data.standardAdFee) || 0;
          const feat = Number(data.data.featureAdFee) || 0;
          setSettings({
            standardAdFee: std > 0 ? String(std) : '',
            featureAdFee: feat > 0 ? String(feat) : ''
          });
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [token]);

  const handleSave = async (field) => {
    setSavingField(field);
    setMessage('');
    try {
      const authToken = token || localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/api/admin/settings`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          standardAdFee: parseFloat(settings.standardAdFee) || 0,
          featureAdFee: parseFloat(settings.featureAdFee) || 0
        })
      });
      const data = await res.json();
      if (data.success) {
        setMessage('Fee saved successfully!');
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage(data.error || 'Error saving fee.');
      }
    } catch (error) {
      setMessage('Error saving fee.');
    } finally {
      setSavingField('');
    }
  };

  if (loading) return <div className="py-8 text-sm text-slate-500">Loading fee settings...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <span className="text-base font-medium text-slate-900">₹</span>
        <h3 className="font-outfit text-base font-medium text-slate-900">Fee Management</h3>
      </div>

      {message && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium rounded-xl">
          {message}
        </div>
      )}

      <div className="space-y-4 max-w-md">
        {/* Standard */}
        <div className="flex items-center gap-4">
          <label className="w-24 text-sm font-normal text-slate-800">Standard</label>
          <div className="flex-1 flex items-center rounded-xl border border-slate-300 bg-white px-3 py-2 focus-within:border-slate-500">
            <span className="text-sm text-slate-400 mr-2 select-none">₹</span>
            <input
              type="text"
              inputMode="decimal"
              value={settings.standardAdFee}
              onChange={(e) => {
                const val = e.target.value.replace(/[^0-9.]/g, '');
                setSettings({ ...settings, standardAdFee: val });
              }}
              placeholder="0.00"
              className="w-full text-sm text-slate-800 placeholder-slate-400 bg-transparent focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => handleSave('standard')}
            disabled={savingField === 'standard'}
            className="px-5 py-1.5 rounded-full border border-slate-400 text-xs font-medium text-slate-800 hover:border-slate-900 hover:bg-slate-900 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            {savingField === 'standard' ? 'Saving...' : 'Save'}
          </button>
        </div>

        {/* Featured */}
        <div className="flex items-center gap-4">
          <label className="w-24 text-sm font-normal text-slate-800">Featured</label>
          <div className="flex-1 flex items-center rounded-xl border border-slate-300 bg-white px-3 py-2 focus-within:border-slate-500">
            <span className="text-sm text-slate-400 mr-2 select-none">₹</span>
            <input
              type="text"
              inputMode="decimal"
              value={settings.featureAdFee}
              onChange={(e) => {
                const val = e.target.value.replace(/[^0-9.]/g, '');
                setSettings({ ...settings, featureAdFee: val });
              }}
              placeholder="0.00"
              className="w-full text-sm text-slate-800 placeholder-slate-400 bg-transparent focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => handleSave('featured')}
            disabled={savingField === 'featured'}
            className="px-5 py-1.5 rounded-full border border-slate-400 text-xs font-medium text-slate-800 hover:border-slate-900 hover:bg-slate-900 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            {savingField === 'featured' ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}
