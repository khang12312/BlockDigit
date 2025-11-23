/**
 * Admin Mining Approvals Routes
 * Endpoints for approving/rejecting mining package purchases
 */

const express = require('express');
const router = express.Router();
const { adminAuth } = require('../../middleware/auth');
const db = require('../../models/sequelize');
const { User, MiningPackage, UserMining, Transaction, AuditLog, WalletAddress } = db;

/**
 * @route   GET /api/v1/admin/mining-approvals
 * @desc    Get all pending mining purchase requests
 * @access  Admin
 */
router.get('/', adminAuth, async (req, res) => {
    try {
        const { status } = req.query;
        // Map 'pending' to 'cancelled' which represents pending approval in DB
        const filterStatus = status === 'pending' ? 'cancelled' : status;

        const whereClause = filterStatus ? { status: filterStatus } : {};

        const requests = await UserMining.findAll({
            where: whereClause,
            include: [
                {
                    model: User,
                    as: 'user',
                    attributes: ['id', 'username', 'email', 'first_name', 'last_name', 'balance']
                },
                {
                    model: MiningPackage,
                    as: 'package',
                    attributes: ['id', 'name', 'price', 'duration_days', 'reward_amount']
                }
            ],
            order: [['created_at', 'DESC']]
        });

        // Get statistics (cancelled = pending approval)
        const stats = {
            pending: await UserMining.count({ where: { status: 'cancelled' } }),
            active: await UserMining.count({ where: { status: 'active' } }),
            rejected: await UserMining.count({ where: { status: 'completed' } }) // Using completed as rejected
        };

        res.json({
            success: true,
            data: requests,
            stats
        });
    } catch (error) {
        console.error('Get mining approvals error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch mining approvals',
            error: error.message
        });
    }
});

/**
 * @route   POST /api/v1/admin/mining-approvals/:id/approve
 * @desc    Approve a mining purchase request
 * @access  Admin
 */
router.post('/:id/approve', adminAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const adminId = req.user.id;

        const request = await UserMining.findByPk(id, {
            include: [
                { model: User, as: 'user' },
                { model: MiningPackage, as: 'package' }
            ]
        });

        if (!request) {
            return res.status(404).json({
                success: false,
                message: 'Mining request not found'
            });
        }

        if (request.status !== 'cancelled') {
            return res.status(400).json({
                success: false,
                message: `Cannot approve request with status: ${request.status}`
            });
        }

        // Ensure package is loaded - if not included, load it separately
        let packageData = request.package;
        if (!packageData && request.package_id) {
            packageData = await MiningPackage.findByPk(request.package_id);
        }
        
        if (!packageData) {
            return res.status(400).json({
                success: false,
                message: 'Mining package not found for this request'
            });
        }

        // Count user's existing mining wallets to determine next wallet number
        // Use Op.like for SQL Server compatibility
        const { Op } = db.Sequelize;
        const existingWallets = await WalletAddress.count({
            where: { 
                user_id: request.user_id,
                token_type: {
                    [Op.like]: 'mining_%'
                }
            }
        });
        const walletNumber = existingWallets + 1;
        
        // Generate a unique wallet address (you can integrate with actual blockchain service)
        const walletAddress = `0x${Math.random().toString(16).substr(2, 40)}`;
        
        // Check if user already has a wallet for this network and token type
        let wallet = await WalletAddress.findOne({
            where: {
                user_id: request.user_id,
                network: 'ethereum',
                token_type: `mining_${walletNumber}`
            }
        });

        // Create wallet only if it doesn't exist
        if (!wallet) {
            try {
                wallet = await WalletAddress.create({
                    user_id: request.user_id,
                    network: 'ethereum',
                    address: walletAddress,
                    token_type: `mining_${walletNumber}`,
                    is_verified: true,
                    is_primary: walletNumber === 1
                });
            } catch (walletError) {
                console.error('Wallet creation error:', walletError);
                // If wallet creation fails due to unique constraint, try to find it
                wallet = await WalletAddress.findOne({
                    where: {
                        user_id: request.user_id,
                        network: 'ethereum',
                        token_type: `mining_${walletNumber}`
                    }
                });
                if (!wallet) {
                    throw new Error(`Failed to create wallet: ${walletError.message}`);
                }
            }
        }

        // Activate the mining session
        const startDate = new Date();
        await request.update({
            status: 'active',
            started_at: startDate,
            reward_started: true
        });

        // Update transaction status - find the most recent pending purchase transaction
        const recentTransaction = await Transaction.findOne({
            where: {
                user_id: request.user_id,
                type: 'purchase',
                status: 'pending'
            },
            order: [['created_at', 'DESC']]
        });

        if (recentTransaction) {
            await recentTransaction.update({ status: 'completed' });
        }

        // Create audit log
        try {
            await AuditLog.create({
                user_id: adminId,
                action: 'approve_mining_purchase',
                entity_type: 'user_mining',
                entity_id: request.id,
                new_values: JSON.stringify({
                    user_id: request.user_id,
                    package_id: request.package_id,
                    package_name: packageData.name || 'Unknown',
                    amount: packageData.price || 0,
                    wallet_number: walletNumber,
                    wallet_address: wallet.address
                }),
                ip_address: req.ip || req.connection.remoteAddress || 'unknown',
                user_agent: req.get('user-agent') || 'unknown'
            });
        } catch (auditError) {
            console.error('Audit log creation error:', auditError);
            // Don't fail the approval if audit log fails, just log it
        }

        res.json({
            success: true,
            message: `Mining purchase approved successfully! Wallet ${walletNumber} assigned.`,
            data: {
                mining_id: request.id,
                status: 'active',
                started_at: startDate,
                wallet: {
                    wallet_number: walletNumber,
                    wallet_address: wallet.address,
                    network: wallet.network,
                    token_type: wallet.token_type
                }
            }
        });
    } catch (error) {
        console.error('Approve mining error:', error);
        console.error('Error stack:', error.stack);
        res.status(500).json({
            success: false,
            message: 'Failed to approve mining purchase',
            error: error.message,
            details: error.original ? error.original.message : null
        });
    }
});

/**
 * @route   POST /api/v1/admin/mining-approvals/:id/reject
 * @desc    Reject a mining purchase request and refund
 * @access  Admin
 */
router.post('/:id/reject', adminAuth, async (req, res) => {
    try {
        const { id } = req.params;
        const { reason } = req.body;
        const adminId = req.user.id;

        if (!reason) {
            return res.status(400).json({
                success: false,
                message: 'Rejection reason is required'
            });
        }

        // Try to find UserMining with includes, fallback to simple query if it fails
        let request;
        try {
            request = await UserMining.findByPk(id, {
            include: [
                    {
                        model: User,
                        as: 'user',
                        attributes: ['id', 'username', 'email', 'balance']
                    },
                    {
                        model: MiningPackage,
                        as: 'package',
                        attributes: ['id', 'name', 'price', 'duration_days']
                    }
            ]
        });
        } catch (queryError) {
            console.error('Error fetching UserMining with includes:', queryError);
            // Fallback: fetch without includes
            request = await UserMining.findByPk(id);
            if (!request) {
                return res.status(404).json({
                    success: false,
                    message: 'Mining request not found'
                });
            }
        }

        if (!request) {
            return res.status(404).json({
                success: false,
                message: 'Mining request not found'
            });
        }

        if (request.status !== 'cancelled') {
            return res.status(400).json({
                success: false,
                message: `Cannot reject request with status: ${request.status}`
            });
        }

        // Ensure package is loaded - if not included, load it separately
        let packageData = request.package;
        if (!packageData && request.package_id) {
            try {
                packageData = await MiningPackage.findByPk(request.package_id, {
                    attributes: ['id', 'name', 'price', 'duration_days']
                });
            } catch (pkgError) {
                console.error('Error fetching package:', pkgError);
                // Try raw SQL as fallback
                try {
                    const [pkgResults] = await db.sequelize.query(
                        `SELECT id, name, price, duration_days FROM mining_packages WHERE id = :id`,
                        {
                            replacements: { id: request.package_id },
                            type: db.Sequelize.QueryTypes.SELECT
                        }
                    );
                    packageData = pkgResults && pkgResults.length > 0 ? pkgResults[0] : null;
                } catch (sqlError) {
                    console.error('Error with raw SQL for package:', sqlError);
                    packageData = null;
                }
            }
        }
        
        // Handle both Sequelize model and plain object
        if (!packageData || (!packageData.get && !packageData.price && !packageData.name)) {
            return res.status(400).json({
                success: false,
                message: 'Mining package not found for this request'
            });
        }

        // Refund the amount to user
        let user;
        try {
            user = await User.findByPk(request.user_id, {
                attributes: ['id', 'username', 'email', 'balance']
            });
        } catch (userError) {
            console.error('Error fetching user:', userError);
            // Try raw SQL as fallback
            try {
                const [userResults] = await db.sequelize.query(
                    `SELECT id, username, email, balance FROM users WHERE id = :id`,
                    {
                        replacements: { id: request.user_id },
                        type: db.Sequelize.QueryTypes.SELECT
                    }
                );
                user = userResults && userResults.length > 0 ? userResults[0] : null;
            } catch (sqlError) {
                console.error('Error with raw SQL for user:', sqlError);
                user = null;
            }
        }
        
        if (!user || (!user.get && !user.balance)) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }
        
        // Handle both Sequelize model and plain object
        const packagePrice = packageData.get ? packageData.get('price') : packageData.price;
        const packageName = packageData.get ? packageData.get('name') : packageData.name;
        const userBalance = user.get ? user.get('balance') : user.balance;
        
        const refundAmount = parseFloat(packagePrice || 0);
        const currentBalance = parseFloat(userBalance || 0);
        const newBalance = currentBalance + refundAmount;
        
        // Update user balance - try Sequelize first, fallback to raw SQL
        try {
            if (user.update) {
        await user.update({
                    balance: newBalance
                });
            } else {
                // Plain object - use raw SQL
                await db.sequelize.query(
                    `UPDATE users SET balance = :balance, updated_at = GETDATE() WHERE id = :id`,
                    {
                        replacements: { balance: newBalance, id: request.user_id },
                        type: db.Sequelize.QueryTypes.UPDATE
                    }
                );
            }
        } catch (updateError) {
            console.error('Error updating user balance:', updateError);
            // Fallback to raw SQL
            try {
                await db.sequelize.query(
                    `UPDATE users SET balance = :balance, updated_at = GETDATE() WHERE id = :id`,
                    {
                        replacements: { balance: newBalance, id: request.user_id },
                        type: db.Sequelize.QueryTypes.UPDATE
                    }
                );
            } catch (sqlError) {
                console.error('Error with raw SQL update:', sqlError);
                throw sqlError;
            }
        }

        // Update request status to 'completed' (represents rejected)
        try {
        await request.update({
            status: 'completed'
        });
        } catch (updateError) {
            console.error('Error updating request status:', updateError);
            // Fallback to raw SQL
            await db.sequelize.query(
                `UPDATE user_mining SET status = 'completed', updated_at = GETDATE() WHERE id = :id`,
                {
                    replacements: { id: request.id },
                    type: db.Sequelize.QueryTypes.UPDATE
                }
            );
        }

        // Update transaction
        const { Op } = db.Sequelize;
        try {
        await Transaction.update(
            { status: 'refunded' },
            {
                where: {
                    user_id: request.user_id,
                    type: 'purchase',
                    status: 'pending',
                        description: { [Op.like]: `%${packageName || ''}%` }
                    }
                }
            );
        } catch (txError) {
            console.error('Error updating transaction:', txError);
            // Continue without failing
            }

        // Create refund transaction
        try {
        await Transaction.create({
            user_id: request.user_id,
            type: 'refund',
            amount: refundAmount,
            currency: 'USD',
            status: 'completed',
                description: `Refund for rejected mining purchase: ${packageName || 'Unknown'}. Reason: ${reason}`,
            fee: 0
        });
        } catch (txCreateError) {
            console.error('Error creating refund transaction:', txCreateError);
            // Continue without failing
        }

        // Create audit log
        await AuditLog.create({
            user_id: adminId,
            action: 'reject_mining_purchase',
            entity_type: 'user_mining',
            entity_id: request.id,
            new_values: JSON.stringify({
                user_id: request.user_id,
                package_id: request.package_id,
                package_name: packageName || 'Unknown',
                amount: refundAmount,
                reason,
                refunded: true
            }),
            ip_address: req.ip || req.connection.remoteAddress,
            user_agent: req.get('user-agent')
        });

        res.json({
            success: true,
            message: 'Mining purchase rejected and refunded successfully',
            data: {
                refunded_amount: refundAmount,
                reason
            }
        });
    } catch (error) {
        console.error('Reject mining error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to reject mining purchase',
            error: error.message
        });
    }
});

module.exports = router;
