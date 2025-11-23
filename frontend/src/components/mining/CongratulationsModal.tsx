'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { X, PartyPopper, AlertTriangle, CheckCircle, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';

interface CongratulationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onVerifyWallet: () => void;
  hasWalletAddress: boolean;
}

export function CongratulationsModal({ 
  isOpen, 
  onClose, 
  onVerifyWallet,
  hasWalletAddress 
}: CongratulationsModalProps) {
  const [showAnimation, setShowAnimation] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setShowAnimation(true);
      
      // Stop animation after 3 seconds
      const timer = setTimeout(() => setShowAnimation(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            {/* Modal */}
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-gradient-to-br from-secondary-800 to-secondary-900 rounded-3xl border-2 border-primary-500/50 shadow-2xl max-w-2xl w-full overflow-hidden"
            >
              {/* Close Button */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 p-2 hover:bg-secondary-700 rounded-full transition-colors z-10"
              >
                <X className="w-5 h-5 text-secondary-300" />
              </button>

              {/* Header with Animation */}
              <div className="relative bg-gradient-to-r from-primary-500 to-purple-500 p-8 text-center overflow-hidden">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                  className="relative z-10"
                >
                  <motion.div 
                    className="w-24 h-24 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-sm"
                    animate={showAnimation ? { 
                      scale: [1, 1.2, 1],
                      rotate: [0, 10, -10, 0]
                    } : {}}
                    transition={{ duration: 0.5, repeat: showAnimation ? 3 : 0 }}
                  >
                    <PartyPopper className="w-12 h-12 text-white" />
                  </motion.div>
                  <h2 className="text-4xl font-bold text-white mb-2">
                    🎉 Congratulations! 🎉
                  </h2>
                  <p className="text-xl text-white/90">
                    You've reached 6 referrals!
                  </p>
                </motion.div>

                {/* Animated Background */}
                <div className="absolute inset-0 opacity-20">
                  <motion.div 
                    className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-yellow-400 to-orange-400"
                    animate={{ opacity: [0.2, 0.5, 0.2] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  />
                </div>
              </div>

              {/* Content */}
              <div className="p-8 space-y-6">
                {/* Success Message */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30 rounded-2xl p-6"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-green-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                      <CheckCircle className="w-6 h-6 text-green-400" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-white mb-2">
                        Your Mining Has Started Generating Rewards!
                      </h3>
                      <p className="text-secondary-300">
                        Your mining speed has increased to <span className="text-success-400 font-bold">10.0x RAPID</span> mode! 
                        You can now start earning USDT.z rewards.
                      </p>
                    </div>
                  </div>
                </motion.div>

                {/* Wallet Warning */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 rounded-2xl p-6"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-amber-500/20 rounded-full flex items-center justify-center flex-shrink-0">
                      <AlertTriangle className="w-6 h-6 text-amber-400" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white mb-2">
                        Important: Verify Your Wallet Address
                      </h3>
                      <p className="text-secondary-300 mb-3">
                        Please ensure your <span className="text-primary-400 font-semibold">USDT.z wallet address</span> is correct before claiming rewards.
                      </p>
                      <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
                        <p className="text-sm text-red-400 font-medium">
                          ⚠️ Any mistakes involving wallet addresses are not the responsibility of BlockDigit.
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* Wallet Status */}
                {!hasWalletAddress && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="bg-blue-500/10 border border-blue-500/30 rounded-2xl p-4"
                  >
                    <div className="flex items-center gap-3">
                      <Wallet className="w-5 h-5 text-blue-400" />
                      <p className="text-sm text-blue-400">
                        You haven't added your USDT.z wallet address yet. Add it now to receive rewards.
                      </p>
                    </div>
                  </motion.div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-4 pt-4">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={onVerifyWallet}
                    className="flex-1 py-4 bg-gradient-to-r from-primary-500 to-purple-500 hover:from-primary-600 hover:to-purple-600 text-white font-bold rounded-xl transition-all duration-300 shadow-lg shadow-primary-500/30"
                  >
                    {hasWalletAddress ? 'Verify Wallet Address' : 'Add Wallet Address'}
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={onClose}
                    className="flex-1 py-4 bg-secondary-700 hover:bg-secondary-600 text-white font-bold rounded-xl transition-all duration-300"
                  >
                    Continue Mining
                  </motion.button>
                </div>

                {/* Additional Info */}
                <div className="text-center pt-4 border-t border-secondary-700">
                  <p className="text-xs text-secondary-400">
                    Keep referring more people to maintain your 10.0x mining speed and maximize your rewards!
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
