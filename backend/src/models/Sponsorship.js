/**
 * Sponsorship Model - Sequelize (Stub)
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Sponsorship = sequelize.define('Sponsorship', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    sponsor_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    sponsored_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    amount: {
      type: DataTypes.DECIMAL(20, 8)
    }
  }, {
    tableName: 'sponsorships',
    timestamps: true,
    underscored: true
  });

  return Sponsorship;
};

