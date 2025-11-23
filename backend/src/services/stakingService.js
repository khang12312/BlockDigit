const cron = require('node-cron');
const db = require('../models/sequelize');

const { StakingPool, UserStaking, User } = db;

/**
 * Staking Service
 * Handles all staking-related operations
 */
class StakingService {
    constructor() {
        this.rewardDistributionJobs = new Map();
    }

    /**
     * Create a new staking pool
     */
    async createStakingPool(poolData, adminId) {
        try {
            const pool = await StakingPool.create({
                name: poolData.name,
                token: poolData.tokenSymbol,
                apy: poolData.annualPercentageYield,
                min_stake: poolData.minimumStake,
                max_stake: poolData.maximumStake || null,
                lock_period_days: poolData.lockPeriodDays,
                max_pool_size: poolData.maxPoolSize || null,
                is_active: poolData.isActive !== undefined ? poolData.isActive : true
            });

            return { success: true, pool };
        } catch (error) {
            return { success: false, message: error.message };
        }
    }

    /**
     * Get all active staking pools
     */
    async getActiveStakingPools() {
        try {
            const pools = await StakingPool.findAll({
                where: { is_active: true },
                order: [['createdAt', 'DESC']]
            });

            return { success: true, pools };
        } catch (error) {
            return { success: false, message: error.message };
        }
    }

    /**
     * Get staking pool by ID
     */
    async getStakingPoolById(poolId) {
        try {
            const pool = await StakingPool.findByPk(poolId);
            if (!pool) {
                return { success: false, message: 'Staking pool not found' };
            }

            return { success: true, pool };
        } catch (error) {
            return { success: false, message: error.message };
        }
    }

    /**
     * Stake tokens in a pool
     */
    async stakeTokens(userId, poolId, amount) {
        try {
            const numericAmount = Number(amount);
            if (Number.isNaN(numericAmount) || numericAmount <= 0) {
                return { success: false, message: 'Amount must be a positive number' };
            }

            const pool = await StakingPool.findByPk(poolId);
            if (!pool || !pool.is_active) {
                return { success: false, message: 'Invalid or inactive staking pool' };
            }

            if (numericAmount < Number(pool.min_stake)) {
                return {
                    success: false,
                    message: `Minimum stake amount is ${pool.min_stake} ${pool.token}`
                };
            }

            if (pool.max_stake && numericAmount > Number(pool.max_stake)) {
                return {
                    success: false,
                    message: `Maximum stake amount is ${pool.max_stake} ${pool.token}`
                };
            }

            if (pool.max_pool_size && (Number(pool.total_staked || 0) + numericAmount) > Number(pool.max_pool_size)) {
                return {
                    success: false,
                    message: 'Pool has reached its maximum capacity'
                };
            }

            const user = await User.findByPk(userId);
            if (!user) {
                return { success: false, message: 'User not found' };
            }

            if (numericAmount > Number(user.balance || 0)) {
                return { success: false, message: 'Insufficient wallet balance' };
            }

            const now = new Date();
            const unlockAt = new Date(now.getTime() + Number(pool.lock_period_days) * 24 * 60 * 60 * 1000);

            const staking = await UserStaking.create({
                user_id: userId,
                pool_id: pool.id,
                amount: numericAmount,
                status: 'active',
                apy_at_stake: pool.apy,
                rewards_earned: 0,
                started_at: now,
                unlock_at: unlockAt
            });

            user.balance = Number(user.balance || 0) - numericAmount;
            user.staking_balance = Number(user.staking_balance || 0) + numericAmount;
            await user.save();

            pool.total_staked = Number(pool.total_staked || 0) + numericAmount;
            await pool.save();

            const rewardInfo = this.calculateExpectedRewards(staking, pool, now);

            return {
                success: true,
                staking,
                rewardInfo
            };
        } catch (error) {
            return { success: false, message: error.message };
        }
    }

    /**
     * Get user's staking positions
     */
    async getUserStakings(userId, status = null) {
        try {
            const where = { user_id: userId };
            if (status) {
                where.status = status;
            }

            const stakings = await UserStaking.findAll({
                where,
                include: [{
                    model: StakingPool,
                    as: 'pool'
                }],
                order: [['createdAt', 'DESC']]
            });

            return { success: true, stakings };
        } catch (error) {
            return { success: false, message: error.message };
        }
    }

    /**
     * Withdraw staking (early or matured)
     */
    async withdrawStaking(userId, stakingId, isEarlyWithdrawal = false) {
        try {
            const staking = await UserStaking.findOne({
                where: {
                    id: stakingId,
                    user_id: userId,
                    status: 'active'
                },
                include: [{ model: StakingPool, as: 'pool' }, { model: User, as: 'user' }]
            });

            if (!staking) {
                return { success: false, message: 'Active staking not found' };
            }

            const now = new Date();
            const isMatured = now >= new Date(staking.unlock_at);

            if (!isEarlyWithdrawal && !isMatured) {
                return {
                    success: false,
                    message: 'Staking period not completed. Enable early withdrawal to proceed.'
                };
            }

            const pool = staking.pool;
            const user = staking.user;

            const totalPayout = Number(staking.amount) + Number(staking.rewards_earned || 0);

            user.balance = Number(user.balance || 0) + totalPayout;
            user.staking_balance = Math.max(0, Number(user.staking_balance || 0) - Number(staking.amount));
            await user.save();

            if (pool) {
                pool.total_staked = Math.max(0, Number(pool.total_staked || 0) - Number(staking.amount));
                await pool.save();
            }

            staking.status = 'completed';
            staking.withdrawn_at = now;
            await staking.save();

            return {
                success: true,
                withdrawal: {
                    payout: totalPayout,
                    principal: Number(staking.amount),
                    rewards: Number(staking.rewards_earned || 0),
                    earlyWithdrawal: !isMatured
                },
                staking
            };
        } catch (error) {
            return { success: false, message: error.message };
        }
    }

    /**
     * Calculate and distribute rewards for all active stakings
     */
    async distributeRewards() {
        try {
            const activeStakings = await UserStaking.findAll({
                where: { status: 'active' },
                include: [
                    { model: StakingPool, as: 'pool' },
                    { model: User, as: 'user' }
                ]
            });

            if (!activeStakings.length) {
                console.log('   No active staking positions to distribute rewards for.');
                return { success: true, distributedCount: 0, totalDistributed: 0 };
            }

            const now = new Date();
            let distributedCount = 0;
            let totalDistributed = 0;

            for (const staking of activeStakings) {
                const pool = staking.pool;
                const user = staking.user;

                if (!pool || !user) {
                    continue;
                }

                const expectedRewards = this.calculateExpectedRewards(staking, pool, now).totalReward;
                const alreadyDistributed = Number(staking.rewards_earned || 0);
                const delta = expectedRewards - alreadyDistributed;

                if (delta > 0.00000001) {
                    staking.rewards_earned = alreadyDistributed + delta;
                    await staking.save();

                    user.balance = Number(user.balance || 0) + delta;
                    user.total_earnings = Number(user.total_earnings || 0) + delta;
                    await user.save();

                    distributedCount += 1;
                    totalDistributed += delta;
                }

                if (now >= new Date(staking.unlock_at) && staking.status === 'active') {
                    staking.status = 'completed';
                    await staking.save();
                }
            }

            if (distributedCount > 0) {
                console.log(`✅ Distributed rewards to ${distributedCount} staking positions. Total: ${totalDistributed.toFixed(6)}`);
            } else {
                console.log('   No staking rewards to distribute at this time.');
            }

            return { success: true, distributedCount, totalDistributed };
        } catch (error) {
            console.error('❌ Error distributing staking rewards:', error);
            return { success: false, message: error.message };
        }
    }

    /**
     * Get staking statistics for admin
     */
    async getStakingStatistics() {
        try {
            const [totalPools, activePools, totalStakings, activeStakings] = await Promise.all([
                StakingPool.count(),
                StakingPool.count({ where: { is_active: true } }),
                UserStaking.count(),
                UserStaking.count({ where: { status: 'active' } })
            ]);

            const totalValueLocked = await UserStaking.sum('amount', { where: { status: 'active' } }) || 0;
            const totalRewardsDistributed = await UserStaking.sum('rewards_earned') || 0;

            return {
                success: true,
                statistics: {
                    totalPools,
                    activePools,
                    totalStakings,
                    activeStakings,
                    totalValueLocked,
                    totalRewardsDistributed
                }
            };
        } catch (error) {
            return { success: false, message: error.message };
        }
    }

    /**
     * Start automated reward distribution
     */
    startRewardDistribution() {
        cron.schedule('0 * * * *', async () => {
            console.log('🔄 Running automated staking reward distribution...');
            await this.distributeRewards();
        });

        console.log('✅ Staking reward distribution automation started');
    }

    /**
     * Update staking pool
     */
    async updateStakingPool(poolId, updateData) {
        try {
            const pool = await StakingPool.findByPk(poolId);
            if (!pool) {
                return { success: false, message: 'Staking pool not found' };
            }

            const mappedUpdates = {};

            if (updateData.name !== undefined) mappedUpdates.name = updateData.name;
            if (updateData.tokenSymbol !== undefined) mappedUpdates.token = updateData.tokenSymbol;
            if (updateData.annualPercentageYield !== undefined) mappedUpdates.apy = updateData.annualPercentageYield;
            if (updateData.minimumStake !== undefined) mappedUpdates.min_stake = updateData.minimumStake;
            if (updateData.maximumStake !== undefined) mappedUpdates.max_stake = updateData.maximumStake;
            if (updateData.lockPeriodDays !== undefined) mappedUpdates.lock_period_days = updateData.lockPeriodDays;
            if (updateData.maxPoolSize !== undefined) mappedUpdates.max_pool_size = updateData.maxPoolSize;
            if (updateData.isActive !== undefined) mappedUpdates.is_active = updateData.isActive;

            await pool.update(mappedUpdates);

            return { success: true, pool };
        } catch (error) {
            return { success: false, message: error.message };
        }
    }

    /**
     * Helper to calculate expected rewards for a staking position
     */
    calculateExpectedRewards(staking, pool, referenceDate = new Date()) {
        const startedAt = new Date(staking.started_at);
        const elapsedDays = Math.max(0, (referenceDate - startedAt) / (1000 * 60 * 60 * 24));
        const annualReward = Number(staking.amount) * Number(pool.apy) / 100;
        const totalReward = annualReward * (elapsedDays / 365);

        return {
            totalReward,
            effectiveAPY: pool.apy,
            elapsedDays
        };
    }
}

module.exports = new StakingService();
