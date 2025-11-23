/**
 * Crypto Utilities
 * Simple encryption/decryption for private keys (FOR TESTING ONLY)
 * In production, use proper key management and encryption
 */

const crypto = require('crypto');

const ALGORITHM = 'aes-256-cbc';
const IV_LENGTH = 16;

function deriveKey(rawKey) {
    if (!rawKey) {
        throw new Error('WALLET_ENCRYPTION_KEY is not set');
    }

    // Ensure a 32-byte key for AES-256 while supporting arbitrary input lengths
    return crypto
        .createHash('sha256')
        .update(rawKey, 'utf8')
        .digest();
}

function getKeyBuffer() {
    if (!process.env.WALLET_ENCRYPTION_KEY) {
        throw new Error('WALLET_ENCRYPTION_KEY environment variable is required for wallet encryption');
    }

    return deriveKey(process.env.WALLET_ENCRYPTION_KEY);
}

class CryptoUtils {
    /**
     * Encrypt text
     * @param {string} text - Text to encrypt
     * @returns {string} Encrypted text
     */
    static encrypt(text) {
        const iv = crypto.randomBytes(IV_LENGTH);
        const cipher = crypto.createCipheriv(ALGORITHM, getKeyBuffer(), iv);
        let encrypted = cipher.update(text, 'utf8', 'hex');
        encrypted += cipher.final('hex');
        return iv.toString('hex') + ':' + encrypted;
    }

    /**
     * Decrypt text
     * @param {string} encryptedText - Text to decrypt
     * @returns {string} Decrypted text
     */
    static decrypt(encryptedText) {
        const parts = encryptedText.split(':');
        const iv = Buffer.from(parts[0], 'hex');
        const encrypted = parts[1];
        const decipher = crypto.createDecipheriv(ALGORITHM, getKeyBuffer(), iv);
        let decrypted = decipher.update(encrypted, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        return decrypted;
    }

    /**
     * Utility to verify WALLET_ENCRYPTION_KEY configuration at startup
     */
    static validateConfig() {
        try {
            getKeyBuffer();
            return true;
        } catch (error) {
            console.error('[CryptoUtils] Wallet encryption misconfiguration:', error.message);
            return false;
        }
    }
}

module.exports = CryptoUtils;
