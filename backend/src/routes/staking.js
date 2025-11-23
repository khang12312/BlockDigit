const express = require('express');
const { body, param, validationResult } = require('express-validator');
const { auth, adminAuth } = require('../middleware/auth');
const stakingService = require('../services/stakingService');
const rateLimit = require('express-rate-limit');

const router = express.Router();

// Rate limiting
const stakingLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 30,
    message: { success: false, message: 'Too many staking requests' }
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

// @route   GET /api/v1/staking/pools
// @desc    Get all active staking pools
// @access  Public
router.get('/pools', async (req, res) => {
    try {
        const result = await stakingService.getActiveStakingPools();
        
        if (result.success) {
            res.json({
                success: true,
                data: result.pools
            });
        } else {
            res.status(400).json({
                success: false,
                message: result.message
            });
        }
    } catch (error) {
        console.error('Get staking pools error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch staking pools'
        });
    }
});

// @route   GET /api/v1/staking/pools/:poolId
// @desc    Get staking pool by ID
// @access  Public
router.get('/pools/:poolId', [
    param('poolId').isInt().withMessage('Invalid pool ID')
], handleValidationErrors, async (req, res) => {
    try {
        const { poolId } = req.params;
        const result = await stakingService.getStakingPoolById(poolId);
        
        if (result.success) {
            res.json({
                success: true,
                data: result.pool
            });
        } else {
            res.status(404).json({
                success: false,
                message: result.message
            });
        }
    } catch (error) {
        console.error('Get staking pool error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch staking pool'
        });
    }
});

// @route   POST /api/v1/staking/stake
// @desc    Stake tokens in a pool
// @access  Private
router.post('/stake', [
    auth,
    stakingLimiter,
    body('poolId').isInt().withMessage('Invalid pool ID'),
    body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0')
], handleValidationErrors, async (req, res) => {
    try {
        const { poolId, amount } = req.body;
        const userId = req.user.user_id || req.user.id;
        
        const result = await stakingService.stakeTokens(userId, poolId, amount);
        
        if (result.success) {
            res.status(201).json({
                success: true,
                message: 'Tokens staked successfully',
                data: {
                    staking: result.staking,
                    rewardInfo: result.rewardInfo
                }
            });
        } else {
            res.status(400).json({
                success: false,
                message: result.message
            });
        }
    } catch (error) {
        console.error('Stake tokens error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to stake tokens'
        });
    }
});

// @route   GET /api/v1/staking/my-stakings
// @desc    Get user's staking positions
// @access  Private
router.get('/my-stakings', auth, async (req, res) => {
    try {
        const userId = req.user.user_id || req.user.id;
        const { status } = req.query;
        
        const result = await stakingService.getUserStakings(userId, status);
        
        if (result.success) {
            res.json({
                success: true,
                data: result.stakings
            });
        } else {
            res.status(400).json({
                success: false,
                message: result.message
            });
        }
    } catch (error) {
        console.error('Get user stakings error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch staking positions'
        });
    }
});

// @route   POST /api/v1/staking/withdraw/:stakingId
// @desc    Withdraw staking (early or matured)
// @access  Private
router.post('/withdraw/:stakingId', [
    auth,
    stakingLimiter,
    param('stakingId').isInt().withMessage('Invalid staking ID'),
    body('isEarlyWithdrawal').optional().isBoolean().withMessage('isEarlyWithdrawal must be boolean')
], handleValidationErrors, async (req, res) => {
    try {
        const { stakingId } = req.params;
        const { isEarlyWithdrawal = false } = req.body;
        const userId = req.user.user_id || req.user.id;
        
        const result = await stakingService.withdrawStaking(userId, stakingId, isEarlyWithdrawal);
        
        if (result.success) {
            res.json({
                success: true,
                message: 'Staking withdrawn successfully',
                data: {
                    withdrawal: result.withdrawal,
                    staking: result.staking
                }
            });
        } else {
            res.status(400).json({
                success: false,
                message: result.message
            });
        }
    } catch (error) {
        console.error('Withdraw staking error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to withdraw staking'
        });
    }
});

// @route   GET /api/v1/staking/statistics
// @desc    Get staking statistics (admin only)
// @access  Private (Admin)
router.get('/statistics', adminAuth, async (req, res) => {
    try {
        const result = await stakingService.getStakingStatistics();
        
        if (result.success) {
            res.json({
                success: true,
                data: result.statistics
            });
        } else {
            res.status(400).json({
                success: false,
                message: result.message
            });
        }
    } catch (error) {
        console.error('Get staking statistics error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch staking statistics'
        });
    }
});

// @route   POST /api/v1/staking/admin/create-pool
// @desc    Create a new staking pool (admin only)
// @access  Private (Admin)
router.post('/admin/create-pool', [
    adminAuth,
    body('name').trim().isLength({ min: 3, max: 100 }).withMessage('Name must be 3-100 characters'),
    body('description').trim().isLength({ min: 10, max: 500 }).withMessage('Description must be 10-500 characters'),
    body('tokenSymbol').isIn(['USDT', 'ETH', 'BTC', 'MATIC', 'BNB']).withMessage('Invalid token symbol'),
    body('minimumStake').isFloat({ min: 1 }).withMessage('Minimum stake must be at least 1'),
    body('annualPercentageYield').isFloat({ min: 0, max: 100 }).withMessage('APY must be between 0-100%'),
    body('stakingDurations').isArray({ min: 1 }).withMessage('At least one staking duration required'),
    body('stakingDurations.*.duration').isInt({ min: 1 }).withMessage('Duration must be at least 1 day'),
    body('stakingDurations.*.multiplier').isFloat({ min: 0.1, max: 5.0 }).withMessage('Multiplier must be 0.1-5.0')
], handleValidationErrors, async (req, res) => {
    try {
        const poolData = req.body;
        const adminId = req.user.id;
        
        const result = await stakingService.createStakingPool(poolData, adminId);
        
        if (result.success) {
            res.status(201).json({
                success: true,
                message: 'Staking pool created successfully',
                data: result.pool
            });
        } else {
            res.status(400).json({
                success: false,
                message: result.message
            });
        }
    } catch (error) {
        console.error('Create staking pool error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create staking pool'
        });
    }
});

// @route   PUT /api/v1/staking/admin/pools/:poolId
// @desc    Update staking pool (admin only)
// @access  Private (Admin)
router.put('/admin/pools/:poolId', [
    adminAuth,
    param('poolId').isInt().withMessage('Invalid pool ID'),
    body('name').optional().trim().isLength({ min: 3, max: 100 }).withMessage('Name must be 3-100 characters'),
    body('description').optional().trim().isLength({ min: 10, max: 500 }).withMessage('Description must be 10-500 characters'),
    body('annualPercentageYield').optional().isFloat({ min: 0, max: 100 }).withMessage('APY must be between 0-100%'),
    body('isActive').optional().isBoolean().withMessage('isActive must be boolean')
], handleValidationErrors, async (req, res) => {
    try {
        const { poolId } = req.params;
        const updateData = req.body;
        const adminId = req.user.id;
        
        const result = await stakingService.updateStakingPool(poolId, updateData, adminId);
        
        if (result.success) {
            res.json({
                success: true,
                message: 'Staking pool updated successfully',
                data: result.pool
            });
        } else {
            res.status(400).json({
                success: false,
                message: result.message
            });
        }
    } catch (error) {
        console.error('Update staking pool error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update staking pool'
        });
    }
});

// @route   POST /api/v1/staking/admin/distribute-rewards
// @desc    Manually trigger reward distribution (admin only)
// @access  Private (Admin)
router.post('/admin/distribute-rewards', adminAuth, async (req, res) => {
    try {
        const result = await stakingService.distributeRewards();
        
        if (result.success) {
            res.json({
                success: true,
                message: 'Rewards distributed successfully',
                data: {
                    distributedCount: result.distributedCount,
                    totalDistributed: result.totalDistributed
                }
            });
        } else {
            res.status(400).json({
                success: false,
                message: result.message
            });
        }
    } catch (error) {
        console.error('Distribute rewards error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to distribute rewards'
        });
    }
});

module.exports = router;



