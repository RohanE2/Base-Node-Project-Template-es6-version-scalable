const express = require('express');
const rateLimit = require('express-rate-limit');
const { AuthController } = require('../../controllers');
const { CsrfMiddleware, AuthRequestValidators } = require('../../middlewares');

const router = express.Router();

// Strict rate limiter for authentication routes to prevent brute-force
const authLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, // 15 minutes
    max: 5, // Limit each IP to 5 requests per windowMs
    message: {
        success: false,
        message: 'Too many authentication attempts, please try again after 15 minutes',
        data: {},
        error: {}
    }
});

// Endpoint to fetch the initial CSRF token
router.get('/csrf-token', CsrfMiddleware.generateCsrfToken);

router.post('/register', authLimiter, AuthRequestValidators.validateRegisterRequest, AuthController.register);
router.post('/login', authLimiter, AuthRequestValidators.validateLoginRequest, AuthController.login);
router.post('/refresh', AuthController.refresh);
router.post('/logout', AuthController.logout);

module.exports = router;
