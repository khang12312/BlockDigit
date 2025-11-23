const path = require('path');
// Load environment variables FIRST before anything else
const envPath = path.join(__dirname, '../.env');
require('dotenv').config({ path: envPath });

// Debug: Verify environment variables are loaded
console.log('🔧 Environment loaded from:', envPath);
console.log('📊 NODE_ENV:', process.env.NODE_ENV);
console.log('🗄️  Database:', process.env.DB_NAME || 'blockdigit_wallet');

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

// Import Sequelize database
const db = require('./models');


// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const walletRoutes = require('./routes/wallet');
const miningRoutes = require('./routes/mining');
const referralRoutes = require('./routes/referral');
const adminRoutes = require('./routes/admin');
// const superAdminRoutes = require('./routes/superAdmin');
const payoutAdminRoutes = require('./routes/payoutAdmin');
const reportAdminRoutes = require('./routes/reportAdmin');
const notificationAdminRoutes = require('./routes/notificationAdmin');
const emailVerificationRoutes = require('./routes/emailVerification');
const kycRoutes = require('./routes/kyc');
const apiKeysRoutes = require('./routes/apiKeys');
const paymentsRoutes = require('./routes/payments');
const blockchainRoutes = require('./routes/blockchain');
const stakingRoutes = require('./routes/staking');
// const nftRoutes = require('./routes/nft');
// const sponsorshipRoutes = require('./routes/sponsorship');
const announcementsRoutes = require('./routes/announcements');
const pricingRoutes = require('./routes/pricing');
const conversionRateRoutes = require('./routes/conversionRate');
// const walletsRoutes = require('./routes/wallets');
const adminWithdrawalsRoutes = require('./routes/admin/withdrawals');
const adminConversionRateRoutes = require('./routes/admin/conversionRate');
const adminKYCRoutes = require('./routes/admin/kyc');
const adminMiningApprovalsRoutes = require('./routes/admin/miningApprovals');
// const walletSlotsRoutes = require('./routes/walletSlots');
// const depositRoutes = require('./routes/deposit');
// 2FA and Notifications - Dependencies are installed, enabling routes
const twoFactorRoutes = require('./routes/twoFactor');
// const notificationsRoutes = require('./routes/notifications');
// const analyticsRoutes = require('./routes/analytics');

// Manual Approval Workflow Routes
const withdrawalRequestsRoutes = require('./routes/withdrawalRequests');
const miningPurchasesRoutes = require('./routes/miningPurchases');
const adminWithdrawalManagementRoutes = require('./routes/admin/withdrawalManagement');
const adminPlanActivationRoutes = require('./routes/admin/planActivation');
const depositRequestsRoutes = require('./routes/depositRequests');
const adminDepositApprovalsRoutes = require('./routes/admin/depositApprovals');

// Import middleware
const errorHandler = require('./middleware/errorHandler');
const logger = require('./middleware/logger');
const { sanitizeInput, validateInput, validateTypes, sqlSanitize } = require('./middleware/sanitize');

const app = express();

// Trust proxy (required for rate limiting behind reverse proxy/load balancer)
app.set('trust proxy', true);

// Security middleware
app.use(helmet());

// CORS configuration
const corsOptions = {
    origin: function (origin, callback) {
        // Allow requests with no origin (like mobile apps, curl, postman)
        if (!origin) return callback(null, true);
        
        const allowedOrigins = [
            process.env.FRONTEND_URL || 'http://localhost:3000',
            'http://localhost:3000',
            'http://127.0.0.1:3000',
            'http://72.60.108.166:3000',
            'https://72.60.108.166:3000',
            'http://blockdigit.io',
            'https://blockdigit.io',
            'http://www.blockdigit.io',
            'https://www.blockdigit.io'
        ];
        
        if (allowedOrigins.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
    optionsSuccessStatus: 200
};

app.use(cors(corsOptions));

// Rate limiting (disabled in development)
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: parseInt(process.env.API_RATE_LIMIT) || 1000, // Increased from 100 to 1000
    message: {
        error: 'Too many requests from this IP, please try again later.',
        retryAfter: '15 minutes'
    },
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => {
        // Skip rate limiting in development mode
        return process.env.NODE_ENV !== 'production';
    }
});          
// Disabled rate limiting for now
// app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// SQL Injection Protection & Input Sanitization
app.use(sqlSanitize);
app.use(sanitizeInput);
app.use(validateInput);
app.use(validateTypes);

// Custom middleware
app.use(logger);

// Serve static files (uploads)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check endpoint
app.get('/health', (req, res) => {
    res.status(200).json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        service: 'Block Digit Wallet API',
        version: process.env.API_VERSION || 'v1',
        environment: process.env.NODE_ENV || 'development'
    });
});

// API routes
const apiVersion = process.env.API_VERSION || 'v1';
app.use(`/api/${apiVersion}/auth`, authRoutes);
app.use(`/api/${apiVersion}/users`, userRoutes);
app.use(`/api/${apiVersion}/wallet`, walletRoutes);
app.use(`/api/${apiVersion}/mining`, miningRoutes);
app.use(`/api/${apiVersion}/referral`, referralRoutes);
app.use(`/api/${apiVersion}/admin`, adminRoutes);
// app.use(`/api/${apiVersion}/super-admin`, superAdminRoutes);
app.use(`/api/${apiVersion}/payout-admin`, payoutAdminRoutes);
app.use(`/api/${apiVersion}/report-admin`, reportAdminRoutes);
app.use(`/api/${apiVersion}/notification-admin`, notificationAdminRoutes);
app.use(`/api/${apiVersion}/email-verification`, emailVerificationRoutes);
app.use(`/api/${apiVersion}/admin/api-keys`, apiKeysRoutes);
app.use(`/api/${apiVersion}/kyc`, kycRoutes);
app.use(`/api/${apiVersion}/payments`, paymentsRoutes);
app.use(`/api/${apiVersion}/blockchain`, blockchainRoutes);
app.use(`/api/${apiVersion}/staking`, stakingRoutes);
// app.use(`/api/${apiVersion}/nft`, nftRoutes);
// app.use(`/api/${apiVersion}/sponsorship`, sponsorshipRoutes);
app.use(`/api/${apiVersion}/announcements`, announcementsRoutes);
app.use(`/api/${apiVersion}/pricing`, pricingRoutes);
app.use(`/api/${apiVersion}/conversion-rate`, conversionRateRoutes);
app.use(`/api/${apiVersion}/admin/conversion-rate`, adminConversionRateRoutes);
// app.use(`/api/${apiVersion}/wallets`, walletsRoutes);
// app.use(`/api/${apiVersion}/wallet-slots`, walletSlotsRoutes);
app.use(`/api/${apiVersion}/admin/withdrawals`, adminWithdrawalsRoutes);
app.use(`/api/${apiVersion}/admin/kyc`, adminKYCRoutes);
app.use(`/api/${apiVersion}/admin/mining-approvals`, adminMiningApprovalsRoutes);
// app.use(`/api/${apiVersion}/deposit`, depositRoutes);
// 2FA and Notifications enabled
app.use(`/api/${apiVersion}/2fa`, twoFactorRoutes);
// app.use(`/api/${apiVersion}/notifications`, notificationsRoutes);
// app.use(`/api/${apiVersion}/analytics`, analyticsRoutes);

// Manual Approval Workflow Routes
app.use(`/api/${apiVersion}/withdrawals`, withdrawalRequestsRoutes);
app.use(`/api/${apiVersion}/mining`, miningPurchasesRoutes);
app.use(`/api/${apiVersion}/admin/withdrawal-management`, adminWithdrawalManagementRoutes);
app.use(`/api/${apiVersion}/admin/plan-activation`, adminPlanActivationRoutes);
app.use(`/api/${apiVersion}/deposits`, depositRequestsRoutes);
app.use(`/api/${apiVersion}/admin/deposits`, adminDepositApprovalsRoutes);

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({
        error: 'Endpoint not found',
        message: `The requested endpoint ${req.originalUrl} does not exist`,
        availableEndpoints: [
            `/api/${apiVersion}/auth`,
            `/api/${apiVersion}/users`,
            `/api/${apiVersion}/wallet`,
            `/api/${apiVersion}/mining`,
            `/api/${apiVersion}/referrals`,
            `/api/${apiVersion}/admin`,
            `/api/${apiVersion}/kyc`,
            `/api/${apiVersion}/payments`,
            `/api/${apiVersion}/blockchain`,
            `/api/${apiVersion}/staking`,
            `/api/${apiVersion}/nft`,
            `/api/${apiVersion}/sponsorship`,
            `/api/${apiVersion}/announcements`,
            `/api/${apiVersion}/pricing`
        ]
    });
});

// Error handling middleware
app.use(errorHandler);

// Start Mining Automation Service
const miningAutomation = require('./services/miningAutomation');
const stakingService = require('./services/stakingService');
// Redis disabled for now
// const { connectRedis, closeRedis } = require('./config/redis');

// Database connection
const connectDB = async () => {
    try {
        console.log('🔍 Attempting SQL Server connection...');
        console.log('📍 Database:', process.env.DB_NAME || 'blockdigit_wallet');
        console.log('📍 Server:', process.env.DB_HOST || 'localhost');
        console.log('📍 Instance:', process.env.DB_INSTANCE || 'SQLEXPRESS');

        // Test database connection
        await db.sequelize.authenticate();
        console.log('✅ SQL Server Connected Successfully');
        
        // Sync database (create tables if they don't exist)
        // Using force: false to avoid dropping existing tables
        if (process.env.NODE_ENV !== 'production') {
            await db.sequelize.sync({ force: false, alter: false });
            console.log('✅ Database schema synchronized');
        } else {
            console.log('⚠️  Database sync skipped in production mode');
        }
        
        // Connect to Redis (disabled)
        // await connectRedis();
        console.log('⚠️  Redis cache disabled - running without cache');
        
        // Start mining automation after DB connection
        miningAutomation.start();
        
        // Start staking reward distribution automation
        stakingService.startRewardDistribution();
    } catch (error) {
        console.error('❌ SQL Server connection error:', error.message);
        console.error('💡 Check your database configuration in .env file');
        process.exit(1);
    }
};

// Graceful shutdown
process.on('SIGTERM', async () => {
    console.log('🔄 SIGTERM received, shutting down gracefully...');
    miningAutomation.stop();
    // await closeRedis(); // Redis disabled
    await db.sequelize.close();
    process.exit(0);
});

process.on('SIGINT', async () => {
    console.log('🔄 SIGINT received, shutting down gracefully...');
    miningAutomation.stop();
    // await closeRedis(); // Redis disabled
    await db.sequelize.close();
    process.exit(0);
});

// Global error handlers to prevent server crashes
process.on('uncaughtException', (error) => {
    console.error('❌ Uncaught Exception:', error);
    // Don't exit the process, just log the error
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
    // Don't exit the process, just log the error
});

// Start server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();
        
        const server = app.listen(PORT, () => {
            console.log('🚀 ================================');
            console.log('🚀 Block Digit Wallet API Server');
            console.log('🚀 ================================');
            console.log(`🌐 Server running on port ${PORT}`);
            console.log(`🔗 API Base URL: http://localhost:${PORT}/api/${apiVersion}`);
            console.log(`🏥 Health Check: http://localhost:${PORT}/health`);
            console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
            console.log('🚀 ================================');
        });

        // Handle server errors
        server.on('error', (error) => {
            console.error('❌ Server error:', error);
            if (error.code === 'EADDRINUSE') {
                console.error(`Port ${PORT} is already in use`);
            }
        });

    } catch (error) {
        console.error('❌ Failed to start server:', error.message);
        process.exit(1);
    }
};

startServer();

module.exports = app;
