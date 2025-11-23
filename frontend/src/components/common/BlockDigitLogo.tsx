'use client';

import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';

// Hexagon B Logo Component
function HexagonBLogo({ size = 40 }: { size?: number }) {
  const viewBoxSize = 200;
  const center = viewBoxSize / 2;
  
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      className="block"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* Blue gradient for hexagon */}
        <linearGradient id="hexagonGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0EA5E9" stopOpacity="1" />
          <stop offset="50%" stopColor="#3B82F6" stopOpacity="1" />
          <stop offset="100%" stopColor="#2563EB" stopOpacity="1" />
        </linearGradient>
        
        {/* Inner glow gradient */}
        <radialGradient id="innerGlow" cx="50%" cy="50%">
          <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.1" />
        </radialGradient>
        
        {/* B letter gradient */}
        <linearGradient id="letterGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="50%" stopColor="#E0E7FF" stopOpacity="1" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
        </linearGradient>
        
        {/* 3D shadow effect */}
        <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="3" />
          <feOffset dx="2" dy="2" result="offsetblur" />
          <feComponentTransfer>
            <feFuncA type="linear" slope="0.3" />
          </feComponentTransfer>
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      
      {/* Outer hexagon with gradient border */}
      <polygon
        points={`${center},20 170,55 170,145 ${center},180 30,145 30,55`}
        fill="none"
        stroke="url(#hexagonGradient)"
        strokeWidth="6"
        filter="url(#shadow)"
      />
      
      {/* Inner hexagon fill with glow */}
      <polygon
        points={`${center},35 155,65 155,135 ${center},165 45,135 45,65`}
        fill="url(#hexagonGradient)"
        opacity="0.3"
      />
      
      {/* Inner glow effect */}
      <polygon
        points={`${center},35 155,65 155,135 ${center},165 45,135 45,65`}
        fill="url(#innerGlow)"
      />
      
      {/* B Letter with 3D effect */}
      <g transform={`translate(${center}, ${center + 20})`}>
        {/* B letter shadow */}
        <text
          x="2"
          y="2"
          fontSize="80"
          fontWeight="900"
          fill="#1E40AF"
          fillOpacity="0.3"
          textAnchor="middle"
          fontFamily="Arial, sans-serif"
          dominantBaseline="middle"
        >
          B
        </text>
        
        {/* B letter main */}
        <text
          x="0"
          y="0"
          fontSize="80"
          fontWeight="900"
          fill="url(#letterGradient)"
          textAnchor="middle"
          fontFamily="Arial, sans-serif"
          dominantBaseline="middle"
          filter="url(#shadow)"
        >
          B
        </text>
      </g>
    </svg>
  );
}

interface BlockDigitLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  showTagline?: boolean;
  href?: string;
  className?: string;
  variant?: 'default' | 'compact' | 'full';
}

const sizeMap = {
  sm: { logo: 40, text: 'text-sm', tagline: 'text-xs', gap: 'gap-2' },
  md: { logo: 56, text: 'text-base', tagline: 'text-xs', gap: 'gap-3' },
  lg: { logo: 80, text: 'text-xl', tagline: 'text-sm', gap: 'gap-4' },
  xl: { logo: 120, text: 'text-2xl', tagline: 'text-base', gap: 'gap-5' },
};

export function BlockDigitLogo({
  size = 'md',
  showText = true,
  showTagline = false,
  href = '/',
  className = '',
  variant = 'default',
}: BlockDigitLogoProps) {
  const sizes = sizeMap[size];
  const LogoWrapper = href ? Link : 'div';

  if (variant === 'compact') {
    return (
      <LogoWrapper
        href={href as string}
        className={`flex items-center ${sizes.gap} group ${className}`}
      >
        <motion.div
          whileHover={{ scale: 1.1, rotate: 5 }}
          whileTap={{ scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 400, damping: 17 }}
          className="relative"
        >
          {/* Glow effect */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] rounded-xl blur-md opacity-0 group-hover:opacity-50 transition-opacity duration-300 -z-10" />
          
          {/* Logo container with border glow */}
          <div className="relative rounded-xl p-1.5 bg-gradient-to-br from-[#0EA5E9]/20 to-[#3B82F6]/20 border border-[#0EA5E9]/30 group-hover:border-[#0EA5E9]/60 transition-all duration-300">
            <div className="relative rounded-lg overflow-hidden bg-transparent flex items-center justify-center">
              <HexagonBLogo size={sizes.logo} />
              {/* Shine overlay on hover */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 z-20" />
            </div>
          </div>
        </motion.div>
        {showText && (
          <div className="flex flex-col">
            <span className={`font-bold bg-gradient-to-r from-white via-gray-100 to-white bg-clip-text text-transparent group-hover:from-[#0EA5E9] group-hover:via-[#3B82F6] group-hover:to-[#0EA5E9] transition-all duration-300 ${sizes.text}`}>
              BlockDigit
            </span>
            {showTagline && (
              <span className={`text-gray-400 group-hover:text-[#0EA5E9]/80 transition-colors -mt-1 ${sizes.tagline} tracking-wider`}>
                POWER YOUR DIGITAL BLOCK
              </span>
            )}
          </div>
        )}
      </LogoWrapper>
    );
  }

  if (variant === 'full') {
    return (
      <LogoWrapper
        href={href as string}
        className={`flex items-center ${sizes.gap} group ${className}`}
      >
        <motion.div
          whileHover={{ scale: 1.05, rotate: 2 }}
          whileTap={{ scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 400, damping: 17 }}
          className="relative"
        >
          {/* Outer glow ring */}
          <div className="absolute -inset-2 bg-gradient-to-r from-[#0EA5E9] via-[#3B82F6] to-[#0EA5E9] rounded-2xl blur-xl opacity-0 group-hover:opacity-40 transition-opacity duration-500 animate-pulse-slow" />
          
          {/* Middle glow */}
          <div className="absolute -inset-1 bg-gradient-to-br from-[#0EA5E9]/30 to-[#3B82F6]/30 rounded-xl blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          
          {/* Logo container with enhanced border */}
          <div className="relative rounded-xl p-2 bg-gradient-to-br from-[#0EA5E9]/20 via-[#3B82F6]/20 to-[#0EA5E9]/20 border-2 border-[#0EA5E9]/40 group-hover:border-[#0EA5E9]/80 transition-all duration-300 shadow-lg shadow-[#0EA5E9]/20 group-hover:shadow-[#0EA5E9]/40">
            <div className="relative rounded-lg overflow-visible bg-transparent flex items-center justify-center">
              <HexagonBLogo size={sizes.logo * 1.5} />
              {/* Animated shine effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out z-20" />
            </div>
          </div>
        </motion.div>
        <div className="flex flex-col">
          <div className="flex flex-col">
            <motion.span 
              className={`font-extrabold bg-gradient-to-r from-white via-gray-200 to-white bg-clip-text text-transparent group-hover:from-[#0EA5E9] group-hover:via-[#3B82F6] group-hover:to-[#0EA5E9] transition-all duration-500 ${sizes.text} tracking-tight`}
              whileHover={{ y: -2 }}
            >
              BLOCK
            </motion.span>
            <motion.span 
              className={`font-extrabold bg-gradient-to-r from-white via-gray-200 to-white bg-clip-text text-transparent group-hover:from-[#0EA5E9] group-hover:via-[#3B82F6] group-hover:to-[#0EA5E9] transition-all duration-500 ${sizes.text} -mt-1 tracking-tight`}
              whileHover={{ y: -2 }}
            >
              DIGIT
            </motion.span>
          </div>
          {showTagline && (
            <motion.span 
              className={`bg-gradient-to-r from-[#0EA5E9] via-[#3B82F6] to-[#0EA5E9] bg-clip-text text-transparent -mt-1 ${sizes.tagline} tracking-wider font-semibold`}
              animate={{ 
                backgroundPosition: ['0%', '100%', '0%'],
              }}
              transition={{ 
                duration: 3, 
                repeat: Infinity, 
                ease: 'linear' 
              }}
              style={{
                backgroundSize: '200% auto',
              }}
            >
              POWER YOUR DIGITAL BLOCK
            </motion.span>
          )}
        </div>
      </LogoWrapper>
    );
  }

  // Default variant
  return (
    <LogoWrapper
      href={href as string}
      className={`flex items-center ${sizes.gap} group ${className}`}
    >
      <motion.div
        whileHover={{ scale: 1.1, rotate: 5 }}
        whileTap={{ scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 400, damping: 17 }}
        className="relative"
      >
        {/* Glow effect on hover */}
        <div className="absolute -inset-1 bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] rounded-xl blur-lg opacity-0 group-hover:opacity-50 transition-opacity duration-300 -z-10" />
        
        {/* Logo container with border */}
        <div className="relative rounded-xl p-1.5 bg-gradient-to-br from-[#0EA5E9]/15 to-[#3B82F6]/15 border border-[#0EA5E9]/30 group-hover:border-[#0EA5E9]/60 transition-all duration-300 shadow-md group-hover:shadow-lg group-hover:shadow-[#0EA5E9]/30">
          <div className="relative rounded-lg overflow-visible bg-transparent flex items-center justify-center">
            <HexagonBLogo size={sizes.logo} />
            {/* Shine overlay */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out z-20" />
          </div>
        </div>
      </motion.div>
      {showText && (
        <div className="flex flex-col">
          <motion.span 
            className={`font-bold bg-gradient-to-r from-white via-gray-100 to-white bg-clip-text text-transparent group-hover:from-[#0EA5E9] group-hover:via-[#3B82F6] group-hover:to-[#0EA5E9] transition-all duration-500 ${sizes.text}`}
            whileHover={{ y: -1 }}
          >
            BlockDigit
          </motion.span>
          {showTagline && (
            <motion.span 
              className={`bg-gradient-to-r from-[#0EA5E9] via-[#3B82F6] to-[#0EA5E9] bg-clip-text text-transparent -mt-1 ${sizes.tagline} tracking-wider font-semibold`}
              animate={{ 
                backgroundPosition: ['0%', '100%', '0%'],
              }}
              transition={{ 
                duration: 3, 
                repeat: Infinity, 
                ease: 'linear' 
              }}
              style={{
                backgroundSize: '200% auto',
              }}
            >
              POWER YOUR DIGITAL BLOCK
            </motion.span>
          )}
        </div>
      )}
    </LogoWrapper>
  );
}

