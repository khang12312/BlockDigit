/**
 * Mining Purchase Request Model - Sequelize
 * Tracks user requests to purchase mining plans (awaiting admin activation)
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const MiningPurchaseRequest = sequelize.define('MiningPurchaseRequest', {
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
      onDelete: 'NO ACTION'
    },
    package_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'mining_packages',
        key: 'id'
      },
      onDelete: 'NO ACTION'
    },
    amount: {
      type: DataTypes.DECIMAL(20, 8),
      allowNull: false
    },
    currency: {
      type: DataTypes.STRING(10),
      defaultValue: 'USD',
      allowNull: false
    },
    status: {
      type: DataTypes.STRING(50),
      defaultValue: 'pending',
      allowNull: false,
      validate: {
        isIn: [['pending', 'approved', 'active', 'rejected', 'refunded']]
      }
    },
    payment_method: {
      type: DataTypes.STRING(50),
      defaultValue: 'balance'
    },
    // NOTE: blockchain_network, token_type, admin_wallet_address, user_wallet_address
    // are stored in metadata JSON field, not as separate columns (they don't exist in DB)
    admin_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id'
      },
      onDelete: 'SET NULL'
    },
    admin_notes: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    rejection_reason: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    user_mining_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'user_mining',
        key: 'id'
      },
      onDelete: 'SET NULL'
    },
    activated_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    reviewed_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    refunded_at: {
      type: DataTypes.DATE,
      allowNull: true
    },
    metadata: {
      type: DataTypes.TEXT,
      allowNull: true,
      get() {
        try {
          const rawValue = this.getDataValue('metadata');
          if (!rawValue) return null;
          if (typeof rawValue === 'string') {
            return JSON.parse(rawValue);
          }
          // Already parsed
          return rawValue;
        } catch (e) {
          console.warn('Error parsing metadata in getter:', e);
          return null;
        }
      },
      set(value) {
        try {
          this.setDataValue('metadata', value ? JSON.stringify(value) : null);
        } catch (e) {
          console.warn('Error stringifying metadata in setter:', e);
          this.setDataValue('metadata', null);
        }
      }
    }
  }, {
    tableName: 'mining_purchase_requests',
    timestamps: true,
    indexes: [
      { fields: ['user_id'] },
      { fields: ['package_id'] },
      { fields: ['status'] },
      { fields: ['user_id', 'status'] },
      { fields: ['created_at'] },
      { fields: ['admin_id'] }
    ]
  });

  return MiningPurchaseRequest;
};
