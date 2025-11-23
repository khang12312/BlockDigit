const express = require('express');
const { adminAuth } = require('../middleware/auth');
const db = require('../models');
const sequelizeDb = require('../models/sequelize');
const { Op } = require('sequelize');
const { User, UserMining, Announcement, AuditLog, WithdrawalRequest, KYCDocument, MiningPurchaseRequest, WalletAddress, UserWallet, Transaction } = db;
const paymentService = require('../services/payment');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { transformUserForFrontend } = require('../utils/transformers');

// Initialize blockchain service
let blockchainService;
try {
    blockchainService = require('../services/blockchain');
} catch (error) {
    console.warn('Blockchain service not available:', error.message);
}

// USDT Token Addresses (Mainnet)
const USDT_ADDRESSES = {
    ethereum: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
    polygon: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
    bsc: '0x55d398326f99059fF775485246999027B3197955'
};

// Normalize network name
function normalizeNetwork(network) {
    if (!network) return 'ethereum';
    const normalized = network.toLowerCase();
    const networkMap = {
        'eth': 'ethereum',
        'matic': 'polygon',
        'bnb': 'bsc',
        'binance': 'bsc',
        'bsctestnet': 'bsc',
        'mumbai': 'polygon'
    };
    return networkMap[normalized] || normalized;
}

// Fetch blockchain balances for an address and network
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
        console.error(`Native balance fetch error for ${address} on ${normalizedNetwork}:`, error.message);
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
            console.error(`USDT balance fetch error for ${address} on ${normalizedNetwork}:`, error.message);
        }
    }

    return balances;
}

const router = express.Router();

// Import admin sub-routes
const adminKycRoutes = require('./admin/kyc');

// ============================================
// ADMIN AUTHENTICATION
// ============================================

// @route   POST /api/v1/admin/login
// @desc    Admin login
// @access  Public
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        // Validate input
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Please provide email and password'
            });
        }

        // Find user by email - try with limited attributes first
        let user;
        try {
            user = await User.findOne({ 
                where: { email: email.toLowerCase() },
                attributes: ['id', 'email', 'username', 'role', 'is_active', 'email_verified', 'password_hash', 'first_name', 'last_name']
            });
        } catch (queryError) {
            console.error('[ADMIN LOGIN] Query error:', queryError.message);
            // Try raw SQL as fallback
            try {
                const [results] = await sequelizeDb.sequelize.query(
                    `SELECT id, email, username, role, is_active, email_verified, password_hash, first_name, last_name 
                     FROM users 
                     WHERE email = :email`,
                    {
                        replacements: { email: email.toLowerCase() },
                        type: sequelizeDb.Sequelize.QueryTypes.SELECT
                    }
                );
                user = results || null;
            } catch (sqlError) {
                console.error('[ADMIN LOGIN] Raw SQL also failed:', sqlError.message);
                user = null;
            }
        }

        if (!user) {
            console.error('[ADMIN LOGIN] User not found:', email.toLowerCase());
            return res.status(401).json({
                success: false,
                message: 'Invalid admin credentials'
            });
        }

        console.log('[ADMIN LOGIN] User found:', {
            id: user.id,
            email: user.email,
            username: user.username,
            role: user.role,
            is_active: user.is_active,
            email_verified: user.email_verified,
            hasPassword: !!user.password_hash
        });

        // Check if user is admin
        const adminRoles = ['super_admin', 'payout_admin', 'report_admin', 'notification_admin', 'admin'];
        if (!adminRoles.includes(user.role)) {
            console.error('[ADMIN LOGIN] User is not admin. Role:', user.role);
            return res.status(403).json({
                success: false,
                message: 'Access denied. Admin privileges required.'
            });
        }

        // Check if user is active
        if (!user.is_active) {
            console.error('[ADMIN LOGIN] User account is not active');
            return res.status(403).json({
                success: false,
                message: 'Account is deactivated'
            });
        }

        // Verify password
        if (!user.password_hash) {
            console.error('[ADMIN LOGIN] User has no password hash:', user.email);
            return res.status(401).json({
                success: false,
                message: 'Invalid admin credentials - no password set'
            });
        }

        let isPasswordValid = false;
        try {
            isPasswordValid = await bcrypt.compare(password, user.password_hash);
        } catch (bcryptError) {
            console.error('[ADMIN LOGIN] Bcrypt compare error:', bcryptError.message);
            return res.status(500).json({
                success: false,
                message: 'Internal server error during password verification'
            });
        }

        console.log('[ADMIN LOGIN] Password check:', {
            provided: password.substring(0, 3) + '...',
            hashExists: !!user.password_hash,
            hashLength: user.password_hash ? user.password_hash.length : 0,
            isValid: isPasswordValid
        });

        if (!isPasswordValid) {
            console.error('[ADMIN LOGIN] Invalid password for user:', user.email);
            console.error('[ADMIN LOGIN] Expected hash starts with:', user.password_hash ? user.password_hash.substring(0, 10) : 'N/A');
            return res.status(401).json({
                success: false,
                message: 'Invalid admin credentials'
            });
        }

        // Generate JWT token
        const token = jwt.sign(
            { 
                userId: user.id,
                email: user.email,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: '7d' }
        );

        // Return success with token
        res.json({
            success: true,
            message: 'Admin login successful',
            data: {
                token,
                user: {
                    id: user.id,
                    email: user.email,
                    username: user.username,
                    fullName: `${user.first_name || ''} ${user.last_name || ''}`.trim(),
                    role: user.role
                }
            }
        });

    } catch (error) {
        console.error('Admin login error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// ============================================
// ADMIN DASHBOARD
// ============================================

// @route   GET /api/v1/admin/dashboard
// @desc    Get admin dashboard statistics
// @access  Admin
router.get('/dashboard', adminAuth, async (req, res) => {
    try {
        const totalUsers = await User.count();
        const activeUsers = await User.count({ where: { is_active: true } });
        const kycVerified = await User.count({ where: { kyc_status: 'approved' } });
        const activeMiners = await UserMining.count({ where: { status: 'active' } });

        // Get pending requests counts
        const pendingKYC = await KYCDocument.count({ where: { status: 'pending' } });
        const pendingWithdrawals = await WithdrawalRequest.count({ where: { status: 'pending' } });
        
        // Mining purchase requests - use optional chaining since model might not be loaded
        let pendingMiningPurchases = 0;
        try {
            if (MiningPurchaseRequest) {
                pendingMiningPurchases = await MiningPurchaseRequest.count({ where: { status: 'pending' } });
            }
        } catch (err) {
            console.log('MiningPurchaseRequest model not available');
        }

        const recentUsers = await User.findAll({
            limit: 10,
            order: [['created_at', 'DESC']],
            attributes: ['id', 'username', 'email', 'created_at', 'kyc_status']
        });

        res.json({
            success: true,
            data: {
                statistics: {
                    totalUsers,
                    activeUsers,
                    kycVerified,
                    activeMiners,
                    pendingKYC,
                    pendingWithdrawals,
                    pendingMiningPurchases
                },
                recentUsers
            }
        });
    } catch (error) {
        console.error('Get admin dashboard error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
});

// ============================================
// USER MANAGEMENT
// ============================================

// @route   GET /api/v1/admin/users
// @desc    Get all users with filters
// @access  Admin
router.get('/users', adminAuth, async (req, res) => {
    try {
        const { page = 1, limit = 50, search, status, kycStatus, role } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);

        const where = {};
        
        if (status) where.is_active = status === 'active';
        if (kycStatus) where.kyc_status = kycStatus;
        if (role) where.role = role;
        
        if (search) {
            where[Op.or] = [
                { email: { [Op.like]: `%${search}%` } },
                { username: { [Op.like]: `%${search}%` } },
                { first_name: { [Op.like]: `%${search}%` } },
                { last_name: { [Op.like]: `%${search}%` } }
            ];
        }

        // Fetch users - exclude only sensitive fields, include everything else (including balance)
        const users = await User.findAll({
            where,
            offset: skip,
            limit: parseInt(limit),
            order: [['created_at', 'DESC']],
            attributes: {
                exclude: ['password_hash', 'encrypted_private_key', 'failed_login_attempts', 'locked_until']
            },
            raw: false // Ensure we get Sequelize model instances (not plain objects) to properly convert Decimal fields
        });

        // Debug: Log ALL users' raw data from database
        console.log(`\n========== [Admin Users Query] Fetching ${users.length} users ==========`);
        users.forEach((user, index) => {
            const userJSON = user.toJSON ? user.toJSON() : {};
            console.log(`\n[User ${index + 1}/${users.length}] ID: ${user.id}, Email: ${user.email || userJSON.email}`);
            console.log(`  - Balance (direct): ${user.balance} (${typeof user.balance})`);
            console.log(`  - Balance (get): ${user.get ? user.get('balance') : 'N/A'}`);
            console.log(`  - Balance (toJSON): ${userJSON.balance} (${typeof userJSON.balance})`);
            console.log(`  - Mining Balance: ${userJSON.mining_balance || 0}`);
            console.log(`  - Staking Balance: ${userJSON.staking_balance || 0}`);
            console.log(`  - Total Referrals: ${userJSON.total_referrals || 0}`);
            console.log(`  - Direct Referrals: ${userJSON.direct_referrals || 0}`);
            console.log(`  - KYC Status: ${userJSON.kyc_status || 'none'}`);
            console.log(`  - Is Active: ${userJSON.is_active}`);
            console.log(`  - Created At: ${userJSON.created_at}`);
            
            // Log all balance-related fields
            const balanceFields = ['balance', 'mining_balance', 'staking_balance', 'total_earnings', 'total_referrals', 'direct_referrals'];
            console.log(`  - All Balance Fields:`, balanceFields.map(field => `${field}=${userJSON[field] || 0}`).join(', '));
        });
        console.log(`========== End of Users Query ==========\n`);

        const total = await User.count({ where });

        // Fetch wallet addresses for all users (non-custodial wallets)
        const userIds = users.map(u => u.id);
        const walletAddresses = await WalletAddress.findAll({
            where: { user_id: { [Op.in]: userIds } }
        });
        
        const userWallets = await UserWallet.findAll({
            where: { user_id: { [Op.in]: userIds } }
        });

        // Group wallets by user_id
        const walletsByUser = {};
        walletAddresses.forEach(w => {
            if (!walletsByUser[w.user_id]) walletsByUser[w.user_id] = { addresses: [], userWallets: [] };
            walletsByUser[w.user_id].addresses.push(w);
        });
        
        userWallets.forEach(w => {
            if (!walletsByUser[w.user_id]) walletsByUser[w.user_id] = { addresses: [], userWallets: [] };
            walletsByUser[w.user_id].userWallets.push(w);
        });

        // Transform users for frontend with wallet information and blockchain balances
        const transformedUsers = await Promise.all(users.map(async (user) => {
            const transformed = transformUserForFrontend(user);
            
            // Get wallets for this user
            const userWalletData = walletsByUser[user.id] || { addresses: [], userWallets: [] };
            const walletAddressesData = userWalletData.addresses || [];
            const userWalletsData = userWalletData.userWallets || [];
            
            // Get primary wallet address (non-custodial)
            const primaryWallet = userWalletsData.find(w => w.is_primary) || userWalletsData[0];
            const primaryAddress = walletAddressesData.find(w => w.is_primary) || walletAddressesData[0];
            
            // Fetch blockchain balances for all unique wallet addresses grouped by network
            const networkBalances = {};
            const processedAddresses = new Set(); // Track processed addresses to avoid duplicates
            
            // Process UserWallet entries (non-custodial wallets)
            for (const wallet of userWalletsData) {
                const key = `${wallet.network}_${wallet.address.toLowerCase()}`;
                if (!processedAddresses.has(key) && wallet.address) {
                    processedAddresses.add(key);
                    const balances = await fetchBlockchainBalances(wallet.address, wallet.network);
                    if (balances) {
                        if (!networkBalances[wallet.network]) {
                            networkBalances[wallet.network] = {
                                network: wallet.network,
                                addresses: [],
                                totalNative: 0,
                                totalUSDT: 0
                            };
                        }
                        networkBalances[wallet.network].addresses.push({
                            address: wallet.address,
                            balances: balances,
                            isPrimary: wallet.is_primary
                        });
                        // Add to totals
                        if (balances.native?.balance) {
                            networkBalances[wallet.network].totalNative += parseFloat(balances.native.balance) || 0;
                        }
                        if (balances.usdt?.balance) {
                            networkBalances[wallet.network].totalUSDT += parseFloat(balances.usdt.balance) || 0;
                        }
                    }
                }
            }
            
            // Process WalletAddress entries
            for (const wallet of walletAddressesData) {
                const key = `${wallet.network}_${wallet.address.toLowerCase()}`;
                if (!processedAddresses.has(key) && wallet.address) {
                    processedAddresses.add(key);
                    const balances = await fetchBlockchainBalances(wallet.address, wallet.network);
                    if (balances) {
                        if (!networkBalances[wallet.network]) {
                            networkBalances[wallet.network] = {
                                network: wallet.network,
                                addresses: [],
                                totalNative: 0,
                                totalUSDT: 0
                            };
                        }
                        networkBalances[wallet.network].addresses.push({
                            address: wallet.address,
                            balances: balances,
                            isPrimary: wallet.is_primary,
                            tokenType: wallet.token_type
                        });
                        // Add to totals
                        if (balances.native?.balance) {
                            networkBalances[wallet.network].totalNative += parseFloat(balances.native.balance) || 0;
                        }
                        if (balances.usdt?.balance) {
                            networkBalances[wallet.network].totalUSDT += parseFloat(balances.usdt.balance) || 0;
                        }
                    }
                }
            }
            
            // Log ALL user data for debugging
            const userJSON = user.toJSON ? user.toJSON() : {};
            console.log(`\n[Admin Users Transform] User ${transformed.id} (${transformed.email}):`);
            console.log(`  - Internal Balance: ${transformed.balance}`);
            console.log(`  - Mining Balance: ${transformed.miningBalance}`);
            console.log(`  - Staking Balance: ${transformed.stakingBalance}`);
            console.log(`  - Total Earnings: ${transformed.totalEarnings}`);
            console.log(`  - Total Referrals: ${transformed.totalReferrals}`);
            console.log(`  - Direct Referrals: ${transformed.directReferrals}`);
            console.log(`  - Primary Wallet Address: ${primaryWallet?.address || primaryAddress?.address || 'No wallet'}`);
            console.log(`  - Wallet Network: ${primaryWallet?.network || primaryAddress?.network || 'N/A'}`);
            console.log(`  - All Wallet Addresses: ${walletAddressesData.length + userWalletsData.length} total`);
            
            // Log blockchain balances by network
            if (Object.keys(networkBalances).length > 0) {
                console.log(`  - Blockchain Balances by Network:`);
                Object.keys(networkBalances).forEach(network => {
                    const netBal = networkBalances[network];
                    console.log(`    ${network.toUpperCase()}:`);
                    console.log(`      Total Native: ${netBal.totalNative} ${netBal.addresses[0]?.balances?.native?.symbol || ''}`);
                    console.log(`      Total USDT: ${netBal.totalUSDT} USDT`);
                    netBal.addresses.forEach((addr, idx) => {
                        console.log(`      Address ${idx + 1} (${addr.address.substring(0, 8)}...):`);
                        if (addr.balances.native) {
                            console.log(`        Native: ${addr.balances.native.balance} ${addr.balances.native.symbol || ''}`);
                        }
                        if (addr.balances.usdt) {
                            console.log(`        USDT: ${addr.balances.usdt.balance} ${addr.balances.usdt.symbol || ''}`);
                        }
                    });
                });
            } else {
                console.log(`  - No blockchain balances found`);
            }
            
            // Add wallet information to transformed user
            return {
                ...transformed,
                wallets: {
                    primary: primaryWallet ? {
                        address: primaryWallet.address,
                        network: primaryWallet.network,
                        type: 'non-custodial',
                        isPrimary: primaryWallet.is_primary
                    } : primaryAddress ? {
                        address: primaryAddress.address,
                        network: primaryAddress.network,
                        tokenType: primaryAddress.token_type,
                        isPrimary: primaryAddress.is_primary
                    } : null,
                    addresses: walletAddressesData.map(w => ({
                        id: w.id,
                        address: w.address,
                        network: w.network,
                        tokenType: w.token_type,
                        isPrimary: w.is_primary,
                        isVerified: w.is_verified
                    })),
                    userWallets: userWalletsData.map(w => ({
                        id: w.id,
                        address: w.address,
                        network: w.network,
                        isPrimary: w.is_primary
                    })),
                    networkBalances: networkBalances // Add blockchain balances grouped by network
                }
            };
        }));

        res.json({
            success: true,
            data: {
                users: transformedUsers,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / parseInt(limit))
                }
            }
        });
    } catch (error) {
        console.error('Get users error:', error);
        console.error('Error stack:', error.stack);
        console.error('Error details:', {
            name: error.name,
            message: error.message,
            sql: error.sql || 'N/A',
            original: error.original ? error.original.message : 'N/A'
        });
        res.status(500).json({
            success: false,
            message: 'Failed to fetch users',
            error: error.message,
            details: process.env.NODE_ENV === 'development' ? {
                stack: error.stack,
                sql: error.sql,
                original: error.original
            } : undefined
        });
    }
});

// @route   GET /api/v1/admin/users/:userId
// @desc    Get user details
// @access  Admin
router.get('/users/:userId', adminAuth, async (req, res) => {
    try {
        const user = await User.findByPk(req.params.user_id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const userMining = await UserMining.findAll({ where: { user_id: user.id } });

        res.json({
            success: true,
            data: {
                user,
                mining: userMining
            }
        });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch user'
        });
    }
});

// @route   PUT /api/v1/admin/users/:userId
// @desc    Update user
// @access  Admin
router.put('/users/:userId', adminAuth, async (req, res) => {
    try {
        const { userId } = req.params;
        const updates = req.body;

        // Prevent password updates here (use separate endpoint)
        delete updates.password_hash;
        
        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        await user.update(updates);

        res.json({
            success: true,
            message: 'User updated successfully',
            data: { user }
        });
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update user'
        });
    }
});

// @route   DELETE /api/v1/admin/users/:userId
// @desc    Delete/deactivate user
// @access  Admin
router.delete('/users/:userId', adminAuth, async (req, res) => {
    try {
        const { userId } = req.params;
        
        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Prevent deleting admin users
        if (user.role === 'admin' || user.role === 'super_admin' || user.is_admin) {
            return res.status(403).json({
                success: false,
                message: 'Cannot delete admin users'
            });
        }

        // Delete user account (cascading deletes will handle related records)
        await user.destroy();

        // Log the deletion
        try {
            await AuditLog.create({
                user_id: req.user?.user_id || null,
                action: 'delete_user',
                resource_type: 'user',
                resource_id: userId,
                details: JSON.stringify({
                    deleted_user_email: user.email,
                    deleted_user_id: userId
                }),
                ip_address: req.ip || req.connection.remoteAddress,
                user_agent: req.get('user-agent')
            });
        } catch (auditError) {
            console.error('Failed to create audit log:', auditError);
            // Don't fail the request if audit log fails
        }

        res.json({
            success: true,
            message: 'User account deleted successfully'
        });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete user account',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// @route   POST /api/v1/admin/users/:userId/suspend
// @desc    Suspend user account
// @access  Admin
router.post('/users/:userId/suspend', adminAuth, async (req, res) => {
    try {
        const { userId } = req.params;
        const { reason } = req.body;
        
        const user = await User.findByPk(userId);
        if (user) {
            await user.update({
                is_active: false,
                suspension_reason: reason || 'Suspended by admin'
            });
        }

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Log admin action
        // Model import updated
        await AuditLog.create({
            user_id: req.user.user_id,
            action: 'user_suspended',
            target_type: 'User',
            target_id: userId,
            details: JSON.stringify({ reason }),
            ip_address: req.ip
        });

        res.json({
            success: true,
            message: 'User suspended successfully',
            data: { user }
        });
    } catch (error) {
        console.error('Suspend user error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to suspend user'
        });
    }
});

// @route   POST /api/v1/admin/users/:userId/activate
// @desc    Activate user account
// @access  Admin
router.post('/users/:userId/activate', adminAuth, async (req, res) => {
    try {
        const { userId } = req.params;
        
        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        await user.update({
            is_active: true,
            suspension_reason: null
        });

        // Log admin action
        // Model import updated
        await AuditLog.create({
            user_id: req.user.user_id,
            action: 'user_activated',
            target_type: 'User',
            target_id: userId,
            ip_address: req.ip
        });

        res.json({
            success: true,
            message: 'User activated successfully',
            data: { user }
        });
    } catch (error) {
        console.error('Activate user error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to activate user'
        });
    }
});

// @route   POST /api/v1/admin/users/:userId/add-balance
// @desc    Add balance to user account
// @access  Admin
router.post('/users/:userId/add-balance', adminAuth, async (req, res) => {
    try {
        const { userId } = req.params;
        const { amount, reason } = req.body;

        if (!amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid amount'
            });
        }

        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const oldBalance = parseFloat(user.balance || 0);
        const newBalance = oldBalance + parseFloat(amount);
        const totalEarnings = parseFloat(user.total_earnings || 0) + parseFloat(amount);
        await user.update({
            balance: newBalance,
            total_earnings: totalEarnings
        });

        // Log admin action
        await AuditLog.create({
            user_id: req.user.user_id,
            action: 'balance_added',
            entity_type: 'User',
            entity_id: userId,
            new_values: JSON.stringify({ 
                amount: parseFloat(amount), 
                reason,
                oldBalance,
                newBalance: user.balance
            }),
            ip_address: req.ip
        });

        res.json({
            success: true,
            message: 'Balance added successfully',
            data: {
                user: {
                    id: user.id,
                    username: user.username,
                    oldBalance,
                    newBalance: user.balance,
                    amountAdded: parseFloat(amount)
                }
            }
        });
    } catch (error) {
        console.error('Add balance error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to add balance'
        });
    }
});

// @route   GET /api/v1/admin/users/:userId/balance-history
// @desc    Get admin balance addition history for a user
// @access  Admin
router.get('/users/:userId/balance-history', adminAuth, async (req, res) => {
    try {
        const { userId } = req.params;
        const { page = 1, limit = 20 } = req.query;

        const offset = (parseInt(page) - 1) * parseInt(limit);

        // Get audit logs for balance additions
        const { count, rows: logs } = await AuditLog.findAndCountAll({
            where: {
                entity_type: 'User',
                entity_id: userId,
                action: 'balance_added'
            },
            order: [['created_at', 'DESC']],
            limit: parseInt(limit),
            offset,
            include: [{
                model: User,
                as: 'user',
                attributes: ['id', 'username', 'email']
            }]
        });

        // Transform logs to readable format
        const history = logs.map(log => {
            const values = JSON.parse(log.new_values || '{}');
            return {
                id: log.id,
                amount: values.amount,
                reason: values.reason,
                oldBalance: values.oldBalance,
                newBalance: values.newBalance,
                addedBy: log.user ? {
                    id: log.user.id,
                    username: log.user.username,
                    email: log.user.email
                } : null,
                addedAt: log.created_at,
                ipAddress: log.ip_address
            };
        });

        res.json({
            success: true,
            data: {
                history,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: count,
                    pages: Math.ceil(count / parseInt(limit))
                }
            }
        });
    } catch (error) {
        console.error('Get balance history error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve balance history',
            error: error.message
        });
    }
});

// ============================================
// WITHDRAWAL MANAGEMENT
// ============================================

// @route   GET /api/v1/admin/withdrawals
// @desc    Get withdrawal requests
// @access  Admin
router.get('/withdrawals', adminAuth, async (req, res) => {
    try {
        const { status = 'pending', page = 1, limit = 20 } = req.query;

        const where = status !== 'all' ? { status } : {};
        const offset = (parseInt(page) - 1) * parseInt(limit);

        const { count: total, rows: withdrawals } = await WithdrawalRequest.findAndCountAll({
            where,
            offset,
            limit: parseInt(limit),
            order: [['created_at', 'DESC']]
        });

        // Transform withdrawals with user data
        const withdrawalsWithUsers = await Promise.all(
            withdrawals.map(async (withdrawal) => {
                const user = await User.findByPk(withdrawal.user_id, {
                    attributes: ['id', 'username', 'email', 'first_name', 'last_name']
                });
                const withdrawalData = withdrawal.toJSON();
                withdrawalData.user = user ? transformUserForFrontend(user) : null;
                return withdrawalData;
            })
        );

        res.json({
            success: true,
            data: {
                withdrawals: withdrawalsWithUsers,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / parseInt(limit))
                }
            }
        });
    } catch (error) {
        console.error('Get withdrawals error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch withdrawals'
        });
    }
});

// @route   GET /api/v1/admin/withdrawals/:id
// @desc    Get withdrawal details
// @access  Admin
router.get('/withdrawals/:id', adminAuth, async (req, res) => {
    try {
        // Model import updated
        const withdrawal = await WithdrawalRequest.findByPk(req.params.id);

        if (!withdrawal) {
            return res.status(404).json({
                success: false,
                message: 'Withdrawal request not found'
            });
        }

        res.json({
            success: true,
            data: { withdrawal }
        });
    } catch (error) {
        console.error('Get withdrawal error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch withdrawal'
        });
    }
});

// @route   POST /api/v1/admin/withdrawals/:id/approve
// @desc    Approve withdrawal request
// @access  Admin
router.post('/withdrawals/:id/approve', adminAuth, async (req, res) => {
    try {
        // Model import updated
        const withdrawal = await WithdrawalRequest.findByPk(req.params.id);

        if (!withdrawal) {
            return res.status(404).json({
                success: false,
                message: 'Withdrawal request not found'
            });
        }

        if (withdrawal.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: 'Withdrawal already processed'
            });
        }

        // Update withdrawal status
        await withdrawal.update({
            status: 'approved',
            processed_at: new Date(),
            reviewed_by: req.user.user_id,
            reviewed_at: new Date()
        });

        // Log admin action
        await AuditLog.create({
            user_id: req.user.user_id,
            action: 'withdrawal_approved',
            entity_type: 'WithdrawalRequest',
            entity_id: withdrawal.id,
            new_values: JSON.stringify({
                userId: withdrawal.user_id,
                amount: withdrawal.amount,
                walletAddress: withdrawal.wallet_address,
                network: withdrawal.network,
                status: 'approved'
            }),
            ip_address: req.ip
        });

        // TODO: Process actual blockchain transaction here
        // const blockchainService = require('../services/blockchain');
        // const result = await blockchainService.sendToken(...);
        // withdrawal.txHash = result.txHash;
        // await withdrawal.save();

        res.json({
            success: true,
            message: 'Withdrawal approved successfully',
            data: { withdrawal }
        });
    } catch (error) {
        console.error('Approve withdrawal error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to approve withdrawal'
        });
    }
});

// @route   POST /api/v1/admin/withdrawals/:id/reject
// @desc    Reject withdrawal request
// @access  Admin
router.post('/withdrawals/:id/reject', adminAuth, async (req, res) => {
    try {
        const { reason } = req.body;
        // Model import updated
        
        const withdrawal = await WithdrawalRequest.findByPk(req.params.id);

        if (!withdrawal) {
            return res.status(404).json({
                success: false,
                message: 'Withdrawal request not found'
            });
        }

        if (withdrawal.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: 'Withdrawal already processed'
            });
        }

        // Refund balance to user
        const user = await User.findByPk(withdrawal.user_id);
        const currentBalance = parseFloat(user.balance || 0);
        await user.update({
            balance: currentBalance + parseFloat(withdrawal.amount)
        });

        // Update withdrawal status
        await withdrawal.update({
            status: 'rejected',
            processed_at: new Date(),
            reviewed_by: req.user.user_id,
            rejection_reason: reason || 'Rejected by admin',
            reviewed_at: new Date()
        });

        // Log admin action
        // Model import updated
        await AuditLog.create({
            adminId: req.user.user_id,
            action: 'withdrawal_rejected',
            targetType: 'WithdrawalRequest',
            targetId: withdrawal.id,
            details: {
                userId: withdrawal.user_id.id,
                amount: withdrawal.amount,
                reason
            },
            ipAddress: req.ip
        });

        res.json({
            success: true,
            message: 'Withdrawal rejected and balance refunded',
            data: { withdrawal }
        });
    } catch (error) {
        console.error('Reject withdrawal error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to reject withdrawal'
        });
    }
});

// ============================================
// PAYMENT MANAGEMENT
// ============================================

// @route   GET /api/v1/admin/payments
// @desc    Get all payments
// @access  Admin
router.get('/payments', adminAuth, async (req, res) => {
    try {
        const payments = await paymentService.getPaymentHistory({ limit: 100 });

        res.json({
            success: true,
            data: payments
        });
    } catch (error) {
        console.error('Get payments error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch payments'
        });
    }
});

// @route   GET /api/v1/admin/payments/:paymentId
// @desc    Get payment details
// @access  Admin
router.get('/payments/:paymentId', adminAuth, async (req, res) => {
    try {
        const { paymentId } = req.params;
        const payment = await paymentService.getPaymentStatus(paymentId);

        res.json(payment);
    } catch (error) {
        console.error('Get payment error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get payment'
        });
    }
});

// @route   POST /api/v1/admin/manual-payout
// @desc    Manually process payout to user
// @access  Admin
router.post('/manual-payout', adminAuth, async (req, res) => {
    try {
        const { userId, amount, currency, walletAddress, notes } = req.body;

        if (!userId || !amount || !walletAddress) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields'
            });
        }

        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Create manual payout
        const payout = await paymentService.createPayout({
            address: walletAddress,
            amount,
            currency: currency || 'USDT',
            ipn_callback_url: `${process.env.BACKEND_URL}/api/v1/payments/ipn`
        });

        if (payout.success) {
            // Deduct from user balance
            const currentBalance = parseFloat(user.balance || 0);
            const totalEarnings = parseFloat(user.total_earnings || 0) + parseFloat(amount);
            await user.update({
                balance: currentBalance - parseFloat(amount),
                total_earnings: totalEarnings
            });

            res.json({
                success: true,
                message: 'Manual payout processed',
                data: {
                    payout: payout.payout,
                    user: {
                        id: user.id,
                        username: user.username,
                        newBalance: user.balance
                    }
                }
            });
        } else {
            res.status(400).json(payout);
        }
    } catch (error) {
        console.error('Manual payout error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to process manual payout'
        });
    }
});

// @route   GET /api/v1/admin/currencies
// @desc    Get available payment currencies
// @access  Admin
router.get('/currencies', adminAuth, async (req, res) => {
    try {
        const currencies = await paymentService.getAvailableCurrencies();
        
        res.json({
            success: true,
            data: {
                currencies: currencies.currencies,
                supported: currencies.supported
            }
        });
    } catch (error) {
        console.error('Get currencies error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get currencies'
        });
    }
});

// ============================================
// ANNOUNCEMENT/NOTIFICATION MANAGEMENT
// ============================================

// @route   GET /api/v1/admin/announcements
// @desc    Get all announcements (admin view)
// @access  Admin
router.get('/announcements', adminAuth, async (req, res) => {
    try {
        const { status, type, page = 1, limit = 20 } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);

        const query = {};
        if (status) query.status = status;
        if (type) query.type = type;

        const announcements = await Announcement.findAll({
            where: query,
            offset: skip,
            limit: parseInt(limit),
            order: [['created_at', 'DESC']]
        });

        const total = await Announcement.count({ where: query });

        res.json({
            success: true,
            data: {
                announcements,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / parseInt(limit))
                }
            }
        });
    } catch (error) {
        console.error('Get announcements error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch announcements'
        });
    }
});

// @route   POST /api/v1/admin/announcements
// @desc    Create new announcement
// @access  Admin
router.post('/announcements', adminAuth, async (req, res) => {
    try {
        const announcementData = {
            ...req.body,
            authorId: req.user.user_id,
            authorName: `${req.user.first_name} ${req.user.last_name}`
        };

        const announcement = await Announcement.create(announcementData);

        res.status(201).json({
            success: true,
            message: 'Announcement created successfully',
            data: announcement
        });
    } catch (error) {
        console.error('Create announcement error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create announcement'
        });
    }
});

// @route   PUT /api/v1/admin/announcements/:announcementId
// @desc    Update announcement
// @access  Admin
router.put('/announcements/:announcementId', adminAuth, async (req, res) => {
    try {
        const { announcementId } = req.params;
        const announcement = await Announcement.findByPk(announcementId);

        if (!announcement) {
            return res.status(404).json({
                success: false,
                message: 'Announcement not found'
            });
        }

        await announcement.update(req.body);

        res.json({
            success: true,
            message: 'Announcement updated successfully',
            data: announcement
        });
    } catch (error) {
        console.error('Update announcement error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update announcement'
        });
    }
});

// @route   DELETE /api/v1/admin/announcements/:announcementId
// @desc    Delete announcement
// @access  Admin
router.delete('/announcements/:announcementId', adminAuth, async (req, res) => {
    try {
        const { announcementId } = req.params;
        const announcement = await Announcement.findByPk(announcementId);

        if (!announcement) {
            return res.status(404).json({
                success: false,
                message: 'Announcement not found'
            });
        }

        await announcement.destroy();

        res.json({
            success: true,
            message: 'Announcement deleted successfully'
        });
    } catch (error) {
        console.error('Delete announcement error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete announcement'
        });
    }
});

// Mount KYC admin routes
router.use('/kyc', adminKycRoutes);

// ============================================
// SYSTEM SETTINGS
// ============================================

// @route   GET /api/v1/admin/settings
// @desc    Get system settings
// @access  Admin
router.get('/settings', adminAuth, async (req, res) => {
    try {
        const { SystemSetting } = db;
        
        // Get all settings
        const settings = await SystemSetting.findAll();
        
        // Convert to key-value object using parsed values
        const settingsObj = {};
        settings.forEach(setting => {
            settingsObj[setting.setting_key] = setting.getParsedValue();
        });
        
        res.json({
            success: true,
            data: settingsObj
        });
    } catch (error) {
        console.error('Get settings error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch settings',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// @route   PUT /api/v1/admin/settings
// @desc    Update system settings
// @access  Admin
router.put('/settings', adminAuth, async (req, res) => {
    try {
        const { SystemSetting } = db;
        const settings = req.body;
        
        // Update each setting using the proper setSetting method
        for (const [key, value] of Object.entries(settings)) {
            // Determine setting type based on value
            let settingType = 'string';
            if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                settingType = 'json';
            } else if (typeof value === 'boolean') {
                settingType = 'boolean';
            } else if (typeof value === 'number') {
                settingType = 'number';
            }
            
            // Use setSetting method which properly handles types
            await SystemSetting.setSetting(key, value, {
                type: settingType,
                category: getCategoryForKey(key),
                description: `Setting for ${key}`,
                updatedBy: req.user.id
            });
        }
        
        // Log audit
        if (AuditLog) {
            await AuditLog.create({
                user_id: req.user.id,
                action: 'update_settings',
                entity_type: 'system_settings',
                changes: JSON.stringify(settings),
                ip_address: req.ip
            });
        }
        
        res.json({
            success: true,
            message: 'Settings updated successfully'
        });
    } catch (error) {
        console.error('Update settings error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update settings',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// Helper function to categorize settings
function getCategoryForKey(key) {
    if (key.startsWith('smtp_') || key.startsWith('email_')) return 'email';
    if (key.includes('withdrawal') || key.includes('deposit') || key.includes('fee')) return 'payment';
    if (key.includes('jwt') || key.includes('login') || key.includes('lock')) return 'security';
    if (key.includes('api_key') || key.includes('project_id')) return 'api';
    return 'general';
}

// ============================================
// ADMIN PROFILE & WALLET
// ============================================

// @route   GET /api/v1/admin/profile
// @desc    Get admin profile with balance
// @access  Admin
router.get('/profile', adminAuth, async (req, res) => {
    try {
        const adminId = req.user.id;
        const admin = await User.findByPk(adminId, {
            attributes: {
                exclude: ['password_hash', 'encrypted_private_key', 'failed_login_attempts', 'locked_until']
            },
            raw: false
        });

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: 'Admin user not found'
            });
        }

        // Get admin's wallet addresses
        let adminWallets = [];
        try {
            adminWallets = await UserWallet.findAll({
                where: { user_id: adminId },
                attributes: ['id', 'address', 'network', 'is_primary', 'created_at']
            });
        } catch (walletError) {
            console.error('Error fetching admin wallets:', walletError);
            // Continue with empty wallets array
        }

        // Get admin's blockchain balances
        const networkBalances = {};
        if (adminWallets && adminWallets.length > 0) {
            for (const wallet of adminWallets) {
                try {
                    const balances = await fetchBlockchainBalances(wallet.address, wallet.network);
                    if (balances) {
                        const network = balances.network || wallet.network;
                        if (!networkBalances[network]) {
                            networkBalances[network] = {
                                network: network,
                                addresses: [],
                                totalNative: 0,
                                totalUSDT: 0
                            };
                        }
                        networkBalances[network].addresses.push({
                            address: wallet.address,
                            balances: balances,
                            isPrimary: wallet.is_primary
                        });
                        if (balances.native?.balance) {
                            networkBalances[network].totalNative += parseFloat(balances.native.balance) || 0;
                        }
                        if (balances.usdt?.balance) {
                            networkBalances[network].totalUSDT += parseFloat(balances.usdt.balance) || 0;
                        }
                    }
                } catch (balanceError) {
                    console.error(`Error fetching balance for wallet ${wallet.address}:`, balanceError);
                    // Continue to next wallet
                }
            }
        }

        // Get recent transactions (including blockchain payments from package purchases)
        let recentTransactions = [];
        try {
            recentTransactions = await Transaction.findAll({
                where: {
                    user_id: adminId,
                    [Op.or]: [
                        { type: 'package_payment' },
                        { type: 'package_payment_blockchain' },
                        { type: 'transfer' },
                        { type: 'withdrawal' }
                    ]
                },
                order: [['created_at', 'DESC']],
                limit: 20,
                attributes: ['id', 'type', 'amount', 'currency', 'status', 'description', 'created_at', 'reference_id', 'metadata']
            });
        } catch (txError) {
            console.error('Error fetching recent transactions:', txError);
            // Continue with empty transactions array
        }

        // Transform admin data
        const transformedAdmin = transformUserForFrontend(admin);

        res.json({
            success: true,
            data: {
                ...transformedAdmin,
                wallets: {
                    addresses: adminWallets,
                    networkBalances: networkBalances
                },
                recentTransactions: recentTransactions
            }
        });
    } catch (error) {
        console.error('Get admin profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch admin profile',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

// @route   POST /api/v1/admin/transfer
// @desc    Transfer funds from admin wallet to any address
// @access  Admin
router.post('/transfer', adminAuth, async (req, res) => {
    try {
        const { to_address, amount, network = 'ethereum', token_type = 'usdt', notes } = req.body;
        const adminId = req.user.id;

        // Validation
        if (!to_address || !amount) {
            return res.status(400).json({
                success: false,
                message: 'Recipient address and amount are required'
            });
        }

        const transferAmount = parseFloat(amount);
        if (isNaN(transferAmount) || transferAmount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid amount'
            });
        }

        // Validate address format (basic check)
        if (!to_address.match(/^0x[a-fA-F0-9]{40}$/)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid recipient address format'
            });
        }

        // Get admin user
        const admin = await User.findByPk(adminId);
        if (!admin) {
            return res.status(404).json({
                success: false,
                message: 'Admin user not found'
            });
        }

        const normalizedNetwork = normalizeNetwork(network);

        // Check admin's internal balance first
        const adminBalance = parseFloat(admin.balance || 0);
        if (adminBalance < transferAmount) {
            return res.status(400).json({
                success: false,
                message: 'Insufficient balance in admin account',
                balance: adminBalance,
                required: transferAmount
            });
        }

        // Get admin's primary wallet for the network
        const adminWallet = await UserWallet.findOne({
            where: {
                user_id: adminId,
                network: normalizedNetwork,
                is_primary: true
            }
        });

        if (!adminWallet || !adminWallet.encrypted_private_key) {
            return res.status(400).json({
                success: false,
                message: `Admin wallet not found for ${normalizedNetwork} network`
            });
        }

        // Check blockchain balance if transferring tokens
        if (token_type.toLowerCase() === 'usdt') {
            const usdtAddress = USDT_ADDRESSES[normalizedNetwork];
            if (!usdtAddress) {
                return res.status(400).json({
                    success: false,
                    message: `USDT not supported on ${normalizedNetwork} network`
                });
            }

            // Check blockchain USDT balance
            if (blockchainService) {
                const blockchainBalance = await blockchainService.getTokenBalance(
                    adminWallet.address,
                    usdtAddress,
                    normalizedNetwork
                );

                if (!blockchainBalance?.success || parseFloat(blockchainBalance.balance || 0) < transferAmount) {
                    return res.status(400).json({
                        success: false,
                        message: 'Insufficient USDT balance on blockchain',
                        blockchain_balance: blockchainBalance?.balance || 0,
                        required: transferAmount
                    });
                }
            }
        }

        // Decrypt admin's private key
        const CryptoUtils = require('../utils/crypto');
        const adminPrivateKey = CryptoUtils.decrypt(adminWallet.encrypted_private_key);

        // Perform blockchain transfer
        let transferResult = null;
        if (token_type.toLowerCase() === 'usdt' && blockchainService) {
            const usdtAddress = USDT_ADDRESSES[normalizedNetwork];
            transferResult = await blockchainService.sendToken(
                adminPrivateKey,
                to_address,
                usdtAddress,
                transferAmount.toString(),
                normalizedNetwork
            );

            if (!transferResult.success) {
                return res.status(500).json({
                    success: false,
                    message: 'Blockchain transfer failed',
                    error: transferResult.error
                });
            }
        } else if (token_type.toLowerCase() === 'native' && blockchainService) {
            // Transfer native token
            transferResult = await blockchainService.sendTransaction(
                adminPrivateKey,
                to_address,
                transferAmount.toString(),
                normalizedNetwork
            );

            if (!transferResult.success) {
                return res.status(500).json({
                    success: false,
                    message: 'Blockchain transfer failed',
                    error: transferResult.error
                });
            }
        } else {
            return res.status(400).json({
                success: false,
                message: 'Invalid token type. Supported: usdt, native'
            });
        }

        // Deduct from admin's internal balance
        await admin.update({
            balance: adminBalance - transferAmount
        });

        // Create transaction record
        await Transaction.create({
            user_id: adminId,
            type: 'transfer',
            amount: transferAmount,
            currency: token_type.toUpperCase() === 'USDT' ? 'USDT' : normalizedNetwork.toUpperCase(),
            status: 'completed',
            description: notes || `Transfer to ${to_address.substring(0, 10)}...`,
            reference_id: transferResult?.txHash || null,
            reference_type: 'admin_transfer',
            metadata: JSON.stringify({
                to_address: to_address,
                network: normalizedNetwork,
                token_type: token_type,
                tx_hash: transferResult?.txHash,
                from_address: adminWallet.address
            })
        });

        // Create audit log
        await AuditLog.create({
            user_id: adminId,
            action: 'admin_transfer',
            entity_type: 'transfer',
            changes: JSON.stringify({
                to_address: to_address,
                amount: transferAmount,
                network: normalizedNetwork,
                token_type: token_type,
                tx_hash: transferResult?.txHash,
                notes: notes
            }),
            ip_address: req.ip || req.connection.remoteAddress,
            user_agent: req.get('user-agent')
        });

        res.json({
            success: true,
            message: 'Transfer completed successfully',
            data: {
                tx_hash: transferResult?.txHash,
                from_address: adminWallet.address,
                to_address: to_address,
                amount: transferAmount,
                network: normalizedNetwork,
                token_type: token_type,
                new_balance: adminBalance - transferAmount
            }
        });
    } catch (error) {
        console.error('Admin transfer error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to process transfer',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

module.exports = router;
