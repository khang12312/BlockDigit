const express = require('express');
const { auth } = require('../middleware/auth');
const db = require('../models');
const { User } = db;
// Model import updated
// Model import updated
const rateLimit = require('express-rate-limit');

const router = express.Router();

// Rate limiting for deposits
const depositLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10,
    message: { success: false, message: 'Too many deposit requests' }
});

// @route   POST /api/v1/deposit/usdt-to-usdtz
// @desc    Deposit USDT and convert to USDT.z
// @access  Private
router.post('/usdt-to-usdtz', auth, depositLimiter, async (req, res) => {
    try {
        const { amount, txHash, network } = req.body;
        const userId = req.user.user_id;

        // Validation
        if (!amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid amount'
            });
        }

        if (!txHash) {
            return res.status(400).json({
                success: false,
                message: 'Transaction hash is required'
            });
        }

        if (!['ethereum', 'polygon', 'bsc'].includes(network)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid network. Must be ethereum, polygon, or bsc'
            });
        }

        // Get current conversion rate
        const conversionRate = await ConversionRate.findOne()
            .limit(1);

        if (!conversionRate) {
            return res.status(400).json({
                success: false,
                message: 'Conversion rate not set. Please contact admin.'
            });
        }

        const usdtToUsdtzRate = conversionRate.rates.usdtToUsdtz;
        const usdtzAmount = amount * usdtToUsdtzRate;

        // Get user
        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Check for duplicate transaction hash
        const existingTx = await Transaction.findOne({ 
            where: {
                tx_hash: txHash
            }
        });

        if (existingTx) {
            return res.status(400).json({
                success: false,
                message: 'Transaction already processed'
            });
        }

        // Update user balance
        const balanceBefore = user.balance;
        user.balance += usdtzAmount;
        user.totalDeposits = (user.totalDeposits || 0) + usdtzAmount;
        await user.save();

        // Create transaction record
        const transaction = await Transaction.create({
            user_id: userId,
            type: 'deposit',
            amount: usdtzAmount,
            currency: 'USDT.z',
            direction: 'credit',
            balanceBefore,
            balanceAfter: user.balance,
            status: 'completed',
            description: `Deposited ${amount} USDT, received ${usdtzAmount} USDT.z (Rate: 1 USDT = ${usdtToUsdtzRate} USDT.z)`,
            blockchain: {
                network,
                txHash,
                fromAddress: req.body.fromAddress || 'external'
            },
            metadata: {
                usdtAmount: amount,
                conversionRate: usdtToUsdtzRate,
                usdtzAmount
            },
            completedAt: Date.create()
        });

        res.json({
            success: true,
            message: 'Deposit successful',
            data: {
                transactionId: transaction.id,
                usdtDeposited: amount,
                usdtzReceived: usdtzAmount,
                conversionRate: usdtToUsdtzRate,
                newBalance: user.balance,
                txHash
            }
        });

    } catch (error) {
        console.error('Deposit error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to process deposit',
            error: error.message
        });
    }
});

// @route   GET /api/v1/deposit/conversion-rate
// @desc    Get current USDT to USDT.z conversion rate
// @access  Public
router.get('/conversion-rate', async (req, res) => {
    try {
        const conversionRate = await ConversionRate.findOne()
            .limit(1);

        if (!conversionRate) {
            return res.status(404).json({
                success: false,
                message: 'Conversion rate not set'
            });
        }

        res.json({
            success: true,
            data: {
                usdtToUsdtz: conversionRate.rates.usdtToUsdtz,
                usdtToBtcbsc: conversionRate.rates.usdtToBtcbsc,
                lastUpdated: conversionRate.created_at,
                setBy: conversionRate.setBy
            }
        });

    } catch (error) {
        console.error('Get conversion rate error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch conversion rate'
        });
    }
});

// @route   GET /api/v1/deposit/history
// @desc    Get user's deposit history
// @access  Private
router.get('/history', auth, async (req, res) => {
    try {
        const userId = req.user.user_id;
        const { page = 1, limit = 20 } = req.query;

        const deposits = await Transaction.findAll({ 
            where: {
                user_id: userId
            }
                type: 'deposit',
                status: 'completed'
            },
            offset: (page - 1) * limit,
            limit: parseInt(limit),
            order: [['created_at', 'DESC']]
        });

        const total = await Transaction.count({
            where: {
                user_id: userId
            }
                type: 'deposit',
                status: 'completed'
            }
        });

        res.json({
            success: true,
            data: deposits,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        });

    } catch (error) {
        console.error('Get deposit history error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch deposit history'
        });
    }
});

// @route   POST /api/v1/deposit/verify-transaction
// @desc    Verify blockchain transaction (can be called by webhook or manually)
// @access  Private
router.post('/verify-transaction', auth, async (req, res) => {
    try {
        const { txHash, network } = req.body;

        if (!txHash || !network) {
            return res.status(400).json({
                success: false,
                message: 'Transaction hash and network are required'
            });
        }

        // Check if transaction exists
        const transaction = await Transaction.findOne({ 
            where: {
                tx_hash: txHash
            }
        });

        if (transaction) {
            return res.json({
                success: true,
                verified: true,
                status: transaction.status,
                message: 'Transaction already processed'
            });
        }

        // In production, verify with blockchain API (Alchemy/Infura)
        // For now, return pending status
        res.json({
            success: true,
            verified: false,
            message: 'Transaction verification pending. Please complete deposit process.'
        });

    } catch (error) {
        console.error('Verify transaction error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to verify transaction'
        });
    }
});

module.exports = router;




