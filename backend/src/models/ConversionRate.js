/**
 * Conversion Rate Model - Sequelize
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const ConversionRate = sequelize.define('ConversionRate', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    from_currency: {
      type: DataTypes.STRING(20),
      allowNull: false
    },
    to_currency: {
      type: DataTypes.STRING(20),
      allowNull: false
    },
    rate: {
      type: DataTypes.DECIMAL(20, 8),
      allowNull: false
    },
    effective_date: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    set_by: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    notes: {
      type: DataTypes.TEXT
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    }
  }, {
    tableName: 'conversion_rates',
    timestamps: true,
    indexes: [
      { 
        unique: true,
        fields: ['from_currency', 'to_currency', 'effective_date'],
        name: 'unique_rate_date'
      },
      { fields: ['from_currency', 'to_currency'] },
      { fields: ['effective_date'] }
    ]
  });

  // Static methods
  ConversionRate.getTodayRate = async function(fromCurrency = 'USDT', toCurrency = 'USDT.z') {
    const today = new Date().toISOString().split('T')[0];
    
    const rate = await this.findOne({
      where: {
        from_currency: fromCurrency,
        to_currency: toCurrency,
        effective_date: today,
        is_active: true
      },
      order: [['created_at', 'DESC']]
    });
    
    if (rate) return rate;
    
    // Fallback to latest rate
    return await this.findOne({
      where: {
        from_currency: fromCurrency,
        to_currency: toCurrency,
        is_active: true
      },
      order: [['effective_date', 'DESC']]
    });
  };

  ConversionRate.convertAmount = async function(amount, fromCurrency = 'USDT', toCurrency = 'USDT.z') {
    const rate = await this.getTodayRate(fromCurrency, toCurrency);
    if (!rate) {
      throw new Error(`No conversion rate found for ${fromCurrency} to ${toCurrency}`);
    }
    return parseFloat(amount) * parseFloat(rate.rate);
  };

  return ConversionRate;
};

