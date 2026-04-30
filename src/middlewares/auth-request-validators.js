const { StatusCodes } = require('http-status-codes');
const { ErrorResponse } = require('../utils/common');

function validateRegisterRequest(req, res, next) {
    const { email, password, username, name } = req.body;
    
    if (!email || !password || !username || !name) {
        ErrorResponse.error = 'Missing required fields';
        ErrorResponse.message = 'Email, password, username, and name are required';
        return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        ErrorResponse.error = 'Invalid input format';
        ErrorResponse.message = 'Please provide a valid email address';
        return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
    }

    if (password.length < 6) {
        ErrorResponse.error = 'Invalid input format';
        ErrorResponse.message = 'Password must be at least 6 characters long';
        return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
    }

    next();
}

function validateLoginRequest(req, res, next) {
    const { email, password } = req.body;
    
    if (!email || !password) {
        ErrorResponse.error = 'Missing credentials';
        ErrorResponse.message = 'Email and password are required';
        return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
    }
    
    next();
}

module.exports = {
    validateRegisterRequest,
    validateLoginRequest
};
