/**
 * Withdrawal Request Routes
 * User-facing endpoints for withdrawal requests
 */

const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { auth } = require('../middleware/auth');
const db = require('../models/sequelize');
const { Op } = require('sequelize');
const { transformWithdrawalForFrontend } = require('../utils/transformers');

const { User, WithdrawalRequest, Transaction } = db;

/**
 * @route   POST /api/v1/withdrawals/request
 * @desc    Submit a withdrawal request
 * @access  Private (User)
 */
router.post('/request', [
  auth,
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
  body('currency').notEmpty().withMessage('Currency is required'),
  body('wallet_address').notEmpty().withMessage('Wallet address is required'),
  body('network').notEmpty().withMessage('Network is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { amount, currency, wallet_address, network } = req.body;
    const userId = req.user.user_id || req.user.id || req.user.userId;

    // Get user
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Validate user balance
    if (parseFloat(user.balance) < parseFloat(amount)) {
      return res.status(400).json({ 
        error: 'Insufficient balance',
        available: user.balance,
        requested: amount
      });
    }

    // Check minimum withdrawal amount (example: $10)
    const minWithdrawal = 10;
    if (parseFloat(amount) < minWithdrawal) {
      return res.status(400).json({ 
        error: `Minimum withdrawal amount is $${minWithdrawal}` 
      });
    }

    // Check for pending withdrawal requests
    const pendingRequests = await WithdrawalRequest.count({
      where: {
        user_id: userId,
        status: 'pending'
      }
    });

    if (pendingRequests >= 3) {
      return res.status(400).json({ 
        error: 'You have reached the maximum number of pending withdrawal requests (3)' 
      });
    }

    // Calculate fee (example: 2% or minimum $1)
    const feePercentage = 0.02;
    const minFee = 1;
    const calculatedFee = Math.max(parseFloat(amount) * feePercentage, minFee);
    const netAmount = parseFloat(amount) - calculatedFee;

    // Create withdrawal request
    const withdrawalRequest = await WithdrawalRequest.create({
      user_id: userId,
      amount: amount,
      currency: currency,
      wallet_address: wallet_address,
      network: network,
      status: 'pending',
      fee: calculatedFee
    });

    // Update user balance (move to pending)
    await user.update({
      balance: parseFloat(user.balance) - parseFloat(amount)
    });

    // Create transaction record
    await Transaction.create({
      user_id: userId,
      type: 'withdrawal_request',
      amount: amount,
      currency: currency,
      status: 'pending',
      description: `Withdrawal request to ${wallet_address}`,
      reference_id: withdrawalRequest.id,
      reference_type: 'withdrawal_request'
    });

    res.status(201).json({
      success: true,
      message: 'Withdrawal request submitted successfully',
      data: {
        id: withdrawalRequest.id,
        amount: withdrawalRequest.amount,
        fee: withdrawalRequest.fee,
        net_amount: netAmount,
        currency: withdrawalRequest.currency,
        wallet_address: withdrawalRequest.wallet_address,
        network: withdrawalRequest.network,
        status: withdrawalRequest.status,
        created_at: withdrawalRequest.created_at
      }
    });

  } catch (error) {
    console.error('Withdrawal request error:', error);
    res.status(500).json({ 
      error: 'Failed to submit withdrawal request',
      details: error.message 
    });
  }
});

/**
 * @route   GET /api/v1/withdrawals/my-requests
 * @desc    Get user's withdrawal requests
 * @access  Private (User)
 */
router.get('/my-requests', auth, async (req, res) => {
  try {
    const userId = req.user.user_id || req.user.id || req.user.userId;
    const { status, limit = 20, offset = 0 } = req.query;

    const whereClause = { user_id: userId };
    if (status) {
      whereClause.status = status;
    }

    const requests = await WithdrawalRequest.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [['created_at', 'DESC']],
      include: [
        {
          model: User,
          as: 'reviewer',
          attributes: ['id', 'username', 'email'],
          required: false
        }
      ]
    });

    // Debug: Log raw data
    console.log('=== WITHDRAWAL DEBUG ===');
    console.log('Raw withdrawal data:', JSON.stringify(requests.rows.map(r => ({
      id: r.id,
      status: r.status,
      amount: r.amount,
      user_id: r.user_id
    })), null, 2));

    // Transform data for frontend
    const transformedRows = requests.rows.map(row => transformWithdrawalForFrontend(row));

    console.log('Transformed withdrawal data:', JSON.stringify(transformedRows.map(r => ({
      id: r.id,
      status: r.status,
      amount: r.amount,
      userId: r.userId
    })), null, 2));
    console.log('=== END DEBUG ===');

    res.json({
      success: true,
      data: transformedRows,
      pagination: {
        total: requests.count,
        limit: parseInt(limit),
        offset: parseInt(offset),
        pages: Math.ceil(requests.count / parseInt(limit))
      }
    });

  } catch (error) {
    console.error('Get withdrawal requests error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch withdrawal requests',
      details: error.message 
    });
  }
});

/**
 * @route   GET /api/v1/withdrawals/:id
 * @desc    Get specific withdrawal request details
 * @access  Private (User - own requests only)
 */
router.get('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.user_id || req.user.id || req.user.userId;

    const request = await WithdrawalRequest.findOne({
      where: { 
        id: id,
        user_id: userId 
      },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'email']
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

    res.json({
      success: true,
      data: request
    });

  } catch (error) {
    console.error('Get withdrawal request error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch withdrawal request',
      details: error.message 
    });
  }
});

/**
 * @route   DELETE /api/v1/withdrawals/:id/cancel
 * @desc    Cancel a pending withdrawal request
 * @access  Private (User - own requests only)
 */
router.delete('/:id/cancel', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.user_id || req.user.id || req.user.userId;

    const request = await WithdrawalRequest.findOne({
      where: { 
        id: id,
        user_id: userId,
        status: 'pending'
      }
    });

    if (!request) {
      return res.status(404).json({ 
        error: 'Withdrawal request not found or cannot be cancelled' 
      });
    }

    // Refund amount to user
    const user = await User.findByPk(userId);
    await user.update({
      balance: parseFloat(user.balance) + parseFloat(request.amount)
    });

    // Update request status
    await request.update({
      status: 'cancelled',
      notes: 'Cancelled by user'
    });

    // Update transaction
    await Transaction.update(
      { status: 'cancelled' },
      { 
        where: { 
          reference_id: request.id,
          reference_type: 'withdrawal_request'
        } 
      }
    );

    res.json({
      success: true,
      message: 'Withdrawal request cancelled successfully',
      refunded_amount: request.amount
    });

  } catch (error) {
    console.error('Cancel withdrawal error:', error);
    res.status(500).json({ 
      error: 'Failed to cancel withdrawal request',
      details: error.message 
    });
  }
});

/**
 * @route   GET /api/v1/withdrawals/stats
 * @desc    Get user's withdrawal statistics
 * @access  Private (User)
 */
router.get('/stats/summary', auth, async (req, res) => {
  try {
    const userId = req.user.user_id || req.user.id || req.user.userId;

    const stats = await WithdrawalRequest.findAll({
      where: { user_id: userId },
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
      rejected: { count: 0, amount: 0 },
      cancelled: { count: 0, amount: 0 }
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
      data: summary
    });

  } catch (error) {
    console.error('Get withdrawal stats error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch withdrawal statistics',
      details: error.message 
    });
  }
});

module.exports = router;
