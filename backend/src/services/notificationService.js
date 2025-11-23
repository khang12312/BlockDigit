const admin = require('firebase-admin');
const Notification = require('../models/Notification');

class NotificationService {
    constructor() {
        this.initialized = false;
    }

    /**
     * Initialize Firebase Admin SDK
     */
    initialize() {
        if (this.initialized) return;

        try {
            // Check if Firebase credentials are provided
            if (process.env.FIREBASE_PROJECT_ID && 
                process.env.FIREBASE_PRIVATE_KEY && 
                process.env.FIREBASE_CLIENT_EMAIL) {
                
                const serviceAccount = {
                    projectId: process.env.FIREBASE_PROJECT_ID,
                    privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
                    clientEmail: process.env.FIREBASE_CLIENT_EMAIL
                };

                admin.initializeApp({
                    credential: admin.credential.cert(serviceAccount)
                });

                this.initialized = true;
                console.log('✅ Firebase Admin SDK initialized');
            } else {
                console.log('⚠️ Firebase credentials not found. Push notifications disabled.');
            }
        } catch (error) {
            console.error('❌ Firebase initialization error:', error.message);
        }
    }

    /**
     * Send push notification to a single device
     */
    async sendToDevice(fcmToken, title, body, data = {}) {
        if (!this.initialized) {
            console.log('Push notifications not initialized');
            return { success: false, message: 'Firebase not initialized' };
        }

        try {
            const message = {
                notification: {
                    title,
                    body
                },
                data: {
                    ...data,
                    timestamp: new Date().toISOString()
                },
                token: fcmToken
            };

            const response = await admin.messaging().send(message);
            
            return {
                success: true,
                messageId: response
            };
        } catch (error) {
            console.error('Push notification error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Send push notification to multiple devices
     */
    async sendToMultipleDevices(fcmTokens, title, body, data = {}) {
        if (!this.initialized) {
            return { success: false, message: 'Firebase not initialized' };
        }

        try {
            const message = {
                notification: {
                    title,
                    body
                },
                data: {
                    ...data,
                    timestamp: new Date().toISOString()
                },
                tokens: fcmTokens
            };

            const response = await admin.messaging().sendMulticast(message);
            
            return {
                success: true,
                successCount: response.successCount,
                failureCount: response.failureCount,
                responses: response.responses
            };
        } catch (error) {
            console.error('Multicast notification error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Send notification to topic
     */
    async sendToTopic(topic, title, body, data = {}) {
        if (!this.initialized) {
            return { success: false, message: 'Firebase not initialized' };
        }

        try {
            const message = {
                notification: {
                    title,
                    body
                },
                data: {
                    ...data,
                    timestamp: new Date().toISOString()
                },
                topic
            };

            const response = await admin.messaging().send(message);
            
            return {
                success: true,
                messageId: response
            };
        } catch (error) {
            console.error('Topic notification error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Subscribe user to topic
     */
    async subscribeToTopic(fcmTokens, topic) {
        if (!this.initialized) {
            return { success: false, message: 'Firebase not initialized' };
        }

        try {
            const tokens = Array.isArray(fcmTokens) ? fcmTokens : [fcmTokens];
            const response = await admin.messaging().subscribeToTopic(tokens, topic);
            
            return {
                success: true,
                successCount: response.successCount,
                failureCount: response.failureCount
            };
        } catch (error) {
            console.error('Subscribe to topic error:', error);
            return {
                success: false,
                error: error.message
            };
        }
    }

    /**
     * Create in-app notification
     */
    async createNotification(userId, title, message, type = 'info', data = {}) {
        try {
            // Try Sequelize model first
            const db = require('../models/sequelize');
            if (db && db.Notification) {
                const notification = await db.Notification.create({
                    user_id: userId,
                    title,
                    message,
                    type,
                    data: data,
                    is_read: false
                });
                return notification;
            }
            
            // Fallback to Mongoose model
            const Notification = require('../models/Notification');
            const notification = new Notification({
                userId,
                title,
                message,
                type,
                data,
                read: false
            });

            await notification.save();
            return notification;
        } catch (error) {
            console.error('Create notification error:', error);
            // Don't throw - notifications are not critical
            return null;
        }
    }

    /**
     * Send notification (both push and in-app)
     */
    async sendNotification(userId, title, message, type = 'info', fcmToken = null, data = {}) {
        try {
            // Create in-app notification
            const notification = await this.createNotification(userId, title, message, type, data);

            // Send push notification if FCM token provided
            if (fcmToken && this.initialized) {
                await this.sendToDevice(fcmToken, title, message, {
                    notificationId: notification._id.toString(),
                    type,
                    ...data
                });
            }

            return notification;
        } catch (error) {
            console.error('Send notification error:', error);
            throw error;
        }
    }

    /**
     * Notification templates
     */
    templates = {
        withdrawal: (amount, currency) => ({
            title: 'Withdrawal Request',
            message: `Your withdrawal request for ${amount} ${currency} has been submitted and is pending approval.`,
            type: 'transaction'
        }),
        withdrawalApproved: (amount, currency) => ({
            title: 'Withdrawal Approved',
            message: `Your withdrawal of ${amount} ${currency} has been approved and is being processed.`,
            type: 'success'
        }),
        withdrawalRejected: (amount, currency, reason) => ({
            title: 'Withdrawal Rejected',
            message: `Your withdrawal of ${amount} ${currency} was rejected. Reason: ${reason}`,
            type: 'error'
        }),
        kycApproved: () => ({
            title: 'KYC Approved',
            message: 'Your KYC verification has been approved. You can now access all features.',
            type: 'success'
        }),
        kycRejected: (reason) => ({
            title: 'KYC Rejected',
            message: `Your KYC verification was rejected. Reason: ${reason}`,
            type: 'error'
        }),
        levelCompleted: (level, reward) => ({
            title: `Level ${level} Completed!`,
            message: `Congratulations! You've completed Level ${level} and earned ${reward} USDT.z`,
            type: 'achievement'
        }),
        referralJoined: (username) => ({
            title: 'New Referral',
            message: `${username} joined using your referral code!`,
            type: 'info'
        }),
        miningReward: (amount) => ({
            title: 'Mining Reward',
            message: `You've earned ${amount} USDT.z from mining!`,
            type: 'success'
        }),
        packagePurchaseSubmitted: (packageName, amount) => ({
            title: 'Package Purchase Submitted',
            message: `Your purchase of ${packageName} for $${amount} has been received and is awaiting admin approval.`,
            type: 'info'
        }),
        packagePurchaseApproved: (packageName, amount) => ({
            title: 'Package Purchase Approved!',
            message: `Your purchase of ${packageName} for $${amount} has been approved and your mining plan is now active!`,
            type: 'success'
        }),
        packagePurchaseRejected: (packageName, amount, reason) => ({
            title: 'Package Purchase Rejected',
            message: `Your purchase of ${packageName} for $${amount} was rejected. ${reason ? `Reason: ${reason}` : 'Please contact support for details.'}`,
            type: 'error'
        }),
        securityAlert: (message) => ({
            title: 'Security Alert',
            message,
            type: 'warning'
        })
    };
}

// Initialize on module load
const notificationService = new NotificationService();
notificationService.initialize();

module.exports = notificationService;
