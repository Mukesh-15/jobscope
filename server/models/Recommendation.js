const mongoose = require('mongoose');

/**
 * Recommendation Schema
 * Stores ML-ranked job recommendations per user.
 * Each document represents one job recommendation for one user at a point in time.
 */
const recommendationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
    },
    // Cosine similarity score from ML engine (0–1)
    score: {
      type: Number,
      required: true,
      min: 0,
      max: 1,
    },
    // Rank position in the recommendation list (1 = top)
    rank: {
      type: Number,
      default: 1,
    },
    // Whether this recommendation came from a manual trigger or daily cron
    trigger: {
      type: String,
      enum: ['daily', 'manual'],
      default: 'daily',
    },
    // Whether user has viewed or applied for the job
    status: {
      type: String,
      enum: ['new', 'viewed', 'saved', 'applied', 'dismissed'],
      default: 'new',
    },
  },
  {
    timestamps: true,
  }
);

// Compound index: fast lookup of latest recommendations per user
recommendationSchema.index({ user: 1, createdAt: -1 });

// Prevent exact duplicate recommendation entries
recommendationSchema.index({ user: 1, job: 1 }, { unique: false });

module.exports = mongoose.model('Recommendation', recommendationSchema);
