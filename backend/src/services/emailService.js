const nodemailer = require('nodemailer');

/**
 * Email Service
 * Handles all email operations using Gmail SMTP
 */
class EmailService {
    constructor() {
        this.transporter = null;
        this.from = process.env.EMAIL_FROM || 'noreply@blockdigit.com';
        this.isConfigured = false;
        this.initializeTransporter();
    }

    /**
     * Initialize email transporter with Gmail SMTP
     */
    initializeTransporter() {
        // Check if Gmail SMTP credentials are available
        if (process.env.SMTP_USER && process.env.SMTP_PASS) {
            // Use Gmail SMTP
            this.transporter = nodemailer.createTransport({
                host: process.env.SMTP_HOST || 'smtp.gmail.com',
                port: parseInt(process.env.SMTP_PORT) || 587,
                secure: process.env.SMTP_SECURE === 'true',
                auth: {
                    user: process.env.SMTP_USER,
                    pass: process.env.SMTP_PASS
                }
            });
            this.isConfigured = true;
            console.log('✅ Email service initialized with Gmail SMTP');
            console.log(`📧 Sending emails from: ${process.env.SMTP_USER}`);
        } else {
            // Use console logging for development
            console.warn('⚠️  Email service not configured. Emails will be logged to console.');
            console.warn('   Set SMTP_USER and SMTP_PASS to enable Gmail email sending.');
        }
    }

    /**
     * Send email
     * @param {Object} options - Email options
     * @returns {Promise<Object>}
     */
    async sendEmail(options) {
        // If no transporter configured, log to console for development
        if (!this.transporter) {
            console.log('\n📧 EMAIL (Development Mode):');
            console.log(`   To: ${options.to}`);
            console.log(`   Subject: ${options.subject}`);
            console.log(`   Message: ${options.text || 'See HTML'}`);
            console.log('');
            return { success: true, message: 'Email logged to console (dev mode)' };
        }

        try {
            const mailOptions = {
                from: `Block Digit Wallet <${this.from}>`,
                to: options.to,
                subject: options.subject,
                html: options.html,
                text: options.text
            };

            const info = await this.transporter.sendMail(mailOptions);
            console.log(`✅ Email sent to ${options.to}: ${info.messageId}`);
            
            return {
                success: true,
                messageId: info.messageId
            };
        } catch (error) {
            console.error('Email send error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Send welcome email
     */
    async sendWelcomeEmail(user) {
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #3B82F6;">Welcome to Block Digit Wallet!</h1>
                <p>Hi ${user.firstName},</p>
                <p>Thank you for joining Block Digit Wallet. Your account has been successfully created.</p>
                <div style="background: #F3F4F6; padding: 20px; border-radius: 8px; margin: 20px 0;">
                    <p><strong>Your Referral Code:</strong> ${user.myReferralCode}</p>
                    <p>Share this code with friends to earn rewards!</p>
                </div>
                <p>Get started by:</p>
                <ul>
                    <li>Completing your KYC verification</li>
                    <li>Exploring mining packages</li>
                    <li>Inviting friends with your referral code</li>
                </ul>
                <p>Best regards,<br>Block Digit Team</p>
            </div>
        `;

        return await this.sendEmail({
            to: user.email,
            subject: 'Welcome to Block Digit Wallet',
            html
        });
    }

    /**
     * Send KYC approval email
     */
    async sendKYCApprovalEmail(user) {
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #10B981;">KYC Approved!</h1>
                <p>Hi ${user.firstName},</p>
                <p>Great news! Your KYC verification has been approved.</p>
                <p>You can now:</p>
                <ul>
                    <li>Withdraw funds to your wallet</li>
                    <li>Access all premium features</li>
                    <li>Participate in exclusive programs</li>
                </ul>
                <p>Best regards,<br>Block Digit Team</p>
            </div>
        `;

        return await this.sendEmail({
            to: user.email,
            subject: 'KYC Verification Approved',
            html
        });
    }

    /**
     * Send KYC rejection email
     */
    async sendKYCRejectionEmail(user, reason) {
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #EF4444;">KYC Verification Issue</h1>
                <p>Hi ${user.firstName},</p>
                <p>Unfortunately, we were unable to verify your KYC documents.</p>
                <p><strong>Reason:</strong> ${reason || 'Documents did not meet verification requirements'}</p>
                <p>Please resubmit your documents with the following guidelines:</p>
                <ul>
                    <li>Clear, high-resolution images</li>
                    <li>All document details must be visible</li>
                    <li>Documents must be valid and not expired</li>
                </ul>
                <p>Best regards,<br>Block Digit Team</p>
            </div>
        `;

        return await this.sendEmail({
            to: user.email,
            subject: 'KYC Verification - Action Required',
            html
        });
    }

    /**
     * Send withdrawal confirmation email
     */
    async sendWithdrawalConfirmationEmail(user, withdrawal) {
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #3B82F6;">Withdrawal Request Received</h1>
                <p>Hi ${user.firstName},</p>
                <p>Your withdrawal request has been received and is being processed.</p>
                <div style="background: #F3F4F6; padding: 20px; border-radius: 8px; margin: 20px 0;">
                    <p><strong>Amount:</strong> ${withdrawal.amount} USDT</p>
                    <p><strong>To Address:</strong> ${withdrawal.toAddress}</p>
                    <p><strong>Network:</strong> ${withdrawal.network}</p>
                    <p><strong>Status:</strong> Pending</p>
                </div>
                <p>Estimated processing time: 24-48 hours</p>
                <p>Best regards,<br>Block Digit Team</p>
            </div>
        `;

        return await this.sendEmail({
            to: user.email,
            subject: 'Withdrawal Request Received',
            html
        });
    }

    /**
     * Send mining level completion email
     */
    async sendLevelCompletionEmail(user, level, reward) {
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #10B981;">🎉 Level ${level} Completed!</h1>
                <p>Hi ${user.firstName},</p>
                <p>Congratulations! You've completed Level ${level} of your mining journey.</p>
                <div style="background: #F3F4F6; padding: 20px; border-radius: 8px; margin: 20px 0;">
                    <p><strong>Reward:</strong> ${reward} USDT.z</p>
                    <p><strong>New Mining Speed:</strong> ${level === 1 ? '2.5x' : level === 2 ? '5x' : '10x'}</p>
                </div>
                <p>Keep inviting friends to unlock more rewards!</p>
                <p>Best regards,<br>Block Digit Team</p>
            </div>
        `;

        return await this.sendEmail({
            to: user.email,
            subject: `Level ${level} Completed - Reward Unlocked!`,
            html
        });
    }

    /**
     * Send password reset email
     */
    async sendPasswordResetEmail(user, resetToken) {
        const resetUrl = `${process.env.FRONTEND_URL}/auth/reset-password?token=${resetToken}`;
        
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #3B82F6;">Password Reset Request</h1>
                <p>Hi ${user.firstName},</p>
                <p>You requested to reset your password. Click the button below to proceed:</p>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="${resetUrl}" style="background: #3B82F6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block;">Reset Password</a>
                </div>
                <p>This link will expire in 1 hour.</p>
                <p>If you didn't request this, please ignore this email.</p>
                <p>Best regards,<br>Block Digit Team</p>
            </div>
        `;

        return await this.sendEmail({
            to: user.email,
            subject: 'Password Reset Request',
            html
        });
    }

    /**
     * Send 2FA code email
     */
    async send2FACodeEmail(user, code) {
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #3B82F6;">Your 2FA Code</h1>
                <p>Hi ${user.firstName},</p>
                <p>Your two-factor authentication code is:</p>
                <div style="background: #F3F4F6; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center;">
                    <h2 style="font-size: 32px; letter-spacing: 8px; margin: 0;">${code}</h2>
                </div>
                <p>This code will expire in 10 minutes.</p>
                <p>If you didn't request this code, please secure your account immediately.</p>
                <p>Best regards,<br>Block Digit Team</p>
            </div>
        `;

        return await this.sendEmail({
            to: user.email,
            subject: 'Your 2FA Code',
            html
        });
    }

    /**
     * Send referral reward email
     */
    async sendReferralRewardEmail(user, referredUser, reward) {
        const html = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h1 style="color: #10B981;">🎁 Referral Reward!</h1>
                <p>Hi ${user.firstName},</p>
                <p>Great news! ${referredUser.firstName} just joined using your referral code.</p>
                <div style="background: #F3F4F6; padding: 20px; border-radius: 8px; margin: 20px 0;">
                    <p><strong>Reward:</strong> ${reward} USDT.z</p>
                    <p><strong>Total Referrals:</strong> ${user.totalReferrals.level1}</p>
                </div>
                <p>Keep sharing your code to earn more rewards!</p>
                <p>Best regards,<br>Block Digit Team</p>
            </div>
        `;

        return await this.sendEmail({
            to: user.email,
            subject: 'New Referral Reward Earned!',
            html
        });
    }
}

module.exports = new EmailService();
