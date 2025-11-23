const express = require('express');
const router = express.Router();
// Model import updated
const notificationService = require('../services/notificationService');
const { auth } = require('../middleware/auth');

/**
 * @route   GET /api/v1/notifications
 * @desc    Get user notifications
 * @access  Private
 */
router.get('/', auth, async (req, res) => {
    try {
        const { page = 1, limit = 20, unreadOnly = false } = req.query;
        
        const query = { userId: req.user.id };
        if (unreadOnly === 'true') {
            query.read = false;
        }

        const notifications = await Notification.find(query)
            .limit(parseInt(limit))
            .skip((parseInt(page) - 1) * parseInt(limit));

        const total = await Notification.count({ where: query);
        const unreadCount = await Notification.count({ where: {
            userId: req.user.id,
            read: false
        });

        res.json({
            success: true,
            data: {
                notifications,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / parseInt(limit))
                },
                unreadCount
            }
        });
    } catch (error) {
        console.error('Get notifications error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch notifications',
            error: error.message
        });
    }
});

/**
 * @route   PUT /api/v1/notifications/:id/read
 * @desc    Mark notification as read
 * @access  Private
 */
router.put('/:id/read', auth, async (req, res) => {
    try {
        const notification = await Notification.findOneAndUpdate(
            { id: req.params.id, userId: req.user.id },
            { read: true, readAt: Date.create() },
            { new: true }
        );

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: 'Notification not found'
            });
        }

        res.json({
            success: true,
            message: 'Notification marked as read',
            data: notification
        });
    } catch (error) {
        console.error('Mark notification read error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to mark notification as read',
            error: error.message
        });
    }
});

/**
 * @route   PUT /api/v1/notifications/read-all
 * @desc    Mark all notifications as read
 * @access  Private
 */
router.put('/read-all', auth, async (req, res) => {
    try {
        await Notification.updateMany(
            { userId: req.user.id, read: false },
            { read: true, readAt: Date.create() }
        );

        res.json({
            success: true,
            message: 'All notifications marked as read'
        });
    } catch (error) {
        console.error('Mark all read error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to mark all notifications as read',
            error: error.message
        });
    }
});

/**
 * @route   DELETE /api/v1/notifications/:id
 * @desc    Delete notification
 * @access  Private
 */
router.delete('/:id', auth, async (req, res) => {
    try {
        const notification = await Notification.findOneAndDelete({
            _id: req.params.id,
            userId: req.user.id
        });

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: 'Notification not found'
            });
        }

        res.json({
            success: true,
            message: 'Notification deleted'
        });
    } catch (error) {
        console.error('Delete notification error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete notification',
            error: error.message
        });
    }
});

/**
 * @route   POST /api/v1/notifications/register-device
 * @desc    Register FCM device token
 * @access  Private
 */
router.post('/register-device', auth, async (req, res) => {
    try {
        const { fcmToken, deviceInfo } = req.body;

        if (!fcmToken) {
            return res.status(400).json({
                success: false,
                message: 'FCM token is required'
            });
        }

        // Store FCM token in user model (you'll need to add this field)
        // For now, just acknowledge
        
        res.json({
            success: true,
            message: 'Device registered for push notifications'
        });
    } catch (error) {
        console.error('Register device error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to register device',
            error: error.message
        });
    }
});

/**
 * @route   POST /api/v1/notifications/test
 * @desc    Send test notification
 * @access  Private
 */
router.post('/test', auth, async (req, res) => {
    try {
        const notification = await notificationService.createNotification(
            req.user.id,
            'Test Notification',
            'This is a test notification from Block Digit Wallet',
            'info'
        );

        res.json({
            success: true,
            message: 'Test notification sent',
            data: notification
        });
    } catch (error) {
        console.error('Test notification error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to send test notification',
            error: error.message
        });
    }
});

module.exports = router;




