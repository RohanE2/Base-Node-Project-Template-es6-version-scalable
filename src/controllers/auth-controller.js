const { StatusCodes } = require('http-status-codes');
const { AuthService } = require('../services');
const { SuccessResponse, ErrorResponse } = require('../utils/common');

const authService = new AuthService();

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'Strict'
};

function getClientInfo(req) {
    return {
        ip: req.ip || req.connection.remoteAddress,
        userAgent: req.get('User-Agent') || 'unknown'
    };
}

async function register(req, res) {
    try {
        
        const { ip, userAgent } = getClientInfo(req);
        const user = await authService.register({
            email: req.body.email,
            username: req.body.username,
            password: req.body.password,
            name: req.body.name,
            contact: req.body.contact,
            dob: req.body.dob,
            gender: req.body.gender,
            department_id: req.body.department_id,
            branch_id: req.body.branch_id,
            shift_id: req.body.shift_id
        }, ip, userAgent);

        SuccessResponse.data = user;
        SuccessResponse.message = 'Successfully registered user';
        return res.status(StatusCodes.CREATED).json(SuccessResponse);
    } catch (error) {
        ErrorResponse.error = error.message;
        ErrorResponse.message = 'Failed to register user';
        return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
    }
}

async function login(req, res) {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            ErrorResponse.error = 'Missing credentials';
            ErrorResponse.message = 'Email and password are required';
            return res.status(StatusCodes.BAD_REQUEST).json(ErrorResponse);
        }

        const { ip, userAgent } = getClientInfo(req);
        const response = await authService.login(email, password, ip, userAgent);
        
        res.cookie('refreshToken', response.refreshToken, {
            ...cookieOptions,
            path: '/api/v1/auth',
            maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
        });
        
        SuccessResponse.data = { 
            user: response.user,
            accessToken: response.accessToken 
        };
        SuccessResponse.message = 'Successfully logged in';
        return res.status(StatusCodes.OK).json(SuccessResponse);
    } catch (error) {
        ErrorResponse.error = error.message;
        ErrorResponse.message = 'Failed to login';
        return res.status(StatusCodes.UNAUTHORIZED).json(ErrorResponse);
    }
}

async function refresh(req, res) {
    try {
        const { refreshToken } = req.cookies;
        if (!refreshToken) {
            throw new Error('Refresh token missing');
        }

        const { ip, userAgent } = getClientInfo(req);
        const response = await authService.refresh(refreshToken, ip, userAgent);

        res.cookie('refreshToken', response.refreshToken, {
            ...cookieOptions,
            path: '/api/v1/auth',
            maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
        });

        SuccessResponse.data = {
            accessToken: response.accessToken
        };
        SuccessResponse.message = 'Session refreshed successfully';
        return res.status(StatusCodes.OK).json(SuccessResponse);
    } catch (error) {
        res.clearCookie('refreshToken', { ...cookieOptions, path: '/api/v1/auth' });
        ErrorResponse.error = error.message;
        ErrorResponse.message = 'Failed to refresh session';
        return res.status(StatusCodes.UNAUTHORIZED).json(ErrorResponse);
    }
}

async function logout(req, res) {
    try {
        const { refreshToken } = req.cookies;
        const { ip, userAgent } = getClientInfo(req);
        
        await authService.logout(refreshToken, ip, userAgent);
        
        res.clearCookie('refreshToken', { ...cookieOptions, path: '/api/v1/auth' });
        res.clearCookie('csrf-token', cookieOptions);

        SuccessResponse.data = {};
        SuccessResponse.message = 'Successfully logged out';
        return res.status(StatusCodes.OK).json(SuccessResponse);
    } catch (error) {
        ErrorResponse.error = error.message;
        ErrorResponse.message = 'Failed to logout';
        return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json(ErrorResponse);
    }
}

module.exports = {
    register,
    login,
    refresh,
    logout
};
