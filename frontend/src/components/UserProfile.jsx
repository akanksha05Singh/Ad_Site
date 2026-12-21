import React, { useState } from 'react';
import { API_BASE_URL } from '../config';
import { ALL_LOCATIONS } from '../constants/locations';
import MyListings from './MyListings';

export default function UserProfile({ user, onProfileUpdate, workspaceTab = 'profile', setWorkspaceTab }) {
 const [fullName, setFullName] = useState(user?.name || 'Arjun Sharma');
  const [companyName, setCompanyName] = useState(user?.companyName || '');
  const [companyAbout, setCompanyAbout] = useState(user?.companyAbout || '');
  const [careerSummary, setCareerSummary] = useState(user?.careerSummary || '');
  const [education, setEducation] = useState(() =>
    Array.isArray(user?.education) && user.education.length > 0
      ? user.education
      : [{ qualification: '', institution: '', year: '' }]
  );
  const [experience, setExperience] = useState(() =>
    Array.isArray(user?.experience) && user.experience.length > 0
      ? user.experience
      : [{ designation: '', from: '', to: '', description: '', company: '' }]
  );
 const [emailAddress, setEmailAddress] = useState(user?.email || 'arjun@example.com');
  const [phoneNumber, setPhoneNumber] = useState(() => {
    let p = user?.phone || '';
    if (p && !p.startsWith('+')) p = '+91 ' + p;
    return p;
  });
  const [whatsappNumber, setWhatsappNumber] = useState(() => {
    let w = user?.whatsapp || '';
    if (w && !w.startsWith('+')) w = '+91 ' + w;
    return w;
  });
  const [websiteUrl, setWebsiteUrl] = useState(user?.website || '');
 const [location, setLocation] = useState(user?.location || '');
 const [linkedinUrl, setLinkedinUrl] = useState(user?.linkedin || '');
 const [oldPassword, setOldPassword] = useState('');
 const [newPassword, setNewPassword] = useState('');
 const [confirmPassword, setConfirmPassword] = useState('');
 const [aboutMe, setAboutMe] = useState('Product-focused professional based in Bengaluru.');
 const [profilePhoto, setProfilePhoto] = useState(user?.profilePhoto || null);
 
 const [alertMessage, setAlertMessage] = useState('');
 const [errorMessage, setErrorMessage] = useState('');
 const [showDeleteModal, setShowDeleteModal] = useState(false);
 const [isDeleting, setIsDeleting] = useState(false);
 const [showOtpInput, setShowOtpInput] = useState(false);
 const [phoneOtp, setPhoneOtp] = useState('');
 const [otpSending, setOtpSending] = useState(false);
 const [otpVerifying, setOtpVerifying] = useState(false);
 const [cropImageSrc, setCropImageSrc] = useState(null);
 const [cropZoom, setCropZoom] = useState(1);
 const [cropOffset, setCropOffset] = useState({ x: 0, y: 0 });
 const [cropRotation, setCropRotation] = useState(0);
 const [isDraggingCrop, setIsDraggingCrop] = useState(false);
 const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

 const handlePhotoUpload = (e) => {
  if (e.target.files && e.target.files[0]) {
   const reader = new FileReader();
   reader.onload = (ev) => {
    setCropImageSrc(ev.target.result);
    setCropZoom(1);
    setCropOffset({ x: 0, y: 0 });
    setCropRotation(0);
   };
   reader.readAsDataURL(e.target.files[0]);
   e.target.value = '';
  }
 };

 const handleApplyCrop = () => {
  if (!cropImageSrc) return;
  const img = new Image();
  img.onload = () => {
   const size = 300;
   const canvas = document.createElement('canvas');
   canvas.width = size;
   canvas.height = size;
   const ctx = canvas.getContext('2d');

   ctx.fillStyle = '#ffffff';
   ctx.fillRect(0, 0, size, size);

   const baseScale = Math.max(size / img.width, size / img.height);
   const scale = baseScale * cropZoom;

   ctx.save();
   ctx.translate(size / 2 + cropOffset.x, size / 2 + cropOffset.y);
   ctx.rotate((cropRotation * Math.PI) / 180);
   ctx.scale(scale, scale);
   ctx.drawImage(img, -img.width / 2, -img.height / 2);
   ctx.restore();

   const croppedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
   setProfilePhoto(croppedDataUrl);
   if (onProfileUpdate && user) {
    const updated = { ...user, profilePhoto: croppedDataUrl, avatar: croppedDataUrl };
    localStorage.setItem('user', JSON.stringify(updated));
    onProfileUpdate(updated);
   }
   setCropImageSrc(null);
  };
  img.src = cropImageSrc;
 };

 const isValidLinkedInUrl = (url) => {
  if (!url || !url.trim()) return false;
  return /^(https?:\/\/)?(www\.)?linkedin\.com\/(in|company|pub|school)\/[a-zA-Z0-9_-]+/i.test(url.trim());
 };

 const handleSubmit = async (e) => {
  e.preventDefault();
  setErrorMessage('');
  setAlertMessage('');

  if (linkedinUrl.trim() && !isValidLinkedInUrl(linkedinUrl)) {
    setErrorMessage('Please enter a valid LinkedIn URL (e.g., https://linkedin.com/in/username).');
    return;
  }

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

  // Persist to MongoDB database so it never vanishes on logout
  try {
    const token = localStorage.getItem('token');
    if (token) {
      const res = await fetch(`${API_BASE_URL}/api/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: fullName,
          phone: phoneNumber,
          whatsapp: whatsappNumber,
          website: websiteUrl,
          companyName: companyName,
        companyAbout: companyAbout,
        careerSummary: careerSummary,
        education: education,
        experience: experience,
          companyAbout: companyAbout,
          location: location,
          linkedin: linkedinUrl,
          profilePhoto: profilePhoto,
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
    } else {
      const updatedUser = {
        ...user,
        name: fullName,
        email: emailAddress,
        phone: phoneNumber,
        whatsapp: whatsappNumber,
        website: websiteUrl,
        companyName: companyName,
        companyAbout: companyAbout,
        careerSummary: careerSummary,
        education: education,
        experience: experience,
        location: location,
        linkedin: linkedinUrl,
        profilePhoto: profilePhoto,
        avatar: profilePhoto
      };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      if (onProfileUpdate) onProfileUpdate(updatedUser);
    }
  } catch (err) {
    console.error('Failed to sync profile to server:', err);
    setErrorMessage('Failed to connect to server.');
    return;
  }

  if (isChangingPassword) {
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
  }

  setAlertMessage('Changes saved successfully!');
  setTimeout(() => setAlertMessage(''), 3000);
 };

 const handleSendPhoneOtp = async () => {
  setErrorMessage('');
  setAlertMessage('');
  setOtpSending(true);
  try {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_BASE_URL}/api/auth/send-phone-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ phone: phoneNumber })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setErrorMessage(data.error || 'Failed to send verification code');
      return;
    }
    setShowOtpInput(true);
    setAlertMessage(data.devOtp ? `Verification code sent! (Code: ${data.devOtp})` : 'Verification code sent!');
  } catch (err) {
    setErrorMessage('Failed to connect to server.');
  } finally {
    setOtpSending(false);
  }
 };

 const handleVerifyPhoneOtp = async () => {
  setErrorMessage('');
  setAlertMessage('');
  setOtpVerifying(true);
  try {
    const token = localStorage.getItem('token');
    const res = await fetch(`${API_BASE_URL}/api/auth/verify-phone-otp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ otp: phoneOtp })
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      setErrorMessage(data.error || 'Invalid or expired verification code');
      return;
    }
    if (data.user) {
      localStorage.setItem('user', JSON.stringify(data.user));
      if (onProfileUpdate) onProfileUpdate(data.user);
    }
    setShowOtpInput(false);
    setPhoneOtp('');
    setAlertMessage('Phone number verified!');
    setTimeout(() => setAlertMessage(''), 3000);
  } catch (err) {
    setErrorMessage('Failed to connect to server.');
  } finally {
    setOtpVerifying(false);
  }
 };

 const handleDeleteAccount = async () => {
  setIsDeleting(true);
  try {
    const token = localStorage.getItem('token');
    if (token) {
      await fetch(`${API_BASE_URL}/api/auth/account`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
    }
  } catch (err) {
    console.error('Delete account error:', err);
  } finally {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/';
  }
 };

 return (
 <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">

 <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
 
 {/* Left Column Drawer Profile Card */}
 <aside className="lg:col-span-1 lg:sticky lg:top-24 self-start bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
 <div className="flex flex-col items-center text-center space-y-3">
 <div className="h-16 w-16 rounded-full bg-[#0047ab] text-white flex items-center justify-center font-medium text-2xl border-4 border-slate-50 overflow-hidden shrink-0">
 {profilePhoto ? (
 <img src={profilePhoto} alt="Profile" className="h-full w-full object-cover" />
 ) : (
 fullName.charAt(0).toUpperCase()
 )}
 </div>
 <div>
 <h3 className="font-outfit font-medium text-base text-slate-900">{fullName}</h3>
 <p className="text-xs font-semibold text-slate-400 mt-0.5">{emailAddress}</p>
 {isValidLinkedInUrl(linkedinUrl) && (
 <a
 href={linkedinUrl.startsWith('http') ? linkedinUrl : `https://${linkedinUrl}`}
 target="_blank"
 rel="noopener noreferrer"
 title="View LinkedIn Profile"
 className="inline-flex items-center justify-center mt-2 text-[#0A66C2] hover:opacity-80 transition-opacity"
 >
 <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
 <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
 </svg>
 </a>
 )}
 </div>
 </div>

 <div className="pt-2">
 <nav className="flex flex-col gap-1 text-sm font-normal text-slate-800">
 
 {/* Account Settings Tab */}
 <button
 type="button"
 onClick={() => setWorkspaceTab('profile')}
 className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all ${
 workspaceTab === 'profile' 
 ? 'bg-slate-100 font-medium text-black' 
 : 'hover:bg-slate-50 text-slate-700'
 }`}
 >
 <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
 <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
 <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
 </svg>
 <span>Account Settings</span>
 </button>

 {/* My Listing Tab */}
 <button
 type="button"
 onClick={() => setWorkspaceTab('listings')}
 className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all ${
 workspaceTab === 'listings' 
 ? 'bg-slate-100 font-medium text-black' 
 : 'hover:bg-slate-50 text-slate-700'
 }`}
 >
 <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
 <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
 </svg>
 <span>My Listing</span>
 </button>

 {/* Message Tab */}
 <button
 type="button"
 onClick={() => setWorkspaceTab('messages')}
 className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all ${
 workspaceTab === 'messages' 
 ? 'bg-slate-100 font-medium text-black' 
 : 'hover:bg-slate-50 text-slate-700'
 }`}
 >
 <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
 <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
 </svg>
 <span>Message</span>
 </button>

 {/* Career Profile Tab */}
 <button
 type="button"
 onClick={() => setWorkspaceTab('career')}
 className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all ${
 workspaceTab === 'career' 
 ? 'bg-slate-100 font-medium text-black' 
 : 'hover:bg-slate-50 text-slate-700'
 }`}
 >
 <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
 <path strokeLinecap="round" strokeLinejoin="round" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
 </svg>
 <span>Career Profile</span>
 </button>

 {/* Company Profile Tab */}
 <button
 type="button"
 onClick={() => setWorkspaceTab('company')}
 className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all ${
 workspaceTab === 'company' 
 ? 'bg-slate-100 font-medium text-black' 
 : 'hover:bg-slate-50 text-slate-700'
 }`}
 >
 <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
 <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
 </svg>
 <span>Company Profile</span>
 </button>

 {/* Delete Account */}
 <button
 type="button"
 onClick={() => setShowDeleteModal(true)}
 className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-all hover:bg-rose-50 text-rose-600"
 >
 <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
 <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
 </svg>
 <span>Delete Account</span>
 </button>

 </nav>
 </div>
 </aside>

 {/* Right Column Content Area */}
 <div className="lg:col-span-3">
 {workspaceTab === 'listings' ? (
 <MyListings user={user} />
 ) : (
 <div className="bg-white rounded-2xl border border-slate-200 p-6">
 {workspaceTab === 'profile' ? (
 <form onSubmit={handleSubmit} className="space-y-6">
 
 {/* Error Feedback Message */}
 {errorMessage && (
 <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium rounded-xl flex items-center gap-2">
 <svg className="w-4 h-4 text-rose-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
 </svg>
 <span>{errorMessage}</span>
 </div>
 )}

 {/* Alert Feedback Message */}
 {alertMessage && (
 <div className="p-3.5 bg-emerald-50 border border-emerald-250 text-emerald-700 text-sm font-medium rounded-xl flex items-center gap-2">
 <svg className="w-4 h-4 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
 </svg>
 <span>{alertMessage}</span>
 </div>
 )}

 <div className="flex items-center gap-2.5">
 <svg className="w-5 h-5 text-slate-800" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
 <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
 <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
 </svg>
 <h3 className="font-outfit text-base font-medium text-slate-900">Account Settings</h3>
 </div>

 {/* Profile Photo Upload */}
 <div className="flex items-center gap-5 pb-2">
 <div className="h-16 w-16 rounded-full bg-slate-100 flex items-center justify-center overflow-hidden border border-slate-200 shrink-0">
 {profilePhoto ? (
 <img src={profilePhoto} alt="Profile" className="h-full w-full object-cover" />
 ) : (
 <span className="text-xl font-bold text-slate-400">{fullName.charAt(0).toUpperCase()}</span>
 )}
 </div>
 <div>
 <div className="flex items-center gap-2.5">
 <label className="cursor-pointer px-4 py-1.5 bg-white border border-slate-800 rounded-full text-sm font-medium text-slate-900 hover:bg-slate-50 transition-colors inline-block">
 Upload Photo
 <input type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
 </label>
 {profilePhoto && (
 <button
 type="button"
 onClick={() => {
 setProfilePhoto('');
 if (onProfileUpdate && user) {
 const updated = { ...user, profilePhoto: '', avatar: '' };
 localStorage.setItem('user', JSON.stringify(updated));
 onProfileUpdate(updated);
 }
 }}
 className="px-4 py-1.5 bg-white border border-rose-200 rounded-full text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors"
 >
 Delete Photo
 </button>
 )}
 </div>
 <p className="text-[10px] font-medium text-slate-500 mt-1.5 uppercase tracking-wide">JPG MAX SIZE 200 KB</p>
 </div>
 </div>

 {/* Form Input fields */}
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
 
 {/* Name */}
 <div className="space-y-1.5">
 <label className="text-xs font-medium text-slate-700">Name</label>
 <input
 type="text"
 value={fullName}
 onChange={(e) => setFullName(e.target.value)}
 className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-normal text-slate-800 focus:outline-none focus:border-slate-500 transition-all"
 />
 </div>

 {/* Email */}
 <div className="space-y-1.5">
 <label className="text-xs font-medium text-slate-700">Email</label>
 <div className="relative">
 <input
 type="email"
 value={emailAddress}
 readOnly
 className="w-full rounded-xl border border-slate-200 bg-white pl-4 pr-10 py-2.5 text-sm font-normal text-slate-700 focus:outline-none cursor-not-allowed"
 />
 {emailAddress && (
 <span className="absolute inset-y-0 right-3 flex items-center text-emerald-500" title="Verified">
 <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
 <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
 </svg>
 </span>
 )}
 </div>
 </div>

 {/* Phone */}
  <div className="space-y-1.5">
    <label className="text-xs font-medium text-slate-700">Phone</label>
    <div className="relative flex items-center rounded-xl border border-slate-200 bg-white focus-within:border-slate-500 transition-all overflow-hidden">
      <span className="pl-3.5 pr-2 text-sm text-slate-600 select-none shrink-0">+ 91</span>
      <input
        type="tel"
        maxLength={10}
        value={phoneNumber.replace(/^\+\d+\s*/, '').replace(/\D/g, '').slice(0, 10)}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
          setPhoneNumber('+91 ' + digits);
        }}
        placeholder=""
        className="w-full bg-transparent pr-10 py-2.5 text-sm font-normal text-slate-800 focus:outline-none"
      />
      {user?.phoneVerified && phoneNumber === user?.phone ? (
        <span className="absolute inset-y-0 right-3 flex items-center text-emerald-500" title="Verified">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </span>
      ) : phoneNumber.replace(/^\+\d+\s*/, '').replace(/\D/g, '').length === 10 && (
        <button
          type="button"
          onClick={handleSendPhoneOtp}
          disabled={otpSending}
          className="mr-2 px-3 py-1 rounded-full bg-slate-900 text-white text-xs font-medium hover:bg-slate-700 transition-colors shrink-0 disabled:opacity-50"
        >
          {otpSending ? 'Sending...' : 'Verify'}
        </button>
      )}
    </div>
    {showOtpInput && !(user?.phoneVerified && phoneNumber === user?.phone) && (
      <div className="flex items-center gap-2 pt-1">
        <input
          type="text"
          maxLength={6}
          value={phoneOtp}
          onChange={(e) => setPhoneOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="Enter 6-digit code"
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-slate-500"
        />
        <button
          type="button"
          onClick={handleVerifyPhoneOtp}
          disabled={otpVerifying || phoneOtp.length < 6}
          className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 transition-colors shrink-0 disabled:opacity-50"
        >
          {otpVerifying ? 'Verifying...' : 'Confirm'}
        </button>
      </div>
    )}
  </div>

  {/* Whatsapp */}
  <div className="space-y-1.5">
    <label className="text-xs font-medium text-slate-700">Whatsapp</label>
    <div className="flex items-center rounded-xl border border-slate-200 bg-white focus-within:border-slate-500 transition-all overflow-hidden">
      <span className="pl-3.5 pr-2 text-sm text-slate-600 select-none shrink-0">+ 91</span>
      <input
        type="tel"
        maxLength={10}
        value={whatsappNumber.replace(/^\+\d+\s*/, '').replace(/\D/g, '').slice(0, 10)}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
          setWhatsappNumber('+91 ' + digits);
        }}
        placeholder=""
        className="w-full bg-transparent pr-4 py-2.5 text-sm font-normal text-slate-800 focus:outline-none"
      />
    </div>
  </div>

  {/* Location */}
  <div className="space-y-1.5">
    <label className="text-xs font-medium text-slate-700">Location</label>
    <select
      value={location}
      onChange={(e) => setLocation(e.target.value)}
      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 font-sans text-sm font-normal text-slate-800 focus:outline-none focus:border-slate-500 transition-all"
    >
      <option value="">Select Location</option>
      {ALL_LOCATIONS.map((loc) => (
        <option key={loc} value={loc}>{loc}</option>
      ))}
    </select>
  </div>

  {/* Linked in */}
  <div className="space-y-1.5">
    <label className="text-xs font-medium text-slate-700">Linked in</label>
    <div className="relative">
      <input
        type="url"
        value={linkedinUrl}
        onChange={(e) => setLinkedinUrl(e.target.value)}
        placeholder="https://linkedin.com/in/username"
        className={`w-full rounded-xl border border-slate-200 bg-white pl-4 ${linkedinUrl.trim() ? 'pr-16' : 'pr-4'} py-2.5 text-sm font-normal text-slate-800 focus:outline-none focus:border-slate-500 transition-all`}
      />
      <div className="absolute inset-y-0 right-3 flex items-center gap-2">
        {isValidLinkedInUrl(linkedinUrl) && (
          <a
            href={linkedinUrl.startsWith('http') ? linkedinUrl : `https://${linkedinUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            title="Open LinkedIn Profile"
            className="flex items-center text-[#0A66C2] hover:opacity-80 transition-opacity"
          >
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
            </svg>
          </a>
        )}
        {linkedinUrl.trim() && (
          <button
            type="button"
            onClick={() => setLinkedinUrl('')}
            title="Delete LinkedIn URL"
            className="text-slate-400 hover:text-rose-600 transition-colors p-0.5"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    </div>
  </div>

 {/* Reset Password */}
 <div className="sm:col-span-2 space-y-2.5 pt-2">
 <label className="block text-xs font-medium text-slate-700">Reset Password</label>
 <div className="max-w-sm space-y-2.5">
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
 </div>

 </div>

 {/* Submit button */}
 <div className="flex justify-end pt-2 border-t border-slate-100">
 <button
 type="submit"
 style={{
 display: 'inline-flex',
 alignItems: 'center',
 padding: '0.625rem 1.5rem',
 borderRadius: '9999px',
 border: '1.5px solid #000000',
 backgroundColor: '#ffffff',
 color: '#000000',
 fontSize: '0.875rem',
 fontWeight: 400,
 fontFamily: 'var(--font-sans)',
 cursor: 'pointer',
 transition: 'background-color 0.18s ease, color 0.18s ease',
 }}
 onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#000000'; e.currentTarget.style.color = '#ffffff'; }}
 onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; e.currentTarget.style.color = '#000000'; }}
 >
 Save Changes
 </button>
 </div>

 </form>
 ) : workspaceTab === 'company' ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="flex items-center gap-2.5">
              <svg className="w-5 h-5 text-slate-800" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
              <h3 className="font-outfit text-base font-medium text-slate-900">Company Profile</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-400 uppercase tracking-wide">Company Name</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Acme Corp"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800 focus:outline-none focus:border-[#0047ab] focus:bg-white transition-all"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-400 uppercase tracking-wide">Company Website</label>
                <input
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://example.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 px-4 py-3 text-sm font-medium text-slate-800 focus:outline-none focus:border-[#0047ab] focus:bg-white transition-all"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium text-slate-400 uppercase tracking-wide">About Us</label>
                <textarea
                  rows={4}
                  value={companyAbout}
                  onChange={(e) => setCompanyAbout(e.target.value)}
                  placeholder="Write about your company, what you do, and your culture so candidates can learn more..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 px-4 py-3 text-sm font-normal text-slate-800 focus:outline-none focus:border-[#0047ab] focus:bg-white transition-all resize-y"
                />
              </div>
            </div>
            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="submit"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '0.625rem 1.5rem',
                  borderRadius: '9999px',
                  border: '1.5px solid #000000',
                  backgroundColor: '#ffffff',
                  color: '#000000',
                  fontSize: '0.875rem',
                  fontWeight: 400,
                  fontFamily: 'var(--font-sans)',
                  cursor: 'pointer',
                  transition: 'background-color 0.18s ease, color 0.18s ease',
                }}
                onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#000000'; e.currentTarget.style.color = '#ffffff'; }}
                onMouseLeave={e => { e.currentTarget.style.backgroundColor = '#ffffff'; e.currentTarget.style.color = '#000000'; }}
              >
                Save Changes
              </button>
            </div>
          </form>
        ) : workspaceTab === 'career' ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            {errorMessage && (
              <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium rounded-xl flex items-center gap-2">
                <svg className="w-4 h-4 text-rose-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{errorMessage}</span>
              </div>
            )}
            {alertMessage && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-250 text-emerald-700 text-sm font-medium rounded-xl flex items-center gap-2">
                <svg className="w-4 h-4 text-emerald-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>{alertMessage}</span>
              </div>
            )}

            <div className="flex items-center gap-2.5">
              <svg className="w-5 h-5 text-slate-800" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <h3 className="font-outfit text-base font-medium text-slate-900">Career Profile</h3>
            </div>

            {/* Personal & Professional Summary */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Personal & Professional Summary</label>
              <textarea
                rows={4}
                value={careerSummary}
                onChange={(e) => setCareerSummary(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-normal text-slate-800 focus:outline-none focus:border-slate-500 transition-all resize-y"
              />
            </div>

            {/* Educational Qualification */}
            <div className="space-y-3">
              <label className="block text-xs font-medium text-slate-700">Educational Qualification</label>
              {education.map((edu, idx) => (
                <div key={idx} className="space-y-2 pb-2">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                    <div className="sm:col-span-7 space-y-2">
                      <input
                        type="text"
                        value={edu.qualification}
                        onChange={(e) => {
                          const next = [...education];
                          next[idx] = { ...next[idx], qualification: e.target.value };
                          setEducation(next);
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-800 focus:outline-none focus:border-slate-500"
                      />
                      <input
                        type="text"
                        placeholder="School/College/University"
                        value={edu.institution}
                        onChange={(e) => {
                          const next = [...education];
                          next[idx] = { ...next[idx], institution: e.target.value };
                          setEducation(next);
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-500"
                      />
                    </div>
                    <div className="sm:col-span-3 space-y-1">
                      <label className="block text-xs font-medium text-slate-700">Year of Passing</label>
                      <input
                        type="text"
                        value={edu.year}
                        onChange={(e) => {
                          const next = [...education];
                          next[idx] = { ...next[idx], year: e.target.value };
                          setEducation(next);
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:outline-none focus:border-slate-500"
                      />
                    </div>
                    <div className="sm:col-span-2 flex items-center gap-2 pb-2">
                      {education.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setEducation(education.filter((_, i) => i !== idx))}
                          title="Delete row"
                          className="text-rose-500 hover:text-rose-700 transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      )}
                      {idx === education.length - 1 && (
                        <button
                          type="button"
                          onClick={() => setEducation([...education, { qualification: '', institution: '', year: '' }])}
                          title="Add Educational Qualification"
                          className="text-slate-600 hover:text-black transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Professional Qualification */}
            <div className="space-y-4 pt-2">
              <label className="block text-xs font-medium text-slate-700">Professional Qualification</label>
              {experience.map((exp, idx) => (
                <div key={idx} className="space-y-2.5 pb-3 border-b border-slate-100 last:border-b-0">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                    <div className="sm:col-span-6">
                      <input
                        type="text"
                        placeholder="Designation"
                        value={exp.designation}
                        onChange={(e) => {
                          const next = [...experience];
                          next[idx] = { ...next[idx], designation: e.target.value };
                          setExperience(next);
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-500"
                      />
                    </div>
                    <div className="sm:col-span-3 space-y-1">
                      {idx === 0 && <label className="block text-xs font-medium text-slate-700">From</label>}
                      <input
                        type="text"
                        placeholder="DD/MM/YYYY"
                        value={exp.from}
                        onChange={(e) => {
                          const next = [...experience];
                          next[idx] = { ...next[idx], from: e.target.value };
                          setExperience(next);
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-500"
                      />
                    </div>
                    <div className="sm:col-span-3 space-y-1">
                      {idx === 0 && <label className="block text-xs font-medium text-slate-700">To</label>}
                      <input
                        type="text"
                        placeholder="DD/MM/YYYY"
                        value={exp.to}
                        onChange={(e) => {
                          const next = [...experience];
                          next[idx] = { ...next[idx], to: e.target.value };
                          setExperience(next);
                        }}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-500"
                      />
                    </div>
                  </div>

                  <textarea
                    rows={3}
                    placeholder="Brief about the roles and responsibilities handled"
                    value={exp.description}
                    onChange={(e) => {
                      const next = [...experience];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setExperience(next);
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-500 resize-y"
                  />

                  <div className="flex items-center justify-between gap-3">
                    <input
                      type="text"
                      placeholder="Company"
                      value={exp.company}
                      onChange={(e) => {
                        const next = [...experience];
                        next[idx] = { ...next[idx], company: e.target.value };
                        setExperience(next);
                      }}
                      className="max-w-xs w-full rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-slate-500"
                    />
                    <div className="flex items-center gap-2">
                      {experience.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setExperience(experience.filter((_, i) => i !== idx))}
                          title="Delete row"
                          className="text-rose-500 hover:text-rose-700 transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      )}
                      {idx === experience.length - 1 && (
                        <button
                          type="button"
                          onClick={() => setExperience([...experience, { designation: '', from: '', to: '', description: '', company: '' }])}
                          title="To add full set of row"
                          className="text-slate-600 hover:text-black transition-colors"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full border border-slate-900 bg-white text-slate-900 text-sm font-normal hover:bg-slate-900 hover:text-white transition-colors cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        ) : (
 <div className="flex items-center justify-center h-64 text-slate-400 font-medium">
 This section is coming soon.
 </div>
 )}
 </div>
 )}
 </div>

 </div>

 {/* Photo Crop & Position Modal */}
 {cropImageSrc && (
 <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 select-none">
 <div className="bg-white rounded-2xl border border-slate-200 max-w-sm w-full p-6 space-y-4 shadow-xl">
 <div className="flex items-center justify-between">
 <h3 className="font-outfit text-base font-semibold text-slate-900">Upload Profile Picture</h3>
 <button
 type="button"
 onClick={() => setCropImageSrc(null)}
 className="text-slate-400 hover:text-slate-600"
 >
 <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
 <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
 </svg>
 </button>
 </div>
 <p className="text-xs text-slate-500">Drag to position your photo and use the slider to zoom.</p>

 {/* Crop Frame */}
 <div
 className="relative mx-auto w-[260px] h-[260px] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 cursor-grab active:cursor-grabbing"
 onMouseDown={(e) => {
 setIsDraggingCrop(true);
 setDragStart({ x: e.clientX - cropOffset.x, y: e.clientY - cropOffset.y });
 }}
 onMouseMove={(e) => {
 if (!isDraggingCrop) return;
 setCropOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
 }}
 onMouseUp={() => setIsDraggingCrop(false)}
 onMouseLeave={() => setIsDraggingCrop(false)}
 onTouchStart={(e) => {
 const touch = e.touches[0];
 setIsDraggingCrop(true);
 setDragStart({ x: touch.clientX - cropOffset.x, y: touch.clientY - cropOffset.y });
 }}
 onTouchMove={(e) => {
 if (!isDraggingCrop) return;
 const touch = e.touches[0];
 setCropOffset({ x: touch.clientX - dragStart.x, y: touch.clientY - dragStart.y });
 }}
 onTouchEnd={() => setIsDraggingCrop(false)}
 >
 <img
 src={cropImageSrc}
 alt="Crop preview"
 draggable={false}
 className="w-full h-full object-cover pointer-events-none"
 style={{
 transform: `translate(${cropOffset.x}px, ${cropOffset.y}px) rotate(${cropRotation}deg) scale(${cropZoom})`,
 transformOrigin: 'center center'
 }}
 />
 <div className="absolute inset-0 pointer-events-none rounded-full border-2 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
 </div>

 {/* Zoom & Rotate Controls */}
 <div className="flex items-center gap-3 pt-1">
 <input
 type="range"
 min="1"
 max="3"
 step="0.05"
 value={cropZoom}
 onChange={(e) => setCropZoom(parseFloat(e.target.value))}
 className="flex-1 accent-slate-900 cursor-pointer"
 />
 <button
 type="button"
 onClick={() => setCropRotation((r) => (r + 90) % 360)}
 title="Rotate 90°"
 className="p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
 >
 <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
 <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
 </svg>
 </button>
 </div>

 <div className="flex items-center justify-end gap-2.5 pt-2">
 <button
 type="button"
 onClick={() => setCropImageSrc(null)}
 className="px-4 py-2 rounded-full border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
 >
 Cancel
 </button>
 <button
 type="button"
 onClick={handleApplyCrop}
 className="px-5 py-2 rounded-full bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors"
 >
 Upload
 </button>
 </div>
 </div>
 </div>
 )}

 {/* Delete Account Confirmation Modal */}
 {showDeleteModal && (
 <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
 <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 space-y-4 shadow-xl">
 <div className="flex items-center gap-3 text-rose-600">
 <svg className="w-6 h-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
 <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
 </svg>
 <h3 className="font-outfit text-lg font-semibold text-slate-900">Delete Account</h3>
 </div>
 <p className="text-sm text-slate-600">
 Are you sure you want to permanently delete your account? This action cannot be undone and all your data will be removed.
 </p>
 <div className="flex items-center justify-end gap-3 pt-2">
 <button
 type="button"
 onClick={() => setShowDeleteModal(false)}
 disabled={isDeleting}
 className="px-4 py-2 rounded-full border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
 >
 Cancel
 </button>
 <button
 type="button"
 onClick={handleDeleteAccount}
 disabled={isDeleting}
 className="px-4 py-2 rounded-full bg-rose-600 text-white text-sm font-medium hover:bg-rose-700 transition-colors disabled:opacity-50"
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
