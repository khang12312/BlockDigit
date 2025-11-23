'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, Lock, Fingerprint, Bell, Eye, EyeOff, CheckCircle2, Clock, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

interface User {
  _id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  kycStatus: string;
  isVerified: boolean;
  twoFactorEnabled: boolean;
  biometricEnabled: boolean;
  lastLogin?: string;
  deviceInfo?: {
    lastIP?: string;
    userAgent?: string;
  };
  [key: string]: any;
}

interface SecuritySectionProps {
  user: User;
  expanded?: boolean;
}

export default function SecuritySection({ user, expanded = false }: SecuritySectionProps) {
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: ''
  });

  const getKycStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'pending': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'submitted': return 'bg-[#0EA5E9]/20 text-[#0EA5E9] border-[#0EA5E9]/30';
      case 'rejected': return 'bg-red-500/20 text-red-400 border-red-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    // Handle password change logic here
    if (passwords.new !== passwords.confirm) {
      toast.error('Passwords do not match');
      return;
    }
    toast.success('Password changed successfully');
    setPasswords({ current: '', new: '', confirm: '' });
    setShowChangePassword(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`card p-6 ${expanded ? 'col-span-full' : ''}`}
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Security
        </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">Protect your account</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {user.isVerified && (
            <span className="px-2 py-1 bg-green-500/20 text-green-400 border border-green-500/30 rounded-lg text-xs font-medium">
              <CheckCircle2 className="w-3 h-3 inline mr-1" />
              Verified
            </span>
          )}
          {user.twoFactorEnabled && (
            <span className="px-2 py-1 bg-[#0EA5E9]/20 text-[#0EA5E9] border border-[#0EA5E9]/30 rounded-lg text-xs font-medium">
              2FA
            </span>
          )}
        </div>
      </div>

      {/* KYC Status */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-medium text-white">KYC Verification</h3>
          <div className={`px-3 py-1 rounded-lg text-xs font-medium border ${getKycStatusColor(user.kycStatus)}`}>
            {user.kycStatus.charAt(0).toUpperCase() + user.kycStatus.slice(1)}
          </div>
        </div>
        
        <div className="card p-4 bg-gray-50 dark:bg-white/5 border-gray-200 dark:border-white/10">
          <div className="flex items-start gap-3">
            <div className="text-2xl">
              {user.kycStatus === 'approved' ? <CheckCircle2 className="w-6 h-6 text-green-500 dark:text-green-400" /> : 
               user.kycStatus === 'pending' ? <Clock className="w-6 h-6 text-yellow-500 dark:text-yellow-400" /> : 
               user.kycStatus === 'rejected' ? <XCircle className="w-6 h-6 text-red-500 dark:text-red-400" /> : 
               <Shield className="w-6 h-6 text-gray-500 dark:text-gray-400" />}
            </div>
            <div className="flex-1">
              <div className="font-medium text-gray-900 dark:text-white mb-1">
                {user.kycStatus === 'approved' ? 'Identity Verified' :
                 user.kycStatus === 'pending' ? 'Verification in Progress' :
                 user.kycStatus === 'rejected' ? 'Verification Failed' :
                 'Identity Verification Required'}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                {user.kycStatus === 'approved' ? 'Your identity has been successfully verified. You can now access all features.' :
                 user.kycStatus === 'pending' ? 'We are reviewing your submitted documents. This usually takes 1-3 business days.' :
                 user.kycStatus === 'rejected' ? 'Your verification was rejected. Please resubmit with correct documents.' :
                 'Complete KYC verification to unlock full wallet features and higher limits.'}
              </div>
              {user.kycStatus !== 'approved' && (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-4 py-2 bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] text-white rounded-xl hover:shadow-lg hover:shadow-[#0EA5E9]/30 transition-all text-sm font-medium"
                >
                  {user.kycStatus === 'rejected' ? 'Resubmit Documents' : 'Start Verification'}
                </motion.button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Security Features */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <motion.div
          whileHover={{ scale: 1.02 }}
          className="card p-4 border-[#0EA5E9]/30 bg-gray-50 dark:bg-white/5"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium text-gray-900 dark:text-white">Two-Factor Auth</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {user.twoFactorEnabled ? 'Enabled' : 'Disabled'}
              </div>
            </div>
            {user.twoFactorEnabled ? (
              <Lock className="w-8 h-8 text-[#0EA5E9]" />
            ) : (
              <Lock className="w-8 h-8 text-gray-500 dark:text-gray-600" />
            )}
          </div>
        </motion.div>
        <motion.div
          whileHover={{ scale: 1.02 }}
          className="card p-4 border-purple-500/30 bg-gray-50 dark:bg-white/5"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium text-gray-900 dark:text-white">Biometric Auth</div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {user.biometricEnabled ? 'Enabled' : 'Disabled'}
              </div>
            </div>
            {user.biometricEnabled ? (
              <Fingerprint className="w-8 h-8 text-purple-500 dark:text-purple-400" />
            ) : (
              <Fingerprint className="w-8 h-8 text-gray-500 dark:text-gray-600" />
            )}
          </div>
        </motion.div>
      </div>

      {expanded && (
        <>
          {/* Security Settings */}
          <div className="border-t border-white/10 pt-6 mb-6">
            <h3 className="text-lg font-medium text-white mb-4">Security Settings</h3>
            <div className="space-y-3">
              <div className="card p-4 flex items-center justify-between">
                <div>
                  <div className="font-medium text-white">Two-Factor Authentication</div>
                  <div className="text-sm text-gray-400">Add an extra layer of security to your account</div>
                </div>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  user.twoFactorEnabled 
                      ? 'bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-400' 
                      : 'bg-gradient-to-r from-green-500 to-green-600 text-white hover:shadow-lg hover:shadow-green-500/30'
                  }`}
                >
                  {user.twoFactorEnabled ? 'Disable' : 'Enable'}
                </motion.button>
              </div>

              <div className="card p-4 flex items-center justify-between">
                <div>
                  <div className="font-medium text-white">Biometric Authentication</div>
                  <div className="text-sm text-gray-400">Use fingerprint or face recognition</div>
                </div>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  user.biometricEnabled 
                      ? 'bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-400' 
                      : 'bg-gradient-to-r from-green-500 to-green-600 text-white hover:shadow-lg hover:shadow-green-500/30'
                  }`}
                >
                  {user.biometricEnabled ? 'Disable' : 'Enable'}
                </motion.button>
              </div>

              <div className="card p-4 flex items-center justify-between">
                <div>
                  <div className="font-medium text-white">Login Notifications</div>
                  <div className="text-sm text-gray-400">Get notified of new login attempts</div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" className="sr-only peer" defaultChecked />
                  <div className="w-11 h-6 bg-white/10 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-[#0EA5E9]/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#0EA5E9]"></div>
                </label>
              </div>
            </div>
          </div>

          {/* Change Password */}
          <div className="border-t border-white/10 pt-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-white">Change Password</h3>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setShowChangePassword(!showChangePassword)}
                className="text-[#0EA5E9] hover:text-[#3B82F6] text-sm font-medium"
              >
                {showChangePassword ? 'Cancel' : 'Change Password'}
              </motion.button>
            </div>

            {showChangePassword && (
              <motion.form
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                onSubmit={handlePasswordChange}
                className="space-y-4"
              >
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Current Password
                  </label>
                  <input
                    type="password"
                    value={passwords.current}
                    onChange={(e) => setPasswords(prev => ({ ...prev, current: e.target.value }))}
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    New Password
                  </label>
                  <input
                    type="password"
                    value={passwords.new}
                    onChange={(e) => setPasswords(prev => ({ ...prev, new: e.target.value }))}
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={passwords.confirm}
                    onChange={(e) => setPasswords(prev => ({ ...prev, confirm: e.target.value }))}
                    className="input"
                    required
                  />
                </div>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  className="w-full bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] text-white rounded-xl py-3 hover:shadow-lg hover:shadow-[#0EA5E9]/30 transition-all font-medium"
                >
                  Update Password
                </motion.button>
              </motion.form>
            )}
          </div>

          {/* Login History */}
          <div className="border-t border-white/10 pt-6">
            <h3 className="text-lg font-medium text-white mb-4">Recent Login Activity</h3>
            <div className="space-y-3">
              <motion.div
                whileHover={{ scale: 1.02 }}
                className="card p-3 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <div>
                    <div className="font-medium text-white">Current Session</div>
                    <div className="text-sm text-gray-400">
                      {user.deviceInfo?.lastIP || 'Unknown IP'} • {new Date().toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <div className="text-green-400 text-sm font-medium">Active</div>
              </motion.div>
              
              {user.lastLogin && (
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  className="card p-3 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-gray-500 rounded-full"></div>
                    <div>
                      <div className="font-medium text-white">Previous Login</div>
                      <div className="text-sm text-gray-400">
                        {user.deviceInfo?.lastIP || 'Unknown IP'} • {new Date(user.lastLogin).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <div className="text-gray-500 text-sm">Ended</div>
                </motion.div>
              )}
            </div>
          </div>
        </>
      )}
    </motion.div>
  );
}
