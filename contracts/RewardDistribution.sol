// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

/**
 * @title RewardDistribution
 * @dev Smart contract for managing Block Digit Wallet reward distributions
 */
contract RewardDistribution is Ownable, ReentrancyGuard, Pausable {
    IERC20 public immutable rewardToken; // USDT token
    
    // Events
    event RewardDistributed(address indexed user, uint256 amount, string rewardType);
    event RewardClaimed(address indexed user, uint256 amount);
    event AdminWithdrawal(address indexed admin, uint256 amount);
    event RewardPoolFunded(address indexed funder, uint256 amount);
    
    // Structs
    struct UserReward {
        uint256 totalEarned;
        uint256 totalClaimed;
        uint256 pendingRewards;
        uint256 lastClaimTime;
        bool isActive;
    }
    
    struct RewardConfig {
        uint256 miningRewardRate;     // Rewards per hash rate per day
        uint256 stakingRewardRate;    // APY percentage (basis points)
        uint256 referralRewardRate;   // Percentage of referred user's rewards
        uint256 minimumClaimAmount;   // Minimum amount to claim
        uint256 claimCooldown;        // Cooldown between claims
    }
    
    // State variables
    mapping(address => UserReward) public userRewards;
    mapping(address => bool) public authorizedDistributors;
    
    RewardConfig public rewardConfig;
    
    uint256 public totalRewardsDistributed;
    uint256 public totalRewardsClaimed;
    uint256 public contractBalance;
    
    // Modifiers
    modifier onlyAuthorized() {
        require(authorizedDistributors[msg.sender] || msg.sender == owner(), "Not authorized");
        _;
    }
    
    modifier validUser(address user) {
        require(user != address(0), "Invalid user address");
        _;
    }
    
    constructor(address _rewardToken) {
        require(_rewardToken != address(0), "Invalid token address");
        rewardToken = IERC20(_rewardToken);
        
        // Initialize default reward configuration
        rewardConfig = RewardConfig({
            miningRewardRate: 100, // 1 USDT per 1000 hash rate per day
            stakingRewardRate: 1200, // 12% APY (1200 basis points)
            referralRewardRate: 500, // 5% of referred user's rewards
            minimumClaimAmount: 10 * 10**6, // 10 USDT (assuming 6 decimals)
            claimCooldown: 24 hours
        });
        
        // Owner is authorized by default
        authorizedDistributors[msg.sender] = true;
    }
    
    /**
     * @dev Add authorized distributor (backend service)
     */
    function addAuthorizedDistributor(address distributor) external onlyOwner {
        require(distributor != address(0), "Invalid distributor address");
        authorizedDistributors[distributor] = true;
    }
    
    /**
     * @dev Remove authorized distributor
     */
    function removeAuthorizedDistributor(address distributor) external onlyOwner {
        authorizedDistributors[distributor] = false;
    }
    
    /**
     * @dev Fund the reward pool
     */
    function fundRewardPool(uint256 amount) external {
        require(amount > 0, "Amount must be greater than 0");
        require(rewardToken.transferFrom(msg.sender, address(this), amount), "Transfer failed");
        
        contractBalance += amount;
        emit RewardPoolFunded(msg.sender, amount);
    }
    
    /**
     * @dev Distribute mining rewards to user
     */
    function distributeMiningReward(
        address user,
        uint256 amount,
        uint256 hashRate,
        uint256 miningDays
    ) external onlyAuthorized validUser(user) nonReentrant whenNotPaused {
        require(amount > 0, "Amount must be greater than 0");
        require(contractBalance >= amount, "Insufficient contract balance");
        
        UserReward storage userReward = userRewards[user];
        
        userReward.totalEarned += amount;
        userReward.pendingRewards += amount;
        userReward.isActive = true;
        
        contractBalance -= amount;
        totalRewardsDistributed += amount;
        
        emit RewardDistributed(user, amount, "mining");
    }
    
    /**
     * @dev Distribute staking rewards to user
     */
    function distributeStakingReward(
        address user,
        uint256 amount,
        uint256 stakedAmount,
        uint256 stakingDays
    ) external onlyAuthorized validUser(user) nonReentrant whenNotPaused {
        require(amount > 0, "Amount must be greater than 0");
        require(contractBalance >= amount, "Insufficient contract balance");
        
        UserReward storage userReward = userRewards[user];
        
        userReward.totalEarned += amount;
        userReward.pendingRewards += amount;
        userReward.isActive = true;
        
        contractBalance -= amount;
        totalRewardsDistributed += amount;
        
        emit RewardDistributed(user, amount, "staking");
    }
    
    /**
     * @dev Distribute referral rewards to user
     */
    function distributeReferralReward(
        address user,
        uint256 amount,
        address referredUser
    ) external onlyAuthorized validUser(user) nonReentrant whenNotPaused {
        require(amount > 0, "Amount must be greater than 0");
        require(contractBalance >= amount, "Insufficient contract balance");
        require(referredUser != address(0), "Invalid referred user");
        
        UserReward storage userReward = userRewards[user];
        
        userReward.totalEarned += amount;
        userReward.pendingRewards += amount;
        userReward.isActive = true;
        
        contractBalance -= amount;
        totalRewardsDistributed += amount;
        
        emit RewardDistributed(user, amount, "referral");
    }
    
    /**
     * @dev Claim pending rewards
     */
    function claimRewards() external nonReentrant whenNotPaused {
        UserReward storage userReward = userRewards[msg.sender];
        
        require(userReward.pendingRewards > 0, "No pending rewards");
        require(userReward.pendingRewards >= rewardConfig.minimumClaimAmount, "Below minimum claim amount");
        require(
            block.timestamp >= userReward.lastClaimTime + rewardConfig.claimCooldown,
            "Claim cooldown not met"
        );
        
        uint256 claimAmount = userReward.pendingRewards;
        
        userReward.pendingRewards = 0;
        userReward.totalClaimed += claimAmount;
        userReward.lastClaimTime = block.timestamp;
        
        totalRewardsClaimed += claimAmount;
        
        require(rewardToken.transfer(msg.sender, claimAmount), "Transfer failed");
        
        emit RewardClaimed(msg.sender, claimAmount);
    }
    
    /**
     * @dev Get user reward information
     */
    function getUserRewards(address user) external view returns (
        uint256 totalEarned,
        uint256 totalClaimed,
        uint256 pendingRewards,
        uint256 lastClaimTime,
        bool canClaim
    ) {
        UserReward memory userReward = userRewards[user];
        
        bool canClaimNow = userReward.pendingRewards >= rewardConfig.minimumClaimAmount &&
                          block.timestamp >= userReward.lastClaimTime + rewardConfig.claimCooldown;
        
        return (
            userReward.totalEarned,
            userReward.totalClaimed,
            userReward.pendingRewards,
            userReward.lastClaimTime,
            canClaimNow
        );
    }
    
    /**
     * @dev Update reward configuration (owner only)
     */
    function updateRewardConfig(
        uint256 _miningRewardRate,
        uint256 _stakingRewardRate,
        uint256 _referralRewardRate,
        uint256 _minimumClaimAmount,
        uint256 _claimCooldown
    ) external onlyOwner {
        require(_stakingRewardRate <= 10000, "Staking rate too high"); // Max 100%
        require(_referralRewardRate <= 10000, "Referral rate too high"); // Max 100%
        
        rewardConfig.miningRewardRate = _miningRewardRate;
        rewardConfig.stakingRewardRate = _stakingRewardRate;
        rewardConfig.referralRewardRate = _referralRewardRate;
        rewardConfig.minimumClaimAmount = _minimumClaimAmount;
        rewardConfig.claimCooldown = _claimCooldown;
    }
    
    /**
     * @dev Emergency withdrawal (owner only)
     */
    function emergencyWithdraw(uint256 amount) external onlyOwner {
        require(amount <= contractBalance, "Insufficient balance");
        
        contractBalance -= amount;
        require(rewardToken.transfer(owner(), amount), "Transfer failed");
        
        emit AdminWithdrawal(owner(), amount);
    }
    
    /**
     * @dev Pause contract (owner only)
     */
    function pause() external onlyOwner {
        _pause();
    }
    
    /**
     * @dev Unpause contract (owner only)
     */
    function unpause() external onlyOwner {
        _unpause();
    }
    
    /**
     * @dev Get contract statistics
     */
    function getContractStats() external view returns (
        uint256 _contractBalance,
        uint256 _totalRewardsDistributed,
        uint256 _totalRewardsClaimed,
        uint256 _activeUsers
    ) {
        // Note: activeUsers would need to be tracked separately for gas efficiency
        return (
            contractBalance,
            totalRewardsDistributed,
            totalRewardsClaimed,
            0 // Placeholder for active users count
        );
    }
    
    /**
     * @dev Calculate mining reward based on hash rate and time
     */
    function calculateMiningReward(
        uint256 hashRate,
        uint256 miningDays
    ) external view returns (uint256) {
        return (hashRate * miningDays * rewardConfig.miningRewardRate) / 1000;
    }
    
    /**
     * @dev Calculate staking reward based on amount and time
     */
    function calculateStakingReward(
        uint256 stakedAmount,
        uint256 stakingDays
    ) external view returns (uint256) {
        uint256 annualReward = (stakedAmount * rewardConfig.stakingRewardRate) / 10000;
        return (annualReward * stakingDays) / 365;
    }
    
    /**
     * @dev Calculate referral reward based on referred user's earnings
     */
    function calculateReferralReward(
        uint256 referredUserEarnings
    ) external view returns (uint256) {
        return (referredUserEarnings * rewardConfig.referralRewardRate) / 10000;
    }
}
