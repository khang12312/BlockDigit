'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { Menu, X, Wallet, LogOut, User, ChevronDown, Sparkles, Zap, Shield, TrendingUp } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { BlockDigitLogo } from '@/components/common/BlockDigitLogo';

export function BlockDigitNav() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const { user, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;
      const scrollTop = window.scrollY;
      const scrollPercent = scrollTop / (documentHeight - windowHeight);
      setScrollProgress(Math.min(scrollPercent, 1));
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navigationItems = [
    { label: 'Features', href: '#features', scroll: true },
    { label: 'How It Works', href: '#how-it-works', scroll: true },
    { label: 'Testimonials', href: '#testimonials', scroll: true },
  ];

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string, scroll?: boolean) => {
    if (scroll && href.startsWith('#')) {
      e.preventDefault();
      const element = document.querySelector(href);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setIsMenuOpen(false);
      }
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/auth/login');
  };

  return (
    <>
      <motion.nav
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        className={`fixed top-[41px] left-0 right-0 z-50 transition-all duration-300 ${
          scrolled 
            ? 'bg-[#0B0F1C]/98 backdrop-blur-xl border-b border-white/20 shadow-lg shadow-[#0EA5E9]/5' 
            : 'bg-[#0B0F1C]/80 backdrop-blur-xl border-b border-white/10'
        }`}
      >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <BlockDigitLogo size="md" showText={true} href="/" variant="default" />

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center space-x-1">
            {navigationItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={(e) => handleNavClick(e, item.href, item.scroll)}
                className="relative px-4 py-2 text-gray-400 hover:text-white transition-colors text-sm font-medium group/nav"
              >
                <span className="relative z-10">{item.label}</span>
                <motion.div
                  className="absolute inset-0 bg-white/5 rounded-lg opacity-0 group-hover/nav:opacity-100 transition-opacity"
                  layoutId="nav-indicator"
                />
              </Link>
            ))}
            
            {user ? (
              <div className="flex items-center gap-3 ml-6 pl-6 border-l border-white/10">
                <Link
                  href="/dashboard"
                  className="px-5 py-2.5 bg-gradient-to-r from-[#0EA5E9]/20 to-[#3B82F6]/20 border border-[#0EA5E9]/30 text-[#0EA5E9] rounded-xl text-sm font-semibold hover:from-[#0EA5E9]/30 hover:to-[#3B82F6]/30 transition-all flex items-center gap-2 group"
                >
                  <Zap className="w-4 h-4 group-hover:rotate-12 transition-transform" />
                  Dashboard
                </Link>
                <button
                  onClick={handleLogout}
                  className="px-5 py-2.5 bg-white/5 border border-white/10 text-gray-400 hover:text-white rounded-xl text-sm font-medium hover:bg-white/10 transition-all flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3 ml-6 pl-6 border-l border-white/10">
                <Link
                  href="/auth/login"
                  className="px-5 py-2.5 bg-white/5 border border-white/10 text-gray-400 hover:text-white rounded-xl text-sm font-medium hover:bg-white/10 transition-all"
                >
                  Login
                </Link>
                <Link
                  href="/auth/register"
                  className="px-5 py-2.5 bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] text-white rounded-xl text-sm font-semibold hover:from-[#3B82F6] hover:to-[#2563EB] transition-all shadow-lg shadow-[#0EA5E9]/30 hover:shadow-[#0EA5E9]/50 flex items-center gap-2 group"
                >
                  <Sparkles className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" />
                  Create Wallet
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="lg:hidden p-2.5 text-gray-400 hover:text-white rounded-xl hover:bg-white/10 transition-all relative"
          >
            <AnimatePresence mode="wait">
              {isMenuOpen ? (
                <motion.div
                  key="close"
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <X className="w-6 h-6" />
                </motion.div>
              ) : (
                <motion.div
                  key="menu"
                  initial={{ rotate: 90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: -90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <Menu className="w-6 h-6" />
                </motion.div>
              )}
            </AnimatePresence>
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="lg:hidden border-t border-white/10 bg-[#0B0F1C]/98 backdrop-blur-xl overflow-hidden"
          >
            <div className="px-4 py-6 space-y-2">
              {navigationItems.map((item, index) => (
                <motion.div
                  key={item.href}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Link
                    href={item.href}
                    onClick={(e) => {
                      handleNavClick(e, item.href, item.scroll);
                      setIsMenuOpen(false);
                    }}
                    className="block px-4 py-3 text-gray-400 hover:text-[#0EA5E9] rounded-xl hover:bg-white/5 transition-all font-medium"
                  >
                    {item.label}
                  </Link>
                </motion.div>
              ))}
              
              <div className="pt-4 border-t border-white/10 mt-4 space-y-2">
                {user ? (
                  <>
                    <Link
                      href="/dashboard"
                      onClick={() => setIsMenuOpen(false)}
                      className="block px-4 py-3 bg-gradient-to-r from-[#0EA5E9]/20 to-[#3B82F6]/20 border border-[#0EA5E9]/30 text-[#0EA5E9] rounded-xl text-center font-semibold"
                    >
                      Dashboard
                    </Link>
                    <button
                      onClick={() => {
                        handleLogout();
                        setIsMenuOpen(false);
                      }}
                      className="w-full px-4 py-3 bg-white/5 border border-white/10 text-gray-400 hover:text-white rounded-xl text-center font-medium"
                    >
                      Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/auth/login"
                      onClick={() => setIsMenuOpen(false)}
                      className="block px-4 py-3 bg-white/5 border border-white/10 text-gray-400 hover:text-white rounded-xl text-center font-medium"
                    >
                      Login
                    </Link>
                    <Link
                      href="/auth/register"
                      onClick={() => setIsMenuOpen(false)}
                      className="block px-4 py-3 bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] text-white rounded-xl text-center font-semibold shadow-lg shadow-[#0EA5E9]/30"
                    >
                      Create Wallet
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Scroll Indicator */}
      {scrolled && (
        <motion.div
          className="absolute bottom-0 left-0 h-0.5 bg-gradient-to-r from-[#0EA5E9] via-[#3B82F6] to-[#0EA5E9] origin-left"
          style={{
            width: `${scrollProgress * 100}%`,
            transition: 'width 0.1s ease-out'
          }          }
        />
      )}
      </motion.nav>
    </>
  );
}
