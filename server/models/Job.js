const mongoose = require('mongoose');

/**
 * Job Schema
 * Stores scraped or seeded job listings used for matching and recommendations.
 */
const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Job title is required'],
      trim: true,
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    skills: {
      type: [String],
      default: [],
    },
    location: {
      type: String,
      default: 'Remote',
      trim: true,
    },
    // Experience in years (e.g., 2 means "2+ years")
    experienceRequired: {
      type: Number,
      default: 0,
      min: 0,
    },
    // Salary in INR (annual), null if not disclosed
    salary: {
      min: { type: Number, default: null },
      max: { type: Number, default: null },
      currency: { type: String, default: 'INR' },
      display: { type: String, default: 'Not Disclosed' },
    },
    jobType: {
      type: String,
      enum: ['full-time', 'part-time', 'internship', 'contract', 'freelance'],
      default: 'full-time',
    },
    source: {
      type: String,
      enum: ['linkedin', 'naukri', 'indeed', 'internshala', 'unstop', 'adzuna', 'remotive', 'seed', 'unknown'],
      default: 'adzuna',
    },
    url: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
    postedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
  }
);

// Unique index on URL — real Adzuna jobs each have a unique redirect_url
jobSchema.index({ url: 1 }, { unique: true, sparse: true });

// Compound fallback index for seed/mock data (no URL)
jobSchema.index({ title: 1, company: 1, source: 1 });

// Text search index
jobSchema.index({ title: 'text', description: 'text', skills: 'text' });

module.exports = mongoose.model('Job', jobSchema);
