# 🎛️ Admin Control System - Complete Guide

## ✅ System Status

**Backend:** ✅ Running on `http://localhost:5000`  
**Database:** ✅ SQL Server (blockdigit_wallet)  
**Super Admin:** ✅ Created

---

## 🔐 Admin Credentials

```
Email:    admin@blockdigit.com
Password: Admin@BlockDigit2025!
Role:     super_admin
```

**Admin Panel URL:** `http://localhost:3000/admin`

---

## 🎯 Admin Control Features

### 1. **User Management** (Full Control)
- ✅ View all registered users
- ✅ Approve/Reject user registrations
- ✅ Activate/Deactivate user accounts
- ✅ View user balances and transactions
- ✅ Manually adjust user balances
- ✅ Reset user passwords
- ✅ Delete user accounts

### 2. **KYC Approval System**
- ✅ Review KYC documents
- ✅ Approve/Reject KYC submissions
- ✅ Set KYC levels (0-3)
- ✅ View user verification status
- ✅ Request additional documents

### 3. **Withdrawal Control**
- ✅ Review all withdrawal requests
- ✅ Approve/Reject withdrawals
- ✅ Process approved withdrawals
- ✅ Set withdrawal limits
- ✅ Block suspicious withdrawals
- ✅ Manual withdrawal processing

### 4. **Deposit Management**
- ✅ View all deposits
- ✅ Confirm deposit transactions
- ✅ Manual deposit crediting
- ✅ Deposit history tracking

### 5. **Mining Package Control**
- ✅ Create/Edit mining packages
- ✅ Set package prices
- ✅ Configure reward structures
- ✅ Enable/Disable packages
- ✅ View package purchases
- ✅ Manage mining rewards

### 6. **Transaction Monitoring**
- ✅ View all transactions
- ✅ Filter by type/status/user
- ✅ Export transaction reports
- ✅ Reverse transactions (if needed)
- ✅ Add manual transactions

### 7. **Referral System Control**
- ✅ View referral tree
- ✅ Manage referral bonuses
- ✅ Set referral commission rates
- ✅ Track referral earnings

### 8. **Staking Management**
- ✅ Create staking pools
- ✅ Set APY rates
- ✅ Approve/Reject staking requests
- ✅ Distribute staking rewards
- ✅ Manage lock periods

### 9. **Announcement System**
- ✅ Send platform-wide announcements
- ✅ Send targeted user notifications
- ✅ Email notifications
- ✅ In-app notifications

### 10. **System Settings**
- ✅ Configure platform fees
- ✅ Set minimum withdrawal amounts
- ✅ Configure crypto networks
- ✅ Manage supported currencies
- ✅ Platform maintenance mode

---

## 🔒 Admin Approval Workflow

### User Registration Flow:
```
1. User registers → Account created (inactive)
2. Admin reviews user details
3. Admin approves → User can login
4. Admin rejects → User notified
```

### KYC Approval Flow:
```
1. User submits KYC documents
2. Admin reviews documents
3. Admin approves/rejects
4. User KYC status updated
5. User notified of decision
```

### Withdrawal Approval Flow:
```
1. User requests withdrawal
2. Admin receives notification
3. Admin reviews request
4. Admin approves → Process payment
5. Admin rejects → Funds returned
```

### Deposit Confirmation Flow:
```
1. User makes deposit
2. System detects transaction
3. Admin confirms transaction
4. Balance credited to user
```

---

## 📊 Admin Dashboard Features

### Overview Section:
- Total users count
- Pending KYC approvals
- Pending withdrawals
- Total platform balance
- Recent transactions
- Active mining operations

### Quick Actions:
- Approve pending KYC
- Process withdrawals
- Send announcements
- View reports
- Manage users

---

## 🛠️ Admin API Endpoints

### User Management:
```
GET    /api/v1/admin/users              - List all users
GET    /api/v1/admin/users/:id          - Get user details
PUT    /api/v1/admin/users/:id/activate - Activate user
PUT    /api/v1/admin/users/:id/deactivate - Deactivate user
PUT    /api/v1/admin/users/:id/balance  - Update balance
DELETE /api/v1/admin/users/:id          - Delete user
```

### KYC Management:
```
GET    /api/v1/admin/kyc/pending        - Pending KYC requests
PUT    /api/v1/admin/kyc/:id/approve    - Approve KYC
PUT    /api/v1/admin/kyc/:id/reject     - Reject KYC
```

### Withdrawal Management:
```
GET    /api/v1/admin/withdrawals/pending - Pending withdrawals
PUT    /api/v1/admin/withdrawals/:id/approve - Approve withdrawal
PUT    /api/v1/admin/withdrawals/:id/reject  - Reject withdrawal
POST   /api/v1/admin/withdrawals/:id/process - Process withdrawal
```

### Transaction Management:
```
GET    /api/v1/admin/transactions       - All transactions
POST   /api/v1/admin/transactions       - Create transaction
GET    /api/v1/admin/reports/transactions - Transaction report
```

### Mining Management:
```
GET    /api/v1/admin/mining/packages    - All packages
POST   /api/v1/admin/mining/packages    - Create package
PUT    /api/v1/admin/mining/packages/:id - Update package
DELETE /api/v1/admin/mining/packages/:id - Delete package
```

### Announcements:
```
POST   /api/v1/admin/announcements      - Create announcement
GET    /api/v1/admin/announcements      - List announcements
DELETE /api/v1/admin/announcements/:id  - Delete announcement
```

---

## 🔐 Security Features

### Admin Authentication:
- JWT-based authentication
- Role-based access control (RBAC)
- Session management
- IP whitelisting (optional)
- 2FA support (optional)

### Audit Logging:
- All admin actions logged
- User activity tracking
- Transaction history
- Login attempts monitoring

### Permissions System:
```javascript
super_admin: {
  canManageUsers: true,
  canManageAdmins: true,
  canApproveKYC: true,
  canApproveWithdrawals: true,
  canManagePackages: true,
  canViewReports: true,
  canManageSettings: true,
  canSendAnnouncements: true
}
```

---

## 📱 Frontend Admin Panel

### Required Pages:
1. **Dashboard** - `/admin/dashboard`
2. **Users** - `/admin/users`
3. **KYC Approvals** - `/admin/kyc`
4. **Withdrawals** - `/admin/withdrawals`
5. **Deposits** - `/admin/deposits`
6. **Transactions** - `/admin/transactions`
7. **Mining Packages** - `/admin/mining`
8. **Announcements** - `/admin/announcements`
9. **Reports** - `/admin/reports`
10. **Settings** - `/admin/settings`

### Admin Components Needed:
- User list table with filters
- KYC document viewer
- Withdrawal approval modal
- Transaction history table
- Mining package editor
- Announcement composer
- Report generator
- Settings form

---

## 🚀 Quick Start Guide

### 1. Start Backend:
```bash
cd backend
npm start
```

### 2. Start Frontend:
```bash
cd frontend
npm run dev
```

### 3. Login as Admin:
```
URL: http://localhost:3000/admin
Email: admin@blockdigit.com
Password: Admin@BlockDigit2025!
```

### 4. First Steps:
1. Review pending user registrations
2. Set up mining packages
3. Configure system settings
4. Test withdrawal approval flow

---

## 📋 Admin Checklist

- [ ] Login to admin panel
- [ ] Review system settings
- [ ] Create mining packages
- [ ] Set withdrawal limits
- [ ] Configure supported cryptocurrencies
- [ ] Test user approval workflow
- [ ] Test KYC approval workflow
- [ ] Test withdrawal approval workflow
- [ ] Send test announcement
- [ ] Review audit logs

---

## 🆘 Admin Support

### Common Tasks:

**Approve a User:**
1. Go to Users page
2. Find pending user
3. Click "Approve"
4. User can now login

**Approve KYC:**
1. Go to KYC page
2. Review documents
3. Click "Approve" or "Reject"
4. User notified automatically

**Process Withdrawal:**
1. Go to Withdrawals page
2. Review request details
3. Verify user balance
4. Click "Approve"
5. Process payment manually
6. Mark as "Completed"

**Create Mining Package:**
1. Go to Mining Packages
2. Click "Create Package"
3. Set price and rewards
4. Save package
5. Users can now purchase

---

## 🎯 Admin Best Practices

1. **Always verify** user identity before approving KYC
2. **Double-check** withdrawal addresses
3. **Monitor** suspicious activities
4. **Keep audit logs** for compliance
5. **Regular backups** of database
6. **Test** all features in development first
7. **Document** all manual interventions
8. **Communicate** with users about delays

---

## 📊 Current System Status

✅ **Backend:** Running on port 5000  
✅ **Database:** SQL Server connected  
✅ **Super Admin:** Created and ready  
✅ **API:** All endpoints active  
✅ **Models:** 25+ tables synchronized  
✅ **Services:** Email, Storage, Mining automation active  

**Next Steps:**
1. Start frontend development server
2. Login to admin panel
3. Configure initial settings
4. Begin user management

---

**Last Updated:** November 7, 2025 at 7:45 PM  
**System Version:** 1.0.0  
**Database:** SQL Server Express
