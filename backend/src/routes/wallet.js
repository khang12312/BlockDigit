const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const { auth } = require('../middleware/auth');
const db = require('../models');
const { 
    User, 
    WalletAddress, 
    UserMining, 
    MiningPackage, 
    UserWallet,
    WithdrawalRequest,
    Transaction,
    AuditLog
} = db;

// Services - load with error handling
let blockchainService, paymentService;
try {
    blockchainService = require('../services/blockchain');
    paymentService = require('../services/payment');
} catch (error) {
    console.warn('⚠️  Blockchain/Payment services not available:', error.message);
}

const { body, validationResult } = require('express-validator');
const { walletLimiter, withdrawalLimiter, transferLimiter } = require('../middleware/rateLimiter');

const CryptoUtils = require('../utils/cryptoUtils');

const SUPPORTED_NETWORKS = ['ethereum', 'polygon', 'bsc', 'sepolia'];
const DEFAULT_NETWORK = 'ethereum';

const normalizeNetwork = (network) => {
    if (!network) return DEFAULT_NETWORK;
    const value = network.toString().toLowerCase();
    return SUPPORTED_NETWORKS.includes(value) ? value : DEFAULT_NETWORK;
};

// USDT Token Addresses (Mainnet)
const USDT_ADDRESSES = {
    ethereum: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
    polygon: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
    bsc: '0x55d398326f99059fF775485246999027B3197955'
};

async function persistWalletForUser(userId, network) {
    const normalizedNetwork = normalizeNetwork(network);

    if (!blockchainService) {
        return {
            success: false,
            error: 'Blockchain service is currently unavailable. Please try again later.'
        };
    }

    const walletResult = blockchainService.generateWallet();

    if (!walletResult || !walletResult.success) {
        return {
            success: false,
            error: walletResult?.error || 'Unable to generate wallet at this time.'
        };
    }

    try {
        const encryptedPrivateKey = CryptoUtils.encrypt(walletResult.privateKey);
        const walletRecord = await UserWallet.create({
            user_id: userId,
            network: normalizedNetwork,
            address: walletResult.address.toLowerCase(),
            encrypted_private_key: encryptedPrivateKey,
            is_primary: true
        });

        await WalletAddress.findOrCreate({
            where: {
                user_id: userId,
                network: normalizedNetwork,
                token_type: 'native'
            },
            defaults: {
                user_id: userId,
                network: normalizedNetwork,
                address: walletResult.address.toLowerCase(),
                token_type: 'native',
                is_verified: true,
                is_primary: true,
                label: `${normalizedNetwork.toUpperCase()} Wallet`
            }
        });

        return {
            success: true,
            wallet: walletRecord,
            secrets: {
                network: normalizedNetwork,
                address: walletResult.address,
                privateKey: walletResult.privateKey,
                mnemonic: walletResult.mnemonic || null
            }
        };
    } catch (error) {
        console.error('Wallet persistence error:', error);
        return {
            success: false,
            error: error.message || 'Failed to persist wallet'
        };
    }
}

async function fetchBlockchainBalances(address, network) {
    if (!address || !blockchainService) {
        return null;
    }

    const normalizedNetwork = normalizeNetwork(network);

    const balances = {
        network: normalizedNetwork,
        walletAddress: address
    };

    try {
        const nativeBalance = await blockchainService.getBalance(address, normalizedNetwork);
        if (nativeBalance?.success) {
            balances.native = {
                balance: nativeBalance.balance,
                balanceWei: nativeBalance.balanceWei,
                symbol: nativeBalance.symbol
            };
        }
    } catch (error) {
        console.error('Native balance fetch error:', error.message);
    }

    const usdtAddress = USDT_ADDRESSES[normalizedNetwork];

    if (usdtAddress) {
        try {
            const tokenBalance = await blockchainService.getTokenBalance(address, usdtAddress, normalizedNetwork);
            if (tokenBalance?.success) {
                balances.usdt = {
                    balance: tokenBalance.balance,
                    balanceRaw: tokenBalance.balanceRaw,
                    symbol: tokenBalance.symbol
                };
            }
        } catch (error) {
            console.error('USDT balance fetch error:', error.message);
        }
    }

    return balances;
}

// @route   GET /api/v1/wallet/balance
// @desc    Get wallet balance (native + USDT + internal balance)
// @access  Private
router.get('/balance', walletLimiter, auth, async (req, res) => {
    try {
        const userId = req.user.user_id;
        const requestedNetwork = normalizeNetwork(req.query.network);
        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        if (!SUPPORTED_NETWORKS.includes(requestedNetwork)) {
            return res.status(400).json({
                success: false,
                message: `Unsupported network. Supported networks: ${SUPPORTED_NETWORKS.join(', ')}`
            });
        }

        let userWallet = await UserWallet.findOne({
            where: { user_id: userId, network: requestedNetwork }
        });

        let walletProvision = null;

        if (!userWallet) {
            walletProvision = await persistWalletForUser(userId, requestedNetwork);

            if (!walletProvision.success) {
                return res.status(500).json({
                    success: false,
                    message: 'Failed to provision wallet',
                    error: walletProvision.error
                });
            }

            userWallet = walletProvision.wallet;
        }

        const walletAddress = userWallet?.address || null;

        // Attempt to decrypt stored private key just to validate configuration
        if (userWallet) {
            try {
                CryptoUtils.decrypt(userWallet.encrypted_private_key);
            } catch (decryptError) {
                console.error('Stored wallet private key cannot be decrypted:', decryptError.message);
                return res.status(500).json({
                    success: false,
                    message: 'Wallet configuration error. Please contact support.'
                });
            }
        }

        const internalBalance = {
            available: Number(user.balance || 0),
            totalEarnings: Number(user.total_earnings || user.totalEarnings || 0),
            currency: 'USDT.z'
        };

        const blockchainBalances = await fetchBlockchainBalances(walletAddress, requestedNetwork);

        const userTokenWallets = user.token_wallets || user.tokenWallets || {};

        const responsePayload = {
            success: true,
            data: {
                network: requestedNetwork,
                walletAddress: walletAddress,
                address: walletAddress,
                internal: internalBalance,
                blockchain: blockchainBalances,
                walletType: userWallet ? 'non-custodial' : 'pending',
                balance: internalBalance.available,
                availableBalance: internalBalance.available,
                balances: {
                    usdt: internalBalance.available,
                    usdtz: internalBalance.available,
                    native: blockchainBalances?.native?.balance || '0'
                },
                tokenWallets: {
                    usdtz: userTokenWallets.usdtz?.address || '',
                    btcbsc: userTokenWallets.btcbsc?.address || ''
                },
                newlyCreatedWallet: walletProvision?.success ? walletProvision.secrets : null
            }
        };

        res.json(responsePayload);
    } catch (error) {
        console.error('Get balance error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve balance',
            error: error.message
        });
    }
});

// @route   GET /api/v1/wallet/balance/:network
// @desc    Get balance for specific network
// @access  Private
router.get('/balance/:network', auth, async (req, res) => {
    try {
        const userId = req.user.user_id;
        const { network } = req.params;
        const user = await User.findByPk(userId);

        if (!user || !user.wallet_address) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        const validNetworks = ['ethereum', 'polygon', 'bsc'];
        if (!validNetworks.includes(network)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid network. Supported: ethereum, polygon, bsc'
            });
        }

        // Get native balance
        const nativeBalance = await blockchainService.getBalance(
            user.wallet_address,
            network
        );

        // Get USDT balance
        const usdtBalance = await blockchainService.getTokenBalance(
            user.wallet_address,
            USDT_ADDRESSES[network],
            network
        );

        res.json({
            success: true,
            data: {
                network,
                walletAddress: user.wallet_address,
                native: nativeBalance,
                usdt: usdtBalance
            }
        });
    } catch (error) {
        console.error('Get network balance error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve network balance',
            error: error.message
        });
    }
});

// @route   POST /api/v1/wallet/withdraw
// @desc    Withdraw funds (internal balance to blockchain)
// @access  Private (KYC Required)
router.post('/withdraw', withdrawalLimiter, [
    auth,
    body('amount').isFloat({ min: 10 }).withMessage('Minimum withdrawal is 10 USDT'),
    body('toAddress').isEthereumAddress().withMessage('Invalid Ethereum address'),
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

        const userId = req.user.user_id || req.user.id || req.user.userId;
        const { amount, toAddress, network } = req.body;
        
        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Check KYC status
        if (user.kyc_status !== 'approved') {
            return res.status(403).json({
                success: false,
                message: 'KYC approval required for withdrawals'
            });
        }

        // Check available balance
        const userBalance = parseFloat(user.balance) || 0;
        const withdrawAmount = parseFloat(amount);
        
        if (userBalance < withdrawAmount) {
            return res.status(400).json({
                success: false,
                message: 'Insufficient balance',
                available: userBalance,
                requested: withdrawAmount
            });
        }

        // Use transaction to ensure atomicity
        const t = await db.sequelize.transaction();
        
        try {
            // Deduct balance immediately (pending withdrawal)
            user.balance = userBalance - withdrawAmount;
            await user.save({ transaction: t });

            // Save withdrawal request to database
            const withdrawalReq = await WithdrawalRequest.create({
                user_id: user.id,
                amount,
                currency: 'USDT.z',
                wallet_address: toAddress,
                network,
                status: 'pending',
                notes: `IP: ${req.ip}, User-Agent: ${req.get('user-agent')}`
            }, { transaction: t });

            // Create transaction record
            await Transaction.create({
                user_id: user.id,
                type: 'withdrawal',
                amount,
                currency: 'USDT.z',
                status: 'pending',
                network,
                to_address: toAddress,
                description: `Withdrawal to ${toAddress}`,
                metadata: JSON.stringify({
                    withdrawal_request_id: withdrawalReq.id,
                    balance_before: userBalance,
                    balance_after: user.balance
                })
            }, { transaction: t });

            // Commit transaction
            await t.commit();

            // Send email notification to user
            const emailService = require('../services/emailService');
            try {
                await emailService.sendWithdrawalRequestEmail(user.email, {
                    amount,
                    toAddress,
                    network,
                    username: user.username
                });
            } catch (emailError) {
                console.error('Email notification error:', emailError);
                // Continue even if email fails
            }

            res.json({
                success: true,
                message: 'Withdrawal request submitted successfully',
                data: {
                    withdrawalId: withdrawalReq.id,
                    amount,
                    toAddress,
                    network,
                    status: 'pending',
                    estimatedProcessingTime: '24-48 hours',
                    remainingBalance: user.balance
                }
            });
        } catch (error) {
            // Rollback transaction on error
            await t.rollback();
            console.error('Withdrawal error:', error);
            res.status(500).json({
                success: false,
                message: 'Withdrawal request failed',
                error: error.message
            });
        }
    } catch (error) {
        console.error('Withdrawal error:', error);
        res.status(500).json({
            success: false,
            message: 'Withdrawal request failed',
            error: error.message
        });
    }
});

// @route   POST /api/v1/wallet/send-blockchain
// @desc    Send funds directly from blockchain wallet to external address (e.g., Binance)
// @access  Private
router.post('/send-blockchain', walletLimiter, [
    auth,
    body('toAddress').isEthereumAddress().withMessage('Invalid Ethereum address'),
    body('amount').isFloat({ min: 0.0001 }).withMessage('Amount must be greater than 0'),
    body('network').isIn(['ethereum', 'polygon', 'bsc', 'sepolia']).withMessage('Invalid network'),
    body('currency').isIn(['native', 'usdt']).withMessage('Currency must be native or usdt'),
    body('password').notEmpty().withMessage('Password required for blockchain transactions')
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
        const { toAddress, amount, network, currency = 'native', password } = req.body;
        const normalizedNetwork = normalizeNetwork(network);

        // Verify password
        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const isPasswordValid = await require('bcryptjs').compare(password, user.password_hash);
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Invalid password. Password verification required for blockchain transactions.'
            });
        }

        // Get user's blockchain wallet
        const userWallet = await UserWallet.findOne({
            where: { user_id: userId, network: normalizedNetwork }
        });

        if (!userWallet) {
            return res.status(404).json({
                success: false,
                message: `No wallet found for ${normalizedNetwork} network. Please generate a wallet first.`
            });
        }

        // Decrypt private key
        let privateKey;
        try {
            privateKey = CryptoUtils.decrypt(userWallet.encrypted_private_key);
        } catch (decryptError) {
            return res.status(500).json({
                success: false,
                message: 'Failed to decrypt wallet. Please contact support.'
            });
        }

        // Check blockchain balance
        const balanceResult = await blockchainService.getBalance(userWallet.address, normalizedNetwork);
        if (!balanceResult.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to check balance',
                error: balanceResult.error
            });
        }

        const availableBalance = parseFloat(balanceResult.balance || '0');
        const sendAmount = parseFloat(amount);
        
        console.log(`[Send Transaction] User: ${userId}, Network: ${normalizedNetwork}, Currency: ${currency}`);
        console.log(`[Balance Check] Native: ${availableBalance} ${balanceResult.symbol}, Sending: ${sendAmount} ${currency}`);

        // For native currency, check if there's enough for amount + gas
        if (currency === 'native') {
            // Reserve ~0.001 ETH/MATIC/BNB for gas (approximate)
            const gasReserve = normalizedNetwork === 'ethereum' ? 0.001 : 
                              normalizedNetwork === 'polygon' ? 0.01 : 0.0005;
            
            if (availableBalance < sendAmount + gasReserve) {
                return res.status(400).json({
                    success: false,
                    message: 'Insufficient balance. You need enough for the amount plus gas fees.',
                    available: availableBalance,
                    required: sendAmount + gasReserve,
                    gasReserve
                });
            }
        } else if (currency === 'usdt') {
            // Check USDT balance
            const usdtAddress = USDT_ADDRESSES[normalizedNetwork];
            if (!usdtAddress) {
                return res.status(400).json({
                    success: false,
                    message: `USDT not supported on ${normalizedNetwork} network`
                });
            }

            const usdtBalanceResult = await blockchainService.getTokenBalance(
                userWallet.address,
                usdtAddress,
                normalizedNetwork
            );

            if (!usdtBalanceResult.success) {
                return res.status(500).json({
                    success: false,
                    message: 'Failed to check USDT balance',
                    error: usdtBalanceResult.error
                });
            }

            const usdtBalance = parseFloat(usdtBalanceResult.balance || '0');
            if (usdtBalance < sendAmount) {
                return res.status(400).json({
                    success: false,
                    message: 'Insufficient USDT balance',
                    available: usdtBalance,
                    requested: sendAmount
                });
            }

            // Check if there's enough native currency for gas
            // Minimum gas requirements (conservative estimates)
            const minGas = normalizedNetwork === 'ethereum' ? 0.001 : 
                          normalizedNetwork === 'polygon' ? 0.01 : 0.0005;
            
            console.log(`[Gas Check] Network: ${normalizedNetwork}, Available: ${availableBalance} ${balanceResult.symbol}, Required: ${minGas} ${balanceResult.symbol}`);
            console.log(`[Gas Check] User wallet: ${userWallet.address}`);
            
            if (availableBalance < minGas) {
                const shortfall = minGas - availableBalance;
                return res.status(400).json({
                    success: false,
                    message: `Insufficient native currency for gas fees. You need at least ${minGas} ${balanceResult.symbol} for transaction fees, but you only have ${availableBalance} ${balanceResult.symbol}. You need ${shortfall.toFixed(8)} more ${balanceResult.symbol}.`,
                    available: availableBalance,
                    required: minGas,
                    shortfall: shortfall.toFixed(8),
                    currency: balanceResult.symbol,
                    network: normalizedNetwork,
                    walletAddress: userWallet.address,
                    solution: `To send tokens, you need native currency (${balanceResult.symbol}) for gas fees. Please deposit at least ${minGas} ${balanceResult.symbol} to your ${normalizedNetwork} wallet address: ${userWallet.address}`,
                    explanation: `When sending tokens (like USDT), you still need native currency (${balanceResult.symbol}) to pay for blockchain transaction fees (gas). Your USDT balance is separate from your ${balanceResult.symbol} balance.`
                });
            }
        }

        // Send transaction
        let sendResult;
        if (currency === 'native') {
            sendResult = await blockchainService.sendNativeCurrency(
                privateKey,
                toAddress,
                sendAmount.toString(),
                normalizedNetwork
            );
        } else {
            const usdtAddress = USDT_ADDRESSES[normalizedNetwork];
            sendResult = await blockchainService.sendToken(
                privateKey,
                toAddress,
                usdtAddress,
                sendAmount.toString(),
                normalizedNetwork
            );
        }

        if (!sendResult.success) {
            return res.status(400).json({
                success: false,
                message: sendResult.error || 'Failed to send transaction',
                error: sendResult.error
            });
        }

        // Create transaction record
        try {
            await Transaction.create({
                user_id: userId,
                type: 'blockchain_send',
                amount: -sendAmount,
                currency: currency === 'native' ? balanceResult.symbol : 'USDT',
                status: 'completed',
                network: normalizedNetwork,
                from_address: userWallet.address,
                to_address: toAddress,
                tx_hash: sendResult.txHash,
                description: `Sent ${sendAmount} ${currency === 'native' ? balanceResult.symbol : 'USDT'} to ${toAddress}`,
                metadata: JSON.stringify({
                    currency,
                    network: normalizedNetwork,
                    txHash: sendResult.txHash
                })
            });
        } catch (txError) {
            console.error('Failed to create transaction record:', txError);
            // Continue even if transaction record fails
        }

        res.json({
            success: true,
            message: 'Transaction sent successfully!',
            data: {
                txHash: sendResult.txHash,
                from: userWallet.address,
                to: toAddress,
                amount: sendAmount,
                currency: currency === 'native' ? balanceResult.symbol : 'USDT',
                network: normalizedNetwork,
                explorerUrl: normalizedNetwork === 'ethereum' 
                    ? `https://etherscan.io/tx/${sendResult.txHash}`
                    : normalizedNetwork === 'polygon'
                    ? `https://polygonscan.com/tx/${sendResult.txHash}`
                    : normalizedNetwork === 'bsc'
                    ? `https://bscscan.com/tx/${sendResult.txHash}`
                    : `https://etherscan.io/tx/${sendResult.txHash}`
            }
        });

    } catch (error) {
        console.error('Send blockchain transaction error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to send transaction',
            error: error.message
        });
    }
});

// @route   GET /api/v1/wallet/transactions
// @desc    Get transaction history
// @access  Private
router.get('/transactions', auth, async (req, res) => {
    try {
        const userId = req.user.user_id;
        const { page = 1, limit = 20, type } = req.query;

        const where = { user_id: userId };
        if (type) where.type = type;

        const { count, rows: transactions } = await Transaction.findAndCountAll({
            where,
            order: [['created_at', 'DESC']],
            limit: parseInt(limit),
            offset: (parseInt(page) - 1) * parseInt(limit)
        });

        // Get admin balance additions from audit logs
        const adminAdditions = await AuditLog.findAll({
            where: {
                entity_type: 'User',
                entity_id: userId,
                action: 'balance_added'
            },
            order: [['created_at', 'DESC']],
            include: [{
                model: User,
                as: 'user',
                attributes: ['id', 'username', 'email']
            }]
        });

        // Convert audit logs to transaction format
        const adminTransactions = adminAdditions.map(log => {
            const values = JSON.parse(log.new_values || '{}');
            return {
                id: `admin_${log.id}`,
                user_id: userId,
                type: 'admin_credit',
                amount: values.amount,
                status: 'completed',
                description: `Admin added balance: ${values.reason || 'No reason provided'}`,
                created_at: log.created_at,
                updated_at: log.created_at,
                adminInfo: log.user ? {
                    id: log.user.id,
                    username: log.user.username,
                    email: log.user.email
                } : null,
                oldBalance: values.oldBalance,
                newBalance: values.newBalance
            };
        });

        // Enrich withdrawal transactions with latest status from withdrawal_requests
        const enrichedTransactions = await Promise.all(transactions.map(async (txn) => {
            const txnData = txn.toJSON();
            
            // If this is a withdrawal transaction, fetch the latest status
            if (txnData.type === 'withdrawal' || txnData.type === 'withdrawal_request') {
                try {
                    const withdrawal = await WithdrawalRequest.findOne({
                        where: { user_id: userId, amount: txnData.amount },
                        order: [['created_at', 'DESC']]
                    });
                    
                    if (withdrawal) {
                        txnData.status = withdrawal.status; // Override with latest withdrawal status
                        txnData.withdrawalId = withdrawal.id;
                        txnData.reviewedAt = withdrawal.reviewed_at;
                        txnData.processedAt = withdrawal.processed_at;
                    }
                } catch (err) {
                    console.error('Error fetching withdrawal status:', err);
                }
            }
            
            return txnData;
        }));

        // Combine all transactions and sort by date
        const allTransactions = [...enrichedTransactions, ...adminTransactions]
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

        // Apply pagination to combined results
        const paginatedTransactions = allTransactions.slice(
            (parseInt(page) - 1) * parseInt(limit),
            parseInt(page) * parseInt(limit)
        );

        res.json({
            success: true,
            message: 'Transaction history retrieved successfully',
            data: {
                transactions: paginatedTransactions,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: allTransactions.length,
                    pages: Math.ceil(allTransactions.length / parseInt(limit))
                }
            }
        });
    } catch (error) {
        console.error('Get transactions error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve transactions',
            error: error.message
        });
    }
});

// @route   POST /api/v1/wallet/check-deposits
// @desc    Check for incoming blockchain deposits and create transaction records
// @access  Private
router.post('/check-deposits', auth, async (req, res) => {
    try {
        const userId = req.user.user_id;
        const { network } = req.body;
        const normalizedNetwork = normalizeNetwork(network || 'ethereum');

        // Get user's wallet address for this network
        const userWallet = await UserWallet.findOne({
            where: {
                user_id: userId,
                network: normalizedNetwork,
                is_primary: true
            }
        });

        if (!userWallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found for this network'
            });
        }

        // Check for incoming transactions
        let result;
        try {
            result = await blockchainService.checkIncomingTransactions(
                userWallet.address,
                normalizedNetwork
            );
        } catch (checkError) {
            console.error('Error checking incoming transactions:', checkError);
            return res.status(500).json({
                success: false,
                message: 'Failed to check for deposits',
                error: checkError.message || 'Unknown error occurred'
            });
        }

        if (!result || !result.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to check for deposits',
                error: result?.error || 'Unknown error'
            });
        }

        const newTransactions = [];
        const errors = [];

        // Process each incoming transaction
        for (const tx of result.transactions) {
            try {
                // Check if transaction already exists
                const existingTx = await Transaction.findOne({
                    where: {
                        tx_hash: tx.hash
                    }
                });

                if (existingTx) {
                    continue; // Skip already processed transactions
                }

                // Parse amount from transaction value
                let amount = parseFloat(tx.value || '0');
                let currency = normalizedNetwork === 'ethereum' ? 'ETH' : 
                              normalizedNetwork === 'polygon' ? 'MATIC' : 
                              normalizedNetwork === 'bsc' ? 'BNB' : 'ETH';

                // Skip if amount is 0 or invalid
                if (!amount || amount <= 0 || !isFinite(amount)) {
                    continue;
                }

                // Create transaction record for native currency deposit
                if (amount > 0 && isFinite(amount)) {
                    const transaction = await Transaction.create({
                        user_id: userId,
                        type: 'blockchain_deposit',
                        amount: amount,
                        currency: currency,
                        status: 'completed',
                        network: normalizedNetwork,
                        from_address: tx.from || null,
                        to_address: tx.to || userWallet.address,
                        tx_hash: tx.hash,
                        description: `Received ${amount} ${currency} from ${tx.from ? tx.from.substring(0, 10) + '...' : 'external'}`,
                        metadata: JSON.stringify({
                            blockNumber: tx.blockNumber || null,
                            timestamp: tx.timestamp || Date.now(),
                            network: normalizedNetwork,
                            source: 'external_deposit'
                        })
                    });

                    newTransactions.push({
                        id: transaction.id,
                        hash: tx.hash,
                        amount: amount,
                        currency: currency,
                        from: tx.from,
                        timestamp: tx.timestamp
                    });
                }
            } catch (txError) {
                console.error(`Error processing transaction ${tx.hash}:`, txError);
                errors.push({
                    hash: tx.hash,
                    error: txError.message
                });
            }
        }

        res.json({
            success: true,
            message: `Checked for deposits. Found ${result.transactions.length} transactions, ${newTransactions.length} new deposits recorded.`,
            data: {
                checked: result.transactions.length,
                new: newTransactions.length,
                transactions: newTransactions,
                errors: errors.length > 0 ? errors : undefined,
                lastCheckedBlock: result.lastCheckedBlock
            }
        });

    } catch (error) {
        console.error('Check deposits error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to check for deposits',
            error: error.message
        });
    }
});

// @route   GET /api/v1/wallet/addresses
// @desc    Get all wallet addresses (main + token wallets) - Non-custodial
// @access  Private
router.get('/addresses', auth, async (req, res) => {
    try {
        const userId = req.user.user_id;
        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Get non-custodial wallet from UserWallet table
        const userWallet = await UserWallet.findOne({
            where: { user_id: userId, network: 'ethereum', is_primary: true }
        });

        // If no wallet exists, create one
        if (!userWallet) {
            const walletProvision = await persistWalletForUser(userId, 'ethereum');
            if (!walletProvision.success) {
                return res.status(500).json({
                    success: false,
                    message: 'Failed to create wallet',
                    error: walletProvision.error
                });
            }
        }

        // Get all wallet addresses for the user
        const walletAddresses = await WalletAddress.findAll({
            where: { user_id: userId },
            order: [['is_primary', 'DESC'], ['created_at', 'ASC']]
        });

        const mainWallet = walletAddresses.find(w => w.is_primary && w.token_type === 'native') || 
                          walletAddresses.find(w => w.token_type === 'native');

        const userTokenWallets = user.token_wallets || user.tokenWallets || {};

        res.json({
            success: true,
            data: {
                mainWallet: {
                    address: mainWallet?.address || userWallet?.address || '',
                    type: 'non-custodial',
                    network: mainWallet?.network || 'ethereum',
                    verified: mainWallet?.is_verified || true
                },
                tokenWallets: {
                    usdtz: {
                        address: userTokenWallets.usdtz?.address || '',
                        verified: userTokenWallets.usdtz?.verified || false,
                        network: userTokenWallets.usdtz?.network || 'Ethereum',
                        addedAt: userTokenWallets.usdtz?.addedAt || null
                    },
                    btcbsc: {
                        address: userTokenWallets.btcbsc?.address || '',
                        verified: userTokenWallets.btcbsc?.verified || false,
                        network: userTokenWallets.btcbsc?.network || 'BSC',
                        addedAt: userTokenWallets.btcbsc?.addedAt || null
                    }
                },
                allWallets: walletAddresses.map(w => ({
                    id: w.id,
                    address: w.address,
                    network: w.network,
                    token_type: w.token_type,
                    is_primary: w.is_primary,
                    is_verified: w.is_verified,
                    label: w.label
                }))
            }
        });
    } catch (error) {
        console.error('Get addresses error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve wallet addresses',
            error: error.message
        });
    }
});

// @route   POST /api/v1/wallet/add-token-addresses
// @desc    Add or update token wallet addresses (USDT.z, BTCBSC)
// @access  Private
router.post('/add-token-addresses', [
    auth,
    body('usdtzAddress').optional().matches(/^0x[a-fA-F0-9]{40}$/).withMessage('Invalid USDT.z address'),
    body('btcbscAddress').optional().matches(/^0x[a-fA-F0-9]{40}$/).withMessage('Invalid BTCBSC address')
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
        const { usdtzAddress, btcbscAddress } = req.body;
        
        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Initialize tokenWallets if not exists
        if (!user.tokenWallets) {
            user.tokenWallets = { usdtz: {}, btcbsc: {} };
        }

        // Update USDT.z address
        if (usdtzAddress) {
            user.tokenWallets.usdtz = {
                address: usdtzAddress.toLowerCase(),
                verified: false,
                added_at: new Date(),
                network: 'Ethereum'
            };
        }

        // Update BTCBSC address
        if (btcbscAddress) {
            user.tokenWallets.btcbsc = {
                address: btcbscAddress.toLowerCase(),
                verified: false,
                added_at: new Date(),
                network: 'BSC'
            };
        }

        await user.save();

        res.json({
            success: true,
            message: 'Token wallet addresses updated successfully',
            data: {
                usdtz: user.tokenWallets.usdtz,
                btcbsc: user.tokenWallets.btcbsc
            }
        });
    } catch (error) {
        console.error('Add token addresses error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to add token addresses',
            error: error.message
        });
    }
});

// @route   GET /api/v1/wallet/mining-wallets
// @desc    Get user's mining wallets
// @access  Private
router.get('/mining-wallets', auth, async (req, res) => {
    try {
        const userId = req.user.user_id;

        // Get all mining wallets for the user
        const miningWallets = await WalletAddress.findAll({
            where: {
                user_id: userId,
                token_type: {
                    [db.Sequelize.Op.like]: 'mining_%'
                }
            },
            order: [['created_at', 'ASC']]
        });

        // Get associated mining sessions
        const activeMining = await UserMining.findAll({
            where: {
                user_id: userId,
                status: 'active'
            },
            include: [{
                model: MiningPackage,
                as: 'package',
                attributes: ['id', 'name', 'price', 'duration_days']
            }],
            order: [['created_at', 'ASC']]
        });

        // Map wallets to mining sessions
        const walletsWithMining = miningWallets.map((wallet, index) => {
            const walletNumber = parseInt(wallet.token_type.replace('mining_', ''));
            const miningSession = activeMining[index];
            
            return {
                id: wallet.id,
                wallet_number: walletNumber,
                label: wallet.label || `Wallet ${walletNumber}`,
                address: wallet.address,
                network: wallet.network,
                is_primary: wallet.is_primary,
                is_verified: wallet.is_verified,
                created_at: wallet.created_at,
                mining_session: miningSession ? {
                    id: miningSession.id,
                    package_name: miningSession.package?.name,
                    status: miningSession.status,
                    progress: miningSession.progress,
                    total_reward: miningSession.total_reward_usdtz,
                    earned: miningSession.earned_usdtz,
                    started_at: miningSession.started_at
                } : null
            };
        });

        res.json({
            success: true,
            data: {
                total_wallets: miningWallets.length,
                wallets: walletsWithMining
            }
        });
    } catch (error) {
        console.error('Get mining wallets error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch mining wallets',
            error: error.message
        });
    }
});

// @route   PUT /api/v1/wallet/mining-wallets/:id/rename
// @desc    Rename a mining wallet
// @access  Private
router.put('/mining-wallets/:id/rename', auth, [
    body('label').trim().isLength({ min: 1, max: 100 }).withMessage('Label must be between 1 and 100 characters')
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
        const walletId = req.params.id;
        const { label } = req.body;

        // Find wallet and verify ownership
        const wallet = await WalletAddress.findOne({
            where: {
                id: walletId,
                user_id: userId,
                token_type: {
                    [db.Sequelize.Op.like]: 'mining_%'
                }
            }
        });

        if (!wallet) {
            return res.status(404).json({
                success: false,
                message: 'Wallet not found'
            });
        }

        // Update wallet label
        await wallet.update({ label });

        res.json({
            success: true,
            message: 'Wallet renamed successfully',
            data: {
                id: wallet.id,
                label: wallet.label,
                wallet_number: parseInt(wallet.token_type.replace('mining_', ''))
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

// @route   POST /api/v1/wallet/generate
// @desc    Generate a new wallet for a specific network
// @access  Private
router.post('/generate', walletLimiter, auth, async (req, res) => {
    try {
        const userId = req.user.user_id;
        const { network = 'ethereum' } = req.body;
        const normalizedNetwork = normalizeNetwork(network);

        // Check if wallet already exists for this network
        const existingWallet = await UserWallet.findOne({
            where: { user_id: userId, network: normalizedNetwork }
        });

        if (existingWallet) {
            return res.status(400).json({
                success: false,
                message: `Wallet already exists for ${normalizedNetwork} network`
            });
        }

        // Generate new wallet
        const walletProvision = await persistWalletForUser(userId, normalizedNetwork);

        if (!walletProvision.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to generate wallet',
                error: walletProvision.error
            });
        }

        res.json({
            success: true,
            message: 'Wallet generated successfully',
            data: walletProvision.secrets
        });
    } catch (error) {
        console.error('Generate wallet error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to generate wallet',
            error: error.message
        });
    }
});

// @route   POST /api/v1/wallet/reveal
// @desc    Reveal wallet secrets (private key and mnemonic) - Requires password verification
// @access  Private
router.post('/reveal', walletLimiter, [
    auth,
    body('password').notEmpty().withMessage('Password is required'),
    body('network').optional().isIn(['ethereum', 'polygon', 'bsc', 'sepolia']).withMessage('Invalid network')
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
        const { password, network = 'ethereum' } = req.body;
        const normalizedNetwork = normalizeNetwork(network);

        // Verify user password
        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const isPasswordValid = await require('bcryptjs').compare(password, user.password_hash);
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Invalid password. Password verification required to reveal wallet secrets.'
            });
        }

        // Get user wallet
        const userWallet = await UserWallet.findOne({
            where: { user_id: userId, network: normalizedNetwork }
        });

        if (!userWallet) {
            return res.status(404).json({
                success: false,
                message: `Wallet not found for ${normalizedNetwork} network`
            });
        }

        // Decrypt private key
        const privateKey = CryptoUtils.decrypt(userWallet.encrypted_private_key);

        // Get mnemonic if available (stored separately or derived)
        // Note: Mnemonic is only available at wallet creation time
        // For existing wallets, we can't retrieve the mnemonic if it wasn't stored
        const walletSecrets = {
            network: normalizedNetwork,
            address: userWallet.address,
            privateKey: privateKey,
            mnemonic: null // Mnemonic is only available at creation time
        };

        res.json({
            success: true,
            message: 'Wallet secrets revealed successfully. Store them securely.',
            data: walletSecrets,
            warning: 'Never share your private key or mnemonic with anyone. Store them in a secure location.'
        });
    } catch (error) {
        console.error('Reveal wallet secrets error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to reveal wallet secrets',
            error: error.message
        });
    }
});

// @route   POST /api/v1/wallet/transfer
// @desc    Transfer crypto between users (for testing)
// @access  Private
router.post('/transfer', transferLimiter, [
    body('toAddress').isLength({ min: 42, max: 42 }).withMessage('Invalid recipient address'),
    body('amount').isFloat({ min: 0.000001 }).withMessage('Amount must be greater than 0.000001'),
    body('network').optional().isIn(['ethereum', 'polygon', 'bsc']).withMessage('Invalid network')
], auth, async (req, res) => {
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
        const { toAddress, amount, network = 'ethereum' } = req.body;

        // Get sender's wallet
        const senderWallet = await UserWallet.findOne({
            where: { user_id: userId, network }
        });

        if (!senderWallet) {
            return res.status(400).json({
                success: false,
                message: 'Sender wallet not found. Please access your wallet balance first to create one.'
            });
        }

        // Check if recipient address exists in our system (for internal transfers)
        const recipientWallet = await UserWallet.findOne({
            where: { address: toAddress, network }
        });

        if (!recipientWallet) {
            return res.status(400).json({
                success: false,
                message: 'Recipient address not found in our system. Only internal transfers are supported for testing.'
            });
        }

        // Check sender balance (using internal balance for testing)
        const sender = await User.findByPk(userId);
        if (sender.balance < amount) {
            return res.status(400).json({
                success: false,
                message: 'Insufficient balance'
            });
        }

        // Perform internal transfer (update balances)
        const recipient = await User.findByPk(recipientWallet.user_id);
        
        // Deduct from sender
        await sender.update({
            balance: sender.balance - amount
        });

        // Add to recipient
        await recipient.update({
            balance: recipient.balance + amount
        });

        // Create transaction records
        // const Transaction = db.Transaction;
        // if (Transaction) {
        //     await Transaction.create({
        //         user_id: userId,
        //         type: 'send',
        //         amount: -amount,
        //         currency: 'USDT',
        //         status: 'completed',
        //         description: `Transfer to ${toAddress}`,
        //         tx_hash: `internal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        //     });

        //     await Transaction.create({
        //         user_id: recipientWallet.user_id,
        //         type: 'receive',
        //         amount: amount,
        //         currency: 'USDT',
        //         status: 'completed',
        //         description: `Transfer from ${senderWallet.address}`,
        //         tx_hash: `internal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        //     });
        // }

        res.json({
            success: true,
            message: 'Transfer completed successfully',
            data: {
                from: senderWallet.address,
                to: toAddress,
                amount: amount,
                network: network,
                txHash: `internal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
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

module.exports = router;




