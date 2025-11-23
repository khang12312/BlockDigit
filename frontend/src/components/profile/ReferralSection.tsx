'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Copy, Check, Users, Link2, CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

interface User {
  _id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  myReferralCode: string;
  referralLevel: number;
  totalReferrals: {
    level1: number;
    level2: number;
    level3: number;
  };
  levelCompletions: {
    level1: { completed: boolean; completedAt?: string; rewardAmount: number; rewardDistributed: number };
    level2: { completed: boolean; completedAt?: string; rewardAmount: number; rewardDistributed: number };
    level3: { completed: boolean; completedAt?: string; rewardAmount: number; rewardDistributed: number };
  };
  directReferrals: any[];
  [key: string]: any;
}

interface ReferralSectionProps {
  user: User;
  expanded?: boolean;
}

export default function ReferralSection({ user, expanded = false }: ReferralSectionProps) {
  const [copied, setCopied] = useState(false);
  const [validatingCode, setValidatingCode] = useState('');
  const [validationResult, setValidationResult] = useState<{
    valid: boolean;
    message: string;
    user?: any;
  } | null>(null);
  const [isValidating, setIsValidating] = useState(false);

  const copyReferralCode = async () => {
    try {
      await navigator.clipboard.writeText(user.myReferralCode);
      setCopied(true);
      toast.success('Referral code copied');
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast.error('Failed to copy');
      console.error('Failed to copy referral code:', err);
    }
  };

  const copyReferralLink = async () => {
    const referralLink = `${window.location.origin}/auth/register?ref=${user.myReferralCode}`;
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      toast.success('Referral link copied');
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast.error('Failed to copy');
      console.error('Failed to copy referral link:', err);
    }
  };

  const validateReferralCode = async () => {
    if (!validatingCode.trim()) return;
    
    setIsValidating(true);
    try {
      const response = await fetch(`http://localhost:5000/api/v1/referral/validate/${validatingCode}`);
      if (response.ok) {
        const data = await response.json();
        setValidationResult({
          valid: true,
          message: `Valid referral code from ${data.data.referrer.firstName} ${data.data.referrer.lastName}`,
          user: data.data.referrer
        });
      } else {
        const errorData = await response.json();
        setValidationResult({
          valid: false,
          message: errorData.message || 'Invalid referral code'
        });
      }
    } catch (error) {
      setValidationResult({
        valid: false,
        message: 'Error validating referral code'
      });
    } finally {
      setIsValidating(false);
    }
  };

  const getReferralProgress = () => {
    const total = user.totalReferrals.level1 + user.totalReferrals.level2 + user.totalReferrals.level3;
    const target = 6; // From backend config
    return Math.min((total / target) * 100, 100);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`card p-6 ${expanded ? 'col-span-full' : ''}`}
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
            <Users className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Referrals
        </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">Invite & earn</p>
          </div>
        </div>
        <div className="px-3 py-1 rounded-lg text-xs font-medium bg-[#0EA5E9]/20 text-[#0EA5E9] border border-[#0EA5E9]/30">
          Level {user.referralLevel}
        </div>
      </div>

      {/* My Referral Code */}
      <div className="mb-6">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">Your Referral Code</h3>
        <div className="card p-4 border-[#0EA5E9]/30 bg-gradient-to-r from-[#0EA5E9]/10 to-[#3B82F6]/10">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <div className="text-2xl font-bold text-gray-900 dark:text-white mb-1 font-mono">
                {user.myReferralCode}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Share this code to earn rewards
              </div>
            </div>
            <div className="flex gap-2">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={copyReferralCode}
                className="px-4 py-2 bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] text-white rounded-xl hover:shadow-lg hover:shadow-[#0EA5E9]/30 transition-all text-sm font-medium flex items-center gap-2"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Copy Code
                  </>
                )}
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={copyReferralLink}
                className="px-4 py-2 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white rounded-xl transition-all text-sm font-medium flex items-center gap-2"
              >
                <Link2 className="w-4 h-4" />
                Link
              </motion.button>
            </div>
          </div>
        </div>
      </div>

      {/* Referral Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <motion.div
          whileHover={{ scale: 1.05 }}
          className="card p-4 border-green-500/30 bg-gray-50 dark:bg-white/5"
        >
          <div className="text-2xl font-bold text-gray-900 dark:text-white mb-1">{user.totalReferrals?.level1 || 0}</div>
          <div className="text-sm text-gray-600 dark:text-gray-400">Level 1</div>
          <div className="text-xs text-green-500 dark:text-green-400 mt-1">$8,000 each</div>
        </motion.div>
        <motion.div
          whileHover={{ scale: 1.05 }}
          className="card p-4 border-[#0EA5E9]/30 bg-gray-50 dark:bg-white/5"
        >
          <div className="text-2xl font-bold text-gray-900 dark:text-white mb-1">{user.totalReferrals?.level2 || 0}</div>
          <div className="text-sm text-gray-600 dark:text-gray-400">Level 2</div>
          <div className="text-xs text-[#0EA5E9] mt-1">$12,000 each</div>
        </motion.div>
        <motion.div
          whileHover={{ scale: 1.05 }}
          className="card p-4 border-purple-500/30 bg-gray-50 dark:bg-white/5"
        >
          <div className="text-2xl font-bold text-gray-900 dark:text-white mb-1">{user.totalReferrals?.level3 || 0}</div>
          <div className="text-sm text-gray-600 dark:text-gray-400">Level 3</div>
          <div className="text-xs text-purple-500 dark:text-purple-400 mt-1">$20,000 each</div>
        </motion.div>
      </div>

      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400 mb-2">
          <span>Referral Progress</span>
          <span className="text-gray-900 dark:text-white">{(user.totalReferrals?.level1 || 0) + (user.totalReferrals?.level2 || 0) + (user.totalReferrals?.level3 || 0)}/6</span>
        </div>
        <div className="w-full bg-gray-200 dark:bg-white/5 rounded-full h-2 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${getReferralProgress()}%` }}
            transition={{ duration: 0.5 }}
            className="bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] h-2 rounded-full"
          ></motion.div>
        </div>
      </div>

      {expanded && (
        <>
          {/* Referral Code Validator */}
          <div className="border-t border-white/10 pt-6">
            <h3 className="text-lg font-medium text-white mb-3">Validate Referral Code</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={validatingCode}
                onChange={(e) => setValidatingCode(e.target.value.toUpperCase())}
                placeholder="Enter referral code to validate"
                className="flex-1 input font-mono uppercase"
                maxLength={8}
              />
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={validateReferralCode}
                disabled={isValidating || !validatingCode.trim()}
                className="px-6 py-3 bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] text-white rounded-xl hover:shadow-lg hover:shadow-[#0EA5E9]/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed font-medium"
              >
                {isValidating ? 'Validating...' : 'Validate'}
              </motion.button>
            </div>

            {validationResult && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`mt-3 card p-3 border ${
                validationResult.valid 
                    ? 'bg-green-500/10 border-green-500/30' 
                    : 'bg-red-500/10 border-red-500/30'
                }`}
              >
                <div className="flex items-center gap-2">
                  {validationResult.valid ? (
                    <CheckCircle2 className="w-5 h-5 text-green-400" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-400" />
                  )}
                  <span className={validationResult.valid ? 'text-green-400' : 'text-red-400'}>
                    {validationResult.message}
                  </span>
                </div>
                {validationResult.user && (
                  <div className="mt-2 text-sm text-gray-400">
                    <strong className="text-white">Referrer:</strong> {validationResult.user.firstName} {validationResult.user.lastName} (@{validationResult.user.username})
                  </div>
                )}
              </motion.div>
            )}
          </div>

          {/* Level Completion Status */}
          <div className="border-t border-white/10 pt-6 mt-6">
            <h3 className="text-lg font-medium text-white mb-4">Level Completion</h3>
            <div className="space-y-3">
              {[1, 2, 3].map((level) => {
                const completion = user.levelCompletions[`level${level}` as keyof typeof user.levelCompletions];
                return (
                  <motion.div
                    key={level}
                    whileHover={{ scale: 1.02 }}
                    className="card p-4 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold ${
                        completion.completed ? 'bg-green-500' : 'bg-gray-500'
                      }`}>
                        {level}
                      </div>
                      <div>
                        <div className="font-medium text-white">Level {level}</div>
                        <div className="text-sm text-gray-400">
                          Reward: ${completion.rewardAmount.toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      {completion.completed ? (
                        <div>
                          <div className="text-green-400 font-medium flex items-center gap-1">
                            <CheckCircle2 className="w-4 h-4" />
                            Completed
                          </div>
                          <div className="text-xs text-gray-500">
                            {completion.completedAt && new Date(completion.completedAt).toLocaleDateString()}
                          </div>
                        </div>
                      ) : (
                        <div className="text-gray-500">Pending</div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Referral Network */}
          {user.directReferrals.length > 0 && (
            <div className="border-t border-white/10 pt-6 mt-6">
              <h3 className="text-lg font-medium text-white mb-4">Your Referral Network</h3>
              <div className="text-center py-8">
                <Users className="w-12 h-12 mx-auto mb-3 text-gray-600" />
                <div className="text-white mb-1">Referral network visualization coming soon...</div>
                <div className="text-sm text-gray-400">
                  You have {user.directReferrals.length} direct referrals
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </motion.div>
  );
}
