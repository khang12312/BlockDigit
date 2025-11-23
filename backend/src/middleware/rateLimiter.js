const rateLimit = require('express-rate-limit');

/**
 * Rate Limiting Middleware
 * Different rate limits for different endpoint types
 */

// Strict rate limit for authentication endpoints
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // 5 requests per window
    message: {
        success: false,
        message: 'Too many authentication attempts. Please try again after 15 minutes.',
        retryAfter: '15 minutes'
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: false
});

// Rate limit for login specifically (more strict)
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.NODE_ENV === 'production' ? 10 : 10000, // 10 in production, unlimited in development
    message: {
        success: false,
        message: 'Too many login attempts. Please try again after 15 minutes.',
        retryAfter: '15 minutes'
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true, // Don't count successful logins
    skip: (req) => {
        // Skip rate limiting in development
        if (process.env.NODE_ENV !== 'production') {
            return true;
        }
        return false;
    }
});

// Rate limit for registration
const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: process.env.NODE_ENV === 'production' ? 5 : 10000, // 5 in production, unlimited in development
    message: {
        success: false,
        message: 'Too many accounts created from this IP. Please try again after 1 hour.',
        retryAfter: '1 hour'
    },
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => {
        // Skip rate limiting for localhost in development
        if (process.env.NODE_ENV !== 'production') {
            return true;
        }
        return false;
    }
});

// Rate limit for password reset
const passwordResetLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 3, // 3 password reset requests per hour
    message: {
        success: false,
        message: 'Too many password reset requests. Please try again after 1 hour.',
        retryAfter: '1 hour'
    },
    standardHeaders: true,
    legacyHeaders: false
});

// Rate limit for KYC document uploads
const kycUploadLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 10, // 10 uploads per hour
    message: {
        success: false,
        message: 'Too many document uploads. Please try again after 1 hour.',
        retryAfter: '1 hour'
    },
    standardHeaders: true,
    legacyHeaders: false
});

// Rate limit for KYC submissions
const kycSubmitLimiter = rateLimit({
    windowMs: 24 * 60 * 60 * 1000, // 24 hours
    max: 5, // 5 KYC submissions per day
    message: {
        success: false,
        message: 'Too many KYC submissions. Please try again tomorrow.',
        retryAfter: '24 hours'
    },
    standardHeaders: true,
    legacyHeaders: false
});

// Rate limit for wallet operations
const walletLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.NODE_ENV === 'production' ? 100 : 10000, // Increased from 20 to 100 for multiple network requests
    message: {
        success: false,
        message: 'Too many wallet operations. Please try again after 15 minutes.',
        retryAfter: '15 minutes'
    },
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => process.env.NODE_ENV !== 'production'
});

// Rate limit for withdrawals (very strict)
const withdrawalLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 5, // 5 withdrawal requests per hour
    message: {
        success: false,
        message: 'Too many withdrawal requests. Please try again after 1 hour.',
        retryAfter: '1 hour'
    },
    standardHeaders: true,
    legacyHeaders: false
});

// Rate limit for transfers
const transferLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10, // 10 transfers per 15 minutes
    message: {
        success: false,
        message: 'Too many transfer requests. Please try again after 15 minutes.',
        retryAfter: '15 minutes'
    },
    standardHeaders: true,
    legacyHeaders: false
});

// General API rate limit
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.NODE_ENV === 'production' ? 100 : 1000, // Higher limit for development
    message: {
        success: false,
        message: 'Too many requests. Please try again after 15 minutes.',
        retryAfter: '15 minutes'
    },
    standardHeaders: true,
    legacyHeaders: false
});

// Rate limit for mining operations
const miningLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: process.env.NODE_ENV === 'production' ? 30 : 1000, // Higher limit for development
    message: {
        success: false,
        message: 'Too many mining operations. Please try again after 15 minutes.',
        retryAfter: '15 minutes'
    },
    standardHeaders: true,
    legacyHeaders: false
});

// Rate limit for admin operations
const adminLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 200, // 200 admin operations per 15 minutes
    message: {
        success: false,
        message: 'Too many admin operations. Please try again after 15 minutes.',
        retryAfter: '15 minutes'
    },
    standardHeaders: true,
    legacyHeaders: false
});

module.exports = {
    authLimiter,
    loginLimiter,
    registerLimiter,
    passwordResetLimiter,
    kycUploadLimiter,
    kycSubmitLimiter,
    walletLimiter,
    withdrawalLimiter,
    transferLimiter,
    apiLimiter,
    miningLimiter,
    adminLimiter
};
