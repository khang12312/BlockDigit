const express = require('express');
const { auth } = require('../middleware/auth');
const blockchainService = require('../services/blockchain');
const db = require('../models');
const { User } = db;
const rateLimit = require('express-rate-limit');

const router = express.Router();

// Rate limiting for blockchain operations
const blockchainLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 30,
    message: {
        success: false,
        message: 'Too many blockchain requests, please try again later'
    }
});

// @route   POST /api/v1/blockchain/create-wallet
// @desc    Create a new blockchain wallet
// @access  Private
router.post('/create-wallet', auth, blockchainLimiter, async (req, res) => {
    try {
        const userId = req.user.user_id;
        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Check if user already has a wallet
        if (user.walletAddress && user.walletType === 'non-custodial') {
            return res.status(400).json({
                success: false,
                message: 'User already has a non-custodial wallet'
            });
        }

        // Create new wallet
        const wallet = blockchainService.createWallet();

        // Encrypt private key with user's password (you should use a secure password)
        const encryptionPassword = process.env.WALLET_ENCRYPTION_KEY + userId;
        const encryptedPrivateKey = await blockchainService.encryptPrivateKey(
            wallet.privateKey,
            encryptionPassword
        );

        // Update user
        user.walletAddress = wallet.address;
        user.walletType = 'custodial';
        user.encryptedPrivateKey = encryptedPrivateKey;
        await user.save();

        res.json({
            success: true,
            message: 'Wallet created successfully',
            data: {
                address: wallet.address,
                mnemonic: wallet.mnemonic // Send this only once, user should save it
            }
        });

    } catch (error) {
        console.error('Create wallet error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create wallet'
        });
    }
});

// @route   GET /api/v1/blockchain/balance/:network
// @desc    Get wallet balance
// @access  Private
router.get('/balance/:network', auth, async (req, res) => {
    try {
        const userId = req.user.user_id;
        const { network } = req.params;

        const user = await User.findByPk(userId);
        if (!user || !user.walletAddress) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        const balance = await blockchainService.getBalance(user.walletAddress, network);
        res.json(balance);

    } catch (error) {
        console.error('Get balance error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get balance'
        });
    }
});

// @route   POST /api/v1/blockchain/token-balance
// @desc    Get token balance (ERC-20)
// @access  Private
router.post('/token-balance', auth, async (req, res) => {
    try {
        const userId = req.user.user_id;
        const { tokenAddress, network } = req.body;

        if (!tokenAddress) {
            return res.status(400).json({
                success: false,
                message: 'Token address is required'
            });
        }

        const user = await User.findByPk(userId);
        if (!user || !user.walletAddress) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        const balance = await blockchainService.getTokenBalance(
            user.walletAddress,
            tokenAddress,
            network || 'ethereum'
        );
        res.json(balance);

    } catch (error) {
        console.error('Get token balance error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get token balance'
        });
    }
});

// @route   GET /api/v1/blockchain/transaction/:txHash/:network
// @desc    Get transaction details
// @access  Private
router.get('/transaction/:txHash/:network', auth, async (req, res) => {
    try {
        const { txHash, network } = req.params;

        const transaction = await blockchainService.getTransaction(txHash, network);
        res.json(transaction);

    } catch (error) {
        console.error('Get transaction error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get transaction'
        });
    }
});

// @route   POST /api/v1/blockchain/send
// @desc    Send native currency (ETH, MATIC, BNB)
// @access  Private
router.post('/send', auth, blockchainLimiter, async (req, res) => {
    try {
        const userId = req.user.user_id;
        const { toAddress, amount, network } = req.body;

        if (!toAddress || !amount) {
            return res.status(400).json({
                success: false,
                message: 'Recipient address and amount are required'
            });
        }

        // Validate address
        if (!blockchainService.isValidAddress(toAddress)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid recipient address'
            });
        }

        const user = await User.findByPk(userId);
        if (!user || !user.encryptedPrivateKey) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        // Decrypt private key
        const encryptionPassword = process.env.WALLET_ENCRYPTION_KEY + userId;
        const wallet = await blockchainService.decryptPrivateKey(
            user.encryptedPrivateKey,
            encryptionPassword
        );

        // Send transaction
        const result = await blockchainService.sendNativeCurrency(
            wallet.privateKey,
            toAddress,
            amount,
            network || 'ethereum'
        );

        res.json(result);

    } catch (error) {
        console.error('Send transaction error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to send transaction'
        });
    }
});

// @route   POST /api/v1/blockchain/send-token
// @desc    Send ERC-20 tokens
// @access  Private
router.post('/send-token', auth, blockchainLimiter, async (req, res) => {
    try {
        const userId = req.user.user_id;
        const { toAddress, tokenAddress, amount, network } = req.body;

        if (!toAddress || !tokenAddress || !amount) {
            return res.status(400).json({
                success: false,
                message: 'Recipient address, token address, and amount are required'
            });
        }

        // Validate addresses
        if (!blockchainService.isValidAddress(toAddress) || !blockchainService.isValidAddress(tokenAddress)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid address'
            });
        }

        const user = await User.findByPk(userId);
        if (!user || !user.encryptedPrivateKey) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        // Decrypt private key
        const encryptionPassword = process.env.WALLET_ENCRYPTION_KEY + userId;
        const wallet = await blockchainService.decryptPrivateKey(
            user.encryptedPrivateKey,
            encryptionPassword
        );

        // Send token
        const result = await blockchainService.sendToken(
            wallet.privateKey,
            toAddress,
            tokenAddress,
            amount,
            network || 'ethereum'
        );

        res.json(result);

    } catch (error) {
        console.error('Send token error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to send token'
        });
    }
});

// @route   POST /api/v1/blockchain/estimate-gas
// @desc    Estimate gas for transaction
// @access  Private
router.post('/estimate-gas', auth, async (req, res) => {
    try {
        const { to, value, data, network } = req.body;

        if (!to) {
            return res.status(400).json({
                success: false,
                message: 'Recipient address is required'
            });
        }

        const txParams = {
            to,
            value: value || '0',
            data: data || '0x'
        };

        const estimate = await blockchainService.estimateGas(txParams, network || 'ethereum');
        res.json(estimate);

    } catch (error) {
        console.error('Estimate gas error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to estimate gas'
        });
    }
});

// @route   GET /api/v1/blockchain/gas-prices/:network
// @desc    Get current gas prices
// @access  Private
router.get('/gas-prices/:network', auth, async (req, res) => {
    try {
        const { network } = req.params;
        const gasPrices = await blockchainService.getGasPrices(network);
        res.json(gasPrices);

    } catch (error) {
        console.error('Get gas prices error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get gas prices'
        });
    }
});

// @route   GET /api/v1/blockchain/block/:network
// @desc    Get current block number
// @access  Private
router.get('/block/:network', auth, async (req, res) => {
    try {
        const { network } = req.params;
        const blockNumber = await blockchainService.getCurrentBlock(network);
        
        res.json({
            success: true,
            network,
            blockNumber
        });

    } catch (error) {
        console.error('Get block number error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get block number'
        });
    }
});

// @route   POST /api/v1/blockchain/validate-address
// @desc    Validate blockchain address
// @access  Public
router.post('/validate-address', async (req, res) => {
    try {
        const { address } = req.body;

        if (!address) {
            return res.status(400).json({
                success: false,
                message: 'Address is required'
            });
        }

        const isValid = blockchainService.isValidAddress(address);
        
        res.json({
            success: true,
            address,
            isValid
        });

    } catch (error) {
        console.error('Validate address error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to validate address'
        });
    }
});

module.exports = router;




