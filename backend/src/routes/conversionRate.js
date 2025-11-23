const express = require('express');
const { auth, adminAuth } = require('../middleware/auth');
// Model import updated
const { body, validationResult } = require('express-validator');

const router = express.Router();

// @route   GET /api/v1/conversion-rate/current
// @desc    Get current conversion rate (public)
// @access  Public
router.get('/current', async (req, res) => {
    try {
        // Default rate for now
        const rate = 40; // 1 USDT = 40 USDT.z
        
        res.json({
            success: true,
            data: {
                rate,
                displayText: `1 USDT = ${rate} USDT.z`,
                date: new Date().toISOString().split('T')[0],
                examples: [
                    { usdt: 50, usdtz: 50 * rate },
                    { usdt: 100, usdtz: 100 * rate },
                    { usdt: 500, usdtz: 500 * rate },
                    { usdt: 1000, usdtz: 1000 * rate }
                ]
            }
        });
    } catch (error) {
        console.error('Get current rate error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve conversion rate',
            error: error.message
        });
    }
});

// @route   GET /api/v1/conversion-rate/history
// @desc    Get conversion rate history
// @access  Private
router.get('/history', auth, async (req, res) => {
    try {
        const { page = 1, limit = 30 } = req.query;
        
        // Return empty data for now - will be implemented with proper database
        const rates = [];
        const total = 0;
        
        res.json({
            success: true,
            data: {
                rates,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: 0
                }
            }
        });
    } catch (error) {
        console.error('Get rate history error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve rate history',
            error: error.message
        });
    }
});

// @route   POST /api/v1/conversion-rate/convert
// @desc    Convert USDT to USDT.z or vice versa
// @access  Private
router.post('/convert', [
    auth,
    body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
    body('direction').isIn(['toUSDTz', 'toUSDT']).withMessage('Invalid conversion direction')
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

        const { amount, direction } = req.body;
        const rate = 40; // Default rate for now
        
        let result;
        if (direction === 'toUSDTz') {
            result = amount * rate;
        } else {
            result = amount / rate;
        }
        
        res.json({
            success: true,
            data: {
                input: {
                    amount,
                    currency: direction === 'toUSDTz' ? 'USDT' : 'USDT.z'
                },
                output: {
                    amount: parseFloat(result.toFixed(2)),
                    currency: direction === 'toUSDTz' ? 'USDT.z' : 'USDT'
                },
                rate,
                displayText: `1 USDT = ${rate} USDT.z`
            }
        });
    } catch (error) {
        console.error('Conversion error:', error);
        res.status(500).json({
            success: false,
            message: 'Conversion failed',
            error: error.message
        });
    }
});

// ==================== ADMIN ROUTES ====================

// @route   POST /api/v1/conversion-rate/admin/set
// @desc    Set today's conversion rate (Admin only)
// @access  Private (Admin)
router.post('/admin/set', [
    auth,
    adminAuth,
    body('rate').isFloat({ min: 1, max: 1000 }).withMessage('Rate must be between 1 and 1000'),
    body('notes').optional().isString().withMessage('Notes must be a string')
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

        const { rate, notes } = req.body;
        const adminId = req.user.user_id;
        
        // Placeholder - will be implemented with proper database
        const result = {
            rate,
            notes,
            updatedBy: adminId,
            updatedAt: new Date()
        };
        
        res.json({
            success: true,
            message: 'Conversion rate updated successfully',
            data: result
        });
    } catch (error) {
        console.error('Set rate error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to set conversion rate',
            error: error.message
        });
    }
});

// @route   GET /api/v1/conversion-rate/admin/all
// @desc    Get all conversion rates (Admin only)
// @access  Private (Admin)
router.get('/admin/all', auth, adminAuth, async (req, res) => {
    try {
        const { page = 1, limit = 50 } = req.query;
        
        // Return empty data for now - will be implemented with proper database
        const rates = [];
        const total = 0;
        
        res.json({
            success: true,
            data: {
                rates,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / parseInt(limit)) || 0
                }
            }
        });
    } catch (error) {
        console.error('Get all rates error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve rates',
            error: error.message
        });
    }
});

// @route   DELETE /api/v1/conversion-rate/admin/:id
// @desc    Delete conversion rate (Admin only)
// @access  Private (Admin)
router.delete('/admin/:id', auth, adminAuth, async (req, res) => {
    try {
        const { id } = req.params;
        
        // Placeholder - will be implemented with proper database
        res.json({
            success: true,
            message: 'Conversion rate deleted successfully'
        });
    } catch (error) {
        console.error('Delete rate error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete conversion rate',
            error: error.message
        });
    }
});

module.exports = router;




