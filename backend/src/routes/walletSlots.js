const express = require('express');
const router = express.Router();
const { auth } = require('../middleware/auth');
// Model import updated
const { ethers } = require('ethers');
const db = require('../models');
const { WalletSlot } = db;

// @route   GET /api/v1/wallet-slots
// @desc    Get all wallet slots for user
// @access  Private
router.get('/', auth, async (req, res) => {
    try {
        const userId = req.user.user_id;
        
        const walletSlots = await WalletSlot.findAll({ where: { user_id: userId } });

        res.json({
            success: true,
            data: walletSlots
        });
    } catch (error) {
        console.error('Get wallet slots error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to get wallet slots'
        });
    }
});

// @route   POST /api/v1/wallet-slots
// @desc    Create new wallet slot
// @access  Private
router.post('/', auth, async (req, res) => {
    try {
        const userId = req.user.user_id;
        const { name, network = 'ethereum' } = req.body;

        // Get next slot number
        const existingSlots = await WalletSlot.findAll({ where: { user_id: userId } });
        const nextSlotNumber = existingSlots.length + 1;

        // Create minimal wallet slot record compatible with Sequelize model
        const walletSlot = await WalletSlot.create({
            user_id: userId,
            slot_number: nextSlotNumber,
            is_active: true
        });

        res.json({
            success: true,
            message: 'Wallet slot created successfully',
            data: walletSlot
        });
    } catch (error) {
        console.error('Create wallet slot error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create wallet slot'
        });
    }
});

// @route   PUT /api/v1/wallet-slots/:id/rename
// @desc    Rename wallet slot
// @access  Private
router.put('/:id/rename', auth, async (req, res) => {
    try {
        return res.status(501).json({
            success: false,
            message: 'Rename wallet slot is not implemented'
        });
    } catch (error) {
        console.error('Rename wallet slot error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to rename wallet slot'
        });
    }
});

// @route   PUT /api/v1/wallet-slots/:id/set-primary
// @desc    Set wallet slot as primary
// @access  Private
router.put('/:id/set-primary', auth, async (req, res) => {
    try {
        return res.status(501).json({
            success: false,
            message: 'Set wallet slot as primary is not implemented'
        });
    } catch (error) {
        console.error('Set primary wallet slot error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to set primary wallet slot'
        });
    }
});

// @route   DELETE /api/v1/wallet-slots/:id
// @desc    Delete wallet slot
// @access  Private
router.delete('/:id', auth, async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.user_id;

        const walletSlot = await WalletSlot.findOne({ where: { id: id, user_id: userId } });
        
        if (!walletSlot) {
            return res.status(404).json({
                success: false,
                message: 'Wallet slot not found'
            });
        }

        // Delete the wallet slot
        await walletSlot.destroy();

        res.json({
            success: true,
            message: 'Wallet slot deleted successfully'
        });
    } catch (error) {
        console.error('Delete wallet slot error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete wallet slot'
        });
    }
});

// @route   POST /api/v1/wallet-slots/:id/validate-address
// @desc    Validate wallet address
// @access  Private
router.post('/:id/validate-address', auth, async (req, res) => {
    try {
        const { address } = req.body;

        if (!address) {
            return res.status(400).json({
                success: false,
                message: 'Address is required'
            });
        }

        // Validate Ethereum address format
        const isValid = ethers.isAddress(address);

        if (!isValid) {
            return res.json({
                success: true,
                valid: false,
                message: 'Invalid wallet address format'
            });
        }

        // Check if address has checksum
        const checksumAddress = ethers.getAddress(address);
        const hasValidChecksum = address === checksumAddress;

        res.json({
            success: true,
            valid: true,
            hasValidChecksum,
            checksumAddress,
            message: hasValidChecksum 
                ? 'Valid wallet address' 
                : 'Valid address but checksum mismatch. Use the corrected address.'
        });
    } catch (error) {
        console.error('Validate address error:', error);
        res.json({
            success: true,
            valid: false,
            message: 'Invalid wallet address'
        });
    }
});

module.exports = router;




