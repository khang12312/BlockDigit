const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const db = require('../models');
const { User } = db;
const { auth } = require('../middleware/auth');
const { loginLimiter, registerLimiter, passwordResetLimiter } = require('../middleware/rateLimiter');
const { transformUserForFrontend } = require('../utils/transformers');

const router = express.Router();

// Validation rules
const registerValidation = [
    body('email').isEmail().normalizeEmail().withMessage('Please provide a valid email'),
    body('username').isLength({ min: 3, max: 30 }).matches(/^[a-zA-Z0-9_]+$/).withMessage('Username must be 3-30 characters and contain only letters, numbers, and underscores'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters long'),
    body('firstName').trim().isLength({ min: 1, max: 50 }).withMessage('First name is required and must be less than 50 characters'),
    body('lastName').trim().isLength({ min: 1, max: 50 }).withMessage('Last name is required and must be less than 50 characters'),
    body('phoneNumber').optional().matches(/^\+?[1-9]\d{1,14}$/).withMessage('Please provide a valid phone number'),
    body('referralCode').optional().isLength({ min: 8, max: 8 }).withMessage('Referral code must be 8 characters')
];

const loginValidation = [
    body('login').notEmpty().withMessage('Email or username is required'),
    body('password').notEmpty().withMessage('Password is required')
];

// Helper function to generate JWT tokens
const generateTokens = (userId) => {
    const accessToken = jwt.sign(
        { userId },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRATION || '24h' }
    );
    
    const refreshToken = jwt.sign(
        { userId },
        process.env.JWT_REFRESH_SECRET,
        { expiresIn: process.env.JWT_REFRESH_EXPIRATION || '7d' }
    );
    
    return { accessToken, refreshToken };
};

// @route   POST /api/v1/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', registerLimiter, [registerLimiter, registerValidation, async (req, res) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const {
            email,
            username,
            password,
            firstName,
            lastName,
            phoneNumber,
            referralCode,
            country
        } = req.body;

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
                message: existingUser.email === email ? 'Email already registered' : 'Username already taken'
            });
        }

        // Validate referral code if provided
        let referrer = null;
        if (referralCode) {
            referrer = await User.findOne({ where: { referral_code: referralCode } });
            if (!referrer) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid referral code'
                });
            }
        }

        // Generate unique referral code
        let myReferralCode;
        let isUnique = false;
        let attempts = 0;
        
        while (!isUnique && attempts < 10) {
            const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
            let code = '';
            for (let i = 0; i < 8; i++) {
                code += chars.charAt(Math.floor(Math.random() * chars.length));
            }
            
            const existingUser = await User.findOne({ where: { referral_code: code } });
            if (!existingUser) {
                myReferralCode = code;
                isUnique = true;
            } else {
                attempts++;
            }
        }
        
        if (!isUnique) {
            return res.status(500).json({
                success: false,
                message: 'Unable to generate unique referral code. Please try again.'
            });
        }

        // Create new user (not verified yet)
        // Note: Password will be hashed by User model's beforeCreate hook
        const userData = {
            email,
            username,
            password_hash: password, // Pass plain password, hook will hash it
            first_name: firstName,
            last_name: lastName,
            phone_number: phoneNumber,
            country,
            referred_by: referrer ? referrer.id : null, // Use referrer ID, not referral code
            referral_code: myReferralCode,
            email_verified: false,
            is_active: true,
            role: 'user',
            available_balance: 0,
            locked_balance: 0
        };

        const user = await User.create(userData);

        // Automatically create non-custodial wallet for new user
        try {
            const blockchainService = require('../services/blockchain');
            const CryptoUtils = require('../utils/cryptoUtils');
            const { UserWallet, WalletAddress } = db;

            if (blockchainService) {
                const walletResult = blockchainService.generateWallet();
                if (walletResult && walletResult.success) {
                    const encryptedPrivateKey = CryptoUtils.encrypt(walletResult.privateKey);
                    
                    // Create primary wallet for Ethereum network
                    await UserWallet.create({
                        user_id: user.id,
                        network: 'ethereum',
                        address: walletResult.address.toLowerCase(),
                        encrypted_private_key: encryptedPrivateKey,
                        is_primary: true
                    });

                    // Create WalletAddress entry
                    await WalletAddress.findOrCreate({
                        where: {
                            user_id: user.id,
                            network: 'ethereum',
                            token_type: 'native'
                        },
                        defaults: {
                            user_id: user.id,
                            network: 'ethereum',
                            address: walletResult.address.toLowerCase(),
                            token_type: 'native',
                            is_verified: true,
                            is_primary: true
                        }
                    });

                    console.log(`✅ Wallet created for new user: ${user.username} (${walletResult.address})`);
                } else {
                    console.warn(`⚠️  Failed to generate wallet for user: ${user.username}`);
                }
            } else {
                console.warn(`⚠️  Blockchain service not available, wallet will be created on first access`);
            }
        } catch (walletError) {
            // Don't fail registration if wallet creation fails - wallet will be created on first access
            console.error('Wallet creation error during registration:', walletError.message);
        }

        // Update referrer's referral count if applicable
        if (referrer) {
            await referrer.update({
                referral_count: referrer.referral_count + 1
            });
            
            // Create referral tree entry
            const ReferralTree = db.ReferralTree;
            if (ReferralTree) {
                await ReferralTree.create({
                    user_id: user.id,
                    referrer_id: referrer.id,
                    level: 1
                });
            }
        }

        // Auto-verify test users
        if (email.includes('testuser')) {
            await user.update({ email_verified: true });
            console.log(`✅ Test user ${username} auto-verified`);
        } else {
            // Send OTP for email verification
            const crypto = require('crypto');
            // Model import updated
            const emailService = require('../services/emailService');
            
            const otp = crypto.randomInt(100000, 999999).toString();
            
            const EmailVerification = db.EmailVerification;
            if (EmailVerification) {
                await EmailVerification.create({
                    email: email,
                    otp: otp,
                    purpose: 'registration',
                    expires_at: new Date(Date.now() + 10 * 60 * 1000)
                });
            }

            await emailService.sendEmail({
                to: email,
                subject: 'Verify Your Email - Block Digit Wallet',
                text: `Your email verification code is: ${otp}\n\nThis code will expire in 10 minutes.`,
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <h2 style="color: #4F46E5;">Verify Your Email - Block Digit Wallet</h2>
                        <p>Hi ${firstName},</p>
                        <p>Thank you for registering! Your verification code is:</p>
                        <div style="background-color: #f3f4f6; padding: 20px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 5px; margin: 20px 0;">
                            ${otp}
                        </div>
                        <p>This code will expire in <strong>10 minutes</strong>.</p>
                        <p style="color: #6b7280; font-size: 14px;">If you didn't request this, please ignore this email.</p>
                    </div>
                `
            });
        }

        res.status(201).json({
            success: true,
            message: email.includes('testuser') ? 'Registration successful! Test user auto-verified.' : 'Registration successful! Please check your email for verification code.',
            data: {
                email: user.email,
                requiresVerification: !email.includes('testuser')
            }
        });

    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error during registration'
        });
    }
}]);

// @route   POST /api/v1/auth/login
// @desc    Login user
// @access  Public
router.post('/login', loginLimiter, [loginLimiter, loginValidation, async (req, res) => {
    try {
        // Check for validation errors
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                message: 'Validation failed',
                errors: errors.array()
            });
        }

        const { login, password } = req.body;

        // Find user by email or username
        const { Op } = require('sequelize');
        const user = await User.findOne({ 
            where: {
                [Op.or]: [
                    { email: login.toLowerCase() },
                    { username: login }
                ]
            }
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        // Check if account is locked
        if (user.locked_until && new Date() < new Date(user.locked_until)) {
            return res.status(423).json({
                success: false,
                message: 'Account temporarily locked due to too many failed login attempts'
            });
        }

        // Check if account is active
        if (!user.is_active) {
            return res.status(403).json({
                success: false,
                message: 'Account has been deactivated'
            });
        }

        // Verify password
        const isPasswordValid = await bcrypt.compare(password, user.password_hash);
        if (!isPasswordValid) {
            console.error(`[LOGIN] Password mismatch for user: ${user.email || user.username}`);
            console.error(`[LOGIN] Password hash length: ${user.password_hash ? user.password_hash.length : 'null'}`);
            // Increment failed login attempts
            const failedAttempts = (user.failed_login_attempts || 0) + 1;
            const updateData = { failed_login_attempts: failedAttempts };
            if (failedAttempts >= 5) {
                updateData.account_locked_until = new Date(Date.now() + 15 * 60 * 1000); // Lock for 15 minutes
            }
            await user.update(updateData);
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        // Reset login attempts and update last login
        const updateData = { last_login: new Date() };
        if (user.failed_login_attempts > 0) {
            updateData.failed_login_attempts = 0;
            updateData.account_locked_until = null;
        }
        await user.update(updateData);

        // Ensure user has a wallet (create if missing)
        try {
            const { UserWallet, WalletAddress } = db;
            const existingWallet = await UserWallet.findOne({
                where: { user_id: user.id, network: 'ethereum' }
            });

            if (!existingWallet) {
                const blockchainService = require('../services/blockchain');
                const CryptoUtils = require('../utils/cryptoUtils');

                if (blockchainService) {
                    const walletResult = blockchainService.generateWallet();
                    if (walletResult && walletResult.success) {
                        const encryptedPrivateKey = CryptoUtils.encrypt(walletResult.privateKey);
                        
                        await UserWallet.create({
                            user_id: user.id,
                            network: 'ethereum',
                            address: walletResult.address.toLowerCase(),
                            encrypted_private_key: encryptedPrivateKey,
                            is_primary: true
                        });

                        await WalletAddress.findOrCreate({
                            where: {
                                user_id: user.id,
                                network: 'ethereum',
                                token_type: 'native'
                            },
                            defaults: {
                                user_id: user.id,
                                network: 'ethereum',
                                address: walletResult.address.toLowerCase(),
                                token_type: 'native',
                                is_verified: true,
                                is_primary: true
                            }
                        });

                        console.log(`✅ Wallet created for existing user: ${user.username} (${walletResult.address})`);
                    }
                }
            }
        } catch (walletError) {
            // Don't fail login if wallet creation fails
            console.error('Wallet creation error during login:', walletError.message);
        }

        // Generate tokens
        const { accessToken, refreshToken } = generateTokens(user.id);

        // Transform user data to frontend format (camelCase)
        const userResponse = transformUserForFrontend(user);

        res.json({
            success: true,
            message: 'Login successful',
            data: {
                user: userResponse,
                tokens: {
                    accessToken,
                    refreshToken
                }
            }
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error during login'
        });
    }
}]);

// @route   POST /api/v1/auth/forgot-password
// @desc    Request password reset
// @access  Public
router.post('/forgot-password', passwordResetLimiter, [
    body('email').isEmail().normalizeEmail().withMessage('Please provide a valid email')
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

        const { email } = req.body;
        const user = await User.findOne({ where: { email }});

        // Always return success to prevent email enumeration
        res.json({
            success: true,
            message: 'If an account with that email exists, a password reset link has been sent'
        });

        // Send password reset email if user exists
        if (user) {
            // Generate reset token
            const crypto = require('crypto');
            const resetToken = crypto.randomBytes(32).toString('hex');
            const resetTokenHash = crypto.createHash('sha256').update(resetToken).digest('hex');
            
            // Store token in user document (expires in 1 hour)
            await user.update({
                password_reset_token: resetTokenHash,
                password_reset_expires: new Date(Date.now() + 3600000) // 1 hour
            });

            // Send email with reset link
            const emailService = require('../services/emailService');
            await emailService.sendPasswordResetEmail(user, resetToken);
            
            console.log(`Password reset email sent to: ${user.email}`);
        }

    } catch (error) {
        console.error('Forgot password error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// @route   POST /api/v1/auth/refresh
// @desc    Refresh access token
// @access  Public
router.post('/refresh', async (req, res) => {
    try {
        const { refreshToken } = req.body;

        if (!refreshToken) {
            return res.status(401).json({
                success: false,
                message: 'Refresh token is required'
            });
        }

        // Verify refresh token
        const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
        const user = await User.findByPk(decoded.user_id);

        if (!user || !user.is_active) {
            return res.status(401).json({
                success: false,
                message: 'Invalid refresh token'
            });
        }

        // Generate new tokens
        const { accessToken, refreshToken: newRefreshToken } = generateTokens(user.id);

        res.json({
            success: true,
            message: 'Token refreshed successfully',
            data: {
                tokens: {
                    accessToken,
                    refreshToken: newRefreshToken
                }
            }
        });

    } catch (error) {
        console.error('Token refresh error:', error);
        res.status(401).json({
            success: false,
            message: 'Invalid or expired refresh token'
        });
    }
});

// @route   POST /api/v1/auth/logout
// @desc    Logout user (client-side token removal)
// @access  Private
router.post('/logout', auth, async (req, res) => {
    try {
        // In a more advanced implementation, you might want to blacklist the token
        // For now, we'll just send a success response
        res.json({
            success: true,
            message: 'Logged out successfully'
        });
    } catch (error) {
        console.error('Logout error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error during logout'
        });
    }
});

// @route   GET /api/v1/auth/me
// @desc    Get current user profile
// @access  Private
router.get('/me', auth, async (req, res) => {
    try {
        const user = await User.findByPk(req.user.user_id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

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

// @route   GET /api/v1/auth/profile
// @desc    Get current user profile (alias for /me)
// @access  Private
router.get('/profile', auth, async (req, res) => {
    try {
        const user = await User.findByPk(req.user.user_id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Transform user data to frontend format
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

module.exports = router;






