const mongoose = require('mongoose');
const crypto = require('crypto');

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please fill a valid email address'
    ]
  },
  passwordHash: {
    type: String,
    required: [true, 'Password is required']
  },
  avatar: {
    type: String,
    default: ''
  },
  profilePhoto: {
    type: String,
    default: ''
  },
  phone: {
    type: String,
    default: ''
  },
  whatsapp: {
    type: String,
    default: ''
  },
  website: {
    type: String,
    default: ''
  },
  companyName: {
    type: String,
    default: ''
  },
  role: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },
  status: {
    type: String,
    enum: ['active', 'suspended', 'blocked'],
    default: 'active'
  },
  suspensionEndDate: {
    type: Date
  },
  bookmarks: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Listing'
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  phoneVerified: {
    type: Boolean,
    default: false
  },
  phoneOtp: {
    type: String
  },
  phoneOtpExpiry: {
    type: Date
  },
  location: {
    type: String,
    default: ''
  },
  linkedin: {
    type: String,
    default: ''
  },
  companyAbout: {
    type: String,
    default: ''
  },
  careerSummary: {
    type: String,
    default: ''
  },
  education: [{
    qualification: { type: String, default: '' },
    institution: { type: String, default: '' },
    year: { type: String, default: '' }
  }],
  experience: [{
    designation: { type: String, default: '' },
    from: { type: String, default: '' },
    to: { type: String, default: '' },
    description: { type: String, default: '' },
    company: { type: String, default: '' }
  }],
  verificationToken: {
    type: String
  },
  verificationTokenExpiry: {
    type: Date
  },
  resetPasswordToken: {
    type: String
  },
  resetPasswordExpiry: {
    type: Date
  },
  status: {
    type: String,
    enum: ['active', 'suspended', 'blocked', 'deleted'],
    default: 'active'
  },
  suspendedUntil: {
    type: Date
  },
  suspendedDays: {
    type: Number,
    default: 0
  }
});

// Helper static method to hash passwords using built-in crypto
UserSchema.statics.hashPassword = function(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
};

// Instance method to check password validity
UserSchema.methods.matchPassword = function(enteredPassword) {
  const hash = crypto.createHash('sha256').update(enteredPassword).digest('hex');
  return this.passwordHash === hash;
};

module.exports = mongoose.model('User', UserSchema);
