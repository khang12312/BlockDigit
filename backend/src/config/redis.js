const redis = require('redis');

let redisClient = null;

const connectRedis = async () => {
    try {
        const redisConfig = {
            socket: {
                host: process.env.REDIS_HOST || 'redis-14782.c11.us-east-1-3.ec2.redns.redis-cloud.com',
                port: parseInt(process.env.REDIS_PORT) || 14782
            }
        };

        // Add password if provided
        if (process.env.REDIS_PASSWORD && process.env.REDIS_PASSWORD !== 'false') {
            redisConfig.password = process.env.REDIS_PASSWORD;
        }

        redisClient = redis.createClient(redisConfig);

        redisClient.on('error', (err) => {
            console.error('Redis Client Error:', err);
        });

        redisClient.on('connect', () => {
            console.log('✅ Redis connected successfully');
        });

        redisClient.on('ready', () => {
            console.log('✅ Redis client ready');
        });

        await redisClient.connect();

        return redisClient;
    } catch (error) {
        console.error('❌ Redis connection error:', error);
        console.log('⚠️  Continuing without Redis cache...');
        return null;
    }
};

const getRedisClient = () => {
    return redisClient;
};

const closeRedis = async () => {
    if (redisClient) {
        await redisClient.quit();
        console.log('Redis connection closed');
    }
};

module.exports = {
    connectRedis,
    getRedisClient,
    closeRedis
};
