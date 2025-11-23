# 🌐 BlockDigit Mining Packages & ROI Plan (2025)

## Overview

This document describes the new mining package system implemented in 2025, featuring milestone-based rewards for Standard/VVIP packages and annual ROI for Premium packages.

## Package Types

### 1. 💎 STANDARD PACKAGES (Milestone-based)

Standard packages use a milestone system where users unlock rewards at specific referral milestones (6, 36, 216).

#### Package 1 - 50 USDT
- **Investment:** 50 USDT
- **Total Return:** 500 USDT.z
- **Milestones:**
  - 6 Complete = 100 USDT
  - 36 Complete = 150 USDT
  - 216 Complete = 250 USDT

#### Package 2 - 100 USDT
- **Investment:** 100 USDT
- **Total Return:** 1,000 USDT.z
- **Milestones:**
  - 6 Complete = 200 USDT
  - 36 Complete = 300 USDT
  - 216 Complete = 500 USDT

#### Package 3 - 500 USDT
- **Investment:** 500 USDT
- **Total Return:** 6,000 USDT.z
- **Milestones:**
  - 6 Complete = 1,000 USDT
  - 36 Complete = 2,000 USDT
  - 216 Complete = 3,000 USDT

### 2. 💠 VVIP PACKAGE (4 Milestones)

#### VVIP Package - 1,300 USDT
- **Investment:** 1,300 USDT
- **Total Return:** 15,000 USDT.z
- **Milestones:**
  - 6 Complete = 2,600 USDT
  - 36 Complete = 3,400 USDT
  - 216 Complete = 4,000 USDT
  - 1,296 Complete = 5,000 USDT

### 3. 🌟 PREMIUM MINING (Annual ROI)

Premium packages provide monthly payouts based on annual ROI percentage. No referral requirements.

#### Premium Mining - 1,000 USDT (6% ROI)
- **Investment:** 1,000 USDT
- **Annual ROI:** 6%
- **Annual Reward:** 60 USDT.z
- **Monthly Payout:** ~5 USDT.z

#### Premium Mining - 2,000 USDT (8% ROI)
- **Investment:** 2,000 USDT
- **Annual ROI:** 8%
- **Annual Reward:** 160 USDT.z
- **Monthly Payout:** ~13.33 USDT.z

#### Premium Mining - 5,000 USDT (10% ROI)
- **Investment:** 5,000 USDT
- **Annual ROI:** 10%
- **Annual Reward:** 500 USDT.z
- **Monthly Payout:** ~41.67 USDT.z

#### Premium Mining - 10,000 USDT (15% ROI)
- **Investment:** 10,000 USDT
- **Annual ROI:** 15%
- **Annual Reward:** 1,500 USDT.z
- **Monthly Payout:** ~125 USDT.z

## How It Works

### Standard & VVIP Packages (Milestone System)

1. **Purchase Package:** User invests in a Standard or VVIP package
2. **Track Referrals:** System tracks user's total referrals
3. **Milestone Unlocks:** When user reaches milestone levels (6, 36, 216, or 1,296), rewards are unlocked
4. **Admin Approval:** Milestone rewards are created as pending transactions requiring admin approval
5. **Payout:** Admin approves and processes payouts in USDT.z

### Premium Packages (Monthly ROI)

1. **Purchase Package:** User invests in a Premium package
2. **Monthly Calculation:** System calculates monthly payout based on annual ROI
3. **Admin Approval:** Monthly payouts are created as pending transactions
4. **Payout:** Admin approves and processes monthly payouts in USDT.z

## Database Schema Changes

### MiningPackage Model
- Added `package_type` field: 'standard', 'vvip', or 'premium'
- Added `milestone_rewards` field: JSON string storing milestone payouts
- Added `annual_roi_percentage` field: For Premium packages

### UserMining Model
- Added `completed_milestones` field: JSON array tracking paid milestones
- Added `total_milestone_payouts` field: Total amount paid from milestones

## Automation

### Milestone Checking
- Runs every 30 minutes
- Checks all active Standard/VVIP packages
- Creates pending transactions when milestones are reached
- Updates progress and completion status

### Premium Payouts
- Runs daily at midnight
- Calculates monthly payouts for all active Premium packages
- Creates pending transactions for admin approval

## Setup Instructions

1. **Run the seed script:**
   ```bash
   cd backend
   node src/scripts/seedNewMiningPackages2025.js
   ```

2. **Verify packages:**
   - Check that all 8 packages are created (3 Standard + 1 VVIP + 4 Premium)
   - Verify milestone_rewards JSON structure
   - Verify annual_roi_percentage for Premium packages

3. **Test milestone system:**
   - Purchase a Standard package
   - Add referrals to test milestone unlocks
   - Verify pending transactions are created

4. **Test premium payouts:**
   - Purchase a Premium package
   - Wait for daily automation or trigger manually
   - Verify monthly payout calculations

## Notes

- All profits are credited in **USDT.z**
- Monthly payouts are processed **by Admin** (pending approval)
- Milestone rewards require **admin approval** before payout
- System tracks which milestones have been paid to prevent duplicate payouts

## API Endpoints

All existing mining endpoints remain functional:
- `GET /api/v1/mining/packages` - Get all packages
- `POST /api/v1/mining/purchase` - Purchase a package
- `GET /api/v1/mining/my-packages` - Get user's packages

Packages are automatically filtered by type in the frontend.

© 2025 BlockDigit. All Rights Reserved.

