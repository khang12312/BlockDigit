const cron = require('node-cron');
const db = require('../models');
const { UserMining, User, MiningPackage } = db;
const { Op } = db.Sequelize;

/**
 * Mining Automation Service
 * Handles automated tasks for mining system
 */
class MiningAutomationService {
    constructor() {
        this.jobs = [];
    }

    /**
     * Start all automation jobs
     */
    start() {
        console.log('🤖 Starting Mining Automation Service...');

        // Process premium payouts daily at midnight
        this.jobs.push(
            cron.schedule('0 0 * * *', async () => {
                console.log('⏰ Running daily premium payout check...');
                await this.processPremiumPayouts();
            })
        );

        // Update mining speeds every hour
        this.jobs.push(
            cron.schedule('0 * * * *', async () => {
                console.log('⏰ Updating mining speeds...');
                await this.updateMiningSpeedsForAllUsers();
            })
        );

        // Check level completions every 30 minutes
        this.jobs.push(
            cron.schedule('*/30 * * * *', async () => {
                console.log('⏰ Checking level completions...');
                await this.checkLevelCompletions();
            })
        );

        console.log('✅ Mining Automation Service started');
        console.log('   - Premium payouts: Daily at midnight');
        console.log('   - Mining speed updates: Every hour');
        console.log('   - Level completion checks: Every 30 minutes');
    }

    /**
     * Stop all automation jobs
     */
    stop() {
        this.jobs.forEach(job => job.stop());
        console.log('🛑 Mining Automation Service stopped');
    }

    /**
     * Process premium mining payouts (Monthly payouts by admin)
     * Premium packages pay monthly based on annual ROI percentage
     */
    async processPremiumPayouts() {
        try {
            const { Transaction } = db;
            
            const premiumMining = await UserMining.findAll({
                where: {
                    status: 'active'
                },
                include: [
                    {
                        model: MiningPackage,
                        as: 'package',
                        where: { 
                            package_type: 'premium'
                        },
                        attributes: ['id', 'name', 'price', 'annual_roi_percentage', 'reward_amount']
                    },
                    {
                        model: User,
                        as: 'user',
                        attributes: ['id', 'username']
                    }
                ]
            });

            if (!premiumMining.length) {
                console.log('   No active premium mining positions found.');
                return { processedCount: 0, totalPaidOut: 0 };
            }

            let processedCount = 0;
            let totalPaidOut = 0;

            for (const mining of premiumMining) {
                const user = mining.user;
                const pkg = mining.package;

                if (!user || !pkg) continue;

                // Calculate monthly payout: (Annual ROI / 12) * Investment
                const annualROI = parseFloat(pkg.annual_roi_percentage || 0);
                const investment = parseFloat(pkg.price || 0);
                const monthlyPayout = (annualROI / 100 / 12) * investment;

                if (monthlyPayout > 0) {
                    // Create transaction record (pending admin approval for payout)
                    try {
                        await Transaction.create({
                            user_id: user.id,
                            type: 'premium_mining',
                            amount: monthlyPayout,
                            currency: 'USDT.z',
                            status: 'pending', // Admin needs to approve and payout monthly
                            description: `Monthly premium mining payout for ${pkg.name} (${annualROI}% annual ROI)`,
                            metadata: JSON.stringify({
                                package_id: pkg.id,
                                package_name: pkg.name,
                                annual_roi_percentage: annualROI,
                                investment_amount: investment,
                                monthly_payout: monthlyPayout
                            })
                        });

                        // Update earned amount
                        mining.earned_usdtz = parseFloat(mining.earned_usdtz || 0) + monthlyPayout;
                        await mining.save();

                        processedCount++;
                        totalPaidOut += monthlyPayout;

                        console.log(`   💰 ${user.username} - Premium payout: ${monthlyPayout.toFixed(2)} USDT.z for ${pkg.name} (Pending admin approval)`);
                    } catch (txError) {
                        console.error(`   ❌ Failed to create premium payout transaction for user ${user.id}:`, txError.message);
                    }
                }
            }

            if (processedCount > 0) {
                console.log(`✅ Processed ${processedCount} premium payouts (Total: ${totalPaidOut.toFixed(2)} USDT.z)`);
            } else {
                console.log('   No premium payouts processed.');
            }

            return { processedCount, totalPaidOut };
        } catch (error) {
            console.error('Premium payout processing error:', error);
            return { processedCount: 0, totalPaidOut: 0, error: error.message };
        }
    }

    /**
     * Update mining speeds for all users based on level completions
     */
    async updateMiningSpeedsForAllUsers() {
        try {
            const regularMining = await UserMining.findAll({
                where: {
                    status: 'active'
                },
                include: [
                    {
                        model: MiningPackage,
                        as: 'package',
                        where: { required_referrals: { [Op.gt]: 0 } },
                        attributes: ['id', 'name', 'required_referrals']
                    },
                    {
                        model: User,
                        as: 'user',
                        attributes: ['id', 'username', 'direct_referrals']
                    }
                ]
            });

            let updatedCount = 0;

            for (const mining of regularMining) {
                const userDirectReferrals = Number(mining.user?.direct_referrals || 0);
                const previousSpeed = Number(mining.mining_speed || 1);

                await mining.updateMiningSpeed(userDirectReferrals);

                if (Number(mining.mining_speed || 1) !== previousSpeed) {
                    updatedCount++;
                    console.log(`   ✓ Updated mining speed for user ${mining.user?.username || mining.user_id}: ${previousSpeed}x → ${mining.mining_speed}x`);
                }
            }

            if (updatedCount > 0) {
                console.log(`✅ Updated ${updatedCount} mining speeds`);
            }

            return { updatedCount };
        } catch (error) {
            console.error('Mining speed update error:', error);
            return { updatedCount: 0, error: error.message };
        }
    }

    /**
     * Check and update level completions for all users
     * Also processes milestone-based payouts for Standard and VVIP packages
     */
    async checkLevelCompletions() {
        try {
            const { Transaction } = db;
            
            // Get all active mining packages (Standard and VVIP only, not Premium)
            const regularMining = await UserMining.findAll({
                where: {
                    status: 'active'
                },
                include: [
                    {
                        model: MiningPackage,
                        as: 'package',
                        where: { 
                            package_type: { [Op.in]: ['standard', 'vvip'] }
                        },
                        attributes: ['id', 'name', 'required_referrals', 'milestone_rewards', 'package_type']
                    },
                    {
                        model: User,
                        as: 'user',
                        attributes: ['id', 'username', 'direct_referrals', 'total_referrals']
                    }
                ]
            });

            let completionsCount = 0;
            let milestonePayoutsCount = 0;
            let totalPayouts = 0;

            for (const mining of regularMining) {
                const user = mining.user;
                const pkg = mining.package;

                if (!user || !pkg) continue;

                // Parse milestone rewards from package
                let milestoneRewards = {};
                try {
                    if (pkg.milestone_rewards) {
                        milestoneRewards = JSON.parse(pkg.milestone_rewards);
                    }
                } catch (e) {
                    console.warn(`   ⚠️  Failed to parse milestone_rewards for package ${pkg.id}`);
                    continue;
                }

                // Get completed milestones
                let completedMilestones = [];
                try {
                    completedMilestones = JSON.parse(mining.completed_milestones || '[]');
                } catch (e) {
                    completedMilestones = [];
                }

                // Get user's total referrals (for milestone calculation)
                const userTotalReferrals = Number(user.total_referrals || 0);
                const userDirectReferrals = Number(user.direct_referrals || 0);
                
                // Check each milestone (6, 36, 216, 1296)
                const milestoneLevels = Object.keys(milestoneRewards).map(Number).sort((a, b) => a - b);
                
                for (const milestoneLevel of milestoneLevels) {
                    const milestoneKey = milestoneLevel.toString();
                    
                    // Check if milestone is reached but not yet paid
                    if (userTotalReferrals >= milestoneLevel && !completedMilestones.includes(milestoneKey)) {
                        const payoutAmount = parseFloat(milestoneRewards[milestoneKey]);
                        
                        if (payoutAmount > 0) {
                            // Mark milestone as completed
                            completedMilestones.push(milestoneKey);
                            
                            // Update mining record
                            mining.completed_milestones = JSON.stringify(completedMilestones);
                            mining.total_milestone_payouts = parseFloat(mining.total_milestone_payouts || 0) + payoutAmount;
                            mining.earned_usdtz = parseFloat(mining.earned_usdtz || 0) + payoutAmount;
                            
                            // Create transaction record (pending admin approval for payout)
                            try {
                                await Transaction.create({
                                    user_id: user.id,
                                    type: 'mining_milestone',
                                    amount: payoutAmount,
                                    currency: 'USDT.z',
                                    status: 'pending', // Admin needs to approve and payout
                                    description: `Milestone ${milestoneLevel} completion reward for ${pkg.name}`,
                                    metadata: JSON.stringify({
                                        package_id: pkg.id,
                                        package_name: pkg.name,
                                        milestone_level: milestoneLevel,
                                        milestone_payout: payoutAmount,
                                        total_referrals: userTotalReferrals
                                    })
                                });
                                
                                milestonePayoutsCount++;
                                totalPayouts += payoutAmount;
                                
                                console.log(`   💰 ${user.username} reached milestone ${milestoneLevel} for ${pkg.name}: ${payoutAmount} USDT.z (Pending admin approval)`);
                            } catch (txError) {
                                console.error(`   ❌ Failed to create transaction for milestone ${milestoneLevel}:`, txError.message);
                            }
                        }
                    }
                }

                // Update progress based on all milestones
                // Progress shows how far through all milestones (0-100%)
                let progressPercent = 0;
                if (milestoneLevels.length > 0) {
                    const lastMilestone = milestoneLevels[milestoneLevels.length - 1];
                    const completedMilestonesCount = completedMilestones.length;
                    const totalMilestones = milestoneLevels.length;
                    
                    // Base progress from completed milestones
                    const milestoneProgress = (completedMilestonesCount / totalMilestones) * 100;
                    
                    // Additional progress within current milestone range
                    let currentMilestoneProgress = 0;
                    if (completedMilestonesCount < totalMilestones) {
                        const currentMilestone = milestoneLevels[completedMilestonesCount];
                        const previousMilestone = completedMilestonesCount > 0 
                            ? milestoneLevels[completedMilestonesCount - 1] 
                            : 0;
                        const milestoneRange = currentMilestone - previousMilestone;
                        const progressInRange = Math.min(
                            (userTotalReferrals - previousMilestone) / milestoneRange,
                            1
                        );
                        currentMilestoneProgress = (progressInRange / totalMilestones) * 100;
                    }
                    
                    progressPercent = Math.min(Math.round(milestoneProgress + currentMilestoneProgress), 100);
                } else {
                    // Fallback: use first milestone if no milestones defined
                    const firstMilestone = 6;
                    const completionRatio = Math.min(userTotalReferrals / firstMilestone, 1);
                    progressPercent = Math.round(completionRatio * 100);
                }

                if (mining.progress !== progressPercent) {
                    mining.progress = progressPercent;
                }

                // Check if all milestones are completed
                const allMilestonesCompleted = milestoneLevels.every(level => 
                    completedMilestones.includes(level.toString())
                );
                
                if (allMilestonesCompleted && mining.status !== 'completed') {
                    mining.status = 'completed';
                    mining.completed_at = new Date();
                    completionsCount++;
                    console.log(`   ✓ ${user.username} completed all milestones for ${pkg.name}`);
                }

                    await mining.save();
                }

            if (milestonePayoutsCount > 0) {
                console.log(`✅ Processed ${milestonePayoutsCount} milestone payouts (Total: ${totalPayouts.toFixed(2)} USDT.z)`);
            }
            if (completionsCount > 0) {
                console.log(`✅ Processed ${completionsCount} package completions`);
            }

            return { completionsCount, milestonePayoutsCount, totalPayouts };
        } catch (error) {
            console.error('Level completion check error:', error);
            return { completionsCount: 0, milestonePayoutsCount: 0, totalPayouts: 0, error: error.message };
        }
    }

    /**
     * Manual trigger for premium payouts (for testing)
     */
    async manualPremiumPayout() {
        console.log('🔧 Manual premium payout triggered');
        return await this.processPremiumPayouts();
    }

    /**
     * Manual trigger for level completion check (for testing)
     */
    async manualLevelCompletionCheck() {
        console.log('🔧 Manual level completion check triggered');
        return await this.checkLevelCompletions();
    }
}

module.exports = new MiningAutomationService();
