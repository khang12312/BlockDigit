const AdminApiKey = require('../models/AdminApiKey');
const rateLimit = require('express-rate-limit');

// API Key authentication middleware
const apiKeyAuth = (requiredScopes = []) => {
    return async (req, res, next) => {
        try {
            // Get API key from header
            const apiKey = req.header('X-API-Key') || req.header('Authorization')?.replace('Bearer ', '');
            
            if (!apiKey) {
                return res.status(401).json({
                    success: false,
                    message: 'API key is required. Provide it in X-API-Key header or Authorization header.'
                });
            }

            // Validate API key format
            if (!apiKey.startsWith('bdw_')) {
                return res.status(401).json({
                    success: false,
                    message: 'Invalid API key format'
                });
            }

            // Find API key in database
            const apiKeyDoc = await AdminApiKey.findByApiKey(apiKey);
            
            if (!apiKeyDoc) {
                return res.status(401).json({
                    success: false,
                    message: 'Invalid or expired API key'
                });
            }

            // Check if API key is valid
            if (!apiKeyDoc.isValid) {
                return res.status(401).json({
                    success: false,
                    message: 'API key is inactive or expired'
                });
            }

            // Check IP restrictions
            const clientIP = req.ip || req.connection.remoteAddress;
            if (!apiKeyDoc.isIPAllowed(clientIP)) {
                return res.status(403).json({
                    success: false,
                    message: 'IP address not allowed for this API key'
                });
            }

            // Check required scopes
            if (requiredScopes.length > 0) {
                const hasAllScopes = requiredScopes.every(scope => apiKeyDoc.hasScope(scope));
                if (!hasAllScopes) {
                    return res.status(403).json({
                        success: false,
                        message: `Insufficient permissions. Required scopes: ${requiredScopes.join(', ')}`
                    });
                }
            }

            // Increment usage counter (async, don't wait)
            apiKeyDoc.incrementUsage().catch(err => {
                console.error('Error incrementing API key usage:', err);
            });

            // Add API key info to request
            req.apiKey = {
                keyId: apiKeyDoc.keyId,
                adminUserId: apiKeyDoc.adminUserId._id,
                adminUser: apiKeyDoc.adminUserId,
                scopes: apiKeyDoc.scopes,
                name: apiKeyDoc.name
            };

            next();
        } catch (error) {
            console.error('API key auth error:', error);
            res.status(500).json({
                success: false,
                message: 'Internal server error during API key authentication'
            });
        }
    };
};

// Rate limiting middleware for API keys
const apiKeyRateLimit = async (req, res, next) => {
    try {
        if (!req.apiKey) {
            return next();
        }

        const apiKeyDoc = await AdminApiKey.findById(req.apiKey.keyId);
        if (!apiKeyDoc) {
            return next();
        }

        // Create dynamic rate limiter based on API key settings
        const limiter = rateLimit({
            windowMs: 60 * 1000, // 1 minute
            max: apiKeyDoc.rateLimit.requestsPerMinute,
            keyGenerator: (req) => req.apiKey.keyId,
            message: {
                success: false,
                message: `Rate limit exceeded. Maximum ${apiKeyDoc.rateLimit.requestsPerMinute} requests per minute allowed.`,
                retryAfter: '1 minute'
            },
            standardHeaders: true,
            legacyHeaders: false
        });

        limiter(req, res, next);
    } catch (error) {
        console.error('API key rate limit error:', error);
        next(); // Continue on error
    }
};

// Middleware to check specific scopes
const requireScopes = (...scopes) => {
    return (req, res, next) => {
        if (!req.apiKey) {
            return res.status(401).json({
                success: false,
                message: 'API key authentication required'
            });
        }

        const hasAllScopes = scopes.every(scope => req.apiKey.scopes.includes(scope));
        if (!hasAllScopes) {
            return res.status(403).json({
                success: false,
                message: `Insufficient permissions. Required scopes: ${scopes.join(', ')}`
            });
        }

        next();
    };
};

// Middleware for admin-only endpoints with API key
const adminApiKeyAuth = apiKeyAuth(['admin:read', 'admin:write']);

// Middleware for mining endpoints
const miningApiKeyAuth = apiKeyAuth(['mining:read', 'mining:write']);

// Middleware for user management endpoints
const userApiKeyAuth = apiKeyAuth(['users:read', 'users:write']);

// Middleware for order management endpoints
const orderApiKeyAuth = apiKeyAuth(['orders:read', 'orders:write']);

module.exports = {
    apiKeyAuth,
    apiKeyRateLimit,
    requireScopes,
    adminApiKeyAuth,
    miningApiKeyAuth,
    userApiKeyAuth,
    orderApiKeyAuth
};
