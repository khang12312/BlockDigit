const jwt = require('jsonwebtoken');
const db = require('../models');
const { User } = db;

// Authentication middleware
const auth = async (req, res, next) => {
    try {
        // Get token from header
        const authHeader = req.header('Authorization');
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'Access denied. No token provided or invalid format.'
            });
        }

        // Extract token
        const token = authHeader.substring(7); // Remove 'Bearer ' prefix

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Get user from database
        const user = await User.findByPk(decoded.userId, {
            attributes: { exclude: ['password_hash', 'encrypted_private_key', 'two_factor_secret', 'pin_hash'] }
        });
        
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Token is valid but user not found'
            });
        }

        // Check if user is active
        if (!user.is_active) {
            return res.status(403).json({
                success: false,
                message: 'Account has been deactivated'
            });
        }

        // Check if account is locked
        if (user.locked_until && new Date(user.locked_until) > new Date()) {
            return res.status(423).json({
                success: false,
                message: 'Account is temporarily locked'
            });
        }

        // Add user to request object
        req.user = {
            id: user.id,
            userId: user.id,
            user_id: user.id, // For compatibility with routes using user_id
            email: user.email,
            username: user.username,
            role: user.role,
            kycStatus: user.kyc_status,
            isVerified: user.email_verified
        };

        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                message: 'Invalid token'
            });
        }
        
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Token has expired'
            });
        }

        console.error('Auth middleware error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error during authentication'
        });
    }
};

// Admin authentication middleware (combines auth + role check)
const adminAuth = async (req, res, next) => {
    try {
        // First, authenticate the user
        const authHeader = req.header('Authorization');
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            console.error('[ERROR] No auth header or invalid format:', authHeader ? 'Invalid format' : 'Missing header');
            return res.status(401).json({
                success: false,
                message: 'Access denied. No token provided or invalid format.'
            });
        }

        const token = authHeader.substring(7);
        console.log('[DEBUG] Token received, length:', token.length);
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        console.log('[DEBUG] Token decoded successfully, userId:', decoded.userId);
        
        const user = await User.findByPk(decoded.userId, {
            attributes: { exclude: ['password_hash', 'encrypted_private_key', 'two_factor_secret', 'pin_hash'] }
        });
        
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Token is valid but user not found'
            });
        }

        if (!user.is_active) {
            return res.status(403).json({
                success: false,
                message: 'Account has been deactivated'
            });
        }

        // Check admin role
        const adminRoles = ['super_admin', 'payout_admin', 'report_admin', 'notification_admin', 'admin'];
        
        if (!adminRoles.includes(user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Admin privileges required.'
            });
        }

        // Add user to request object
        req.user = {
            id: user.id,
            userId: user.id,
            user_id: user.id,
            email: user.email,
            username: user.username,
            role: user.role,
            kycStatus: user.kyc_status,
            isVerified: user.email_verified
        };
        
        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            console.error('[ERROR] Invalid token:', error.message);
            return res.status(401).json({
                success: false,
                message: 'Invalid token'
            });
        }
        
        if (error.name === 'TokenExpiredError') {
            console.error('[ERROR] Token expired:', error.message);
            return res.status(401).json({
                success: false,
                message: 'Token has expired'
            });
        }

        console.error('Admin auth middleware error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error during authentication'
        });
    }
};

// KYC verification middleware
const kycRequired = (req, res, next) => {
    if (req.user.kycStatus !== 'approved') {
        return res.status(403).json({
            success: false,
            message: 'KYC verification required for this action',
            kycStatus: req.user.kycStatus
        });
    }
    next();
};

// Email verification middleware
const emailVerified = (req, res, next) => {
    if (!req.user.isVerified) {
        return res.status(403).json({
            success: false,
            message: 'Email verification required for this action'
        });
    }
    next();
};

// Optional auth middleware (doesn't fail if no token)
const optionalAuth = async (req, res, next) => {
    try {
        const authHeader = req.header('Authorization');
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            // No token provided, continue without user
            req.user = null;
            return next();
        }

        const token = authHeader.substring(7);
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        const user = await User.findByPk(decoded.userId, {
            attributes: { exclude: ['password_hash', 'encrypted_private_key', 'two_factor_secret', 'pin_hash'] }
        });
        
        if (user && user.is_active && (!user.locked_until || new Date(user.locked_until) <= new Date())) {
            req.user = {
                userId: user.id,
                email: user.email,
                username: user.username,
                role: user.role,
                kycStatus: user.kyc_status,
                isVerified: user.email_verified
            };
        } else {
            req.user = null;
        }

        next();
    } catch (error) {
        // Invalid token, continue without user
        req.user = null;
        next();
    }
};

module.exports = {
    auth,
    adminAuth,
    kycRequired,
    emailVerified,
    optionalAuth
};
