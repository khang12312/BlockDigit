const express = require('express');
const { auth, adminAuth } = require('../middleware/auth');
const db = require('../models');
const { User, MiningPackage, UserMining, Transaction, SystemSetting } = db;
const rateLimit = require('express-rate-limit');

const router = express.Router();

// Rate limiting
const miningLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: { success: false, message: 'Too many requests' }
});

// @route   GET /api/v1/mining/admin-address
// @desc    Get admin wallet address for a specific network and token type
// @access  Private (User)
router.get('/admin-address', auth, async (req, res) => {
  console.log('🔍 /admin-address route hit in mining.js - query:', req.query);
  try {
    const { network, token_type = 'usdt' } = req.query;

    if (!network) {
      return res.status(400).json({
        success: false,
        error: 'Network parameter is required (ethereum, polygon, bsc)'
      });
    }

    const normalizedNetwork = network.toLowerCase();
    if (!['ethereum', 'polygon', 'bsc'].includes(normalizedNetwork)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid network. Supported: ethereum, polygon, bsc'
      });
    }

    // Get admin wallet addresses from settings
    console.log('🔍 Fetching admin wallet addresses from settings...');
    let adminWalletSettings;
    try {
      adminWalletSettings = await SystemSetting.getSetting('admin_wallet_addresses');
      console.log('📦 Raw admin wallet settings:', adminWalletSettings);
      console.log('📦 Type:', typeof adminWalletSettings);
    } catch (dbError) {
      console.error('❌ Database error fetching settings:', dbError);
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch admin wallet settings from database',
        details: dbError.message
      });
    }
    
    if (!adminWalletSettings) {
      console.warn('⚠️  Admin wallet addresses setting not found in database');
      return res.status(200).json({
        success: false,
        error: 'Admin wallet addresses not configured. Please configure them in admin settings.'
      });
    }

    let adminWallets = {};
    if (typeof adminWalletSettings === 'string') {
      try {
        adminWallets = JSON.parse(adminWalletSettings);
        console.log('✅ Parsed admin wallets from string:', adminWallets);
      } catch (e) {
        console.error('❌ Error parsing admin wallet settings:', e);
        return res.status(500).json({
          success: false,
          error: 'Invalid admin wallet configuration (JSON parse error)',
          details: e.message
        });
      }
    } else if (typeof adminWalletSettings === 'object') {
      adminWallets = adminWalletSettings;
      console.log('✅ Admin wallets is already an object:', adminWallets);
    } else {
      console.error('❌ Unexpected admin wallet settings type:', typeof adminWalletSettings);
      return res.status(500).json({
        success: false,
        error: 'Invalid admin wallet configuration format'
      });
    }

    // Normalize keys (handle both lowercase and capitalized)
    if (adminWallets.Ethereum && !adminWallets.ethereum) adminWallets.ethereum = adminWallets.Ethereum;
    if (adminWallets.Polygon && !adminWallets.polygon) adminWallets.polygon = adminWallets.Polygon;
    if (adminWallets.BSC && !adminWallets.bsc) adminWallets.bsc = adminWallets.BSC;

    console.log('🔍 Available wallet networks:', Object.keys(adminWallets));
    console.log('🔍 Looking for network:', normalizedNetwork);
    console.log('🔍 Admin wallets object:', JSON.stringify(adminWallets, null, 2));

    const adminAddress = adminWallets[normalizedNetwork] || adminWallets[normalizedNetwork.charAt(0).toUpperCase() + normalizedNetwork.slice(1)];

    if (!adminAddress || adminAddress.trim() === '') {
      console.warn(`⚠️  Admin wallet address not found for ${normalizedNetwork} network`);
      console.warn(`⚠️  Available keys: ${Object.keys(adminWallets).join(', ')}`);
      return res.status(200).json({
        success: false,
        error: `Admin wallet address not configured for ${normalizedNetwork} network. Please configure it in admin settings. Available networks: ${Object.keys(adminWallets).length > 0 ? Object.keys(adminWallets).join(', ') : 'none'}`
      });
    }

    console.log(`✅ Found admin address for ${normalizedNetwork}: ${adminAddress}`);
    res.json({
      success: true,
      data: {
        network: normalizedNetwork,
        token_type: token_type,
        admin_wallet_address: adminAddress
      }
    });

  } catch (error) {
    console.error('Get admin address error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch admin wallet address',
      details: error.message
    });
  }
});

// @route   GET /api/v1/mining/packages
// @desc    Get all available mining packages
// @access  Public
router.get('/packages', async (req, res) => {
    try {
        const packages = await MiningPackage.findAll({ 
            where: { is_active: true },
            order: [['price', 'ASC']]
        });
        
        res.json({
            success: true,
            data: packages
        });
    } catch (error) {
        console.error('Get packages error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch mining packages',
            error: error.message
        });
    }
});

// @route   GET /api/v1/mining/packages/details/:id
// @desc    Get package details by ID
// @access  Public
router.get('/packages/details/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const packageId = parseInt(id);

        if (isNaN(packageId)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid package ID'
            });
        }

        const miningPackage = await MiningPackage.findByPk(packageId);
        
        if (!miningPackage) {
            return res.status(404).json({
                success: false,
                message: 'Mining package not found'
            });
        }

        res.json({
            success: true,
            data: miningPackage
        });
    } catch (error) {
        console.error('Get package details error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch package details',
            error: error.message
        });
    }
});

// @route   GET /api/v1/mining/packages/:type
// @desc    Get packages by type (regular or premium)
// @access  Public
router.get('/packages/:type', async (req, res) => {
    try {
        const { type } = req.params;
        
        if (!['regular', 'premium'].includes(type)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid package type'
            });
        }

        const packages = await MiningPackage.findAll({ 
            where: { package_type: type, is_active: true }
        });
        
        res.json({
            success: true,
            data: packages
        });
    } catch (error) {
        console.error('Get packages by type error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch packages'
        });
    }
});

// @route   POST /api/v1/mining/purchase
// @desc    Purchase a mining package
// @access  Private
// NOTE: This route has been MOVED to miningPurchases.js to support blockchain payments
// The new route in miningPurchases.js supports both 'balance' and 'blockchain' payment methods
// This route is commented out to prevent conflicts - all purchase requests should go to miningPurchases.js
/*
router.post('/purchase', auth, miningLimiter, async (req, res) => {
    // OLD CODE - MOVED TO miningPurchases.js
});
*/

// @route   GET /api/v1/mining/my-packages
// @desc    Get user's active mining packages with wallet info
// @access  Private
router.get('/my-packages', auth, async (req, res) => {
    try {
        const userId = req.user.user_id;

        // TODO: Implement UserMining and Wallet models in Sequelize
        const packagesWithWallets = []; // Placeholder

        res.json({
            success: true,
            count: packagesWithWallets.length,
            data: packagesWithWallets
        });
    } catch (error) {
        console.error('Get user packages error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch mining packages'
        });
    }
});

// @route   GET /api/v1/mining/status
// @desc    Get mining status
// @access  Private
router.get('/status', auth, async (req, res) => {
    try {
        const userId = req.user.user_id;
        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Get all active mining packages for user
        const activeMining = await UserMining.findAll({
            where: {
                user_id: userId,
                status: 'active'
            },
            include: [
                {
                    model: MiningPackage,
                    as: 'package',
                    attributes: ['id', 'name', 'price', 'base_hash_rate', 'package_type']
                }
            ],
            order: [['started_at', 'DESC']]
        });

        // Calculate total earnings from all packages
        const totalEarnings = activeMining.reduce((sum, mining) => {
            return sum + parseFloat(mining.earned_usdtz || 0);
        }, 0);

        // Calculate average hash rate (weighted by package base hash rate and mining speed)
        let totalHashRate = 0;
        let packageCount = 0;
        activeMining.forEach(mining => {
            const baseHashRate = parseFloat(mining.package?.base_hash_rate || 1.0);
            const miningSpeed = parseFloat(mining.mining_speed || 1.0);
            totalHashRate += baseHashRate * miningSpeed;
            packageCount++;
        });
        const averageHashRate = packageCount > 0 ? totalHashRate / packageCount : 1.0;

        // Format packages for response
        const packages = activeMining.map(mining => ({
            id: mining.id,
            package_id: mining.package_id,
            package: mining.package,
            status: mining.status,
            progress: parseFloat(mining.progress || 0),
            mining_speed: parseFloat(mining.mining_speed || 1.0),
            direct_referrals: mining.direct_referrals || 0,
            reward_started: mining.reward_started || false,
            total_reward_usdtz: parseFloat(mining.total_reward_usdtz || 0),
            earned_usdtz: parseFloat(mining.earned_usdtz || 0),
            started_at: mining.started_at,
            completed_at: mining.completed_at
        }));

        res.json({
            success: true,
            data: {
                status: activeMining.length > 0 ? 'active' : 'inactive',
                hashRate: parseFloat(averageHashRate.toFixed(2)),
                totalEarnings: parseFloat(totalEarnings.toFixed(4)),
                activePackages: activeMining.length,
                packages: packages
            }
        });
    } catch (error) {
        console.error('Get mining status error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get mining status',
            error: error.message
        });
    }
});

// @route   POST /api/v1/mining/claim-reward
// @desc    Claim level reward (regular mining)
// @access  Private
router.post('/claim-reward', auth, miningLimiter, async (req, res) => {
    return res.status(501).json({
        success: false,
        message: 'Claim reward is not implemented following the Sequelize migration.'
    });
});

// @route   POST /api/v1/mining/update-level-completion
// @desc    Update level completion status (called by referral system)
// @access  Private
router.post('/update-level-completion', auth, async (req, res) => {
    try {
        const userId = req.user.user_id;
        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Get user's active regular mining packages
        const regularMining = await UserMining.findAll({
            where: {
                user_id: userId,
                package_type: 'regular',
                status: 'active'
            }
        });

        const updates = [];

        for (const mining of regularMining) {
            const pkg = mining.package_id;
            const userReferrals = user.totalReferrals;

            // Check Level 1
            if (!mining.regularMining.level1.completed && 
                userReferrals.level1 >= pkg.regularPackage.requiredReferrals.level1) {
                mining.regularMining.level1.completed = true;
                mining.regularMining.level1.completedAt = new Date();
                updates.push({ miningId: mining.id, level: 1 });
            }

            // Check Level 2
            if (!mining.regularMining.level2.completed && 
                userReferrals.level2 >= pkg.regularPackage.requiredReferrals.level2) {
                mining.regularMining.level2.completed = true;
                mining.regularMining.level2.completedAt = new Date();
                updates.push({ miningId: mining.id, level: 2 });
            }

            // Check Level 3
            if (!mining.regularMining.level3.completed && 
                userReferrals.level3 >= pkg.regularPackage.requiredReferrals.level3) {
                mining.regularMining.level3.completed = true;
                mining.regularMining.level3.completedAt = new Date();
                mining.status = 'completed';
                updates.push({ miningId: mining.id, level: 3 });
            }

            await mining.updateMiningSpeed();
            // mining.save() is not needed - updateMiningSpeed already saves
        }

        res.json({
            success: true,
            message: 'Level completions updated',
            data: { updates }
        });

    } catch (error) {
        console.error('Update level completion error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update level completion'
        });
    }
});

// @route   POST /api/v1/mining/admin/process-payouts
// @desc    Process premium mining payouts (Admin only)
// @access  Admin
router.post('/admin/process-payouts', adminAuth, async (req, res) => {
    return res.status(501).json({
        success: false,
        message: 'Premium payout processing is not implemented following the Sequelize migration.'
    });
});

// @route   POST /api/v1/mining/pause
// @desc    Pause mining
// @access  Private
router.post('/pause', auth, async (req, res) => {
    try {
        const { miningId } = req.body;
        const userId = req.user.user_id;

        const userMining = await UserMining.findOne({ where: { id: miningId, user_id: userId } });
        if (!userMining) {
            return res.status(404).json({
                success: false,
                message: 'Mining package not found'
            });
        }

        await userMining.update({ status: 'paused' });

        res.json({
            success: true,
            message: 'Mining paused successfully'
        });
    } catch (error) {
        console.error('Pause mining error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to pause mining'
        });
    }
});

// @route   POST /api/v1/mining/resume
// @desc    Resume mining
// @access  Private
router.post('/resume', auth, async (req, res) => {
    try {
        const { miningId } = req.body;
        const userId = req.user.user_id;

        const userMining = await UserMining.findOne({ where: { id: miningId, user_id: userId } });
        if (!userMining) {
            return res.status(404).json({
                success: false,
                message: 'Mining package not found'
            });
        }

        await userMining.update({ status: 'active' });

        res.json({
            success: true,
            message: 'Mining resumed successfully'
        });
    } catch (error) {
        console.error('Resume mining error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to resume mining'
        });
    }
});

// @route   POST /api/v1/mining/renew
// @desc    Renew/Repurchase a mining package (allows users to buy same package again)
// @access  Private
router.post('/renew', auth, miningLimiter, async (req, res) => {
    return res.status(501).json({
        success: false,
        message: 'Renew mining package is not implemented following the Sequelize migration.'
    });
});

module.exports = router;
