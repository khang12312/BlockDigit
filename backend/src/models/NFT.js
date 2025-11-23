/**
 * NFT Model - Sequelize (Stub)
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const NFT = sequelize.define('NFT', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    user_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    token_id: {
      type: DataTypes.STRING(255)
    },
    metadata: {
      type: DataTypes.TEXT
    }
  }, {
    tableName: 'nfts',
    timestamps: true,
    underscored: true
  });

  return NFT;
};

