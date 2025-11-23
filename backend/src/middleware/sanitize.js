/**
 * Input Sanitization Middleware
 * Protects against SQL injection, prototype pollution, and other injection attacks
 */

/**
 * Sanitize request data to prevent NoSQL injection
 */
const sanitizeInput = (req, res, next) => {
    try {
        // Remove any keys that start with $ or contain .
        if (req.body) {
            req.body = sanitizeObject(req.body);
        }
        if (req.query) {
            req.query = sanitizeObject(req.query);
        }
        if (req.params) {
            req.params = sanitizeObject(req.params);
        }
        next();
    } catch (error) {
        console.error('Sanitization error:', error);
        return res.status(400).json({
            success: false,
            message: 'Invalid input format'
        });
    }
};

/**
 * Recursively sanitize an object
 */
function sanitizeObject(obj) {
    if (obj === null || typeof obj !== 'object') {
        // Check for NoSQL operators in string values
        if (typeof obj === 'string') {
            // Block strings that look like MongoDB operators
            const dangerousPatterns = [
                /\$where/i,
                /\$regex/i,
                /\$ne\b/i,
                /\$gt\b/i,
                /\$gte\b/i,
                /\$lt\b/i,
                /\$lte\b/i,
                /\$in\b/i,
                /\$nin\b/i,
                /\$or\b/i,
                /\$and\b/i,
                /\$not\b/i,
                /\$nor\b/i,
                /\$exists\b/i,
                /\$type\b/i,
                /\$expr\b/i,
                /\$jsonSchema\b/i,
                /\$mod\b/i,
                /\$text\b/i,
                /\$all\b/i,
                /\$elemMatch\b/i,
                /\$size\b/i
            ];

            for (const pattern of dangerousPatterns) {
                if (pattern.test(obj)) {
                    return ''; // Return empty string for dangerous patterns
                }
            }
        }
        return obj;
    }

    if (Array.isArray(obj)) {
        return obj.map(item => sanitizeObject(item));
    }

    const sanitized = {};
    for (const key in obj) {
        // Skip prototype pollution attempts
        if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
            continue;
        }

        // Skip NoSQL operators in keys
        if (key.startsWith('$') || key.includes('.')) {
            continue;
        }

        // Recursively sanitize nested objects
        const value = sanitizeObject(obj[key]);
        
        // Only add if value is not an empty string (filtered dangerous pattern)
        if (value !== '' || typeof obj[key] !== 'string') {
            sanitized[key] = value;
        }
    }

    return sanitized;
}

/**
 * Validate that input doesn't contain dangerous patterns
 */
const validateInput = (req, res, next) => {
    try {
        const dangerousPatterns = [
            /\$where/i,
            /\$regex/i,
            /\$ne/i,
            /\$gt/i,
            /\$gte/i,
            /\$lt/i,
            /\$lte/i,
            /\$in/i,
            /\$nin/i,
            /\$or/i,
            /\$and/i,
            /\$not/i,
            /\$nor/i,
            /\$exists/i,
            /\$type/i,
            /\$expr/i,
            /\$jsonSchema/i,
            /\$mod/i,
            /\$text/i,
            /\$all/i,
            /\$elemMatch/i,
            /\$size/i
        ];

        const checkValue = (value) => {
            if (typeof value === 'string') {
                for (const pattern of dangerousPatterns) {
                    if (pattern.test(value)) {
                        return false;
                    }
                }
            } else if (typeof value === 'object' && value !== null) {
                // Check for object-based NoSQL injection
                for (const key in value) {
                    if (key.startsWith('$')) {
                        return false;
                    }
                    if (!checkValue(value[key])) {
                        return false;
                    }
                }
            }
            return true;
        };

        if (!checkValue(req.body) || !checkValue(req.query) || !checkValue(req.params)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid input detected'
            });
        }

        next();
    } catch (error) {
        console.error('Validation error:', error);
        return res.status(400).json({
            success: false,
            message: 'Invalid input format'
        });
    }
};

/**
 * Type validation - ensure inputs are expected types
 */
const validateTypes = (req, res, next) => {
    try {
        // Check all request bodies for objects with $ operators
        const checkForNoSQLOperators = (obj, path = '') => {
            if (obj === null || obj === undefined) return null;
            
            if (typeof obj === 'object') {
                for (const key in obj) {
                    // Block any keys starting with $
                    if (key.startsWith('$')) {
                        return `NoSQL operator detected: ${key} at ${path}`;
                    }
                    
                    // Recursively check nested objects
                    const result = checkForNoSQLOperators(obj[key], `${path}.${key}`);
                    if (result) return result;
                }
            }
            return null;
        };

        // Check for NoSQL operators in body
        const noSQLCheck = checkForNoSQLOperators(req.body);
        if (noSQLCheck) {
            return res.status(400).json({
                success: false,
                message: 'Invalid input detected'
            });
        }

        // Ensure email and password are strings
        if (req.body.email && typeof req.body.email !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Invalid email format'
            });
        }

        if (req.body.password && typeof req.body.password !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Invalid password format'
            });
        }

        if (req.body.username && typeof req.body.username !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Invalid username format'
            });
        }

        if (req.body.login && typeof req.body.login !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Invalid login format'
            });
        }

        // Reject objects in string fields
        const stringFields = ['email', 'password', 'username', 'firstName', 'lastName', 'login'];
        for (const field of stringFields) {
            if (req.body[field] && typeof req.body[field] === 'object') {
                return res.status(400).json({
                    success: false,
                    message: `Invalid ${field} format`
                });
            }
        }

        next();
    } catch (error) {
        console.error('Type validation error:', error);
        return res.status(400).json({
            success: false,
            message: 'Invalid input format'
        });
    }
};

/**
 * SQL Injection Protection Middleware
 * Blocks common SQL injection patterns
 */
const sqlSanitize = (req, res, next) => {
    const checkForSQLInjection = (value) => {
        if (typeof value !== 'string') return false;
        
        const sqlPatterns = [
            /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|EXECUTE)\b)/i,
            /(;|\-\-|\/\*|\*\/|xp_|sp_)/i,
            /(\bOR\b.*=.*)/i,
            /(\bAND\b.*=.*)/i,
            /(UNION.*SELECT)/i,
            /(1=1|1='1'|'=')/i
        ];
        
        return sqlPatterns.some(pattern => pattern.test(value));
    };
    
    const checkObject = (obj) => {
        if (!obj || typeof obj !== 'object') {
            return checkForSQLInjection(obj);
        }
        
        for (const key in obj) {
            if (checkForSQLInjection(key) || checkObject(obj[key])) {
                return true;
            }
        }
        return false;
    };
    
    if (checkObject(req.body) || checkObject(req.query) || checkObject(req.params)) {
        return res.status(400).json({
            success: false,
            message: 'Invalid input detected'
        });
    }
    
    next();
};

module.exports = {
    sanitizeInput,
    validateInput,
    validateTypes,
    sqlSanitize
};
