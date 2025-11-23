/**
 * WalletSlot Model - Sequelize (Stub)
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const WalletSlot = sequelize.define('WalletSlot', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    slot_number: {
      type: DataTypes.INTEGER
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    }
  }, {
    tableName: 'wallet_slots',
    timestamps: true,
    underscored: true
  });

  return WalletSlot;
};

