/**
 * Manual Deposit Request Routes
 * User submits deposit with transaction ID for admin verification
 */

const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { auth } = require('../middleware/auth');
const db = require('../models/sequelize');

const { User, Transaction } = db;

// Create DepositRequest model if it doesn't exist
const DepositRequest = db.sequelize.define('DepositRequest', {
    id: {
        type: db.Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    user_id: {
        type: db.Sequelize.INTEGER,
        allowNull: false,
        references: {
            model: 'users',
            key: 'id'
        }
    },
    amount: {
        type: db.Sequelize.DECIMAL(20, 8),
        allowNull: false
    },
    currency: {
        type: db.Sequelize.STRING(10),
        allowNull: false,
        defaultValue: 'USDT'
    },
    network: {
        type: db.Sequelize.STRING(50),
        allowNull: false,
        defaultValue: 'TRC20'
    },
    transaction_id: {
        type: db.Sequelize.STRING(255),
        allowNull: false
    },
    admin_wallet_address: {
        type: db.Sequelize.STRING(255),
        allowNull: true
    },
    status: {
        type: db.Sequelize.ENUM('pending', 'approved', 'rejected'),
        defaultValue: 'pending'
    },
    admin_notes: {
        type: db.Sequelize.TEXT,
        allowNull: true
    },
    rejection_reason: {
        type: db.Sequelize.TEXT,
        allowNull: true
    },
    approved_by: {
        type: db.Sequelize.INTEGER,
        allowNull: true
    },
    approved_at: {
        type: db.Sequelize.DATE,
        allowNull: true
    }
}, {
    tableName: 'deposit_requests',
    timestamps: true,
    underscored: true
});

// Add to db object
db.DepositRequest = DepositRequest;

// Define associations
DepositRequest.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
User.hasMany(DepositRequest, { foreignKey: 'user_id', as: 'depositRequests' });

/**
 * @route   POST /api/v1/deposits/request
 * @desc    Submit a manual deposit request with transaction ID
 * @access  Private (User)
 */
router.post('/request', [
    auth,
    body('amount').isFloat({ min: 1 }).withMessage('Amount must be at least $1'),
    body('currency').notEmpty().withMessage('Currency is required'),
    body('network').notEmpty().withMessage('Network is required'),
    body('transaction_id').notEmpty().withMessage('Transaction ID is required'),
    body('admin_wallet_address').notEmpty().withMessage('Admin wallet address is required')
], async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ 
                success: false,
                errors: errors.array() 
            });
        }

        const { amount, currency, network, transaction_id, admin_wallet_address } = req.body;
        const userId = req.user.user_id || req.user.id;

        // Check for duplicate transaction ID
        const existingDeposit = await DepositRequest.findOne({
            where: { transaction_id }
        });

        if (existingDeposit) {
            return res.status(400).json({ 
                success: false,
                message: 'This transaction ID has already been submitted' 
            });
        }

        // Create deposit request
        const depositRequest = await DepositRequest.create({
            user_id: userId,
            amount,
            currency,
            network,
            transaction_id,
            admin_wallet_address,
            status: 'pending'
        });

        res.status(201).json({
            success: true,
            message: 'Deposit request submitted successfully! Awaiting admin verification.',
            data: {
                id: depositRequest.id,
                amount,
                currency,
                network,
                transaction_id,
                status: 'pending'
            }
        });
    } catch (error) {
        console.error('Submit deposit error:', error);
        res.status(500).json({ 
            success: false,
            message: 'Failed to submit deposit request',
            error: error.message 
        });
    }
});

/**
 * @route   GET /api/v1/deposits/my-requests
 * @desc    Get user's deposit requests
 * @access  Private (User)
 */
router.get('/my-requests', auth, async (req, res) => {
    try {
        const userId = req.user.user_id || req.user.id;

        const requests = await DepositRequest.findAll({
            where: { user_id: userId },
            order: [['created_at', 'DESC']],
            limit: 50
        });

        res.json({
            success: true,
            data: requests
        });
    } catch (error) {
        console.error('Get deposit requests error:', error);
        res.status(500).json({ 
            success: false,
            message: 'Failed to fetch deposit requests' 
        });
    }
});

module.exports = router;
