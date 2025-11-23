/**
 * User Wallet Model - Sequelize
 * Stores encrypted private keys for user wallets
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const UserWallet = sequelize.define('UserWallet', {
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
    network: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: 'ethereum'
    },
    address: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true
    },
    encrypted_private_key: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    is_primary: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    },
    updated_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  }, {
    tableName: 'user_wallets',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['user_id', 'network'],
        name: 'unique_user_network_wallet'
      },
      { fields: ['address'] }
    ]
  });

  return UserWallet;
};
