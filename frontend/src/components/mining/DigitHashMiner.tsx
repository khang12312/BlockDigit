'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { miningService } from '@/lib/api/mining';
import Link from 'next/link';

interface DigitHashMinerProps {
  onBoostClick?: () => void;
}

export function DigitHashMiner({ onBoostClick }: DigitHashMinerProps) {
  const { user } = useAuth();
  const [hashRate, setHashRate] = useState(2.48);
  const [progress, setProgress] = useState(70);
  const [blocksProcessed, setBlocksProcessed] = useState(12);
  const [earnedAmount, setEarnedAmount] = useState(0.003);
  const [isPulsing, setIsPulsing] = useState(false);
  const [isMegaGlow, setIsMegaGlow] = useState(false);
  const [miningData, setMiningData] = useState<any>(null);
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number; delay: number }>>([]);
  const [isMiningActive, setIsMiningActive] = useState(true);
  const [earnedChange, setEarnedChange] = useState(0);
  
  const progressRef = useRef(progress);
  const earnedRef = useRef(earnedAmount);
  const blocksRef = useRef(blocksProcessed);
  const particleIdRef = useRef(0);

  // Fetch real mining data
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statusRes, packagesRes] = await Promise.all([
          miningService.getStatus(),
          miningService.getMyPackages()
        ]);

        const statusData = statusRes.data?.data || statusRes.data;
        const packagesData = packagesRes.data?.data || packagesRes.data || [];
        
        if (statusData) {
          setMiningData(statusData);
          setIsMiningActive(statusData.status === 'active');
          
          // Update hash rate from API
          if (statusData.hashRate) {
            setHashRate(parseFloat(statusData.hashRate));
          }
          
          // Update with real earnings data (smooth transition)
          const totalEarnings = statusData.totalEarnings || 
            packagesData.reduce((sum: number, pkg: any) => 
              sum + parseFloat(pkg.earned_usdtz?.toString() || '0'), 0);
          
          // Only update if there's a significant change to avoid constant flickering
          if (Math.abs(totalEarnings - earnedRef.current) > 0.0001) {
            setEarnedAmount(totalEarnings);
            earnedRef.current = totalEarnings;
          }
          
          // Calculate blocks processed based on days active and mining speed
          const totalBlocks = packagesData.reduce((sum: number, pkg: any) => {
            if (!pkg.started_at) return sum;
            const daysElapsed = Math.floor((new Date().getTime() - new Date(pkg.started_at).getTime()) / (1000 * 60 * 60 * 24));
            const miningSpeed = parseFloat(pkg.mining_speed || 1.0);
            // More blocks with higher mining speed
            return sum + Math.floor(daysElapsed * 10 * miningSpeed);
          }, 0);
          
          // Smooth block count updates
          if (Math.abs(totalBlocks - blocksRef.current) > 0) {
            setBlocksProcessed(totalBlocks || 12);
            blocksRef.current = totalBlocks || 12;
          }
          
          // Calculate average progress from all packages
          if (packagesData.length > 0) {
            const avgProgress = packagesData.reduce((sum: number, pkg: any) => 
              sum + parseFloat(pkg.progress?.toString() || '0'), 0) / packagesData.length;
            
            // Smooth progress updates
            if (Math.abs(avgProgress - progressRef.current) > 0.5) {
              setProgress(avgProgress);
              progressRef.current = avgProgress;
            }
          } else if (statusData.status === 'inactive') {
            // Reset to default if no active packages
            setProgress(0);
            progressRef.current = 0;
            setIsMiningActive(false);
          }
        }
      } catch (error) {
        console.error('Failed to fetch mining data:', error);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  // Update refs when state changes
  useEffect(() => {
    progressRef.current = progress;
    earnedRef.current = earnedAmount;
    blocksRef.current = blocksProcessed;
  }, [progress, earnedAmount, blocksProcessed]);

  // Update Hash Rate with pulsing effect (adds slight variation to real data)
  useEffect(() => {
    if (!miningData || miningData.status === 'inactive') {
      // If no active mining, show minimal activity
      setHashRate(0.1);
      return;
    }

    const updateHashRate = () => {
      const baseRate = miningData?.hashRate || 2.0;
      // Add small random variation (±0.5) to make it look dynamic
      const variation = (Math.random() - 0.5) * 0.5;
      const newRate = Math.max(0.1, baseRate + variation);
      setHashRate(parseFloat(newRate.toFixed(2)));
      setIsPulsing(true);
      setTimeout(() => setIsPulsing(false), 500);
    };

    const interval = setInterval(updateHashRate, 1500);
    return () => clearInterval(interval);
  }, [miningData]);

  // Generate mining particles for visual effect
  useEffect(() => {
    if (!isMiningActive) return;

    const generateParticle = () => {
      const newParticle = {
        id: particleIdRef.current++,
        x: Math.random() * 100,
        y: Math.random() * 100,
        delay: Math.random() * 0.5
      };
      setParticles(prev => [...prev.slice(-20), newParticle]); // Keep only last 20 particles
    };

    const interval = setInterval(generateParticle, 200);
    return () => clearInterval(interval);
  }, [isMiningActive]);

  // Update Stats (Blocks/Earned) with smooth animations
  const updateStats = (isMega: boolean) => {
    if (!isMiningActive) return;

    // Blocks always increase slightly
    const blockIncrement = Math.floor(Math.random() * 2) + 1;
    const newBlocks = blocksRef.current + blockIncrement;
    setBlocksProcessed(newBlocks);

    if (isMega) {
      // Mega-Earning: Add between 1000 and 2000 USDTz
      const megaAmount = Math.random() * 1000 + 1000;
      const newEarned = earnedRef.current + megaAmount;
      setEarnedAmount(newEarned);
      setEarnedChange(megaAmount);
      
      // Add dramatic CSS class for the "WOW" effect
      setIsMegaGlow(true);
      setTimeout(() => {
        setIsMegaGlow(false);
        setEarnedChange(0);
      }, 2000);
    } else {
      // Normal Earning - use real mining speed multiplier
      const referralCount = user?.totalReferrals?.level1 || 0;
      const speedMultiplier = referralCount >= 6 ? 10 : 
                             referralCount >= 5 ? 5 :
                             referralCount >= 4 ? 4 :
                             referralCount >= 3 ? 3 :
                             referralCount >= 2 ? 2 :
                             referralCount >= 1 ? 1.5 : 1;
      const normalAmount = Math.random() * 0.005 * speedMultiplier;
      const newEarned = earnedRef.current + normalAmount;
      setEarnedAmount(newEarned);
      setEarnedChange(normalAmount);
      
      // Clear change indicator after animation
      setTimeout(() => setEarnedChange(0), 1000);
    }
  };

  // Advanced Progress Bar Simulation: Fast, Slow, Forward, and Backward
  useEffect(() => {
    if (!isMiningActive) return;

    const simulateDynamicProgress = () => {
      // Determine if this is a "Burst" moment (e.g., 10% chance)
      const isBurst = Math.random() < 0.10;
      let change;

      if (isBurst) {
        // Burst: Strong forward movement and trigger mega-earnings
        change = Math.random() * 8 + 5; // Large change: 5% to 13%
        updateStats(true); // Trigger the mega-earnings 💰
      } else {
        // Normal/Random movement - more realistic mining fluctuations
        change = Math.random() * 10 - 4; // Range from -4 to +6
        updateStats(false); // Trigger normal earnings
      }

      // Apply the change
      let newProgress = progressRef.current + change;

      // Keep the progress bar within a reasonable boundary (e.g., 5% to 95%)
      if (newProgress > 95) newProgress = 95;
      if (newProgress < 5) newProgress = 5;

      setProgress(newProgress);

      // Faster interval during a burst, slower otherwise
      const nextInterval = isBurst ? 50 : 50 + Math.random() * 200;

      setTimeout(simulateDynamicProgress, nextInterval);
    };

    simulateDynamicProgress();
  }, [isMiningActive]);

  // Format earned amount
  const formatEarned = () => {
    if (earnedAmount > 100) {
      return earnedAmount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }
    return earnedAmount.toFixed(3);
  };

  const handleBoostClick = () => {
    if (onBoostClick) {
      onBoostClick();
    } else {
      // Default: navigate to referrals page
      window.location.href = '/referrals';
    }
  };

  return (
    <div className="w-full max-w-[450px] mx-auto min-h-screen flex flex-col items-center justify-start px-6 py-12"
         style={{
           background: 'linear-gradient(180deg, rgba(10, 15, 25, 1) 0%, rgba(10, 15, 25, 0.95) 100%)',
           fontFamily: "'Roboto', sans-serif"
         }}>
      <div className="w-full text-center space-y-12">
        {/* Title */}
        <div>
          <h1 className="text-[38px] font-bold tracking-[6px] mb-1 text-white"
              style={{ textShadow: '0 0 15px rgba(0, 170, 255, 0.7)' }}>
            DIGIT HASH
          </h1>
          <p className="text-[13px] font-light text-[#7a8a9e] mb-12 tracking-[1px]">
            THE CORE MINING ENGINE OF BLOCK DIGIT.
          </p>
        </div>

        {/* Progress Bar Area with Particles */}
        <div className="mb-16 relative">
          <div className="w-full h-[30px] bg-[#1e263a] rounded-[6px] overflow-hidden relative border-2 border-[#0056ff]"
               style={{ 
                 boxShadow: 'inset 0 0 5px rgba(0, 0, 0, 0.5), 0 0 15px rgba(0, 100, 255, 0.4)'
               }}>
            {/* Animated background particles */}
            <AnimatePresence>
              {particles.map((particle) => (
                <motion.div
                  key={particle.id}
                  className="absolute w-1 h-1 bg-cyan-400 rounded-full"
                  style={{
                    left: `${particle.x}%`,
                    top: `${particle.y}%`,
                    boxShadow: '0 0 4px rgba(0, 229, 255, 0.8)'
                  }}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{ 
                    opacity: [0, 1, 0],
                    scale: [0, 1, 0],
                    x: [0, Math.random() * 20 - 10],
                    y: [0, Math.random() * 20 - 10]
                  }}
                  transition={{ 
                    duration: 1.5,
                    delay: particle.delay,
                    ease: 'easeOut'
                  }}
                  exit={{ opacity: 0 }}
                />
              ))}
            </AnimatePresence>
            
            <motion.div
              className="h-full bg-gradient-to-r from-[#007bff] to-[#00d7ff] rounded-[4px] relative overflow-hidden"
              style={{
                width: `${progress}%`,
                boxShadow: '0 0 20px rgba(0, 150, 255, 0.9)',
                transition: 'width 0.3s ease-out'
              }}
              animate={{ 
                width: `${progress}%`,
                boxShadow: isMiningActive 
                  ? ['0 0 20px rgba(0, 150, 255, 0.9)', '0 0 30px rgba(0, 200, 255, 1.2)', '0 0 20px rgba(0, 150, 255, 0.9)']
                  : '0 0 10px rgba(0, 150, 255, 0.5)'
              }}
              transition={{ 
                width: { duration: 0.3 },
                boxShadow: { duration: 2, repeat: Infinity }
              }}
            >
              {/* Animated shine effect */}
              <motion.div
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent"
                style={{ 
                  mixBlendMode: 'overlay',
                  width: '50%',
                  left: '-50%'
                }}
                animate={{
                  left: isMiningActive ? ['-50%', '150%'] : '-50%'
                }}
                transition={{
                  left: {
                    duration: 2,
                    repeat: Infinity,
                    ease: 'linear'
                  }
                }}
              />
              
              {/* Pulsing glow effect */}
              {isMiningActive && (
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-[#00d7ff]/20 to-transparent"
                  animate={{
                    opacity: [0.3, 0.6, 0.3]
                  }}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    ease: 'easeInOut'
                  }}
                />
              )}
            </motion.div>
          </div>
        </div>

        {/* Hash Rate with animated counter */}
        <div className="mb-10 relative">
          <span className="block text-sm text-[#7a8a9e] mb-1">DIGIT HASH</span>
          <div className="relative inline-block">
            <motion.span
              className={`text-[56px] font-bold text-[#00e5ff] tracking-[1px] ${
                isPulsing ? 'pulsing' : ''
              }`}
              style={{ 
                textShadow: isPulsing 
                  ? '0 0 30px rgba(0, 229, 255, 1.2)' 
                  : isMiningActive
                  ? '0 0 25px rgba(0, 229, 255, 1)'
                  : '0 0 10px rgba(0, 229, 255, 0.5)',
                letterSpacing: '1px'
              }}
              animate={isPulsing ? { scale: [1, 1.05, 1] } : {}}
              transition={{ duration: 0.5 }}
            >
              {hashRate.toFixed(2)} DH/s
            </motion.span>
            
            {/* Animated hash rate indicator */}
            {isMiningActive && (
              <motion.div
                className="absolute -right-2 top-0 w-2 h-2 bg-cyan-400 rounded-full"
                style={{ boxShadow: '0 0 8px rgba(0, 229, 255, 1)' }}
                animate={{
                  opacity: [0.3, 1, 0.3],
                  scale: [0.8, 1.2, 0.8]
                }}
                transition={{
                  duration: 1,
                  repeat: Infinity,
                  ease: 'easeInOut'
                }}
              />
            )}
          </div>
        </div>

        {/* Stats Row */}
        <div className="flex justify-around mb-20 px-2">
          <div className="text-center leading-tight">
            <div className="text-2xl font-bold text-white mb-1"
                 style={{ textShadow: '0 0 5px rgba(255, 255, 255, 0.5)' }}>
              {blocksProcessed}
            </div>
            <div className="text-xs text-[#7a8a9e] uppercase tracking-wider">
              Blocks Processed
            </div>
          </div>
          
          <div className="text-center leading-tight relative">
            <motion.div
              className={`text-2xl font-bold mb-1 relative ${
                isMegaGlow ? 'text-[#ffcc00]' : 'text-white'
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
              
              {/* Show earning change indicator */}
              {earnedChange > 0 && (
                <motion.span
                  className="absolute -top-6 right-0 text-xs text-green-400 font-bold"
                  initial={{ opacity: 0, y: 0 }}
                  animate={{ opacity: [0, 1, 0], y: -20 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.5 }}
                >
                  +{earnedChange > 1 ? earnedChange.toFixed(2) : earnedChange.toFixed(4)}
                </motion.span>
              )}
            </motion.div>
            <div className="text-xs text-[#7a8a9e] uppercase tracking-wider">
              Earned
            </div>
            
            {/* Animated earning pulse */}
            {isMiningActive && earnedChange === 0 && (
              <motion.div
                className="absolute inset-0 border-2 border-green-400/30 rounded-lg"
                animate={{
                  opacity: [0, 0.3, 0],
                  scale: [1, 1.05, 1]
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: 'easeInOut'
                }}
              />
            )}
          </div>
        </div>

        {/* Boost Button */}
        <motion.button
          whileHover={{ scale: 1.02, y: -2 }}
          whileTap={{ scale: 0.99 }}
          onClick={handleBoostClick}
          className="w-full py-5 text-xl font-bold uppercase text-white rounded-[10px] border-none cursor-pointer transition-all duration-200"
          style={{
            background: 'linear-gradient(45deg, #0050ff, #0088ff)',
            boxShadow: '0 0 20px rgba(0, 150, 255, 0.9)'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'linear-gradient(45deg, #0060ff, #0099ff)';
            e.currentTarget.style.boxShadow = '0 0 30px rgba(0, 200, 255, 1.2)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'linear-gradient(45deg, #0050ff, #0088ff)';
            e.currentTarget.style.boxShadow = '0 0 20px rgba(0, 150, 255, 0.9)';
          }}
        >
          BOOST HASH
        </motion.button>
      </div>

      <style jsx>{`
        @keyframes pulse-glow {
          0% { text-shadow: 0 0 10px rgba(0, 229, 255, 0.5); }
          50% { text-shadow: 0 0 30px rgba(0, 229, 255, 1.2); }
          100% { text-shadow: 0 0 10px rgba(0, 229, 255, 0.5); }
        }
        @keyframes mining-pulse {
          0%, 100% { 
            box-shadow: 0 0 20px rgba(0, 150, 255, 0.9);
          }
          50% { 
            box-shadow: 0 0 35px rgba(0, 200, 255, 1.3);
          }
        }
        .pulsing {
          animation: pulse-glow 0.5s ease-in-out;
        }
      `}</style>
    </div>
  );
}
