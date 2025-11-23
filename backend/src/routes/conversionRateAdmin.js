const express = require('express');
const { adminAuth } = require('../middleware/auth');
// Model import updated
// Model import updated

const router = express.Router();

/**
 * @route   POST /api/v1/admin/conversion-rate/set
 * @desc    Set today's USDT to USDT.z conversion rate
 * @access  Admin only
 */
router.post('/set', adminAuth, async (req, res) => {
    try {
        const { rate, notes } = req.body;
        const adminId = req.user.user_id;

        if (!rate || rate < 1) {
            return res.status(400).json({
                success: false,
                message: 'Valid conversion rate is required (minimum 1)'
            });
        }

        // Set today's rate
        const conversionRate = await ConversionRate.setTodayRate(rate, adminId, notes);

        // Log admin action
        await AuditLog.create({
            userId: adminId,
            action: 'conversion_rate_set',
            targetType: 'ConversionRate',
            targetId: conversionRate.id,
            details: {
                rate,
                notes,
                date: conversionRate.date
            },
            ipAddress: req.ip,
            userAgent: req.get('user-agent')
        });

        res.json({
            success: true,
            message: 'Conversion rate set successfully',
            data: {
                rate: conversionRate.rate,
                date: conversionRate.date,
                displayRate: conversionRate.displayRate,
                setBy: conversionRate.setBy
            }
        });
    } catch (error) {
        console.error('Set conversion rate error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to set conversion rate',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/v1/admin/conversion-rate/current
 * @desc    Get current conversion rate
 * @access  Admin only
 */
router.get('/current', adminAuth, async (req, res) => {
    try {
        const rate = await ConversionRate.getTodayRate();

        res.json({
            success: true,
            data: {
                rate,
                displayRate: `1 USDT = ${rate} USDT.z`,
                date: Date.create().toISOString().split('T')[0]
            }
        });
    } catch (error) {
        console.error('Get current rate error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get current rate'
        });
    }
});

/**
 * @route   GET /api/v1/admin/conversion-rate/history
 * @desc    Get conversion rate history
 * @access  Admin only
 */
router.get('/history', adminAuth, async (req, res) => {
    try {
        const { page = 1, limit = 30 } = req.query;

        const rates = await ConversionRate.findAll({ 
            where: { is_active: true },
            limit: parseInt(limit),
            offset: (parseInt(page) - 1) * parseInt(limit),
            order: [['created_at', 'DESC']]
        });

        const total = await ConversionRate.count({ where: { is_active: true } });

        res.json({
            success: true,
            data: rates,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / parseInt(limit))
            }
        });
    } catch (error) {
        console.error('Get rate history error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get rate history'
        });
    }
});

/**
 * @route   GET /api/v1/admin/conversion-rate/:date
 * @desc    Get conversion rate for specific date
 * @access  Admin only
 */
router.get('/:date', adminAuth, async (req, res) => {
    try {
        const { date } = req.params;
        const rate = await ConversionRate.getRateForDate(date);

        res.json({
            success: true,
            data: {
                rate,
                displayRate: `1 USDT = ${rate} USDT.z`,
                date
            }
        });
    } catch (error) {
        console.error('Get rate for date error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get rate for date'
        });
    }
});

/**
 * @route   PUT /api/v1/admin/conversion-rate/:id
 * @desc    Update conversion rate
 * @access  Admin only
 */
router.put('/:id', adminAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const { rate, notes } = req.body;
        const adminId = req.user.user_id;

        if (!rate || rate < 1) {
            return res.status(400).json({
                success: false,
                message: 'Valid conversion rate is required'
            });
        }

        const conversionRate = await ConversionRate.findByPk(id);
        if (!conversionRate) {
            return res.status(404).json({
                success: false,
                message: 'Conversion rate not found'
            });
        }

        const oldRate = conversionRate.rate;
        conversionRate.rate = rate;
        conversionRate.notes = notes || conversionRate.notes;
        conversionRate.setBy = adminId;
        conversionRate.updated_at = Date.create();

        await conversionRate.save();

        // Log admin action
        await AuditLog.create({
            userId: adminId,
            action: 'conversion_rate_updated',
            targetType: 'ConversionRate',
            targetId: conversionRate.id,
            details: {
                oldRate,
                newRate: rate,
                notes,
                date: conversionRate.date
            },
            ipAddress: req.ip,
            userAgent: req.get('user-agent')
        });

        res.json({
            success: true,
            message: 'Conversion rate updated successfully',
            data: conversionRate
        });
    } catch (error) {
        console.error('Update conversion rate error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update conversion rate'
        });
    }
});

/**
 * @route   DELETE /api/v1/admin/conversion-rate/:id
 * @desc    Delete (deactivate) conversion rate
 * @access  Admin only
 */
router.delete('/:id', adminAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const adminId = req.user.user_id;

        const conversionRate = await ConversionRate.findByPk(id);
        if (!conversionRate) {
            return res.status(404).json({
                success: false,
                message: 'Conversion rate not found'
            });
        }

        conversionRate.is_active = false;
        await conversionRate.save();

        // Log admin action
        await AuditLog.create({
            userId: adminId,
            action: 'conversion_rate_deleted',
            targetType: 'ConversionRate',
            targetId: conversionRate.id,
            details: {
                rate: conversionRate.rate,
                date: conversionRate.date
            },
            ipAddress: req.ip,
            userAgent: req.get('user-agent')
        });

        res.json({
            success: true,
            message: 'Conversion rate deleted successfully'
        });
    } catch (error) {
        console.error('Delete conversion rate error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete conversion rate'
        });
    }
});

/**
 * @route   POST /api/v1/admin/conversion-rate/convert
 * @desc    Convert USDT to USDT.z using today's rate
 * @access  Admin only
 */
router.post('/convert', adminAuth, async (req, res) => {
    try {
        const { usdtAmount } = req.body;

        if (!usdtAmount || usdtAmount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Valid USDT amount is required'
            });
        }

        const usdtzAmount = await ConversionRate.convertToUSDTz(usdtAmount);
        const rate = await ConversionRate.getTodayRate();

        res.json({
            success: true,
            data: {
                usdtAmount,
                usdtzAmount,
                rate,
                calculation: `${usdtAmount} USDT × ${rate} = ${usdtzAmount} USDT.z`
            }
        });
    } catch (error) {
        console.error('Convert amount error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to convert amount'
        });
    }
});

module.exports = router;




