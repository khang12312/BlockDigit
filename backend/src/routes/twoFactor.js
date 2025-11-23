const express = require('express');
const router = express.Router();
const twoFactorService = require('../services/twoFactorService');
const { auth } = require('../middleware/auth');

/**
 * @route   POST /api/v1/2fa/setup
 * @desc    Generate 2FA secret and QR code
 * @access  Private
 */
router.post('/setup', auth, async (req, res) => {
    try {
        const result = await twoFactorService.generateSecret(
            req.user.id,
            req.user.email
        );

        res.json({
            success: true,
            message: '2FA setup initiated. Scan the QR code with your authenticator app.',
            data: {
                secret: result.secret,
                qrCode: result.qrCode,
                backupCodes: result.backupCodes
            }
        });
    } catch (error) {
        console.error('2FA setup error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to set up 2FA',
            error: error.message
        });
    }
});

/**
 * @route   POST /api/v1/2fa/verify
 * @desc    Verify 2FA token
 * @access  Private
 */
router.post('/verify', auth, async (req, res) => {
    try {
        const { token } = req.body;

        if (!token) {
            return res.status(400).json({
                success: false,
                message: 'Token is required'
            });
        }

        const verified = await twoFactorService.verifyToken(req.user.id, token);

        if (!verified) {
            return res.status(401).json({
                success: false,
                message: 'Invalid or expired token'
            });
        }

        res.json({
            success: true,
            message: 'Token verified successfully'
        });
    } catch (error) {
        console.error('2FA verification error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to verify token',
            error: error.message
        });
    }
});

/**
 * @route   POST /api/v1/2fa/enable
 * @desc    Enable 2FA for user
 * @access  Private
 */
router.post('/enable', auth, async (req, res) => {
    try {
        const { token } = req.body;

        if (!token) {
            return res.status(400).json({
                success: false,
                message: 'Verification token is required'
            });
        }

        await twoFactorService.enable2FA(req.user.id, token);

        res.json({
            success: true,
            message: '2FA enabled successfully. Save your backup codes in a safe place.'
        });
    } catch (error) {
        console.error('2FA enable error:', error);
        res.status(400).json({
            success: false,
            message: error.message || 'Failed to enable 2FA'
        });
    }
});

/**
 * @route   POST /api/v1/2fa/disable
 * @desc    Disable 2FA for user
 * @access  Private
 */
router.post('/disable', auth, async (req, res) => {
    try {
        const { token } = req.body;

        if (!token) {
            return res.status(400).json({
                success: false,
                message: 'Verification token is required'
            });
        }

        await twoFactorService.disable2FA(req.user.id, token);

        res.json({
            success: true,
            message: '2FA disabled successfully'
        });
    } catch (error) {
        console.error('2FA disable error:', error);
        res.status(400).json({
            success: false,
            message: error.message || 'Failed to disable 2FA'
        });
    }
});

/**
 * @route   GET /api/v1/2fa/status
 * @desc    Check if 2FA is enabled
 * @access  Private
 */
router.get('/status', auth, async (req, res) => {
    try {
        const enabled = await twoFactorService.is2FAEnabled(req.user.id);

        res.json({
            success: true,
            data: {
                enabled,
                method: enabled ? 'authenticator' : null
            }
        });
    } catch (error) {
        console.error('2FA status error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to check 2FA status',
            error: error.message
        });
    }
});

/**
 * @route   POST /api/v1/2fa/backup-codes/regenerate
 * @desc    Regenerate backup codes
 * @access  Private
 */
router.post('/backup-codes/regenerate', auth, async (req, res) => {
    try {
        const { token } = req.body;

        if (!token) {
            return res.status(400).json({
                success: false,
                message: 'Verification token is required'
            });
        }

        const backupCodes = await twoFactorService.regenerateBackupCodes(
            req.user.id,
            token
        );

        res.json({
            success: true,
            message: 'Backup codes regenerated successfully',
            data: { backupCodes }
        });
    } catch (error) {
        console.error('Backup codes regeneration error:', error);
        res.status(400).json({
            success: false,
            message: error.message || 'Failed to regenerate backup codes'
        });
    }
});

/**
 * @route   GET /api/v1/2fa/backup-codes
 * @desc    Get remaining backup codes
 * @access  Private
 */
router.get('/backup-codes', auth, async (req, res) => {
    try {
        const backupCodes = await twoFactorService.getRemainingBackupCodes(req.user.id);

        res.json({
            success: true,
            data: {
                backupCodes,
                remaining: backupCodes.length
            }
        });
    } catch (error) {
        console.error('Get backup codes error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get backup codes',
            error: error.message
        });
    }
});

module.exports = router;



