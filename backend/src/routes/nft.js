const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const { auth, adminAuth } = require('../middleware/auth');
// Model import updated
const rateLimit = require('express-rate-limit');

const router = express.Router();

// Rate limiting
const nftLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 50,
    message: { success: false, message: 'Too many NFT requests' }
});

// Validation middleware
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: 'Validation failed',
            errors: errors.array()
        });
    }
    next();
};

// @route   GET /api/v1/nft/my-collection
// @desc    Get user's NFT collection
// @access  Private
router.get('/my-collection', [
    auth,
    query('category').optional().isIn(['mining_rig', 'hash_booster', 'reward_multiplier', 'special_edition', 'avatar', 'badge']),
    query('equipped').optional().isBoolean(),
    query('forSale').optional().isBoolean()
], handleValidationErrors, async (req, res) => {
    try {
        const userId = req.user.id;
        const { category, equipped, forSale } = req.query;
        
        const options = {};
        if (category) options.category = category;
        if (equipped !== undefined) options.equipped = equipped === 'true';
        if (forSale !== undefined) options.forSale = forSale === 'true';
        
        const nfts = await NFT.findByOwner(userId, options);
        
        res.json({
            success: true,
            data: nfts
        });
    } catch (error) {
        console.error('Get NFT collection error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch NFT collection'
        });
    }
});

// @route   GET /api/v1/nft/marketplace
// @desc    Get marketplace NFTs
// @access  Public
router.get('/marketplace', [
    query('category').optional().isIn(['mining_rig', 'hash_booster', 'reward_multiplier', 'special_edition', 'avatar', 'badge']),
    query('rarity').optional().isIn(['common', 'uncommon', 'rare', 'epic', 'legendary']),
    query('minPrice').optional().isFloat({ min: 0 }),
    query('maxPrice').optional().isFloat({ min: 0 }),
    query('sortBy').optional().isIn(['price_low', 'price_high', 'rarity', 'newest'])
], handleValidationErrors, async (req, res) => {
    try {
        const filters = req.query;
        const nfts = await NFT.findMarketplaceItems(filters)
            .limit(50);
        
        res.json({
            success: true,
            data: nfts
        });
    } catch (error) {
        console.error('Get marketplace NFTs error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch marketplace NFTs'
        });
    }
});

// @route   GET /api/v1/nft/:nftId
// @desc    Get NFT details
// @access  Public
router.get('/:nftId', [
    param('nftId').isMongoId().withMessage('Invalid NFT ID')
], handleValidationErrors, async (req, res) => {
    try {
        const { nftId } = req.params;
        
        const nft = await NFT.findByPk(nftId)
            .populate('originalMinter', 'firstName lastName username');
        
        if (!nft || !nft.is_active) {
            return res.status(404).json({
                success: false,
                message: 'NFT not found'
            });
        }
        
        res.json({
            success: true,
            data: nft
        });
    } catch (error) {
        console.error('Get NFT details error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch NFT details'
        });
    }
});

// @route   POST /api/v1/nft/:nftId/equip
// @desc    Equip/Unequip NFT
// @access  Private
router.post('/:nftId/equip', [
    auth,
    nftLimiter,
    param('nftId').isMongoId().withMessage('Invalid NFT ID'),
    body('equip').isBoolean().withMessage('Equip status must be boolean')
], handleValidationErrors, async (req, res) => {
    try {
        const { nftId } = req.params;
        const { equip } = req.body;
        const userId = req.user.id;
        
        const nft = await NFT.findOne({ where: { id: nftId, current_owner: userId, is_active: true } });
        
        if (!nft) {
            return res.status(404).json({
                success: false,
                message: 'NFT not found or not owned by user'
            });
        }
        
        if (equip) {
            await nft.equip();
        } else {
            await nft.unequip();
        }
        
        res.json({
            success: true,
            message: `NFT ${equip ? 'equipped' : 'unequipped'} successfully`,
            data: nft
        });
    } catch (error) {
        console.error('Equip NFT error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to equip/unequip NFT'
        });
    }
});

// @route   POST /api/v1/nft/:nftId/list-for-sale
// @desc    List NFT for sale
// @access  Private
router.post('/:nftId/list-for-sale', [
    auth,
    nftLimiter,
    param('nftId').isMongoId().withMessage('Invalid NFT ID'),
    body('price').isFloat({ min: 0.01 }).withMessage('Price must be greater than 0'),
    body('currency').optional().isIn(['USDT', 'ETH', 'BTC', 'MATIC', 'BNB']).withMessage('Invalid currency')
], handleValidationErrors, async (req, res) => {
    try {
        const { nftId } = req.params;
        const { price, currency = 'USDT' } = req.body;
        const userId = req.user.id;
        
        const nft = await NFT.findOne({ where: { id: nftId, current_owner: userId, is_active: true } });
        
        if (!nft) {
            return res.status(404).json({
                success: false,
                message: 'NFT not found or not owned by user'
            });
        }
        
        if (nft.is_equipped) {
            return res.status(400).json({
                success: false,
                message: 'Cannot sell equipped NFT. Please unequip first.'
            });
        }
        
        await nft.listForSale(price, currency);
        
        res.json({
            success: true,
            message: 'NFT listed for sale successfully',
            data: nft
        });
    } catch (error) {
        console.error('List NFT for sale error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to list NFT for sale'
        });
    }
});

// @route   POST /api/v1/nft/:nftId/remove-from-sale
// @desc    Remove NFT from sale
// @access  Private
router.post('/:nftId/remove-from-sale', [
    auth,
    nftLimiter,
    param('nftId').isMongoId().withMessage('Invalid NFT ID')
], handleValidationErrors, async (req, res) => {
    try {
        const { nftId } = req.params;
        const userId = req.user.id;
        
        const nft = await NFT.findOne({ where: { id: nftId, current_owner: userId, is_active: true } });
        
        if (!nft) {
            return res.status(404).json({
                success: false,
                message: 'NFT not found or not owned by user'
            });
        }
        
        await nft.removeFromSale();
        
        res.json({
            success: true,
            message: 'NFT removed from sale successfully',
            data: nft
        });
    } catch (error) {
        console.error('Remove NFT from sale error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to remove NFT from sale'
        });
    }
});

// @route   POST /api/v1/nft/:nftId/repair
// @desc    Repair NFT durability
// @access  Private
router.post('/:nftId/repair', [
    auth,
    nftLimiter,
    param('nftId').isMongoId().withMessage('Invalid NFT ID'),
    body('repairAmount').optional().isInt({ min: 1, max: 100 }).withMessage('Repair amount must be 1-100')
], handleValidationErrors, async (req, res) => {
    try {
        const { nftId } = req.params;
        const { repairAmount = 10 } = req.body;
        const userId = req.user.id;
        
        const nft = await NFT.findOne({ where: { id: nftId, current_owner: userId, is_active: true } });
        
        if (!nft) {
            return res.status(404).json({
                success: false,
                message: 'NFT not found or not owned by user'
            });
        }
        
        if (nft.durability >= 100) {
            return res.status(400).json({
                success: false,
                message: 'NFT is already at full durability'
            });
        }
        
        await nft.repair(repairAmount);
        
        res.json({
            success: true,
            message: 'NFT repaired successfully',
            data: nft
        });
    } catch (error) {
        console.error('Repair NFT error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to repair NFT'
        });
    }
});

// @route   POST /api/v1/nft/admin/mint
// @desc    Mint new NFT (admin only)
// @access  Private (Admin)
router.post('/admin/mint', [
    adminAuth,
    body('name').trim().isLength({ min: 3, max: 100 }).withMessage('Name must be 3-100 characters'),
    body('description').trim().isLength({ min: 10, max: 1000 }).withMessage('Description must be 10-1000 characters'),
    body('category').isIn(['mining_rig', 'hash_booster', 'reward_multiplier', 'special_edition', 'avatar', 'badge']),
    body('rarity').isIn(['common', 'uncommon', 'rare', 'epic', 'legendary']),
    body('imageUrl').isURL().withMessage('Invalid image URL'),
    body('recipientId').isMongoId().withMessage('Invalid recipient ID'),
    body('contractAddress').matches(/^0x[a-fA-F0-9]{40}$/).withMessage('Invalid contract address'),
    body('tokenId').trim().isLength({ min: 1 }).withMessage('Token ID required')
], handleValidationErrors, async (req, res) => {
    try {
        const nftData = {
            ...req.body,
            currentOwner: req.body.recipientId,
            originalMinter: req.user.id
        };
        
        const nft = NFT.create(nftData);
        await nft.save();
        
        res.status(201).json({
            success: true,
            message: 'NFT minted successfully',
            data: nft
        });
    } catch (error) {
        console.error('Mint NFT error:', error);
        if (error.code === 11000) {
            res.status(400).json({
                success: false,
                message: 'NFT with this token ID already exists'
            });
        } else {
            res.status(500).json({
                success: false,
                message: 'Failed to mint NFT'
            });
        }
    }
});

// @route   GET /api/v1/nft/admin/statistics
// @desc    Get NFT statistics (admin only)
// @access  Private (Admin)
router.get('/admin/statistics', adminAuth, async (req, res) => {
    try {
        const totalNFTs = await NFT.count({ where: { isActive: true });
        const equippedNFTs = await NFT.count({ where: { isEquipped: true, isActive: true });
        const marketplaceNFTs = await NFT.count({ where: { isForSale: true, isActive: true });
        
        const categoryStats = await NFT.aggregate([
            { $match: { isActive: true } },
            { $group: { id: '$category', count: { $sum: 1 } } }
        ]);
        
        const rarityStats = await NFT.aggregate([
            { $match: { isActive: true } },
            { $group: { id: '$rarity', count: { $sum: 1 } } }
        ]);
        
        res.json({
            success: true,
            data: {
                total: totalNFTs,
                equipped: equippedNFTs,
                marketplace: marketplaceNFTs,
                categoryBreakdown: categoryStats,
                rarityBreakdown: rarityStats
            }
        });
    } catch (error) {
        console.error('Get NFT statistics error:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch NFT statistics'
        });
    }
});

module.exports = router;




