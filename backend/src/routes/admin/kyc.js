const express = require('express');
const { auth, adminAuth } = require('../../middleware/auth');
const { body, validationResult } = require('express-validator');
const db = require('../../models');
const { User, KYCDocument } = db;
const emailService = require('../../services/emailService');
const { Op } = require('sequelize');

const router = express.Router();

// @route   GET /api/v1/admin/kyc/pending
// @desc    Get all pending KYC submissions
// @access  Admin
router.get('/pending', adminAuth, async (req, res) => {
    try {
        const { page = 1, limit = 20, level } = req.query;

        const where = {
            kyc_level: { [Op.gte]: 1 },
            kyc_status: { [Op.in]: ['pending', 'submitted', 'none'] }
        };
        
        if (level) {
            where.kyc_level = parseInt(level);
        }

        const { count, rows: users } = await User.findAndCountAll({
            where,
            attributes: ['id', 'username', 'email', 'first_name', 'last_name', 'kyc_level', 'kyc_status', 'phone', 'email_verified', 'created_at'],
            order: [['id', 'DESC']],
            limit: parseInt(limit),
            offset: (parseInt(page) - 1) * parseInt(limit)
        });

        res.json({
            success: true,
            data: {
                users,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: count,
                    pages: Math.ceil(count / parseInt(limit))
                }
            }
        });
    } catch (error) {
        console.error('Get pending KYC error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve pending KYC submissions',
            error: error.message
        });
    }
});

// @route   GET /api/v1/admin/kyc/all
// @desc    Get all KYC submissions with filters
// @access  Admin
router.get('/all', adminAuth, async (req, res) => {
    try {
        const { page = 1, limit = 20, status, level, search } = req.query;

        const where = {
            kyc_level: { [Op.gte]: 1 } // Only show users with KYC level >= 1
        };
        
        if (status) {
            where.kyc_status = status;
        }
        
        if (level) {
            where.kyc_level = parseInt(level);
        }
        
        if (search) {
            where[Op.and] = [
                where[Op.and] || {},
                {
                    [Op.or]: [
                        { username: { [Op.like]: `%${search}%` } },
                        { email: { [Op.like]: `%${search}%` } },
                        { first_name: { [Op.like]: `%${search}%` } },
                        { last_name: { [Op.like]: `%${search}%` } }
                    ]
                }
            ];
        }

        const { count, rows: users } = await User.findAndCountAll({
            where,
            attributes: ['id', 'username', 'email', 'first_name', 'last_name', 'kyc_level', 'kyc_status', 'phone', 'email_verified', 'created_at'],
            order: [['id', 'DESC']],
            limit: parseInt(limit),
            offset: (parseInt(page) - 1) * parseInt(limit)
        });

        // Get statistics
        const stats = {
            pending: await User.count({ where: { kyc_status: 'pending' } }),
            approved: await User.count({ where: { kyc_status: 'approved' } }),
            rejected: await User.count({ where: { kyc_status: 'rejected' } }),
            total: await User.count({ where: { kyc_level: { [Op.gte]: 1 } } })
        };

        res.json({
            success: true,
            data: {
                users,
                stats,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total: count,
                    pages: Math.ceil(count / parseInt(limit))
                }
            }
        });
    } catch (error) {
        console.error('Get all KYC error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve KYC submissions',
            error: error.message
        });
    }
});

// @route   GET /api/v1/admin/kyc/user/:userId
// @desc    Get detailed KYC information for a specific user
// @access  Admin
router.get('/user/:userId', adminAuth, async (req, res) => {
    try {
        const { userId } = req.params;

        const { KYCDocument } = db;
        
        const user = await User.findByPk(userId, {
            attributes: { exclude: ['password_hash'] },
            include: [{
                model: KYCDocument,
                as: 'kycDocuments',
                attributes: ['id', 'document_type', 'file_path', 'file_name', 'status', 'uploaded_at', 'reviewed_at', 'rejection_reason', 'reviewed_by'],
                order: [['uploaded_at', 'DESC']]
            }]
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Convert to plain object and add computed fields
        const userData = user.toJSON();
        userData.firstName = userData.first_name;
        userData.lastName = userData.last_name;
        userData.kycLevel = userData.kyc_level;
        userData.kycStatus = userData.kyc_status;
        userData.isVerified = userData.email_verified;
        
        // Format documents for frontend
        const documents = (userData.kycDocuments || []).map((doc) => ({
            id: doc.id,
            type: doc.document_type,
            url: doc.file_path,
            fileName: doc.file_name,
            status: doc.status,
            uploadedAt: doc.uploaded_at,
            reviewedAt: doc.reviewed_at,
            rejection_reason: doc.rejection_reason
        }));

        res.json({
            success: true,
            data: {
                user: userData,
                documents: documents,
                personalInfo: {
                    firstName: user.first_name,
                    lastName: user.last_name,
                    email: user.email,
                    phoneNumber: user.phone,
                    dateOfBirth: user.date_of_birth,
                    country: user.country
                },
                kycInfo: {
                    status: user.kyc_status,
                    level: user.kyc_level,
                    submittedAt: user.kyc_submitted_at,
                    approvedAt: user.kyc_approved_at,
                    isVerified: user.email_verified
                }
            }
        });
    } catch (error) {
        console.error('Get user KYC error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve user KYC information',
            error: error.message
        });
    }
});

// @route   GET /api/v1/admin/kyc/document/:userId/:documentIndex
// @desc    Get specific document with signed URL
// @access  Admin
router.get('/document/:userId/:documentIndex', auth, adminAuth, async (req, res) => {
    try {
        const { userId, documentIndex } = req.params;

        const user = await User.findByPk(userId, {
            include: [{ model: db.KYCDocument, as: 'kycDocuments' }]
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const docIndex = parseInt(documentIndex);
        if (docIndex < 0 || docIndex >= user.kycDocuments.length) {
            return res.status(404).json({
                success: false,
                message: 'Document not found'
            });
        }

        const document = user.kycDocuments[docIndex];

        // Generate signed URL if using cloud storage
        const storageService = require('../../services/storageService');
        let documentUrl = document.url;
        
        if (storageService.isConfigured) {
            documentUrl = await storageService.getSignedUrl(document.url, 3600);
        }

        res.json({
            success: true,
            data: {
                type: document.type,
                url: documentUrl,
                status: document.status,
                uploadedAt: document.uploadedAt
            }
        });
    } catch (error) {
        console.error('Get document error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve document',
            error: error.message
        });
    }
});

// @route   POST /api/v1/admin/kyc/approve/:userId
// @desc    Approve user KYC
// @access  Admin
router.post('/approve/:userId', [
    adminAuth,
    body('notes').optional().isString().withMessage('Notes must be a string')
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

        const { userId } = req.params;
        const { notes, level } = req.body;
        const adminId = req.user.user_id;

        const user = await User.findByPk(userId, {
            include: [{ model: KYCDocument, as: 'kycDocuments' }]
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Update all pending documents to approved
        if (user.kycDocuments && user.kycDocuments.length > 0) {
            for (const doc of user.kycDocuments) {
                if (doc.status === 'pending') {
                    doc.status = 'approved';
                    doc.reviewed_by = adminId;
                    doc.reviewed_at = new Date();
                    await doc.save();
                }
            }
        }

        // Update KYC status
        user.kyc_status = 'approved';
        user.kyc_approved_at = new Date();
        user.email_verified = true;
        if (level) user.kyc_level = level;

        await user.save();

        // Send email
        try {
            await emailService.sendKYCApprovalEmail(user);
        } catch (emailError) {
            console.error('Failed to send approval email:', emailError);
        }

        res.json({
            success: true,
            message: 'KYC approved successfully',
            data: {
                userId: user.id,
                username: user.username,
                kycStatus: user.kyc_status,
                kycLevel: user.kyc_level,
                approvedAt: user.kyc_approved_at
            }
        });
    } catch (error) {
        console.error('KYC approval error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to approve KYC',
            error: error.message
        });
    }
});

// @route   POST /api/v1/admin/kyc/reject/:userId
// @desc    Reject user KYC
// @access  Admin
router.post('/reject/:userId', [
    adminAuth,
    body('reason').trim().notEmpty().withMessage('Rejection reason is required'),
    body('notes').optional().isString().withMessage('Notes must be a string')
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

        const { userId } = req.params;
        const { reason, notes } = req.body;
        const adminId = req.user.user_id;

        const user = await User.findByPk(userId, {
            include: [{ model: KYCDocument, as: 'kycDocuments' }]
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Reject all pending documents
        if (user.kycDocuments && user.kycDocuments.length > 0) {
            for (const doc of user.kycDocuments) {
                if (doc.status === 'pending') {
                    doc.status = 'rejected';
                    doc.reviewed_by = adminId;
                    doc.reviewed_at = new Date();
                    doc.rejection_reason = reason;
                    await doc.save();
                }
            }
        }

        // Update KYC status
        user.kyc_status = 'rejected';
        user.email_verified = false;

        await user.save();

        // Send email
        try {
            await emailService.sendKYCRejectionEmail(user, reason);
        } catch (emailError) {
            console.error('Failed to send rejection email:', emailError);
        }

        res.json({
            success: true,
            message: 'KYC rejected',
            data: {
                userId: user.id,
                username: user.username,
                kycStatus: user.kyc_status,
                reason
            }
        });
    } catch (error) {
        console.error('KYC rejection error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to reject KYC',
            error: error.message
        });
    }
});

// @route   POST /api/v1/admin/kyc/document/:documentId/approve
// @desc    Approve individual KYC document
// @access  Admin
router.post('/document/:documentId/approve', adminAuth, async (req, res) => {
    try {
        const { documentId } = req.params;
        const adminId = req.user.user_id;

        const document = await KYCDocument.findByPk(documentId, {
            include: [{ model: User, as: 'user' }]
        });

        if (!document) {
            return res.status(404).json({
                success: false,
                message: 'Document not found'
            });
        }

        // Update document status
        document.status = 'approved';
        document.reviewed_by = adminId;
        document.reviewed_at = new Date();
        await document.save();

        // Check if all documents are approved, then approve user KYC
        const allDocuments = await KYCDocument.findAll({
            where: { user_id: document.user_id }
        });

        const allApproved = allDocuments.every(doc => doc.status === 'approved');
        if (allApproved && allDocuments.length > 0) {
            const user = document.user;
            user.kyc_status = 'approved';
            user.kyc_approved_at = new Date();
            user.email_verified = true;
            await user.save();
        }

        res.json({
            success: true,
            message: 'Document approved successfully',
            data: {
                documentId: document.id,
                status: document.status,
                allApproved: allApproved
            }
        });
    } catch (error) {
        console.error('Document approval error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to approve document',
            error: error.message
        });
    }
});

// @route   POST /api/v1/admin/kyc/document/:documentId/reject
// @desc    Reject individual KYC document
// @access  Admin
router.post('/document/:documentId/reject', [
    adminAuth,
    body('reason').trim().notEmpty().withMessage('Rejection reason is required')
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

        const { documentId } = req.params;
        const { reason } = req.body;
        const adminId = req.user.user_id;

        const document = await KYCDocument.findByPk(documentId, {
            include: [{ model: User, as: 'user' }]
        });

        if (!document) {
            return res.status(404).json({
                success: false,
                message: 'Document not found'
            });
        }

        // Update document status
        document.status = 'rejected';
        document.reviewed_by = adminId;
        document.reviewed_at = new Date();
        document.rejection_reason = reason;
        await document.save();

        // Update user KYC status to rejected if any document is rejected
        const user = document.user;
        user.kyc_status = 'rejected';
        await user.save();

        res.json({
            success: true,
            message: 'Document rejected successfully',
            data: {
                documentId: document.id,
                status: document.status,
                reason: reason
            }
        });
    } catch (error) {
        console.error('Document rejection error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to reject document',
            error: error.message
        });
    }
});

// @route   POST /api/v1/admin/kyc/request-resubmit/:userId
// @desc    Request user to resubmit KYC documents
// @access  Admin
router.post('/request-resubmit/:userId', [
    adminAuth,
    body('message').trim().notEmpty().withMessage('Message is required')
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

        const { userId } = req.params;
        const { message } = req.body;
        const adminId = req.user.userId;

        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Update status to pending
        user.kyc_status = 'pending';

        await user.save();

        res.json({
            success: true,
            message: 'Resubmission request sent successfully'
        });
    } catch (error) {
        console.error('Request resubmit error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to request resubmission',
            error: error.message
        });
    }
});

// @route   GET /api/v1/admin/kyc/stats
// @desc    Get KYC statistics
// @access  Admin
router.get('/stats', adminAuth, async (req, res) => {
    try {
        const total = await User.count({ where: { kyc_level: { [Op.gte]: 1 } } });
        const pending = await User.count({ where: { kyc_status: 'pending' } });
        const approved = await User.count({ where: { kyc_status: 'approved' } });
        const rejected = await User.count({ where: { kyc_status: 'rejected' } });
        const level1 = await User.count({ where: { kyc_level: 1 } });
        const level2 = await User.count({ where: { kyc_level: 2 } });
        const level3 = await User.count({ where: { kyc_level: 3 } });
        const verified = await User.count({ where: { email_verified: true } });

        const stats = {
            total,
            pending,
            approved,
            rejected,
            level1,
            level2,
            level3,
            verified,
            recentSubmissions: 0 // Placeholder
        };

        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        console.error('Get KYC stats error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve KYC statistics',
            error: error.message
        });
    }
});

module.exports = router;
