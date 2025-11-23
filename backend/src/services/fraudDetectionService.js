const SecurityLog = require('../models/SecurityLog');
const User = require('../models/User');
const geoip = require('geoip-lite');
const UAParser = require('ua-parser-js');

class FraudDetectionService {
    /**
     * Analyze login attempt for suspicious activity
     */
    async analyzeLoginAttempt(userId, ipAddress, userAgent) {
        let riskScore = 0;
        const flags = [];

        // Get user's login history
        const recentLogins = await SecurityLog.find({
            userId,
            eventType: { $in: ['login_success', 'login_failed'] },
            createdAt: { $gt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } // Last 7 days
        }).sort({ createdAt: -1 }).limit(50);

        // Check for new IP address
        const knownIPs = [...new Set(recentLogins.map(log => log.ipAddress))];
        if (!knownIPs.includes(ipAddress)) {
            riskScore += 20;
            flags.push('new_ip_address');
        }

        // Check for new device/browser
        const parser = new UAParser(userAgent);
        const deviceInfo = {
            browser: parser.getBrowser().name,
            os: parser.getOS().name,
            device: parser.getDevice().type || 'desktop'
        };

        const knownDevices = recentLogins.map(log => 
            `${log.deviceInfo?.browser}-${log.deviceInfo?.os}`
        );
        const currentDevice = `${deviceInfo.browser}-${deviceInfo.os}`;
        
        if (!knownDevices.includes(currentDevice)) {
            riskScore += 15;
            flags.push('new_device');
        }

        // Check for multiple failed login attempts
        const recentFailures = recentLogins.filter(
            log => log.eventType === 'login_failed' &&
            log.createdAt > new Date(Date.now() - 60 * 60 * 1000) // Last hour
        );

        if (recentFailures.length >= 3) {
            riskScore += 30;
            flags.push('multiple_failed_attempts');
        }

        // Check for rapid location changes
        const geo = geoip.lookup(ipAddress);
        if (geo && recentLogins.length > 0) {
            const lastLogin = recentLogins[0];
            if (lastLogin.location && lastLogin.location.country !== geo.country) {
                const timeDiff = (new Date() - new Date(lastLogin.createdAt)) / 1000 / 60; // minutes
                if (timeDiff < 60) { // Less than 1 hour
                    riskScore += 40;
                    flags.push('impossible_travel');
                }
            }
        }

        // Check for login from high-risk country
        const highRiskCountries = ['CN', 'RU', 'KP', 'IR']; // Example list
        if (geo && highRiskCountries.includes(geo.country)) {
            riskScore += 25;
            flags.push('high_risk_country');
        }

        return {
            riskScore: Math.min(riskScore, 100),
            flags,
            location: geo ? {
                country: geo.country,
                city: geo.city,
                region: geo.region
            } : null,
            deviceInfo,
            shouldBlock: riskScore >= 70,
            shouldChallenge: riskScore >= 40 && riskScore < 70
        };
    }

    /**
     * Analyze withdrawal request for fraud
     */
    async analyzeWithdrawal(userId, amount, walletAddress, ipAddress) {
        let riskScore = 0;
        const flags = [];

        const user = await User.findById(userId);
        
        // Check if account is new
        const accountAge = (new Date() - new Date(user.createdAt)) / 1000 / 60 / 60 / 24; // days
        if (accountAge < 7) {
            riskScore += 30;
            flags.push('new_account');
        }

        // Check for large withdrawal
        const userBalance = user.wallet?.balance || 0;
        if (amount > userBalance * 0.8) {
            riskScore += 25;
            flags.push('large_withdrawal');
        }

        // Check withdrawal frequency
        const recentWithdrawals = await SecurityLog.find({
            userId,
            eventType: 'withdrawal_request',
            createdAt: { $gt: new Date(Date.now() - 24 * 60 * 60 * 1000) } // Last 24 hours
        });

        if (recentWithdrawals.length >= 3) {
            riskScore += 35;
            flags.push('frequent_withdrawals');
        }

        // Check if wallet address is new
        const previousWithdrawals = await SecurityLog.find({
            userId,
            eventType: 'withdrawal_approved',
            'metadata.walletAddress': walletAddress
        });

        if (previousWithdrawals.length === 0) {
            riskScore += 20;
            flags.push('new_wallet_address');
        }

        // Check for recent password change
        const recentPasswordChange = await SecurityLog.findOne({
            userId,
            eventType: 'password_change',
            createdAt: { $gt: new Date(Date.now() - 24 * 60 * 60 * 1000) }
        });

        if (recentPasswordChange) {
            riskScore += 40;
            flags.push('recent_password_change');
        }

        return {
            riskScore: Math.min(riskScore, 100),
            flags,
            shouldBlock: riskScore >= 80,
            shouldReview: riskScore >= 50 && riskScore < 80,
            requiresAdditionalVerification: riskScore >= 40
        };
    }

    /**
     * Log security event
     */
    async logSecurityEvent(userId, eventType, ipAddress, userAgent, metadata = {}) {
        try {
            const analysis = await this.analyzeLoginAttempt(userId, ipAddress, userAgent);

            const securityLog = new SecurityLog({
                userId,
                eventType,
                ipAddress,
                userAgent,
                location: analysis.location,
                deviceInfo: analysis.deviceInfo,
                metadata,
                riskScore: analysis.riskScore,
                flagged: analysis.riskScore >= 50,
                flagReason: analysis.flags.join(', ')
            });

            await securityLog.save();

            return {
                logged: true,
                riskScore: analysis.riskScore,
                shouldBlock: analysis.shouldBlock,
                shouldChallenge: analysis.shouldChallenge
            };
        } catch (error) {
            console.error('Error logging security event:', error);
            return { logged: false, error: error.message };
        }
    }

    /**
     * Get user's security activity
     */
    async getUserSecurityActivity(userId, limit = 50) {
        return await SecurityLog.find({ userId })
            .sort({ createdAt: -1 })
            .limit(limit)
            .select('-__v');
    }

    /**
     * Get flagged activities
     */
    async getFlaggedActivities(limit = 100) {
        return await SecurityLog.find({ flagged: true })
            .populate('userId', 'email username')
            .sort({ createdAt: -1 })
            .limit(limit);
    }

    /**
     * Check if user should be locked
     */
    async shouldLockAccount(userId) {
        const recentFailures = await SecurityLog.find({
            userId,
            eventType: 'login_failed',
            createdAt: { $gt: new Date(Date.now() - 60 * 60 * 1000) } // Last hour
        });

        return recentFailures.length >= 5;
    }
}

module.exports = new FraudDetectionService();
