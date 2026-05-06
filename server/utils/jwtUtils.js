const jwt = require('jsonwebtoken');

/**
 * Generates a signed JWT access token.
 * @param {object} payload - Data to embed (e.g. { id, email })
 * @param {string} expiresIn - Token TTL (default: 7 days)
 * @returns {string} Signed JWT token
 */
const generateToken = (payload, expiresIn = '7d') => {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn });
};

/**
 * Verifies a JWT token and returns the decoded payload.
 * @param {string} token
 * @returns {object} Decoded payload
 * @throws JWT verification error if invalid/expired
 */
const verifyToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET);
};

module.exports = { generateToken, verifyToken };
