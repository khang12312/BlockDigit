const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const { auth, adminAuth } = require('../middleware/auth');
// Model import updated
const db = require('../models');
const { User } = db;
const rateLimit = require('express-rate-limit');

const router = express.Router();

// Rate limiting
const sponsorshipLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20,
    message: { success: false, message: 'Too many sponsorship requests' }
});

// Validation middleware
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: errors.array()
        });
    }
    next();
};

// @route   POST /api/v1/sponsorship/gift
// @desc    Send gift hash to another user
// @access  Private
router.post('/gift', [
    auth,
    sponsorshipLimiter,
    body('recipientId').isMongoId().withMessage('Invalid recipient ID'),
    body('giftType').isIn(['hash_power', 'mining_boost', 'reward_multiplier', 'premium_package', 'custom']),
    body('giftAmount').isFloat({ min: 0.1 }).withMessage('Gift amount must be greater than 0'),
    body('giftUnit').isIn(['GH/s', 'TH/s', 'percentage', 'multiplier', 'days', 'USDT']),
    body('duration').optional().isInt({ min: 1, max: 365 }).withMessage('Duration must be 1-365 days'),
    body('message').optional().isLength({ max: 500 }).withMessage('Message too long'),
    body('isAnonymous').optional().isBoolean()
], handleValidationErrors, async (req, res) => {
    try {
        const sponsorId = req.user.id;
        const {
            recipientId,
            giftType,
            giftAmount,
            giftUnit,
            duration = 30,
            message = '',
            isAnonymous = false
        } = req.body;

        // Validate recipient exists
        const recipient = await User.findByPk(recipientId);
        if (!recipient) {
            return res.status(404).json({
                success: false,
                message: 'Recipient not found'
            });
        }

        // Prevent self-gifting
        if (sponsorId === recipientId) {
            return res.status(400).json({
                success: false,
                message: 'Cannot gift to yourself'
            });
        }

        // Calculate gift value and cost
        const giftValue = calculateGiftValue(giftType, giftAmount, giftUnit, duration);
        const sponsorCost = giftValue * 0.8; // 20% discount for sponsor

        // Calculate bonuses
        const sponsorBonus = calculateSponsorBonus(giftType, giftAmount);
        const recipientBonus = calculateRecipientBonus(giftType, giftAmount);

        const sponsorship = Sponsorship.create({
            sponsorId,
            recipientId,
            giftType,
            giftAmount,
            giftUnit,
            giftValue,
            sponsorCost,
            duration,
            message,
            isAnonymous,
            sponsorBonus,
            recipientBonus,
            bonusType: 'hash_rate'
        });

        await sponsorship.save();

        // Activate immediately (in production, might require payment first)
        await sponsorship.activate();

        res.status(201).json({
            success: true,
            message: 'Gift sent successfully',
            data: sponsorship
        });
    } catch (error) {
        console.error('Send gift error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to send gift'
        });
    }
});

// @route   GET /api/v1/sponsorship/my-gifts
// @desc    Get user's sent and received gifts
// @access  Private
router.get('/my-gifts', [
    auth,
    query('type').optional().isIn(['sent', 'received', 'both']),
    query('status').optional().isIn(['pending', 'active', 'completed', 'expired', 'cancelled'])
], handleValidationErrors, async (req, res) => {
    try {
        const userId = req.user.id;
        const { type = 'both', status } = req.query;

        let sponsorships;
        if (status) {
            const query = { status };
            if (type === 'sent') {
                query.sponsorId = userId;
            } else if (type === 'received') {
                query.recipientId = userId;
            } else {
                query.$or = [{ sponsorId: userId }, { recipientId: userId }];
            }
            
            sponsorships = await Sponsorship.findAll({ 
                where: query,
                include: [{ model: db.User, as: 'recipient', attributes: ['first_name', 'last_name', 'username'] }]
            });
        } else {
            sponsorships = await Sponsorship.findActiveSponsorships(userId, type);
        }

        res.json({
            success: true,
            data: sponsorships
        });
    } catch (error) {
        console.error('Get gifts error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch gifts'
        });
    }
});

// @route   GET /api/v1/sponsorship/:sponsorshipId
// @desc    Get sponsorship details
// @access  Private
router.get('/:sponsorshipId', [
    auth,
    param('sponsorshipId').isMongoId().withMessage('Invalid sponsorship ID')
], handleValidationErrors, async (req, res) => {
    try {
        const { sponsorshipId } = req.params;
        const userId = req.user.id;

        const sponsorship = await Sponsorship.findByPk(sponsorshipId)
            .populate('recipientId', 'firstName lastName username');

        if (!sponsorship) {
            return res.status(404).json({
                success: false,
                message: 'Sponsorship not found'
            });
        }

        // Check if user is involved in this sponsorship
        const isInvolved = sponsorship.sponsorId.id.toString() === userId || 
                          sponsorship.recipientId.id.toString() === userId;

        if (!isInvolved) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        res.json({
            success: true,
            data: sponsorship
        });
    } catch (error) {
        console.error('Get sponsorship details error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch sponsorship details'
        });
    }
});

// @route   POST /api/v1/sponsorship/:sponsorshipId/cancel
// @desc    Cancel sponsorship
// @access  Private
router.post('/:sponsorshipId/cancel', [
    auth,
    sponsorshipLimiter,
    param('sponsorshipId').isMongoId().withMessage('Invalid sponsorship ID'),
    body('reason').optional().isLength({ max: 200 }).withMessage('Reason too long')
], handleValidationErrors, async (req, res) => {
    try {
        const { sponsorshipId } = req.params;
        const { reason } = req.body;
        const userId = req.user.id;

        const sponsorship = await Sponsorship.findByPk(sponsorshipId);

        if (!sponsorship) {
            return res.status(404).json({
                success: false,
                message: 'Sponsorship not found'
            });
        }

        // Only sponsor can cancel
        if (sponsorship.sponsorId.toString() !== userId) {
            return res.status(403).json({
                success: false,
                message: 'Only the sponsor can cancel this gift'
            });
        }

        await sponsorship.cancel(reason);

        res.json({
            success: true,
            message: 'Sponsorship cancelled successfully',
            data: sponsorship
        });
    } catch (error) {
        console.error('Cancel sponsorship error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to cancel sponsorship'
        });
    }
});

// @route   GET /api/v1/sponsorship/leaderboard
// @desc    Get sponsorship leaderboard
// @access  Public
router.get('/leaderboard', async (req, res) => {
    try {
        const topSponsors = await Sponsorship.aggregate([
            { $match: { status: { $in: ['active', 'completed'] } } },
            {
                $group: {
                    _id: '$sponsorId',
                    totalGifts: { $sum: 1 },
                    totalValue: { $sum: '$giftValue' },
                    totalCost: { $sum: '$sponsorCost' }
                }
            },
            { $sort: { totalValue: -1 } },
            { $limit: 10 },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'user'
                }
            },
            { $unwind: '$user' },
            {
                $project: {
                    _id: 1,
                    totalGifts: 1,
                    totalValue: 1,
                    totalCost: 1,
                    'user.first_name': 1,
                    'user.last_name': 1,
                    'user.username': 1
                }
            }
        ]);

        const topRecipients = await Sponsorship.aggregate([
            { $match: { status: { $in: ['active', 'completed'] } } },
            {
                $group: {
                    _id: '$recipientId',
                    totalReceived: { $sum: 1 },
                    totalValue: { $sum: '$giftValue' }
                }
            },
            { $sort: { totalValue: -1 } },
            { $limit: 10 },
            {
                $lookup: {
                    from: 'users',
                    localField: '_id',
                    foreignField: '_id',
                    as: 'user'
                }
            },
            { $unwind: '$user' },
            {
                $project: {
                    _id: 1,
                    totalReceived: 1,
                    totalValue: 1,
                    'user.first_name': 1,
                    'user.last_name': 1,
                    'user.username': 1
                }
            }
        ]);

        res.json({
            success: true,
            data: {
                topSponsors,
                topRecipients
            }
        });
    } catch (error) {
        console.error('Get leaderboard error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch leaderboard'
        });
    }
});

// @route   GET /api/v1/sponsorship/admin/statistics
// @desc    Get sponsorship statistics (admin only)
// @access  Private (Admin)
router.get('/admin/statistics', adminAuth, async (req, res) => {
    try {
        const statistics = await Sponsorship.getStatistics();

        const recentActivity = await Sponsorship.find()
            .populate('recipientId', 'firstName lastName username')
            .limit(20);

        res.json({
            success: true,
            data: {
                ...statistics,
                recentActivity
            }
        });
    } catch (error) {
        console.error('Get sponsorship statistics error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch sponsorship statistics'
        });
    }
});

// Helper functions
function calculateGiftValue(giftType, giftAmount, giftUnit, duration) {
    const basePrices = {
        'hash_power': { 'GH/s': 10, 'TH/s': 10000 },
        'mining_boost': { 'percentage': 50 },
        'reward_multiplier': { 'multiplier': 100 },
        'premium_package': { 'days': 20 },
        'custom': { 'USDT': 1 }
    };

    const basePrice = basePrices[giftType]?.[giftUnit] || 1;
    return giftAmount * basePrice * (duration / 30); // Normalized to 30 days
}

function calculateSponsorBonus(giftType, giftAmount) {
    // Sponsor gets 10% bonus hash rate for gifting
    return Math.min(giftAmount * 0.1, 50); // Max 50% bonus
}

function calculateRecipientBonus(giftType, giftAmount) {
    // Recipient gets 5% bonus on top of gift
    return Math.min(giftAmount * 0.05, 25); // Max 25% bonus
}

module.exports = router;




