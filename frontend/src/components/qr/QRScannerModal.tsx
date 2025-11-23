'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { Html5Qrcode } from 'html5-qrcode';

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScan?: (address: string) => void;
  onUserScan?: (userId: string | number, username?: string) => void;
}

export function QRScannerModal({ isOpen, onClose, onScan, onUserScan }: QRScannerModalProps) {
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const scannerId = 'qr-scanner';

  // Check if QR code is a user QR code (format: bduser:username or bduser:userId)
  const isUserQRCode = (text: string): boolean => {
    return text.startsWith('bduser:');
  };

  const parseUserQRCode = (text: string): { userId?: string | number; username?: string } | null => {
    if (!isUserQRCode(text)) return null;
    const identifier = text.replace('bduser:', '');
    // Check if it's a number (userId) or string (username)
    const isNumber = /^\d+$/.test(identifier);
    return isNumber ? { userId: parseInt(identifier) } : { username: identifier };
  };

  useEffect(() => {
    if (isOpen) {
      startScanning();
    } else {
      stopScanning();
    }

    return () => {
      stopScanning();
    };
  }, [isOpen]);

  const startScanning = async () => {
    try {
      setError(null);
      setScanning(true);

      const html5QrCode = new Html5Qrcode(scannerId);
      scannerRef.current = html5QrCode;

      await html5QrCode.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        (decodedText) => {
          // QR code scanned successfully
          if (decodedText) {
            // Check if it's a user QR code
            if (isUserQRCode(decodedText)) {
              const userInfo = parseUserQRCode(decodedText);
              if (userInfo && onUserScan) {
                onUserScan(userInfo.userId || decodedText, userInfo.username);
                stopScanning();
                onClose();
              } else {
                toast.error('Invalid user QR code format');
              }
            } 
            // Check if it's a wallet address
            else if (isValidAddress(decodedText)) {
              if (onScan) {
                onScan(decodedText);
                stopScanning();
                onClose();
              }
            } else {
              toast.error('Invalid QR code. Expected wallet address or user QR code.');
            }
          }
        },
        (errorMessage) => {
          // Ignore scanning errors (just means no QR code detected yet)
        }
      );
    } catch (err: any) {
      console.error('Camera access error:', err);
      setError('Camera access denied. Please allow camera permissions.');
      setScanning(false);
      toast.error('Failed to access camera');
    }
  };

  const stopScanning = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        await scannerRef.current.clear();
      } catch (err) {
        console.error('Error stopping scanner:', err);
      }
      scannerRef.current = null;
    }
    setScanning(false);
  };

  const isValidAddress = (address: string): boolean => {
    // Validate Ethereum-style address
    if (/^0x[a-fA-F0-9]{40}$/.test(address)) return true;
    // Validate Bitcoin address
    if (/^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$|^bc1[a-z0-9]{39,59}$/.test(address)) return true;
    // Validate other formats
    if (address.length >= 26 && address.length <= 95) return true;
    return false;
  };

  const handleManualInput = () => {
    const address = prompt('Enter wallet address:');
    if (address && address.trim()) {
      // Basic validation
      if (address.length >= 26 && (address.startsWith('0x') || address.startsWith('1') || address.startsWith('3') || address.startsWith('bc1'))) {
        onScan(address.trim());
        onClose();
      } else {
        toast.error('Invalid wallet address format');
      }
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-md mx-4 bg-[#0B0F1C] rounded-2xl border border-white/10 shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-white/10">
            <h2 className="text-xl font-semibold text-white">Scan QR Code</h2>
            <button
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5 text-white" />
            </button>
          </div>

          {/* Scanner Area */}
          <div className="relative p-6">
            {error ? (
              <div className="text-center py-12">
                <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
                <p className="text-white mb-2">{error}</p>
                <button
                  onClick={handleManualInput}
                  className="mt-4 px-4 py-2 bg-[#0EA5E9] text-white rounded-xl font-medium hover:bg-[#0EA5E9]/80 transition-colors"
                >
                  Enter Address Manually
                </button>
              </div>
            ) : (
              <>
                <div className="relative w-full aspect-square bg-black rounded-xl overflow-hidden border-2 border-[#0EA5E9]">
                  <div id={scannerId} className="w-full h-full"></div>
                  
                  {/* Scanning overlay */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-64 h-64 border-2 border-[#0EA5E9] rounded-xl">
                      <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-[#0EA5E9] rounded-tl-xl"></div>
                      <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-[#0EA5E9] rounded-tr-xl"></div>
                      <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-[#0EA5E9] rounded-bl-xl"></div>
                      <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-[#0EA5E9] rounded-br-xl"></div>
                    </div>
                  </div>
                </div>

                <p className="text-center text-gray-400 text-sm mt-4">
                  Position the QR code within the frame
                </p>

                <button
                  onClick={handleManualInput}
                  className="w-full mt-4 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl font-medium transition-colors"
                >
                  Enter Address Manually
                </button>
              </>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

