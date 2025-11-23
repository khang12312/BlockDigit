const express = require('express');
const { auth, adminAuth } = require('../middleware/auth');
const paymentService = require('../services/payment');
const db = require('../models');
const { User, PaymentHistory, WithdrawalRequest } = db;
const rateLimit = require('express-rate-limit');

const router = express.Router();

// Rate limiting for payment operations
const paymentLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 10,
    message: {
        success: false,
        message: 'Too many payment requests, please try again later'
    }
});

// @route   GET /api/v1/payments/status
// @desc    Get NOWPayments API status
// @access  Private
router.get('/status', auth, async (req, res) => {
    try {
        const status = await paymentService.getStatus();
        res.json(status);
    } catch (error) {
        console.error('Payment status error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get payment service status'
        });
    }
});

// @route   GET /api/v1/payments/currencies
// @desc    Get available payment currencies
// @access  Private
router.get('/currencies', auth, async (req, res) => {
    try {
        const currencies = await paymentService.getAvailableCurrencies();
        res.json(currencies);
    } catch (error) {
        console.error('Get currencies error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get available currencies'
        });
    }
});

// @route   GET /api/v1/payments/minimum/:currency
// @desc    Get minimum payment amount for currency
// @access  Private
router.get('/minimum/:currency', auth, async (req, res) => {
    try {
        const { currency } = req.params;
        const minimum = await paymentService.getMinimumAmount(currency.toUpperCase());
        res.json(minimum);
    } catch (error) {
        console.error('Get minimum amount error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get minimum amount'
        });
    }
});

// @route   POST /api/v1/payments/deposit
// @desc    Create a deposit payment
// @access  Private
router.post('/deposit', auth, paymentLimiter, async (req, res) => {
    try {
        const { amount, currency } = req.body;
        const userId = req.user.user_id;

        if (!amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid amount'
            });
        }

        // Check minimum amount for NOWPayments Standard Payment API
        const MINIMUM_DEPOSIT = 19; // $19 minimum (Standard Payment API - same as Python)
        if (amount < MINIMUM_DEPOSIT) {
            return res.status(400).json({
                success: false,
                message: `Minimum deposit amount is $${MINIMUM_DEPOSIT} USD`
            });
        }

        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Create unique order ID
        const orderId = `DEP-${userId}-${Date.now()}`;

        console.log('Creating deposit payment:', { amount, currency: currency || 'USDTTRC20', orderId });

        // Use USDTTRC20 for NOWPayments (TRC20 has lower fees)
        const payCurrency = 'usdttrc20';

        // Create payment with fallback to mock in development
        let payment = await paymentService.createPayment({
            price_amount: amount,
            price_currency: 'usd',
            pay_currency: payCurrency,
            order_id: orderId,
            order_description: `Deposit ${amount} ${currency || 'USDT'} to Block Digit Wallet`,
            ipn_callback_url: `${process.env.API_BASE_URL || 'http://localhost:5000'}/api/v1/payments/ipn`,
            success_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/wallet?deposit=success`,
            cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/wallet?deposit=cancelled`
        });

        console.log('Payment service response:', payment);

        // If NOWPayments fails and we're in development, use mock payment
        if (!payment.success && process.env.NODE_ENV !== 'production') {
            console.log('⚠️ NOWPayments failed, using mock payment address for development');
            payment = {
                success: true,
                payment: {
                    id: `MOCK-${Date.now()}`,
                    status: 'waiting',
                    payAddress: '0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0', // Mock USDT address
                    priceAmount: amount,
                    priceCurrency: currency || 'USDT',
                    payAmount: amount,
                    payCurrency: currency || 'USDT',
                    orderId: orderId,
                    orderDescription: `Deposit ${amount} ${currency || 'USDT'}`,
                    createdAt: new Date().toISOString(),
                    expirationEstimateDate: new Date(Date.now() + 3600000).toISOString()
                }
            };
        }

        if (!payment.success) {
            console.error('Payment creation failed:', payment.error);
            return res.status(400).json({
                success: false,
                message: payment.error || 'Failed to create payment',
                details: payment
            });
        }

        // Save minimal payment record to database (limited columns in model)
        await PaymentHistory.create({
            user_id: user.id,
            amount: amount,
            status: payment.payment.status || 'waiting'
        });

        res.json({
            success: true,
            message: 'Deposit payment created successfully',
            data: {
                paymentId: payment.payment.id,
                orderId: orderId,
                amount: amount,
                currency: currency || 'USDT',
                payAddress: payment.payment.payAddress,
                payAmount: payment.payment.payAmount,
                payCurrency: payment.payment.payCurrency,
                status: payment.payment.status,
                expirationEstimateDate: payment.payment.expirationEstimateDate,
                createdAt: payment.payment.createdAt
            }
        });

    } catch (error) {
        console.error('Create deposit error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create deposit',
            error: error.message
        });
    }
});

// @route   POST /api/v1/payments/withdraw
// @desc    Create a withdrawal payout
// @access  Private
router.post('/withdraw', auth, paymentLimiter, async (req, res) => {
    try {
        const { amount, currency, address } = req.body;
        const userId = req.user.user_id;

        if (!amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid amount'
            });
        }

        if (!address) {
            return res.status(400).json({
                success: false,
                message: 'Wallet address is required'
            });
        }

        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        // Check if user can withdraw (KYC approved)
        if (user.kyc_status !== 'approved') {
            return res.status(403).json({
                success: false,
                message: 'KYC verification required for withdrawals'
            });
        }

        // Check if user has sufficient balance
        if (user.balance < amount) {
            return res.status(400).json({
                success: false,
                message: 'Insufficient balance'
            });
        }

        // Create payout
        const payout = await paymentService.createPayout({
            address,
            amount,
            currency: currency || 'USDT',
            ipn_callback_url: `${process.env.API_BASE_URL || 'http://localhost:5000'}/api/v1/payments/ipn`
        });

        if (!payout.success) {
            return res.status(400).json(payout);
        }

        // Deduct from user balance (will be refunded if payout fails)
        user.balance -= amount;
        await user.save();

        res.json({
            success: true,
            message: 'Withdrawal initiated',
            data: {
                payout: payout.payout,
                newBalance: user.balance
            }
        });

    } catch (error) {
        console.error('Create withdrawal error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create withdrawal'
        });
    }
});

// @route   GET /api/v1/payments/payment/:paymentId
// @desc    Get payment status
// @access  Private
router.get('/payment/:paymentId', auth, async (req, res) => {
    try {
        const { paymentId } = req.params;
        const payment = await paymentService.getPaymentStatus(paymentId);
        res.json(payment);
    } catch (error) {
        console.error('Get payment status error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get payment status'
        });
    }
});

// @route   GET /api/v1/payments/payout/:payoutId
// @desc    Get payout status
// @access  Private
router.get('/payout/:payoutId', auth, async (req, res) => {
    try {
        const { payoutId } = req.params;
        const payout = await paymentService.getPayoutStatus(payoutId);
        res.json(payout);
    } catch (error) {
        console.error('Get payout status error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get payout status'
        });
    }
});

// @route   POST /api/v1/payments/estimate
// @desc    Estimate currency conversion
// @access  Private
router.post('/estimate', auth, async (req, res) => {
    try {
        const { amount, currencyFrom, currencyTo } = req.body;

        if (!amount || !currencyFrom || !currencyTo) {
            return res.status(400).json({
                success: false,
                message: 'Amount, currencyFrom, and currencyTo are required'
            });
        }

        const estimate = await paymentService.estimatePrice(amount, currencyFrom, currencyTo);
        res.json(estimate);
    } catch (error) {
        console.error('Estimate price error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to estimate price'
        });
    }
});

// @route   POST /api/v1/payments/ipn
// @desc    Handle IPN callbacks from NOWPayments
// @access  Public (verified by signature)
router.post('/ipn', async (req, res) => {
    try {
        const ipnData = req.body;
        const signature = req.headers['x-nowpayments-sig'];

        // Verify signature
        const isValid = paymentService.verifyIPNSignature(ipnData, signature);
        if (!isValid) {
            console.error('Invalid IPN signature');
            return res.status(401).json({
                success: false,
                message: 'Invalid signature'
            });
        }

        // Process IPN based on payment status
        const { payment_status, order_id, price_amount, actually_paid } = ipnData;

        console.log('IPN received:', {
            orderId: order_id,
            status: payment_status,
            amount: price_amount
        });

        // Handle deposit completion
        if (payment_status === 'finished' && order_id.startsWith('DEP-')) {
            const userId = order_id.split('-')[1];
            const user = await User.findByPk(userId);

            if (user) {
                user.balance += parseFloat(actually_paid || price_amount);
                await user.save();
                console.log(`Deposit completed for user ${userId}: ${actually_paid || price_amount}`);
            }
        }

        // Handle payout status updates
        if (payment_status === 'failed' && order_id.startsWith('WITH-')) {
            const userId = order_id.split('-')[1];
            const user = await User.findByPk(userId);

            if (user) {
                // Refund the amount back to user balance
                user.balance += parseFloat(price_amount);
                await user.save();
                console.log(`Withdrawal failed for user ${userId}, refunded: ${price_amount}`);
            }
        }

        res.json({ success: true });

    } catch (error) {
        console.error('IPN processing error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to process IPN'
        });
    }
});

// @route   GET /api/v1/payments/history
// @desc    Get payment history for current user
// @access  Private
router.get('/history', auth, async (req, res) => {
    try {
        const { limit, page } = req.query;
        const history = await paymentService.getPaymentHistory({
            limit: parseInt(limit) || 10,
            page: parseInt(page) || 0
        });
        res.json(history);
    } catch (error) {
        console.error('Get payment history error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get payment history'
        });
    }
});

// @route   POST /api/v1/payments/invoice
// @desc    Create payment invoice
// @access  Private
router.post('/invoice', auth, async (req, res) => {
    try {
        const { amount, currency, description } = req.body;
        const userId = req.user.user_id;

        if (!amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: 'Invalid amount'
            });
        }

        const orderId = `INV-${userId}-${Date.now()}`;

        const invoice = await paymentService.createInvoice({
            price_amount: amount,
            price_currency: currency || 'USDT',
            order_id: orderId,
            order_description: description || `Invoice for ${amount} ${currency || 'USDT'}`,
            ipn_callback_url: `${process.env.API_BASE_URL || 'http://localhost:5000'}/api/v1/payments/ipn`,
            success_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/wallet?invoice=success`,
            cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/wallet?invoice=cancelled`
        });

        res.json(invoice);

    } catch (error) {
        console.error('Create invoice error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create invoice'
        });
    }
});

// @route   POST /api/v1/payments/payout-webhook
// @desc    Handle NOWPayments payout webhook
// @access  Public (webhook)
router.post('/payout-webhook', async (req, res) => {
    try {
        const payoutData = req.body;
        console.log('📥 Payout webhook received:', payoutData);

        // Extract withdrawal ID from extra_id
        const withdrawalId = payoutData.extra_id;
        
        if (!withdrawalId) {
            console.error('❌ No withdrawal ID in payout webhook');
            return res.status(400).json({ success: false, message: 'Missing withdrawal ID' });
        }

        const withdrawal = await WithdrawalRequest.findByPk(withdrawalId);

        if (!withdrawal) {
            console.error('❌ Withdrawal not found:', withdrawalId);
            return res.status(404).json({ success: false, message: 'Withdrawal not found' });
        }

        // Update withdrawal status based on payout status
        const payoutStatus = payoutData.status || payoutData.withdrawal_status;
        
        switch (payoutStatus) {
            case 'finished':
            case 'confirmed':
                // Payout successful
                withdrawal.status = 'completed';
                withdrawal.tx_hash = payoutData.hash || payoutData.tx_hash;
                withdrawal.processed_at = new Date();
                await withdrawal.save();

                // Send success email to user
                const user = await User.findByPk(withdrawal.user_id);
                if (user) {
                    const emailService = require('../services/emailService');
                    await emailService.sendWithdrawalCompletedEmail(user.email, {
                        amount: withdrawal.amount,
                        toAddress: withdrawal.wallet_address,
                        txHash: withdrawal.tx_hash,
                        username: user.username
                    });
                }

                console.log('✅ Withdrawal completed:', withdrawalId);
                break;

            case 'failed':
            case 'rejected':
                // Payout failed - refund user
                withdrawal.status = 'failed';
                withdrawal.failure_reason = payoutData.error || 'Payout failed';
                await withdrawal.save();

                // Refund balance
                const userToRefund = await User.findByPk(withdrawal.user_id);
                if (userToRefund) {
                    userToRefund.balance += withdrawal.amount;
                    await userToRefund.save();
                }

                console.log('❌ Withdrawal failed, balance refunded:', withdrawalId);
                break;

            case 'processing':
            case 'sending':
                // Update to processing
                withdrawal.status = 'processing';
                withdrawal.metadata = {
                    ...withdrawal.metadata,
                    payoutProcessing: payoutData
                };
                await withdrawal.save();
                console.log('⏳ Withdrawal processing:', withdrawalId);
                break;

            default:
                console.log('ℹ️ Unknown payout status:', payoutStatus);
        }

        res.json({ success: true, message: 'Webhook processed' });

    } catch (error) {
        console.error('❌ Payout webhook error:', error);
        res.status(500).json({ success: false, message: 'Webhook processing failed' });
    }
});

module.exports = router;




