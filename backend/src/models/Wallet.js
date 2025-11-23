/**
 * Wallet Model - Sequelize (Stub)
 * This is a placeholder - wallet functionality uses WalletAddress model
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Wallet = sequelize.define('Wallet', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    balance: {
      type: DataTypes.DECIMAL(20, 8),
      defaultValue: 0
    }
  }, {
    tableName: 'wallets',
    timestamps: true,
    underscored: true
  });

  return Wallet;
};

