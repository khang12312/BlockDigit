const express = require('express');
const router = express.Router();
const db = require('../models');
const { User, UserMining } = db;
const { adminAuth } = require('../middleware/auth');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { transformUserForFrontend } = require('../utils/transformers');

// @route   POST /api/v1/admin/login
// @desc    Admin login
// @access  Public
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: 'Please provide email and password'
            });
        }

        const user = await User.findOne({ where: { email: email.toLowerCase() } });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid admin credentials'
            });
        }

        const adminRoles = ['super_admin', 'payout_admin', 'report_admin', 'notification_admin'];
        if (!adminRoles.includes(user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Access denied. Admin privileges required.'
            });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password_hash);
        if (!isPasswordValid) {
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
            { expiresIn: '24h' }
        );

        res.json({
            success: true,
            message: 'Admin login successful',
            data: {
                token,
                user: {
                    id: user.id,
                    email: user.email,
                    username: user.username,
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

// @route   GET /api/v1/admin/dashboard
// @desc    Get admin dashboard statistics
// @access  Admin
router.get('/dashboard', adminAuth, async (req, res) => {
    try {
        const totalUsers = await User.count();
        const activeUsers = await User.count({ where: { is_active: true } });
        const kycVerified = await User.count({ where: { kyc_status: 'approved' } });
        const activeMiners = await UserMining.count({ where: { status: 'active' } });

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
                    totalEarnings: 0,
                    totalInvestments: 0
                },
                recentUsers,
                paymentsStatus: { status: 'operational' }
            }
        });
    } catch (error) {
        console.error('Dashboard error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch dashboard data',
            error: error.message
        });
    }
});

// @route   GET /api/v1/admin/users
// @desc    Get all users with pagination
// @access  Admin
router.get('/users', adminAuth, async (req, res) => {
    try {
        const { page = 1, limit = 20, search, status, kycStatus } = req.query;
        const skip = (parseInt(page) - 1) * parseInt(limit);

        const query = {};
        if (status) query.is_active = status === 'active';
        if (kycStatus) query.kyc_status = kycStatus;

        const users = await User.findAll({
            where: query,
            offset: skip,
            limit: parseInt(limit),
            order: [['created_at', 'DESC']],
            attributes: { exclude: ['password_hash', 'encrypted_private_key'] }
        });

        const total = await User.count({ where: query });

        // Transform users to frontend format
        const transformedUsers = users.map(user => transformUserForFrontend(user));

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
        res.status(500).json({
            success: false,
            message: 'Failed to fetch users'
        });
    }
});

module.exports = router;
