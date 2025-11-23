'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { 
  Menu, 
  X, 
  Coins, 
  Globe, 
  Users, 
  FileText, 
  Search,
  ChevronDown,
  ExternalLink,
  Download,
  Zap,
  Building2,
  BarChart3
} from 'lucide-react';
import { BlockDigitLogo } from '@/components/common/BlockDigitLogo';

export function MiraNavigation() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navigationItems = [
    {
      label: 'Dashboard',
      href: '/dashboard/3d',
      icon: Zap,
      description: '3D Crypto Experience'
    },
    {
      label: 'Tokenization',
      href: '#tokenization',
      icon: Building2,
      dropdown: [
        { label: 'RWA Tokenization', href: '#tokenization', description: 'Real-world asset conversion' },
        { label: 'Company Listing', href: '#listing', description: 'List your business' },
        { label: 'Investment Portal', href: '#invest', description: 'Browse opportunities' }
      ]
    },
    {
      label: 'Community',
      href: '#community',
      icon: Users,
      dropdown: [
        { label: 'Earning Events', href: '#events', description: 'Participate and earn' },
        { label: 'Airdrop Calendar', href: '#airdrops', description: 'Upcoming airdrops' },
        { label: 'Education Hub', href: '#education', description: 'Learn and earn' },
        { label: 'Career Portal', href: '#careers', description: 'Job opportunities' }
      ]
    },
    {
      label: 'Explorer',
      href: '#explorer',
      icon: BarChart3,
      dropdown: [
        { label: 'Blockchain Explorer', href: '#blockchain', description: 'View transactions' },
        { label: 'Token Analytics', href: '#analytics', description: 'Market insights' },
        { label: 'Portfolio Tracker', href: '#portfolio', description: 'Track investments' }
      ]
    },
    {
      label: 'Resources',
      href: '#resources',
      icon: FileText,
      dropdown: [
        { label: 'Whitepaper', href: '#whitepaper', description: 'Technical documentation' },
        { label: 'API Docs', href: '#api', description: 'Developer resources' },
        { label: 'Help Center', href: '#help', description: 'Support and guides' },
        { label: 'Blog', href: '#blog', description: 'Latest updates' }
      ]
    }
  ];

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled 
          ? 'bg-gray-900/95 backdrop-blur-md border-b border-gray-800' 
          : 'bg-transparent'
      }`}
    >
      <div className="container mx-auto px-6">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <BlockDigitLogo size="lg" showText={true} showTagline={true} href="/" variant="full" />

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-8">
            {navigationItems.map((item) => (
              <div
                key={item.label}
                className="relative"
                onMouseEnter={() => setActiveDropdown(item.label)}
                onMouseLeave={() => setActiveDropdown(null)}
              >
                <Link
                  href={item.href}
                  className="flex items-center space-x-1 text-gray-300 hover:text-white transition-colors py-2 px-3 rounded-lg hover:bg-gray-800/50"
                >
                  <item.icon className="w-4 h-4" />
                  <span className="font-medium">{item.label}</span>
                  {item.dropdown && (
                    <ChevronDown className={`w-4 h-4 transition-transform ${
                      activeDropdown === item.label ? 'rotate-180' : ''
                    }`} />
                  )}
                </Link>

                {/* Dropdown Menu */}
                <AnimatePresence>
                  {item.dropdown && activeDropdown === item.label && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute top-full left-0 mt-2 w-80 bg-gray-900/95 backdrop-blur-md border border-gray-700 rounded-xl shadow-2xl overflow-hidden"
                    >
                      <div className="p-2">
                        {item.dropdown.map((dropdownItem) => (
                          <Link
                            key={dropdownItem.label}
                            href={dropdownItem.href}
                            className="block p-3 rounded-lg hover:bg-gray-800/50 transition-colors group"
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="text-white font-medium group-hover:text-blue-400 transition-colors">
                                  {dropdownItem.label}
                                </div>
                                <div className="text-gray-400 text-sm mt-1">
                                  {dropdownItem.description}
                                </div>
                              </div>
                              <ExternalLink className="w-4 h-4 text-gray-500 group-hover:text-blue-400 transition-colors" />
                            </div>
                          </Link>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>

          {/* Right Side Actions */}
          <div className="flex items-center space-x-4">
            {/* Search */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="hidden md:flex p-2 bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700 rounded-lg text-gray-400 hover:text-white transition-all"
            >
              <Search className="w-5 h-5" />
            </motion.button>

            {/* Download App */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="hidden md:flex items-center space-x-2 px-4 py-2 bg-gray-800/50 hover:bg-gray-700/50 border border-gray-700 rounded-lg text-gray-300 hover:text-white transition-all"
            >
              <Download className="w-4 h-4" />
              <span className="font-medium">App</span>
            </motion.button>

            {/* Whitelist Register */}
            <motion.button
              whileHover={{ scale: 1.05, boxShadow: "0 10px 30px rgba(59, 130, 246, 0.3)" }}
              whileTap={{ scale: 0.95 }}
              className="px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all"
            >
              Whitelist Register
            </motion.button>

            {/* Mobile Menu Button */}
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="lg:hidden p-2 bg-gray-800/50 border border-gray-700 rounded-lg text-gray-300 hover:text-white transition-all"
            >
              {isMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </motion.button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-gray-900/95 backdrop-blur-md border-t border-gray-800"
          >
            <div className="container mx-auto px-6 py-6">
              <div className="space-y-4">
                {navigationItems.map((item) => (
                  <div key={item.label}>
                    <Link
                      href={item.href}
                      onClick={() => setIsMenuOpen(false)}
                      className="flex items-center space-x-3 text-gray-300 hover:text-white transition-colors py-3 px-4 rounded-lg hover:bg-gray-800/50"
                    >
                      <item.icon className="w-5 h-5" />
                      <span className="font-medium">{item.label}</span>
                    </Link>
                    
                    {item.dropdown && (
                      <div className="ml-8 mt-2 space-y-2">
                        {item.dropdown.map((dropdownItem) => (
                          <Link
                            key={dropdownItem.label}
                            href={dropdownItem.href}
                            onClick={() => setIsMenuOpen(false)}
                            className="block text-gray-400 hover:text-white transition-colors py-2 px-4 rounded-lg hover:bg-gray-800/30"
                          >
                            {dropdownItem.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                
                {/* Mobile Actions */}
                <div className="pt-6 border-t border-gray-800 space-y-4">
                  <button className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-gray-800/50 border border-gray-700 rounded-lg text-gray-300 hover:text-white transition-all">
                    <Download className="w-5 h-5" />
                    <span>Download App</span>
                  </button>
                  
                  <button className="w-full px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all">
                    Whitelist Register
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}
