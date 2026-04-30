const { StatusCodes } = require('http-status-codes');
const { verifyToken } = require('../utils/auth');
const { ErrorResponse } = require('../utils/common');

async function checkAuth(req, res, next) {
    try {
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new Error('No access token found in Authorization header');
        }

        const token = authHeader.split(' ')[1];

        const decoded = verifyToken(token);
        
        // Attach the user context to the request
        req.user = decoded;
        
        next();
    } catch (error) {
        ErrorResponse.error = error.message;
        ErrorResponse.message = 'Authentication failed. Please login again.';
        return res.status(StatusCodes.UNAUTHORIZED).json(ErrorResponse);
    }
}

module.exports = {
    checkAuth
};
