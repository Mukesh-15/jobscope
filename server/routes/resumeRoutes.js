const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');
const { uploadResume, getResumeData } = require('../controllers/resumeController');

// @route   POST /api/resume/upload
// @desc    Upload resume file + trigger NLP extraction
// @access  Private
router.post('/upload', protect, upload.single('resume'), uploadResume);

// @route   GET /api/resume/data
// @desc    Get user's extracted skills and experience
// @access  Private
router.get('/data', protect, getResumeData);

module.exports = router;
