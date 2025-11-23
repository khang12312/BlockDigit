/**
 * Wallet Address Model - Sequelize
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const WalletAddress = sequelize.define('WalletAddress', {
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
      allowNull: false
    },
    address: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    token_type: {
      type: DataTypes.STRING(50),
      defaultValue: 'native'
    },
    is_verified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    is_primary: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    }
  }, {
    tableName: 'wallet_addresses',
    timestamps: true,
    indexes: [
      { 
        unique: true,
        fields: ['user_id', 'network', 'token_type'],
        name: 'unique_user_network'
      },
      { fields: ['address'] }
    ]
  });

  return WalletAddress;
};

