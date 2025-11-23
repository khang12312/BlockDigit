/**
 * Admin Withdrawal Management Routes
 * Admin endpoints for reviewing and processing withdrawal requests
 */

const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { auth, adminAuth } = require('../../middleware/auth');
const db = require('../../models/sequelize');
const { Op } = require('sequelize');

const { User, WithdrawalRequest, Transaction, AuditLog } = db;

/**
 * @route   GET /api/v1/admin/withdrawal-management
 * @desc    Get all withdrawal requests (with filters)
 * @access  Private (Admin)
 */
router.get('/', adminAuth, async (req, res) => {
  try {
    const { 
      status, 
      user_id, 
      limit = 50, 
      offset = 0,
      sort_by = 'created_at',
      sort_order = 'DESC',
      search
    } = req.query;

    const whereClause = {};
    
    if (status) {
      whereClause.status = status;
    }
    
    if (user_id) {
      whereClause.user_id = user_id;
    }

    // Search by wallet address or user email/username
    const includeUser = {
      model: User,
      as: 'user',
      attributes: ['id', 'username', 'email', 'first_name', 'last_name', 'kyc_status']
    };

    if (search) {
      includeUser.where = {
        [Op.or]: [
          { username: { [Op.like]: `%${search}%` } },
          { email: { [Op.like]: `%${search}%` } }
        ]
      };
    }

    const requests = await WithdrawalRequest.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [[sort_by, sort_order]],
      include: [
        includeUser,
        {
          model: User,
          as: 'reviewer',
          attributes: ['id', 'username', 'email'],
          required: false
        }
      ]
    });

    // Get summary statistics
    const stats = await WithdrawalRequest.findAll({
      attributes: [
        'status',
        [db.sequelize.fn('COUNT', db.sequelize.col('id')), 'count'],
        [db.sequelize.fn('SUM', db.sequelize.col('amount')), 'total_amount']
      ],
      group: ['status'],
      raw: true
    });

    const summary = {
      pending: { count: 0, amount: 0 },
      approved: { count: 0, amount: 0 },
      completed: { count: 0, amount: 0 },
      rejected: { count: 0, amount: 0 }
    };

    stats.forEach(stat => {
      if (summary[stat.status]) {
        summary[stat.status] = {
          count: parseInt(stat.count),
          amount: parseFloat(stat.total_amount || 0)
        };
      }
    });

    res.json({
      success: true,
      data: requests.rows,
      pagination: {
        total: requests.count,
        limit: parseInt(limit),
        offset: parseInt(offset),
        pages: Math.ceil(requests.count / parseInt(limit))
      },
      summary
    });

  } catch (error) {
    console.error('Admin get withdrawals error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch withdrawal requests',
      details: error.message 
    });
  }
});

/**
 * @route   GET /api/v1/admin/withdrawal-management/pending
 * @desc    Get pending withdrawal requests
 * @access  Private (Admin)
 */
router.get('/pending', adminAuth, async (req, res) => {
  try {
    const requests = await WithdrawalRequest.findAll({
      where: { status: 'pending' },
      order: [['created_at', 'ASC']],
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'email', 'first_name', 'last_name', 'kyc_status', 'balance']
        }
      ]
    });

    res.json({
      success: true,
      data: requests,
      count: requests.length
    });

  } catch (error) {
    console.error('Admin get pending withdrawals error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch pending withdrawals',
      details: error.message 
    });
  }
});

/**
 * @route   GET /api/v1/admin/withdrawal-management/:id
 * @desc    Get specific withdrawal request details
 * @access  Private (Admin)
 */
router.get('/:id', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const request = await WithdrawalRequest.findByPk(id, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'email', 'first_name', 'last_name', 'kyc_status', 'balance', 'created_at']
        },
        {
          model: User,
          as: 'reviewer',
          attributes: ['id', 'username', 'email'],
          required: false
        }
      ]
    });

    if (!request) {
      return res.status(404).json({ error: 'Withdrawal request not found' });
    }

    // Get user's withdrawal history
    const userHistory = await WithdrawalRequest.findAll({
      where: { 
        user_id: request.user_id,
        id: { [Op.ne]: id }
      },
      limit: 10,
      order: [['created_at', 'DESC']],
      attributes: ['id', 'amount', 'currency', 'status', 'created_at']
    });

    res.json({
      success: true,
      data: {
        request,
        user_history: userHistory
      }
    });

  } catch (error) {
    console.error('Admin get withdrawal error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch withdrawal request',
      details: error.message 
    });
  }
});

/**
 * @route   PUT /api/v1/admin/withdrawal-management/:id/approve
 * @desc    Approve a withdrawal request
 * @access  Private (Admin)
 */
router.put('/:id/approve', [
  adminAuth,
  body('admin_notes').optional().isString()
], async (req, res) => {
  try {
    const { id } = req.params;
    const { admin_notes } = req.body;
    const adminId = req.user.id;

    const request = await WithdrawalRequest.findByPk(id, {
      include: [{ model: User, as: 'user' }]
    });

    if (!request) {
      return res.status(404).json({ error: 'Withdrawal request not found' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ 
        error: `Cannot approve request with status: ${request.status}` 
      });
    }

    // Update request status
    await request.update({
      status: 'approved',
      reviewed_by: adminId,
      reviewed_at: new Date(),
      notes: admin_notes || request.notes
    });

    // Update transaction
    await Transaction.update(
      { 
        status: 'approved',
        updated_at: new Date()
      },
      { 
        where: { 
          reference_id: request.id,
          reference_type: 'withdrawal_request'
        } 
      }
    );

    // Create audit log
    await AuditLog.create({
      admin_id: adminId,
      action: 'approve_withdrawal',
      target_type: 'withdrawal_request',
      target_id: request.id,
      details: {
        user_id: request.user_id,
        amount: request.amount,
        currency: request.currency,
        wallet_address: request.wallet_address,
        admin_notes
      }
    });

    res.json({
      success: true,
      message: 'Withdrawal request approved successfully',
      data: request
    });

  } catch (error) {
    console.error('Admin approve withdrawal error:', error);
    res.status(500).json({ 
      error: 'Failed to approve withdrawal request',
      details: error.message 
    });
  }
});

/**
 * @route   POST /api/v1/admin/withdrawal-management/:id/complete
 * @desc    Complete a withdrawal (execute blockchain transaction)
 * @access  Private (Admin)
 */
router.post('/:id/complete', [
  adminAuth,
  body('tx_hash').notEmpty().withMessage('Transaction hash is required'),
  body('admin_notes').optional().isString()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { tx_hash, admin_notes } = req.body;
    const adminId = req.user.id;

    const request = await WithdrawalRequest.findByPk(id, {
      include: [{ model: User, as: 'user' }]
    });

    if (!request) {
      return res.status(404).json({ error: 'Withdrawal request not found' });
    }

    if (request.status !== 'approved' && request.status !== 'pending') {
      return res.status(400).json({ 
        error: `Cannot complete request with status: ${request.status}` 
      });
    }

    // Update request status
    await request.update({
      status: 'completed',
      tx_hash: tx_hash,
      processed_at: new Date(),
      reviewed_by: adminId,
      reviewed_at: request.reviewed_at || new Date(),
      notes: admin_notes || request.notes
    });

    // Update transaction
    await Transaction.update(
      { 
        status: 'completed',
        tx_hash: tx_hash,
        updated_at: new Date()
      },
      { 
        where: { 
          reference_id: request.id,
          reference_type: 'withdrawal_request'
        } 
      }
    );

    // Create audit log
    await AuditLog.create({
      admin_id: adminId,
      action: 'complete_withdrawal',
      target_type: 'withdrawal_request',
      target_id: request.id,
      details: {
        user_id: request.user_id,
        amount: request.amount,
        currency: request.currency,
        wallet_address: request.wallet_address,
        tx_hash,
        admin_notes
      }
    });

    // TODO: Send email notification to user

    res.json({
      success: true,
      message: 'Withdrawal completed successfully',
      data: {
        request_id: request.id,
        tx_hash: tx_hash,
        amount: request.amount,
        currency: request.currency,
        wallet_address: request.wallet_address,
        status: request.status
      }
    });

  } catch (error) {
    console.error('Admin complete withdrawal error:', error);
    res.status(500).json({ 
      error: 'Failed to complete withdrawal',
      details: error.message 
    });
  }
});

/**
 * @route   PUT /api/v1/admin/withdrawal-management/:id/reject
 * @desc    Reject a withdrawal request
 * @access  Private (Admin)
 */
router.put('/:id/reject', [
  adminAuth,
  body('rejection_reason').notEmpty().withMessage('Rejection reason is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { rejection_reason } = req.body;
    const adminId = req.user.id;

    const request = await WithdrawalRequest.findByPk(id, {
      include: [{ model: User, as: 'user' }]
    });

    if (!request) {
      return res.status(404).json({ error: 'Withdrawal request not found' });
    }

    if (request.status !== 'pending' && request.status !== 'approved') {
      return res.status(400).json({ 
        error: `Cannot reject request with status: ${request.status}` 
      });
    }

    // Refund amount to user
    const user = await User.findByPk(request.user_id);
    await user.update({
      balance: parseFloat(user.balance) + parseFloat(request.amount)
    });

    // Update request status
    await request.update({
      status: 'rejected',
      failure_reason: rejection_reason,
      reviewed_by: adminId,
      reviewed_at: new Date()
    });

    // Update transaction
    await Transaction.update(
      { 
        status: 'rejected',
        updated_at: new Date()
      },
      { 
        where: { 
          reference_id: request.id,
          reference_type: 'withdrawal_request'
        } 
      }
    );

    // Create audit log
    await AuditLog.create({
      admin_id: adminId,
      action: 'reject_withdrawal',
      target_type: 'withdrawal_request',
      target_id: request.id,
      details: {
        user_id: request.user_id,
        amount: request.amount,
        currency: request.currency,
        rejection_reason,
        refunded: true
      }
    });

    // TODO: Send email notification to user

    res.json({
      success: true,
      message: 'Withdrawal request rejected and amount refunded',
      data: {
        request_id: request.id,
        refunded_amount: request.amount,
        rejection_reason
      }
    });

  } catch (error) {
    console.error('Admin reject withdrawal error:', error);
    res.status(500).json({ 
      error: 'Failed to reject withdrawal request',
      details: error.message 
    });
  }
});

/**
 * @route   GET /api/v1/admin/withdrawal-management/stats/dashboard
 * @desc    Get withdrawal statistics for admin dashboard
 * @access  Private (Admin)
 */
router.get('/stats/dashboard', adminAuth, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Overall stats
    const totalStats = await WithdrawalRequest.findAll({
      attributes: [
        'status',
        [db.sequelize.fn('COUNT', db.sequelize.col('id')), 'count'],
        [db.sequelize.fn('SUM', db.sequelize.col('amount')), 'total_amount']
      ],
      group: ['status'],
      raw: true
    });

    // Today's stats
    const todayStats = await WithdrawalRequest.findAll({
      where: {
        created_at: { [Op.gte]: today }
      },
      attributes: [
        [db.sequelize.fn('COUNT', db.sequelize.col('id')), 'count'],
        [db.sequelize.fn('SUM', db.sequelize.col('amount')), 'total_amount']
      ],
      raw: true
    });

    // Pending count
    const pendingCount = await WithdrawalRequest.count({
      where: { status: 'pending' }
    });

    const summary = {
      total: {},
      today: {
        count: todayStats[0]?.count || 0,
        amount: parseFloat(todayStats[0]?.total_amount || 0)
      },
      pending_count: pendingCount
    };

    totalStats.forEach(stat => {
      summary.total[stat.status] = {
        count: parseInt(stat.count),
        amount: parseFloat(stat.total_amount || 0)
      };
    });

    res.json({
      success: true,
      data: summary
    });

  } catch (error) {
    console.error('Admin withdrawal stats error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch withdrawal statistics',
      details: error.message 
    });
  }
});

module.exports = router;
