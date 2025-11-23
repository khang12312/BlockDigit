# Admin Panel Setup - Complete Guide

## ✅ Backend Status

### Running Services
- **Backend Server**: Running on `http://localhost:5000`
- **Database**: SQL Server connected successfully
- **API Version**: v1
- **Environment**: Development

### Active Admin Routes
```
POST   /api/v1/admin/login          - Admin authentication
GET    /api/v1/admin/dashboard      - Dashboard statistics
GET    /api/v1/admin/users          - User management
```

## 🎨 Frontend Admin Pages

### Available Admin Pages

1. **Admin Login** - `/admin/login`
   - Secure admin authentication
   - Role-based access control
   - Session management with cookies

2. **Admin Dashboard** - `/admin/dashboard`
   - Total users count
   - Active users statistics
   - KYC verified users
   - Active miners count
   - Total earnings & investments
   - Quick action cards

3. **User Management** - `/admin/users`
   - View all users with pagination
   - Search and filter users
   - User status management
   - KYC status overview

4. **KYC Verification** - `/admin/kyc`
   - Review pending KYC submissions
   - Approve/reject KYC documents
   - View user verification details

5. **Payout Management** - `/admin/payouts`
   - Process withdrawal requests
   - View payout history
   - Manage payment status

6. **Withdrawal Management** - `/admin/withdrawals`
   - Review withdrawal requests
   - Approve/reject withdrawals
   - Transaction tracking

7. **Reports** - `/admin/reports`
   - Generate platform reports
   - Export data (CSV/Excel)
   - Analytics and insights

8. **Notifications** - `/admin/notifications`
   - Send platform-wide notifications
   - Manage user alerts
   - Announcement system

9. **Conversion Rate** - `/admin/conversion-rate`
   - Manage currency conversion rates
   - Update exchange rates
   - Historical rate tracking

10. **Admin Management** - `/admin/admins`
    - Manage admin users
    - Role assignment
    - Permission control

## 🔐 Admin Roles

### Available Roles
- **super_admin**: Full system access
- **payout_admin**: Manage payouts and withdrawals
- **report_admin**: Generate and view reports
- **notification_admin**: Send notifications

## 🚀 How to Access Admin Panel

### 1. Start the Backend
```bash
cd backend
npm start
```

### 2. Start the Frontend
```bash
cd frontend
npm run dev
```

### 3. Access Admin Login
Navigate to: `http://localhost:3000/admin/login`

### 4. Login Credentials
Use an admin account with one of the admin roles:
- Email: Your admin email
- Password: Your admin password

## 📊 Admin Dashboard Features

### Statistics Cards
- **Total Users**: All registered users
- **Active Users**: Currently active users
- **KYC Verified**: Users with approved KYC
- **Active Miners**: Users with active mining packages

### Financial Overview
- **Total Earnings**: Platform earnings distributed
- **Total Investments**: User investments in mining

### Quick Actions
- Manage Users
- KYC Verification
- Manage Payouts

## 🛠️ Admin Controls

### User Management
- View user list with pagination
- Search users by email/username
- Filter by status (active/inactive)
- Filter by KYC status
- View user details
- Suspend/activate accounts

### KYC Management
- Review pending submissions
- View uploaded documents
- Approve/reject KYC
- Add verification notes

### Payout Management
- View withdrawal requests
- Process pending payouts
- Approve/reject withdrawals
- Track transaction status

### System Settings
- Update conversion rates
- Manage platform settings
- Configure notifications
- System maintenance

## 🔒 Security Features

- **JWT Authentication**: Secure token-based auth
- **Role-Based Access**: Permission-based controls
- **Session Management**: Automatic session expiry
- **Audit Logging**: All admin actions logged
- **Encrypted Storage**: Secure data handling

## 📱 Responsive Design

All admin pages are fully responsive and work on:
- Desktop (1920px+)
- Laptop (1366px+)
- Tablet (768px+)
- Mobile (375px+)

## 🎯 Next Steps

### To Enable More Features:

1. **Fix Remaining Routes** (Currently Disabled):
   - Mining management
   - Referral system
   - NFT management
   - Sponsorship management
   - Wallet management
   - Deposit management

2. **Add Admin Features**:
   - Bulk user operations
   - Advanced analytics
   - Email templates
   - SMS notifications
   - Activity logs viewer

3. **Enhance Security**:
   - Two-factor authentication for admins
   - IP whitelisting
   - Rate limiting
   - Session timeout controls

## 🐛 Current Limitations

### Temporarily Disabled Routes
Due to Mongoose to Sequelize migration, these routes are temporarily disabled:
- `/api/v1/mining`
- `/api/v1/referral`
- `/api/v1/super-admin`
- `/api/v1/payout-admin`
- `/api/v1/report-admin`
- `/api/v1/notification-admin`
- `/api/v1/nft`
- `/api/v1/sponsorship`
- `/api/v1/conversion-rate`
- `/api/v1/wallets`
- `/api/v1/wallet-slots`
- `/api/v1/deposit`

These will be re-enabled after fixing the Sequelize syntax errors.

## 📞 Support

For issues or questions:
1. Check backend logs in terminal
2. Check browser console for frontend errors
3. Verify database connection
4. Ensure all environment variables are set

## ✨ Features Working Now

✅ Admin login and authentication
✅ Dashboard statistics display
✅ User list viewing
✅ Basic user management
✅ Session management
✅ Responsive UI
✅ Toast notifications
✅ Loading states
✅ Error handling

---

**Last Updated**: November 7, 2025
**Status**: Backend Running ✅ | Frontend Ready ✅
