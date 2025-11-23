/**
 * Crypto Price Model - Sequelize
 * Admin-managed cryptocurrency prices
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const CryptoPrice = sequelize.define('CryptoPrice', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    symbol: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: true
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    price_usd: {
      type: DataTypes.DECIMAL(20, 8),
      allowNull: false
    },
    price_source: {
      type: DataTypes.STRING(50),
      defaultValue: 'manual'
    },
    updated_by: {
      type: DataTypes.INTEGER,
      references: {
        model: 'users',
        key: 'id'
      },
      onDelete: 'SET NULL'
    }
  }, {
    tableName: 'crypto_prices',
    timestamps: true,
    indexes: [
      { unique: true, fields: ['symbol'] }
    ]
  });

  // Static methods
  CryptoPrice.getPrice = async function(symbol) {
    const price = await this.findOne({ where: { symbol: symbol.toUpperCase() } });
    return price ? parseFloat(price.price_usd) : null;
  };

  CryptoPrice.updatePrice = async function(symbol, priceUsd, updatedBy, source = 'manual') {
    const [price, created] = await this.findOrCreate({
      where: { symbol: symbol.toUpperCase() },
      defaults: {
        symbol: symbol.toUpperCase(),
        name: symbol,
        price_usd: priceUsd,
        price_source: source,
        updated_by: updatedBy
      }
    });

    if (!created) {
      price.price_usd = priceUsd;
      price.price_source = source;
      price.updated_by = updatedBy;
      await price.save();
    }

    return price;
  };

  return CryptoPrice;
};

