const winston = require('winston');
const path = require('path');

// Define log format
const logFormat = winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    winston.format.json()
);

// Define console format for development
const consoleFormat = winston.format.combine(
    winston.format.colorize(),
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.printf(({ timestamp, level, message, ...metadata }) => {
        let msg = `${timestamp} [${level}]: ${message}`;
        if (Object.keys(metadata).length > 0) {
            msg += ` ${JSON.stringify(metadata)}`;
        }
        return msg;
    })
);

// Create logs directory if it doesn't exist
const fs = require('fs');
const logsDir = path.join(__dirname, '../../logs');
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
}

// Create logger instance
const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: logFormat,
    defaultMeta: { service: 'block-digit-wallet' },
    transports: [
        // Write all logs to combined.log
        new winston.transports.File({
            filename: path.join(logsDir, 'combined.log'),
            maxsize: 10485760, // 10MB
            maxFiles: 5
        }),
        // Write errors to error.log
        new winston.transports.File({
            filename: path.join(logsDir, 'error.log'),
            level: 'error',
            maxsize: 10485760, // 10MB
            maxFiles: 5
        }),
        // Write warnings to warn.log
        new winston.transports.File({
            filename: path.join(logsDir, 'warn.log'),
            level: 'warn',
            maxsize: 5242880, // 5MB
            maxFiles: 3
        })
    ],
    // Handle exceptions
    exceptionHandlers: [
        new winston.transports.File({
            filename: path.join(logsDir, 'exceptions.log'),
            maxsize: 10485760,
            maxFiles: 3
        })
    ],
    // Handle rejections
    rejectionHandlers: [
        new winston.transports.File({
            filename: path.join(logsDir, 'rejections.log'),
            maxsize: 10485760,
            maxFiles: 3
        })
    ]
});

// Add console transport in development
if (process.env.NODE_ENV !== 'production') {
    logger.add(new winston.transports.Console({
        format: consoleFormat
    }));
}

// Create a stream object for Morgan HTTP logger
logger.stream = {
    write: (message) => {
        logger.info(message.trim());
    }
};

// Helper methods
logger.logRequest = (req, res, responseTime) => {
    logger.info('HTTP Request', {
        method: req.method,
        url: req.originalUrl,
        status: res.statusCode,
        responseTime: `${responseTime}ms`,
        ip: req.ip,
        userAgent: req.get('user-agent')
    });
};

logger.logError = (error, req = null) => {
    const errorLog = {
        message: error.message,
        stack: error.stack,
        timestamp: new Date().toISOString()
    };

    if (req) {
        errorLog.request = {
            method: req.method,
            url: req.originalUrl,
            ip: req.ip,
            userAgent: req.get('user-agent'),
            body: req.body
        };
    }

    logger.error('Application Error', errorLog);
};

logger.logAuth = (action, userId, success, details = {}) => {
    logger.info('Authentication Event', {
        action,
        userId,
        success,
        ...details,
        timestamp: new Date().toISOString()
    });
};

logger.logTransaction = (type, userId, amount, details = {}) => {
    logger.info('Transaction Event', {
        type,
        userId,
        amount,
        ...details,
        timestamp: new Date().toISOString()
    });
};

logger.logKYC = (action, userId, status, details = {}) => {
    logger.info('KYC Event', {
        action,
        userId,
        status,
        ...details,
        timestamp: new Date().toISOString()
    });
};

logger.logMining = (action, userId, details = {}) => {
    logger.info('Mining Event', {
        action,
        userId,
        ...details,
        timestamp: new Date().toISOString()
    });
};

logger.logAdmin = (action, adminId, targetId, details = {}) => {
    logger.warn('Admin Action', {
        action,
        adminId,
        targetId,
        ...details,
        timestamp: new Date().toISOString()
    });
};

logger.logSecurity = (event, severity, details = {}) => {
    logger.warn('Security Event', {
        event,
        severity,
        ...details,
        timestamp: new Date().toISOString()
    });
};

module.exports = logger;
