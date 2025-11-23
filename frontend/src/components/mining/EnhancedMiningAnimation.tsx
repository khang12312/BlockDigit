'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface EnhancedMiningAnimationProps {
  referralCount: number;
  isActive: boolean;
  onMilestoneReached?: () => void;
}

export default function EnhancedMiningAnimation({
  referralCount,
  isActive,
  onMilestoneReached
}: EnhancedMiningAnimationProps) {
  const [showCongrats, setShowCongrats] = useState(false);
  const [hasShownCongrats, setHasShownCongrats] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();

  // Calculate animation speed based on referrals
  const getAnimationSpeed = () => {
    if (!isActive || referralCount === 0) return 0;
    
    const speedMap: { [key: number]: number } = {
      1: 1,    // Baseline speed
      2: 1.5,  // 50% faster
      3: 2,    // 2x faster
      4: 3,    // 3x faster
      5: 4,    // 4x faster
      6: 6     // 6x faster (rapid)
    };

    return speedMap[Math.min(referralCount, 6)] || 0;
  };

  const speed = getAnimationSpeed();

  // Show congratulations when reaching 6 referrals
  useEffect(() => {
    if (referralCount >= 6 && !hasShownCongrats) {
      setShowCongrats(true);
      setHasShownCongrats(true);
      onMilestoneReached?.();
      
      // Auto-hide after 10 seconds
      setTimeout(() => {
        setShowCongrats(false);
      }, 10000);
    }
  }, [referralCount, hasShownCongrats, onMilestoneReached]);

  // Canvas animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      color: string;
    }> = [];

    // Create particles
    for (let i = 0; i < 50; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * speed,
        vy: (Math.random() - 0.5) * speed,
        size: Math.random() * 3 + 1,
        color: `hsl(${Math.random() * 60 + 200}, 70%, 60%)`
      });
    }

    const animate = () => {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      particles.forEach((particle) => {
        // Update position
        particle.x += particle.vx * speed;
        particle.y += particle.vy * speed;

        // Bounce off edges
        if (particle.x < 0 || particle.x > canvas.width) particle.vx *= -1;
        if (particle.y < 0 || particle.y > canvas.height) particle.vy *= -1;

        // Draw particle
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fillStyle = particle.color;
        ctx.fill();

        // Draw glow
        ctx.shadowBlur = 10;
        ctx.shadowColor = particle.color;
      });

      animationRef.current = requestAnimationFrame(animate);
    };

    if (isActive && speed > 0) {
      animate();
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [speed, isActive]);

  return (
    <div className="relative w-full h-full">
      {/* Canvas Animation */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full rounded-lg"
        style={{ background: 'linear-gradient(135deg, #1e3a8a 0%, #312e81 100%)' }}
      />

      {/* Mining Status Overlay */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <motion.div
          animate={{
            scale: [1, 1.1, 1],
            rotate: [0, 360]
          }}
          transition={{
            duration: 2 / (speed || 1),
            repeat: Infinity,
            ease: "linear"
          }}
          className="mb-4"
        >
          <div className="w-20 h-20 bg-gradient-to-br from-blue-400 to-purple-600 rounded-full flex items-center justify-center shadow-lg">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
        </motion.div>

        <div className="text-center text-white">
          <p className="text-2xl font-bold mb-2">
            {isActive ? (
              referralCount === 0 ? 'Waiting to Start' : 'Mining Active'
            ) : (
              'Mining Paused'
            )}
          </p>
          <p className="text-sm text-blue-200">
            Referrals: {referralCount} / 6
          </p>
          {speed > 0 && (
            <p className="text-xs text-blue-300 mt-1">
              Speed: {speed}x {referralCount >= 6 && '⚡ RAPID'}
            </p>
          )}
        </div>

        {/* Speed Indicator Bars */}
        <div className="mt-6 flex gap-1">
          {[1, 2, 3, 4, 5, 6].map((level) => (
            <motion.div
              key={level}
              className={`w-2 h-8 rounded-full ${
                referralCount >= level
                  ? 'bg-gradient-to-t from-green-400 to-green-600'
                  : 'bg-gray-600'
              }`}
              animate={
                referralCount >= level
                  ? {
                      opacity: [0.5, 1, 0.5],
                      scale: [1, 1.1, 1]
                    }
                  : {}
              }
              transition={{
                duration: 1 / (speed || 1),
                repeat: Infinity
              }}
            />
          ))}
        </div>
      </div>

      {/* Congratulations Modal */}
      <AnimatePresence>
        {showCongrats && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-sm rounded-lg z-50 p-6"
          >
            <div className="bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl p-8 max-w-md text-center shadow-2xl">
              <motion.div
                animate={{
                  rotate: [0, 360],
                  scale: [1, 1.2, 1]
                }}
                transition={{
                  duration: 0.5,
                  repeat: 3
                }}
                className="mb-4"
              >
                <div className="text-6xl">🎉</div>
              </motion.div>

              <h2 className="text-3xl font-bold text-white mb-4">
                Congratulations!
              </h2>

              <p className="text-white text-lg mb-6">
                Your mining has started generating rewards!
              </p>

              <div className="bg-white/20 rounded-lg p-4 mb-6 backdrop-blur-sm">
                <p className="text-white text-sm mb-3">
                  Please ensure your <span className="font-bold">USDT.z wallet address</span> is correct.
                </p>
                <p className="text-yellow-200 text-xs">
                  ⚠️ Any mistakes involving wallet addresses are not the responsibility of BlockDigit.
                </p>
              </div>

              <button
                onClick={() => setShowCongrats(false)}
                className="bg-white text-green-600 px-6 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
              >
                Got it!
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
