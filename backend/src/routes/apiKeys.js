const express = require('express');
const { body, validationResult } = require('express-validator');
const { adminAuth } = require('../middleware/auth');
// Model import updated
const db = require('../models');
const { User } = db;

const router = express.Router();

// Validation rules
const createApiKeyValidation = [
    body('name').trim().isLength({ min: 1, max: 100 }).withMessage('Name is required and must be less than 100 characters'),
    body('description').optional().trim().isLength({ max: 500 }).withMessage('Description must be less than 500 characters'),
    body('scopes').isArray({ min: 1 }).withMessage('At least one scope is required'),
    body('scopes.*').isIn([
        'mining:read', 'mining:write',
        'users:read', 'users:write',
        'orders:read', 'orders:write',
        'referrals:read', 'referrals:write',
        'kyc:read', 'kyc:write',
        'admin:read', 'admin:write',
        'wallet:read', 'wallet:write',
        'analytics:read',
        'system:read', 'system:write'
    ]).withMessage('Invalid scope provided'),
    body('expiresAt').optional().isISO8601().withMessage('Invalid expiration date format'),
    body('allowedIPs').optional().isArray().withMessage('Allowed IPs must be an array'),
    body('rateLimit.requestsPerMinute').optional().isInt({ min: 1, max: 1000 }).withMessage('Requests per minute must be between 1 and 1000'),
    body('rateLimit.requestsPerHour').optional().isInt({ min: 1, max: 10000 }).withMessage('Requests per hour must be between 1 and 10000')
];

// @route   GET /api/v1/admin/api-keys
// @desc    Get all API keys for the admin
// @access  Admin
router.get('/', adminAuth, async (req, res) => {
    try {
        const apiKeys = await AdminApiKey.findAll({ 
            where: { admin_user_id: req.user.user_id },
            attributes: { exclude: ['key_hash'] }
        });

        res.json({
            success: true,
            data: { apiKeys }
        });
    } catch (error) {
        console.error('Get API keys error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   POST /api/v1/admin/api-keys
// @desc    Create a new API key
// @access  Admin
router.post('/', adminAuth, createApiKeyValidation, async (req, res) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const {
            name,
            description,
            scopes,
            expiresAt,
            allowedIPs,
            rateLimit
        } = req.body;

        // Generate API key
        const { keyId, apiKey, keyHash, keyPrefix } = AdminApiKey.generateApiKey();

        // Create API key document
        const apiKeyDoc = AdminApiKey.create({
            keyId,
            keyHash,
            keyPrefix,
            adminUserId: req.user.user_id,
            name,
            description,
            scopes,
            expiresAt: expiresAt ? Date.create(expiresAt) : undefined,
            allowedIPs: allowedIPs || [],
            rateLimit: {
                requestsPerMinute: rateLimit?.requestsPerMinute || 100,
                requestsPerHour: rateLimit?.requestsPerHour || 1000
            }
        });

        await apiKeyDoc.save();

        // Return API key (only time it's shown in plain text)
        res.status(201).json({
            success: true,
            message: 'API key created successfully',
            data: {
                apiKey, // Plain text API key - save this!
                keyInfo: {
                    keyId: apiKeyDoc.key_id,
                    keyPrefix: apiKeyDoc.keyPrefix,
                    name: apiKeyDoc.name,
                    description: apiKeyDoc.description,
                    scopes: apiKeyDoc.scopes,
                    expiresAt: apiKeyDoc.expires_at,
                    allowedIPs: apiKeyDoc.allowedIPs,
                    rateLimit: apiKeyDoc.rateLimit,
                    createdAt: apiKeyDoc.created_at
                }
            },
            warning: 'This is the only time the API key will be shown. Please save it securely.'
        });

    } catch (error) {
        console.error('Create API key error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   GET /api/v1/admin/api-keys/:keyId
// @desc    Get specific API key details
// @access  Admin
router.get('/:keyId', adminAuth, async (req, res) => {
    try {
        const apiKey = await AdminApiKey.findOne({ 
            where: {
                key_id: req.params.key_id,
                admin_user_id: req.user.user_id
            }
        });

        if (!apiKey) {
            return res.status(404).json({
                success: false,
                message: 'API key not found'
            });
        }

        res.json({
            success: true,
            data: { apiKey }
        });
    } catch (error) {
        console.error('Get API key error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   PUT /api/v1/admin/api-keys/:keyId
// @desc    Update API key settings
// @access  Admin
router.put('/:keyId', adminAuth, [
    body('name').optional().trim().isLength({ min: 1, max: 100 }).withMessage('Name must be less than 100 characters'),
    body('description').optional().trim().isLength({ max: 500 }).withMessage('Description must be less than 500 characters'),
    body('scopes').optional().isArray({ min: 1 }).withMessage('At least one scope is required'),
    body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
    body('expiresAt').optional().isISO8601().withMessage('Invalid expiration date format'),
    body('allowedIPs').optional().isArray().withMessage('Allowed IPs must be an array')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const apiKey = await AdminApiKey.findOne({ 
            where: {
                key_id: req.params.key_id,
                admin_user_id: req.user.user_id
            }
        });

        if (!apiKey) {
            return res.status(404).json({
                success: false,
                message: 'API key not found'
            });
        }

        // Update allowed fields
        const allowedUpdates = ['name', 'description', 'scopes', 'isActive', 'expiresAt', 'allowedIPs', 'rateLimit'];
        allowedUpdates.forEach(field => {
            if (req.body[field] !== undefined) {
                if (field === 'expiresAt' && req.body[field]) {
                    apiKey[field] = Date.create(req.body[field]);
                } else {
                    apiKey[field] = req.body[field];
                }
            }
        });

        await apiKey.save();

        res.json({
            success: true,
            message: 'API key updated successfully',
            data: { apiKey }
        });

    } catch (error) {
        console.error('Update API key error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   POST /api/v1/admin/api-keys/:keyId/rotate
// @desc    Rotate API key (generate new key)
// @access  Admin
router.post('/:keyId/rotate', adminAuth, async (req, res) => {
    try {
        const apiKeyDoc = await AdminApiKey.findOne({ 
            where: {
                key_id: req.params.key_id,
                admin_user_id: req.user.user_id
            }
        });

        if (!apiKeyDoc) {
            return res.status(404).json({
                success: false,
                message: 'API key not found'
            });
        }

        // Rotate the key
        const newApiKey = await apiKeyDoc.rotate();

        res.json({
            success: true,
            message: 'API key rotated successfully',
            data: {
                apiKey: newApiKey, // New plain text API key
                keyInfo: {
                    keyId: apiKeyDoc.key_id,
                    keyPrefix: apiKeyDoc.keyPrefix,
                    lastRotatedAt: apiKeyDoc.lastRotatedAt
                }
            },
            warning: 'This is the only time the new API key will be shown. Please save it securely and update your applications.'
        });

    } catch (error) {
        console.error('Rotate API key error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   DELETE /api/v1/admin/api-keys/:keyId
// @desc    Delete API key
// @access  Admin
router.delete('/:keyId', adminAuth, async (req, res) => {
    try {
        const apiKey = await AdminApiKey.findOneAndDelete({
            keyId: req.params.key_id,
            adminUserId: req.user.user_id
        });

        if (!apiKey) {
            return res.status(404).json({
                success: false,
                message: 'API key not found'
            });
        }

        res.json({
            success: true,
            message: 'API key deleted successfully'
        });

    } catch (error) {
        console.error('Delete API key error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   GET /api/v1/admin/api-keys/:keyId/usage
// @desc    Get API key usage statistics
// @access  Admin
router.get('/:keyId/usage', adminAuth, async (req, res) => {
    try {
        const apiKey = await AdminApiKey.findOne({ 
            where: {
                key_id: req.params.key_id,
                admin_user_id: req.user.user_id
            },
            attributes: ['name', 'usage_count', 'last_used_at', 'created_at']
        });

        if (!apiKey) {
            return res.status(404).json({
                success: false,
                message: 'API key not found'
            });
        }

        // Calculate usage statistics
        const daysSinceCreated = Math.floor((Date.now() - apiKey.created_at) / (1000 * 60 * 60 * 24));
        const avgUsagePerDay = daysSinceCreated > 0 ? (apiKey.usage_count / daysSinceCreated).toFixed(2) : 0;

        res.json({
            success: true,
            data: {
                usage: {
                    totalRequests: apiKey.usage_count,
                    lastUsedAt: apiKey.last_used_at,
                    createdAt: apiKey.created_at,
                    daysSinceCreated,
                    averageRequestsPerDay: parseFloat(avgUsagePerDay)
                }
            }
        });

    } catch (error) {
        console.error('Get API key usage error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

module.exports = router;




