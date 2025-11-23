/**
 * User Mining Model - Sequelize
 */

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const UserMining = sequelize.define('UserMining', {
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
    package_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'mining_packages',
        key: 'id'
      }
    },
    status: {
      type: DataTypes.STRING(50),
      defaultValue: 'active'
    },
    progress: {
      type: DataTypes.DECIMAL(5, 2),
      defaultValue: 0
    },
    mining_speed: {
      type: DataTypes.DECIMAL(5, 2),
      defaultValue: 1.0
    },
    direct_referrals: {
      type: DataTypes.INTEGER,
      defaultValue: 0
    },
    reward_started: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    },
    total_reward_usdtz: {
      type: DataTypes.DECIMAL(20, 8),
      allowNull: false
    },
    earned_usdtz: {
      type: DataTypes.DECIMAL(20, 8),
      defaultValue: 0
    },
    conversion_rate_used: {
      type: DataTypes.DECIMAL(10, 2)
    },
    started_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    },
    completed_at: {
      type: DataTypes.DATE
    },
    completed_milestones: {
      type: DataTypes.TEXT, // JSON string: ["6", "36", "216", "1296"] - tracks which milestones have been paid
      defaultValue: '[]'
    },
    total_milestone_payouts: {
      type: DataTypes.DECIMAL(20, 8),
      defaultValue: 0
    }
  }, {
    tableName: 'user_mining',
    timestamps: true,
    indexes: [
      { fields: ['user_id', 'status'] },
      { fields: ['status'] }
    ]
  });

  // Instance methods
  UserMining.prototype.updateMiningSpeed = async function(directReferrals) {
    this.direct_referrals = directReferrals;
    
    // Calculate speed based on referrals
    if (directReferrals === 0) this.mining_speed = 1.0;
    else if (directReferrals === 1) this.mining_speed = 1.5;
    else if (directReferrals === 2) this.mining_speed = 2.0;
    else if (directReferrals === 3) this.mining_speed = 3.0;
    else if (directReferrals === 4) this.mining_speed = 4.0;
    else if (directReferrals === 5) this.mining_speed = 5.0;
    else if (directReferrals >= 6) {
      this.mining_speed = 10.0;
      this.reward_started = true;
    }
    
    await this.save();
    return this.mining_speed;
  };

  UserMining.prototype.claimMiningReward = async function() {
    if (!this.reward_started) {
      throw new Error('Reward not yet started. Need 6 referrals.');
    }
    
    if (this.status === 'completed') {
      throw new Error('Reward already claimed');
    }
    
    this.earned_usdtz = this.total_reward_usdtz;
    this.progress = 100;
    this.status = 'completed';
    this.completed_at = new Date();
    
    await this.save();
    return this.earned_usdtz;
  };

  return UserMining;
};

