const express = require('express');
const multer = require('multer');
const { auth, adminAuth } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');
const db = require('../models');
const { User, KYCDocument } = db;
const kycService = require('../services/kycService');
const storageService = require('../services/storageService');
const emailService = require('../services/emailService');
const { transformUserForFrontend } = require('../utils/transformers');
// Model import updated
const { kycUploadLimiter, kycSubmitLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// Configure multer for memory storage
const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB limit
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'application/pdf'];
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only JPEG, PNG, and PDF are allowed.'));
        }
    }
});

// @route   GET /api/v1/kyc/status
// @desc    Get KYC status
// @access  Private
router.get('/status', auth, async (req, res) => {
    try {
        const userId = req.user.user_id;
        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Get KYC requirements for current level
        const requirements = kycService.getKYCRequirements(user.kyc_level + 1);

        // Get user's KYC documents
        const documents = await KYCDocument.findAll({
            where: { user_id: userId },
            order: [['uploaded_at', 'DESC']],
            attributes: ['id', 'document_type', 'file_path', 'file_name', 'status', 'uploaded_at', 'reviewed_at', 'rejection_reason']
        });

        res.json({
            success: true,
            data: {
                status: user.kyc_status,
                level: user.kyc_level,
                kycStatus: user.kyc_status, // Frontend alias
                kycLevel: user.kyc_level, // Frontend alias
                documents: documents.map(doc => ({
                    id: doc.id,
                    type: doc.document_type,
                    url: doc.file_path,
                    fileName: doc.file_name,
                    status: doc.status,
                    uploadedAt: doc.uploaded_at,
                    reviewedAt: doc.reviewed_at,
                    rejection_reason: doc.rejection_reason
                })),
                submittedAt: user.kyc_submitted_at,
                approvedAt: user.kyc_approved_at,
                nextLevel: requirements
            }
        });
    } catch (error) {
        console.error('Get KYC status error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve KYC status',
            error: error.message
        });
    }
});

// @route   GET /api/v1/kyc/requirements/:level
// @desc    Get KYC requirements for specific level
// @access  Private
router.get('/requirements/:level', auth, async (req, res) => {
    try {
        const level = parseInt(req.params.level);
        
        if (level < 1 || level > 3) {
            return res.status(400).json({
                success: false,
                message: 'Invalid KYC level. Must be 1, 2, or 3'
            });
        }

        const requirements = kycService.getKYCRequirements(level);

        res.json({
            success: true,
            data: requirements
        });
    } catch (error) {
        console.error('Get KYC requirements error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve KYC requirements',
            error: error.message
        });
    }
});

// @route   POST /api/v1/kyc/submit
// @desc    Submit KYC information (Level 1 - Basic Info)
// @access  Private
router.post('/submit', kycSubmitLimiter, [
    auth,
    body('firstName').trim().notEmpty().withMessage('First name is required'),
    body('lastName').trim().notEmpty().withMessage('Last name is required'),
    body('dateOfBirth').isISO8601().withMessage('Valid date of birth is required'),
    body('country').trim().notEmpty().withMessage('Country is required'),
    body('phoneNumber').optional().matches(/^\+?[1-9]\d{1,14}$/).withMessage('Invalid phone number')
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

        const userId = req.user.user_id;
        const { firstName, lastName, dateOfBirth, country, phoneNumber } = req.body;
        
        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Update user information
        await user.update({
            first_name: firstName,
            last_name: lastName,
            date_of_birth: new Date(dateOfBirth),
            country: country,
            phone: phoneNumber || user.phone,
            kyc_level: 1
        });

        // Create Sumsub applicant if configured
        if (kycService.isConfigured) {
            await kycService.createApplicant(user);
        }

        // TODO: Create notification when Notification model is available
        // await Notification.createNotification({
        //     userId: user.id,
        //     type: 'kyc',
        //     priority: 'medium',
        //     title: 'KYC Level 1 Submitted',
        //     message: 'Your basic information has been submitted for verification.',
        //     icon: '📝'
        // });

        res.json({
            success: true,
            message: 'KYC Level 1 information submitted successfully',
            data: {
                kycStatus: user.kyc_status,
                kycLevel: user.kyc_level
            }
        });
    } catch (error) {
        console.error('KYC submission error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to submit KYC information',
            error: error.message
        });
    }
});

// @route   POST /api/v1/kyc/upload
// @desc    Upload KYC documents (Level 2 & 3)
// @access  Private
router.post('/upload', kycUploadLimiter, auth, upload.array('documents', 5), async (req, res) => {
    try {
        console.log('KYC Upload - Request received');
        console.log('Request body:', req.body);
        console.log('Files:', req.files ? req.files.map(f => ({ name: f.originalname, size: f.size, mimetype: f.mimetype })) : 'No files');
        
        const userId = req.user.user_id;
        const { documentType } = req.body;
        const files = req.files;
        
        console.log('User ID:', userId, 'Type:', typeof userId);
        console.log('Document Type:', documentType);

        if (!files || files.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No files uploaded'
            });
        }

        if (!documentType) {
            return res.status(400).json({
                success: false,
                message: 'Document type is required'
            });
        }

        const validTypes = ['id', 'passport', 'license', 'selfie', 'address'];
        if (!validTypes.includes(documentType)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid document type'
            });
        }

        // Try multiple approaches to get allowed values
        let dbDocumentType = null;
        let allowedValues = [];
        
        // Approach 1: Query existing values in the table to see what's being used
        try {
            const [existingDocs] = await db.sequelize.query(`
                SELECT DISTINCT document_type 
                FROM kyc_documents 
                WHERE document_type IS NOT NULL
            `);
            
            if (existingDocs && existingDocs.length > 0) {
                allowedValues = existingDocs.map(row => row.document_type || row.DOCUMENT_TYPE).filter(Boolean);
                console.log('Found existing document_type values in table:', allowedValues);
            }
        } catch (err) {
            console.warn('Could not query existing document types:', err.message);
        }
        
        // Approach 2: Query CHECK constraint using SQL Server system tables
        // The constraint name from the error is: CK__kyc_docum__docum__41EDCAC5
        try {
            // Use sys.check_constraints (SQL Server specific)
            const [results] = await db.sequelize.query(`
                SELECT definition 
                FROM sys.check_constraints 
                WHERE name = 'CK__kyc_docum__docum__41EDCAC5'
            `);
            
            console.log('Constraint query results (sys.check_constraints):', results);
            
            if (results && Array.isArray(results) && results.length > 0) {
                const definition = results[0].definition || results[0].DEFINITION || results[0].Definition;
                console.log('CHECK constraint definition:', definition);
                
                if (definition) {
                    // Extract allowed values - SQL Server format can be:
                    // ([document_type]='value1' OR [document_type]='value2')
                    // OR: ([document_type] IN ('value1','value2'))
                    
                    // Try IN clause first
                    const inMatch = definition.match(/IN\s*\(([^)]+)\)/i);
                    if (inMatch) {
                        const valuesStr = inMatch[1];
                        const constraintValues = valuesStr
                            .split(',')
                            .map(v => v.trim())
                            .map(v => v.replace(/^['"]|['"]$/g, ''))
                            .filter(v => v.length > 0);
                        
                        allowedValues = [...new Set([...allowedValues, ...constraintValues])];
                        console.log('Allowed values from IN clause:', constraintValues);
                    } else {
                        // Try OR clause pattern: [column]=N'value' (SQL Server Unicode format)
                        // Format: ([document_type]=N'proof_address' OR [document_type]=N'selfie' ...)
                        // Extract all N'value' patterns from the definition
                        const valueMatches = definition.match(/N'([^']+)'/gi);
                        if (valueMatches && valueMatches.length > 0) {
                            const constraintValues = valueMatches.map(m => {
                                // Extract value from N'value' format
                                const match = m.match(/N'([^']+)'/i);
                                return match ? match[1] : null;
                            }).filter(Boolean);
                            
                            allowedValues = [...new Set([...allowedValues, ...constraintValues])];
                            console.log('Allowed values from OR clause (N\'value\' format):', constraintValues);
                        } else {
                            // Fallback: try 'value' format (without N prefix)
                            const valueMatches2 = definition.match(/'([^']+)'/gi);
                            if (valueMatches2 && valueMatches2.length > 0) {
                                const constraintValues = valueMatches2.map(m => {
                                    const match = m.match(/'([^']+)'/i);
                                    return match ? match[1] : null;
                                }).filter(Boolean);
                                
                                allowedValues = [...new Set([...allowedValues, ...constraintValues])];
                                console.log('Allowed values from OR clause (\'value\' format):', constraintValues);
                            }
                        }
                    }
                    
                    console.log('Combined allowed values:', allowedValues);
                }
            }
        } catch (constraintError) {
            console.warn('Could not query sys.check_constraints:', constraintError.message);
        }
        
        // If we have allowed values, map the frontend type to one of them
        if (allowedValues.length > 0) {
            const lowerDocType = documentType.toLowerCase();
            
            // Try exact match first
            dbDocumentType = allowedValues.find(v => v.toLowerCase() === lowerDocType);
            
            // Try partial match
            if (!dbDocumentType) {
                dbDocumentType = allowedValues.find(v => 
                    v.toLowerCase().includes(lowerDocType) || 
                    lowerDocType.includes(v.toLowerCase())
                );
            }
            
            // Smart matching based on actual allowed values
            if (!dbDocumentType) {
                // Map frontend types to allowed database values
                // Allowed values: proof_address, selfie, id_back, id_front
                if (lowerDocType === 'id' || lowerDocType === 'passport') {
                    dbDocumentType = allowedValues.find(v => 
                        v.toLowerCase().includes('id_front') || 
                        v.toLowerCase().includes('id_back') ||
                        v.toLowerCase().includes('id')
                    ) || allowedValues.find(v => v.toLowerCase().includes('front')) || allowedValues[0];
                } else if (lowerDocType === 'license') {
                    dbDocumentType = allowedValues.find(v => 
                        v.toLowerCase().includes('id_back') || 
                        v.toLowerCase().includes('id_front')
                    ) || allowedValues[0];
                } else if (lowerDocType === 'selfie') {
                    dbDocumentType = allowedValues.find(v => v.toLowerCase().includes('selfie')) || allowedValues[0];
                } else if (lowerDocType === 'address') {
                    dbDocumentType = allowedValues.find(v => 
                        v.toLowerCase().includes('proof_address') || 
                        v.toLowerCase().includes('address') ||
                        v.toLowerCase().includes('proof')
                    ) || allowedValues[0];
                } else {
                    dbDocumentType = allowedValues[0];
                }
            }
        } else {
            // If we couldn't find allowed values, try to insert with the original value
            // If that fails, we'll try common alternatives
            dbDocumentType = documentType;
            console.warn('No constraint values found, using original document type:', documentType);
            console.warn('Will attempt to insert. If it fails due to CHECK constraint, try common alternatives.');
        }
        
        console.log('Final mapped document type:', documentType, '->', dbDocumentType);

        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Upload files to storage and create document records
        const uploadedDocs = [];
        for (const file of files) {
            try {
                console.log('Uploading file:', file.originalname, 'Size:', file.size);
                const result = await storageService.uploadFile(file, 'kyc', userId);
                console.log('Upload result:', result);
                
                if (result.success) {
                    // Create KYCDocument record in database
                    console.log('Creating KYCDocument record for user:', userId);
                    
                        try {
                            const kycDocData = {
                                user_id: parseInt(userId),
                                document_type: dbDocumentType, // Use mapped document type
                                file_path: result.url || result.key || result.path,
                                file_name: file.originalname || 'unknown',
                                status: 'pending',
                                uploaded_at: new Date()
                            };
                            console.log('Attempting to create KYCDocument with data:', JSON.stringify(kycDocData, null, 2));
                            console.log('Document type being used:', dbDocumentType);
                            console.log('Allowed values found:', allowedValues);
                            
                            const kycDoc = await KYCDocument.create(kycDocData);
                            console.log('KYCDocument created successfully with ID:', kycDoc.id);
                    
                        uploadedDocs.push({
                            id: kycDoc.id,
                            type: documentType,
                            url: result.url || result.key || result.path,
                            key: result.key,
                            status: 'pending',
                            uploadedAt: kycDoc.uploaded_at || new Date()
                        });
                    } catch (dbError) {
                        console.error('Error creating KYCDocument in database:', dbError);
                        console.error('Database error details:', {
                            message: dbError.message,
                            name: dbError.name,
                            originalMessage: dbError.original?.message,
                            errors: dbError.errors,
                            stack: dbError.stack
                        });
                        
                        // If it's a CHECK constraint error, try common alternative values
                        if (dbError.message && dbError.message.includes('CHECK constraint')) {
                            console.error('CHECK CONSTRAINT VIOLATION!');
                            console.error('Tried to insert document_type:', dbDocumentType);
                            console.error('Allowed values we found:', allowedValues);
                            
                            // Query constraint using sys.check_constraints to get actual allowed values
                            let actualAllowedValues = [];
                            try {
                                const [constraintResults] = await db.sequelize.query(`
                                    SELECT definition 
                                    FROM sys.check_constraints 
                                    WHERE name = 'CK__kyc_docum__docum__41EDCAC5'
                                `);
                                
                                if (constraintResults && constraintResults.length > 0) {
                                    const definition = constraintResults[0].definition || constraintResults[0].DEFINITION;
                                    console.log('Constraint definition from sys.check_constraints:', definition);
                                    
                                    // Parse IN clause
                                    const inMatch = definition.match(/IN\s*\(([^)]+)\)/i);
                                    if (inMatch) {
                                        const valuesStr = inMatch[1];
                                        actualAllowedValues = valuesStr
                                            .split(',')
                                            .map(v => v.trim())
                                            .map(v => v.replace(/^['"]|['"]$/g, ''))
                                            .filter(v => v.length > 0);
                                        console.log('Actual allowed values from constraint:', actualAllowedValues);
                                    } else {
                                        // Parse OR clause
                                        const orMatches = definition.match(/\['?document_type'?\]\s*=\s*'([^']+)'/gi);
                                        if (orMatches) {
                                            actualAllowedValues = orMatches.map(m => {
                                                const match = m.match(/'([^']+)'/);
                                                return match ? match[1] : null;
                                            }).filter(Boolean);
                                            console.log('Actual allowed values from OR clause:', actualAllowedValues);
                                        }
                                    }
                                }
                            } catch (queryErr) {
                                console.error('Could not query constraint:', queryErr.message);
                            }
                            
                            // Try alternative values
                            const alternativesToTry = actualAllowedValues.length > 0 
                                ? actualAllowedValues 
                                : ['passport', 'national_id', 'driver_license', 'selfie', 'address_proof', 'id', 'license', 'address', documentType];
                            
                            let retrySuccess = false;
                            for (const altValue of alternativesToTry) {
                                if (altValue === dbDocumentType) continue; // Already tried
                                
                                try {
                                    console.log(`Retrying with document_type: ${altValue}`);
                                    const retryDocData = {
                                        user_id: parseInt(userId),
                                        document_type: altValue,
                                        file_path: result.url || result.key || result.path,
                                        file_name: file.originalname || 'unknown',
                                        status: 'pending',
                                        uploaded_at: new Date()
                                    };
                                    
                                    const retryKycDoc = await KYCDocument.create(retryDocData);
                                    console.log(`✅ Success with document_type: ${altValue}, ID: ${retryKycDoc.id}`);
                                    
                                    uploadedDocs.push({
                                        id: retryKycDoc.id,
                                        type: documentType,
                                        url: result.url || result.key || result.path,
                                        key: result.key,
                                        status: 'pending',
                                        uploadedAt: retryKycDoc.uploaded_at || new Date()
                                    });
                                    
                                    dbDocumentType = altValue; // Update for next file
                                    retrySuccess = true;
                                    break; // Success, exit retry loop
                                } catch (retryError) {
                                    console.warn(`Retry with ${altValue} failed:`, retryError.message);
                                }
                            }
                            
                            if (!retrySuccess) {
                                throw new Error(`Failed to save document: CHECK constraint violation. Tried values: ${[...new Set([dbDocumentType, ...alternativesToTry])].join(', ')}`);
                            }
                        } else {
                            // Non-constraint error, throw it
                            throw new Error(`Failed to save document to database: ${dbError.message || dbError.original?.message || 'Unknown database error'}`);
                        }
                    }
                } else {
                    console.error('Upload failed:', result.error || result.message || 'Unknown error');
                    throw new Error(result.error || result.message || 'File upload failed');
                }
            } catch (uploadError) {
                console.error('Error in file upload loop:', uploadError);
                console.error('Upload error details:', {
                    message: uploadError.message,
                    name: uploadError.name,
                    stack: uploadError.stack
                });
                throw uploadError;
            }
        }

        // Update user KYC status
        if (uploadedDocs.length > 0) {
            // Query allowed kyc_status values from users table CHECK constraint
            let allowedStatusValues = ['pending', 'approved', 'rejected'];
            try {
                const [statusResults] = await db.sequelize.query(`
                    SELECT definition 
                    FROM sys.check_constraints 
                    WHERE name = 'CK__users__kyc_statu__71D1E811'
                `);
                
                if (statusResults && statusResults.length > 0) {
                    const statusDefinition = statusResults[0].definition || statusResults[0].DEFINITION;
                    console.log('User kyc_status constraint definition:', statusDefinition);
                    
                    // Parse allowed status values (format: N'value' or 'value')
                    const statusMatches = statusDefinition.match(/N'([^']+)'/gi);
                    if (statusMatches && statusMatches.length > 0) {
                        allowedStatusValues = statusMatches.map(m => {
                            const match = m.match(/N'([^']+)'/i);
                            return match ? match[1] : null;
                        }).filter(Boolean);
                        console.log('Allowed kyc_status values (N\'value\' format):', allowedStatusValues);
                    } else {
                        // Fallback: try 'value' format (without N prefix)
                        const statusMatches2 = statusDefinition.match(/'([^']+)'/gi);
                        if (statusMatches2 && statusMatches2.length > 0) {
                            allowedStatusValues = statusMatches2.map(m => {
                                const match = m.match(/'([^']+)'/i);
                                return match ? match[1] : null;
                            }).filter(Boolean);
                            console.log('Allowed kyc_status values (\'value\' format):', allowedStatusValues);
                        }
                    }
                }
            } catch (statusErr) {
                console.warn('Could not query kyc_status constraint:', statusErr.message);
            }
            
            // Use 'pending' if 'submitted' is not allowed, otherwise use 'submitted'
            const newStatus = allowedStatusValues.includes('submitted') ? 'submitted' : 
                             allowedStatusValues.includes('pending') ? 'pending' : 
                             allowedStatusValues[0];
            
            user.kyc_status = newStatus;
            console.log('Setting user kyc_status to:', newStatus, '(allowed values:', allowedStatusValues, ')');
            
            // Update KYC level based on documents
            if (documentType === 'selfie' || documentType === 'address') {
                user.kyc_level = Math.max(user.kyc_level || 0, 3);
            } else {
                user.kyc_level = Math.max(user.kyc_level || 0, 2);
            }

            try {
                await user.save();
                console.log('User KYC status updated successfully');
            } catch (saveError) {
                console.error('Error saving user KYC status:', saveError.message);
                // If save fails due to constraint, try with 'pending'
                if (saveError.message && saveError.message.includes('CHECK constraint')) {
                    user.kyc_status = 'pending';
                    await user.save();
                    console.log('User KYC status set to pending as fallback');
                } else {
                    throw saveError;
                }
            }
        }

        // Create notification (if service exists)
        try {
            // TODO: Uncomment when Notification service is available
            // const Notification = require('../models').Notification;
            // if (Notification && Notification.createNotification) {
            //     await Notification.createNotification({
            //         userId: user.id,
            //         type: 'kyc',
            //         priority: 'medium',
            //         title: 'KYC Documents Uploaded',
            //         message: `Your ${documentType} documents have been uploaded and are under review.`,
            //         icon: '📄'
            //     });
            // }
        } catch (notificationError) {
            // Notification service not available - skip silently
            console.log('Notification service not available');
        }

        res.json({
            success: true,
            message: 'Documents uploaded successfully',
            data: {
                uploadedCount: uploadedDocs.length,
                documents: uploadedDocs,
                kycLevel: user.kyc_level,
                kycStatus: user.kyc_status
            }
        });
    } catch (error) {
        console.error('Document upload error:', error);
        console.error('Error stack:', error.stack);
        res.status(500).json({
            success: false,
            message: 'Failed to upload documents',
            error: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
});

// @route   GET /api/v1/kyc/documents
// @desc    Get uploaded KYC documents
// @access  Private
router.get('/documents', auth, async (req, res) => {
    try {
        const userId = req.user.user_id;
        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Generate signed URLs for documents
        const documentsWithUrls = await Promise.all(
            user.kycDocuments.map(async (doc) => {
                const signedUrl = await storageService.getSignedUrl(doc.url, 3600);
                return {
                    type: doc.type,
                    status: doc.status,
                    uploadedAt: doc.uploadedAt,
                    url: signedUrl
                };
            })
        );

        res.json({
            success: true,
            data: {
                documents: documentsWithUrls
            }
        });
    } catch (error) {
        console.error('Get documents error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to retrieve documents',
            error: error.message
        });
    }
});

// @route   POST /api/v1/kyc/approve/:userId
// @desc    Approve user KYC (Admin only)
// @access  Admin
router.post('/approve/:userId', adminAuth, async (req, res) => {
    try {
        const { userId } = req.params;
        const { notes } = req.body;
        const adminId = req.user.user_id;

        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        user.kyc_status = 'approved';
        user.kycApprovedAt = Date.create();
        user.isVerified = true;

        // Approve all pending documents
        user.kycDocuments.forEach(doc => {
            if (doc.status === 'pending') {
                doc.status = 'approved';
            }
        });

        await user.save();

        // Send approval email
        await emailService.sendKYCApprovalEmail(user);

        // Create notification
        await Notification.notifyUser(user.id, 'kyc_approved', {});

        res.json({
            success: true,
            message: 'KYC approved successfully',
            data: {
                userId: user.id,
                kycStatus: user.kyc_status,
                kycLevel: user.kycLevel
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

// @route   POST /api/v1/kyc/reject/:userId
// @desc    Reject user KYC (Admin only)
// @access  Admin
router.post('/reject/:userId', [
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

        const { userId } = req.params;
        const { reason } = req.body;
        const adminId = req.user.user_id;

        const user = await User.findByPk(userId);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        user.kyc_status = 'rejected';

        // Reject pending documents
        user.kycDocuments.forEach(doc => {
            if (doc.status === 'pending') {
                doc.status = 'rejected';
            }
        });

        await user.save();

        // Send rejection email
        await emailService.sendKYCRejectionEmail(user, reason);

        // Create notification
        await Notification.createNotification({
            userId: user.id,
            type: 'kyc',
            priority: 'high',
            title: 'KYC Verification Issue',
            message: `Your KYC verification was rejected. Reason: ${reason}`,
            icon: '❌'
        });

        res.json({
            success: true,
            message: 'KYC rejected',
            data: {
                userId: user.id,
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

module.exports = router;




