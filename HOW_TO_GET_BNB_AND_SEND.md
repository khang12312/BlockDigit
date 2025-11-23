# 💰 How to Get BNB and Send It to Your Wallet - Step-by-Step Guide

## 🎯 **Your Goal**
Get BNB (Binance Coin) and send it to your BSC wallet so you can pay gas fees to send your USDT.

---

## 📋 **Step 1: Get Your BSC Wallet Address**

### **Method 1: From the Error Message**
When you tried to send USDT, the error message showed your wallet address. Look for:
```
walletAddress: 0x7df95749acb32f41bc1aae1a711abf68bc777bc9
```

### **Method 2: From Wallet Page**
1. Go to: `http://localhost:3000/wallet` (or your app URL)
2. Look for your **BSC wallet address**
3. It should start with `0x...` and be 42 characters long
4. **Copy this address** - you'll need it!

### **Method 3: From API**
```bash
GET /api/v1/wallet/balance?network=bsc
```
Look for `walletAddress` in the response.

---

## 💵 **Step 2: Get BNB (Choose One Method)**

### **Option A: Buy BNB on Binance (Easiest)**

#### **Step 2.1: Login to Binance**
1. Go to [binance.com](https://binance.com)
2. Login to your account

#### **Step 2.2: Buy BNB**
1. Click **"Buy Crypto"** or **"P2P Trading"**
2. Select **BNB** as the currency
3. Enter amount: **0.001 BNB** (minimum, but get 0.01 BNB to be safe)
4. Choose payment method (credit card, bank transfer, etc.)
5. Complete the purchase

#### **Step 2.3: Withdraw BNB to Your Wallet**
1. Go to **Wallet** → **Fiat and Spot** → **Withdraw**
2. Select **BNB** as currency
3. **Network:** Select **BSC (BEP20)** ⚠️ **IMPORTANT!**
4. **Address:** Paste your BSC wallet address (from Step 1)
5. **Amount:** 0.001 - 0.01 BNB (enough for many transactions)
6. Click **"Withdraw"**
7. Confirm via email/2FA

**⏱️ Time:** Usually takes 5-30 minutes

---

### **Option B: Swap USDT for BNB on Binance**

If you have USDT on Binance:

1. Go to **Trade** → **Convert**
2. **From:** USDT
3. **To:** BNB
4. **Amount:** 0.01 USDT (will give you ~0.01 BNB)
5. Click **Convert**
6. Then withdraw BNB to your wallet (follow Step 2.3 above)

---

### **Option C: Use a DEX (Decentralized Exchange)**

If you have USDT in another wallet:

#### **Using PancakeSwap:**
1. Go to [pancakeswap.finance](https://pancakeswap.finance)
2. Connect your wallet (MetaMask, Trust Wallet, etc.)
3. Go to **Swap**
4. **From:** USDT
5. **To:** BNB
6. **Amount:** 0.01 USDT
7. Click **Swap**
8. BNB will appear in your connected wallet
9. Then send BNB to your BSC wallet address

---

### **Option D: Ask Someone to Send You BNB**

1. Share your BSC wallet address with a friend
2. Ask them to send you 0.001 BNB
3. They can send from:
   - Their Binance account
   - Their crypto wallet
   - Any BSC-compatible wallet

**Cost for them:** ~$0.25 (very cheap!)

---

## 📤 **Step 3: Send BNB to Your Wallet**

### **If You Bought on Binance:**

1. **Go to Binance Withdraw:**
   - Wallet → Fiat and Spot → Withdraw

2. **Fill in Details:**
   ```
   Currency: BNB
   Network: BSC (BEP20) ⚠️ MUST BE BSC!
   Address: [Your BSC wallet address from Step 1]
   Amount: 0.001 - 0.01 BNB
   ```

3. **⚠️ CRITICAL CHECKS:**
   - ✅ Network is **BSC (BEP20)** - NOT Ethereum!
   - ✅ Address starts with `0x`
   - ✅ Address is exactly 42 characters
   - ✅ You copied the address correctly

4. **Confirm:**
   - Enter 2FA code
   - Confirm via email
   - Wait for processing

5. **Check Status:**
   - Go to Binance → Withdrawal History
   - Status will show: Processing → Completed
   - Usually takes 5-30 minutes

---

### **If You Have BNB in Another Wallet:**

1. **Open Your Wallet App** (MetaMask, Trust Wallet, etc.)
2. **Select BNB** (or BSC network)
3. **Click Send/Transfer**
4. **Enter Details:**
   - **To:** Your BSC wallet address (from Step 1)
   - **Network:** BSC (BEP20)
   - **Amount:** 0.001 - 0.01 BNB
5. **Confirm Transaction**
6. **Wait for Confirmation** (usually 1-5 minutes)

---

## ✅ **Step 4: Verify BNB Received**

### **Method 1: Check in Your App**
1. Go to Wallet page
2. Select BSC network
3. Check BNB balance
4. Should show your BNB amount

### **Method 2: Check on BSCScan**
1. Go to [bscscan.com](https://bscscan.com)
2. Enter your wallet address
3. Look for BNB balance
4. Check recent transactions

### **Method 3: Use API**
```bash
GET /api/v1/wallet/balance?network=bsc
```
Check `blockchain.native.balance` - should show your BNB amount.

---

## 🚀 **Step 5: Now Send Your USDT!**

Once you have BNB:

1. **Go to Withdraw Page**
2. **Select USDT asset** (should now be enabled!)
3. **Enter recipient address**
4. **Enter amount** (2.0000 USDT)
5. **Enter password**
6. **Click Send**

The transaction will:
- ✅ Use your USDT balance (2.0000 USDT)
- ✅ Pay gas from your BNB balance (~0.000195 BNB)
- ✅ Successfully send to recipient!

---

## 📊 **Quick Reference**

### **Minimum Amounts:**
- **Minimum BNB needed:** 0.0005 BNB (~$0.25)
- **Recommended:** 0.01 BNB (~$5) for multiple transactions
- **Safe amount:** 0.1 BNB (~$50) for many future transactions

### **Gas Costs:**
- **Simple USDT transfer:** ~0.000195 BNB (~$0.10)
- **Complex transaction:** ~0.0003 BNB (~$0.15)
- **Our safety buffer:** 0.0005 BNB

### **Network Information:**
- **Network Name:** BSC (Binance Smart Chain)
- **Network Type:** BEP20
- **Chain ID:** 56
- **RPC URL:** https://bsc-dataseed1.binance.org

---

## ⚠️ **IMPORTANT WARNINGS**

### **1. Network Must Match!**
- ✅ **BSC (BEP20)** → Your wallet
- ❌ **Ethereum (ERC20)** → WRONG! Funds will be lost!
- ❌ **TRC20 (Tron)** → WRONG! Funds will be lost!

**Always double-check the network is BSC (BEP20)!**

### **2. Address Must Be Correct!**
- Copy address, don't type manually
- Verify first 4 and last 4 characters
- One wrong character = funds lost forever!

### **3. Start Small!**
- First transaction: Send 0.001 BNB
- Verify it arrives
- Then send more if needed

---

## 🆘 **Troubleshooting**

### **Problem: BNB Not Showing Up**

**Check:**
1. ✅ Did you use BSC (BEP20) network?
2. ✅ Is the address correct?
3. ✅ Check transaction on BSCScan
4. ✅ Wait 30 minutes (sometimes slow)

**Solution:**
- Check BSCScan for transaction status
- Verify network was BSC
- Contact support if stuck after 1 hour

### **Problem: Transaction Failed**

**Possible Causes:**
1. Wrong network selected
2. Insufficient BNB for gas
3. Network congestion

**Solution:**
- Check you have enough BNB (0.0005 minimum)
- Try again in a few minutes
- Check BSCScan for error details

### **Problem: Can't Find Wallet Address**

**Solution:**
1. Go to Wallet page in your app
2. Look for "BSC" or "BEP20" section
3. Copy the address shown
4. Or check the error message from your failed transaction

---

## 💡 **Pro Tips**

1. **Keep Some BNB:**
   - Don't send all your BNB
   - Keep 0.01-0.1 BNB for future transactions
   - You'll need it every time you send tokens

2. **Use Polygon for Cheaper Fees:**
   - Polygon gas fees: ~$0.01 (10x cheaper!)
   - If you have USDT on Polygon, use that instead
   - But you still need MATIC for gas!

3. **Batch Transactions:**
   - If sending multiple times, do it all at once
   - Saves on gas fees
   - More efficient

4. **Check Gas Prices:**
   - BSC gas prices fluctuate
   - Check [bscscan.com/gastracker](https://bscscan.com/gastracker)
   - Send when prices are low

---

## 📝 **Step-by-Step Checklist**

- [ ] Get your BSC wallet address
- [ ] Choose method to get BNB (Binance/DEX/Ask friend)
- [ ] Buy/get BNB
- [ ] Send BNB to your wallet (BSC network!)
- [ ] Verify BNB received in wallet
- [ ] Go to withdraw page
- [ ] Select USDT asset (should be enabled now!)
- [ ] Enter recipient address
- [ ] Enter amount
- [ ] Enter password
- [ ] Send transaction
- [ ] Verify transaction on BSCScan
- [ ] Done! ✅

---

## 🎯 **Quick Start (Fastest Method)**

**If you have Binance account:**

1. **Buy 0.01 BNB on Binance** (takes 2 minutes)
2. **Withdraw to your BSC wallet** (takes 5-30 minutes)
3. **Send your USDT** (takes 1-5 minutes)

**Total time: ~10-40 minutes**

---

## 📞 **Need Help?**

If you're stuck:
1. Check BSCScan for transaction status
2. Verify your wallet address is correct
3. Make sure network is BSC (BEP20)
4. Check you have enough BNB (0.0005 minimum)

---

**Last Updated:** November 2025
**Network:** BSC (Binance Smart Chain)
**Minimum Required:** 0.0005 BNB

