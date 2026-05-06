const express = require('express');
const router = express.Router();
const { signup, verifyOTP, login, getMe, resendOTP } = require('../controllers/authController');
const protect = require('../middleware/authMiddleware');

// @route   POST /api/auth/signup
// @desc    Register user, send OTP
// @access  Public
router.post('/signup', signup);

// @route   POST /api/auth/verify-otp
// @desc    Verify OTP and issue JWT
// @access  Public
router.post('/verify-otp', verifyOTP);

// @route   POST /api/auth/login
// @desc    Login with password, send OTP
// @access  Public
router.post('/login', login);

// @route   POST /api/auth/resend-otp
// @desc    Resend OTP to email
// @access  Public
router.post('/resend-otp', resendOTP);

// @route   GET /api/auth/me
// @desc    Get authenticated user profile
// @access  Private
router.get('/me', protect, getMe);

module.exports = router;
