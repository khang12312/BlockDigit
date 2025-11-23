'use client';

import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { gsap } from 'gsap';
import Link from 'next/link';
import Image from 'next/image';
import { 
  ArrowRight, 
  Zap, 
  Shield,
  TrendingUp,
  Users,
  Wallet,
  Coins,
  Lock
} from 'lucide-react';

export function BlockDigitHero() {
  const heroRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Small delay to ensure DOM is ready
    const timer = setTimeout(() => {
      // Logo glow animation
      if (logoRef.current) {
        gsap.to(logoRef.current, {
          boxShadow: "0 0 80px rgba(59, 130, 246, 0.6), 0 0 120px rgba(59, 130, 246, 0.4)",
          duration: 2,
          repeat: -1,
          yoyo: true,
          ease: "power2.inOut"
        });
      }

      // Entrance animations
      const tl = gsap.timeline();
      
      tl.from(".logo-container", {
        scale: 0,
        opacity: 0,
        duration: 1.2,
        ease: "elastic.out(1, 0.5)"
      })
      .from(".brand-name", {
        y: 30,
        opacity: 0,
        duration: 0.8,
        ease: "power3.out"
      }, "-=0.4")
      .from(".tagline", {
        y: 20,
        opacity: 0,
        duration: 0.6,
        ease: "power3.out"
      }, "-=0.3")
      .from(".cta-button", {
        y: 20,
        opacity: 0,
        duration: 0.6,
        ease: "power3.out"
      }, "-=0.2")
      .from(".feature-card", {
        y: 30,
        opacity: 0,
        duration: 0.5,
        stagger: 0.1,
        ease: "power3.out"
      }, "-=0.3");
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  const features = [
    {
      icon: Wallet,
      title: "Multi-Chain Wallet",
      description: "Support for Ethereum, Polygon, BSC and more"
    },
    {
      icon: Zap,
      title: "Mining Rewards",
      description: "Earn up to 40,000 USDT through mining"
    },
    {
      icon: Users,
      title: "Referral System",
      description: "3-level referral network with instant rewards"
    },
    {
      icon: Shield,
      title: "Secure & KYC",
      description: "Bank-grade security with KYC verification"
    }
  ];

  const stats = [
    { value: "100K+", label: "Active Users" },
    { value: "$50M+", label: "Total Volume" },
    { value: "40K", label: "Max Rewards" },
    { value: "99.9%", label: "Uptime" }
  ];

  return (
    <div ref={heroRef} className="relative min-h-screen bg-black overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0">
        {/* Grid Pattern */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.03)_1px,transparent_1px)] bg-[size:50px_50px]"></div>
        
        {/* Gradient Orbs */}
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-600/20 rounded-full blur-[120px] animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/20 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '1s' }}></div>
        
        {/* Radial Gradient */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,black_100%)]"></div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 container mx-auto px-6 pt-32 pb-20">
        <div className="max-w-5xl mx-auto text-center">
          
          {/* Logo Container */}
          <motion.div
            initial={{ scale: 1, opacity: 1 }}
            className="logo-container flex justify-center mb-12"
          >
            <div 
              ref={logoRef}
              className="relative w-64 h-64 rounded-full bg-gradient-to-br from-gray-900 to-black border-4 border-gray-800 flex items-center justify-center shadow-2xl"
              style={{
                boxShadow: "0 0 60px rgba(59, 130, 246, 0.4), 0 0 100px rgba(59, 130, 246, 0.2)"
              }}
            >
              {/* Hexagon Logo */}
              <div className="relative w-40 h-40">
                <svg viewBox="0 0 200 200" className="w-full h-full">
                  {/* Outer Hexagon */}
                  <polygon
                    points="100,10 180,55 180,145 100,190 20,145 20,55"
                    fill="none"
                    stroke="url(#blueGradient)"
                    strokeWidth="4"
                    className="animate-pulse"
                  />
                  {/* Inner Hexagon */}
                  <polygon
                    points="100,30 160,65 160,135 100,170 40,135 40,65"
                    fill="url(#blueGradient)"
                    opacity="0.2"
                  />
                  {/* B Letter */}
                  <text
                    x="100"
                    y="125"
                    fontSize="80"
                    fontWeight="bold"
                    fill="white"
                    textAnchor="middle"
                    fontFamily="Arial, sans-serif"
                  >
                    B
                  </text>
                  
                  {/* Gradient Definition */}
                  <defs>
                    <linearGradient id="blueGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#3b82f6" />
                      <stop offset="100%" stopColor="#1d4ed8" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>

              {/* Rotating Ring */}
              <div className="absolute inset-0 rounded-full border-2 border-blue-500/30 animate-spin" style={{ animationDuration: '20s' }}></div>
            </div>
          </motion.div>

          {/* Brand Name */}
          <motion.div
            initial={{ y: 0, opacity: 1 }}
            className="brand-name mb-6"
          >
            <h1 className="text-7xl lg:text-8xl font-bold mb-4">
              <span className="text-white">BLOCK </span>
              <span className="text-white">DIGIT</span>
            </h1>
            <div className="h-1 w-64 mx-auto bg-gradient-to-r from-transparent via-blue-500 to-transparent"></div>
          </motion.div>

          {/* Tagline */}
          <motion.div
            initial={{ y: 0, opacity: 1 }}
            className="tagline mb-12"
          >
            <p className="text-2xl lg:text-3xl text-blue-400 font-semibold tracking-wider">
              POWER YOUR DIGITAL BLOCK
            </p>
            <p className="text-lg text-gray-400 mt-4 max-w-2xl mx-auto">
              Experience the Future of Blockchain Technology
            </p>
          </motion.div>

          {/* CTA Button */}
          <motion.div
            initial={{ y: 0, opacity: 1 }}
            className="cta-button mb-20"
          >
            <Link href="/auth/register">
              <motion.button
                whileHover={{ 
                  scale: 1.05,
                  boxShadow: "0 0 40px rgba(234, 179, 8, 0.6)"
                }}
                whileTap={{ scale: 0.95 }}
                className="group relative px-12 py-5 bg-gradient-to-r from-yellow-500 to-yellow-600 text-black rounded-full font-bold text-xl flex items-center space-x-3 mx-auto hover:from-yellow-400 hover:to-yellow-500 transition-all duration-300 shadow-2xl"
                style={{
                  boxShadow: "0 0 30px rgba(234, 179, 8, 0.4)"
                }}
              >
                <span className="w-3 h-3 bg-yellow-300 rounded-full animate-pulse"></span>
                <span>Whitelist Register</span>
                <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
              </motion.button>
            </Link>
          </motion.div>

          {/* Features Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ y: 0, opacity: 1 }}
                whileHover={{ y: -5, scale: 1.02 }}
                className="feature-card bg-gradient-to-br from-gray-900 to-black border border-gray-800 rounded-2xl p-6 hover:border-blue-500/50 transition-all duration-300"
              >
                <div className="w-14 h-14 bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl flex items-center justify-center mb-4 mx-auto">
                  <feature.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-white font-bold text-lg mb-2">{feature.title}</h3>
                <p className="text-gray-400 text-sm">{feature.description}</p>
              </motion.div>
            ))}
          </div>

          {/* Stats */}
          <motion.div
            initial={{ y: 0, opacity: 1 }}
            className="grid grid-cols-2 lg:grid-cols-4 gap-8 max-w-4xl mx-auto"
          >
            {stats.map((stat, index) => (
              <div
                key={stat.label}
                className="bg-gradient-to-br from-gray-900/50 to-black/50 backdrop-blur-sm rounded-xl p-6 border border-gray-800"
              >
                <div className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-blue-600 bg-clip-text text-transparent mb-2">
                  {stat.value}
                </div>
                <div className="text-gray-400 text-sm">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </div>

      {/* Bottom Fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black to-transparent"></div>
    </div>
  );
}
