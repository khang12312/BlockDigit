const express = require('express');
const router = express.Router();
const db = require('../models');
const { User, EmailVerification } = db;
const emailService = require('../services/emailService');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { Op } = require('sequelize');

// Generate 6-digit OTP
const generateOTP = () => {
    return crypto.randomInt(100000, 999999).toString();
};

// ============================================
// EMAIL VERIFICATION
// ============================================

// @route   POST /api/v1/email-verification/send-otp
// @desc    Send OTP to email for verification
// @access  Public
router.post('/send-otp', async (req, res) => {
    try {
        const { email, type = 'email_verification' } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Email is required'
            });
        }

        // Check if email already verified (for email_verification type)
        if (type === 'email_verification') {
            const existingUser = await User.findOne({ where: { email, email_verified: true } });
            if (existingUser) {
                return res.status(400).json({
                    success: false,
                    message: 'Email already verified'
                });
            }
        }

        // For password reset, check if user exists
        if (type === 'password_reset') {
            const user = await User.findOne({ where: { email } });
            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'No account found with this email'
                });
            }
        }

        // Delete any existing OTPs for this email and purpose
        await EmailVerification.destroy({ where: { email, purpose: type } });

        // Generate new OTP
        const otp = generateOTP();

        // Save OTP to database
        await EmailVerification.create({
            email,
            otp,
            purpose: type === 'email_verification' ? 'registration' : 'password_reset',
            expires_at: new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
        });

        // Send email
        const subject = type === 'email_verification' 
            ? 'Verify Your Email - Block Digit Wallet'
            : 'Reset Your Password - Block Digit Wallet';
        
        const message = type === 'email_verification'
            ? `Your email verification code is: ${otp}\n\nThis code will expire in 10 minutes.\n\nIf you didn't request this, please ignore this email.`
            : `Your password reset code is: ${otp}\n\nThis code will expire in 10 minutes.\n\nIf you didn't request this, please ignore this email and your password will remain unchanged.`;

        await emailService.sendEmail({
            to: email,
            subject,
            text: message,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #4F46E5;">${subject}</h2>
                    <p>Your verification code is:</p>
                    <div style="background-color: #f3f4f6; padding: 20px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 5px; margin: 20px 0;">
                        ${otp}
                    </div>
                    <p>This code will expire in <strong>10 minutes</strong>.</p>
                    <p style="color: #6b7280; font-size: 14px;">If you didn't request this, please ignore this email.</p>
                </div>
            `
        });

        res.json({
            success: true,
            message: 'OTP sent successfully to your email',
            data: {
                email,
                expiresIn: '10 minutes'
            }
        });
    } catch (error) {
        console.error('Send OTP error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to send OTP'
        });
    }
});

// @route   POST /api/v1/email-verification/verify-otp
// @desc    Verify OTP code
// @access  Public
router.post('/verify-otp', async (req, res) => {
    try {
        const { email, otp, type = 'email_verification' } = req.body;

        if (!email || !otp) {
            return res.status(400).json({
                success: false,
                message: 'Email and OTP are required'
            });
        }

        // Find OTP record
        const purpose = type === 'email_verification' ? 'registration' : 'password_reset';
        const otpRecord = await EmailVerification.findOne({ 
            where: {
                email,
                purpose,
                is_verified: false
            },
            order: [['created_at', 'DESC']]
        });

        if (!otpRecord) {
            return res.status(404).json({
                success: false,
                message: 'No OTP found. Please request a new one.'
            });
        }

        // Check if expired
        if (new Date() > new Date(otpRecord.expires_at)) {
            await otpRecord.destroy();
            return res.status(400).json({
                success: false,
                message: 'OTP has expired. Please request a new one.'
            });
        }

        // Check attempts
        if (otpRecord.attempts >= 5) {
            await otpRecord.destroy();
            return res.status(400).json({
                success: false,
                message: 'Too many failed attempts. Please request a new OTP.'
            });
        }

        // Verify OTP
        if (otpRecord.otp !== otp) {
            await otpRecord.update({ attempts: otpRecord.attempts + 1 });
            
            return res.status(400).json({
                success: false,
                message: 'Invalid OTP',
                attemptsLeft: 5 - otpRecord.attempts
            });
        }

        // Mark as verified
        await otpRecord.update({ is_verified: true });

        // If email verification, update user
        if (type === 'email_verification') {
            await User.update(
                { email_verified: true },
                { where: { email } }
            );
        }

        res.json({
            success: true,
            message: 'OTP verified successfully',
            data: {
                email,
                verified: true
            }
        });
    } catch (error) {
        console.error('Verify OTP error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to verify OTP'
        });
    }
});

// ============================================
// PASSWORD RESET
// ============================================

// @route   POST /api/v1/email-verification/reset-password
// @desc    Reset password with verified OTP
// @access  Public
router.post('/reset-password', async (req, res) => {
    try {
        const { email, otp, newPassword } = req.body;

        if (!email || !otp || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Email, OTP, and new password are required'
            });
        }

        // Validate password strength
        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'Password must be at least 8 characters long'
            });
        }

        // Find verified OTP
        const otpRecord = await EmailVerification.findOne({ 
            where: {
                email,
                otp,
                purpose: 'password_reset',
                is_verified: true
            },
            order: [['created_at', 'DESC']]
        });

        if (!otpRecord) {
            return res.status(400).json({
                success: false,
                message: 'Invalid or unverified OTP'
            });
        }

        // Check if OTP is still valid (within 30 minutes of verification)
        const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);
        if (new Date(otpRecord.created_at) < thirtyMinutesAgo) {
            await otpRecord.destroy();
            return res.status(400).json({
                success: false,
                message: 'OTP verification expired. Please request a new one.'
            });
        }

        // Find user
        const user = await User.findOne({ where: { email } });
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Update password (will be hashed by User model's beforeUpdate hook)
        await user.update({ password_hash: newPassword });

        // Delete OTP record
        await otpRecord.destroy();

        res.json({
            success: true,
            message: 'Password reset successfully'
        });
    } catch (error) {
        console.error('Reset password error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to reset password'
        });
    }
});

// @route   POST /api/v1/email-verification/resend-otp
// @desc    Resend OTP
// @access  Public
router.post('/resend-otp', async (req, res) => {
    try {
        const { email, type = 'email_verification' } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: 'Email is required'
            });
        }

        // Delete existing OTPs
        const purpose = type === 'email_verification' ? 'registration' : 'password_reset';
        await EmailVerification.destroy({ where: { email, purpose } });

        // Generate and send new OTP
        const otp = generateOTP();

        await EmailVerification.create({
            email,
            otp,
            purpose,
            expires_at: new Date(Date.now() + 10 * 60 * 1000)
        });

        const subject = type === 'email_verification' 
            ? 'Verify Your Email - Block Digit Wallet'
            : 'Reset Your Password - Block Digit Wallet';
        
        const message = `Your verification code is: ${otp}\n\nThis code will expire in 10 minutes.`;

        await emailService.sendEmail({
            to: email,
            subject,
            text: message,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #4F46E5;">${subject}</h2>
                    <p>Your verification code is:</p>
                    <div style="background-color: #f3f4f6; padding: 20px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 5px; margin: 20px 0;">
                        ${otp}
                    </div>
                    <p>This code will expire in <strong>10 minutes</strong>.</p>
                </div>
            `
        });

        res.json({
            success: true,
            message: 'OTP resent successfully'
        });
    } catch (error) {
        console.error('Resend OTP error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to resend OTP'
        });
    }
});

module.exports = router;




