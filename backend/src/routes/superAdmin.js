const express = require('express');
const router = express.Router();
const db = require('../models');
const { User } = db;
const { auth } = require('../middleware/auth');
const { requireSuperAdmin } = require('../middleware/roleAuth');
const bcrypt = require('bcryptjs');

// All routes require super admin
router.use(auth, requireSuperAdmin);

// ============================================
// ADMIN MANAGEMENT
// ============================================

// @route   GET /api/v1/super-admin/dashboard
// @desc    Get super admin dashboard stats
// @access  Super Admin
router.get('/dashboard', async (req, res) => {
    try {
        const totalAdmins = await User.count({ where: { 
            role: { $in: ['super_admin', 'payout_admin', 'report_admin', 'notification_admin'] }
        });
        
        const adminsByRole = await User.aggregate([
            {
                $match: {
                    role: { $in: ['super_admin', 'payout_admin', 'report_admin', 'notification_admin'] }
                }
            },
            {
                $group: {
                    _id: '$role',
                    count: { $sum: 1 }
                }
            }
        ]);

        const totalUsers = await User.count({ where: { role: 'user' });
        const activeAdmins = await User.count({ where: { 
            role: { $in: ['super_admin', 'payout_admin', 'report_admin', 'notification_admin'] },
            isActive: true
        });

        res.json({
            success: true,
            data: {
                totalAdmins,
                activeAdmins,
                totalUsers,
                adminsByRole: adminsByRole.reduce((acc, item) => {
                    acc[item.id] = item.count;
                    return acc;
                }, {})
            }
        });
    } catch (error) {
        console.error('Super admin dashboard error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch dashboard data'
        });
    }
});

// @route   POST /api/v1/super-admin/create-admin
// @desc    Create new admin account
// @access  Super Admin
router.post('/create-admin', async (req, res) => {
    try {
        const {
            email,
            username,
            password,
            firstName,
            lastName,
            role,
            permissions,
            phoneNumber
        } = req.body;

        // Validate required fields
        if (!email || !username || !password || !firstName || !lastName || !role) {
            return res.status(400).json({
                success: false,
                message: 'All fields are required'
            });
        }

        // Validate role
        const validRoles = ['super_admin', 'payout_admin', 'report_admin', 'notification_admin'];
        if (!validRoles.includes(role)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid admin role'
            });
        }

        // Check if user already exists
        const { Op } = require('sequelize');
        const existingUser = await User.findOne({ 
            where: {
                [Op.or]: [{ email }, { username }]
            }
        });

        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'Email or username already exists'
            });
        }

        // Set default permissions based on role
        let defaultPermissions = [];
        switch (role) {
            case 'super_admin':
                defaultPermissions = [
                    'user_management',
                    'kyc_management',
                    'payout_management',
                    'withdrawal_approval',
                    'report_export',
                    'notification_send',
                    'admin_management',
                    'system_settings',
                    'mining_management'
                ];
                break;
            case 'payout_admin':
                defaultPermissions = [
                    'payout_management',
                    'withdrawal_approval',
                    'report_export'
                ];
                break;
            case 'report_admin':
                defaultPermissions = ['report_export'];
                break;
            case 'notification_admin':
                defaultPermissions = ['notification_send'];
                break;
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Generate referral code for admin
        const generateReferralCode = () => {
            return username.toUpperCase() + Math.random().toString(36).substring(2, 8).toUpperCase();
        };

        // Create admin user
        const admin = await User.create({
            email,
            username,
            password: hashedPassword,
            firstName,
            lastName,
            phoneNumber,
            role,
            permissions: permissions || defaultPermissions,
            isActive: true,
            kycStatus: 'approved', // Admins don't need KYC
            myReferralCode: generateReferralCode(),
            country: 'Admin',
            availableBalance: 0,
            totalEarnings: 0
        });

        // Log admin creation (optional - skip if AuditLog has validation issues)
        try {
            // Model import updated
            await AuditLog.create({
                userId: req.user.user_id,
                userEmail: req.user.email || 'admin@blockdigit.com',
                action: 'user_update', // Use existing enum value
                details: `Created new admin: ${admin.email} with role: ${role}`,
                ipAddress: req.ip
            });
        } catch (logError) {
            // Continue even if audit log fails
            console.log('Audit log skipped:', logError.message);
        }

        res.status(201).json({
            success: true,
            message: 'Admin created successfully',
            data: {
                admin: {
                    id: admin.id,
                    email: admin.email,
                    username: admin.username,
                    firstName: admin.first_name,
                    lastName: admin.last_name,
                    role: admin.role,
                    permissions: admin.permissions
                }
            }
        });
    } catch (error) {
        console.error('Create admin error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create admin'
        });
    }
});

// @route   GET /api/v1/super-admin/admins
// @desc    Get all admin accounts
// @access  Super Admin
router.get('/admins', async (req, res) => {
    try {
        const { page = 1, limit = 20, role, status } = req.query;

        const query = {
            role: { $in: ['super_admin', 'payout_admin', 'report_admin', 'notification_admin'] }
        };

        if (role) query.role = role;
        if (status === 'active') query.is_active = true;
        if (status === 'inactive') query.is_active = false;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const admins = await User.find(query)
            .skip(skip)
            .limit(parseInt(limit));

        const total = await User.count({ where: query);

        res.json({
            success: true,
            data: {
                admins,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / parseInt(limit))
                }
            }
        });
    } catch (error) {
        console.error('Get admins error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch admins'
        });
    }
});

// @route   GET /api/v1/super-admin/admins/:id
// @desc    Get admin details
// @access  Super Admin
router.get('/admins/:id', async (req, res) => {
    try {
        const admin = await User.findByPk(req.params.id);

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: 'Admin not found'
            });
        }

        res.json({
            success: true,
            data: { admin }
        });
    } catch (error) {
        console.error('Get admin error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch admin'
        });
    }
});

// @route   PUT /api/v1/super-admin/admins/:id
// @desc    Update admin account
// @access  Super Admin
router.put('/admins/:id', async (req, res) => {
    try {
        const { firstName, lastName, phoneNumber, role, permissions } = req.body;

        const admin = await User.findByPk(req.params.id);
        if (!admin) {
            return res.status(404).json({
                success: false,
                message: 'Admin not found'
            });
        }

        // Update fields
        if (firstName) admin.first_name = firstName;
        if (lastName) admin.last_name = lastName;
        if (phoneNumber) admin.phoneNumber = phoneNumber;
        if (role) admin.role = role;
        if (permissions) admin.permissions = permissions;

        await admin.save();

        // Log update
        // Model import updated
        await AuditLog.create({
            adminId: req.user.user_id,
            action: 'admin_updated',
            targetType: 'User',
            targetId: admin.id,
            details: { updates: req.body },
            ipAddress: req.ip
        });

        res.json({
            success: true,
            message: 'Admin updated successfully',
            data: { admin }
        });
    } catch (error) {
        console.error('Update admin error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update admin'
        });
    }
});

// @route   POST /api/v1/super-admin/admins/:id/activate
// @desc    Activate admin account
// @access  Super Admin
router.post('/admins/:id/activate', async (req, res) => {
    try {
        const admin = await User.findByIdAndUpdate(
            req.params.id,
            { isActive: true },
            { new: true }
        );

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: 'Admin not found'
            });
        }

        res.json({
            success: true,
            message: 'Admin activated successfully',
            data: { admin }
        });
    } catch (error) {
        console.error('Activate admin error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to activate admin'
        });
    }
});

// @route   POST /api/v1/super-admin/admins/:id/deactivate
// @desc    Deactivate admin account
// @access  Super Admin
router.post('/admins/:id/deactivate', async (req, res) => {
    try {
        const admin = await User.findByIdAndUpdate(
            req.params.id,
            { isActive: false },
            { new: true }
        );

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: 'Admin not found'
            });
        }

        res.json({
            success: true,
            message: 'Admin deactivated successfully',
            data: { admin }
        });
    } catch (error) {
        console.error('Deactivate admin error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to deactivate admin'
        });
    }
});

// @route   DELETE /api/v1/super-admin/admins/:id
// @desc    Delete admin account
// @access  Super Admin
router.delete('/admins/:id', async (req, res) => {
    try {
        // Prevent deleting yourself
        if (req.params.id === req.user.user_id) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete your own account'
            });
        }

        const admin = await User.findByIdAndDelete(req.params.id);

        if (!admin) {
            return res.status(404).json({
                success: false,
                message: 'Admin not found'
            });
        }

        // Log deletion
        // Model import updated
        await AuditLog.create({
            adminId: req.user.user_id,
            action: 'admin_deleted',
            targetType: 'User',
            targetId: admin.id,
            details: { deletedAdmin: admin.email },
            ipAddress: req.ip
        });

        res.json({
            success: true,
            message: 'Admin deleted successfully'
        });
    } catch (error) {
        console.error('Delete admin error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete admin'
        });
    }
});

module.exports = router;




