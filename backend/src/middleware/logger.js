const logger = (req, res, next) => {
    const timestamp = new Date().toISOString();
    const method = req.method;
    const url = req.originalUrl;
    const ip = req.ip || req.connection.remoteAddress;
    const userAgent = req.get('User-Agent') || 'Unknown';

    // Log request
    console.log(`[${timestamp}] ${method} ${url} - IP: ${ip}`);

    // Log response when it finishes
    const originalSend = res.send;
    res.send = function(data) {
        const statusCode = res.statusCode;
        const statusColor = statusCode >= 400 ? '\x1b[31m' : statusCode >= 300 ? '\x1b[33m' : '\x1b[32m';
        const resetColor = '\x1b[0m';
        
        console.log(`[${timestamp}] ${method} ${url} - ${statusColor}${statusCode}${resetColor} - IP: ${ip}`);
        
        // Log errors
        if (statusCode >= 400) {
            try {
                const responseData = JSON.parse(data);
                if (responseData.message) {
                    console.log(`[ERROR] ${responseData.message}`);
                }
            } catch (e) {
                // Data is not JSON, skip parsing
            }
        }
        
        originalSend.call(this, data);
    };

    next();
};

module.exports = logger;
