'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { Bell, Zap, Users, TrendingUp, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

interface ReferralNotificationProps {
  show: boolean;
  onClose: () => void;
}

function ReferralNotification({ show, onClose }: ReferralNotificationProps) {
  useEffect(() => {
    if (show) {
      const timer = setTimeout(onClose, 8000);
      return () => clearTimeout(timer);
    }
  }, [show, onClose]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: -50, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -50, scale: 0.9 }}
          className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 max-w-md w-full mx-4"
        >
          <div className="bg-gradient-to-r from-green-600 to-emerald-600 rounded-xl shadow-2xl p-6 border-2 border-green-400">
            <div className="flex items-start space-x-4">
              <div className="flex-shrink-0">
                <motion.div
                  animate={{ rotate: [0, 10, -10, 10, 0], scale: [1, 1.2, 1] }}
                  transition={{ duration: 0.5, repeat: 3 }}
                  className="w-12 h-12 bg-white rounded-full flex items-center justify-center"
                >
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </motion.div>
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-bold text-white mb-2">
                  🎉 Congratulations!
                </h3>
                <p className="text-white text-sm leading-relaxed">
                  Your mining has started generating rewards. Please ensure your <strong>USDT.z wallet address</strong> is correct. Any mistakes involving wallet addresses are not the responsibility of BlockDigit.
                </p>
              </div>
              <button
                onClick={onClose}
                className="text-white hover:text-gray-200 transition-colors"
              >
                ✕
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function EnhancedDigitHashMiner() {
  const { user } = useAuth();
  const [hashRate, setHashRate] = useState(2.48);
  const [progress, setProgress] = useState(70);
  const [blocksProcessed, setBlocksProcessed] = useState(12);
  const [earnedAmount, setEarnedAmount] = useState(0.003);
  const [isPulsing, setIsPulsing] = useState(false);
  const [isMegaGlow, setIsMegaGlow] = useState(false);
  const [showNotification, setShowNotification] = useState(false);
  const [referralCount, setReferralCount] = useState(0);
  const [miningSpeed, setMiningSpeed] = useState(1);
  
  const progressRef = useRef(progress);
  const earnedRef = useRef(earnedAmount);
  const blocksRef = useRef(blocksProcessed);
  const notificationShownRef = useRef(false);

  // Get user's referral count
  useEffect(() => {
    if (user?.totalReferrals?.level1) {
      setReferralCount(user.totalReferrals.level1);
    }
  }, [user]);

  // Calculate mining speed based on referrals
  useEffect(() => {
    let speed = 1;
    if (referralCount >= 6) {
      speed = 6; // Rapid speed
      if (!notificationShownRef.current) {
        setShowNotification(true);
        notificationShownRef.current = true;
        toast.success('🎉 6 Referrals Complete! Mining at maximum speed!');
      }
    } else if (referralCount === 5) {
      speed = 4;
    } else if (referralCount === 4) {
      speed = 3.5;
    } else if (referralCount === 3) {
      speed = 3;
    } else if (referralCount === 2) {
      speed = 2;
    } else if (referralCount === 1) {
      speed = 1.5;
    }
    setMiningSpeed(speed);
  }, [referralCount]);

  // Update refs
  useEffect(() => {
    progressRef.current = progress;
    earnedRef.current = earnedAmount;
    blocksRef.current = blocksProcessed;
  }, [progress, earnedAmount, blocksProcessed]);

  // Update Hash Rate with speed multiplier
  useEffect(() => {
    const updateHashRate = () => {
      const baseRate = 2.0 + Math.random() * 0.9;
      const adjustedRate = baseRate * miningSpeed;
      setHashRate(parseFloat(adjustedRate.toFixed(2)));
      setIsPulsing(true);
      setTimeout(() => setIsPulsing(false), 500);
    };

    const interval = setInterval(updateHashRate, 1500 / miningSpeed);
    return () => clearInterval(interval);
  }, [miningSpeed]);

  // Update Stats
  const updateStats = (isMega: boolean) => {
    const newBlocks = blocksRef.current + Math.floor(Math.random() * 2 * miningSpeed) + 1;
    setBlocksProcessed(newBlocks);

    if (isMega) {
      const megaAmount = (Math.random() * 1000 + 1000) * miningSpeed;
      const newEarned = earnedRef.current + megaAmount;
      setEarnedAmount(newEarned);
      setIsMegaGlow(true);
      setTimeout(() => setIsMegaGlow(false), 1000);
    } else {
      const normalAmount = Math.random() * 0.005 * miningSpeed;
      setEarnedAmount(earnedRef.current + normalAmount);
    }
  };

  // Dynamic Progress Bar with Speed
  useEffect(() => {
    const simulateDynamicProgress = () => {
      const burstChance = 0.10 + (referralCount * 0.02); // Higher chance with more referrals
      const isBurst = Math.random() < burstChance;
      let change;

      if (isBurst) {
        change = (Math.random() * 8 + 5) * miningSpeed;
        updateStats(true);
      } else {
        change = (Math.random() * 10 - 4) * miningSpeed;
        updateStats(false);
      }

      let newProgress = progressRef.current + change;
      if (newProgress > 95) newProgress = 95;
      if (newProgress < 5) newProgress = 5;
      setProgress(newProgress);

      const baseInterval = isBurst ? 50 : 50 + Math.random() * 200;
      const adjustedInterval = baseInterval / miningSpeed;
      setTimeout(simulateDynamicProgress, adjustedInterval);
    };

    simulateDynamicProgress();
  }, [miningSpeed, referralCount]);

  const formatEarned = () => {
    if (earnedAmount > 100) {
      return earnedAmount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }
    return earnedAmount.toFixed(3);
  };

  const getSpeedLabel = () => {
    if (referralCount >= 6) return 'MAXIMUM SPEED';
    if (referralCount >= 5) return 'VERY FAST';
    if (referralCount >= 4) return 'FAST';
    if (referralCount >= 3) return 'SPEEDING UP';
    if (referralCount >= 2) return 'FASTER';
    if (referralCount >= 1) return 'ACCELERATING';
    return 'NORMAL';
  };

  const getSpeedColor = () => {
    if (referralCount >= 6) return 'text-green-400';
    if (referralCount >= 4) return 'text-yellow-400';
    if (referralCount >= 2) return 'text-orange-400';
    return 'text-cyan-400';
  };

  return (
    <>
      <ReferralNotification 
        show={showNotification} 
        onClose={() => setShowNotification(false)} 
      />
      
      <div className="w-full max-w-md mx-auto min-h-screen flex flex-col justify-center px-6 py-12">
        <div className="text-center space-y-8">
          {/* Title */}
          <div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-[0.3em] mb-2 text-white"
                style={{ textShadow: '0 0 15px rgba(0, 170, 255, 0.7)' }}>
              DIGIT HASH
            </h1>
            <p className="text-xs tracking-wider text-secondary-400 uppercase">
              The Core Mining Engine of Block Digit
            </p>
          </div>

          {/* Referral Status */}
          <motion.div 
            className="bg-secondary-800/50 rounded-lg p-4 border border-primary-500/30"
            animate={{ 
              borderColor: referralCount >= 6 ? 'rgba(34, 197, 94, 0.5)' : 'rgba(59, 130, 246, 0.3)'
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <Users className="w-5 h-5 text-primary-400" />
                <span className="text-sm text-secondary-300">Referrals:</span>
              </div>
              <span className="text-xl font-bold text-white">{referralCount} / 6</span>
            </div>
            <div className="w-full bg-secondary-700 rounded-full h-2 mb-2">
              <motion.div 
                className="h-2 rounded-full bg-gradient-to-r from-primary-500 to-green-500"
                animate={{ width: `${(referralCount / 6) * 100}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
            <div className="flex items-center justify-between">
              <span className={`text-xs font-bold ${getSpeedColor()}`}>
                {getSpeedLabel()}
              </span>
              <span className="text-xs text-secondary-400">
                Speed: {miningSpeed.toFixed(1)}x
              </span>
            </div>
          </motion.div>

          {/* Progress Bar */}
          <div className="relative">
            <div className="w-full h-8 bg-secondary-800 rounded-lg overflow-hidden relative border-2 border-primary-500"
                 style={{ boxShadow: 'inset 0 0 5px rgba(0, 0, 0, 0.5), 0 0 15px rgba(0, 100, 255, 0.4)' }}>
              <motion.div
                className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded relative"
                style={{ 
                  width: `${progress}%`,
                  boxShadow: '0 0 20px rgba(0, 150, 255, 0.9)',
                }}
                animate={{ 
                  width: `${progress}%`,
                  boxShadow: referralCount >= 6 
                    ? '0 0 30px rgba(34, 197, 94, 0.9)' 
                    : '0 0 20px rgba(0, 150, 255, 0.9)'
                }}
                transition={{ duration: 0.3 }}
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                     style={{ mixBlendMode: 'overlay', opacity: 0.8 }}></div>
              </motion.div>
            </div>
            {referralCount >= 6 && (
              <motion.div
                className="absolute -top-1 -right-1"
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              >
                <Zap className="w-6 h-6 text-green-400" />
              </motion.div>
            )}
          </div>

          {/* Hash Rate */}
          <div>
            <span className="block text-sm text-secondary-400 mb-2">DIGIT HASH</span>
            <motion.span
              className={`text-6xl font-bold ${getSpeedColor()} ${isPulsing ? 'animate-pulse' : ''}`}
              style={{ 
                textShadow: isPulsing 
                  ? '0 0 30px rgba(0, 229, 255, 1.2)' 
                  : '0 0 25px rgba(0, 229, 255, 1)',
                letterSpacing: '1px'
              }}
              animate={isPulsing ? { scale: [1, 1.05, 1] } : {}}
              transition={{ duration: 0.5 }}
            >
              {hashRate.toFixed(2)} DH/s
            </motion.span>
          </div>

          {/* Stats Row */}
          <div className="flex justify-around px-4">
            <div className="text-center">
              <motion.div 
                className="text-3xl font-bold text-white mb-1"
                style={{ textShadow: '0 0 5px rgba(255, 255, 255, 0.5)' }}
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 1, repeat: Infinity }}
              >
                {blocksProcessed}
              </motion.div>
              <div className="text-xs text-secondary-400 uppercase tracking-wider">
                Blocks Processed
              </div>
            </div>
            
            <div className="text-center">
              <motion.div
                className={`text-3xl font-bold mb-1 ${
                  isMegaGlow ? 'text-yellow-400' : 'text-white'
                }`}
                style={{ 
                  textShadow: isMegaGlow 
                    ? '0 0 40px #ff0000' 
                    : '0 0 5px rgba(255, 255, 255, 0.5)',
                  transition: 'all 0.2s'
                }}
                animate={isMegaGlow ? { 
                  scale: [1, 1.1, 1, 1.1, 1, 1.1, 1],
                  opacity: [1, 0.8, 1, 0.8, 1, 0.8, 1]
                } : {}}
                transition={{ duration: 0.9 }}
              >
                {formatEarned()} USDTz
              </motion.div>
              <div className="text-xs text-secondary-400 uppercase tracking-wider">
                Earned
              </div>
            </div>
          </div>

          {/* Boost Button */}
          <motion.button
            whileHover={{ scale: 1.02, y: -2 }}
            whileTap={{ scale: 0.99 }}
            className="w-full py-5 text-xl font-bold uppercase text-white rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 transition-all duration-200"
            style={{ 
              boxShadow: '0 0 20px rgba(0, 150, 255, 0.9)',
            }}
          >
            <div className="flex items-center justify-center space-x-2">
              <TrendingUp className="w-6 h-6" />
              <span>BOOST HASH</span>
            </div>
          </motion.button>

          {/* Referral Progress Info */}
          {referralCount < 6 && (
            <div className="text-xs text-secondary-400 bg-secondary-800/30 rounded-lg p-3">
              💡 Invite {6 - referralCount} more {referralCount === 5 ? 'person' : 'people'} to reach maximum mining speed!
            </div>
          )}
        </div>
      </div>
    </>
  );
}
