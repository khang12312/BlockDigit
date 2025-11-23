/**
 * Sequelize Models Index
 * Initializes all models and associations
 */

const { Sequelize } = require('sequelize');
const config = require('../../../config/database');

const env = process.env.NODE_ENV || 'development';
const dbConfig = config[env];

// Initialize Sequelize
const sequelize = new Sequelize(
  dbConfig.database,
  dbConfig.username,
  dbConfig.password,
  {
    host: dbConfig.host,
    port: dbConfig.port,
    dialect: dbConfig.dialect,
    dialectOptions: dbConfig.dialectOptions,
    logging: dbConfig.logging,
    pool: dbConfig.pool,
    define: dbConfig.define
  }
);

// Import models
const User = require('./User')(sequelize);
const WalletAddress = require('./WalletAddress')(sequelize);
const MiningPackage = require('./MiningPackage')(sequelize);
const UserMining = require('./UserMining')(sequelize);
const MiningPurchaseRequest = require('./MiningPurchaseRequest')(sequelize);
const Transaction = require('./Transaction')(sequelize);
const WithdrawalRequest = require('./WithdrawalRequest')(sequelize);
const SystemSetting = require('./SystemSetting')(sequelize);
const ConversionRate = require('./ConversionRate')(sequelize);
const CryptoPrice = require('./CryptoPrice')(sequelize);
const StakingPool = require('./StakingPool')(sequelize);
const UserStaking = require('./UserStaking')(sequelize);
const KYCDocument = require('./KYCDocument')(sequelize);
const Announcement = require('./Announcement')(sequelize);
const AuditLog = require('./AuditLog')(sequelize);
const EmailVerification = require('./EmailVerification')(sequelize);
const ReferralTree = require('./ReferralTree')(sequelize);

// Define associations
const db = {
  sequelize,
  Sequelize,
  User,
  WalletAddress,
  MiningPackage,
  UserMining,
  MiningPurchaseRequest,
  Transaction,
  WithdrawalRequest,
  SystemSetting,
  ConversionRate,
  CryptoPrice,
  StakingPool,
  UserStaking,
  KYCDocument,
  Announcement,
  AuditLog,
  EmailVerification,
  ReferralTree
};

// User associations
User.hasMany(WalletAddress, { foreignKey: 'user_id', as: 'walletAddresses' });
User.hasMany(UserMining, { foreignKey: 'user_id', as: 'miningActivities' });
User.hasMany(MiningPurchaseRequest, { foreignKey: 'user_id', as: 'miningPurchases' });
User.hasMany(Transaction, { foreignKey: 'user_id', as: 'transactions' });
User.hasMany(WithdrawalRequest, { foreignKey: 'user_id', as: 'withdrawalRequests' });
User.hasMany(UserStaking, { foreignKey: 'user_id', as: 'stakingPositions' });
User.hasMany(KYCDocument, { foreignKey: 'user_id', as: 'kycDocuments' });
User.hasMany(AuditLog, { foreignKey: 'user_id', as: 'auditLogs' });

// Referral associations
User.hasMany(User, { foreignKey: 'referred_by', as: 'referrals' });
User.belongsTo(User, { foreignKey: 'referred_by', as: 'referrer' });

// Mining associations
MiningPackage.hasMany(UserMining, { foreignKey: 'package_id', as: 'userMinings' });
MiningPackage.hasMany(MiningPurchaseRequest, { foreignKey: 'package_id', as: 'purchaseRequests' });
UserMining.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
UserMining.belongsTo(MiningPackage, { foreignKey: 'package_id', as: 'package' });

// Mining Purchase Request associations
MiningPurchaseRequest.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
MiningPurchaseRequest.belongsTo(MiningPackage, { foreignKey: 'package_id', as: 'package' });
MiningPurchaseRequest.belongsTo(User, { foreignKey: 'admin_id', as: 'admin' });
MiningPurchaseRequest.belongsTo(UserMining, { foreignKey: 'user_mining_id', as: 'mining_session' });

// Staking associations
StakingPool.hasMany(UserStaking, { foreignKey: 'pool_id', as: 'userStakings' });
UserStaking.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
UserStaking.belongsTo(StakingPool, { foreignKey: 'pool_id', as: 'pool' });

// Withdrawal associations
WithdrawalRequest.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
WithdrawalRequest.belongsTo(User, { foreignKey: 'reviewed_by', as: 'reviewer' });

// KYC associations
KYCDocument.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
KYCDocument.belongsTo(User, { foreignKey: 'reviewed_by', as: 'reviewer' });

// Other associations
WalletAddress.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
Transaction.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
Announcement.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });
ConversionRate.belongsTo(User, { foreignKey: 'set_by', as: 'setter' });
CryptoPrice.belongsTo(User, { foreignKey: 'updated_by', as: 'updater' });
SystemSetting.belongsTo(User, { foreignKey: 'updated_by', as: 'updater' });
AuditLog.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// Referral tree associations
ReferralTree.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
ReferralTree.belongsTo(User, { foreignKey: 'referrer_id', as: 'referrer' });

// Test connection
async function testConnection() {
  try {
    await sequelize.authenticate();
    console.log('✅ SQL Server connection established successfully');
    return true;
  } catch (error) {
    console.error('❌ Unable to connect to SQL Server:', error.message);
    return false;
  }
}

// Sync database (development only)
async function syncDatabase(force = false) {
  try {
    await sequelize.sync({ force, alter: !force });
    console.log('✅ Database synchronized');
  } catch (error) {
    console.error('❌ Database sync error:', error.message);
    throw error;
  }
}

module.exports = {
  ...db,
  testConnection,
  syncDatabase
};

