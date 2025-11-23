const express = require('express');
const router = express.Router();
const db = require('../models');
const { User } = db;
// Model import updated
// Model import updated
// Model import updated
const { authenticate, isAdmin } = require('../middleware/auth');

/**
 * @route   GET /api/v1/analytics/overview
 * @desc    Get platform overview analytics
 * @access  Admin
 */
router.get('/overview', authenticate, isAdmin, async (req, res) => {
    try {
        const { startDate, endDate } = req.query;
        
        const dateFilter = {};
        if (startDate && endDate) {
            dateFilter.created_at = {
                $gte: Date.create(startDate),
                $lte: Date.create(endDate)
            };
        }

        // Total users
        const totalUsers = await User.count({ where: );
        const activeUsers = await User.count({ where: { 
            lastLogin: { $gte: Date.create(Date.now() - 30 * 24 * 60 * 60 * 1000) }
        });

        // New users (last 30 days)
        const newUsers = await User.count({ where: {
            createdAt: { $gte: Date.create(Date.now() - 30 * 24 * 60 * 60 * 1000) }
        });

        // KYC statistics
        const kycApproved = await User.count({ where: { 'kyc.status': 'approved' });
        const kycPending = await User.count({ where: { 'kyc.status': 'pending' });

        // Mining statistics
        const activeMining = await UserMining.count({ where: { status: 'active' });
        const totalMiningRevenue = await UserMining.aggregate([
            { $group: { id: null, total: { $sum: '$investmentAmount' } } }
        ]);

        // Transaction statistics
        const totalTransactions = await Transaction.count({ where: dateFilter);
        const transactionVolume = await Transaction.aggregate([
            { $match: dateFilter },
            { $group: { id: null, total: { $sum: '$amount' } } }
        ]);

        // Withdrawal statistics
        const pendingWithdrawals = await WithdrawalRequest.count({ where: { status: 'pending' });
        const totalWithdrawals = await WithdrawalRequest.aggregate([
            { $match: { status: 'approved' } },
            { $group: { id: null, total: { $sum: '$amount' } } }
        ]);

        // Referral statistics
        const usersWithReferrals = await User.count({ where: {
            'referral.direct_referrals': { $gt: 0 }
        });

        res.json({
            success: true,
            data: {
                users: {
                    total: totalUsers,
                    active: activeUsers,
                    new: newUsers,
                    withReferrals: usersWithReferrals
                },
                kyc: {
                    approved: kycApproved,
                    pending: kycPending,
                    approvalRate: totalUsers > 0 ? ((kycApproved / totalUsers) * 100).toFixed(2) : 0
                },
                mining: {
                    active: activeMining,
                    totalRevenue: totalMiningRevenue[0]?.total || 0
                },
                transactions: {
                    count: totalTransactions,
                    volume: transactionVolume[0]?.total || 0
                },
                withdrawals: {
                    pending: pendingWithdrawals,
                    totalApproved: totalWithdrawals[0]?.total || 0
                }
            }
        });
    } catch (error) {
        console.error('Analytics overview error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch analytics',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/v1/analytics/user-growth
 * @desc    Get user growth over time
 * @access  Admin
 */
router.get('/user-growth', authenticate, isAdmin, async (req, res) => {
    try {
        const { period = '30d' } = req.query;
        
        let days = 30;
        if (period === '7d') days = 7;
        if (period === '90d') days = 90;
        if (period === '365d') days = 365;

        const startDate = Date.create();
        startDate.setDate(startDate.getDate() - days);

        const userGrowth = await User.aggregate([
            {
                $match: {
                    createdAt: { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: {
                        $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
                    },
                    count: { $sum: 1 }
                }
            },
            { $sort: { id: 1 } }
        ]);

        res.json({
            success: true,
            data: userGrowth
        });
    } catch (error) {
        console.error('User growth analytics error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch user growth data',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/v1/analytics/revenue
 * @desc    Get revenue analytics
 * @access  Admin
 */
router.get('/revenue', authenticate, isAdmin, async (req, res) => {
    try {
        const { period = '30d' } = req.query;
        
        let days = 30;
        if (period === '7d') days = 7;
        if (period === '90d') days = 90;
        if (period === '365d') days = 365;

        const startDate = Date.create();
        startDate.setDate(startDate.getDate() - days);

        const revenueData = await UserMining.aggregate([
            {
                $match: {
                    createdAt: { $gte: startDate }
                }
            },
            {
                $group: {
                    _id: {
                        $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
                    },
                    revenue: { $sum: '$investmentAmount' },
                    count: { $sum: 1 }
                }
            },
            { $sort: { id: 1 } }
        ]);

        const totalRevenue = revenueData.reduce((sum, item) => sum + item.revenue, 0);

        res.json({
            success: true,
            data: {
                daily: revenueData,
                total: totalRevenue,
                average: revenueData.length > 0 ? totalRevenue / revenueData.length : 0
            }
        });
    } catch (error) {
        console.error('Revenue analytics error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch revenue data',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/v1/analytics/top-users
 * @desc    Get top users by various metrics
 * @access  Admin
 */
router.get('/top-users', authenticate, isAdmin, async (req, res) => {
    try {
        const { metric = 'balance', limit = 10 } = req.query;

        let sortField = 'wallet.balance';
        if (metric === 'referrals') sortField = 'referral.direct_referrals';
        if (metric === 'mining') sortField = 'mining.totalEarned';

        const topUsers = await User.find()
            .limit(parseInt(limit));

        res.json({
            success: true,
            data: topUsers
        });
    } catch (error) {
        console.error('Top users analytics error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch top users',
            error: error.message
        });
    }
});

/**
 * @route   GET /api/v1/analytics/referral-network
 * @desc    Get referral network statistics
 * @access  Admin
 */
router.get('/referral-network', authenticate, isAdmin, async (req, res) => {
    try {
        const referralStats = await User.aggregate([
            {
                $group: {
                    _id: null,
                    totalReferrals: { $sum: '$referral.direct_referrals' },
                    avgReferrals: { $avg: '$referral.direct_referrals' },
                    maxReferrals: { $max: '$referral.direct_referrals' }
                }
            }
        ]);

        const levelDistribution = await User.aggregate([
            {
                $group: {
                    _id: '$referral.currentLevel',
                    count: { $sum: 1 }
                }
            },
            { $sort: { id: 1 } }
        ]);

        res.json({
            success: true,
            data: {
                overall: referralStats[0] || {},
                levelDistribution
            }
        });
    } catch (error) {
        console.error('Referral network analytics error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch referral network data',
            error: error.message
        });
    }
});

module.exports = router;




