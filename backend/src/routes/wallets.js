const express = require('express');
const { auth, kycRequired } = require('../middleware/auth');
// Model import updated
// Model import updated
const db = require('../models');
const { User } = db;
// Model import updated
const { body, validationResult } = require('express-validator');
const { walletLimiter, withdrawalLimiter } = require('../middleware/rateLimiter');
const { ethers } = require('ethers');

const router = express.Router();

// @route   GET /api/v1/wallets
// @desc    Get all user wallets
// @access  Private
router.get('/', auth, async (req, res) => {
    try {
        const userId = req.user.user_id;
        
        const wallets = await Wallet.getUserWallets(userId, {
            status: req.query.status
        });

        const totalStats = await Wallet.getTotalBalance(userId);

        res.json({
            success: true,
            message: 'Wallets retrieved successfully',
            data: {
                wallets,
                summary: totalStats
            }
        });
    } catch (error) {
        console.error('Get wallets error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve wallets',
            error: error.message
        });
    }
});

// @route   GET /api/v1/wallets/:walletId
// @desc    Get specific wallet details
// @access  Private
router.get('/:walletId', auth, async (req, res) => {
    try {
        const userId = req.user.user_id;
        const { walletId } = req.params;

        const wallet = await Wallet.findOne({ 
            where: {
                id: walletId,
                user_id: userId
            }
        });

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        res.json({
            success: true,
            message: 'Wallet details retrieved successfully',
            data: wallet
        });
    } catch (error) {
        console.error('Get wallet error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve wallet',
            error: error.message
        });
    }
});

// @route   POST /api/v1/wallets/rename
// @desc    Rename a wallet
// @access  Private
router.post('/rename', [
    auth,
    body('walletId').notEmpty().withMessage('Wallet ID is required'),
    body('newName').trim().isLength({ min: 1, max: 50 }).withMessage('Wallet name must be 1-50 characters')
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

        const userId = req.user.user_id;
        const { walletId, newName } = req.body;

        const wallet = await Wallet.findOne({ 
            where: {
                id: walletId,
                user_id: userId
            }
        });

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        await wallet.rename(newName);

        res.json({
            success: true,
            message: 'Wallet renamed successfully',
            data: {
                walletId: wallet.id,
                walletNumber: wallet.walletNumber,
                oldName: wallet.walletName,
                newName: newName
            }
        });
    } catch (error) {
        console.error('Rename wallet error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to rename wallet',
            error: error.message
        });
    }
});

// @route   POST /api/v1/wallets/withdraw
// @desc    Create withdrawal request with admin approval
// @access  Private (KYC Required)
router.post('/withdraw', withdrawalLimiter, [
    auth,
    kycRequired,
    body('walletId').notEmpty().withMessage('Wallet ID is required'),
    body('amount').isFloat({ min: 10 }).withMessage('Minimum withdrawal is 10 USDT'),
    body('toAddress').custom((value) => {
        if (!ethers.isAddress(value)) {
            throw Error.create('Invalid wallet address');
        }
        return true;
    }),
    body('network').isIn(['ethereum', 'polygon', 'bsc']).withMessage('Invalid network')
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

        const userId = req.user.user_id;
        const { walletId, amount, toAddress, network } = req.body;
        
        // Validate wallet address format
        if (!ethers.isAddress(toAddress)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid wallet address format. Please verify the address.'
            });
        }

        // Get user and wallet
        const user = await User.findByPk(userId);
        const wallet = await Wallet.findOne({ 
            where: {
                id: walletId,
                user_id: userId
            }
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        // Check wallet status
        if (wallet.status !== 'active') {
            return res.status(400).json({
                success: false,
                message: 'Wallet is not active'
            });
        }

        // Check KYC status
        if (!user.canWithdraw()) {
            return res.status(403).json({
                success: false,
                message: 'KYC approval required for withdrawals',
                kycStatus: user.kyc_status
            });
        }

        // Check wallet balance
        if (wallet.balance < amount) {
            return res.status(400).json({
                success: false,
                message: 'Insufficient balance in wallet',
                available: wallet.balance,
                requested: amount
            });
        }

        // Deduct balance from wallet (pending withdrawal)
        await wallet.deductBalance(amount, `Withdrawal request to ${toAddress}`);

        // Create withdrawal request (pending admin approval)
        const withdrawalReq = WithdrawalRequest.create({
            userId: user.id,
            amount,
            currency: wallet.currency,
            toAddress,
            network,
            status: 'pending',
            ipAddress: req.ip,
            userAgent: req.get('user-agent'),
            metadata: {
                walletId: wallet.id,
                walletNumber: wallet.walletNumber,
                walletName: wallet.walletName
            }
        });
        await withdrawalReq.save();

        res.json({
            success: true,
            message: 'Withdrawal request submitted successfully. Pending admin approval.',
            data: {
                requestId: withdrawalReq.id,
                amount,
                toAddress,
                network,
                status: 'pending',
                walletName: wallet.walletName,
                remainingBalance: wallet.balance,
                estimatedProcessingTime: '24-48 hours after admin approval'
            }
        });
    } catch (error) {
        console.error('Withdrawal error:', error);
        res.status(500).json({
            success: false,
            message: 'Withdrawal request failed',
            error: error.message
        });
    }
});

// @route   GET /api/v1/wallets/withdrawal-requests
// @desc    Get user's withdrawal requests
// @access  Private
router.get('/withdrawal-requests', auth, async (req, res) => {
    try {
        const userId = req.user.user_id;
        const { status, page = 1, limit = 20 } = req.query;

        const query = { userId };
        if (status) {
            query.status = status;
        }

        const withdrawals = await WithdrawalRequest.findAll({
            where: query,
            limit: parseInt(limit),
            offset: (parseInt(page) - 1) * parseInt(limit),
            order: [['created_at', 'DESC']]
        });

        const total = await WithdrawalRequest.count({ where: query });

        res.json({
            success: true,
            message: 'Withdrawal requests retrieved successfully',
            data: {
                withdrawals,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / parseInt(limit))
                }
            }
        });
    } catch (error) {
        console.error('Get withdrawal requests error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve withdrawal requests',
            error: error.message
        });
    }
});

// @route   POST /api/v1/wallets/transfer
// @desc    Transfer balance between user's wallets
// @access  Private
router.post('/transfer', [
    auth,
    body('fromWalletId').notEmpty().withMessage('Source wallet ID is required'),
    body('toWalletId').notEmpty().withMessage('Destination wallet ID is required'),
    body('amount').isFloat({ min: 1 }).withMessage('Minimum transfer is 1 USDT')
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

        const userId = req.user.user_id;
        const { fromWalletId, toWalletId, amount } = req.body;

        if (fromWalletId === toWalletId) {
            return res.status(400).json({
                success: false,
                message: 'Cannot transfer to the same wallet'
            });
        }

        const fromWallet = await Wallet.findOne({ 
            where: {
                id: fromWalletId,
                user_id: userId
            }
        });

        const toWallet = await Wallet.findOne({ 
            where: {
                id: toWalletId,
                user_id: userId
            }
        });

        if (!fromWallet || !toWallet) {
            return res.status(404).json({
                success: false,
                message: 'One or both wallets not found'
            });
        }

        if (fromWallet.balance < amount) {
            return res.status(400).json({
                success: false,
                message: 'Insufficient balance in source wallet',
                available: fromWallet.balance,
                requested: amount
            });
        }

        // Perform transfer
        await fromWallet.deductBalance(amount, `Transfer to ${toWallet.walletName}`);
        await toWallet.addBalance(amount, `Transfer from ${fromWallet.walletName}`);

        res.json({
            success: true,
            message: 'Transfer completed successfully',
            data: {
                amount,
                from: {
                    walletId: fromWallet.id,
                    walletName: fromWallet.walletName,
                    newBalance: fromWallet.balance
                },
                to: {
                    walletId: toWallet.id,
                    walletName: toWallet.walletName,
                    newBalance: toWallet.balance
                },
                timestamp: Date.create()
            }
        });
    } catch (error) {
        console.error('Transfer error:', error);
        res.status(500).json({
            success: false,
            message: 'Transfer failed',
            error: error.message
        });
    }
});

// @route   POST /api/v1/wallets/validate-address
// @desc    Validate blockchain wallet address
// @access  Private
router.post('/validate-address', [
    auth,
    body('address').notEmpty().withMessage('Address is required'),
    body('network').isIn(['ethereum', 'polygon', 'bsc']).withMessage('Invalid network')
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

        const { address, network } = req.body;

        // Validate address format
        const isValid = ethers.isAddress(address);
        
        let checksumAddress = null;
        if (isValid) {
            try {
                checksumAddress = ethers.getAddress(address);
            } catch (e) {
                // Address is valid but not checksummed
                checksumAddress = address;
            }
        }

        res.json({
            success: true,
            message: isValid ? 'Address is valid' : 'Address is invalid',
            data: {
                address,
                isValid,
                checksumAddress,
                network,
                addressType: isValid ? 'EVM Compatible' : 'Invalid'
            }
        });
    } catch (error) {
        console.error('Validate address error:', error);
        res.status(500).json({
            success: false,
            message: 'Address validation failed',
            error: error.message
        });
    }
});

module.exports = router;




