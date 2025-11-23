/**
 * Withdrawal Request Model - Sequelize
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const WithdrawalRequest = sequelize.define('WithdrawalRequest', {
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
    amount: {
      type: DataTypes.DECIMAL(20, 8),
      allowNull: false
    },
    currency: {
      type: DataTypes.STRING(20),
      allowNull: false
    },
    wallet_address: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    network: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    status: {
      type: DataTypes.STRING(50),
      defaultValue: 'pending'
    },
    tx_hash: {
      type: DataTypes.STRING(255)
    },
    fee: {
      type: DataTypes.DECIMAL(20, 8),
      defaultValue: 0
    },
    reviewed_by: {
      type: DataTypes.INTEGER,
      references: {
        model: 'users',
        key: 'id'
      },
      onDelete: 'SET NULL'
    },
    reviewed_at: {
      type: DataTypes.DATE
    },
    processed_at: {
      type: DataTypes.DATE
    },
    failure_reason: {
      type: DataTypes.TEXT
    },
    notes: {
      type: DataTypes.TEXT
    }
  }, {
    tableName: 'withdrawal_requests',
    timestamps: true,
    indexes: [
      { fields: ['user_id', 'status'] },
      { fields: ['status'] },
      { fields: ['created_at'] }
    ]
  });

  return WithdrawalRequest;
};

