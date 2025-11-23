/**
 * System Settings Model - Sequelize
 * Admin-controlled settings for the entire platform
 */

const { DataTypes } = require('sequelize');
const crypto = require('crypto');

module.exports = (sequelize) => {
  const SystemSetting = sequelize.define('SystemSetting', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    setting_key: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true
    },
    setting_value: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    setting_type: {
      type: DataTypes.STRING(50),
      defaultValue: 'string'
    },
    category: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT
    },
    is_encrypted: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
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
    tableName: 'system_settings',
    timestamps: true,
    indexes: [
      { fields: ['setting_key'] },
      { fields: ['category'] }
    ],
    hooks: {
      beforeCreate: (setting) => {
        if (setting.is_encrypted && setting.setting_value) {
          setting.setting_value = encrypt(setting.setting_value);
        }
      },
      beforeUpdate: (setting) => {
        if (setting.changed('setting_value') && setting.is_encrypted) {
          setting.setting_value = encrypt(setting.setting_value);
        }
      }
    }
  });

  // Instance methods
  SystemSetting.prototype.getDecryptedValue = function() {
    if (this.is_encrypted) {
      return decrypt(this.setting_value);
    }
    return this.setting_value;
  };

  SystemSetting.prototype.getParsedValue = function() {
    const value = this.getDecryptedValue();
    
    switch (this.setting_type) {
      case 'number':
        return parseFloat(value);
      case 'boolean':
        return value === 'true' || value === '1';
      case 'json':
        try {
          return JSON.parse(value);
        } catch (e) {
          return value;
        }
      default:
        return value;
    }
  };

  // Static methods
  SystemSetting.getSetting = async function(key) {
    const setting = await this.findOne({ where: { setting_key: key } });
    return setting ? setting.getParsedValue() : null;
  };

  SystemSetting.setSetting = async function(key, value, options = {}) {
    const {
      type = 'string',
      category = 'general',
      description = '',
      isEncrypted = false,
      updatedBy = null
    } = options;

    let stringValue = value;
    if (type === 'json') {
      stringValue = JSON.stringify(value);
    } else if (type === 'boolean') {
      stringValue = value ? 'true' : 'false';
    } else if (type === 'number') {
      stringValue = value.toString();
    }

    const [setting, created] = await this.findOrCreate({
      where: { setting_key: key },
      defaults: {
        setting_key: key,
        setting_value: stringValue,
        setting_type: type,
        category,
        description,
        is_encrypted: isEncrypted,
        updated_by: updatedBy
      }
    });

    if (!created) {
      setting.setting_value = stringValue;
      setting.setting_type = type;
      setting.category = category;
      setting.description = description;
      setting.is_encrypted = isEncrypted;
      setting.updated_by = updatedBy;
      await setting.save();
    }

    return setting;
  };

  SystemSetting.getByCategory = async function(category) {
    const settings = await this.findAll({ where: { category } });
    const result = {};
    settings.forEach(setting => {
      result[setting.setting_key] = setting.getParsedValue();
    });
    return result;
  };

  return SystemSetting;
};

// Encryption helpers
function encrypt(text) {
  if (!process.env.ENCRYPTION_KEY) {
    throw new Error('ENCRYPTION_KEY not set in environment');
  }
  
  const algorithm = 'aes-256-cbc';
  const key = Buffer.from(process.env.ENCRYPTION_KEY, 'hex');
  const iv = Buffer.alloc(16, 0);
  
  const cipher = crypto.createCipheriv(algorithm, key, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return encrypted;
}

function decrypt(encrypted) {
  if (!process.env.ENCRYPTION_KEY) {
    throw new Error('ENCRYPTION_KEY not set in environment');
  }
  
  const algorithm = 'aes-256-cbc';
  const key = Buffer.from(process.env.ENCRYPTION_KEY, 'hex');
  const iv = Buffer.alloc(16, 0);
  
  const decipher = crypto.createDecipheriv(algorithm, key, iv);
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

