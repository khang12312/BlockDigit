const AuditLog = require('../models/AuditLog');

/**
 * Audit Logger Middleware
 * Logs all API requests and responses for security and compliance
 */
const auditLogger = (options = {}) => {
  return async (req, res, next) => {
    const startTime = Date.now();
    
    // Store original res.json to capture response
    const originalJson = res.json;
    let responseData = null;
    let statusCode = null;
    
    res.json = function(data) {
      responseData = data;
      statusCode = res.statusCode;
      return originalJson.call(this, data);
    };
    
    // Continue to next middleware
    next();
    
    // Log after response is sent
    res.on('finish', async () => {
      try {
        const endTime = Date.now();
        const responseTime = endTime - startTime;
        
        // Skip logging for certain endpoints if configured
        if (shouldSkipLogging(req.path, options.skipPaths)) {
          return;
        }
        
        // Extract user information
        const user = req.user || null;
        if (!user) {
          // Skip logging for unauthenticated requests unless specified
          if (!options.logUnauthenticated) {
            return;
          }
        }
        
        // Determine action and category from endpoint and method
        const { action, category } = determineActionAndCategory(req);
        
        // Determine status
        const status = determineStatus(statusCode, responseData);
        
        // Prepare audit log data
        const auditData = {
          userId: user ? user.id : null,
          userEmail: user ? user.email : 'anonymous',
          userRole: user ? user.role : 'anonymous',
          action,
          category,
          method: req.method,
          endpoint: req.path,
          status,
          statusCode,
          description: generateDescription(req, responseData, status),
          ipAddress: getClientIP(req),
          userAgent: req.get('User-Agent') || 'unknown',
          sessionId: req.sessionID,
          responseTime,
          metadata: {
            query: req.query,
            params: req.params,
            bodySize: JSON.stringify(req.body || {}).length,
            responseSize: JSON.stringify(responseData || {}).length
          }
        };
        
        // Add old/new data for certain operations
        if (shouldCaptureDataChanges(action)) {
          auditData.oldData = req.body?.oldData || null;
          auditData.newData = req.body?.newData || responseData?.data || null;
        }
        
        // Add error information for failures
        if (status === 'failure' && responseData) {
          auditData.errorCode = responseData.code;
          auditData.errorMessage = responseData.message;
        }
        
        // Log the action
        await AuditLog.logAction(auditData);
        
      } catch (error) {
        console.error('Audit logging failed:', error);
        // Don't throw error to avoid breaking the main request
      }
    });
  };
};

/**
 * Check if logging should be skipped for this path
 */
function shouldSkipLogging(path, skipPaths = []) {
  const defaultSkipPaths = [
    '/health',
    '/favicon.ico',
    '/robots.txt'
  ];
  
  const allSkipPaths = [...defaultSkipPaths, ...skipPaths];
  
  return allSkipPaths.some(skipPath => {
    if (skipPath.includes('*')) {
      const regex = new RegExp(skipPath.replace(/\*/g, '.*'));
      return regex.test(path);
    }
    return path === skipPath || path.startsWith(skipPath);
  });
}

/**
 * Determine action and category from request
 */
function determineActionAndCategory(req) {
  const { method, path } = req;
  const pathParts = path.split('/').filter(Boolean);
  
  // Extract main resource from path (e.g., /api/v1/users -> users)
  let resource = 'unknown';
  if (pathParts.length >= 3) {
    resource = pathParts[2]; // Skip 'api' and 'v1'
  }
  
  // Map resources to categories
  const categoryMap = {
    'auth': 'authentication',
    'users': 'profile',
    'mining': 'mining',
    'staking': 'staking',
    'nft': 'nft',
    'sponsorship': 'sponsorship',
    'wallet': 'wallet',
    'referral': 'referral',
    'admin': 'admin',
    'kyc': 'profile',
    'payments': 'wallet',
    'blockchain': 'wallet',
    'announcements': 'system'
  };
  
  const category = categoryMap[resource] || 'system';
  
  // Determine specific action
  let action = 'unknown';
  
  // Authentication actions
  if (resource === 'auth') {
    if (path.includes('/login')) action = 'login';
    else if (path.includes('/logout')) action = 'logout';
    else if (path.includes('/register')) action = 'register';
    else if (path.includes('/reset-password')) action = 'password_reset';
    else if (path.includes('/change-password')) action = 'password_change';
  }
  
  // Mining actions
  else if (resource === 'mining') {
    if (method === 'POST' && path.includes('/start')) action = 'mining_start';
    else if (method === 'POST' && path.includes('/stop')) action = 'mining_stop';
    else if (method === 'POST' && path.includes('/claim')) action = 'mining_reward_claim';
    else if (method === 'POST' && path.includes('/purchase')) action = 'package_purchase';
  }
  
  // Staking actions
  else if (resource === 'staking') {
    if (method === 'POST' && path.includes('/stake')) action = 'stake_tokens';
    else if (method === 'POST' && path.includes('/withdraw')) action = 'unstake_tokens';
  }
  
  // NFT actions
  else if (resource === 'nft') {
    if (method === 'POST' && path.includes('/mint')) action = 'nft_mint';
    else if (method === 'POST' && path.includes('/transfer')) action = 'nft_transfer';
    else if (method === 'POST' && path.includes('/list-for-sale')) action = 'nft_list_sale';
    else if (method === 'POST' && path.includes('/equip')) action = 'nft_equip';
  }
  
  // Sponsorship actions
  else if (resource === 'sponsorship') {
    if (method === 'POST' && path.includes('/gift')) action = 'gift_send';
    else if (method === 'POST' && path.includes('/cancel')) action = 'gift_cancel';
  }
  
  // Wallet actions
  else if (resource === 'wallet' || resource === 'blockchain') {
    if (method === 'POST' && path.includes('/create')) action = 'wallet_create';
    else if (method === 'POST' && path.includes('/send')) action = 'transaction_send';
    else if (method === 'GET' && path.includes('/balance')) action = 'balance_check';
  }
  
  // KYC actions
  else if (resource === 'kyc') {
    if (method === 'POST' && path.includes('/submit')) action = 'kyc_submit';
    else if (method === 'POST' && path.includes('/approve')) action = 'kyc_approve';
    else if (method === 'POST' && path.includes('/reject')) action = 'kyc_reject';
  }
  
  // Admin actions
  else if (resource === 'admin') {
    if (path.includes('/users') && method === 'PUT') action = 'user_suspend';
    else if (path.includes('/config') && method === 'PUT') action = 'system_config_change';
    else if (path.includes('/payout') && method === 'POST') action = 'payout_approve';
  }
  
  // Generic actions based on HTTP method
  if (action === 'unknown') {
    switch (method) {
      case 'GET':
        action = `${resource}_view`;
        break;
      case 'POST':
        action = `${resource}_create`;
        break;
      case 'PUT':
      case 'PATCH':
        action = `${resource}_update`;
        break;
      case 'DELETE':
        action = `${resource}_delete`;
        break;
    }
  }
  
  return { action, category };
}

/**
 * Determine status from response
 */
function determineStatus(statusCode, responseData) {
  if (statusCode >= 200 && statusCode < 300) {
    return 'success';
  } else if (statusCode >= 400 && statusCode < 500) {
    return 'failure';
  } else if (statusCode >= 500) {
    return 'failure';
  } else {
    return 'info';
  }
}

/**
 * Generate description for the action
 */
function generateDescription(req, responseData, status) {
  const { method, path } = req;
  const user = req.user;
  
  let description = `${method} ${path}`;
  
  if (user) {
    description += ` by ${user.email}`;
  }
  
  if (status === 'failure' && responseData?.message) {
    description += ` - Error: ${responseData.message}`;
  }
  
  return description;
}

/**
 * Get client IP address
 */
function getClientIP(req) {
  return req.ip || 
         req.connection?.remoteAddress || 
         req.socket?.remoteAddress || 
         req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
         'unknown';
}

/**
 * Check if data changes should be captured for this action
 */
function shouldCaptureDataChanges(action) {
  const dataChangeActions = [
    'profile_update', 'kyc_submit', 'kyc_approve', 'kyc_reject',
    'system_config_change', 'user_suspend', 'user_activate',
    'password_change', 'nft_transfer', 'stake_tokens'
  ];
  
  return dataChangeActions.includes(action);
}

module.exports = auditLogger;
