'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Smartphone, Tablet, Monitor } from 'lucide-react';

interface MobileOptimizedProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function MobileOptimized({ children, fallback }: MobileOptimizedProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [deviceType, setDeviceType] = useState<'mobile' | 'tablet' | 'desktop'>('desktop');

  useEffect(() => {
    const checkDevice = () => {
      const width = window.innerWidth;
      if (width < 768) {
        setIsMobile(true);
        setDeviceType('mobile');
      } else if (width < 1024) {
        setIsMobile(false);
        setDeviceType('tablet');
      } else {
        setIsMobile(false);
        setDeviceType('desktop');
      }
    };

    checkDevice();
    window.addEventListener('resize', checkDevice);
    return () => window.removeEventListener('resize', checkDevice);
  }, []);

  if (isMobile && fallback) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="mobile-fallback"
      >
        {fallback}
      </motion.div>
    );
  }

  return (
    <div className={`responsive-container ${deviceType}`}>
      {children}
    </div>
  );
}

export function MobileFallback() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center p-6">
      <div className="text-center max-w-md">
        <div className="mb-8">
          <Smartphone className="w-16 h-16 text-blue-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-4">
            3D Experience Optimized for Desktop
          </h2>
          <p className="text-gray-300 leading-relaxed">
            For the best 3D cryptocurrency experience, please use a desktop or tablet device. 
            The interactive 3D features require WebGL support and work best on larger screens.
          </p>
        </div>

        <div className="space-y-4">
          <div className="bg-gray-800/50 backdrop-blur-sm rounded-lg p-4 border border-gray-700">
            <h3 className="text-white font-semibold mb-2">What you're missing:</h3>
            <ul className="text-gray-300 text-sm space-y-1 text-left">
              <li>• Interactive 3D coin models</li>
              <li>• Real-time blockchain visualization</li>
              <li>• Immersive market analytics</li>
              <li>• Smooth GSAP animations</li>
            </ul>
          </div>

          <div className="flex items-center justify-center space-x-4 text-gray-400 text-sm">
            <div className="flex items-center space-x-2">
              <Tablet className="w-4 h-4" />
              <span>Tablet</span>
            </div>
            <div className="flex items-center space-x-2">
              <Monitor className="w-4 h-4" />
              <span>Desktop</span>
            </div>
          </div>
        </div>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => window.location.reload()}
          className="mt-6 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors"
        >
          Refresh Page
        </motion.button>
      </div>
    </div>
  );
}
