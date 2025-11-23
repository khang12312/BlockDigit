/**
 * AdminApiKey Model - Sequelize (Stub)
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const AdminApiKey = sequelize.define('AdminApiKey', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    key_name: {
      type: DataTypes.STRING(100)
    },
    api_key: {
      type: DataTypes.STRING(255)
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    }
  }, {
    tableName: 'admin_api_keys',
    timestamps: true,
    underscored: true
  });

  return AdminApiKey;
};

