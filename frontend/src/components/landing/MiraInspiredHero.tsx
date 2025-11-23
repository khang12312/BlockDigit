'use client';

import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { gsap } from 'gsap';
import Link from 'next/link';
import { 
  ArrowRight, 
  Download, 
  FileText, 
  Users, 
  TrendingUp,
  Coins,
  Shield,
  Globe,
  Zap,
  Star,
  Play,
  ChevronDown
} from 'lucide-react';

export function MiraInspiredHero() {
  const [activeTab, setActiveTab] = useState(0);
  const heroRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // GSAP entrance animations
    const tl = gsap.timeline();
    
    tl.from(".hero-badge", {
      y: -30,
      opacity: 0,
      duration: 0.8,
      ease: "power3.out"
    })
    .from(".hero-title", {
      y: 50,
      opacity: 0,
      duration: 1,
      ease: "power3.out"
    }, "-=0.4")
    .from(".hero-subtitle", {
      y: 30,
      opacity: 0,
      duration: 0.8,
      ease: "power3.out"
    }, "-=0.6")
    .from(".hero-buttons", {
      y: 30,
      opacity: 0,
      duration: 0.8,
      ease: "power3.out"
    }, "-=0.4")
    .from(".hero-stats", {
      y: 20,
      opacity: 0,
      duration: 0.6,
      stagger: 0.1,
      ease: "power3.out"
    }, "-=0.2");

    // Floating animation for stats
    if (statsRef.current) {
      gsap.to(statsRef.current.children, {
        y: "random(-10, 10)",
        duration: "random(2, 4)",
        repeat: -1,
        yoyo: true,
        ease: "power2.inOut",
        stagger: 0.2
      });
    }
  }, []);

  const features = [
    {
      icon: Globe,
      title: "RWA Tokenization",
      description: "Transform real-world assets into blockchain tokens",
      color: "from-blue-500 to-cyan-500"
    },
    {
      icon: Users,
      title: "Community Revenue",
      description: "Earn dividends through community participation",
      color: "from-purple-500 to-pink-500"
    },
    {
      icon: Zap,
      title: "3D Visualization",
      description: "Experience crypto in immersive 3D environment",
      color: "from-green-500 to-teal-500"
    },
    {
      icon: Shield,
      title: "Secure Blockchain",
      description: "PoSA-based security with smart contracts",
      color: "from-orange-500 to-red-500"
    }
  ];

  const stats = [
    { label: "Active Users", value: "100K+", icon: Users },
    { label: "Tokenized Assets", value: "$50M+", icon: Coins },
    { label: "Revenue Shared", value: "$2M+", icon: TrendingUp },
    { label: "Network Nodes", value: "1,000+", icon: Globe }
  ];

  return (
    <div ref={heroRef} className="relative min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10"></div>
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gradient-radial from-cyan-500/5 to-transparent rounded-full"></div>
      </div>

      {/* Navigation */}
      <nav className="relative z-20 p-6">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <Coins className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold text-white">Block Digit</span>
          </div>
          
          <div className="hidden md:flex items-center space-x-8">
            <Link href="/dashboard/3d" className="text-gray-300 hover:text-white transition-colors">3D Dashboard</Link>
            <Link href="#tokenization" className="text-gray-300 hover:text-white transition-colors">Tokenization</Link>
            <Link href="#community" className="text-gray-300 hover:text-white transition-colors">Community</Link>
            <Link href="#explorer" className="text-gray-300 hover:text-white transition-colors">Explorer</Link>
            <button className="px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all">
              Whitelist Register
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="relative z-10 container mx-auto px-6 pt-20 pb-32">
        <div className="max-w-6xl mx-auto text-center">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="hero-badge inline-flex items-center space-x-2 bg-gradient-to-r from-blue-500/20 to-purple-500/20 backdrop-blur-sm border border-blue-500/30 rounded-full px-6 py-3 mb-8"
          >
            <Star className="w-4 h-4 text-yellow-400" />
            <span className="text-blue-300 font-semibold">Next Generation Blockchain Technology</span>
            <Star className="w-4 h-4 text-yellow-400" />
          </motion.div>

          {/* Main Title */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="hero-title mb-8"
          >
            <h1 className="text-6xl lg:text-8xl font-bold text-white mb-6 leading-tight">
              Experience the
              <span className="block bg-gradient-to-r from-blue-400 via-purple-500 to-pink-500 bg-clip-text text-transparent">
                Future of Crypto
              </span>
              <span className="block text-5xl lg:text-6xl">in 3D Reality</span>
            </h1>
          </motion.div>

          {/* Subtitle */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="hero-subtitle mb-12"
          >
            <p className="text-xl lg:text-2xl text-gray-300 max-w-4xl mx-auto leading-relaxed">
              Transform real-world companies into tokenized assets with our revolutionary 3D interface. 
              Join the community, earn dividends, and experience blockchain technology like never before.
            </p>
          </motion.div>

          {/* Action Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="hero-buttons flex flex-col sm:flex-row gap-6 justify-center items-center mb-16"
          >
            <Link href="/dashboard/3d">
              <motion.button
                whileHover={{ scale: 1.05, boxShadow: "0 25px 50px rgba(59, 130, 246, 0.4)" }}
                whileTap={{ scale: 0.95 }}
                className="group px-10 py-5 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-bold text-lg flex items-center space-x-3 hover:from-blue-700 hover:to-purple-700 transition-all duration-300 shadow-2xl"
              >
                <Zap className="w-6 h-6" />
                <span>Launch 3D Experience</span>
                <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
              </motion.button>
            </Link>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="group px-10 py-5 bg-gray-800/50 backdrop-blur-sm border-2 border-gray-600 text-white rounded-xl font-bold text-lg flex items-center space-x-3 hover:bg-gray-700/50 hover:border-gray-500 transition-all duration-300"
            >
              <Download className="w-6 h-6" />
              <span>Download App</span>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="group px-10 py-5 bg-transparent border-2 border-purple-500 text-purple-400 rounded-xl font-bold text-lg flex items-center space-x-3 hover:bg-purple-500/10 transition-all duration-300"
            >
              <FileText className="w-6 h-6" />
              <span>Whitepaper</span>
            </motion.button>
          </motion.div>

          {/* Features Grid */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-20"
          >
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 + index * 0.1 }}
                whileHover={{ y: -5 }}
                className="bg-gray-800/30 backdrop-blur-sm rounded-2xl p-6 border border-gray-700/50 hover:border-gray-600/50 transition-all duration-300"
              >
                <div className={`w-12 h-12 bg-gradient-to-br ${feature.color} rounded-xl flex items-center justify-center mb-4`}>
                  <feature.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-white font-bold text-lg mb-2">{feature.title}</h3>
                <p className="text-gray-400 text-sm leading-relaxed">{feature.description}</p>
              </motion.div>
            ))}
          </motion.div>

          {/* Stats Section */}
          <motion.div
            ref={statsRef}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1 }}
            className="grid grid-cols-2 lg:grid-cols-4 gap-8"
          >
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 1 + index * 0.1 }}
                className="hero-stats bg-gradient-to-br from-gray-800/50 to-gray-900/50 backdrop-blur-sm rounded-2xl p-6 border border-gray-700/50"
              >
                <div className="flex items-center justify-center mb-3">
                  <stat.icon className="w-8 h-8 text-blue-400" />
                </div>
                <div className="text-3xl font-bold text-white mb-1">{stat.value}</div>
                <div className="text-gray-400 text-sm">{stat.label}</div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <motion.div
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
        className="absolute bottom-8 left-1/2 transform -translate-x-1/2 text-gray-400"
      >
        <ChevronDown className="w-6 h-6" />
      </motion.div>
    </div>
  );
}
