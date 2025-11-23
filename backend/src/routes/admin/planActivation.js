/**
 * Admin Plan Activation Routes
 * Admin endpoints for reviewing and activating mining plan purchases
 */

const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const { auth, adminAuth } = require('../../middleware/auth');
const db = require('../../models/sequelize');
const { Op } = require('sequelize');

const { User, MiningPackage, MiningPurchaseRequest, UserMining, Transaction, AuditLog, SystemSetting, UserWallet, WalletAddress } = db;

// Initialize blockchain service
let blockchainService;
try {
    blockchainService = require('../../services/blockchain');
} catch (error) {
    // Blockchain service not available
}

// Initialize notification service
let notificationService;
try {
    notificationService = require('../../services/notificationService');
} catch (error) {
    console.warn('Notification service not available:', error.message);
}

// USDT Token Addresses
const USDT_ADDRESSES = {
    ethereum: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
    polygon: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
    bsc: '0x55d398326f99059fF775485246999027B3197955'
};

/**
 * @route   GET /api/v1/admin/plan-activation
 * @desc    Get all mining purchase requests (with filters)
 * @access  Private (Admin)
 */
router.get('/', adminAuth, async (req, res) => {
  console.log('[PLAN ACTIVATION] GET request received:', {
    query: req.query,
    user: req.user ? { id: req.user.user_id, role: req.user.role } : 'no user'
  });
  
  try {
    const { 
      status, 
      user_id, 
      limit = 50, 
      offset = 0,
      sort_by = 'created_at',
      sort_order = 'DESC',
      search
    } = req.query;
    
    console.log('[PLAN ACTIVATION] Query parameters:', { status, user_id, limit, offset, sort_by, sort_order, search });

    const whereClause = {};
    
    if (status) {
      whereClause.status = status;
    }
    
    if (user_id) {
      whereClause.user_id = user_id;
    }

    // Search by user email/username
    const includeUser = {
      model: User,
      as: 'user',
      attributes: ['id', 'username', 'email', 'first_name', 'last_name', 'kyc_status', 'balance']
    };

    if (search) {
      includeUser.where = {
        [Op.or]: [
          { username: { [Op.like]: `%${search}%` } },
          { email: { [Op.like]: `%${search}%` } }
        ]
      };
    }

    let requests;
    
    // Use raw SQL query directly for better SQL Server compatibility
    // This avoids issues with Sequelize includes and complex queries
    try {
      console.log('[PLAN ACTIVATION] Using raw SQL query for SQL Server compatibility...');
      const sequelize = MiningPurchaseRequest.sequelize;
      const tableName = 'mining_purchase_requests';
      
      // Build WHERE clause
      let whereSql = 'WHERE 1=1';
      if (whereClause.status) {
        const statusValue = whereClause.status.replace(/'/g, "''");
        whereSql += ` AND [status] = N'${statusValue}'`;
      }
      if (whereClause.user_id) {
        whereSql += ` AND [user_id] = ${parseInt(whereClause.user_id)}`;
      }
      
      // Get count first
      const countQuery = `SELECT COUNT(*) as count FROM [${tableName}] ${whereSql}`;
      console.log('[PLAN ACTIVATION] Count query:', countQuery);
      const [countResult] = await sequelize.query(
        countQuery,
        { type: sequelize.QueryTypes.SELECT }
      );
      const requestCount = parseInt(countResult.count) || 0;
      
      // Get data
      const sortColumn = (sort_by || 'created_at').replace(/[^a-zA-Z0-9_]/g, '');
      const sortOrder = (sort_order || 'DESC').toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
      const limitVal = parseInt(limit) || 100;
      const offsetVal = parseInt(offset) || 0;
      
      const dataQuery = `SELECT 
          [id], [user_id], [package_id], [amount], [currency], [status], 
          [payment_method], [admin_id], 
          [admin_notes], [rejection_reason], [user_mining_id], 
          [activated_at], [reviewed_at], [refunded_at], [metadata], 
          [created_at], [updated_at]
        FROM [${tableName}]
        ${whereSql}
        ORDER BY [${sortColumn}] ${sortOrder}
        OFFSET ${offsetVal} ROWS FETCH NEXT ${limitVal} ROWS ONLY`;
      
      console.log('[PLAN ACTIVATION] Data query:', dataQuery);
      const requestRows = await sequelize.query(
        dataQuery,
        { type: sequelize.QueryTypes.SELECT }
      );
      
      requests = {
        rows: requestRows || [],
        count: requestCount
      };
      
      console.log('[PLAN ACTIVATION] Raw SQL query succeeded:', {
        count: requestCount,
        rowsCount: requestRows ? requestRows.length : 0
      });
      
      // Manually fetch related data
      if (requestRows && requestRows.length > 0) {
        try {
          const userIds = [...new Set(requestRows.map(r => r.user_id).filter(Boolean))];
          const packageIds = [...new Set(requestRows.map(r => r.package_id).filter(Boolean))];
          
          let users = [];
          let packages = [];
          
          try {
            if (userIds.length > 0) {
              users = await User.findAll({ 
                where: { id: { [Op.in]: userIds } }, 
                attributes: ['id', 'username', 'email', 'first_name', 'last_name', 'kyc_status', 'balance'],
                raw: true
              });
            }
          } catch (userError) {
            console.error('[PLAN ACTIVATION] Error fetching users:', userError.message);
            users = [];
          }
          
          try {
            if (packageIds.length > 0) {
              packages = await MiningPackage.findAll({ 
                where: { id: { [Op.in]: packageIds } }, 
                attributes: ['id', 'name', 'type', 'price', 'hash_rate', 'duration_days', 'daily_reward'],
                raw: true
              });
            }
          } catch (packageError) {
            console.error('[PLAN ACTIVATION] Error fetching packages:', packageError.message);
            packages = [];
          }
          
          // Attach related data and parse metadata
          requestRows.forEach(req => {
            try {
              req.user = users.find(u => u.id === req.user_id) || null;
              req.package = packages.find(p => p.id === req.package_id) || null;
              // Parse metadata if it's a string
              if (req.metadata && typeof req.metadata === 'string') {
                try {
                  req.metadata = JSON.parse(req.metadata);
                } catch (e) {
                  console.warn('Failed to parse metadata for request', req.id, e);
                  req.metadata = {};
                }
              }
            } catch (attachError) {
              console.error('[PLAN ACTIVATION] Error attaching data to request', req.id, attachError.message);
            }
          });
          
          console.log('[PLAN ACTIVATION] Related data attached');
        } catch (relatedDataError) {
          console.error('[PLAN ACTIVATION] Error fetching related data:', relatedDataError.message);
          // Continue without related data - requests will still be returned
        }
      }
    } catch (queryError) {
      console.error('[PLAN ACTIVATION] Raw SQL query failed:', queryError.message);
      console.error('[PLAN ACTIVATION] Query error details:', {
        name: queryError.name,
        message: queryError.message,
        sql: queryError.sql,
        original: queryError.original ? {
          message: queryError.original.message,
          code: queryError.original.code
        } : undefined
      });
      throw queryError; // Re-throw to be caught by outer catch
    }

    // Get summary statistics - calculate from all requests in database
    let stats = [];
    try {
      console.log('[PLAN ACTIVATION] Fetching statistics...');
      // Fetch all requests grouped by status for accurate stats
      // Use raw SQL for SQL Server compatibility
      const sequelize = MiningPurchaseRequest.sequelize;
      const tableName = 'mining_purchase_requests';
      
      const allRequests = await sequelize.query(
        `SELECT [status], [amount] FROM [${tableName}]`,
        {
          type: sequelize.QueryTypes.SELECT
        }
      );
      
      // Calculate stats
      const statsMap = {};
      allRequests.forEach((req) => {
        const status = req.status || 'pending';
        if (!statsMap[status]) {
          statsMap[status] = { count: 0, total_amount: 0 };
        }
        statsMap[status].count++;
        statsMap[status].total_amount += parseFloat(req.amount || 0);
      });
      
      stats = Object.entries(statsMap).map(([status, data]) => ({
        status,
        count: data.count.toString(),
        total_amount: data.total_amount.toString()
      }));
    } catch (statsError) {
      console.error('Error fetching stats:', statsError);
      console.error('Stats error details:', {
        message: statsError.message,
        name: statsError.name,
        stack: statsError.stack
      });
      
      // Fallback: Calculate stats from the requests we already fetched
      try {
        const requestList = requests && requests.rows ? requests.rows : [];
        const statsMap = {};
        
        requestList.forEach((req) => {
          const status = req.status || 'pending';
          if (!statsMap[status]) {
            statsMap[status] = { count: 0, total_amount: 0 };
          }
          statsMap[status].count++;
          statsMap[status].total_amount += parseFloat(req.amount || 0);
        });
        
        stats = Object.entries(statsMap).map(([status, data]) => ({
          status,
          count: data.count.toString(),
          total_amount: data.total_amount.toString()
        }));
      } catch (fallbackError) {
        console.error('Fallback stats calculation also failed:', fallbackError.message);
        stats = [];
      }
    }

    // Format stats for frontend
    const counts = {
      pending: 0,
      approved: 0,
      active: 0,
      rejected: 0
    };

    // Ensure stats is an array
    if (!Array.isArray(stats)) {
      console.warn('[PLAN ACTIVATION] stats is not an array, defaulting to empty array');
      stats = [];
    }

    stats.forEach((stat) => {
      try {
        const status = stat.status;
        const count = parseInt(stat.count) || 0;
        if (status === 'pending') counts.pending = count;
        if (status === 'approved' || status === 'active') counts.approved = (counts.approved || 0) + count;
        if (status === 'rejected') counts.rejected = count;
      } catch (statError) {
        console.warn('[PLAN ACTIVATION] Error processing stat:', statError.message);
      }
    });

    const summary = {
      pending: { count: 0, amount: 0 },
      approved: { count: 0, amount: 0 },
      active: { count: 0, amount: 0 },
      rejected: { count: 0, amount: 0 }
    };

    stats.forEach(stat => {
      try {
        if (stat && stat.status && summary[stat.status]) {
          summary[stat.status] = {
            count: parseInt(stat.count) || 0,
            amount: parseFloat(stat.total_amount || 0)
          };
        }
      } catch (summaryError) {
        console.warn('[PLAN ACTIVATION] Error processing summary stat:', summaryError.message);
      }
    });

    // Ensure requests is valid and convert to plain objects
    if (!requests) {
      console.error('[PLAN ACTIVATION] requests is undefined!');
      requests = { rows: [], count: 0 };
    }
    
    const requestList = requests && requests.rows ? requests.rows.map(req => {
      try {
        // Convert Sequelize instance to plain object
        let plainReq;
        if (req && typeof req.toJSON === 'function') {
          plainReq = req.toJSON();
        } else {
          // Already a plain object or handle differently
          plainReq = req;
        }
        
        // Ensure metadata is parsed if it's a string
        if (plainReq && plainReq.metadata && typeof plainReq.metadata === 'string') {
          try {
            plainReq.metadata = JSON.parse(plainReq.metadata);
          } catch (e) {
            console.warn('Failed to parse metadata for request', plainReq.id, e);
            plainReq.metadata = {};
          }
        }
        
        return plainReq;
      } catch (mapError) {
        console.error('[PLAN ACTIVATION] Error mapping request:', mapError);
        // Return a minimal object to prevent complete failure
        return {
          id: req?.id || null,
          error: 'Error serializing request data'
        };
      }
    }) : [];
    const finalRequestCount = requests && requests.count ? requests.count : 0;

    // Safely serialize response
    try {
      res.json({
        success: true,
        data: {
          requests: requestList,
          counts: {
            pending: counts.pending || 0,
            approved: counts.approved || 0,
            active: counts.approved || 0, // Alias for frontend compatibility
            rejected: counts.rejected || 0
          }
        },
        pagination: {
          total: finalRequestCount,
          limit: parseInt(limit) || 100,
          offset: parseInt(offset) || 0,
          pages: Math.ceil(finalRequestCount / (parseInt(limit) || 100))
        },
        summary,
        stats: counts // For backward compatibility
      });
    } catch (serializeError) {
      console.error('[PLAN ACTIVATION] Error serializing response:', serializeError);
      console.error('[PLAN ACTIVATION] Serialize error details:', {
        message: serializeError.message,
        stack: serializeError.stack
      });
      // Try to send a simplified response
      res.json({
        success: true,
        data: {
          requests: [],
          counts: {
            pending: counts.pending || 0,
            approved: counts.approved || 0,
            active: counts.approved || 0,
            rejected: counts.rejected || 0
          }
        },
        pagination: {
          total: 0,
          limit: parseInt(limit) || 100,
          offset: parseInt(offset) || 0,
          pages: 0
        },
        summary,
        stats: counts,
        error: 'Error serializing request data',
        message: serializeError.message
      });
    }

  } catch (error) {
    console.error('[PLAN ACTIVATION] ERROR:', error);
    console.error('[PLAN ACTIVATION] Error name:', error.name);
    console.error('[PLAN ACTIVATION] Error message:', error.message);
    console.error('[PLAN ACTIVATION] Error stack:', error.stack);
    if (error.original) {
      console.error('[PLAN ACTIVATION] Original error:', error.original);
      console.error('[PLAN ACTIVATION] Original error message:', error.original.message);
      console.error('[PLAN ACTIVATION] Original error code:', error.original.code);
      
      // Extract errors from AggregateError
      if (error.original.errors && Array.isArray(error.original.errors)) {
        console.error('[PLAN ACTIVATION] Multiple errors found:', error.original.errors.length);
        error.original.errors.forEach((err, idx) => {
          console.error(`[PLAN ACTIVATION] Error ${idx + 1}:`, {
            message: err.message,
            code: err.code,
            number: err.number,
            state: err.state,
            class: err.class,
            serverName: err.serverName,
            procName: err.procName,
            lineNumber: err.lineNumber
          });
        });
      }
    }
    if (error.sql) {
      console.error('[PLAN ACTIVATION] Failed SQL:', error.sql);
    }
    
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch plan purchase requests',
      message: error.message,
      sqlError: error.original ? error.original.message : undefined,
      details: process.env.NODE_ENV === 'development' ? {
        stack: error.stack,
        sql: error.sql,
        original: error.original
      } : undefined
    });
  }
});

/**
 * @route   GET /api/v1/admin/plan-activation/pending
 * @desc    Get pending plan activation requests
 * @access  Private (Admin)
 */
router.get('/pending', adminAuth, async (req, res) => {
  try {
    const requests = await MiningPurchaseRequest.findAll({
      where: { status: 'pending' },
      order: [['created_at', 'ASC']],
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'email', 'first_name', 'last_name', 'kyc_status', 'balance']
        },
        {
          model: MiningPackage,
          as: 'package'
        }
      ]
    });

    res.json({
      success: true,
      data: requests,
      count: requests.length
    });

  } catch (error) {
    console.error('Admin get pending activations error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch pending activations',
      details: error.message 
    });
  }
});

/**
 * @route   GET /api/v1/admin/plan-activation/:id
 * @desc    Get specific purchase request details
 * @access  Private (Admin)
 */
router.get('/:id', adminAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const request = await MiningPurchaseRequest.findByPk(id, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'username', 'email', 'first_name', 'last_name', 'kyc_status', 'balance', 'created_at']
        },
        {
          model: MiningPackage,
          as: 'package'
        },
        {
          model: User,
          as: 'admin',
          attributes: ['id', 'username', 'email'],
          required: false
        },
        {
          model: UserMining,
          as: 'mining_session',
          required: false
        }
      ]
    });

    if (!request) {
      return res.status(404).json({ error: 'Purchase request not found' });
    }

    // Get user's purchase history
    const userHistory = await MiningPurchaseRequest.findAll({
      where: { 
        user_id: request.user_id,
        id: { [Op.ne]: id }
      },
      limit: 10,
      order: [['created_at', 'DESC']],
      include: [
        {
          model: MiningPackage,
          as: 'package',
          attributes: ['name', 'type']
        }
      ]
    });

    res.json({
      success: true,
      data: {
        request,
        user_history: userHistory
      }
    });

  } catch (error) {
    console.error('Admin get purchase request error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch purchase request',
      details: error.message 
    });
  }
});

/**
 * @route   POST /api/v1/admin/plan-activation/:id/activate
 * @desc    Activate a mining plan for user
 * @access  Private (Admin)
 */
router.post('/:id/activate', [
  adminAuth,
  body('start_date').optional().isISO8601(),
  body('admin_notes').optional().isString()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { start_date, admin_notes } = req.body;
    const adminId = req.user.id;

    const request = await MiningPurchaseRequest.findByPk(id, {
      include: [
        { 
          model: User, 
          as: 'user',
          attributes: [
            'id', 'email', 'username', 'first_name', 'last_name', 'phone',
            'referral_code', 'referred_by', 'kyc_status', 'kyc_level',
            'email_verified', 'is_active', 'role', 'is_admin', 'admin_role',
            'balance', 'mining_balance', 'staking_balance', 'total_referrals',
            'direct_referrals', 'failed_login_attempts', 'locked_until',
            'last_login', 'created_at', 'updated_at'
          ]
        },
        { model: MiningPackage, as: 'package' }
      ],
      attributes: [
        'id', 'user_id', 'package_id', 'amount', 'currency', 'status',
        'payment_method', 'admin_id', 'admin_notes', 'rejection_reason',
        'user_mining_id', 'activated_at', 'reviewed_at', 'refunded_at',
        'metadata', 'created_at', 'updated_at'
      ]
    });

    if (!request) {
      console.log('[ACTIVATE] Request not found for ID:', id);
      return res.status(404).json({ error: 'Purchase request not found' });
    }

    console.log('[ACTIVATE] Request found:', {
      id: request.id,
      status: request.status,
      user_id: request.user_id,
      package_id: request.package_id,
      has_user: !!request.user,
      has_package: !!request.package
    });

    if (request.status !== 'pending') {
      console.log('[ACTIVATE] Invalid status:', request.status);
      return res.status(400).json({ 
        success: false,
        error: `Cannot activate request with status: ${request.status}`,
        current_status: request.status,
        message: request.status === 'active' 
          ? 'This request has already been activated.' 
          : request.status === 'rejected'
          ? 'This request has been rejected and cannot be activated.'
          : `Request is in ${request.status} status and cannot be activated. Only pending requests can be activated.`
      });
    }

    // Parse metadata to get blockchain fields (they're stored in metadata, not as columns)
    let metadata = request.metadata || {};
    // If metadata is a string, parse it
    if (typeof metadata === 'string') {
      try {
        metadata = JSON.parse(metadata);
      } catch (e) {
        console.warn('Failed to parse metadata:', e);
        metadata = {};
      }
    }
    const blockchainNetwork = metadata.blockchain_network || null;
    const tokenType = metadata.token_type || null;
    const userWalletAddress = metadata.user_wallet_address || null;
    const adminWalletAddress = metadata.admin_wallet_address || null;

    let miningPackage = request.package;
    if (!miningPackage) {
      console.log('[ACTIVATE] Package not found. Request package_id:', request.package_id);
      // Try to fetch package directly
      const packageDirect = await MiningPackage.findByPk(request.package_id);
      if (!packageDirect) {
        return res.status(400).json({ error: 'Mining package not found for this request' });
      }
      // Use the directly fetched package
      request.package = packageDirect;
      miningPackage = packageDirect;
    }

    let user = request.user;
    if (!user) {
      console.log('[ACTIVATE] User not found. Request user_id:', request.user_id);
      // Try to fetch user directly
      const userDirect = await User.findByPk(request.user_id, {
        attributes: [
          'id', 'email', 'username', 'first_name', 'last_name', 'phone',
          'referral_code', 'referred_by', 'kyc_status', 'kyc_level',
          'email_verified', 'is_active', 'role', 'is_admin', 'admin_role',
          'balance', 'mining_balance', 'staking_balance', 'total_referrals',
          'direct_referrals', 'failed_login_attempts', 'locked_until',
          'last_login', 'created_at', 'updated_at'
        ]
      });
      if (!userDirect) {
        console.log('[ACTIVATE] User not found in database. User ID:', request.user_id);
        return res.status(400).json({ 
          success: false,
          error: 'User not found for this request',
          user_id: request.user_id,
          message: 'The user associated with this purchase request no longer exists in the database.'
        });
      }
      // Use the directly fetched user
      request.user = userDirect;
      user = userDirect;
    }

    const startDate = start_date ? new Date(start_date) : new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + miningPackage.duration_days);

    const packagePrice = parseFloat(request.amount || miningPackage.price || 0);

    // For blockchain payments, skip balance check (funds are on blockchain, not in internal balance)
    // Only check balance for 'balance' payment method
    if (request.payment_method === 'balance') {
      const userBalance = parseFloat(user.balance || 0);
      if (userBalance < packagePrice) {
        return res.status(400).json({ 
          error: 'User has insufficient balance. Request cannot be approved.',
          user_balance: userBalance,
          required: packagePrice
        });
      }
    }

    // Get admin wallet addresses from settings (all networks)
    const adminWalletSettings = await SystemSetting.getSetting('admin_wallet_addresses');
    let adminWalletAddresses = {}; // { ethereum: '0x...', polygon: '0x...', bsc: '0x...' }
    let adminUserId = null;
    
    // Try to get admin user ID from settings, or use system admin
    const adminUserEmail = await SystemSetting.getSetting('admin_receiver_email');
    if (adminUserEmail) {
      const adminUser = await User.findOne({ 
        where: { email: adminUserEmail },
        attributes: [
          'id', 'email', 'username', 'first_name', 'last_name', 'phone',
          'referral_code', 'referred_by', 'kyc_status', 'kyc_level',
          'email_verified', 'is_active', 'role', 'is_admin', 'admin_role',
          'balance', 'mining_balance', 'staking_balance', 'total_referrals',
          'direct_referrals', 'failed_login_attempts', 'locked_until',
          'last_login', 'created_at', 'updated_at'
        ]
      });
      if (adminUser) {
        adminUserId = adminUser.id;
      }
    }
    
    // If no admin user email set, find first super_admin or admin
    if (!adminUserId) {
      const systemAdmin = await User.findOne({ 
        where: { 
          [Op.or]: [
            { role: 'super_admin' },
            { role: 'admin' },
            { is_admin: true }
          ]
        },
        attributes: [
          'id', 'email', 'username', 'first_name', 'last_name', 'phone',
          'referral_code', 'referred_by', 'kyc_status', 'kyc_level',
          'email_verified', 'is_active', 'role', 'is_admin', 'admin_role',
          'balance', 'mining_balance', 'staking_balance', 'total_referrals',
          'direct_referrals', 'failed_login_attempts', 'locked_until',
          'last_login', 'created_at', 'updated_at'
        ],
        order: [['id', 'ASC']]
      });
      if (systemAdmin) {
        adminUserId = systemAdmin.id;
      }
    }
    
    // Parse admin wallet addresses for all networks
    if (adminWalletSettings) {
      if (typeof adminWalletSettings === 'string') {
        try {
          adminWalletAddresses = JSON.parse(adminWalletSettings);
        } catch (e) {
          console.error('Error parsing admin wallet addresses:', e);
        }
      } else {
        adminWalletAddresses = adminWalletSettings;
      }
      
      // Normalize keys (handle both lowercase and capitalized)
      if (adminWalletAddresses.Ethereum && !adminWalletAddresses.ethereum) {
        adminWalletAddresses.ethereum = adminWalletAddresses.Ethereum;
      }
      if (adminWalletAddresses.Polygon && !adminWalletAddresses.polygon) {
        adminWalletAddresses.polygon = adminWalletAddresses.Polygon;
      }
      if (adminWalletAddresses.BSC && !adminWalletAddresses.bsc) {
        adminWalletAddresses.bsc = adminWalletAddresses.BSC;
      }
    }

    // Deduct amount from user balance (only for balance payments)
    if (request.payment_method === 'balance') {
      const userBalance = parseFloat(user.balance || 0);
      await user.update({
        balance: userBalance - packagePrice
      });
    }

    // Add amount to admin's internal balance (if admin user found)
    if (adminUserId) {
      try {
        const adminUser = await User.findByPk(adminUserId, {
          attributes: [
            'id', 'email', 'username', 'first_name', 'last_name', 'phone',
            'referral_code', 'referred_by', 'kyc_status', 'kyc_level',
            'email_verified', 'is_active', 'role', 'is_admin', 'admin_role',
            'balance', 'mining_balance', 'staking_balance', 'total_referrals',
            'direct_referrals', 'failed_login_attempts', 'locked_until',
            'last_login', 'created_at', 'updated_at'
          ]
        });
        if (adminUser) {
          const adminBalance = parseFloat(adminUser.balance || 0);
          await adminUser.update({
            balance: adminBalance + packagePrice
          });
          
          // Create transaction record for admin
          await Transaction.create({
            user_id: adminUserId,
            type: 'package_payment',
            amount: packagePrice,
            currency: 'USD',
            status: 'completed',
            description: `Package purchase payment from user ${user.email || user.username} (Request ID: ${request.id})`,
            reference_id: request.id,
            reference_type: 'mining_purchase_request'
          });
        }
      } catch (adminError) {
        // Log error but don't fail the approval
        console.error('Error adding funds to admin balance:', adminError.message);
      }
    }

    // Transfer funds to admin blockchain address (use network/token from metadata)
    // Use the network and token type specified in the purchase request metadata
    if (blockchainNetwork && tokenType && userWalletAddress && adminWalletAddress && blockchainService) {
      try {
        const network = blockchainNetwork.toLowerCase();
        const tokenTypeLower = tokenType.toLowerCase();
        const userWalletAddressFinal = userWalletAddress;
        const adminAddress = adminWalletAddress;

        // Get user's wallet for this network
        const userWallet = await UserWallet.findOne({
          where: { 
            user_id: request.user_id, 
            address: userWalletAddressFinal.toLowerCase(),
            network: network
          }
        });

        if (!userWallet || !userWallet.encrypted_private_key) {
          console.error(`User wallet not found or missing private key for ${network} network`);
          console.warn('⚠️  Blockchain transfer skipped. Admin should verify user sent funds manually.');
          console.warn(`⚠️  User wallet address: ${userWalletAddressFinal}`);
          console.warn(`⚠️  Admin wallet address: ${adminAddress}`);
          console.warn(`⚠️  Amount: ${packagePrice} ${tokenTypeLower.toUpperCase()}`);
          console.warn('⚠️  Continuing with activation - admin should verify payment manually via blockchain explorer.');
          // Continue with activation even if blockchain transfer fails
          // Admin can verify payment manually
        } else {
          const CryptoUtils = require('../../utils/crypto');
          
          if (tokenTypeLower === 'usdt') {
            // Transfer USDT token
            const usdtAddress = USDT_ADDRESSES[network];
            if (!usdtAddress) {
              console.error(`USDT not supported on ${network} network`);
            } else {
              try {
                // Check user's USDT balance first
          const userBlockchainBalance = await blockchainService.getTokenBalance(
                  userWalletAddress,
                  usdtAddress,
                  network
                );

                const availableBalance = parseFloat(userBlockchainBalance?.balance || 0);
                
                if (userBlockchainBalance?.success && availableBalance >= packagePrice) {
            // Decrypt user's private key
            const userPrivateKey = CryptoUtils.decrypt(userWallet.encrypted_private_key);

            // Transfer USDT from user to admin
            const transferResult = await blockchainService.sendToken(
              userPrivateKey,
                    adminAddress,
              usdtAddress,
                    packagePrice.toString(),
                    network
                  );

                  if (transferResult.success) {
                    console.log(`✅ Successfully transferred ${packagePrice} USDT from ${network} network to admin address ${adminAddress}`);
                    console.log(`Transaction hash: ${transferResult.txHash}`);
                    
                    // Create transaction record for blockchain transfer
                    await Transaction.create({
                      user_id: request.user_id,
                      type: 'package_payment_blockchain',
                      amount: packagePrice,
                      currency: 'USDT',
                      status: 'completed',
                      description: `Package purchase - USDT transfer on ${network} network to admin`,
                      reference_id: transferResult.txHash || null,
                      reference_type: 'mining_purchase_request',
                      metadata: JSON.stringify({
                        network: network,
                        token_type: tokenTypeLower,
                        from_address: userWalletAddress,
                        to_address: adminAddress,
                        tx_hash: transferResult.txHash,
                        request_id: request.id
                      })
                    });
                  } else {
                    console.error(`Failed to transfer USDT on ${network} network:`, transferResult.error);
                    console.warn('⚠️  Blockchain transfer failed. Admin should verify user sent funds manually.');
                  }
                } else {
                  console.warn(`User has insufficient USDT balance (${availableBalance}) on ${network} network (required: ${packagePrice})`);
                  console.warn('⚠️  Blockchain transfer skipped. Admin should verify user sent funds manually.');
                }
              } catch (transferError) {
                console.error(`Error transferring USDT on ${network} network:`, transferError.message);
                console.warn('⚠️  Blockchain transfer error. Admin should verify user sent funds manually.');
              }
            }
          } else if (tokenTypeLower === 'native') {
            // Transfer native token (ETH, MATIC, BNB)
            try {
              // Check user's native balance first
              const nativeBalance = await blockchainService.getBalance(userWalletAddress, network);
              
              const availableBalance = parseFloat(nativeBalance?.balance || 0);
              
              if (nativeBalance?.success && availableBalance >= packagePrice) {
                // Decrypt user's private key
                const userPrivateKey = CryptoUtils.decrypt(userWallet.encrypted_private_key);

                // Transfer native token from user to admin
                const transferResult = await blockchainService.sendTransaction(
                  userPrivateKey,
                  adminAddress,
                  packagePrice.toString(),
                  network
                );

                if (transferResult.success) {
                  console.log(`✅ Successfully transferred ${packagePrice} native token from ${network} network to admin address ${adminAddress}`);
                  console.log(`Transaction hash: ${transferResult.txHash}`);
                  
                  // Create transaction record
                  await Transaction.create({
                    user_id: request.user_id,
                    type: 'package_payment_blockchain',
                    amount: packagePrice,
                    currency: network.toUpperCase(),
                    status: 'completed',
                    description: `Package purchase - Native token transfer on ${network} network to admin`,
                    reference_id: transferResult.txHash || null,
                    reference_type: 'mining_purchase_request',
                    metadata: JSON.stringify({
                      network: network,
                      token_type: tokenTypeLower,
                      from_address: userWalletAddressFinal,
                      to_address: adminAddress,
                      tx_hash: transferResult.txHash,
                      request_id: request.id
                    })
                  });
                } else {
                  console.error(`Failed to transfer native token on ${network} network:`, transferResult.error);
                  console.warn('⚠️  Blockchain transfer failed. Admin should verify user sent funds manually.');
                }
              } else {
                console.warn(`User has insufficient native balance (${availableBalance}) on ${network} network (required: ${packagePrice})`);
                console.warn('⚠️  Blockchain transfer skipped. Admin should verify user sent funds manually.');
              }
            } catch (transferError) {
              console.error(`Error transferring native token on ${network} network:`, transferError.message);
              console.warn('⚠️  Blockchain transfer error. Admin should verify user sent funds manually.');
            }
          }
        }
      } catch (transferError) {
        // Log error but don't fail the approval - funds are already deducted and added to admin balance
        console.error('Error in blockchain transfer process:', transferError.message);
        console.error('Stack:', transferError.stack);
        console.warn('⚠️  Package approval continues (internal balance already transferred). Admin should verify blockchain transfer manually.');
      }
    } else {
      if (!blockchainNetwork || !tokenType) {
        console.log('ℹ️  Purchase request does not specify blockchain network/token. Skipping blockchain transfer.');
      } else if (!userWalletAddress || !adminWalletAddress) {
        console.warn('⚠️  Purchase request missing wallet addresses. Skipping blockchain transfer.');
      } else if (!blockchainService) {
        console.log('⚠️  Blockchain service not available. Skipping blockchain transfer.');
      }
    }

    // Count user's existing mining sessions to determine wallet number
    const existingMiningSessions = await UserMining.count({
      where: { user_id: request.user_id }
    });
    const walletNumber = existingMiningSessions + 1;

    // Create dedicated wallet address for this mining session
    // Use blockchain network from metadata if available, otherwise default to ethereum
    const walletNetwork = blockchainNetwork || 'ethereum';
    let walletAddress;
    try {
      // Generate a random address (in production, use proper wallet generation)
      const randomAddress = `0x${Math.random().toString(16).substr(2, 40)}`;
      
      walletAddress = await WalletAddress.create({
        user_id: request.user_id,
        network: walletNetwork,
        address: randomAddress,
        token_type: tokenType || 'native',
        is_primary: walletNumber === 1,
        is_verified: false
      });
    } catch (walletError) {
      console.error('Error creating wallet address:', walletError.message);
      // If wallet creation fails, continue without it (wallet_address_id will be null)
      walletAddress = { id: null };
    }

    // Create active mining session
    // Calculate total reward (use reward_amount from package, or calculate from daily_reward * duration_days)
    const totalReward = parseFloat(miningPackage.reward_amount || 0);
    const dailyReward = parseFloat(miningPackage.daily_reward || 0);
    const calculatedTotalReward = totalReward > 0 ? totalReward : (dailyReward * miningPackage.duration_days);
    
    const userMining = await UserMining.create({
      user_id: request.user_id,
      package_id: request.package_id,
      status: 'active',
      progress: 0,
      mining_speed: 1.0,
      direct_referrals: 0,
      reward_started: false,
      total_reward_usdtz: calculatedTotalReward, // Required field
      earned_usdtz: 0,
      started_at: startDate,
      completed_at: null,
      completed_milestones: '[]',
      total_milestone_payouts: 0
    });

    // Update purchase request
    await request.update({
      status: 'active',
      admin_id: adminId,
      admin_notes: admin_notes,
      activated_at: new Date(),
      reviewed_at: new Date(),
      user_mining_id: userMining.id
    });

    // Update transaction
    await Transaction.update(
      { 
        status: 'completed',
        updated_at: new Date()
      },
      { 
        where: { 
          reference_id: request.id,
          reference_type: 'mining_purchase_request'
        } 
      }
    );

    // Create audit log
    await AuditLog.create({
      admin_id: adminId,
      action: 'activate_mining_plan',
      target_type: 'mining_purchase_request',
      target_id: request.id,
      details: {
        user_id: request.user_id,
        package_id: request.package_id,
        package_name: miningPackage.name,
        amount: request.amount,
        user_mining_id: userMining.id,
        start_date: startDate,
        end_date: endDate,
        admin_notes
      }
    });

    // Send notification to user about approval
    if (notificationService) {
      try {
        const template = notificationService.templates.packagePurchaseApproved(
          miningPackage.name || 'Package',
          packagePrice
        );
        await notificationService.createNotification(
          request.user_id,
          template.title,
          template.message,
          template.type,
          {
            request_id: request.id,
            package_id: miningPackage.id,
            package_name: miningPackage.name,
            amount: packagePrice,
            user_mining_id: userMining.id,
            start_date: startDate,
            end_date: endDate
          }
        );
      } catch (notifError) {
        console.error('Failed to send approval notification:', notifError);
        // Don't fail the approval if notification fails
      }
    }

    res.json({
      success: true,
      message: 'Mining plan activated successfully',
      data: {
        request_id: request.id,
        user_mining_id: userMining.id,
        package_name: miningPackage.name,
        start_date: startDate,
        end_date: endDate,
        duration_days: miningPackage.duration_days,
        status: 'active'
      }
    });

  } catch (error) {
    console.error('═══════════════════════════════════════════════════════');
    console.error('❌ ADMIN ACTIVATE PLAN ERROR');
    console.error('═══════════════════════════════════════════════════════');
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    if (error.original) {
      console.error('Original error:', error.original);
      console.error('Original message:', error.original.message);
      console.error('Original code:', error.original.code);
    }
    if (error.sql) {
      console.error('SQL query:', error.sql);
    }
    console.error('═══════════════════════════════════════════════════════');
    
    res.status(500).json({ 
      success: false,
      error: 'Failed to activate mining plan',
      message: error.message,
      details: process.env.NODE_ENV === 'development' ? {
        stack: error.stack,
        sql: error.sql,
        original: error.original
      } : undefined
    });
  }
});

/**
 * @route   PUT /api/v1/admin/plan-activation/:id/reject
 * @desc    Reject a plan purchase request and refund
 * @access  Private (Admin)
 */
router.put('/:id/reject', [
  adminAuth,
  body('rejection_reason').notEmpty().withMessage('Rejection reason is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { rejection_reason } = req.body;
    const adminId = req.user.id;

    const request = await MiningPurchaseRequest.findByPk(id, {
      include: [
        { 
          model: User, 
          as: 'user',
          attributes: [
            'id', 'email', 'username', 'first_name', 'last_name', 'phone',
            'referral_code', 'referred_by', 'kyc_status', 'kyc_level',
            'email_verified', 'is_active', 'role', 'is_admin', 'admin_role',
            'balance', 'mining_balance', 'staking_balance', 'total_referrals',
            'direct_referrals', 'failed_login_attempts', 'locked_until',
            'last_login', 'created_at', 'updated_at'
          ]
        },
        { model: MiningPackage, as: 'package' }
      ]
    });

    if (!request) {
      return res.status(404).json({ error: 'Purchase request not found' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ 
        error: `Cannot reject request with status: ${request.status}` 
      });
    }

    // Ensure package is loaded (fallback if include didn't work)
    let miningPackage = request.package;
    if (!miningPackage) {
      console.log('[REJECT] Package not found. Request package_id:', request.package_id);
      const packageDirect = await MiningPackage.findByPk(request.package_id);
      if (!packageDirect) {
        return res.status(400).json({ error: 'Mining package not found for this request' });
      }
      request.package = packageDirect;
      miningPackage = packageDirect;
    }

    // Refund amount to user (only for balance payments - blockchain payments don't need refund)
    // For blockchain payments, funds are on blockchain, not in internal balance
    if (request.payment_method === 'balance') {
      const user = await User.findByPk(request.user_id, {
        attributes: [
          'id', 'email', 'username', 'first_name', 'last_name', 'phone',
          'referral_code', 'referred_by', 'kyc_status', 'kyc_level',
          'email_verified', 'is_active', 'role', 'is_admin', 'admin_role',
          'balance', 'mining_balance', 'staking_balance', 'total_referrals',
          'direct_referrals', 'failed_login_attempts', 'locked_until',
          'last_login', 'created_at', 'updated_at'
        ]
      });
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      await user.update({
        balance: parseFloat(user.balance || 0) + parseFloat(request.amount || 0)
      });
    } else {
      console.log('[REJECT] Blockchain payment - no internal balance refund needed');
    }

    // Update request status
    await request.update({
      status: 'rejected',
      rejection_reason: rejection_reason,
      admin_id: adminId,
      reviewed_at: new Date(),
      refunded_at: new Date()
    });

    // Update transaction
    await Transaction.update(
      { 
        status: 'refunded',
        updated_at: new Date()
      },
      { 
        where: { 
          reference_id: request.id,
          reference_type: 'mining_purchase_request'
        } 
      }
    );

    // Create audit log
    await AuditLog.create({
      admin_id: adminId,
      action: 'reject_mining_purchase',
      target_type: 'mining_purchase_request',
      target_id: request.id,
      details: {
        user_id: request.user_id,
        package_id: request.package_id,
        package_name: miningPackage?.name || 'Unknown Package',
        amount: request.amount,
        rejection_reason,
        refunded: request.payment_method === 'balance' // Only refunded if balance payment
      }
    });

    // Send notification to user about rejection
    if (notificationService) {
      try {
        const template = notificationService.templates.packagePurchaseRejected(
          miningPackage?.name || 'Package',
          request.amount,
          rejection_reason
        );
        await notificationService.createNotification(
          request.user_id,
          template.title,
          template.message,
          template.type,
          {
            request_id: request.id,
            package_id: request.package_id,
            package_name: miningPackage?.name || 'Unknown Package',
            amount: request.amount,
            rejection_reason: rejection_reason
          }
        );
      } catch (notifError) {
        console.error('Failed to send rejection notification:', notifError);
        // Don't fail the rejection if notification fails
      }
    }

    res.json({
      success: true,
      message: 'Purchase request rejected and amount refunded successfully',
      data: {
        request_id: request.id,
        refunded_amount: request.amount,
        rejection_reason
      }
    });

  } catch (error) {
    console.error('Admin reject purchase error:', error);
    res.status(500).json({ 
      error: 'Failed to reject purchase request',
      details: error.message 
    });
  }
});

/**
 * @route   GET /api/v1/admin/plan-activation/stats/dashboard
 * @desc    Get plan activation statistics for admin dashboard
 * @access  Private (Admin)
 */
router.get('/stats/dashboard', adminAuth, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Overall stats
    const totalStats = await MiningPurchaseRequest.findAll({
      attributes: [
        'status',
        [db.sequelize.fn('COUNT', db.sequelize.col('id')), 'count'],
        [db.sequelize.fn('SUM', db.sequelize.col('amount')), 'total_amount']
      ],
      group: ['status'],
      raw: true
    });

    // Today's stats
    const todayStats = await MiningPurchaseRequest.findAll({
      where: {
        created_at: { [Op.gte]: today }
      },
      attributes: [
        [db.sequelize.fn('COUNT', db.sequelize.col('id')), 'count'],
        [db.sequelize.fn('SUM', db.sequelize.col('amount')), 'total_amount']
      ],
      raw: true
    });

    // Pending count
    const pendingCount = await MiningPurchaseRequest.count({
      where: { status: 'pending' }
    });

    // Active mining plans count
    const activePlansCount = await UserMining.count({
      where: { status: 'active' }
    });

    const summary = {
      total: {},
      today: {
        count: todayStats[0]?.count || 0,
        amount: parseFloat(todayStats[0]?.total_amount || 0)
      },
      pending_count: pendingCount,
      active_plans_count: activePlansCount
    };

    totalStats.forEach(stat => {
      summary.total[stat.status] = {
        count: parseInt(stat.count),
        amount: parseFloat(stat.total_amount || 0)
      };
    });

    res.json({
      success: true,
      data: summary
    });

  } catch (error) {
    console.error('Admin plan activation stats error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch plan activation statistics',
      details: error.message 
    });
  }
});

/**
 * @route   GET /api/v1/admin/plan-activation/user/:userId/active-plans
 * @desc    Get user's active mining plans
 * @access  Private (Admin)
 */
router.get('/user/:userId/active-plans', adminAuth, async (req, res) => {
  try {
    const { userId } = req.params;

    const activePlans = await UserMining.findAll({
      where: {
        user_id: userId,
        status: 'active'
      },
      include: [
        {
          model: MiningPackage,
          as: 'package',
          attributes: ['id', 'name', 'type', 'price']
        }
      ],
      order: [['created_at', 'DESC']]
    });

    res.json({
      success: true,
      data: activePlans,
      count: activePlans.length
    });

  } catch (error) {
    console.error('Get user active plans error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch user active plans',
      details: error.message 
    });
  }
});

module.exports = router;
