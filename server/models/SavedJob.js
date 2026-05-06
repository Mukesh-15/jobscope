const mongoose = require('mongoose');

/**
 * SavedJob Schema
 * Stores jobs that a user has explicitly saved/bookmarked.
 * Job data is EMBEDDED (not a reference) so saved jobs persist
 * even if the original listing is scraped again differently.
 */
const savedJobSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // Embedded job data — snapshot at time of saving
    job: {
      title:              { type: String, required: true },
      company:            { type: String, required: true },
      location:           { type: String, default: 'India' },
      url:                { type: String, required: true },
      source:             { type: String, default: 'unknown' },
      description:        { type: String, default: '' },
      salary: {
        min:      { type: Number, default: null },
        max:      { type: Number, default: null },
        currency: { type: String, default: 'INR' },
        display:  { type: String, default: 'Not Disclosed' },
      },
      jobType:            { type: String, default: 'full-time' },
      postedAt:           { type: String, default: null },
      skills:             { type: [String], default: [] },
      experienceRequired: { type: Number, default: 0 },
    },
    // Optional personal note by the user
    notes: { type: String, default: '' },
  },
  {
    timestamps: true,
  }
);

// One user can't save the same URL twice
savedJobSchema.index({ user: 1, 'job.url': 1 }, { unique: true });

module.exports = mongoose.model('SavedJob', savedJobSchema);
