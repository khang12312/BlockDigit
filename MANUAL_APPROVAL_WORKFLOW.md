# Manual Approval Workflow System

## 🎯 Overview

This document describes the **manual approval workflow** where all user financial operations require admin review and approval.

---

## 🔄 Workflow Architecture

### **Core Principle**
- **Users initiate requests** → **Admin reviews & approves** → **System executes**
- Users see "Processing" status until admin completes the action
- Admin has full control over all financial operations

---

## 📋 Workflow 1: Withdrawal Request System

### **User Flow**
```
1. User navigates to /wallet/withdraw
2. User enters:
   - Amount to withdraw
   - Destination wallet address
   - Cryptocurrency type (ETH, USDT, etc.)
3. User submits withdrawal request
4. System validates:
   - User has sufficient balance
   - Valid wallet address format
   - Minimum withdrawal amount met
5. Request status: "PENDING" (Processing)
6. User sees "Processing" message
7. User can view request status in dashboard
```

### **Admin Flow**
```
1. Admin receives notification of new withdrawal request
2. Admin navigates to /admin/withdrawals
3. Admin sees list of pending requests with:
   - User details
   - Amount requested
   - Destination address
   - Request timestamp
4. Admin reviews request:
   - Verify user identity
   - Check destination address
   - Validate amount
5. Admin actions:
   Option A: APPROVE
   - Admin confirms destination address
   - Admin clicks "Complete Transfer"
   - System executes blockchain transaction
   - Updates request status: "COMPLETED"
   - Deducts amount from user balance
   - Sends confirmation email to user
   
   Option B: REJECT
   - Admin provides rejection reason
   - Request status: "REJECTED"
   - User notified via email
   - No balance deduction
```

### **Database Schema: withdrawal_requests**
```sql
CREATE TABLE withdrawal_requests (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  amount DECIMAL(20, 8) NOT NULL,
  currency VARCHAR(10) NOT NULL,
  destination_address VARCHAR(255) NOT NULL,
  network VARCHAR(50) NOT NULL,
  status ENUM('pending', 'approved', 'rejected', 'completed', 'failed'),
  admin_id INT NULL,
  admin_notes TEXT NULL,
  rejection_reason TEXT NULL,
  transaction_hash VARCHAR(255) NULL,
  fee_amount DECIMAL(20, 8) DEFAULT 0,
  net_amount DECIMAL(20, 8) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  reviewed_at DATETIME NULL,
  completed_at DATETIME NULL,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (admin_id) REFERENCES users(id)
);
```

---

## 📋 Workflow 2: Mining Plan Purchase System

### **User Flow**
```
1. User navigates to /mining or /packages
2. User browses available mining packages:
   - Package name (e.g., "Starter", "Pro", "Enterprise")
   - Price (e.g., $50, $100, $500)
   - Features (hash rate, duration, rewards)
3. User selects a package
4. User clicks "Purchase Plan"
5. System validates:
   - User has sufficient balance
   - User doesn't have active plan (if single plan limit)
   - Package is available
6. System creates purchase request:
   - Deducts amount from user balance immediately
   - Moves to "pending_activation" balance
   - Status: "PENDING"
7. User sees "Processing - Awaiting Admin Activation"
8. User balance shows:
   - Available Balance: (reduced)
   - Pending Activation: (purchase amount)
```

### **Admin Flow**
```
1. Admin receives notification of new plan purchase
2. Admin navigates to /admin/mining-purchases or /admin/plan-activations
3. Admin sees list of pending purchases:
   - User details
   - Package purchased
   - Amount paid
   - Purchase timestamp
4. Admin reviews purchase:
   - Verify payment received
   - Check user eligibility
   - Validate package details
5. Admin actions:
   Option A: ACTIVATE
   - Admin clicks "Activate Plan"
   - System creates active mining session
   - Updates user_mining table
   - Status: "ACTIVE"
   - Moves amount from pending to confirmed
   - Starts mining automation
   - Sends activation email to user
   
   Option B: REJECT (Refund)
   - Admin provides rejection reason
   - System refunds amount to user balance
   - Status: "REJECTED"
   - User notified via email
```

### **Database Schema: mining_purchase_requests**
```sql
CREATE TABLE mining_purchase_requests (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL,
  package_id INT NOT NULL,
  amount DECIMAL(20, 8) NOT NULL,
  currency VARCHAR(10) DEFAULT 'USD',
  status ENUM('pending', 'approved', 'rejected', 'active', 'refunded'),
  payment_method VARCHAR(50) DEFAULT 'balance',
  admin_id INT NULL,
  admin_notes TEXT NULL,
  rejection_reason TEXT NULL,
  activated_at DATETIME NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  reviewed_at DATETIME NULL,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (package_id) REFERENCES mining_packages(id),
  FOREIGN KEY (admin_id) REFERENCES users(id)
);
```

---

## 🎨 User Interface Components

### **1. User Withdrawal Page** (`/wallet/withdraw`)
```tsx
Components needed:
- WithdrawalForm
  - Amount input
  - Currency selector
  - Destination address input
  - Network selector (Ethereum, Polygon, BSC)
  - Fee display
  - Submit button
- WithdrawalHistory
  - List of past requests
  - Status badges (Pending, Completed, Rejected)
  - Transaction details
```

### **2. User Mining Purchase Page** (`/mining`)
```tsx
Components needed:
- PackageCard
  - Package details
  - Price
  - Features list
  - "Purchase" button
- PurchaseModal
  - Confirmation dialog
  - Balance check
  - Terms acceptance
- PurchaseHistory
  - List of purchases
  - Status badges (Pending Activation, Active, Rejected)
  - Package details
```

### **3. User Dashboard Status** (`/dashboard`)
```tsx
Components needed:
- PendingRequestsWidget
  - Count of pending withdrawals
  - Count of pending activations
  - Quick links to view details
- StatusTimeline
  - Visual timeline of request progress
  - Estimated processing time
```

### **4. Admin Withdrawal Management** (`/admin/withdrawals`)
```tsx
Components needed:
- WithdrawalRequestsList
  - Filterable table (pending, completed, rejected)
  - Search by user/amount/address
  - Sort by date/amount
- WithdrawalReviewModal
  - User information
  - Request details
  - Destination address verification
  - Admin notes input
  - Approve/Reject buttons
- BlockchainTransactionExecutor
  - Network selection
  - Gas fee estimation
  - Transaction confirmation
  - Transaction hash display
```

### **5. Admin Plan Activation** (`/admin/plan-activations`)
```tsx
Components needed:
- PurchaseRequestsList
  - Filterable table
  - User details
  - Package information
  - Payment verification
- ActivationModal
  - User profile
  - Package details
  - Activation settings
  - Start date selector
  - Activate/Reject buttons
```

---

## 🔔 Notification System

### **User Notifications**
```
1. Withdrawal Request Submitted
   - "Your withdrawal request for {amount} {currency} has been submitted"
   - "Estimated processing time: 24-48 hours"

2. Withdrawal Approved
   - "Your withdrawal request has been approved"
   - "Transaction is being processed"

3. Withdrawal Completed
   - "Your withdrawal of {amount} {currency} has been completed"
   - "Transaction Hash: {hash}"
   - "View on blockchain explorer"

4. Withdrawal Rejected
   - "Your withdrawal request has been rejected"
   - "Reason: {reason}"
   - "Contact support for assistance"

5. Plan Purchase Submitted
   - "Your purchase of {package_name} for {amount} has been received"
   - "Awaiting admin activation"

6. Plan Activated
   - "Your {package_name} plan has been activated"
   - "Mining started on {date}"
   - "Expected completion: {end_date}"

7. Plan Purchase Rejected
   - "Your plan purchase has been rejected"
   - "Reason: {reason}"
   - "Amount refunded to your balance"
```

### **Admin Notifications**
```
1. New Withdrawal Request
   - "New withdrawal request from {username}"
   - "Amount: {amount} {currency}"
   - "Review now"

2. New Plan Purchase
   - "New plan purchase from {username}"
   - "Package: {package_name}"
   - "Amount: {amount}"
   - "Activate now"

3. High-Value Transaction Alert
   - "High-value withdrawal request: {amount}"
   - "Requires immediate attention"

4. Multiple Pending Requests
   - "You have {count} pending requests"
   - "Review pending items"
```

---

## 🔐 Security & Validation

### **Withdrawal Request Validation**
```javascript
// Backend validation
const validateWithdrawalRequest = async (userId, amount, address, currency) => {
  // 1. Check user balance
  const user = await User.findByPk(userId);
  if (user.balance < amount) {
    throw new Error('Insufficient balance');
  }

  // 2. Validate minimum withdrawal amount
  const minWithdrawal = await SystemSetting.get('min_withdrawal_amount');
  if (amount < minWithdrawal) {
    throw new Error(`Minimum withdrawal amount is ${minWithdrawal}`);
  }

  // 3. Validate wallet address format
  if (!isValidAddress(address, currency)) {
    throw new Error('Invalid wallet address');
  }

  // 4. Check daily withdrawal limit
  const todayWithdrawals = await getTodayWithdrawals(userId);
  const dailyLimit = await SystemSetting.get('daily_withdrawal_limit');
  if (todayWithdrawals + amount > dailyLimit) {
    throw new Error('Daily withdrawal limit exceeded');
  }

  // 5. Check pending requests
  const pendingCount = await WithdrawalRequest.count({
    where: { user_id: userId, status: 'pending' }
  });
  if (pendingCount >= 3) {
    throw new Error('Maximum pending requests reached');
  }

  return true;
};
```

### **Plan Purchase Validation**
```javascript
// Backend validation
const validatePlanPurchase = async (userId, packageId) => {
  // 1. Check package exists and is active
  const package = await MiningPackage.findByPk(packageId);
  if (!package || !package.is_active) {
    throw new Error('Package not available');
  }

  // 2. Check user balance
  const user = await User.findByPk(userId);
  if (user.balance < package.price) {
    throw new Error('Insufficient balance');
  }

  // 3. Check if user has active plan (if single plan limit)
  const activePlan = await UserMining.findOne({
    where: { user_id: userId, status: 'active' }
  });
  if (activePlan && package.single_plan_limit) {
    throw new Error('You already have an active plan');
  }

  // 4. Check KYC status (if required)
  if (package.requires_kyc && user.kyc_status !== 'approved') {
    throw new Error('KYC verification required');
  }

  return true;
};
```

---

## 📊 Status Flow Diagrams

### **Withdrawal Request Status Flow**
```
PENDING → APPROVED → COMPLETED
   ↓
REJECTED
```

### **Plan Purchase Status Flow**
```
PENDING → APPROVED → ACTIVE
   ↓
REJECTED → REFUNDED
```

---

## 🚀 Implementation Steps

### **Phase 1: Backend API (Week 1)**
1. ✅ Update WithdrawalRequest model (already exists)
2. ✅ Create MiningPurchaseRequest model
3. ✅ Create withdrawal request endpoints:
   - POST /api/v1/withdrawals/request
   - GET /api/v1/withdrawals/my-requests
   - GET /api/v1/withdrawals/:id
4. ✅ Create admin withdrawal endpoints:
   - GET /api/v1/admin/withdrawals
   - PUT /api/v1/admin/withdrawals/:id/approve
   - PUT /api/v1/admin/withdrawals/:id/reject
   - POST /api/v1/admin/withdrawals/:id/complete
5. ✅ Create plan purchase endpoints:
   - POST /api/v1/mining/purchase
   - GET /api/v1/mining/my-purchases
6. ✅ Create admin plan activation endpoints:
   - GET /api/v1/admin/plan-purchases
   - PUT /api/v1/admin/plan-purchases/:id/activate
   - PUT /api/v1/admin/plan-purchases/:id/reject

### **Phase 2: Frontend User Interface (Week 2)**
1. ✅ Create withdrawal request form
2. ✅ Create withdrawal history page
3. ✅ Create plan purchase interface
4. ✅ Create purchase history page
5. ✅ Add status tracking components
6. ✅ Add real-time status updates

### **Phase 3: Admin Interface (Week 2)**
1. ✅ Create admin withdrawal management page
2. ✅ Create admin plan activation page
3. ✅ Add review and approval modals
4. ✅ Add blockchain transaction executor
5. ✅ Add notification system

### **Phase 4: Testing & Deployment (Week 3)**
1. ✅ End-to-end testing
2. ✅ Security audit
3. ✅ Performance testing
4. ✅ Production deployment

---

## 📝 API Endpoints Summary

### **User Endpoints**
```
POST   /api/v1/withdrawals/request          - Submit withdrawal request
GET    /api/v1/withdrawals/my-requests      - Get user's withdrawal requests
GET    /api/v1/withdrawals/:id              - Get specific request details
POST   /api/v1/mining/purchase              - Purchase mining plan
GET    /api/v1/mining/my-purchases          - Get user's plan purchases
GET    /api/v1/mining/active-plans          - Get active mining plans
```

### **Admin Endpoints**
```
GET    /api/v1/admin/withdrawals            - Get all withdrawal requests
GET    /api/v1/admin/withdrawals/pending    - Get pending requests
PUT    /api/v1/admin/withdrawals/:id/approve - Approve request
PUT    /api/v1/admin/withdrawals/:id/reject  - Reject request
POST   /api/v1/admin/withdrawals/:id/complete - Complete transfer
GET    /api/v1/admin/plan-purchases         - Get all plan purchases
GET    /api/v1/admin/plan-purchases/pending - Get pending activations
PUT    /api/v1/admin/plan-purchases/:id/activate - Activate plan
PUT    /api/v1/admin/plan-purchases/:id/reject - Reject & refund
```

---

## 💰 Balance Management

### **User Balance Structure**
```javascript
{
  total_balance: 1000.00,        // Total balance
  available_balance: 800.00,     // Available for withdrawal/purchase
  pending_withdrawal: 150.00,    // In pending withdrawal requests
  pending_activation: 50.00,     // In pending plan purchases
  locked_balance: 0.00           // Locked in active plans
}
```

### **Balance Updates**
```javascript
// Withdrawal Request Submitted
available_balance -= amount
pending_withdrawal += amount

// Withdrawal Approved & Completed
pending_withdrawal -= amount
total_balance -= amount

// Withdrawal Rejected
pending_withdrawal -= amount
available_balance += amount

// Plan Purchase Submitted
available_balance -= amount
pending_activation += amount

// Plan Activated
pending_activation -= amount
locked_balance += amount

// Plan Purchase Rejected (Refund)
pending_activation -= amount
available_balance += amount
```

---

## 🎯 Success Metrics

### **User Experience**
- Clear status visibility
- Real-time updates
- Email notifications
- Transaction history
- Estimated processing time

### **Admin Efficiency**
- Centralized request management
- Quick review interface
- Bulk operations support
- Audit trail
- Performance metrics

### **Security**
- Multi-level validation
- Admin approval required
- Transaction verification
- Audit logging
- Fraud detection

---

**Document Version**: 1.0  
**Last Updated**: November 7, 2025  
**Status**: Implementation Ready
