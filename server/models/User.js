const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * User Schema
 * Stores authentication data, resume metadata, and extracted NLP results.
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // Never return password in queries by default
    },
    // Email OTP verification
    otp: { type: String, select: false },
    otpExpiry: { type: Date, select: false },
    isVerified: { type: Boolean, default: false },
    // Resume data
    resumeFilePath: { type: String, default: null },
    resumeFileName: { type: String, default: null },
    // NLP-extracted data from resume
    extractedSkills: {
      type: [String],
      default: [],
    },
    extractedExperience: {
      years: { type: Number, default: 0 },
      roles: { type: [String], default: [] },
      level: {
        type: String,
        enum: ['fresher', 'junior', 'mid', 'senior', 'lead', 'unknown'],
        default: 'unknown',
      },
    },
    // Notification preferences
    emailNotifications: { type: Boolean, default: true },
    lastRecommendationEmail: { type: Date, default: null },
    // Preferred job location (used for personalised job search)
    preferredLocation: { type: String, default: 'india', trim: true },
  },
  {
    timestamps: true,
  }
);

// ── Pre-save hook: hash password before saving ──────────────────────────────
// NOTE: In Mongoose 7+, async pre-hooks do NOT receive `next`.
// Simply return early to skip, or throw to propagate an error.
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

// ── Instance method: compare plain password with hashed ────────────────────
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
