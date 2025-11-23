const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const { auth, adminAuth } = require('../middleware/auth');
// Model import updated
const rateLimit = require('express-rate-limit');

const router = express.Router();

// Rate limiting
const announcementLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 30,
    message: { success: false, message: 'Too many announcement requests' }
});

// Validation middleware
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: errors.array()
        });
    }
    next();
};

// @route   GET /api/v1/announcements
// @desc    Get published announcements
// @access  Public
router.get('/', [
    query('type').optional().isIn(['news', 'update', 'maintenance', 'promotion', 'warning', 'celebration']),
    query('category').optional().isIn(['general', 'mining', 'staking', 'referral', 'technical', 'security', 'partnership']),
    query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be 1-50'),
    query('page').optional().isInt({ min: 1 }).withMessage('Page must be at least 1')
], handleValidationErrors, async (req, res) => {
    try {
        const { type, category, limit = 20, page = 1 } = req.query;
        const user = req.user; // May be null for public access

        const filters = {};
        if (type) filters.type = type;
        if (category) filters.category = category;

        const announcements = await Announcement.findPublished(filters)
            .limit(parseInt(limit))
            .skip((parseInt(page) - 1) * parseInt(limit));

        // Filter announcements based on user permissions
        const filteredAnnouncements = announcements.filter(announcement => 
            announcement.canUserView(user)
        );

        res.json({
            success: true,
            data: filteredAnnouncements,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: filteredAnnouncements.length
            }
        });
    } catch (error) {
        console.error('Get announcements error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch announcements'
        });
    }
});

// @route   GET /api/v1/announcements/featured
// @desc    Get featured announcements
// @access  Public
router.get('/featured', async (req, res) => {
    try {
        const user = req.user;

        const announcements = await Announcement.findPublished({ isFeatured: true })
            .limit(5);

        const filteredAnnouncements = announcements.filter(announcement => 
            announcement.canUserView(user)
        );

        res.json({
            success: true,
            data: filteredAnnouncements
        });
    } catch (error) {
        console.error('Get featured announcements error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch featured announcements'
        });
    }
});

// @route   GET /api/v1/announcements/:slug
// @desc    Get announcement by slug
// @access  Public
router.get('/:slug', [
    param('slug').trim().isLength({ min: 1 }).withMessage('Invalid slug')
], handleValidationErrors, async (req, res) => {
    try {
        const { slug } = req.params;
        const user = req.user;

        const announcement = await Announcement.findBySlug(slug);

        if (!announcement) {
            return res.status(404).json({
                success: false,
                message: 'Announcement not found'
            });
        }

        if (!announcement.canUserView(user)) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        // Add view if user is authenticated
        if (user) {
            await announcement.addView(user.id);
        }

        res.json({
            success: true,
            data: announcement
        });
    } catch (error) {
        console.error('Get announcement by slug error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch announcement'
        });
    }
});

// @route   POST /api/v1/announcements/:announcementId/like
// @desc    Toggle like on announcement
// @access  Private
router.post('/:announcementId/like', [
    auth,
    announcementLimiter,
    param('announcementId').isMongoId().withMessage('Invalid announcement ID')
], handleValidationErrors, async (req, res) => {
    try {
        const { announcementId } = req.params;
        const userId = req.user.id;

        const announcement = await Announcement.findByPk(announcementId);

        if (!announcement || !announcement.isPublished) {
            return res.status(404).json({
                success: false,
                message: 'Announcement not found'
            });
        }

        if (!announcement.canUserView(req.user)) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        await announcement.toggleLike(userId);

        res.json({
            success: true,
            message: 'Like toggled successfully',
            data: {
                likeCount: announcement.likeCount,
                isLiked: announcement.likes.some(like => like.user_id.toString() === userId)
            }
        });
    } catch (error) {
        console.error('Toggle like error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to toggle like'
        });
    }
});

// @route   POST /api/v1/announcements/:announcementId/comment
// @desc    Add comment to announcement
// @access  Private
router.post('/:announcementId/comment', [
    auth,
    announcementLimiter,
    param('announcementId').isMongoId().withMessage('Invalid announcement ID'),
    body('content').trim().isLength({ min: 1, max: 1000 }).withMessage('Comment must be 1-1000 characters')
], handleValidationErrors, async (req, res) => {
    try {
        const { announcementId } = req.params;
        const { content } = req.body;
        const userId = req.user.id;

        const announcement = await Announcement.findByPk(announcementId);

        if (!announcement || !announcement.isPublished) {
            return res.status(404).json({
                success: false,
                message: 'Announcement not found'
            });
        }

        if (!announcement.canUserView(req.user)) {
            return res.status(403).json({
                success: false,
                message: 'Access denied'
            });
        }

        await announcement.addComment(userId, content);

        res.status(201).json({
            success: true,
            message: 'Comment added successfully',
            data: {
                commentCount: announcement.commentCount
            }
        });
    } catch (error) {
        console.error('Add comment error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to add comment'
        });
    }
});

// @route   POST /api/v1/announcements/admin/create
// @desc    Create new announcement (admin only)
// @access  Private (Admin)
router.post('/admin/create', [
    adminAuth,
    body('title').trim().isLength({ min: 5, max: 200 }).withMessage('Title must be 5-200 characters'),
    body('content').trim().isLength({ min: 10, max: 5000 }).withMessage('Content must be 10-5000 characters'),
    body('type').isIn(['news', 'update', 'maintenance', 'promotion', 'warning', 'celebration']),
    body('category').optional().isIn(['general', 'mining', 'staking', 'referral', 'technical', 'security', 'partnership']),
    body('priority').optional().isIn(['low', 'normal', 'high', 'urgent']),
    body('targetAudience').optional().isIn(['all', 'new_users', 'active_miners', 'premium_users', 'kyc_verified', 'admin']),
    body('publishAt').optional().isISO8601().withMessage('Invalid publish date'),
    body('expiresAt').optional().isISO8601().withMessage('Invalid expiry date')
], handleValidationErrors, async (req, res) => {
    try {
        const announcementData = {
            ...req.body,
            authorId: req.user.id,
            authorName: `${req.user.first_name} ${req.user.last_name}`
        };

        const announcement = Announcement.create(announcementData);
        await announcement.save();

        res.status(201).json({
            success: true,
            message: 'Announcement created successfully',
            data: announcement
        });
    } catch (error) {
        console.error('Create announcement error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create announcement'
        });
    }
});

// @route   PUT /api/v1/announcements/admin/:announcementId
// @desc    Update announcement (admin only)
// @access  Private (Admin)
router.put('/admin/:announcementId', [
    adminAuth,
    param('announcementId').isMongoId().withMessage('Invalid announcement ID'),
    body('title').optional().trim().isLength({ min: 5, max: 200 }).withMessage('Title must be 5-200 characters'),
    body('content').optional().trim().isLength({ min: 10, max: 5000 }).withMessage('Content must be 10-5000 characters'),
    body('status').optional().isIn(['draft', 'scheduled', 'published', 'archived']),
    body('priority').optional().isIn(['low', 'normal', 'high', 'urgent'])
], handleValidationErrors, async (req, res) => {
    try {
        const { announcementId } = req.params;
        const updateData = req.body;

        const announcement = await Announcement.findByPk(announcementId);

        if (!announcement) {
            return res.status(404).json({
                success: false,
                message: 'Announcement not found'
            });
        }

        Object.assign(announcement, updateData);
        announcement.updated_at = Date.create();
        await announcement.save();

        res.json({
            success: true,
            message: 'Announcement updated successfully',
            data: announcement
        });
    } catch (error) {
        console.error('Update announcement error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update announcement'
        });
    }
});

// @route   POST /api/v1/announcements/admin/:announcementId/publish
// @desc    Publish announcement (admin only)
// @access  Private (Admin)
router.post('/admin/:announcementId/publish', [
    adminAuth,
    param('announcementId').isMongoId().withMessage('Invalid announcement ID')
], handleValidationErrors, async (req, res) => {
    try {
        const { announcementId } = req.params;

        const announcement = await Announcement.findByPk(announcementId);

        if (!announcement) {
            return res.status(404).json({
                success: false,
                message: 'Announcement not found'
            });
        }

        await announcement.publish();

        res.json({
            success: true,
            message: 'Announcement published successfully',
            data: announcement
        });
    } catch (error) {
        console.error('Publish announcement error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to publish announcement'
        });
    }
});

// @route   GET /api/v1/announcements/admin/statistics
// @desc    Get announcement statistics (admin only)
// @access  Private (Admin)
router.get('/admin/statistics', adminAuth, async (req, res) => {
    try {
        const statistics = await Announcement.getStatistics();

        res.json({
            success: true,
            data: statistics
        });
    } catch (error) {
        console.error('Get announcement statistics error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch announcement statistics'
        });
    }
});

module.exports = router;




