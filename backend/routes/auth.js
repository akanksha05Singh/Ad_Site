const express = require('express');
const router = express.Router();
const User = require('../models/User');
const sendEmail = require('../utils/sendEmail');

const sanitizeUser = (user) => {
  return {
    id: user._id,
    _id: user._id,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
    profilePhoto: user.profilePhoto || user.avatar || '',
    phone: user.phone || '',
    whatsapp: user.whatsapp || '',
    website: user.website || '',
    companyName: user.companyName || '',
    companyAbout: user.companyAbout || '',
    careerSummary: user.careerSummary || '',
    education: Array.isArray(user.education) ? user.education : [],
    experience: Array.isArray(user.experience) ? user.experience : [],
    location: user.location || '',
    linkedin: user.linkedin || '',
    isVerified: Boolean(user.isVerified),
    phoneVerified: Boolean(user.phoneVerified),
    role: user.role,
    bookmarks: user.bookmarks,
    createdAt: user.createdAt
  };
};

// @route   POST /api/auth/signup
// @desc    Register a new user
// @access  Public
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password, role, provider } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, error: 'Please provide name, email, and password' });
    }

    // Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      if (userExists.status === 'blocked') {
        return res.status(403).json({ success: false, error: 'This email is blocked by admin.' });
      }
      const suspendDate = userExists.suspendedUntil || userExists.suspensionEndDate;
      if (userExists.status === 'suspended' && suspendDate && new Date() < new Date(suspendDate)) {
        return res.status(403).json({ success: false, error: 'This email is currently suspended by admin.' });
      }
      if (userExists.status === 'deleted') {
        userExists.name = name;
        userExists.passwordHash = User.hashPassword(password);
        userExists.status = 'active';
        userExists.suspendedUntil = undefined;
        userExists.suspensionEndDate = undefined;
        await userExists.save();
        return res.status(200).json({
          success: true,
          token: userExists._id.toString(),
          user: sanitizeUser(userExists)
        });
      }
      return res.status(400).json({ success: false, error: 'Email already registered' });
    }

    const emailDomain = email.split('@')[1];
    if (emailDomain === 'freeads.no' && email !== 'admin@freeads.no') {
      return res.status(403).json({
        success: false,
        error: 'Not all @freeads.no emails are accepted. Only admin@freeads.no is allowed.'
      });
    }

    // Domain restriction: Administrator accounts require a verified admin@freeads.no email
    if (role === 'admin') {
      if (email !== 'admin@freeads.no') {
        return res.status(403).json({
          success: false,
          error: 'Administrator accounts can only be registered using the admin@freeads.no email address. Please use a different role or contact your system administrator.'
        });
      }
    }

    // Handle Social Provider Bypass
    if (provider) {
      const passwordHash = User.hashPassword(password || Math.random().toString(36).slice(-8));
      const newUser = new User({
        name,
        email,
        passwordHash,
        role: role || 'user',
        avatar: `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(name)}`,
        isVerified: true // automatically verified
      });
      const savedUser = await newUser.save();
      return res.status(201).json({
        success: true,
        token: savedUser._id,
        user: sanitizeUser(savedUser)
      });
    }

    // Standard Email Flow (Requires Verification)
    const passwordHash = User.hashPassword(password);

    // Generate 6-digit code
    const verificationToken = Math.floor(100000 + Math.random() * 900000).toString();
    const verificationTokenExpiry = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

    const newUser = new User({
      name,
      email,
      passwordHash,
      role: role || 'user',
      avatar: `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(name)}`,
      isVerified: false,
      verificationToken,
      verificationTokenExpiry
    });

    const savedUser = await newUser.save();

    const emailSent = await sendEmail({
      to: email,
      subject: 'Welcome to FreeAds! Verify your email',
      html: `<h2>Welcome to FreeAds!</h2><p>Your verification code is: <strong>${verificationToken}</strong></p><p>This code will expire in 15 minutes.</p>`
    });

    if (!emailSent) {
      console.error('Failed to send verification email');
    }

    return res.status(201).json({
      success: true,
      message: 'Verification required. Please check your email.',
      userId: savedUser._id,

    });
  } catch (error) {
    console.error('Signup error:', error);
    // Handle Mongoose validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ success: false, error: messages.join(', ') });
    }
    // Handle MongoDB duplicate key errors
    if (error.code === 11000) {
      return res.status(400).json({ success: false, error: 'Email already exists' });
    }
    return res.status(500).json({ success: false, error: 'Server error during signup' });
  }
});

// @route   POST /api/auth/login
// @desc    Authenticate user and get token
// @access  Public
router.post('/login', async (req, res) => {
  try {
    const password = req.body.password;
    const email = req.body.email?.trim().toLowerCase();

    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Please provide email and password' });
    }

    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    // Match password
    const isMatch = user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    // Check if user is blocked, suspended, or deleted
    if (user.status === 'blocked') {
      return res.status(403).json({ success: false, error: 'Your account has been permanently blocked by an administrator. Please contact support.' });
    }
    if (user.status === 'deleted') {
      return res.status(403).json({ success: false, error: 'Account was deleted. Please sign up again to rejoin.' });
    }
    if (user.status === 'suspended') {
      const suspendDate = user.suspendedUntil || user.suspensionEndDate;
      if (suspendDate && new Date() < new Date(suspendDate)) {
        const endDate = new Date(suspendDate).toLocaleDateString();
        return res.status(403).json({ success: false, error: `Your account is suspended until ${endDate}. Please contact support.` });
      } else {
        // Suspension expired, reactivate
        user.status = 'active';
        user.suspendedUntil = undefined;
        user.suspensionEndDate = undefined;
        await user.save();
      }
    }

    // Check if verified
    if (!user.isVerified) {
      return res.status(401).json({
        success: false,
        error: 'Email not verified. Please verify your email first.',
        requiresVerification: true,
        userId: user._id
      });
    }

    return res.status(200).json({
      success: true,
      token: user._id,
      user: sanitizeUser(user)
    });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, error: 'Server error during login' });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user profile
// @access  Private (using authorization header)
router.get('/me', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: 'Not authorized, token missing' });
    }

    const token = authHeader.split(' ')[1];

    // In our simplified auth, the token is the user ID
    const user = await User.findById(token).populate('bookmarks');
    if (!user) {
      return res.status(401).json({ success: false, error: 'Not authorized, user not found' });
    }

    return res.status(200).json({
      success: true,
      user: sanitizeUser(user)
    });
  } catch (error) {
    console.error('Get profile error:', error);
    return res.status(500).json({ success: false, error: 'Server error fetching user profile' });
  }
});

// @route   PUT /api/auth/profile
// @desc    Update user profile (photo, phone, WhatsApp, company, etc.)
// @access  Private
router.put('/profile', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: 'Not authorized, token missing' });
    }

    const token = authHeader.split(' ')[1];
    const user = await User.findById(token);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const { name, phone, whatsapp, website, companyName, companyAbout, careerSummary, education, experience, profilePhoto, location, linkedin, oldPassword, newPassword } = req.body;
    if (name) user.name = name;
    if (phone !== undefined) {
      if (phone !== user.phone) {
        user.phoneVerified = false;
      }
      user.phone = phone;
    }
    if (whatsapp !== undefined) user.whatsapp = whatsapp;
    if (website !== undefined) user.website = website;
    if (companyName !== undefined) user.companyName = companyName;
    if (companyAbout !== undefined) user.companyAbout = companyAbout;
    if (careerSummary !== undefined) user.careerSummary = careerSummary;
    if (Array.isArray(education)) user.education = education;
    if (Array.isArray(experience)) user.experience = experience;
    if (location !== undefined) user.location = location;
    if (linkedin !== undefined) {
      const trimmedLinkedin = linkedin.trim();
      if (trimmedLinkedin && !/^(https?:\/\/)?(www\.)?linkedin\.com\/(in|company|pub|school)\/[a-zA-Z0-9_-]+/i.test(trimmedLinkedin)) {
        return res.status(400).json({ success: false, error: 'Please enter a valid LinkedIn URL (e.g., https://linkedin.com/in/username)' });
      }
      user.linkedin = trimmedLinkedin;
    }
    if (profilePhoto !== undefined) {
      user.profilePhoto = profilePhoto;
      user.avatar = profilePhoto; // Also set avatar so it syncs everywhere
    }

    if (newPassword) {
      if (!oldPassword) {
        return res.status(400).json({ success: false, error: 'Old password is required to set a new password' });
      }
      if (!user.matchPassword(oldPassword)) {
        return res.status(400).json({ success: false, error: 'Incorrect old password' });
      }
      if (newPassword.length < 6) {
        return res.status(400).json({ success: false, error: 'New password must be at least 6 characters' });
      }
      user.passwordHash = User.hashPassword(newPassword);
    }

    await user.save();

    return res.status(200).json({
      success: true,
      user: sanitizeUser(user)
    });
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({ success: false, error: 'Failed to update profile' });
  }
});

// @route   POST /api/auth/send-phone-otp
// @desc    Send 6-digit OTP to verify phone number
// @access  Private
router.post('/send-phone-otp', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: 'Not authorized, token missing' });
    }
    const token = authHeader.split(' ')[1];
    const user = await User.findById(token);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const { phone } = req.body;
    if (!phone || phone.replace(/\D/g, '').length < 10) {
      return res.status(400).json({ success: false, error: 'Please enter a valid 10-digit phone number' });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    user.phone = phone;
    user.phoneVerified = false;
    user.phoneOtp = otp;
    user.phoneOtpExpiry = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    console.log(`[Phone OTP] Sent code ${otp} to ${phone}`);
    return res.status(200).json({
      success: true,
      message: 'Verification code sent',
      devOtp: otp
    });
  } catch (error) {
    console.error('Send phone OTP error:', error);
    return res.status(500).json({ success: false, error: 'Failed to send verification code' });
  }
});

// @route   POST /api/auth/verify-phone-otp
// @desc    Verify 6-digit phone OTP
// @access  Private
router.post('/verify-phone-otp', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: 'Not authorized, token missing' });
    }
    const token = authHeader.split(' ')[1];
    const user = await User.findById(token);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    const { otp } = req.body;
    if (!otp || user.phoneOtp !== otp.trim() || !user.phoneOtpExpiry || user.phoneOtpExpiry < new Date()) {
      return res.status(400).json({ success: false, error: 'Invalid or expired verification code' });
    }

    user.phoneVerified = true;
    user.phoneOtp = undefined;
    user.phoneOtpExpiry = undefined;
    await user.save();

    return res.status(200).json({
      success: true,
      user: sanitizeUser(user)
    });
  } catch (error) {
    console.error('Verify phone OTP error:', error);
    return res.status(500).json({ success: false, error: 'Failed to verify code' });
  }
});

// @route   DELETE /api/auth/account
// @desc    Permanently delete user account
// @access  Private
router.delete('/account', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: 'Not authorized, token missing' });
    }

    const token = authHeader.split(' ')[1];
    const user = await User.findById(token);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    user.status = 'deleted';
    await user.save();

    return res.status(200).json({ success: true, message: 'Account deactivated' });
  } catch (error) {
    console.error('Delete account error:', error);
    return res.status(500).json({ success: false, error: 'Failed to delete account' });
  }
});

// @route   POST /api/auth/bookmark/:listingId
// @desc    Add or remove a bookmark
// @access  Private
router.post('/bookmark/:listingId', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: 'Not authorized' });
    }

    const token = authHeader.split(' ')[1];
    const user = await User.findById(token);
    if (!user) {
      return res.status(401).json({ success: false, error: 'User not found' });
    }

    const listingId = req.params.listingId;
    const isBookmarked = user.bookmarks.includes(listingId);

    if (isBookmarked) {
      user.bookmarks = user.bookmarks.filter(id => id.toString() !== listingId);
    } else {
      user.bookmarks.push(listingId);
    }

    await user.save();

    return res.status(200).json({
      success: true,
      bookmarks: user.bookmarks,
      isBookmarked: !isBookmarked
    });
  } catch (error) {
    console.error('Bookmark error:', error);
    return res.status(500).json({ success: false, error: 'Server error processing bookmark' });
  }
});

// @route   POST /api/auth/verify-email
// @desc    Verify user email code
// @access  Public
router.post('/verify-email', async (req, res) => {
  try {
    const { userId, code } = req.body;

    if (!userId || !code) {
      return res.status(400).json({ success: false, error: 'Missing user ID or verification code' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    if (user.isVerified) {
      return res.status(400).json({ success: false, error: 'User is already verified' });
    }

    if (user.verificationToken !== code) {
      return res.status(400).json({ success: false, error: 'Invalid verification code' });
    }

    if (new Date() > user.verificationTokenExpiry) {
      return res.status(400).json({ success: false, error: 'Verification code has expired' });
    }

    // Success
    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpiry = undefined;
    await user.save();

    return res.status(200).json({
      success: true,
      token: user._id,
      user: sanitizeUser(user)
    });
  } catch (error) {
    console.error('Verification error:', error);
    return res.status(500).json({ success: false, error: 'Server error during verification' });
  }
});

// @route   POST /api/auth/resend-verification
// @desc    Resend verification code
// @access  Public
router.post('/resend-verification', async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ success: false, error: 'User ID is required' });

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ success: false, error: 'User not found' });
    if (user.isVerified) return res.status(400).json({ success: false, error: 'User is already verified' });

    // Generate new code
    const verificationToken = Math.floor(100000 + Math.random() * 900000).toString();
    user.verificationToken = verificationToken;
    user.verificationTokenExpiry = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const emailSent = await sendEmail({
      to: user.email,
      subject: 'FreeAds: New Verification Code',
      html: `<h2>Verify your email</h2><p>Your new verification code is: <strong>${verificationToken}</strong></p><p>This code will expire in 15 minutes.</p>`
    });

    if (!emailSent) {
      console.error('Failed to send resend verification email');
    }

    return res.status(200).json({
      success: true,
      message: 'Verification code resent. Please check your email.',
    });
  } catch (error) {
    console.error('Resend verification error:', error);
    return res.status(500).json({ success: false, error: 'Server error while resending code' });
  }
});

// @route   POST /api/auth/forgot-password
// @desc    Request a password reset
// @access  Public
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, error: 'Email is required' });

    const user = await User.findOne({ email });
    if (!user) {
      // Return success even if user doesn't exist for security reasons (don't leak emails)
      // but for this MVP we'll log it to console so the dev can see it
      return res.status(200).json({ success: true, message: 'If email exists, reset link sent' });
    }

    // Generate 6-digit code
    const resetToken = Math.floor(100000 + Math.random() * 900000).toString();
    const resetTokenExpiry = new Date(Date.now() + 15 * 60 * 1000); // 15 mins

    user.resetPasswordToken = resetToken;
    user.resetPasswordExpiry = resetTokenExpiry;
    await user.save();

    const emailSent = await sendEmail({
      to: user.email,
      subject: 'FreeAds: Password Reset Request',
      html: `<h2>Password Reset Request</h2><p>Your password reset code is: <strong>${resetToken}</strong></p><p>If you did not request this, please ignore this email. This code will expire in 15 minutes.</p>`
    });

    if (!emailSent) {
      console.error('Failed to send password reset email');
    }

    return res.status(200).json({
      success: true,
      message: 'If email exists, reset link sent. Please check your email.',

    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({ success: false, error: 'Server error during password reset request' });
  }
});

// @route   POST /api/auth/reset-password
// @desc    Reset password using token
// @access  Public
router.post('/reset-password', async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;

    if (!email || !code || !newPassword) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found or invalid code' });
    }

    if (user.resetPasswordToken !== code) {
      return res.status(400).json({ success: false, error: 'Invalid reset code' });
    }

    if (new Date() > user.resetPasswordExpiry) {
      return res.status(400).json({ success: false, error: 'Reset code has expired' });
    }

    // Hash the new password and clear the token
    user.passwordHash = User.hashPassword(newPassword);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpiry = undefined;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Password successfully reset'
    });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({ success: false, error: 'Server error during password reset' });
  }
});

module.exports = router;
