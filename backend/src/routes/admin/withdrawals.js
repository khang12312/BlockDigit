const express = require('express');
const { adminAuth } = require('../../middleware/auth');
const { body, validationResult } = require('express-validator');
const db = require('../../models/sequelize');
const { WithdrawalRequest, User, Transaction } = db;
const { Op } = require('sequelize');
const { transformUserForFrontend, transformWithdrawalForFrontend } = require('../../utils/transformers');

const router = express.Router();

// @route   GET /api/v1/admin/withdrawals
// @desc    Get all withdrawal requests (with filters)
// @access  Admin
router.get('/', adminAuth, async (req, res) => {
    try {
        const { status, page = 1, limit = 20, userId } = req.query;

        const where = {};
        if (status) where.status = status;
        if (userId) where.user_id = userId;

        const { count, rows: withdrawals } = await WithdrawalRequest.findAndCountAll({
            where,
            order: [['created_at', 'DESC']],
            limit: parseInt(limit),
            offset: (parseInt(page) - 1) * parseInt(limit)
        });

        // Manually fetch user data for each withdrawal and transform
        const withdrawalsWithUsers = await Promise.all(
            withdrawals.map(async (withdrawal) => {
                const user = await User.findByPk(withdrawal.user_id, {
                    attributes: ['id', 'username', 'email', 'first_name', 'last_name']
                });
                const withdrawalData = withdrawal.toJSON();
                withdrawalData.user = user ? transformUserForFrontend(user) : null;
                return transformWithdrawalForFrontend(withdrawalData);
            })
        );

        // Get statistics
        const statistics = await WithdrawalRequest.findAll({
            attributes: [
                'status',
                [db.sequelize.fn('COUNT', db.sequelize.col('id')), 'count'],
                [db.sequelize.fn('SUM', db.sequelize.col('amount')), 'total_amount']
            ],
            group: ['status'],
            raw: true
        });

        res.json({
            success: true,
            message: 'Withdrawal requests retrieved successfully',
            data: {
                withdrawals: withdrawalsWithUsers,
                statistics,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: count,
                    pages: Math.ceil(count / parseInt(limit))
                }
            }
        });
    } catch (error) {
        console.error('Get withdrawals error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve withdrawal requests',
            error: error.message
        });
    }
});

// @route   GET /api/v1/admin/withdrawals/pending
// @desc    Get pending withdrawal requests
// @access  Admin
router.get('/pending', adminAuth, async (req, res) => {
    try {
        const { page = 1, limit = 20 } = req.query;

        const { count, rows: withdrawals } = await WithdrawalRequest.findAndCountAll({
            where: { status: 'pending' },
            order: [['created_at', 'ASC']],
            limit: parseInt(limit),
            offset: (parseInt(page) - 1) * parseInt(limit)
        });

        // Manually fetch user data for each withdrawal and transform
        const withdrawalsWithUsers = await Promise.all(
            withdrawals.map(async (withdrawal) => {
                const user = await User.findByPk(withdrawal.user_id, {
                    attributes: ['id', 'username', 'email', 'first_name', 'last_name', 'kyc_status']
                });
                const withdrawalData = withdrawal.toJSON();
                withdrawalData.user = user ? transformUserForFrontend(user) : null;
                return transformWithdrawalForFrontend(withdrawalData);
            })
        );

        res.json({
            success: true,
            message: 'Pending withdrawal requests retrieved successfully',
            data: {
                withdrawals: withdrawalsWithUsers,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: count,
                    pages: Math.ceil(count / parseInt(limit))
                }
            }
        });
    } catch (error) {
        console.error('Get pending withdrawals error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve pending withdrawals',
            error: error.message
        });
    }
});

// @route   GET /api/v1/admin/withdrawals/:id
// @desc    Get specific withdrawal request details
// @access  Admin
router.get('/:id', adminAuth, async (req, res) => {
    try {
        const { id } = req.params;

        const withdrawal = await WithdrawalRequest.findByPk(id);

        if (!withdrawal) {
            return res.status(404).json({
                success: false,
                message: 'Withdrawal request not found'
            });
        }

        // Manually fetch user data
        const user = await User.findByPk(withdrawal.user_id, {
            attributes: ['id', 'username', 'email', 'first_name', 'last_name', 'kyc_status', 'wallet_address', 'phone']
        });

        const reviewer = withdrawal.reviewed_by ? await User.findByPk(withdrawal.reviewed_by, {
            attributes: ['id', 'username', 'email']
        }) : null;

        const withdrawalData = {
            ...withdrawal.toJSON(),
            user: user ? user.toJSON() : null,
            reviewedBy: reviewer ? reviewer.toJSON() : null
        };

        // Get wallet info if available
        let walletInfo = null;
        // Wallet model not imported - skip for now

        res.json({
            success: true,
            message: 'Withdrawal details retrieved successfully',
            data: {
                withdrawal: withdrawalData,
                walletInfo
            }
        });
    } catch (error) {
        console.error('Get withdrawal details error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve withdrawal details',
            error: error.message
        });
    }
});

// @route   POST /api/v1/admin/withdrawals/:id/approve
// @desc    Approve withdrawal request
// @access  Admin
router.post('/:id/approve', [
    adminAuth,
    body('adminNotes').optional().isString().withMessage('Admin notes must be a string')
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

        const { id } = req.params;
        const { adminNotes = '' } = req.body;
        const adminId = req.user.userId;

        const withdrawal = await WithdrawalRequest.findByPk(id);
        if (!withdrawal) {
            return res.status(404).json({
                success: false,
                message: 'Withdrawal request not found'
            });
        }

        if (withdrawal.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: `Cannot approve withdrawal with status: ${withdrawal.status}`
            });
        }

        // Get user
        const user = await User.findByPk(withdrawal.user_id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Update withdrawal status
        withdrawal.status = 'approved';
        withdrawal.reviewed_by = adminId;
        withdrawal.reviewed_at = new Date();
        withdrawal.processed_at = new Date();
        if (adminNotes) withdrawal.notes = adminNotes;
        await withdrawal.save();

        // Update transaction record if exists
        await Transaction.update(
            { status: 'completed' },
            { where: { 
                user_id: withdrawal.user_id,
                type: 'withdrawal',
                amount: withdrawal.amount,
                status: 'pending'
            }}
        );

        res.json({
            success: true,
            message: 'Withdrawal approved successfully',
            data: {
                withdrawalId: withdrawal.id,
                status: 'approved',
                amount: withdrawal.amount,
                wallet_address: withdrawal.wallet_address,
                network: withdrawal.network,
                reviewedBy: adminId,
                reviewedAt: withdrawal.reviewed_at
            }
        });

    } catch (error) {
        console.error('Approve withdrawal error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to approve withdrawal',
            error: error.message
        });
    }
});

// @route   POST /api/v1/admin/withdrawals/:id/reject
// @desc    Reject withdrawal request
// @access  Admin
router.post('/:id/reject', [
    adminAuth,
    body('rejectionReason').notEmpty().withMessage('Rejection reason is required')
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

        const { id } = req.params;
        const { rejectionReason } = req.body;
        const adminId = req.user.userId;

        const withdrawal = await WithdrawalRequest.findByPk(id);
        if (!withdrawal) {
            return res.status(404).json({
                success: false,
                message: 'Withdrawal request not found'
            });
        }

        if (withdrawal.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: `Cannot reject withdrawal with status: ${withdrawal.status}`
            });
        }

        // Update withdrawal status
        withdrawal.status = 'rejected';
        withdrawal.reviewed_by = adminId;
        withdrawal.reviewed_at = new Date();
        withdrawal.failure_reason = rejectionReason;
        await withdrawal.save();

        // Refund the amount to user's balance
        const user = await User.findByPk(withdrawal.user_id);
        if (user) {
            user.balance = parseFloat(user.balance) + parseFloat(withdrawal.amount);
            await user.save();
        }

        // Update transaction record if exists
        await Transaction.update(
            { status: 'failed', description: `Withdrawal rejected: ${rejectionReason}` },
            { where: { 
                user_id: withdrawal.user_id,
                type: 'withdrawal',
                amount: withdrawal.amount,
                status: 'pending'
            }}
        );

        res.json({
            success: true,
            message: 'Withdrawal rejected successfully. Amount refunded to user.',
            data: {
                withdrawalId: withdrawal.id,
                status: 'rejected',
                rejectionReason,
                refundedAmount: withdrawal.amount
            }
        });

    } catch (error) {
        console.error('Reject withdrawal error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to reject withdrawal',
            error: error.message
        });
    }
});

// @route   POST /api/v1/admin/withdrawals/:id/retry
// @desc    Retry failed withdrawal
// @access  Admin
router.post('/:id/retry', adminAuth, async (req, res) => {
    try {
        const { id } = req.params;

        const withdrawal = await WithdrawalRequest.findByPk(id);
        if (!withdrawal) {
            return res.status(404).json({
                success: false,
                message: 'Withdrawal request not found'
            });
        }

        if (withdrawal.status !== 'failed') {
            return res.status(400).json({
                success: false,
                message: 'Only failed withdrawals can be retried'
            });
        }

        if (withdrawal.retryCount >= 3) {
            return res.status(400).json({
                success: false,
                message: 'Maximum retry attempts reached'
            });
        }

        // Reset to processing status
        withdrawal.status = 'processing';
        withdrawal.errorMessage = null;
        await withdrawal.save();

        // Retry blockchain transaction
        try {
            const txResult = await blockchainService.sendTransaction(
                withdrawal.toAddress,
                withdrawal.amount,
                withdrawal.network,
                'USDT'
            );

            if (txResult.success) {
                await withdrawal.markCompleted(txResult.txHash, txResult.blockNumber);
                
                res.json({
                    success: true,
                    message: 'Withdrawal retry successful',
                    data: {
                        withdrawalId: withdrawal._id,
                        status: 'completed',
                        txHash: txResult.txHash
                    }
                });
            } else {
                await withdrawal.markFailed(txResult.error || 'Retry failed');
                
                res.status(500).json({
                    success: false,
                    message: 'Withdrawal retry failed',
                    error: txResult.error
                });
            }
        } catch (blockchainError) {
            await withdrawal.markFailed(blockchainError.message);
            
            res.status(500).json({
                success: false,
                message: 'Withdrawal retry failed',
                error: blockchainError.message
            });
        }

    } catch (error) {
        console.error('Retry withdrawal error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retry withdrawal',
            error: error.message
        });
    }
});

// @route   GET /api/v1/admin/withdrawals/stats/summary
// @desc    Get withdrawal statistics summary
// @access  Admin
router.get('/stats/summary', adminAuth, async (req, res) => {
    try {
        const stats = await WithdrawalRequest.findAll({
            attributes: [
                'status',
                [db.sequelize.fn('COUNT', db.sequelize.col('id')), 'count'],
                [db.sequelize.fn('SUM', db.sequelize.col('amount')), 'totalAmount']
            ],
            group: ['status'],
            raw: true
        });

        const totalWithdrawals = await WithdrawalRequest.count();
        const totalAmountResult = await WithdrawalRequest.findAll({
            attributes: [[db.sequelize.fn('SUM', db.sequelize.col('amount')), 'total']],
            raw: true
        });

        res.json({
            success: true,
            message: 'Withdrawal statistics retrieved successfully',
            data: {
                byStatus: stats,
                totalWithdrawals,
                totalAmount: totalAmountResult.length > 0 ? totalAmountResult[0].total || 0 : 0
            }
        });
    } catch (error) {
        console.error('Get withdrawal stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve withdrawal statistics',
            error: error.message
        });
    }
});

module.exports = router;
