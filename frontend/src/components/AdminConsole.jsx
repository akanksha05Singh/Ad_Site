import React, { useState, useEffect } from 'react';
import AdminUsers from './admin/AdminUsers';
import AdminListings from './admin/AdminListings';
import AdminSettings from './admin/AdminSettings';
import { API_BASE_URL } from '../config';

export default function AdminConsole({ user, onExit, onProfileUpdate, onPostAd, onSignOut }) {
  const [adminTab, setAdminTab] = useState('account');
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  // Account Settings state
  const [fullName, setFullName] = useState(user?.name || 'Admin');
  const [emailAddress] = useState(user?.email || 'admin@freeads.no');
  const [profilePhoto, setProfilePhoto] = useState(user?.profilePhoto || user?.avatar || '');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Broadcast message state
  const [broadcastText, setBroadcastText] = useState('');
  const [broadcastFile, setBroadcastFile] = useState(null);
  const [broadcastSending, setBroadcastSending] = useState(false);
  const [broadcastStatus, setBroadcastStatus] = useState('');

  // Review Queue state
  const [queueItems, setQueueItems] = useState([]);
  const [reviewFilter, setReviewFilter] = useState('pending');
  const [expandedReviewId, setExpandedReviewId] = useState(null);
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [editReviewForm, setEditReviewForm] = useState({});

  // Scraper state
  const [targetUrl, setTargetUrl] = useState('');
  const [scraperSources, setScraperSources] = useState([]);
  const [scraperLogs, setScraperLogs] = useState([]);
  const [addingSource, setAddingSource] = useState(false);

  const getAuthToken = () => localStorage.getItem('token');

  useEffect(() => {
    if (adminTab === 'review') {
      fetchQueueItems();
    } else if (adminTab === 'scraper') {
      fetchScraperSources();
    }
  }, [adminTab]);

  const fetchQueueItems = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/listings?limit=200&status=all`, {
        headers: { Authorization: `Bearer ${getAuthToken()}` }
      });
      const data = await res.json();
      if (data.success && data.data) {
        setQueueItems(data.data.map(listing => ({
          ...listing,
          id: listing._id,
          adId: listing.adId || '—',
          title: listing.title,
          category: listing.category === 'job' ? 'Job' : 'Ad',
          seller: listing.contactEmail || 'N/A',
          posted: new Date(listing.createdAt || Date.now()).toLocaleDateString(),
          status: listing.status || 'pending'
        })));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleApprove = async (id) => {
    try {
      await fetch(`${API_BASE_URL}/api/admin/listings/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getAuthToken()}` },
        body: JSON.stringify({ status: 'active' })
      });
      fetchQueueItems();
    } catch (e) {}
  };

  const handleReject = async (id) => {
    try {
      await fetch(`${API_BASE_URL}/api/admin/listings/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${getAuthToken()}` }
      });
      fetchQueueItems();
    } catch (e) {}
  };

  const fetchScraperSources = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/scraper-sources`, {
        headers: { Authorization: `Bearer ${getAuthToken()}` }
      });
      const data = await res.json();
      if (data.success) setScraperSources(data.data || []);
    } catch (err) {
      console.error('Failed to fetch scraper sources');
    }
  };

  const handleAddSource = async () => {
    if (!targetUrl.trim()) return;
    setAddingSource(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/scraper-sources`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getAuthToken()}` },
        body: JSON.stringify({ url: targetUrl.trim() })
      });
      const data = await res.json();
      if (data.success) {
        setScraperSources([data.data, ...scraperSources]);
        setTargetUrl('');
        setScraperLogs(prev => [...prev, `[SUCCESS] Added ${targetUrl} to queue.`]);
      } else {
        setScraperLogs(prev => [...prev, `[ERROR] ${data.error}`]);
      }
    } catch (err) {
      setScraperLogs(prev => [...prev, `[ERROR] Failed to add source.`]);
    } finally {
      setAddingSource(false);
    }
  };

  const handleDeleteSource = async (id) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/admin/scraper-sources/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${getAuthToken()}` }
      });
      if (res.ok) setScraperSources(scraperSources.filter(s => s._id !== id));
    } catch (err) {}
  };

  const handlePhotoUpload = (e) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl = ev.target.result;
        setProfilePhoto(dataUrl);
        if (onProfileUpdate && user) {
          const updated = { ...user, profilePhoto: dataUrl, avatar: dataUrl };
          localStorage.setItem('user', JSON.stringify(updated));
          onProfileUpdate(updated);
        }
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const handleAccountSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setAlertMessage('');

    const isChangingPassword = Boolean(oldPassword || newPassword || confirmPassword);
    if (isChangingPassword) {
      if (!oldPassword) {
        setErrorMessage('Please enter your old password to set a new password.');
        return;
      }
      if (!newPassword || newPassword.length < 6) {
        setErrorMessage('New password must be at least 6 characters.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setErrorMessage('New password and Retype New Password do not match.');
        return;
      }
    }

    try {
      const token = getAuthToken();
      if (token) {
        const res = await fetch(`${API_BASE_URL}/api/auth/profile`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            name: fullName,
            profilePhoto,
            ...(isChangingPassword ? { oldPassword, newPassword } : {})
          })
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          setErrorMessage(data.error || 'Failed to update profile');
          return;
        }
        if (data.user) {
          localStorage.setItem('user', JSON.stringify(data.user));
          if (onProfileUpdate) onProfileUpdate(data.user);
        }
      }
      if (isChangingPassword) {
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
      setAlertMessage('Changes saved successfully!');
      setTimeout(() => setAlertMessage(''), 3000);
    } catch (err) {
      setErrorMessage('Failed to connect to server.');
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      const token = getAuthToken();
      if (token) {
        await fetch(`${API_BASE_URL}/api/auth/account`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` }
        });
      }
    } catch (err) {
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/';
    }
  };

  const navItems = [
    {
      id: 'account',
      label: 'Account Settings',
      icon: (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      )
    },
    {
      id: 'users',
      label: 'User Management',
      icon: (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      )
    },
    {
      id: 'messages',
      label: 'Message',
      icon: (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      )
    },
    {
      id: 'listings',
      label: 'All Listing',
      icon: (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
        </svg>
      )
    },
    {
      id: 'review',
      label: 'Review',
      icon: (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      )
    },
    {
      id: 'scraper',
      label: 'Scrapper Settings',
      icon: (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      )
    },
    {
      id: 'fees',
      label: 'Fee Management',
      icon: (
        <span className="w-4 h-4 shrink-0 flex items-center justify-center font-medium text-sm">₹</span>
      )
    }
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={onExit}
            className="font-serif text-2xl font-bold tracking-tight text-black cursor-pointer"
          >
            freeads.no<sup className="text-[10px] font-sans ml-0.5">®</sup>
          </button>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onPostAd}
              className="px-4 py-1.5 rounded-full border border-slate-800 text-xs font-medium text-slate-900 hover:bg-slate-900 hover:text-white transition-colors cursor-pointer"
            >
              + Post an AD
            </button>

            <button type="button" className="text-slate-700 hover:text-black p-1" aria-label="Notifications">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            </button>

            {/* Avatar Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen(prev => !prev)}
                className="h-9 w-9 rounded-full bg-[#0047ab] text-white flex items-center justify-center font-medium text-sm overflow-hidden border border-slate-200 cursor-pointer"
              >
                {profilePhoto ? (
                  <img src={profilePhoto} alt="Admin" className="h-full w-full object-cover" />
                ) : (
                  fullName.charAt(0).toUpperCase()
                )}
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-44 bg-white rounded-2xl border border-slate-200 shadow-lg py-2 z-50">
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen(false)}
                    className="w-full text-left px-4 py-2 text-sm font-medium text-slate-900 hover:bg-slate-50"
                  >
                    Admin Console
                  </button>
                  <button
                    type="button"
                    onClick={() => { setUserMenuOpen(false); if (onSignOut) onSignOut(); }}
                    className="w-full text-left px-4 py-2 text-sm text-rose-600 hover:bg-rose-50 flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main 2-Column Layout */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
          {/* Left Sticky Sidebar */}
          <aside className="lg:col-span-1 lg:sticky lg:top-24 self-start bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="h-16 w-16 rounded-full bg-[#0047ab] text-white flex items-center justify-center font-medium text-2xl border-4 border-slate-50 overflow-hidden shrink-0">
                {profilePhoto ? (
                  <img src={profilePhoto} alt="Admin" className="h-full w-full object-cover" />
                ) : (
                  fullName.charAt(0).toUpperCase()
                )}
              </div>
              <div>
                <h3 className="font-outfit font-medium text-base text-slate-900">{fullName}</h3>
                <p className="text-xs font-semibold text-slate-400 mt-0.5">{emailAddress}</p>
              </div>
            </div>

            <nav className="flex flex-col gap-1 text-sm font-normal text-slate-800 pt-2">
              {navItems.map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAdminTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all ${
                    adminTab === item.id
                      ? 'bg-slate-100 font-medium text-black'
                      : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}

              <button
                type="button"
                onClick={() => setShowDeleteModal(true)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all hover:bg-rose-50 text-rose-600 mt-4"
              >
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                <span>Delete Account</span>
              </button>
            </nav>
          </aside>

          {/* Right Content Area */}
          <div className="lg:col-span-3">
            {adminTab === 'account' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6">
                <form onSubmit={handleAccountSubmit} className="space-y-6">
                  {errorMessage && (
                    <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium rounded-xl">
                      {errorMessage}
                    </div>
                  )}
                  {alertMessage && (
                    <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium rounded-xl">
                      {alertMessage}
                    </div>
                  )}

                  <div className="flex items-center gap-2.5">
                    <svg className="w-5 h-5 text-slate-800" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <h3 className="font-outfit text-base font-medium text-slate-900">Account Settings</h3>
                  </div>

                  {/* Photo Upload */}
                  <div className="flex items-center gap-5 pb-2">
                    <div className="h-16 w-16 rounded-full bg-slate-100 flex items-center justify-center overflow-hidden border border-slate-200 shrink-0">
                      {profilePhoto ? (
                        <img src={profilePhoto} alt="Admin" className="h-full w-full object-cover" />
                      ) : (
                        <span className="text-xl font-bold text-slate-400">{fullName.charAt(0).toUpperCase()}</span>
                      )}
                    </div>
                    <div>
                      <label className="cursor-pointer px-4 py-1.5 bg-white border border-slate-800 rounded-full text-sm font-medium text-slate-900 hover:bg-slate-50 transition-colors inline-block">
                        Upload Photo
                        <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
                      </label>
                      <p className="text-[10px] font-medium text-slate-500 mt-1.5 uppercase tracking-wide">JPG MAX SIZE 200 KB</p>
                    </div>
                  </div>

                  {/* Name & Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Name</label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-normal text-slate-800 focus:outline-none focus:border-slate-500 transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Email</label>
                      <div className="relative">
                        <input
                          type="email"
                          value={emailAddress}
                          readOnly
                          className="w-full rounded-xl border border-slate-200 bg-white pl-4 pr-10 py-2.5 text-sm font-normal text-slate-700 focus:outline-none cursor-not-allowed"
                        />
                        <span className="absolute inset-y-0 right-3 flex items-center text-emerald-500" title="Verified">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Reset Password & Save Changes */}
                  <div className="space-y-2.5 pt-2">
                    <label className="block text-xs font-medium text-slate-700">Reset Password</label>
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                      <div className="max-w-sm w-full space-y-2.5">
                        <input
                          type="password"
                          value={oldPassword}
                          onChange={(e) => setOldPassword(e.target.value)}
                          placeholder="Old Password"
                          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-normal text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-500 transition-all"
                        />
                        <input
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="New Password"
                          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-normal text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-500 transition-all"
                        />
                        <input
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Retype New Password"
                          className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-normal text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-500 transition-all"
                        />
                      </div>

                      <button
                        type="submit"
                        className="px-6 py-2.5 rounded-full border border-slate-900 bg-white text-slate-900 text-sm font-normal hover:bg-slate-900 hover:text-white transition-colors cursor-pointer self-end"
                      >
                        Save Changes
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            )}

            {adminTab === 'users' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6">
                <AdminUsers token={getAuthToken()} />
              </div>
            )}

            {adminTab === 'messages' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex items-center gap-2.5">
                  <svg className="w-5 h-5 text-slate-800" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                  <h3 className="font-outfit text-base font-medium text-slate-900">Message</h3>
                </div>

                {broadcastStatus && (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium rounded-xl">
                    {broadcastStatus}
                  </div>
                )}

                <textarea
                  rows={10}
                  value={broadcastText}
                  onChange={(e) => setBroadcastText(e.target.value)}
                  placeholder="Write a message to send to all users..."
                  className="w-full rounded-2xl border border-slate-300 bg-white p-4 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-500 resize-y"
                />

                <div className="flex items-center gap-3">
                  <label className="cursor-pointer text-slate-700 hover:text-black transition-colors" title="Attach file">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                    </svg>
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => setBroadcastFile(e.target.files?.[0] || null)}
                    />
                  </label>

                  <button
                    type="button"
                    disabled={broadcastSending || !broadcastText.trim()}
                    onClick={async () => {
                      setBroadcastSending(true);
                      setBroadcastStatus('');
                      try {
                        const res = await fetch(`${API_BASE_URL}/api/admin/broadcast`, {
                          method: 'POST',
                          headers: {
                            'Content-Type': 'application/json',
                            Authorization: `Bearer ${getAuthToken()}`
                          },
                          body: JSON.stringify({ message: broadcastText })
                        });
                        const data = await res.json();
                        if (data.success) {
                          setBroadcastStatus(data.message || 'Message sent to all users!');
                          setBroadcastText('');
                          setBroadcastFile(null);
                        } else {
                          setBroadcastStatus(data.error || 'Failed to send message');
                        }
                      } catch (err) {
                        setBroadcastStatus('Failed to connect to server');
                      } finally {
                        setBroadcastSending(false);
                      }
                    }}
                    className="text-sm font-normal text-slate-800 hover:text-black hover:font-medium transition-colors cursor-pointer disabled:opacity-40"
                  >
                    {broadcastSending ? 'Sending...' : 'Send to all'}
                  </button>

                  {broadcastFile && (
                    <span className="text-xs text-slate-500">({broadcastFile.name})</span>
                  )}
                </div>
              </div>
            )}

            {adminTab === 'listings' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6">
                <AdminListings token={getAuthToken()} />
              </div>
            )}

            {adminTab === 'review' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <svg className="w-5 h-5 text-slate-800" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <h3 className="font-outfit text-base font-medium text-slate-900">Review</h3>
                  </div>
                  <div className="flex gap-2">
                    {[
                      { id: 'pending', label: 'Review' },
                      { id: 'active', label: 'Approved' },
                      { id: 'all', label: 'All' }
                    ].map(f => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setReviewFilter(f.id)}
                        className={`px-4 py-1 rounded-full text-xs border transition-colors cursor-pointer ${
                          reviewFilter === f.id
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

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
                      {queueItems
                        .filter(i => reviewFilter === 'all' || (reviewFilter === 'pending' ? (i.status === 'pending' || i.isReported) : i.status === reviewFilter))
                        .map(item => {
                          const isExpanded = expandedReviewId === item.id;
                          const isEditing = editingReviewId === item.id;
                          const isApproved = item.status === 'active' && !item.isReported;

                          return (
                            <React.Fragment key={item.id}>
                              <tr
                                onClick={() => setExpandedReviewId(isExpanded ? null : item.id)}
                                className="hover:bg-slate-50/70 cursor-pointer transition-colors"
                              >
                                <td className="py-3 pr-4 font-mono text-xs text-slate-700">{item.adId}</td>
                                <td className="py-3 pr-4 text-slate-900">{item.title}</td>
                                <td className={`py-3 text-xs font-medium ${isApproved ? 'text-emerald-600' : 'text-rose-600'}`}>
                                  {isApproved ? 'Approved' : 'Review'}
                                </td>
                              </tr>

                              {isExpanded && (
                                <tr className="bg-slate-50/80">
                                  <td colSpan={3} className="p-4">
                                    {isEditing ? (
                                      <div className="space-y-3">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                          <input
                                            type="text"
                                            value={editReviewForm.title || ''}
                                            onChange={e => setEditReviewForm({ ...editReviewForm, title: e.target.value })}
                                            placeholder="Title"
                                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                                          />
                                          <input
                                            type="number"
                                            value={editReviewForm.price || ''}
                                            onChange={e => setEditReviewForm({ ...editReviewForm, price: e.target.value })}
                                            placeholder="Price / Salary"
                                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                                          />
                                        </div>
                                        <textarea
                                          rows={3}
                                          value={editReviewForm.description || ''}
                                          onChange={e => setEditReviewForm({ ...editReviewForm, description: e.target.value })}
                                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                                        />
                                        <div className="flex gap-2">
                                          <button
                                            type="button"
                                            onClick={async () => {
                                              await fetch(`${API_BASE_URL}/api/admin/listings/${item.id}`, {
                                                method: 'PUT',
                                                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getAuthToken()}` },
                                                body: JSON.stringify(editReviewForm)
                                              });
                                              setEditingReviewId(null);
                                              fetchQueueItems();
                                            }}
                                            className="px-4 py-1.5 rounded-full bg-slate-900 text-white text-xs hover:bg-slate-800"
                                          >
                                            Save
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setEditingReviewId(null)}
                                            className="px-4 py-1.5 rounded-full border border-slate-300 text-xs text-slate-700 hover:bg-white"
                                          >
                                            Cancel
                                          </button>
                                        </div>
                                      </div>
                                    ) : (
                                      <div className="space-y-3 text-xs text-slate-600">
                                        <div className="flex flex-wrap gap-x-6 gap-y-1">
                                          <span><strong className="text-slate-800">Category:</strong> {item.category}</span>
                                          {item.companyName && <span><strong className="text-slate-800">Company:</strong> {item.companyName}</span>}
                                          {item.location && <span><strong className="text-slate-800">Location:</strong> {item.location}</span>}
                                          <span><strong className="text-slate-800">Price/Salary:</strong> {item.price ? `₹${Number(item.price).toLocaleString('en-IN')}` : 'N/A'}</span>
                                          <span><strong className="text-slate-800">Email:</strong> {item.seller}</span>
                                          <span><strong className="text-slate-800">Posted:</strong> {item.posted}</span>
                                        </div>
                                        {item.description && (
                                          <p className="text-slate-700 leading-relaxed whitespace-pre-line">{item.description}</p>
                                        )}
                                        <div className="flex flex-wrap items-center gap-2 pt-1">
                                          {!isApproved && (
                                            <button
                                              type="button"
                                              onClick={(e) => { e.stopPropagation(); handleApprove(item.id); }}
                                              className="px-4 py-1.5 rounded-full bg-emerald-600 text-white hover:bg-emerald-700"
                                            >
                                              Approve
                                            </button>
                                          )}
                                          <button
                                            type="button"
                                            onClick={(e) => { e.stopPropagation(); setEditingReviewId(item.id); setEditReviewForm(item); }}
                                            className="px-4 py-1.5 rounded-full border border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                                          >
                                            Edit
                                          </button>
                                          <button
                                            type="button"
                                            onClick={async (e) => {
                                              e.stopPropagation();
                                              await fetch(`${API_BASE_URL}/api/admin/listings/${item.id}`, {
                                                method: 'PUT',
                                                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getAuthToken()}` },
                                                body: JSON.stringify({ status: 'rejected' })
                                              });
                                              fetchQueueItems();
                                            }}
                                            className="px-4 py-1.5 rounded-full border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                                          >
                                            Block
                                          </button>
                                          <button
                                            type="button"
                                            onClick={(e) => { e.stopPropagation(); handleReject(item.id); }}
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
            )}

            {adminTab === 'scraper' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
                <div className="flex items-center gap-2.5">
                  <svg className="w-5 h-5 text-slate-800" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <h3 className="font-outfit text-base font-medium text-slate-900">Scrapper Settings</h3>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="url"
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    placeholder="https://example.com/jobs"
                    className="flex-1 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddSource}
                    disabled={addingSource}
                    className="px-5 py-2 rounded-full border border-slate-400 bg-white text-slate-800 text-xs font-medium uppercase tracking-wide hover:bg-black hover:text-white hover:border-black transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {addingSource ? 'Adding...' : 'ADD SOURCE'}
                  </button>
                </div>

                <div className="space-y-3">
                  {scraperSources.map(s => (
                    <div key={s._id} className="flex items-center justify-between gap-4 text-sm">
                      <span className="text-slate-800 truncate">{s.url}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteSource(s._id)}
                        className="text-xs text-rose-500 hover:text-rose-700 hover:font-medium transition-colors shrink-0 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>

                {scraperLogs.length > 0 && (
                  <div className="bg-slate-50 rounded-xl p-3 text-xs font-mono text-slate-600 space-y-1">
                    {scraperLogs.map((log, idx) => <div key={idx}>{log}</div>)}
                  </div>
                )}
              </div>
            )}

            {adminTab === 'fees' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-6">
                <AdminSettings token={getAuthToken()} />
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Delete Account Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-outfit text-lg font-semibold text-slate-900">Delete Account</h3>
            <p className="text-sm text-slate-600">
              Are you sure you want to permanently delete your account? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-full border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={isDeleting}
                className="px-4 py-2 rounded-full bg-rose-600 text-white text-sm font-medium hover:bg-rose-700 disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Permanently Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
