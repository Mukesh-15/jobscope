const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const {
  getJobs,
  getJobById,
  saveJob,
  getSavedJobs,
  unsaveJob,
  getSavedJobUrls,
} = require('../controllers/jobController');

// @route   GET /api/jobs
// @desc    Get paginated job listings
// @access  Private
router.get('/', protect, getJobs);

// @route   GET /api/jobs/saved/urls
// @desc    Get map of {url → savedJobId} for current user (used to highlight saved jobs)
// @access  Private
router.get('/saved/urls', protect, getSavedJobUrls);

// @route   GET /api/jobs/saved
// @desc    Get all saved jobs for the current user
// @access  Private
router.get('/saved', protect, getSavedJobs);

// @route   POST /api/jobs/save
// @desc    Save a job to the user's collection
// @access  Private
router.post('/save', protect, saveJob);

// @route   DELETE /api/jobs/saved/:id
// @desc    Remove a saved job (by SavedJob._id or by url)
// @access  Private
router.delete('/saved/:id', protect, unsaveJob);

// @route   GET /api/jobs/:id
// @desc    Get a job by ID
// @access  Private
router.get('/:id', protect, getJobById);

module.exports = router;
