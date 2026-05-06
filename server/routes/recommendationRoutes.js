const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const {
  getRecommendations,
  refreshRecommendations,
  updateRecommendationStatus,
} = require('../controllers/recommendationController');

// @route   GET /api/recommendations
// @desc    Get user's job recommendations
// @access  Private
router.get('/', protect, getRecommendations);

// @route   POST /api/recommendations/refresh
// @desc    Trigger ML recommendation refresh
// @access  Private
router.post('/refresh', protect, refreshRecommendations);

// @route   PATCH /api/recommendations/:id/status
// @desc    Update recommendation status (viewed, saved, applied)
// @access  Private
router.patch('/:id/status', protect, updateRecommendationStatus);

module.exports = router;
