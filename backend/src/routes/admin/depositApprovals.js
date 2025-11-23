/**
 * Admin Deposit Approval Routes
 * Admin verifies transaction IDs and approves/rejects deposits
 */

const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { adminAuth } = require('../../middleware/auth');
const db = require('../../models/sequelize');

const { User, Transaction, AuditLog, DepositRequest } = db;

/**
 * @route   GET /api/v1/admin/deposits
 * @desc    Get all deposit requests
 * @access  Admin
 */
router.get('/', adminAuth, async (req, res) => {
    try {
        const { status } = req.query;
        const whereClause = status ? { status } : {};

        const requests = await DepositRequest.findAll({
            where: whereClause,
            include: [{
                model: User,
                as: 'user',
                attributes: ['id', 'username', 'email', 'first_name', 'last_name', 'balance']
            }],
            order: [['created_at', 'DESC']]
        });

        // Get statistics
        const stats = {
            pending: await DepositRequest.count({ where: { status: 'pending' } }),
            approved: await DepositRequest.count({ where: { status: 'approved' } }),
            rejected: await DepositRequest.count({ where: { status: 'rejected' } })
        };

        res.json({
            success: true,
            data: requests,
            stats
        });
    } catch (error) {
        console.error('Get deposit requests error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch deposit requests'
        });
    }
});

/**
 * @route   POST /api/v1/admin/deposits/:id/approve
 * @desc    Approve a deposit request and credit user account
 * @access  Admin
 */
router.post('/:id/approve', [
    adminAuth,
    body('admin_notes').optional().isString()
], async (req, res) => {
    try {
        const { id } = req.params;
        const { admin_notes } = req.body;
        const adminId = req.user.user_id || req.user.id;

        // Find deposit request
        const request = await DepositRequest.findOne({
            where: { id },
            include: [{
                model: User,
                as: 'user',
                attributes: ['id', 'username', 'email', 'balance']
            }]
        });

        if (!request) {
            return res.status(404).json({
                success: false,
                message: 'Deposit request not found'
            });
        }

        if (request.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: `Cannot approve request with status: ${request.status}`
            });
        }

        // Update user balance
        const user = await User.findByPk(request.user_id);
        const newBalance = parseFloat(user.balance) + parseFloat(request.amount);
        
        await user.update({
            balance: newBalance
        });

        // Update deposit request
        await request.update({
            status: 'approved',
            admin_notes,
            approved_by: adminId,
            approved_at: new Date()
        });

        // Create transaction record
        await Transaction.create({
            user_id: request.user_id,
            type: 'deposit',
            amount: request.amount,
            currency: request.currency,
            status: 'completed',
            description: `Manual deposit approved - TxID: ${request.transaction_id}`,
            fee: 0
        });

        // Create audit log
        await AuditLog.create({
            admin_id: adminId,
            action: 'approve_deposit',
            target_type: 'deposit_request',
            target_id: request.id,
            details: {
                user_id: request.user_id,
                amount: request.amount,
                currency: request.currency,
                transaction_id: request.transaction_id,
                old_balance: user.balance,
                new_balance: newBalance
            }
        });

        res.json({
            success: true,
            message: 'Deposit approved successfully',
            data: {
                request_id: request.id,
                amount: request.amount,
                new_balance: newBalance
            }
        });
    } catch (error) {
        console.error('Approve deposit error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to approve deposit',
            error: error.message
        });
    }
});

/**
 * @route   POST /api/v1/admin/deposits/:id/reject
 * @desc    Reject a deposit request
 * @access  Admin
 */
router.post('/:id/reject', [
    adminAuth,
    body('rejection_reason').notEmpty().withMessage('Rejection reason is required')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const { id } = req.params;
        const { rejection_reason } = req.body;
        const adminId = req.user.user_id || req.user.id;

        // Find deposit request
        const request = await DepositRequest.findOne({
            where: { id },
            include: [{
                model: User,
                as: 'user'
            }]
        });

        if (!request) {
            return res.status(404).json({
                success: false,
                message: 'Deposit request not found'
            });
        }

        if (request.status !== 'pending') {
            return res.status(400).json({
                success: false,
                message: `Cannot reject request with status: ${request.status}`
            });
        }

        // Update deposit request
        await request.update({
            status: 'rejected',
            rejection_reason,
            approved_by: adminId,
            approved_at: new Date()
        });

        // Create audit log
        await AuditLog.create({
            admin_id: adminId,
            action: 'reject_deposit',
            target_type: 'deposit_request',
            target_id: request.id,
            details: {
                user_id: request.user_id,
                amount: request.amount,
                currency: request.currency,
                transaction_id: request.transaction_id,
                rejection_reason
            }
        });

        res.json({
            success: true,
            message: 'Deposit rejected successfully'
        });
    } catch (error) {
        console.error('Reject deposit error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to reject deposit',
            error: error.message
        });
    }
});

module.exports = router;
