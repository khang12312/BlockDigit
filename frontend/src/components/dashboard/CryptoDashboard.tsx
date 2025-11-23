'use client';

import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { gsap } from 'gsap';
import { CryptoScene } from '../3d/CryptoScene';
import { CoinDetails } from './CoinDetails';
import { BlockchainStats } from './BlockchainStats';
import { CoinPrice, mockCoinPrices } from '@/lib/blockchain/alchemy';
import { Wallet, Settings, Bell, Search, Globe } from 'lucide-react';

interface CryptoDashboardProps {
  className?: string;
}

export function CryptoDashboard({ className = "" }: CryptoDashboardProps) {
  const [selectedCoin, setSelectedCoin] = useState<CoinPrice | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoaded, setIsLoaded] = useState(false);
  
  const headerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // GSAP entrance animations
    const tl = gsap.timeline();
    
    tl.from(headerRef.current, {
      y: -50,
      opacity: 0,
      duration: 0.8,
      ease: "power3.out"
    })
    .from(sceneRef.current, {
      scale: 0.8,
      opacity: 0,
      duration: 1,
      ease: "power3.out"
    }, "-=0.4")
    .from(sidebarRef.current, {
      x: 50,
      opacity: 0,
      duration: 0.8,
      ease: "power3.out"
    }, "-=0.6");

    setIsLoaded(true);
  }, []);

  const handleCoinSelect = (coin: CoinPrice) => {
    setSelectedCoin(coin);
    
    // GSAP animation for coin selection
    gsap.to(sidebarRef.current, {
      scale: 1.02,
      duration: 0.2,
      yoyo: true,
      repeat: 1,
      ease: "power2.inOut"
    });
  };

  const filteredCoins = mockCoinPrices.filter(coin =>
    coin.symbol.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className={`min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 ${className}`}>
      {/* Header - Mira Style */}
      <div ref={headerRef} className="relative z-10 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                <Wallet className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white">Block Digit</h1>
                <p className="text-blue-300 text-sm font-medium">Next-Generation Blockchain</p>
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-6">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search assets..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 pr-4 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 transition-colors w-64"
              />
            </div>

            {/* Notifications */}
            <button className="p-3 bg-gray-800/50 border border-gray-700 rounded-xl text-gray-400 hover:text-white transition-colors">
              <Bell className="w-5 h-5" />
            </button>

            {/* Settings */}
            <button className="p-3 bg-gray-800/50 border border-gray-700 rounded-xl text-gray-400 hover:text-white transition-colors">
              <Settings className="w-5 h-5" />
            </button>

            {/* Whitelist Register Button */}
            <button className="px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-purple-700 transition-all">
              Whitelist Register
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex h-[calc(100vh-120px)] gap-6 px-6 pb-6">
        {/* 3D Scene */}
        <div ref={sceneRef} className="flex-1 relative">
          <div className="h-full bg-gradient-to-br from-gray-800/30 to-gray-900/50 backdrop-blur-sm rounded-2xl border border-gray-700 overflow-hidden">
            <CryptoScene
              onCoinSelect={handleCoinSelect}
              selectedCoin={selectedCoin?.symbol}
              className="h-full"
            />
            
            {/* Professional Overlay Info */}
            <div className="absolute top-6 left-6 bg-gradient-to-br from-gray-800/80 to-gray-900/80 backdrop-blur-md rounded-xl p-6 border border-gray-700/50 max-w-sm">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <Globe className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-white font-bold text-lg">3D Asset Universe</h3>
                  <p className="text-blue-300 text-sm">Real-time tokenized assets</p>
                </div>
              </div>
              <p className="text-gray-300 text-sm mb-4 leading-relaxed">
                Explore and interact with tokenized real-world assets in our immersive 3D environment. 
                Each asset represents real companies with automated dividend distribution.
              </p>
              <div className="flex items-center space-x-2 text-sm">
                <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse" />
                <span className="text-green-400 font-semibold">Live Market Data</span>
              </div>
            </div>

            {/* Enhanced Controls Info */}
            <div className="absolute bottom-6 left-6 bg-gradient-to-br from-gray-800/80 to-gray-900/80 backdrop-blur-md rounded-xl p-4 border border-gray-700/50">
              <h4 className="text-white font-semibold mb-3 text-sm">Interactive Controls</h4>
              <div className="space-y-2 text-xs text-gray-300">
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 bg-blue-500/20 rounded flex items-center justify-center">
                    <span className="text-blue-400">🖱️</span>
                  </div>
                  <span>Click & drag to rotate view</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 bg-purple-500/20 rounded flex items-center justify-center">
                    <span className="text-purple-400">🔍</span>
                  </div>
                  <span>Scroll to zoom in/out</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 bg-green-500/20 rounded flex items-center justify-center">
                    <span className="text-green-400">👆</span>
                  </div>
                  <span>Click assets for details</span>
                </div>
              </div>
            </div>

            {/* Live Stats Badge */}
            <div className="absolute top-6 right-6 bg-gradient-to-r from-green-500/20 to-teal-500/20 backdrop-blur-md rounded-xl p-4 border border-green-500/30">
              <div className="text-center">
                <div className="text-2xl font-bold text-white mb-1">$2.5M+</div>
                <div className="text-green-400 text-sm font-semibold">Revenue Shared</div>
                <div className="text-gray-400 text-xs mt-1">This month</div>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div ref={sidebarRef} className="w-96 space-y-6">
          {/* Coin Details */}
          <CoinDetails coin={selectedCoin} />

          {/* Blockchain Stats */}
          <BlockchainStats />

          {/* Quick Coin List */}
          <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl p-6 border border-gray-700">
            <h3 className="text-xl font-bold text-white mb-4">Quick Access</h3>
            <div className="space-y-2">
              {filteredCoins.map((coin, index) => (
                <motion.button
                  key={coin.symbol}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  onClick={() => handleCoinSelect(coin)}
                  className={`w-full flex items-center justify-between p-3 rounded-lg transition-all ${
                    selectedCoin?.symbol === coin.symbol
                      ? 'bg-blue-600/20 border border-blue-500'
                      : 'bg-gray-800/50 hover:bg-gray-700/50 border border-transparent'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className={`w-8 h-8 rounded-full bg-gradient-to-br ${getCoinGradient(coin.symbol)} flex items-center justify-center text-white text-xs font-bold`}>
                      {coin.symbol}
                    </div>
                    <div className="text-left">
                      <div className="text-white font-semibold">{coin.symbol}</div>
                      <div className="text-gray-400 text-sm">${coin.price.toLocaleString()}</div>
                    </div>
                  </div>
                  <div className={`text-right ${coin.change24h > 0 ? 'text-green-400' : 'text-red-400'}`}>
                    <div className="font-semibold">
                      {coin.change24h > 0 ? '+' : ''}{coin.change24h.toFixed(2)}%
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function getCoinGradient(symbol: string): string {
  switch (symbol) {
    case 'BTC': return 'from-orange-500 to-yellow-500';
    case 'ETH': return 'from-blue-500 to-purple-500';
    case 'BNB': return 'from-yellow-400 to-orange-500';
    case 'ADA': return 'from-blue-600 to-indigo-600';
    case 'SOL': return 'from-purple-500 to-pink-500';
    default: return 'from-gray-500 to-gray-600';
  }
}
