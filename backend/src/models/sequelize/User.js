/**
 * User Model - Sequelize
 */

const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');

module.exports = (sequelize) => {
  const User = sequelize.define('User', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true
      }
    },
    username: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true
    },
    password_hash: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    first_name: {
      type: DataTypes.STRING(100)
    },
    last_name: {
      type: DataTypes.STRING(100)
    },
    phone: {
      type: DataTypes.STRING(20)
    },
    referral_code: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: true
    },
    referred_by: {
      type: DataTypes.INTEGER,
      references: {
        model: 'users',
        key: 'id'
      },
      onDelete: 'SET NULL'
    },
    kyc_status: {
      type: DataTypes.STRING(20),
      defaultValue: 'none'
    },
    kyc_level: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    email_verified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    },
    role: {
      type: DataTypes.STRING(20),
      defaultValue: 'user'
    },
    is_admin: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    admin_role: {
      type: DataTypes.STRING(20),
      allowNull: true
    },
    balance: {
      type: DataTypes.DECIMAL(20, 8),
      defaultValue: 0
    },
    mining_balance: {
      type: DataTypes.DECIMAL(20, 8),
      defaultValue: 0
    },
    staking_balance: {
      type: DataTypes.DECIMAL(20, 8),
      defaultValue: 0
    },
    total_referrals: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    direct_referrals: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    failed_login_attempts: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    locked_until: {
      type: DataTypes.DATE,
      allowNull: true
    },
    last_login: {
      type: DataTypes.DATE
    },
    profile_picture_url: {
      type: DataTypes.STRING(500),
      allowNull: true
    },
    country: {
      type: DataTypes.STRING(100),
      allowNull: true
    },
    bio: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    date_of_birth: {
      type: DataTypes.DATE,
      allowNull: true
    }
  }, {
    tableName: 'users',
    timestamps: true,
    indexes: [
      { fields: ['email'] },
      { fields: ['referral_code'] },
      { fields: ['referred_by'] },
      { fields: ['is_admin'] }
    ],
    hooks: {
      beforeCreate: async (user) => {
        if (user.password_hash) {
          user.password_hash = await bcrypt.hash(user.password_hash, 12);
        }
        // Generate referral code if not provided
        if (!user.referral_code) {
          user.referral_code = generateReferralCode();
        }
      },
      beforeUpdate: async (user) => {
        if (user.changed('password_hash')) {
          user.password_hash = await bcrypt.hash(user.password_hash, 12);
        }
      }
    }
  });

  // Instance methods
  User.prototype.comparePassword = async function(candidatePassword) {
    return await bcrypt.compare(candidatePassword, this.password_hash);
  };

  User.prototype.isAccountLocked = function() {
    if (!this.locked_until) return false;
    return new Date() < new Date(this.locked_until);
  };

  User.prototype.incrementFailedAttempts = async function() {
    this.failed_login_attempts += 1;
    if (this.failed_login_attempts >= 5) {
      this.locked_until = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours
    }
    await this.save();
  };

  User.prototype.resetFailedAttempts = async function() {
    this.failed_login_attempts = 0;
    this.locked_until = null;
    await this.save();
  };

  User.prototype.toSafeObject = function() {
    const user = this.toJSON();
    delete user.password_hash;
    delete user.failed_login_attempts;
    delete user.locked_until;
    return user;
  };

  return User;
};

// Helper function to generate referral code
function generateReferralCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

