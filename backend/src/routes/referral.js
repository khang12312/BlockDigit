const express = require('express');
const db = require('../models');
const { User } = db;
const { auth } = require('../middleware/auth');
const rateLimit = require('express-rate-limit');

const router = express.Router();

// Rate limiting for referral operations
const referralLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 20, // limit each IP to 20 requests per windowMs
    message: {
        success: false,
        message: 'Too many referral requests, please try again later'
    }
});

// @route   GET /api/v1/referral/validate/:code
// @desc    Validate a referral code
// @access  Public
router.get('/validate/:code', referralLimiter, async (req, res) => {
    try {
        const { code } = req.params;

        // Validate referral code format
        if (!code || code.length !== 8) {
            return res.status(400).json({
                success: false,
                message: 'Invalid referral code format'
            });
        }

        // Find user with this referral code
        const referrer = await User.findByReferralCode(code.toUpperCase());
        
        if (!referrer) {
            return res.status(404).json({
                success: false,
                message: 'Referral code not found'
            });
        }

        // Return referrer information (without sensitive data)
        const referrerInfo = {
            _id: referrer.id,
            firstName: referrer.first_name,
            lastName: referrer.last_name,
            username: referrer.username,
            referralLevel: referrer.referralLevel,
            totalReferrals: referrer.totalReferrals,
            createdAt: referrer.created_at
        };

        res.json({
            success: true,
            message: 'Valid referral code',
            data: {
                referrer: referrerInfo,
                isValid: true
            }
        });

    } catch (error) {
        console.error('Referral validation error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error during referral validation'
        });
    }
});

// @route   GET /api/v1/referral/stats/:userId
// @desc    Get referral statistics for a user
// @access  Private
router.get('/stats/:userId', auth, async (req, res) => {
    try {
        const { userId } = req.params;

        // Check if user is requesting their own stats or is admin
        // Convert both to string for comparison to handle ObjectId vs string mismatch
        if (req.user.user_id.toString() !== userId.toString() && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Calculate network size manually by counting referrals at each level
        const calculateNetworkSize = async (userId, maxLevel = 3) => {
            let totalSize = 0;
            
            const countReferralsAtLevel = async (parentId, level) => {
                if (level > maxLevel) return 0;
                
                const count = await User.count({
                    where: { referred_by: parentId }
                });
                
                if (count === 0) return 0;
                
                totalSize += count;
                
                // Recursively count referrals at next level
                const referrals = await User.findAll({
                    where: { referred_by: parentId },
                    attributes: ['id']
                });
                
                for (const referral of referrals) {
                    await countReferralsAtLevel(referral.id, level + 1);
                }
                
                return count;
            };
            
            await countReferralsAtLevel(userId, 1);
            return totalSize;
        };

        const networkSize = await calculateNetworkSize(userId);
        
        // Get referral data with safe defaults
        const totalReferrals = user.total_referrals || 0;
        const directReferrals = user.direct_referrals || 0;
        
        // Parse JSON fields if they exist, otherwise use defaults
        let referralLevel = 0;
        let totalReferralsByLevel = { level1: 0, level2: 0, level3: 0 };
        let levelCompletions = {
            level1: { completed: false, completedAt: null, rewardAmount: 0, rewardDistributed: 0 },
            level2: { completed: false, completedAt: null, rewardAmount: 0, rewardDistributed: 0 },
            level3: { completed: false, completedAt: null, rewardAmount: 0, rewardDistributed: 0 }
        };
        
        // Try to parse JSON fields if they exist (might be stored as JSON or TEXT)
        try {
            if (user.referral_level) referralLevel = typeof user.referral_level === 'number' ? user.referral_level : parseInt(user.referral_level) || 0;
            if (user.total_referrals_json) {
                const parsed = typeof user.total_referrals_json === 'string' ? JSON.parse(user.total_referrals_json) : user.total_referrals_json;
                totalReferralsByLevel = { ...totalReferralsByLevel, ...parsed };
            }
            if (user.level_completions) {
                const parsed = typeof user.level_completions === 'string' ? JSON.parse(user.level_completions) : user.level_completions;
                levelCompletions = { ...levelCompletions, ...parsed };
            }
        } catch (e) {
            // If parsing fails, use defaults
        }

        // Calculate referral statistics
        const stats = {
            myReferralCode: user.referral_code,
            referralLevel: referralLevel,
            totalReferrals: totalReferralsByLevel,
            directReferrals: directReferrals,
            levelCompletions: levelCompletions,
            networkSize: networkSize,
            referralLink: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/register?ref=${user.referral_code}`
        };

        res.json({
            success: true,
            message: 'Referral statistics retrieved successfully',
            data: stats
        });

    } catch (error) {
        console.error('Referral stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error retrieving referral statistics'
        });
    }
});

// @route   GET /api/v1/referral/network/:userId
// @desc    Get referral network tree for a user
// @access  Private
router.get('/network/:userId', auth, async (req, res) => {
    try {
        const { userId } = req.params;

        // Check if user is requesting their own network or is admin
        if (req.user.user_id.toString() !== userId.toString() && req.user.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Build referral network tree (simplified version)
        const buildNetworkTree = async (userId, level = 1, maxLevel = 3) => {
            if (level > maxLevel) return [];

            const referrals = await User.findAll({ 
                where: { referred_by: userId },
                attributes: ['first_name', 'last_name', 'username', 'referral_code', 'created_at', 'total_referrals']
            });

            const tree = [];
            for (const referral of referrals) {
                const node = {
                    ...referral,
                    level,
                    children: level < maxLevel ? await buildNetworkTree(referral.id, level + 1, maxLevel) : []
                };
                tree.push(node);
            }

            return tree;
        };

        const networkTree = await buildNetworkTree(userId);

        res.json({
            success: true,
            message: 'Referral network retrieved successfully',
            data: {
                user: {
                    _id: user.id,
                    firstName: user.first_name,
                    lastName: user.last_name,
                    username: user.username,
                    myReferralCode: user.referral_code
                },
                network: networkTree,
                totalLevels: 3
            }
        });

    } catch (error) {
        console.error('Referral network error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error retrieving referral network'
        });
    }
});

// @route   POST /api/v1/referral/claim-reward
// @desc    Claim referral level completion reward
// @access  Private
router.post('/claim-reward', auth, async (req, res) => {
    try {
        const { level } = req.body;
        const userId = req.user.user_id;

        if (!level || ![1, 2, 3].includes(level)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid level specified'
            });
        }

        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const levelKey = `level${level}`;
        const completion = user.levelCompletions[levelKey];

        // Check if level is completed and reward not yet claimed
        if (!completion.completed) {
            return res.status(400).json({
                success: false,
                message: `Level ${level} not yet completed`
            });
        }

        if (completion.rewardDistributed >= completion.rewardAmount) {
            return res.status(400).json({
                success: false,
                message: `Level ${level} reward already claimed`
            });
        }

        // Calculate claimable reward
        const claimableAmount = completion.rewardAmount - completion.rewardDistributed;

        // Update user balance and mark reward as distributed
        user.balance += claimableAmount;
        user.totalEarnings += claimableAmount;
        user.levelCompletions[levelKey].rewardDistributed = completion.rewardAmount;

        await user.save();

        res.json({
            success: true,
            message: `Level ${level} reward claimed successfully`,
            data: {
                claimedAmount: claimableAmount,
                newBalance: user.balance,
                totalEarnings: user.totalEarnings
            }
        });

    } catch (error) {
        console.error('Claim reward error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error claiming reward'
        });
    }
});

module.exports = router;




