const express = require('express');
const router = express.Router();
const protect = require('../middleware/authMiddleware');
const { getInsights } = require('../controllers/insightsController');

// @route   GET /api/insights
// @desc    Get aggregated market insights for dashboard charts
// @access  Private
router.get('/', protect, getInsights);

module.exports = router;
