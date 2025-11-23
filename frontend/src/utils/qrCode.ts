/**
 * QR Code Utilities
 * Functions for generating and parsing user QR codes
 */

/**
 * Generate QR code data for a user
 * Format: bduser:username or bduser:userId
 */
export function generateUserQRCode(username?: string, userId?: string | number): string {
  const identifier = username || userId?.toString() || '';
  return `bduser:${identifier}`;
}

/**
 * Check if a string is a user QR code
 */
export function isUserQRCode(text: string): boolean {
  return text.startsWith('bduser:');
}

/**
 * Parse user QR code and extract identifier
 */
export function parseUserQRCode(text: string): { userId?: string | number; username?: string } | null {
  if (!isUserQRCode(text)) return null;
  
  const identifier = text.replace('bduser:', '');
  
  // Check if it's a number (userId) or string (username)
  const isNumber = /^\d+$/.test(identifier);
  
  return isNumber 
    ? { userId: parseInt(identifier, 10) } 
    : { username: identifier };
}

/**
 * Get QR code URL for user (for display)
 */
export function getUserQRCodeURL(username?: string, userId?: string | number): string {
  const qrData = generateUserQRCode(username, userId);
  return `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(qrData)}`;
}

