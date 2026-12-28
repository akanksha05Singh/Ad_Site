import React, { useState, useEffect } from 'react';
import { API_BASE_URL } from '../config';
import { INDIAN_STATES, CITIES } from '../constants/locations';
import { OCCUPATIONS } from '../constants/occupations';
import { SALARY_MIN_OPTIONS, SALARY_MAX_OPTIONS } from '../constants/salaries';

const OCCUPATION_OPTIONS = [...OCCUPATIONS, 'Others'];

export default function ListingModal({ isOpen, onClose, onListingCreated, onListingUpdated, initialData, user }) {
  if (!isOpen) return null;

  const [formData, setFormData] = useState({
    category: 'JOB',
    title: '',
    occupationCategory: 'Engineer',
    customOccupation: '',
    location: '',
    price: '25,000',
    maxPrice: '35,000',
    gender: 'Any',
    employmentType: 'Any', // 'Full time', 'Part time', 'Work from home', 'Any'
    companyName: '',
    companyWebsite: '',
    contactEmail: '',
    description: '',
    isFeatured: false,
    contactPerson: '',
    designation: '',
    contactPhone: '',
    phoneCountryCode: '+91',
    hidePhone: false,
    contactWhatsapp: '',
    whatsappCountryCode: '+91'
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fees, setFees] = useState({ standardAdFee: 0, featureAdFee: 0 });
  const [showPaymentStep, setShowPaymentStep] = useState(false);

  React.useEffect(() => {
    if (!isOpen || initialData) return;
    setShowPaymentStep(false);
    fetch(`${API_BASE_URL}/api/listings/fees`)
      .then(res => res.json())
      .then(data => {
        if (data.success && data.data) {
          setFees({
            standardAdFee: Number(data.data.standardAdFee) || 0,
            featureAdFee: Number(data.data.featureAdFee) || 0
          });
        }
      })
      .catch(() => {});
  }, [isOpen, initialData]);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setFormData({
          category: initialData.category ? initialData.category.toUpperCase() : 'JOB',
          title: initialData.title || '',
          occupationCategory: initialData.occupationCategory || 'Engineer',
          location: initialData.location || '',
          price: initialData.price ? initialData.price.toLocaleString('en-IN') : '25,000',
          maxPrice: initialData.maxPrice ? initialData.maxPrice.toLocaleString('en-IN') : '35,000',
          gender: initialData.gender || 'Any',
          employmentType: initialData.employmentType || 'Any',
          companyName: initialData.companyName || '',
          companyWebsite: initialData.companyWebsite || '',
          contactEmail: user?.email || initialData.contactEmail || '',
          description: initialData.description || '',
          isFeatured: initialData.isFeatured || false,
          contactPerson: initialData.contactPerson || '',
          designation: initialData.designation || '',
          contactPhone: (user?.phone || initialData.contactPhone || '').replace(/^\+91\s*/, ''),
          phoneCountryCode: initialData.phoneCountryCode || '+91',
          hidePhone: initialData.hidePhone || false,
          contactWhatsapp: initialData.contactWhatsapp || '',
          whatsappCountryCode: initialData.whatsappCountryCode || '+91'
        });
      } else {
        const cleanPhone = (user?.phone || '').replace(/^\+91\s*/, '');
        const cleanWhatsapp = (user?.whatsapp || '').replace(/^\+91\s*/, '');
        setFormData({
          category: 'JOB',
          title: '',
          occupationCategory: 'Engineer',
          location: user?.location || '',
          price: '25,000',
          maxPrice: '35,000',
          gender: 'Any',
          employmentType: 'Any',
          companyName: user?.companyName || '',
          companyWebsite: user?.website || '',
          contactEmail: user?.email || '',
          description: '',
          isFeatured: false,
          contactPerson: user?.name || '',
          designation: user?.designation || '',
          contactPhone: cleanPhone,
          phoneCountryCode: '+91',
          hidePhone: false,
          contactWhatsapp: cleanWhatsapp || cleanPhone,
          whatsappCountryCode: '+91'
        });
      }
    }
  }, [isOpen, initialData, user]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    let finalValue = type === 'checkbox' ? checked : value;
    if (name === 'contactWhatsapp') {
      finalValue = String(value).replace(/\D/g, '').slice(0, 10);
    }
    setFormData(prev => ({
      ...prev,
      [name]: finalValue
    }));
  };

  const handleEmploymentTypeToggle = (type) => {
    setFormData(prev => ({
      ...prev,
      employmentType: type
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.title.trim()) {
      setError('Job title is required');
      return;
    }

    if (!formData.description.trim()) {
      setError('Job description is required');
      return;
    }

    if (!initialData && !showPaymentStep) {
      setShowPaymentStep(true);
      return;
    }

    setLoading(true);

    try {
      const parsedMinPrice = parseInt(String(formData.price).replace(/[^0-9]/g, ''), 10) || 0;
      const parsedMaxPrice = parseInt(String(formData.maxPrice).replace(/[^0-9]/g, ''), 10) || 0;

      const payload = {
        title: formData.title,
        category: 'job',
        occupationCategory: formData.occupationCategory === 'Others'
          ? (formData.customOccupation?.trim() || 'Others')
          : formData.occupationCategory,
        location: formData.location || 'Bangalore',
        price: parsedMinPrice,
        maxPrice: parsedMaxPrice,
        gender: formData.gender,
        employmentType: formData.employmentType,
        workFromHome: formData.employmentType === 'Work from home',
        companyName: formData.companyName,
        companyWebsite: formData.companyWebsite,
        contactEmail: formData.contactEmail,
        description: formData.description,
        isFeatured: formData.isFeatured,
        contactPerson: formData.contactPerson,
        designation: formData.designation,
        contactPhone: formData.contactPhone,
        phoneCountryCode: formData.phoneCountryCode,
        hidePhone: formData.hidePhone,
        contactWhatsapp: formData.contactWhatsapp,
        whatsappCountryCode: formData.whatsappCountryCode,
        imageUrl: user?.profilePhoto || user?.avatar || ''
      };

      const url = initialData
        ? `${API_BASE_URL}/api/listings/${initialData._id}`
        : `${API_BASE_URL}/api/listings`;

      const method = initialData ? 'PUT' : 'POST';
      const token = localStorage.getItem('token');
      const headers = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(url, {
        method,
        headers,
        body: JSON.stringify(payload)
      });

      let data;
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        const text = await response.text();
        throw new Error(text && text.length < 200 ? text : `Server returned ${response.status} ${response.statusText}`);
      }

      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit job listing');
      }

      if (initialData && onListingUpdated) {
        onListingUpdated(data.data);
      } else if (onListingCreated) {
        onListingCreated(data.data);
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto font-sans" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      {/* Background backdrop */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div className="flex min-h-screen items-center justify-center p-4 sm:p-6 text-left">
        {/* White Card Container matching PDF layout */}
        <div className="relative w-full max-w-[620px] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8 z-10">

          {/* Close button top right */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 text-slate-400 hover:text-black p-1.5 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <form onSubmit={handleSubmit} className="p-6 sm:p-10 space-y-4 text-[14px] text-slate-800">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs font-medium text-red-600">
                {error}
              </div>
            )}

            {showPaymentStep ? (
              <div className="py-4 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
                  {/* STANDARD Card */}
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, isFeatured: false }))}
                    className={`text-left rounded-2xl border p-5 flex flex-col justify-between transition-all cursor-pointer ${
                      !formData.isFeatured
                        ? 'border-slate-900 ring-1 ring-slate-900 bg-white'
                        : 'border-slate-200 bg-white hover:border-slate-400'
                    }`}
                  >
                    <div className="space-y-3">
                      <h4 className="text-center font-outfit text-sm font-medium text-slate-900 tracking-wide">STANDARD</h4>
                      <ul className="space-y-2 text-xs text-slate-700">
                        <li className="flex items-start gap-2">
                          <span className="text-emerald-600 font-bold">✓</span>
                          <span>30 days listing visibility</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-emerald-600 font-bold">✓</span>
                          <span>Standard search placement</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-emerald-600 font-bold">✓</span>
                          <span>Direct candidate responses</span>
                        </li>
                      </ul>
                    </div>
                    <div className="pt-6 text-center text-base font-medium text-slate-900 tabular-nums">
                      {fees.standardAdFee.toFixed(2)}
                    </div>
                  </button>

                  {/* FEATURED Card */}
                  <button
                    type="button"
                    onClick={() => setFormData(prev => ({ ...prev, isFeatured: true }))}
                    className={`text-left rounded-2xl border p-5 flex flex-col justify-between transition-all cursor-pointer ${
                      formData.isFeatured
                        ? 'border-slate-900 ring-1 ring-slate-900 bg-white'
                        : 'border-slate-200 bg-white hover:border-slate-400'
                    }`}
                  >
                    <div className="space-y-3">
                      <h4 className="text-center font-outfit text-sm font-medium text-slate-900 tracking-wide">FEATURED</h4>
                      <ul className="space-y-2 text-xs text-slate-700">
                        <li className="flex items-start gap-2">
                          <span className="text-emerald-600 font-bold">✓</span>
                          <span>30 days listing visibility</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-emerald-600 font-bold">✓</span>
                          <span>High visibility on homepage</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-emerald-600 font-bold">✓</span>
                          <span>Starred Featured badge</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-emerald-600 font-bold">✓</span>
                          <span>Top rank in search results</span>
                        </li>
                      </ul>
                    </div>
                    <div className="pt-6 text-center text-base font-medium text-slate-900 tabular-nums">
                      {fees.featureAdFee.toFixed(2)}
                    </div>
                  </button>

                  {/* Summary / Pay Card */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-end space-y-5">
                    <div className="space-y-2 text-xs text-slate-800">
                      <div className="flex items-center justify-between gap-2">
                        <span>{formData.isFeatured ? 'Featured AD subscription' : 'Standard AD subscription'}</span>
                        <span className="tabular-nums">
                          {(formData.isFeatured ? fees.featureAdFee : fees.standardAdFee).toFixed(2)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span>GST</span>
                        <span className="tabular-nums border-b border-slate-400 pb-0.5">0.00</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1 font-medium text-slate-900">
                        <span>Total</span>
                        <span className="tabular-nums border-b border-slate-900 pb-0.5">
                          {(formData.isFeatured ? fees.featureAdFee : fees.standardAdFee).toFixed(2)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-center gap-2">
                      <button
                        type="submit"
                        disabled={loading}
                        className="px-8 py-2 rounded-full border border-slate-900 bg-white text-slate-900 text-sm font-normal hover:bg-slate-900 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {loading ? 'Posting...' : 'Pay'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowPaymentStep(false)}
                        disabled={loading}
                        className="text-xs text-slate-500 hover:text-slate-800"
                      >
                        Back
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
            <>
            {/* Row 1: Category* (Left) & Job title* (Right) */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-4 items-end">
              <div className="sm:col-span-5">
                <label className="block text-slate-800 text-[13.5px] font-medium mb-1">
                  Category<span className="text-red-500 font-bold ml-0.5">*</span>
                </label>
                <div className="relative">
                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    className="w-full h-10 px-3 pr-8 rounded-lg border border-slate-300 text-slate-700 bg-white text-[13.5px] focus:outline-none focus:border-slate-500 appearance-none cursor-pointer"
                  >
                    <option value="JOB">JOB</option>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              </div>

              <div className="sm:col-span-7">
                <label className="block text-slate-800 text-[13.5px] font-medium mb-1">
                  Job title<span className="text-red-500 font-bold ml-0.5">*</span>
                </label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="Eg. Front end full stack engineer"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-slate-800 placeholder-slate-400 text-[13.5px] focus:outline-none focus:border-slate-500"
                />
              </div>
            </div>

            {/* Row 2: Occupation* (Left) & Location* (Right) */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-4 items-end">
              <div className="sm:col-span-6">
                <label className="block text-slate-800 text-[13.5px] font-medium mb-1">
                  Occupation<span className="text-red-500 font-bold ml-0.5">*</span>
                </label>
                <div className="relative">
                  <select
                    name="occupationCategory"
                    value={formData.occupationCategory}
                    onChange={handleChange}
                    className="w-full h-10 px-3 pr-8 rounded-lg border border-slate-300 text-slate-700 bg-white text-[13.5px] focus:outline-none focus:border-slate-500 appearance-none cursor-pointer"
                  >
                    {OCCUPATION_OPTIONS.map(occ => (
                      <option key={occ} value={occ}>{occ}</option>
                    ))}
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              </div>

              <div className="sm:col-span-6">
                <label className="block text-slate-800 text-[13.5px] font-medium mb-1">
                  Location<span className="text-red-500 font-bold ml-0.5">*</span>
                </label>
                <div className="relative">
                  <select
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    className="w-full h-10 px-3 pr-8 rounded-lg border border-slate-300 text-slate-700 bg-white text-[13.5px] focus:outline-none focus:border-slate-500 appearance-none cursor-pointer"
                  >
                    <option value="">Select location</option>
                    <optgroup label="States">
                      {INDIAN_STATES.map(state => (
                        <option key={state} value={state}>{state}</option>
                      ))}
                    </optgroup>
                    <optgroup label="Cities">
                      {CITIES.map(city => (
                        <option key={city} value={city}>{city}</option>
                      ))}
                    </optgroup>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {formData.occupationCategory === 'Others' && (
              <div>
                <label className="block text-slate-800 text-[13.5px] font-medium mb-1">
                  Specify Occupation<span className="text-red-500 font-bold ml-0.5">*</span>
                </label>
                <input
                  type="text"
                  name="customOccupation"
                  value={formData.customOccupation || ''}
                  onChange={handleChange}
                  placeholder="Enter occupation"
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 text-slate-800 placeholder-slate-400 text-[13.5px] focus:outline-none focus:border-slate-500"
                />
              </div>
            )}

            {/* Row 3: Salary per month* (Min / Max) & Gender preference */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-4 items-end">
              <div className="sm:col-span-9">
                <label className="block text-slate-800 text-[13.5px] font-medium mb-1">
                  Salary per month<span className="text-red-500 font-bold ml-0.5">*</span>
                </label>
                <div className="grid grid-cols-2 gap-3 items-center">
                  {/* Min */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-700 text-[13.5px] shrink-0">Min</span>
                    <div className="relative flex-1 flex items-center h-10 rounded-lg border border-slate-300 bg-white overflow-hidden focus-within:border-slate-500">
                      <span className="pl-2.5 text-slate-600 text-[13px] select-none">₹</span>
                      <select
                        name="price"
                        value={formData.price}
                        onChange={handleChange}
                        className="w-full h-full px-1.5 pr-6 bg-transparent text-slate-700 text-[13px] text-right tabular-nums focus:outline-none appearance-none cursor-pointer"
                      >
                        {SALARY_MIN_OPTIONS.map(opt => (
                          <option key={opt} value={opt} className="text-right">{opt}</option>
                        ))}
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-1.5 text-slate-400">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                  </div>

                  {/* Max */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-700 text-[13.5px] shrink-0">Max</span>
                    <div className="relative flex-1 flex items-center h-10 rounded-lg border border-slate-300 bg-white overflow-hidden focus-within:border-slate-500">
                      <span className="pl-2.5 text-slate-600 text-[13px] select-none">₹</span>
                      <select
                        name="maxPrice"
                        value={formData.maxPrice}
                        onChange={handleChange}
                        className="w-full h-full px-1.5 pr-6 bg-transparent text-slate-700 text-[13px] text-right tabular-nums focus:outline-none appearance-none cursor-pointer"
                      >
                        {SALARY_MAX_OPTIONS.filter(opt => (Number(String(opt).replace(/[^0-9]/g, '')) || 0) >= (Number(String(formData.price || '').replace(/[^0-9]/g, '')) || 0)).map(opt => (
                          <option key={opt} value={opt} className="text-right">{opt}</option>
                        ))}
                      </select>
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-1.5 text-slate-400">
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Gender preference */}
              <div className="sm:col-span-3">
                <label className="block text-slate-800 text-[13.5px] font-medium mb-1">
                  Gender preference
                </label>
                <div className="relative">
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={handleChange}
                    className="w-full h-10 px-3 pr-8 rounded-lg border border-slate-300 text-slate-700 bg-white text-[13.5px] focus:outline-none focus:border-slate-500 appearance-none cursor-pointer"
                  >
                    <option value="Any">Any</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                  <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Employment Type Checkboxes */}
            <div className="pt-1 space-y-2">
              {['Full time', 'Part time', 'Work from home', 'Any'].map(type => {
                const isChecked = formData.employmentType === type;
                return (
                  <label key={type} className="flex items-center gap-2.5 cursor-pointer text-[13.5px] text-slate-800">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleEmploymentTypeToggle(type)}
                      className="w-4 h-4 rounded border-slate-300 text-black focus:ring-black cursor-pointer"
                    />
                    <span>{type}</span>
                  </label>
                );
              })}
            </div>

            {/* Company name */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-center pt-1">
              <label className="sm:col-span-4 text-slate-800 text-[13.5px] font-normal">
                Company name
              </label>
              <div className="sm:col-span-8">
                <input
                  type="text"
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleChange}
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-slate-800 text-[13.5px] focus:outline-none focus:border-slate-500"
                />
              </div>
            </div>

            {/* Company website */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-center">
              <label className="sm:col-span-4 text-slate-800 text-[13.5px] font-normal">
                Company website
              </label>
              <div className="sm:col-span-8">
                <input
                  type="text"
                  name="companyWebsite"
                  value={formData.companyWebsite}
                  onChange={handleChange}
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-slate-800 text-[13.5px] focus:outline-none focus:border-slate-500"
                />
              </div>
            </div>

            {/* Email (Taken from registered profile, non-editable) */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-center">
              <label className="sm:col-span-4 text-slate-800 text-[13.5px] font-normal">
                Email
              </label>
              <div className="sm:col-span-8">
                <input
                  type="email"
                  name="contactEmail"
                  value={formData.contactEmail}
                  readOnly
                  title="Email is taken from your registered profile and cannot be edited"
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-300 bg-slate-50 text-slate-600 text-[13.5px] cursor-not-allowed focus:outline-none"
                />
              </div>
            </div>

            {/* Job description */}
            <div className="pt-2">
              <label className="block text-slate-800 text-[13.5px] font-normal mb-1.5">
                Job discription
              </label>
              <textarea
                name="description"
                rows="7"
                value={formData.description}
                onChange={handleChange}
                className="w-full p-3.5 rounded-xl border border-slate-300 text-slate-800 text-[13.5px] focus:outline-none focus:border-slate-500 resize-y min-h-[120px]"
              />
            </div>

            {/* Featured jobs checkbox + bullet notes */}
            <div className="pt-2">
              <label className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  name="isFeatured"
                  checked={formData.isFeatured}
                  onChange={handleChange}
                  className="w-4 h-4 mt-0.5 rounded border-slate-300 text-black focus:ring-black cursor-pointer"
                />
                <span className="text-[13.5px] font-medium text-slate-900">Featured jobs</span>
              </label>
              <ul className="list-disc list-inside pl-6 mt-1 text-[12.5px] text-slate-700 space-y-0.5">
                <li>High visibility</li>
                <li>Displayed in homepage in the order of date posted</li>
                <li>Marked with eye catching star symbol to stand out from regular organic listing</li>
              </ul>
            </div>

            {/* Contact person for this position */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-center pt-2">
              <label className="sm:col-span-5 text-slate-800 text-[13.5px] font-normal">
                Contact person for this position
              </label>
              <div className="sm:col-span-7">
                <input
                  type="text"
                  name="contactPerson"
                  value={formData.contactPerson}
                  onChange={handleChange}
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-slate-800 text-[13.5px] focus:outline-none focus:border-slate-500"
                />
              </div>
            </div>

            {/* Designation */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-center">
              <label className="sm:col-span-5 text-slate-800 text-[13.5px] font-normal">
                Designation
              </label>
              <div className="sm:col-span-7">
                <input
                  type="text"
                  name="designation"
                  value={formData.designation}
                  onChange={handleChange}
                  className="w-full h-10 px-3.5 rounded-lg border border-slate-300 text-slate-800 text-[13.5px] focus:outline-none focus:border-slate-500"
                />
              </div>
            </div>

            {/* Phone (Taken from registered profile, non-editable) */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-center">
              <label className="sm:col-span-3 text-slate-800 text-[13.5px] font-normal">
                Phone
              </label>
              <div className="sm:col-span-6 flex items-center">
                <div className="flex items-center w-full h-10 border border-slate-300 rounded-lg overflow-hidden bg-slate-50">
                  <div className="flex items-center px-2.5 bg-slate-100 border-r border-slate-300 text-slate-600 text-[13px] shrink-0">
                    <span>IN +91</span>
                    <svg className="w-3.5 h-3.5 ml-1 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                  <input
                    type="tel"
                    name="contactPhone"
                    value={formData.contactPhone}
                    readOnly
                    title="Phone is taken from your registered profile and cannot be edited"
                    placeholder="From registered profile"
                    className="w-full h-full px-3 bg-slate-50 text-slate-600 placeholder-slate-400 text-[13.5px] cursor-not-allowed focus:outline-none"
                  />
                </div>
              </div>
              <div className="sm:col-span-3 flex items-center">
                <label className="flex items-center gap-2 cursor-pointer text-[13.5px] text-slate-700">
                  <input
                    type="checkbox"
                    name="hidePhone"
                    checked={formData.hidePhone}
                    onChange={handleChange}
                    className="w-4 h-4 rounded border-slate-300 text-black focus:ring-black cursor-pointer"
                  />
                  <span>Hide</span>
                </label>
              </div>
            </div>

            {/* Whatsapp */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-center">
              <label className="sm:col-span-3 text-slate-800 text-[13.5px] font-normal">
                Whatsapp
              </label>
              <div className="sm:col-span-6 flex items-center">
                <div className="flex items-center w-full h-10 border border-slate-300 rounded-lg overflow-hidden bg-white">
                  <div className="flex items-center px-2.5 bg-slate-50 border-r border-slate-300 text-slate-700 text-[13px] shrink-0">
                    <span>IN +91</span>
                    <svg className="w-3.5 h-3.5 ml-1 text-slate-500" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    name="contactWhatsapp"
                    value={formData.contactWhatsapp}
                    onChange={handleChange}
                    placeholder="10 digit number"
                    className="w-full h-full px-3 text-slate-800 placeholder-slate-400 text-[13.5px] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Submit / Post Button */}
            <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-lg border border-slate-300 text-[13.5px] font-normal text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2.5 rounded-lg bg-black text-white text-[13.5px] font-normal hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {loading ? (initialData ? 'Saving...' : 'Posting...') : (initialData ? 'Save Job' : 'Post Job')}
              </button>
            </div>
            </>
            )}

          </form>
        </div>
      </div>
    </div>
  );
}
