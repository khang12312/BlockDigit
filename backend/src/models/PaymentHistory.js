/**
 * PaymentHistory Model - Sequelize (Stub)
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const PaymentHistory = sequelize.define('PaymentHistory', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    amount: {
      type: DataTypes.DECIMAL(20, 8)
    },
    status: {
      type: DataTypes.STRING(50)
    }
  }, {
    tableName: 'payment_history',
    timestamps: true,
    underscored: true
  });

  return PaymentHistory;
};

