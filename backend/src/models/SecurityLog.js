/**
 * SecurityLog Model - Sequelize (Stub)
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const SecurityLog = sequelize.define('SecurityLog', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    user_id: {
      type: DataTypes.INTEGER
    },
    action: {
      type: DataTypes.STRING(100)
    },
    ip_address: {
      type: DataTypes.STRING(50)
    }
  }, {
    tableName: 'security_logs',
    timestamps: true,
    underscored: true
  });

  return SecurityLog;
};

