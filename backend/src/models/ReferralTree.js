/**
 * Referral Tree Model - Sequelize
 * Tracks multi-level referral relationships
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const ReferralTree = sequelize.define('ReferralTree', {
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
    referrer_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      },
      onDelete: 'CASCADE'
    },
    level: {
      type: DataTypes.INTEGER,
      allowNull: false
    }
  }, {
    tableName: 'referral_tree',
    timestamps: true,
    updatedAt: false,
    indexes: [
      { 
        unique: true,
        fields: ['user_id', 'referrer_id'],
        name: 'unique_user_referrer'
      },
      { fields: ['referrer_id', 'level'] }
    ]
  });

  return ReferralTree;
};

