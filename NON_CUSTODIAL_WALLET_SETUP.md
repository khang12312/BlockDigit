# Non-Custodial Wallet Setup - Complete Implementation

## Overview
This document describes the complete non-custodial wallet setup for the Crypto Wallet application. Each user now automatically receives their own unique wallet address with encrypted private keys stored securely in the database.

## Architecture

### Backend Implementation

#### 1. **Database Models**
- **UserWallet**: Stores encrypted private keys for each user's wallet
  - `user_id`: Links to user
  - `network`: Blockchain network (ethereum, polygon, bsc, sepolia)
  - `address`: Wallet address (unique)
  - `encrypted_private_key`: Encrypted private key using AES-256-CBC
  - `is_primary`: Primary wallet flag

- **WalletAddress**: Stores wallet addresses for different token types
  - `user_id`: Links to user
  - `network`: Blockchain network
  - `address`: Wallet address
  - `token_type`: Type of token (native, mining_1, etc.)
  - `is_verified`: Verification status
  - `is_primary`: Primary wallet flag

#### 2. **Automatic Wallet Creation**

**Registration Flow** (`backend/src/routes/auth.js`):
- When a new user registers, a non-custodial wallet is automatically created
- Wallet is generated using `blockchainService.generateWallet()`
- Private key is encrypted using `CryptoUtils.encrypt()`
- Wallet is stored in both `UserWallet` and `WalletAddress` tables

**Login Flow** (`backend/src/routes/auth.js`):
- On login, the system checks if the user has a wallet
- If no wallet exists, one is automatically created
- Ensures all users have wallets even if they registered before wallet system was implemented

#### 3. **Wallet API Endpoints**

**GET `/api/v1/wallet/balance`**
- Returns wallet balance for a specific network
- Automatically creates wallet if it doesn't exist
- Returns both internal balance and blockchain balance
- Includes wallet address and type (non-custodial)

**GET `/api/v1/wallet/addresses`**
- Returns all wallet addresses for the user
- Shows main wallet (non-custodial) and token wallets
- Automatically creates wallet if missing

**POST `/api/v1/wallet/generate`**
- Manually generate a wallet for a specific network
- Returns wallet secrets (address, private key, mnemonic)
- Only available if wallet doesn't exist for that network

**POST `/api/v1/wallet/reveal`**
- Reveal wallet secrets (private key)
- Requires password verification for security
- Returns decrypted private key
- **Warning**: Never share private keys!

**POST `/api/v1/wallet/withdraw`**
- Withdraw funds from internal balance to blockchain
- Requires KYC approval
- Creates withdrawal request for admin review

**POST `/api/v1/wallet/transfer`**
- Transfer funds between users (internal transfers)
- For testing purposes

**GET `/api/v1/wallet/transactions`**
- Get transaction history
- Includes pagination
- Shows all transaction types

### Frontend Implementation

#### 1. **Wallet Service** (`frontend/src/lib/api/wallet.ts`)
- `getBalance(network?)`: Fetch wallet balance
- `generateWallet(network?)`: Generate new wallet
- `revealSecrets({ password, network })`: Reveal wallet secrets
- `withdraw(amount, toAddress, network)`: Withdraw funds
- `transfer(amount, recipientUsername)`: Transfer to another user
- `getTransactions(page, limit, type)`: Get transaction history

#### 2. **Wallet Context** (`frontend/src/contexts/WalletContext.tsx`)
- Manages wallet state
- Auto-connects wallet on authentication
- Provides wallet data to components

#### 3. **Wallet Page** (`frontend/src/app/wallet/page.tsx`)
- Main wallet interface
- Shows balance, address, transactions
- Supports multiple networks (Ethereum, Polygon, BSC, Sepolia)
- Wallet generation and secret revelation UI

#### 4. **Profile Wallet Section** (`frontend/src/components/profile/WalletSection.tsx`)
- Displays wallet information in user profile
- Shows wallet type (custodial/non-custodial)
- Wallet address display
- Balance information

## Security Features

### 1. **Encryption**
- Private keys are encrypted using AES-256-CBC
- Encryption key stored in environment variable `WALLET_ENCRYPTION_KEY`
- IV (Initialization Vector) is randomly generated for each encryption

### 2. **Password Verification**
- Revealing wallet secrets requires password verification
- Uses bcrypt to compare passwords
- Prevents unauthorized access to private keys

### 3. **Rate Limiting**
- Wallet operations are rate-limited
- Prevents abuse and brute force attacks
- Different limits for different operations

### 4. **KYC Requirements**
- Withdrawals require KYC approval
- Ensures compliance and security

## Migration Script

For existing users without wallets, run the migration script:

```bash
cd backend
node src/scripts/migrateExistingUsersToNonCustodial.js
```

This script:
- Finds all users without wallets
- Creates non-custodial wallets for them
- Encrypts and stores private keys
- Creates wallet address entries

## Supported Networks

1. **Ethereum** (Mainnet)
   - Chain ID: 1
   - Symbol: ETH
   - Default network

2. **Polygon** (Mainnet)
   - Chain ID: 137
   - Symbol: MATIC

3. **BSC** (Binance Smart Chain)
   - Chain ID: 56
   - Symbol: BNB

4. **Sepolia** (Testnet)
   - Chain ID: 11155111
   - Symbol: ETH

## Environment Variables

Required environment variables:

```env
# Wallet Encryption
WALLET_ENCRYPTION_KEY=your-secret-encryption-key-here

# Blockchain Services
TATUM_API_KEY_MAINNET=your-tatum-mainnet-key
TATUM_API_KEY_TESTNET=your-tatum-testnet-key
TATUM_BASE_URL=https://api.tatum.io/v3

# Optional: Fallback RPC Providers
ALCHEMY_ETH_MAINNET=your-alchemy-url
ALCHEMY_POLYGON_MAINNET=your-alchemy-url
INFURA_MAINNET_URL=your-infura-url
```

## Usage Examples

### Creating a Wallet (Automatic)
Wallets are automatically created when:
- User registers
- User logs in (if no wallet exists)
- User accesses wallet balance endpoint

### Manual Wallet Generation
```typescript
const response = await walletService.generateWallet('ethereum');
if (response.success) {
  console.log('Wallet Address:', response.data.address);
  console.log('Private Key:', response.data.privateKey);
  console.log('Mnemonic:', response.data.mnemonic);
}
```

### Revealing Wallet Secrets
```typescript
const response = await walletService.revealSecrets({
  password: 'user-password',
  network: 'ethereum'
});
if (response.success) {
  console.log('Private Key:', response.data.privateKey);
}
```

### Getting Wallet Balance
```typescript
const response = await walletService.getBalance('ethereum');
if (response.success) {
  console.log('Address:', response.data.walletAddress);
  console.log('Internal Balance:', response.data.internal.available);
  console.log('Blockchain Balance:', response.data.blockchain?.native?.balance);
}
```

## Testing

### Test User Creation
Test users are automatically created with wallets when using:
```bash
node backend/src/scripts/createTestUsers.js
```

### Manual Testing
1. Register a new user
2. Check that wallet is automatically created
3. Login and verify wallet exists
4. Access wallet page and verify balance loads
5. Test wallet generation for different networks
6. Test wallet secret revelation (with password)

## Important Notes

1. **Private Key Security**
   - Private keys are encrypted but stored in the database
   - Users should be encouraged to export and backup their private keys
   - Never log or expose private keys in production

2. **Mnemonic Storage**
   - Mnemonics are only available at wallet creation time
   - They are not stored in the database
   - Users must save their mnemonic when wallet is first created

3. **Network Support**
   - Each user can have wallets on multiple networks
   - Primary wallet is on Ethereum network
   - Additional network wallets can be generated on demand

4. **Backup Recommendations**
   - Users should export their private keys
   - Store backups in secure locations
   - Consider implementing wallet export functionality

## Troubleshooting

### Wallet Not Created
- Check blockchain service is available
- Verify `WALLET_ENCRYPTION_KEY` is set
- Check database connection
- Review error logs

### Cannot Decrypt Private Key
- Verify `WALLET_ENCRYPTION_KEY` matches the one used for encryption
- Check encryption key hasn't changed
- Review CryptoUtils implementation

### Balance Not Loading
- Verify RPC provider is configured
- Check network connectivity
- Review blockchain service logs
- Verify wallet address exists on blockchain

## Future Enhancements

1. **Wallet Export**
   - JSON wallet export
   - Keystore file generation
   - QR code for wallet address

2. **Multi-Signature Support**
   - Multi-sig wallet creation
   - Transaction approval workflow

3. **Hardware Wallet Integration**
   - Ledger support
   - Trezor support

4. **Wallet Recovery**
   - Mnemonic-based recovery
   - Social recovery options

## Support

For issues or questions:
1. Check error logs in backend
2. Review API responses
3. Verify environment variables
4. Check database connectivity
5. Review blockchain service status

---

**Last Updated**: 2025-01-27
**Version**: 1.0.0

