const crypto = require('crypto');
const { StatusCodes } = require('http-status-codes');
const { ErrorResponse } = require('../utils/common');

function csrfProtection(req, res, next) {
    // Safe methods don't need CSRF protection
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
        return next();
    }

    const tokenFromCookie = req.cookies['csrf-token'];
    const tokenFromHeader = req.headers['x-csrf-token'];
    
    if (!tokenFromCookie || !tokenFromHeader || tokenFromCookie !== tokenFromHeader) {
        ErrorResponse.error = 'Invalid CSRF Token';
        ErrorResponse.message = 'Forbidden: CSRF verification failed';
        return res.status(StatusCodes.FORBIDDEN).json(ErrorResponse);
    }

    next();
}

function generateCsrfToken(req, res) {
    // Generate a cryptographically secure random token
    const csrfToken = crypto.randomBytes(32).toString('hex');
    
    // Set the token as an HttpOnly cookie
    res.cookie('csrf-token', csrfToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'Strict',
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    });

    // Also return it in the payload so the frontend can read it and send it in the x-csrf-token header
    return res.status(StatusCodes.OK).json({
        success: true,
        message: 'CSRF token generated',
        data: { csrfToken },
        error: {}
    });
}

module.exports = {
    csrfProtection,
    generateCsrfToken
};
