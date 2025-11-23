/**
 * User Staking Model - Sequelize
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const UserStaking = sequelize.define('UserStaking', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      },
      onDelete: 'CASCADE'
    },
    pool_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'staking_pools',
        key: 'id'
      }
    },
    amount: {
      type: DataTypes.DECIMAL(20, 8),
      allowNull: false
    },
    status: {
      type: DataTypes.STRING(50),
      defaultValue: 'active'
    },
    apy_at_stake: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: false
    },
    rewards_earned: {
      type: DataTypes.DECIMAL(20, 8),
      defaultValue: 0
    },
    started_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    },
    unlock_at: {
      type: DataTypes.DATE,
      allowNull: false
    },
    withdrawn_at: {
      type: DataTypes.DATE
    }
  }, {
    tableName: 'user_staking',
    timestamps: true,
    indexes: [
      { fields: ['user_id', 'status'] }
    ]
  });

  return UserStaking;
};

