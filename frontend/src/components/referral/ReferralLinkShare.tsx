'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import toast from 'react-hot-toast';
import {
  Copy,
  Share2,
  Check,
  Link as LinkIcon,
  Users,
  Gift,
  QrCode,
  Facebook,
  Twitter,
  MessageCircle,
  Mail
} from 'lucide-react';

export function ReferralLinkShare() {
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);
  const [referralLink, setReferralLink] = useState('');

  useEffect(() => {
    if (user?.myReferralCode) {
      const baseUrl = window.location.origin;
      setReferralLink(`${baseUrl}/auth/register?ref=${user.myReferralCode}`);
    }
  }, [user]);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      toast.success('Referral link copied!');
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error('Failed to copy link');
    }
  };

  const shareVia = (platform: string) => {
    const text = `Join Block Digit Wallet and start earning! Use my referral code: ${user?.myReferralCode}`;
    const encodedText = encodeURIComponent(text);
    const encodedLink = encodeURIComponent(referralLink);

    const urls: { [key: string]: string } = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodedLink}`,
      twitter: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedLink}`,
      whatsapp: `https://wa.me/?text=${encodedText}%20${encodedLink}`,
      telegram: `https://t.me/share/url?url=${encodedLink}&text=${encodedText}`,
      email: `mailto:?subject=Join Block Digit Wallet&body=${encodedText}%0A%0A${encodedLink}`
    };

    if (urls[platform]) {
      window.open(urls[platform], '_blank');
    }
  };

  const shareNative = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Join Block Digit Wallet',
          text: `Use my referral code: ${user?.myReferralCode}`,
          url: referralLink
        });
        toast.success('Shared successfully!');
      } catch (error) {
        // User cancelled share
      }
    } else {
      copyToClipboard();
    }
  };

  if (!user) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Referral Code Display */}
      <motion.div
        whileHover={{ scale: 1.02 }}
        className="card p-6 border-[#0EA5E9]/30 bg-gradient-to-br from-[#0EA5E9]/10 to-[#3B82F6]/10"
      >
        <div className="text-center space-y-4">
          <motion.div
            whileHover={{ scale: 1.1, rotate: 5 }}
            className="w-16 h-16 bg-[#0EA5E9]/20 rounded-full flex items-center justify-center mx-auto"
          >
            <Gift className="w-8 h-8 text-[#0EA5E9]" />
          </motion.div>
          
          <div>
            <h3 className="text-xl font-bold text-white mb-2">Your Referral Code</h3>
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="inline-flex items-center space-x-2 card px-6 py-3 border-[#0EA5E9]/30"
            >
              <span className="text-3xl font-bold text-[#0EA5E9] tracking-wider font-mono">
                {user.myReferralCode}
              </span>
            </motion.div>
          </div>

          <p className="text-sm text-gray-400 max-w-md mx-auto">
            Share your code with friends and earn rewards when they join and complete levels!
          </p>
        </div>
      </motion.div>

      {/* Referral Link */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-lg font-semibold text-white flex items-center gap-2">
            <LinkIcon className="w-5 h-5 text-[#0EA5E9]" />
            Referral Link
          </h4>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex-1 input font-mono text-sm truncate">
            {referralLink}
          </div>
          
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={copyToClipboard}
            className="p-3 rounded-xl bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] hover:shadow-lg hover:shadow-[#0EA5E9]/30 transition-all"
            title="Copy link"
          >
            {copied ? (
              <Check className="w-5 h-5 text-white" />
            ) : (
              <Copy className="w-5 h-5 text-white" />
            )}
          </motion.button>
        </div>
      </motion.div>

      {/* Share Options */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="card p-6"
      >
        <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Share2 className="w-5 h-5 text-[#0EA5E9]" />
          Share Via
        </h4>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {/* WhatsApp */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => shareVia('whatsapp')}
            className="flex items-center justify-center gap-2 card hover:bg-white/8 border-green-500/30 px-4 py-3 transition-all"
          >
            <MessageCircle className="w-5 h-5 text-green-400" />
            <span className="text-sm text-white font-medium">WhatsApp</span>
          </motion.button>

          {/* Facebook */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => shareVia('facebook')}
            className="flex items-center justify-center gap-2 card hover:bg-white/8 border-blue-500/30 px-4 py-3 transition-all"
          >
            <Facebook className="w-5 h-5 text-blue-400" />
            <span className="text-sm text-white font-medium">Facebook</span>
          </motion.button>

          {/* Twitter */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => shareVia('twitter')}
            className="flex items-center justify-center gap-2 card hover:bg-white/8 border-[#0EA5E9]/30 px-4 py-3 transition-all"
          >
            <Twitter className="w-5 h-5 text-[#0EA5E9]" />
            <span className="text-sm text-white font-medium">Twitter</span>
          </motion.button>

          {/* Telegram */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => shareVia('telegram')}
            className="flex items-center justify-center gap-2 card hover:bg-white/8 border-blue-400/30 px-4 py-3 transition-all"
          >
            <MessageCircle className="w-5 h-5 text-blue-300" />
            <span className="text-sm text-white font-medium">Telegram</span>
          </motion.button>

          {/* Email */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => shareVia('email')}
            className="flex items-center justify-center gap-2 card hover:bg-white/8 border-white/10 px-4 py-3 transition-all"
          >
            <Mail className="w-5 h-5 text-gray-400" />
            <span className="text-sm text-white font-medium">Email</span>
          </motion.button>

          {/* Native Share */}
          {typeof navigator !== 'undefined' && navigator.share && (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={shareNative}
              className="flex items-center justify-center gap-2 card hover:bg-white/8 border-[#0EA5E9]/30 px-4 py-3 transition-all"
            >
              <Share2 className="w-5 h-5 text-[#0EA5E9]" />
              <span className="text-sm text-white font-medium">More</span>
            </motion.button>
          )}
        </div>
      </motion.div>

      {/* Referral Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <motion.div
          whileHover={{ scale: 1.05 }}
          className="card p-4 text-center border-[#0EA5E9]/30"
        >
          <div className="text-2xl font-bold text-white mb-1">
            {(user.totalReferrals?.level1 || 0) + 
             (user.totalReferrals?.level2 || 0) + 
             (user.totalReferrals?.level3 || 0)}
          </div>
          <p className="text-sm text-gray-400">Total Referrals</p>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.05 }}
          className="card p-4 text-center border-green-500/30"
        >
          <div className="text-2xl font-bold text-white mb-1">
            {user.referralLevel || 1}
          </div>
          <p className="text-sm text-gray-400">Referral Level</p>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.05 }}
          className="card p-4 text-center border-yellow-500/30"
        >
          <div className="text-2xl font-bold text-white mb-1">
            ${((user.levelCompletions?.level1?.rewardDistributed || 0) +
               (user.levelCompletions?.level2?.rewardDistributed || 0) +
               (user.levelCompletions?.level3?.rewardDistributed || 0)).toFixed(2)}
          </div>
          <p className="text-sm text-gray-400">Earned</p>
        </motion.div>
      </div>

      {/* How It Works */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="card p-6 border-[#0EA5E9]/30 bg-[#0EA5E9]/5"
      >
        <h4 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Users className="w-5 h-5 text-[#0EA5E9]" />
          How Referrals Work
        </h4>
        
        <div className="space-y-3 text-sm text-gray-400">
          <motion.div
            whileHover={{ x: 5 }}
            className="flex items-start gap-3"
          >
            <div className="w-6 h-6 bg-[#0EA5E9]/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-xs text-[#0EA5E9] font-bold">1</span>
            </div>
            <p className="text-white">Share your referral link or code with friends</p>
          </motion.div>
          
          <motion.div
            whileHover={{ x: 5 }}
            className="flex items-start gap-3"
          >
            <div className="w-6 h-6 bg-[#0EA5E9]/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-xs text-[#0EA5E9] font-bold">2</span>
            </div>
            <p className="text-white">They register using your link and join your network</p>
          </motion.div>
          
          <motion.div
            whileHover={{ x: 5 }}
            className="flex items-start gap-3"
          >
            <div className="w-6 h-6 bg-[#0EA5E9]/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-xs text-[#0EA5E9] font-bold">3</span>
            </div>
            <p className="text-white">Earn rewards when you complete referral levels (6, 36, 216)</p>
          </motion.div>
          
          <motion.div
            whileHover={{ x: 5 }}
            className="flex items-start gap-3"
          >
            <div className="w-6 h-6 bg-[#0EA5E9]/20 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-xs text-[#0EA5E9] font-bold">4</span>
            </div>
            <p className="text-white">Build a 3-level network and maximize your earnings!</p>
          </motion.div>
        </div>
      </motion.div>
    </motion.div>
  );
}
