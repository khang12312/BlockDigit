/**
 * TwoFactorAuth Model - Sequelize (Stub)
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const TwoFactorAuth = sequelize.define('TwoFactorAuth', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    secret: {
      type: DataTypes.STRING(255)
    },
    is_enabled: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    }
  }, {
    tableName: 'two_factor_auth',
    timestamps: true,
    underscored: true
  });

  return TwoFactorAuth;
};

