/**
 * Email Verification Model - Sequelize
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const EmailVerification = sequelize.define('EmailVerification', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false
    },
    otp: {
      type: DataTypes.STRING(10),
      allowNull: false
    },
    purpose: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: 'registration',
      validate: {
        isIn: [['registration', 'password_reset', 'email_change', 'verification']]
      }
    },
    attempts: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    is_verified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    expires_at: {
      type: DataTypes.DATE,
      allowNull: false
    }
  }, {
    tableName: 'email_verifications',
    timestamps: true,
    updatedAt: false,
    indexes: [
      { fields: ['email', 'otp'] },
      { fields: ['expires_at'] }
    ]
  });

  // Static method to generate OTP
  EmailVerification.generateOTP = function() {
    return Math.floor(100000 + Math.random() * 900000).toString();
  };

  return EmailVerification;
};

