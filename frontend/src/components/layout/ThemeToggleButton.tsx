'use client';

import { useTheme } from '@/contexts/ThemeContext';
import { Sun, Moon } from 'lucide-react';
import { motion } from 'framer-motion';

export function ThemeToggleButton() {
  const { theme, toggleTheme } = useTheme();

  const handleToggle = () => {
    toggleTheme();
  };

  return (
    <motion.button
      onClick={handleToggle}
      className="fixed top-4 left-4 z-50 w-12 h-12 rounded-full bg-gray-100/90 dark:bg-white/5 backdrop-blur-xl border border-gray-300 dark:border-white/10 hover:bg-gray-200 dark:hover:bg-white/10 transition-all duration-200 flex items-center justify-center shadow-lg hover:shadow-xl group"
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
    >
      <motion.div
        initial={false}
        animate={{
          rotate: theme === 'light' ? 0 : 360,
          scale: theme === 'light' ? 1 : 0.9
        }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="relative"
      >
        {theme === 'light' ? (
          <Sun 
            className="w-5 h-5 text-yellow-500 group-hover:text-yellow-400 transition-colors" 
          />
        ) : (
          <Moon 
            className="w-5 h-5 text-blue-400 group-hover:text-blue-300 transition-colors" 
          />
        )}
      </motion.div>
      
      {/* Glow effect */}
      <motion.div
        className={`
          absolute inset-0 rounded-full pointer-events-none
          ${theme === 'light' 
            ? 'bg-yellow-400/20' 
            : 'bg-blue-400/20'
          }
        `}
        animate={{
          opacity: [0, 0.5, 0],
          scale: [0.8, 1.2, 0.8]
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: 'easeInOut'
        }}
      />
    </motion.button>
  );
}

