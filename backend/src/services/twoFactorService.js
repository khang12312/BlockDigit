const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const crypto = require('crypto');
const TwoFactorAuth = require('../models/TwoFactorAuth');

class TwoFactorService {
    /**
     * Generate 2FA secret and QR code for user
     */
    async generateSecret(userId, userEmail) {
        const secret = speakeasy.generateSecret({
            name: `Block Digit Wallet (${userEmail})`,
            issuer: 'Block Digit Wallet',
            length: 32
        });

        // Generate backup codes
        const backupCodes = this.generateBackupCodes(10);

        // Save to database
        const twoFactorAuth = await TwoFactorAuth.findOneAndUpdate(
            { userId },
            {
                userId,
                secret: secret.base32,
                backupCodes: backupCodes.map(code => ({ code })),
                enabled: false
            },
            { upsert: true, new: true }
        );

        // Generate QR code
        const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

        return {
            secret: secret.base32,
            qrCode: qrCodeUrl,
            backupCodes: backupCodes.map(bc => bc.code)
        };
    }

    /**
     * Verify 2FA token
     */
    async verifyToken(userId, token) {
        const twoFactorAuth = await TwoFactorAuth.findOne({ userId });
        
        if (!twoFactorAuth) {
            throw new Error('2FA not set up for this user');
        }

        // Check if it's a backup code
        const backupCode = twoFactorAuth.backupCodes.find(
            bc => bc.code === token && !bc.used
        );

        if (backupCode) {
            backupCode.used = true;
            backupCode.usedAt = new Date();
            await twoFactorAuth.save();
            return true;
        }

        // Verify TOTP token
        const verified = speakeasy.totp.verify({
            secret: twoFactorAuth.secret,
            encoding: 'base32',
            token: token,
            window: 2 // Allow 2 time steps before/after
        });

        if (verified) {
            twoFactorAuth.lastUsed = new Date();
            await twoFactorAuth.save();
        }

        return verified;
    }

    /**
     * Enable 2FA for user
     */
    async enable2FA(userId, token) {
        const verified = await this.verifyToken(userId, token);
        
        if (!verified) {
            throw new Error('Invalid verification token');
        }

        const twoFactorAuth = await TwoFactorAuth.findOneAndUpdate(
            { userId },
            { 
                enabled: true,
                verifiedAt: new Date()
            },
            { new: true }
        );

        return twoFactorAuth;
    }

    /**
     * Disable 2FA for user
     */
    async disable2FA(userId, token) {
        const verified = await this.verifyToken(userId, token);
        
        if (!verified) {
            throw new Error('Invalid verification token');
        }

        await TwoFactorAuth.findOneAndDelete({ userId });
        return true;
    }

    /**
     * Check if 2FA is enabled for user
     */
    async is2FAEnabled(userId) {
        const twoFactorAuth = await TwoFactorAuth.findOne({ userId });
        return twoFactorAuth ? twoFactorAuth.enabled : false;
    }

    /**
     * Generate backup codes
     */
    generateBackupCodes(count = 10) {
        const codes = [];
        for (let i = 0; i < count; i++) {
            const code = crypto.randomBytes(4).toString('hex').toUpperCase();
            codes.push({ code });
        }
        return codes;
    }

    /**
     * Regenerate backup codes
     */
    async regenerateBackupCodes(userId, token) {
        const verified = await this.verifyToken(userId, token);
        
        if (!verified) {
            throw new Error('Invalid verification token');
        }

        const backupCodes = this.generateBackupCodes(10);
        
        const twoFactorAuth = await TwoFactorAuth.findOneAndUpdate(
            { userId },
            { backupCodes: backupCodes.map(bc => ({ code: bc.code })) },
            { new: true }
        );

        return backupCodes.map(bc => bc.code);
    }

    /**
     * Get remaining backup codes
     */
    async getRemainingBackupCodes(userId) {
        const twoFactorAuth = await TwoFactorAuth.findOne({ userId });
        
        if (!twoFactorAuth) {
            return [];
        }

        return twoFactorAuth.backupCodes
            .filter(bc => !bc.used)
            .map(bc => bc.code);
    }
}

module.exports = new TwoFactorService();
