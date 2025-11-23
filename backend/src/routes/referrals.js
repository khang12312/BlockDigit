const express = require('express');
const { auth } = require('../middleware/auth');
const db = require('../models');
const { User } = db;

const router = express.Router();

// @route   GET /api/v1/referrals/stats
// @desc    Get referral statistics
// @access  Private
router.get('/stats', auth, async (req, res) => {
    try {
        const userId = req.user.user_id;
        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Calculate total network size
        const totalNetworkSize = user.totalReferrals.level1 + 
                                user.totalReferrals.level2 + 
                                user.totalReferrals.level3;

        // Calculate total rewards earned from referrals
        const totalRewardsEarned = 
            (user.levelCompletions.level1.rewardDistributed || 0) +
            (user.levelCompletions.level2.rewardDistributed || 0) +
            (user.levelCompletions.level3.rewardDistributed || 0);

        res.json({
            success: true,
            data: {
                myReferralCode: user.referral_code,
                totalReferrals: totalNetworkSize,
                directReferrals: user.totalReferrals.level1,
                level2Referrals: user.totalReferrals.level2,
                level3Referrals: user.totalReferrals.level3,
                levelCompletions: {
                    level1: {
                        completed: user.levelCompletions.level1.completed,
                        completedAt: user.levelCompletions.level1.completedAt,
                        rewardAmount: user.levelCompletions.level1.rewardAmount,
                        rewardDistributed: user.levelCompletions.level1.rewardDistributed
                    },
                    level2: {
                        completed: user.levelCompletions.level2.completed,
                        completedAt: user.levelCompletions.level2.completedAt,
                        rewardAmount: user.levelCompletions.level2.rewardAmount,
                        rewardDistributed: user.levelCompletions.level2.rewardDistributed
                    },
                    level3: {
                        completed: user.levelCompletions.level3.completed,
                        completedAt: user.levelCompletions.level3.completedAt,
                        rewardAmount: user.levelCompletions.level3.rewardAmount,
                        rewardDistributed: user.levelCompletions.level3.rewardDistributed
                    }
                },
                totalRewardsEarned,
                directReferralsList: user.direct_referrals.map(ref => ({
                    username: ref.username,
                    email: ref.email,
                    joinedAt: ref.created_at
                }))
            }
        });
    } catch (error) {
        console.error('Get referral stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve referral statistics',
            error: error.message
        });
    }
});

module.exports = router;




