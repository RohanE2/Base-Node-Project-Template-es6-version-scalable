const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// Load RSA Keys and restore newlines that were escaped for .env storage
const JWT_PRIVATE_KEY = (process.env.JWT_PRIVATE_KEY || '').replace(/\\n/g, '\n');
const JWT_PUBLIC_KEY = (process.env.JWT_PUBLIC_KEY || '').replace(/\\n/g, '\n');
const JWT_EXPIRY = process.env.JWT_EXPIRY || '15m'; // Short-lived Access Token

function generateAccessToken(payload) {
  if (!JWT_PRIVATE_KEY) {
      throw new Error('JWT_PRIVATE_KEY is missing from environment variables');
  }
  try {
    // Sign using RS256 asymmetric encryption
    return jwt.sign(payload, JWT_PRIVATE_KEY, { 
        expiresIn: JWT_EXPIRY,
        algorithm: 'RS256'
    });
  } catch (error) {
    console.error("Error in access token generation", error);
    throw error;
  }
}

function verifyToken(token) {
  if (!JWT_PUBLIC_KEY) {
      throw new Error('JWT_PUBLIC_KEY is missing from environment variables');
  }
  try {
    // Verify using the Public Key
    return jwt.verify(token, JWT_PUBLIC_KEY, { algorithms: ['RS256'] });
  } catch (error) {
    console.error("Error in token verification", error);
    throw error;
  }
}

function generateRefreshToken() {
    // Generate a secure, URL-safe random hex string
    return crypto.randomBytes(40).toString('hex');
}

function generateFingerprint(ip, userAgent) {
    if (process.env.ENABLE_DEVICE_FINGERPRINTING !== 'true') return null;
    const data = `${ip}-${userAgent || 'unknown'}`;
    return crypto.createHash('sha256').update(data).digest('hex');
}

module.exports = {
  generateAccessToken,
  verifyToken,
  generateRefreshToken,
  generateFingerprint
};
