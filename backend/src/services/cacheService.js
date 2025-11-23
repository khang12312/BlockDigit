// Redis disabled - using in-memory cache as fallback
// const { getRedisClient } = require('../config/redis');

class CacheService {
    constructor() {
        this.defaultTTL = 3600; // 1 hour
        this.cache = new Map(); // In-memory cache fallback
        this.timers = new Map(); // TTL timers
        console.log('⚠️  CacheService: Using in-memory cache (Redis disabled)');
    }

    async get(key) {
        try {
            // Redis disabled - use in-memory cache
            const cached = this.cache.get(key);
            return cached || null;
        } catch (error) {
            console.error('Cache get error:', error);
            return null;
        }
    }

    async set(key, value, ttl = this.defaultTTL) {
        try {
            // Redis disabled - use in-memory cache
            this.cache.set(key, value);
            
            // Clear existing timer
            if (this.timers.has(key)) {
                clearTimeout(this.timers.get(key));
            }
            
            // Set TTL timer
            const timer = setTimeout(() => {
                this.cache.delete(key);
                this.timers.delete(key);
            }, ttl * 1000);
            
            this.timers.set(key, timer);
            return true;
        } catch (error) {
            console.error('Cache set error:', error);
            return false;
        }
    }

    async del(key) {
        try {
            // Redis disabled - use in-memory cache
            if (this.timers.has(key)) {
                clearTimeout(this.timers.get(key));
                this.timers.delete(key);
            }
            this.cache.delete(key);
            return true;
        } catch (error) {
            console.error('Cache delete error:', error);
            return false;
        }
    }

    async exists(key) {
        try {
            // Redis disabled - use in-memory cache
            return this.cache.has(key);
        } catch (error) {
            console.error('Cache exists error:', error);
            return false;
        }
    }

    async flush() {
        try {
            // Redis disabled - use in-memory cache
            this.timers.forEach(timer => clearTimeout(timer));
            this.timers.clear();
            this.cache.clear();
            return true;
        } catch (error) {
            console.error('Cache flush error:', error);
            return false;
        }
    }

    // Conversion rate specific methods
    async getConversionRate() {
        return await this.get('conversion_rate');
    }

    async setConversionRate(rate, ttl = 86400) { // 24 hours
        return await this.set('conversion_rate', rate, ttl);
    }

    // User session cache
    async getUserSession(userId) {
        return await this.get(`user_session:${userId}`);
    }

    async setUserSession(userId, sessionData, ttl = 3600) {
        return await this.set(`user_session:${userId}`, sessionData, ttl);
    }

    async deleteUserSession(userId) {
        return await this.del(`user_session:${userId}`);
    }

    // Mining stats cache
    async getMiningStats(userId) {
        return await this.get(`mining_stats:${userId}`);
    }

    async setMiningStats(userId, stats, ttl = 300) { // 5 minutes
        return await this.set(`mining_stats:${userId}`, stats, ttl);
    }

    // Crypto prices cache
    async getCryptoPrices() {
        return await this.get('crypto_prices');
    }

    async setCryptoPrices(prices, ttl = 60) { // 1 minute
        return await this.set('crypto_prices', prices, ttl);
    }

    // Wallet balance cache
    async getWalletBalance(walletId) {
        return await this.get(`wallet_balance:${walletId}`);
    }

    async setWalletBalance(walletId, balance, ttl = 300) { // 5 minutes
        return await this.set(`wallet_balance:${walletId}`, balance, ttl);
    }

    async invalidateWalletBalance(walletId) {
        return await this.del(`wallet_balance:${walletId}`);
    }
}

module.exports = new CacheService();
