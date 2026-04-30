const { UserRepository, RefreshTokenRepository, AuditRepository } = require('../repositories');
const bcrypt = require('bcryptjs');
const { generateAccessToken, generateRefreshToken, generateFingerprint } = require('../utils/auth');

const userRepository = new UserRepository();
const refreshTokenRepository = new RefreshTokenRepository();
const auditRepository = new AuditRepository();

class AuthService {
    async register(data, ip, userAgent) {
        try {
            const existingEmail = await userRepository.getUserByEmail(data.email);
            if (existingEmail) {
                throw new Error('Email already registered');
            }

            const existingUsername = await userRepository.getUserByUsername(data.username);
            if (existingUsername) {
                throw new Error('Username already taken');
            }

            const user = await userRepository.create(data);
            
            await auditRepository.logEvent({
                user_id: user.id,
                action: 'REGISTER_SUCCESS',
                details: { email: data.email },
                ip_address: ip,
                user_agent: userAgent
            });

            return user;
        } catch (error) {
            console.error('Service Error: register', error.message);
            throw error;
        }
    }

    async login(email, password, ip, userAgent) {
        try {
            const user = await userRepository.getUserWithPassword(email);
            if (!user) {
                await auditRepository.logEvent({
                    action: 'LOGIN_FAILED_NOT_FOUND',
                    details: { attemptedEmail: email },
                    ip_address: ip,
                    user_agent: userAgent
                });
                throw new Error('Invalid email or password');
            }

            if (user.account_locked_until && new Date() < user.account_locked_until) {
                await auditRepository.logEvent({
                    user_id: user.id,
                    action: 'LOGIN_BLOCKED_LOCKED',
                    ip_address: ip,
                    user_agent: userAgent
                });
                throw new Error('Account is temporarily locked due to multiple failed login attempts');
            }

            const isMatch = await bcrypt.compare(password, user.password);
            
            if (!isMatch) {
                user.failed_login_attempts += 1;
                let actionStr = 'LOGIN_FAILED_BAD_PASSWORD';
                
                if (user.failed_login_attempts >= 5) {
                    user.account_locked_until = new Date(Date.now() + 15 * 60000);
                    actionStr = 'ACCOUNT_LOCKED_BRUTE_FORCE';
                }
                await user.save();
                
                await auditRepository.logEvent({
                    user_id: user.id,
                    action: actionStr,
                    ip_address: ip,
                    user_agent: userAgent
                });
                
                throw new Error('Invalid email or password');
            }

            if (user.failed_login_attempts > 0 || user.account_locked_until) {
                user.failed_login_attempts = 0;
                user.account_locked_until = null;
                await user.save();
            }

            const accessToken = generateAccessToken({
                id: user.id,
                email: user.email,
                role: 'ADMIN'
            });

            const refreshToken = generateRefreshToken();
            const fingerprint = generateFingerprint(ip, userAgent);
            
            const expiresAt = new Date();
            expiresAt.setDate(expiresAt.getDate() + 7);
            
            await refreshTokenRepository.create({
                token: refreshToken,
                user_id: user.id,
                device_fingerprint: fingerprint,
                expiresAt: expiresAt
            });

            await auditRepository.logEvent({
                user_id: user.id,
                action: 'LOGIN_SUCCESS',
                ip_address: ip,
                user_agent: userAgent
            });

            return { 
                accessToken, 
                refreshToken, 
                user: { id: user.id, username: user.username, email: user.email, name: user.name } 
            };
        } catch (error) {
            console.error('Service Error: login', error.message);
            throw error;
        }
    }

    async refresh(refreshTokenStr, ip, userAgent) {
        try {
            if (!refreshTokenStr) throw new Error("No refresh token provided");

            const rt = await refreshTokenRepository.findByToken(refreshTokenStr);
            if (!rt) throw new Error("Invalid refresh token");
            
            if (rt.revoked) {
                // Token reuse detected!
                await refreshTokenRepository.revokeAllForUser(rt.user_id);
                await auditRepository.logEvent({
                    user_id: rt.user_id,
                    action: 'TOKEN_THEFT_DETECTED_REUSE',
                    ip_address: ip,
                    user_agent: userAgent
                });
                throw new Error("Refresh token reused. All sessions revoked for security.");
            }

            const currentFingerprint = generateFingerprint(ip, userAgent);
            if (rt.device_fingerprint && currentFingerprint && rt.device_fingerprint !== currentFingerprint) {
                await refreshTokenRepository.revokeAllForUser(rt.user_id);
                await auditRepository.logEvent({
                    user_id: rt.user_id,
                    action: 'TOKEN_THEFT_DETECTED_FINGERPRINT_MISMATCH',
                    ip_address: ip,
                    user_agent: userAgent
                });
                throw new Error("Security alert: Device fingerprint mismatch. All sessions revoked.");
            }
            
            if (new Date() > new Date(rt.expiresAt)) {
                throw new Error("Refresh token expired");
            }

            await refreshTokenRepository.revokeToken(refreshTokenStr);

            const user = await userRepository.get(rt.user_id);
            if (!user) throw new Error("User not found");

            const newAccessToken = generateAccessToken({
                id: user.id,
                email: user.email,
                role: 'ADMIN'
            });

            const newRefreshToken = generateRefreshToken();
            const expiresAt = new Date();
            expiresAt.setDate(expiresAt.getDate() + 7);

            await refreshTokenRepository.create({
                token: newRefreshToken,
                user_id: user.id,
                device_fingerprint: currentFingerprint,
                expiresAt: expiresAt
            });

            await auditRepository.logEvent({
                user_id: user.id,
                action: 'TOKEN_REFRESH_SUCCESS',
                ip_address: ip,
                user_agent: userAgent
            });

            return { accessToken: newAccessToken, refreshToken: newRefreshToken };
        } catch (error) {
            console.error('Service Error: refresh', error.message);
            throw error;
        }
    }

    async logout(refreshTokenStr, ip, userAgent) {
        try {
            if (refreshTokenStr) {
                const rt = await refreshTokenRepository.findByToken(refreshTokenStr);
                if (rt) {
                    await refreshTokenRepository.revokeToken(refreshTokenStr);
                    await auditRepository.logEvent({
                        user_id: rt.user_id,
                        action: 'LOGOUT_SUCCESS',
                        ip_address: ip,
                        user_agent: userAgent
                    });
                }
            }
            return true;
        } catch (error) {
            console.error('Service Error: logout', error.message);
            throw error;
        }
    }
}

module.exports = AuthService;
