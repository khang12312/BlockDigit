/**
 * Data Transformers
 * Converts SQL snake_case to frontend camelCase
 */

/**
 * Transform User data from SQL format to frontend format
 * @param {Object} user - Sequelize User instance or plain object
 * @returns {Object} Transformed user object
 */
function transformUserForFrontend(user) {
  if (!user) return null;

  // Get the raw data - try toJSON() first, then fallback to direct access
  let userData;
  if (typeof user.toJSON === 'function') {
    userData = user.toJSON();
  } else {
    userData = user;
  }

  // For Sequelize models, also try direct access to balance in case toJSON doesn't include it
  // Extract balance directly from Sequelize instance if needed
  let balance = 0;
  
  // Try multiple ways to access balance
  if (userData.balance != null && userData.balance !== undefined) {
    balance = Number(userData.balance);
  } else if (user) {
    // Try direct property access
    if (user.balance != null && user.balance !== undefined) {
      balance = Number(user.balance);
    }
    // Try get() method (Sequelize instance method)
    else if (typeof user.get === 'function') {
      const balanceValue = user.get('balance');
      if (balanceValue != null && balanceValue !== undefined) {
        balance = Number(balanceValue);
      }
    }
    // Try dataValues (Sequelize internal)
    else if (user.dataValues && user.dataValues.balance != null) {
      balance = Number(user.dataValues.balance);
    }
  }

  // Helper function to extract balance fields from multiple sources
  const extractBalance = (fieldName, snakeCaseName) => {
    // Try userData first
    if (userData[fieldName] != null) return Number(userData[fieldName]);
    if (userData[snakeCaseName] != null) return Number(userData[snakeCaseName]);
    
    // Try user object directly
    if (user) {
      if (user[fieldName] != null) return Number(user[fieldName]);
      if (user[snakeCaseName] != null) return Number(user[snakeCaseName]);
      
      // Try get() method
      if (typeof user.get === 'function') {
        const value = user.get(snakeCaseName) ?? user.get(fieldName);
        if (value != null) return Number(value);
      }
      
      // Try dataValues
      if (user.dataValues) {
        if (user.dataValues[fieldName] != null) return Number(user.dataValues[fieldName]);
        if (user.dataValues[snakeCaseName] != null) return Number(user.dataValues[snakeCaseName]);
      }
    }
    
    return 0;
  };

  // Same for other balance fields
  let miningBalance = extractBalance('miningBalance', 'mining_balance');
  let stakingBalance = extractBalance('stakingBalance', 'staking_balance');
  let totalEarnings = extractBalance('totalEarnings', 'total_earnings');

  // Debug log
  if (userData.id && (balance > 0 || userData.balance != null || (user && user.balance != null))) {
    console.log(`[Transform] User ${userData.id}: userData.balance=${userData.balance}, user.balance=${user?.balance}, final=${balance}`);
  }

  return {
    id: userData.id,
    email: userData.email,
    username: userData.username,
    firstName: userData.first_name,
    lastName: userData.last_name,
    fullName: `${userData.first_name || ''} ${userData.last_name || ''}`.trim() || userData.username,
    phone: userData.phone,
    phoneNumber: userData.phone, // Alias
    country: userData.country,
    bio: userData.bio,
    dateOfBirth: userData.date_of_birth,
    profilePictureUrl: userData.profile_picture_url,
    profile_picture_url: userData.profile_picture_url, // Alias
    
    // Referral system
    referralCode: userData.referral_code,
    myReferralCode: userData.referral_code, // Alias
    referredBy: userData.referred_by,
    totalReferrals: userData.total_referrals || 0,
    directReferrals: userData.direct_referrals || 0,
    
    // KYC
    kycStatus: userData.kyc_status || 'none',
    kycLevel: userData.kyc_level || 0,
    
    // Account status
    isActive: userData.is_active,
    isVerified: userData.email_verified,
    emailVerified: userData.email_verified,
    
    // Role and permissions
    role: userData.role || 'user',
    isAdmin: userData.is_admin || false,
    adminRole: userData.admin_role,
    
    // Balances - handle Decimal types from Sequelize (convert to number properly)
    balance: balance,
    availableBalance: balance, // Alias
    miningBalance: miningBalance,
    stakingBalance: stakingBalance,
    totalEarnings: totalEarnings,
    
    // Wallet (if available)
    walletAddress: userData.wallet_address,
    walletType: userData.wallet_type || 'custodial',
    
    // Mining (if available)
    miningStatus: userData.mining_status || 'inactive',
    hashRate: userData.hash_rate || 0,
    investmentAmount: userData.investment_amount || 0,
    
    // Timestamps
    lastLogin: userData.last_login,
    createdAt: userData.created_at || userData.createdAt,
    updatedAt: userData.updated_at || userData.updatedAt,
    
    // Device info (if available)
    deviceInfo: userData.device_info
  };
}

/**
 * Transform Withdrawal Request data
 * @param {Object} withdrawal - Sequelize WithdrawalRequest instance
 * @returns {Object} Transformed withdrawal object
 */
function transformWithdrawalForFrontend(withdrawal) {
  if (!withdrawal) return null;

  const data = typeof withdrawal.toJSON === 'function' ? withdrawal.toJSON() : withdrawal;

  return {
    id: data.id,
    userId: data.user_id,
    amount: parseFloat(data.amount),
    walletAddress: data.wallet_address,
    network: data.network,
    status: data.status,
    txHash: data.tx_hash,
    reviewedBy: data.reviewed_by,
    reviewedAt: data.reviewed_at,
    processedAt: data.processed_at,
    failureReason: data.failure_reason,
    notes: data.notes,
    createdAt: data.created_at || data.createdAt,
    updatedAt: data.updated_at || data.updatedAt,
    user: data.user ? transformUserForFrontend(data.user) : null
  };
}

/**
 * Transform Mining Package data
 * @param {Object} pkg - Sequelize MiningPackage instance
 * @returns {Object} Transformed mining package object
 */
function transformMiningPackageForFrontend(pkg) {
  if (!pkg) return null;

  const data = typeof pkg.toJSON === 'function' ? pkg.toJSON() : pkg;

  return {
    id: data.id,
    name: data.name,
    price: parseFloat(data.price),
    rewardAmount: parseFloat(data.reward_amount),
    rewardToken: data.reward_token || 'USDT.z',
    durationDays: data.duration_days,
    requiredReferrals: data.required_referrals,
    baseHashRate: parseFloat(data.base_hash_rate),
    description: data.description,
    isActive: data.is_active,
    createdAt: data.created_at || data.createdAt,
    updatedAt: data.updated_at || data.updatedAt
  };
}

/**
 * Transform Staking Pool data
 * @param {Object} pool - Sequelize StakingPool instance
 * @returns {Object} Transformed staking pool object
 */
function transformStakingPoolForFrontend(pool) {
  if (!pool) return null;

  const data = typeof pool.toJSON === 'function' ? pool.toJSON() : pool;

  return {
    id: data.id,
    name: data.name,
    tokenSymbol: data.token_symbol,
    apy: parseFloat(data.apy),
    minStake: parseFloat(data.min_stake),
    maxStake: parseFloat(data.max_stake),
    lockPeriodDays: data.lock_period_days,
    totalStaked: parseFloat(data.total_staked),
    totalRewards: parseFloat(data.total_rewards),
    isActive: data.is_active,
    createdAt: data.created_at || data.createdAt,
    updatedAt: data.updated_at || data.updatedAt
  };
}

/**
 * Transform KYC Document data
 * @param {Object} doc - Sequelize KYCDocument instance
 * @returns {Object} Transformed KYC document object
 */
function transformKYCDocumentForFrontend(doc) {
  if (!doc) return null;

  const data = typeof doc.toJSON === 'function' ? doc.toJSON() : doc;

  return {
    id: data.id,
    userId: data.user_id,
    documentType: data.document_type,
    documentNumber: data.document_number,
    filePath: data.file_path,
    status: data.status,
    rejectionReason: data.rejection_reason,
    reviewedBy: data.reviewed_by,
    reviewedAt: data.reviewed_at,
    expiryDate: data.expiry_date,
    createdAt: data.created_at || data.createdAt,
    updatedAt: data.updated_at || data.updatedAt,
    user: data.user ? transformUserForFrontend(data.user) : null
  };
}

module.exports = {
  transformUserForFrontend,
  transformWithdrawalForFrontend,
  transformMiningPackageForFrontend,
  transformStakingPoolForFrontend,
  transformKYCDocumentForFrontend
};
