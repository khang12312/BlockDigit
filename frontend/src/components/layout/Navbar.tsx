'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, X, Wallet } from 'lucide-react';
import { BlockDigitLogo } from '@/components/common/BlockDigitLogo';

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="fixed top-0 w-full z-50 bg-secondary-900/80 backdrop-blur-md border-b border-secondary-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <BlockDigitLogo size="md" showText={true} href="/" variant="default" />

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <Link href="/" className="text-secondary-300 hover:text-white transition-colors">
              Home
            </Link>
            <Link href="/features" className="text-secondary-300 hover:text-white transition-colors">
              Features
            </Link>
            <Link href="/how-it-works" className="text-secondary-300 hover:text-white transition-colors">
              How It Works
            </Link>
            <Link href="/contact" className="text-secondary-300 hover:text-white transition-colors">
              Contact
            </Link>
          </div>

          {/* Desktop Auth Buttons */}
          <div className="hidden md:flex items-center space-x-4">
            <Link href="/auth/login" className="btn btn-ghost btn-sm">
              Sign In
            </Link>
            <Link href="/auth/register" className="btn btn-primary btn-sm">
              Get Started
            </Link>
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="md:hidden text-secondary-300 hover:text-white"
          >
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {isOpen && (
          <div className="md:hidden py-4 border-t border-secondary-700">
            <div className="flex flex-col space-y-4">
              <Link href="/" className="text-secondary-300 hover:text-white transition-colors">
                Home
              </Link>
              <Link href="/features" className="text-secondary-300 hover:text-white transition-colors">
                Features
              </Link>
              <Link href="/how-it-works" className="text-secondary-300 hover:text-white transition-colors">
                How It Works
              </Link>
              <Link href="/contact" className="text-secondary-300 hover:text-white transition-colors">
                Contact
              </Link>
              <div className="flex flex-col space-y-2 pt-4">
                <Link href="/auth/login" className="btn btn-ghost btn-sm">
                  Sign In
                </Link>
                <Link href="/auth/register" className="btn btn-primary btn-sm">
                  Get Started
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
