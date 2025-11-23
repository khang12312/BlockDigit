/**
 * Sequelize Models Index
 * Initializes all models and associations
 */

const { Sequelize } = require('sequelize');
const path = require('path');
const config = require(path.join(__dirname, '../../config/database'));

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
const Wallet = require('./Wallet')(sequelize);
const NFT = require('./NFT')(sequelize);
const Notification = require('./Notification')(sequelize);
const PaymentHistory = require('./PaymentHistory')(sequelize);
const Sponsorship = require('./Sponsorship')(sequelize);
const AdminApiKey = require('./AdminApiKey')(sequelize);
const SecurityLog = require('./SecurityLog')(sequelize);
const TwoFactorAuth = require('./TwoFactorAuth')(sequelize);
const WalletSlot = require('./WalletSlot')(sequelize);
const UserWallet = require('./UserWallet')(sequelize);

try {
    console.log('UserWallet model loaded successfully:', !!UserWallet);
} catch (error) {
    console.error('Error loading UserWallet:', error.message);
}

// Define associations
const db = {
  sequelize,
  Sequelize,
  User,
  WalletAddress,
  MiningPackage,
  UserMining,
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
  ReferralTree,
  Wallet,
  NFT,
  Notification,
  PaymentHistory,
  Sponsorship,
  AdminApiKey,
  SecurityLog,
  TwoFactorAuth,
  WalletSlot,
  UserWallet
};

console.log('Models in db object:', Object.keys(db).filter(key => key !== 'sequelize' && key !== 'Sequelize'));

// User associations
User.hasMany(WalletAddress, { foreignKey: 'user_id', as: 'walletAddresses' });
User.hasMany(UserMining, { foreignKey: 'user_id', as: 'miningActivities' });
User.hasMany(Transaction, { foreignKey: 'user_id', as: 'transactions' });
User.hasMany(WithdrawalRequest, { foreignKey: 'user_id', as: 'withdrawalRequests' });
User.hasMany(UserStaking, { foreignKey: 'user_id', as: 'stakingPositions' });
User.hasMany(KYCDocument, { foreignKey: 'user_id', as: 'kycDocuments' });
User.hasMany(AuditLog, { foreignKey: 'user_id', as: 'auditLogs' });
User.hasMany(UserWallet, { foreignKey: 'user_id', as: 'wallets' });

// Referral associations
User.hasMany(User, { foreignKey: 'referred_by', as: 'referrals' });
User.belongsTo(User, { foreignKey: 'referred_by', as: 'referrer' });

// Mining associations
MiningPackage.hasMany(UserMining, { foreignKey: 'package_id', as: 'userMinings' });
UserMining.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
UserMining.belongsTo(MiningPackage, { foreignKey: 'package_id', as: 'package' });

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
    console.log('✅ MySQL connection established successfully');
    return true;
  } catch (error) {
    console.error('❌ Unable to connect to MySQL:', error.message);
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

