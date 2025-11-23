/**
 * Announcement Model - Sequelize
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Announcement = sequelize.define('Announcement', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    priority: {
      type: DataTypes.STRING(50),
      defaultValue: 'normal'
    },
    target_audience: {
      type: DataTypes.STRING(50),
      defaultValue: 'all'
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    },
    created_by: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    expires_at: {
      type: DataTypes.DATE
    }
  }, {
    tableName: 'announcements',
    timestamps: true,
    indexes: [
      { fields: ['is_active'] },
      { fields: ['priority'] }
    ]
  });

  return Announcement;
};

