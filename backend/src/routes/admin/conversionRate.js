const express = require('express');
const router = express.Router();
const { adminAuth } = require('../../middleware/auth');
const cacheService = require('../../services/cacheService');

// In-memory storage for conversion rate (with Redis cache)
let conversionRate = {
    rate: 40, // 1 USDT = 40 USDT.z (default)
    lastUpdated: new Date(),
    updatedBy: null,
    history: []
};

// @route   GET /api/v1/admin/conversion-rate/all
// @desc    Get conversion rate history
// @access  Admin
router.get('/all', adminAuth, async (req, res) => {
    try {
        const { limit = 30 } = req.query;
        
        res.json({
            success: true,
            data: {
                rates: conversionRate.history.slice(0, parseInt(limit)),
                total: conversionRate.history.length
            }
        });
    } catch (error) {
        console.error('Get rate history error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch conversion rate history'
        });
    }
});

// @route   GET /api/v1/admin/conversion-rate
// @desc    Get current USDT to USDT.z conversion rate
// @access  Admin
router.get('/', adminAuth, async (req, res) => {
    try {
        // Try to get from Redis cache first
        const cachedRate = await cacheService.getConversionRate();
        if (cachedRate) {
            return res.json({
                success: true,
                data: cachedRate,
                cached: true
            });
        }

        res.json({
            success: true,
            data: {
                rate: conversionRate.rate,
                lastUpdated: conversionRate.lastUpdated,
                updatedBy: conversionRate.updatedBy
            }
        });
    } catch (error) {
        console.error('Get conversion rate error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get conversion rate'
        });
    }
});

// @route   POST /api/v1/admin/conversion-rate
// @desc    Update USDT to USDT.z conversion rate
// @access  Admin
router.post('/', adminAuth, async (req, res) => {
    try {
        const { rate } = req.body;
        const adminId = req.user.userId;

        if (!rate || rate <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid rate. Must be greater than 0'
            });
        }

        // Save to history
        conversionRate.history.push({
            rate: conversionRate.rate,
            updatedAt: conversionRate.lastUpdated,
            updatedBy: conversionRate.updatedBy
        });

        // Keep only last 30 entries
        if (conversionRate.history.length > 30) {
            conversionRate.history = conversionRate.history.slice(-30);
        }

        // Update rate
        conversionRate.rate = parseFloat(rate);
        conversionRate.lastUpdated = new Date();
        conversionRate.updatedBy = adminId;

        // Cache in Redis for 24 hours
        await cacheService.setConversionRate({
            rate: conversionRate.rate,
            lastUpdated: conversionRate.lastUpdated,
            updatedBy: conversionRate.updatedBy
        }, 86400);

        res.json({
            success: true,
            message: 'Conversion rate updated successfully',
            data: {
                rate: conversionRate.rate,
                lastUpdated: conversionRate.lastUpdated
            }
        });
    } catch (error) {
        console.error('Update conversion rate error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update conversion rate'
        });
    }
});

// @route   GET /api/v1/admin/conversion-rate/history
// @desc    Get conversion rate history
// @access  Admin
router.get('/history', adminAuth, async (req, res) => {
    try {
        res.json({
            success: true,
            data: {
                current: {
                    rate: conversionRate.rate,
                    lastUpdated: conversionRate.lastUpdated,
                    updatedBy: conversionRate.updatedBy
                },
                history: conversionRate.history.reverse()
            }
        });
    } catch (error) {
        console.error('Get conversion rate history error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get conversion rate history'
        });
    }
});

// @route   GET /api/v1/conversion-rate (Public)
// @desc    Get current conversion rate for users
// @access  Public
router.get('/public', async (req, res) => {
    try {
        // Try to get from Redis cache first
        const cachedRate = await cacheService.getConversionRate();
        if (cachedRate) {
            return res.json({
                success: true,
                data: {
                    rate: cachedRate.rate,
                    lastUpdated: cachedRate.lastUpdated
                },
                cached: true
            });
        }

        res.json({
            success: true,
            data: {
                rate: conversionRate.rate,
                lastUpdated: conversionRate.lastUpdated
            }
        });
    } catch (error) {
        console.error('Get public conversion rate error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get conversion rate'
        });
    }
});

module.exports = router;
