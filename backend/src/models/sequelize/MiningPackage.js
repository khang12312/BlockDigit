/**
 * Mining Package Model - Sequelize
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const MiningPackage = sequelize.define('MiningPackage', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false
    },
    reward_amount: {
      type: DataTypes.DECIMAL(20, 8),
      allowNull: false
    },
    reward_token: {
      type: DataTypes.STRING(50),
      defaultValue: 'USDT.z'
    },
    duration_days: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    required_referrals: {
      type: DataTypes.INTEGER,
      defaultValue: 6
    },
    base_hash_rate: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    },
    package_type: {
      type: DataTypes.STRING(50),
      defaultValue: 'standard', // 'standard', 'vvip', 'premium'
      allowNull: false
    },
    milestone_rewards: {
      type: DataTypes.TEXT, // JSON string: { "6": 100, "36": 150, "216": 250, "1296": 5000 }
      allowNull: true
    },
    annual_roi_percentage: {
      type: DataTypes.DECIMAL(5, 2), // For Premium packages: 6, 8, 10, 15
      allowNull: true
    }
  }, {
    tableName: 'mining_packages',
    timestamps: true,
    indexes: [
      { fields: ['is_active'] },
      { fields: ['price'] },
      { fields: ['package_type'] }
    ]
  });

  // Instance methods
  MiningPackage.prototype.checkRewardEligibility = function(directReferrals) {
    return directReferrals >= this.required_referrals;
  };

  MiningPackage.prototype.calculateMiningSpeed = function(directReferrals) {
    if (directReferrals === 0) return 1.0;
    if (directReferrals === 1) return 1.5;
    if (directReferrals === 2) return 2.0;
    if (directReferrals === 3) return 3.0;
    if (directReferrals === 4) return 4.0;
    if (directReferrals === 5) return 5.0;
    if (directReferrals >= 6) return 10.0;
    return 1.0;
  };

  return MiningPackage;
};

