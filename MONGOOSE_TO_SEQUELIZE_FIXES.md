# Mongoose to Sequelize Conversion Guide

## Summary of Fixes Needed

### Files Fixed ✅
1. `backend/src/middleware/auth.js` - Fixed findById and select
2. `backend/src/routes/admin.js` - Fixed findByIdAndUpdate, findByIdAndDelete, save(), Date.create()
3. `backend/src/routes/notificationAdmin.js` - Fixed findByIdAndUpdate, findByIdAndDelete, Date.create()

### Files Still Need Fixing ⚠️

#### Critical Files (High Priority)
1. `backend/src/routes/auth.js` - .save() calls
2. `backend/src/routes/mining.js` - .save() calls, Date.create()
3. `backend/src/routes/wallet.js` - .save() calls, Date.create()
4. `backend/src/routes/admin/kyc.js` - findById, .save() calls
5. `backend/src/routes/admin/withdrawals.js` - .save() calls
6. `backend/src/routes/kyc.js` - .save() calls, Date.create()

#### Other Files (Medium Priority)
7. `backend/src/routes/payoutAdmin.js` - .save(), Date.create()
8. `backend/src/routes/conversionRateAdmin.js` - .save(), Date.create()
9. `backend/src/routes/deposit.js` - .save(), Date.create()
10. `backend/src/routes/superAdmin.js` - findByIdAndUpdate, findByIdAndDelete, .save()
11. `backend/src/routes/notifications.js` - Date.create()
12. `backend/src/routes/analytics.js` - Date.create(), Mongoose query syntax
13. `backend/src/routes/wallets.js` - .save(), Date.create()
14. `backend/src/routes/sponsorship.js` - .save(), .populate()
15. `backend/src/routes/referral.js` - .save()
16. `backend/src/routes/payments.js` - .save(), Date.create()
17. `backend/src/routes/blockchain.js` - .save()
18. `backend/src/routes/apiKeys.js` - .save(), Date.create()
19. `backend/src/routes/announcements.js` - .save(), Date.create()
20. `backend/src/routes/nft.js` - .save(), .populate()

## Common Patterns to Fix

### 1. findById → findByPk
```javascript
// OLD (Mongoose)
const user = await User.findById(userId);

// NEW (Sequelize)
const user = await User.findByPk(userId);
```

### 2. findByIdAndUpdate → findByPk + update
```javascript
// OLD (Mongoose)
const user = await User.findByIdAndUpdate(userId, updates, { new: true });

// NEW (Sequelize)
const user = await User.findByPk(userId);
if (!user) return res.status(404).json({ error: 'Not found' });
await user.update(updates);
```

### 3. findByIdAndDelete → findByPk + destroy
```javascript
// OLD (Mongoose)
const user = await User.findByIdAndDelete(userId);

// NEW (Sequelize)
const user = await User.findByPk(userId);
if (!user) return res.status(404).json({ error: 'Not found' });
await user.destroy();
```

### 4. .save() → .update()
```javascript
// OLD (Mongoose)
user.balance = 100;
await user.save();

// NEW (Sequelize)
await user.update({ balance: 100 });
```

### 5. Date.create() → new Date()
```javascript
// OLD (Invalid JavaScript)
const date = Date.create();

// NEW (Correct)
const date = new Date();
```

### 6. .find() → .findAll()
```javascript
// OLD (Mongoose)
const users = await User.find({ status: 'active' });

// NEW (Sequelize)
const users = await User.findAll({ where: { status: 'active' } });
```

### 7. .select() → attributes
```javascript
// OLD (Mongoose)
const user = await User.findById(id).select('-password');

// NEW (Sequelize)
const user = await User.findByPk(id, {
    attributes: { exclude: ['password_hash'] }
});
```

### 8. .populate() → include
```javascript
// OLD (Mongoose)
const user = await User.findById(id).populate('referrer');

// NEW (Sequelize)
const user = await User.findByPk(id, {
    include: [{ model: User, as: 'referrer' }]
});
```

### 9. Field Name Changes
- `_id` → `id`
- `isActive` → `is_active`
- `createdAt` → `created_at`
- `updatedAt` → `updated_at`
- `password` → `password_hash`
- `kycStatus` → `kyc_status`
- `emailVerified` → `email_verified`

## Next Steps

Run a search and replace for each pattern across all route files.

