/**
 * Staking Pool Model - Sequelize
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const StakingPool = sequelize.define('StakingPool', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    token: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    apy: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: false
    },
    min_stake: {
      type: DataTypes.DECIMAL(20, 8),
      allowNull: false
    },
    max_stake: {
      type: DataTypes.DECIMAL(20, 8)
    },
    lock_period_days: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    total_staked: {
      type: DataTypes.DECIMAL(20, 8),
      defaultValue: 0
    },
    max_pool_size: {
      type: DataTypes.DECIMAL(20, 8)
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    }
  }, {
    tableName: 'staking_pools',
    timestamps: true,
    indexes: [
      { fields: ['is_active'] },
      { fields: ['token'] }
    ]
  });

  return StakingPool;
};

