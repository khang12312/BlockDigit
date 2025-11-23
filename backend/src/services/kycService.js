const axios = require('axios');
const crypto = require('crypto');

/**
 * KYC Verification Service
 * Integrates with Sumsub for identity verification
 */
class KYCService {
    constructor() {
        this.appToken = process.env.SUMSUB_APP_TOKEN;
        this.secretKey = process.env.SUMSUB_SECRET_KEY;
        this.baseUrl = process.env.SUMSUB_BASE_URL || 'https://api.sumsub.com';
        this.isConfigured = !!(this.appToken && this.secretKey);
        
        if (!this.isConfigured) {
            console.warn('⚠️ Sumsub KYC service not configured. Set SUMSUB_APP_TOKEN and SUMSUB_SECRET_KEY.');
        } else {
            console.log('✅ Sumsub KYC service initialized');
        }
    }

    /**
     * Generate Sumsub signature for API requests
     * @param {string} method - HTTP method
     * @param {string} path - API path
     * @param {number} timestamp - Unix timestamp
     * @param {string} body - Request body
     * @returns {string} Signature
     */
    generateSignature(method, path, timestamp, body = '') {
        const data = timestamp + method.toUpperCase() + path + body;
        return crypto
            .createHmac('sha256', this.secretKey)
            .update(data)
            .digest('hex');
    }

    /**
     * Create applicant in Sumsub
     * @param {Object} user - User data
     * @returns {Promise<Object>}
     */
    async createApplicant(user) {
        if (!this.isConfigured) {
            return {
                success: false,
                message: 'KYC service not configured',
                mockApplicantId: `mock_${user._id}`
            };
        }

        try {
            const timestamp = Math.floor(Date.now() / 1000);
            const path = '/resources/applicants';
            const method = 'POST';
            
            const body = JSON.stringify({
                externalUserId: user._id.toString(),
                email: user.email,
                phone: user.phoneNumber,
                fixedInfo: {
                    firstName: user.firstName,
                    lastName: user.lastName,
                    dob: user.dateOfBirth,
                    country: user.country
                }
            });

            const signature = this.generateSignature(method, path, timestamp, body);

            const response = await axios.post(`${this.baseUrl}${path}`, body, {
                headers: {
                    'Content-Type': 'application/json',
                    'X-App-Token': this.appToken,
                    'X-App-Access-Sig': signature,
                    'X-App-Access-Ts': timestamp
                }
            });

            return {
                success: true,
                applicantId: response.data.id,
                data: response.data
            };
        } catch (error) {
            console.error('Create applicant error:', error.response?.data || error.message);
            return {
                success: false,
                error: error.response?.data || error.message
            };
        }
    }

    /**
     * Get applicant status
     * @param {string} applicantId - Sumsub applicant ID
     * @returns {Promise<Object>}
     */
    async getApplicantStatus(applicantId) {
        if (!this.isConfigured) {
            return {
                success: false,
                message: 'KYC service not configured',
                mockStatus: 'pending'
            };
        }

        try {
            const timestamp = Math.floor(Date.now() / 1000);
            const path = `/resources/applicants/${applicantId}/status`;
            const method = 'GET';
            
            const signature = this.generateSignature(method, path, timestamp);

            const response = await axios.get(`${this.baseUrl}${path}`, {
                headers: {
                    'X-App-Token': this.appToken,
                    'X-App-Access-Sig': signature,
                    'X-App-Access-Ts': timestamp
                }
            });

            return {
                success: true,
                status: response.data.reviewStatus,
                data: response.data
            };
        } catch (error) {
            console.error('Get applicant status error:', error.response?.data || error.message);
            return {
                success: false,
                error: error.response?.data || error.message
            };
        }
    }

    /**
     * Generate access token for applicant (for frontend SDK)
     * @param {string} externalUserId - User ID
     * @param {number} ttlInSecs - Token TTL in seconds
     * @returns {Promise<Object>}
     */
    async generateAccessToken(externalUserId, ttlInSecs = 600) {
        if (!this.isConfigured) {
            return {
                success: false,
                message: 'KYC service not configured',
                mockToken: 'mock_access_token_' + Date.now()
            };
        }

        try {
            const timestamp = Math.floor(Date.now() / 1000);
            const path = `/resources/accessTokens`;
            const method = 'POST';
            
            const body = JSON.stringify({
                userId: externalUserId,
                ttlInSecs
            });

            const signature = this.generateSignature(method, path, timestamp, body);

            const response = await axios.post(`${this.baseUrl}${path}`, body, {
                headers: {
                    'Content-Type': 'application/json',
                    'X-App-Token': this.appToken,
                    'X-App-Access-Sig': signature,
                    'X-App-Access-Ts': timestamp
                }
            });

            return {
                success: true,
                token: response.data.token,
                userId: response.data.userId
            };
        } catch (error) {
            console.error('Generate access token error:', error.response?.data || error.message);
            return {
                success: false,
                error: error.response?.data || error.message
            };
        }
    }

    /**
     * Verify webhook signature
     * @param {string} payload - Webhook payload
     * @param {string} signature - Webhook signature
     * @returns {boolean}
     */
    verifyWebhookSignature(payload, signature) {
        if (!this.isConfigured) {
            return true; // Allow in development
        }

        const expectedSignature = crypto
            .createHmac('sha256', this.secretKey)
            .update(payload)
            .digest('hex');

        return signature === expectedSignature;
    }

    /**
     * Process webhook event
     * @param {Object} event - Webhook event data
     * @returns {Object}
     */
    processWebhookEvent(event) {
        const { type, applicantId, reviewStatus, externalUserId } = event;

        return {
            type,
            applicantId,
            externalUserId,
            status: reviewStatus,
            timestamp: new Date()
        };
    }

    /**
     * Manual KYC approval (admin function)
     * @param {string} userId - User ID
     * @param {string} adminId - Admin ID
     * @param {string} notes - Approval notes
     * @returns {Object}
     */
    async manualApproval(userId, adminId, notes = '') {
        return {
            success: true,
            userId,
            approvedBy: adminId,
            approvedAt: new Date(),
            notes,
            method: 'manual'
        };
    }

    /**
     * Manual KYC rejection (admin function)
     * @param {string} userId - User ID
     * @param {string} adminId - Admin ID
     * @param {string} reason - Rejection reason
     * @returns {Object}
     */
    async manualRejection(userId, adminId, reason) {
        return {
            success: true,
            userId,
            rejectedBy: adminId,
            rejectedAt: new Date(),
            reason,
            method: 'manual'
        };
    }

    /**
     * Get KYC requirements by level
     * @param {number} level - KYC level (1, 2, or 3)
     * @returns {Object}
     */
    getKYCRequirements(level) {
        const requirements = {
            1: {
                level: 1,
                name: 'Basic Verification',
                documents: ['Personal Information'],
                limits: {
                    dailyWithdrawal: 100,
                    monthlyWithdrawal: 1000
                },
                description: 'Basic account information required'
            },
            2: {
                level: 2,
                name: 'Identity Verification',
                documents: ['ID Card', 'Passport', 'Driver License'],
                limits: {
                    dailyWithdrawal: 5000,
                    monthlyWithdrawal: 50000
                },
                description: 'Government-issued ID required'
            },
            3: {
                level: 3,
                name: 'Enhanced Verification',
                documents: ['ID Card', 'Selfie', 'Proof of Address'],
                limits: {
                    dailyWithdrawal: 50000,
                    monthlyWithdrawal: 500000
                },
                description: 'Full identity verification with liveness check'
            }
        };

        return requirements[level] || requirements[1];
    }
}

module.exports = new KYCService();
