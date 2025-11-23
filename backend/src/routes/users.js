const express = require('express');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const { auth, kycRequired } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');
const db = require('../models');
const { User } = db;
const { transformUserForFrontend } = require('../utils/transformers');
const storageService = require('../services/storageService');

const router = express.Router();

// Configure multer for profile picture upload
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only JPEG, PNG, JPG, and WEBP are allowed.'));
        }
    }
});

// @route   GET /api/v1/users/profile
// @desc    Get user profile
// @access  Private
router.get('/profile', auth, async (req, res) => {
    try {
        const user = await User.findByPk(req.user.user_id);

        const userResponse = transformUserForFrontend(user);

        res.json({
            success: true,
            data: { user: userResponse }
        });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   PUT /api/v1/users/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', auth, [
    body('firstName').optional().trim().isLength({ min: 1, max: 100 }).withMessage('First name must be between 1 and 100 characters'),
    body('lastName').optional().trim().isLength({ min: 1, max: 100 }).withMessage('Last name must be between 1 and 100 characters'),
    body('username').optional().trim().isLength({ min: 3, max: 50 }).withMessage('Username must be between 3 and 50 characters'),
    body('phoneNumber').optional().matches(/^\+?[1-9]\d{1,14}$/).withMessage('Invalid phone number format'),
    body('country').optional().trim().isLength({ max: 100 }).withMessage('Country name is too long'),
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

        const allowedUpdates = ['firstName', 'lastName', 'username', 'phoneNumber', 'country'];
        const updates = {};
        
        // Map camelCase to snake_case for database
        const fieldMapping = {
            firstName: 'first_name',
            lastName: 'last_name',
            username: 'username',
            phoneNumber: 'phone',
            country: 'country'
        };
        
        Object.keys(req.body).forEach(key => {
            if (allowedUpdates.includes(key)) {
                const dbField = fieldMapping[key] || key;
                updates[dbField] = req.body[key];
            }
        });

        const user = await User.findByPk(req.user.user_id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Check if username is being changed and if it's already taken
        if (updates.username && updates.username !== user.username) {
            const existingUser = await User.findOne({ where: { username: updates.username } });
            if (existingUser) {
                return res.status(400).json({
                    success: false,
                    message: 'Username is already taken'
                });
            }
        }

        await user.update(updates);
        const userResponse = transformUserForFrontend(user);

        res.json({
            success: true,
            message: 'Profile updated successfully',
            data: { user: userResponse }
        });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   POST /api/v1/users/profile/picture
// @desc    Upload profile picture
// @access  Private
router.post('/profile/picture', auth, upload.single('picture'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No file uploaded'
            });
        }

        const user = await User.findByPk(req.user.user_id);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Upload profile picture
        const result = await storageService.uploadFile(req.file, 'profile', user.id);
        
        if (!result.success) {
            return res.status(500).json({
                success: false,
                message: 'Failed to upload profile picture',
                error: result.error
            });
        }

        // Update user profile picture URL
        // Note: You may need to add profile_picture_url field to User model
        const profilePictureUrl = result.url;
        await user.update({ profile_picture_url: profilePictureUrl });

        const userResponse = transformUserForFrontend(user);

        res.json({
            success: true,
            message: 'Profile picture uploaded successfully',
            data: { 
                user: userResponse,
                profilePictureUrl 
            }
        });
    } catch (error) {
        console.error('Upload profile picture error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to upload profile picture',
            error: error.message
        });
    }
});

// @route   PUT /api/v1/users/profile/password
// @desc    Change user password
// @access  Private
router.put('/profile/password', auth, [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters long')
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage('New password must contain at least one uppercase letter, one lowercase letter, and one number'),
    body('confirmPassword').custom((value, { req }) => {
        if (value !== req.body.newPassword) {
            throw new Error('Password confirmation does not match');
        }
        return true;
    })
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

        const { currentPassword, newPassword } = req.body;
        const user = await User.findByPk(req.user.user_id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Verify current password
        const isPasswordValid = await bcrypt.compare(currentPassword, user.password_hash);
        if (!isPasswordValid) {
            return res.status(400).json({
                success: false,
                message: 'Current password is incorrect'
            });
        }

        // Update password (will be hashed by User model's beforeUpdate hook)
        await user.update({ password_hash: newPassword });

        res.json({
            success: true,
            message: 'Password changed successfully'
        });
    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to change password',
            error: error.message
        });
    }
});

// @route   GET /api/v1/users/by/:identifier
// @desc    Get user by username or ID (public info)
// @access  Public
router.get('/by/:identifier', async (req, res) => {
    try {
        const { identifier } = req.params;
        const { Op } = require('sequelize');
        
        // Try to find by ID first, then by username
        const user = await User.findOne({
            where: {
                [Op.or]: [
                    { id: identifier },
                    { username: identifier },
                    { referral_code: identifier }
                ]
            },
            attributes: { 
                exclude: ['password_hash', 'failed_login_attempts', 'locked_until', 'email'] 
            }
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const userResponse = transformUserForFrontend(user);
        
        // Only return public info
        const publicInfo = {
            id: userResponse.id,
            username: userResponse.username,
            firstName: userResponse.firstName,
            lastName: userResponse.lastName,
            fullName: userResponse.fullName,
            profilePictureUrl: userResponse.profilePictureUrl || userResponse.profile_picture_url,
            referralCode: userResponse.referralCode || userResponse.myReferralCode,
            kycStatus: userResponse.kycStatus,
            kycLevel: userResponse.kycLevel,
            isActive: userResponse.isActive,
            isVerified: userResponse.isVerified,
            createdAt: userResponse.createdAt
        };

        res.json({
            success: true,
            data: { user: publicInfo }
        });
    } catch (error) {
        console.error('Get user by identifier error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

module.exports = router;




