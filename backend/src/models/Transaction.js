/**
 * Transaction Model - Sequelize
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Transaction = sequelize.define('Transaction', {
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
    type: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    amount: {
      type: DataTypes.DECIMAL(20, 8),
      allowNull: false
    },
    currency: {
      type: DataTypes.STRING(20),
      allowNull: false
    },
    status: {
      type: DataTypes.STRING(50),
      defaultValue: 'pending'
    },
    tx_hash: {
      type: DataTypes.STRING(255)
    },
    network: {
      type: DataTypes.STRING(50)
    },
    from_address: {
      type: DataTypes.STRING(255)
    },
    to_address: {
      type: DataTypes.STRING(255)
    },
    fee: {
      type: DataTypes.DECIMAL(20, 8),
      defaultValue: 0
    },
    description: {
      type: DataTypes.TEXT
    },
    metadata: {
      type: DataTypes.TEXT
    }
  }, {
    tableName: 'transactions',
    timestamps: true,
    indexes: [
      { fields: ['user_id', 'type'] },
      { fields: ['status'] },
      { fields: ['tx_hash'] },
      { fields: ['created_at'] }
    ]
  });

  return Transaction;
};

