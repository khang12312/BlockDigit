'use client';

import React from 'react';
import { useTheme } from '@/contexts/ThemeContext';
import { SunIcon, MoonIcon } from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export default function ThemeToggle({ 
  className = '', 
  showLabel = false, 
  size = 'md' 
}: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();

  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12'
  };

  const iconSizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {showLabel && (
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          {theme === 'light' ? 'Light' : 'Dark'}
        </span>
      )}
      
      <motion.button
        onClick={toggleTheme}
        className={`
          ${sizeClasses[size]}
          relative rounded-full border-2 border-gray-300 dark:border-gray-600
          bg-white dark:bg-gray-800
          hover:bg-gray-50 dark:hover:bg-gray-700
          focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2
          transition-all duration-200 ease-in-out
          flex items-center justify-center
        `}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
      >
        <motion.div
          initial={false}
          animate={{
            rotate: theme === 'light' ? 0 : 180,
            scale: theme === 'light' ? 1 : 0.8
          }}
          transition={{ duration: 0.3, ease: 'easeInOut' }}
          className="relative"
        >
          {theme === 'light' ? (
            <SunIcon 
              className={`${iconSizeClasses[size]} text-yellow-500`}
            />
          ) : (
            <MoonIcon 
              className={`${iconSizeClasses[size]} text-blue-400`}
            />
          )}
        </motion.div>
        
        {/* Glow effect */}
        <motion.div
          className={`
            absolute inset-0 rounded-full
            ${theme === 'light' 
              ? 'bg-yellow-400/20 shadow-yellow-400/50' 
              : 'bg-blue-400/20 shadow-blue-400/50'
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
    </div>
  );
}

// Alternative toggle switch style
export function ThemeToggleSwitch({ className = '' }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <SunIcon className="w-4 h-4 text-yellow-500" />
      
      <motion.button
        onClick={toggleTheme}
        className={`
          relative w-12 h-6 rounded-full border-2
          ${theme === 'light' 
            ? 'bg-gray-200 border-gray-300' 
            : 'bg-gray-700 border-gray-600'
          }
          focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2
          transition-colors duration-200
        `}
        whileTap={{ scale: 0.95 }}
      >
        <motion.div
          className={`
            absolute top-0.5 w-4 h-4 rounded-full
            ${theme === 'light' 
              ? 'bg-white shadow-md' 
              : 'bg-gray-900 shadow-lg'
            }
          `}
          animate={{
            x: theme === 'light' ? 2 : 22
          }}
          transition={{ duration: 0.2, ease: 'easeInOut' }}
        />
      </motion.button>
      
      <MoonIcon className="w-4 h-4 text-blue-400" />
    </div>
  );
}
