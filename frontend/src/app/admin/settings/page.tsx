'use client';

import { useState, useEffect } from 'react';
import { AdminRoute } from '@/components/auth/AdminRoute';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { adminService } from '@/lib/api/admin';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { 
  Settings, 
  Wallet, 
  Save, 
  RefreshCw,
  Mail,
  AlertCircle,
  CheckCircle
} from 'lucide-react';

interface AdminWalletAddresses {
  ethereum?: string;
  polygon?: string;
  bsc?: string;
  Ethereum?: string;
  Polygon?: string;
  BSC?: string;
}

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    admin_wallet_addresses: {
      ethereum: '',
      polygon: '',
      bsc: ''
    },
    admin_receiver_email: ''
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const response = await adminService.getSettings();
      
      if (response.data.success) {
        const data = response.data.data || {};
        
        // Parse admin_wallet_addresses if it's a string
        let adminWallets: AdminWalletAddresses = {};
        if (data.admin_wallet_addresses) {
          if (typeof data.admin_wallet_addresses === 'string') {
            try {
              adminWallets = JSON.parse(data.admin_wallet_addresses) as AdminWalletAddresses;
            } catch {
              adminWallets = {};
            }
          } else {
            adminWallets = data.admin_wallet_addresses as AdminWalletAddresses;
          }
        }

        setSettings({
          admin_wallet_addresses: {
            ethereum: adminWallets.ethereum || adminWallets.Ethereum || '',
            polygon: adminWallets.polygon || adminWallets.Polygon || '',
            bsc: adminWallets.bsc || adminWallets.BSC || ''
          },
          admin_receiver_email: data.admin_receiver_email || ''
        });
      }
    } catch (error: any) {
      console.error('Failed to fetch settings:', error);
      toast.error(error.response?.data?.message || 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      
      // Validate wallet addresses format
      const wallets = settings.admin_wallet_addresses;
      const hasWallets = Object.values(wallets).some(addr => addr.trim());
      
      if (hasWallets) {
        // Validate Ethereum address format
        if (wallets.ethereum && !wallets.ethereum.match(/^0x[a-fA-F0-9]{40}$/)) {
          toast.error('Invalid Ethereum wallet address format');
          return;
        }
        if (wallets.polygon && !wallets.polygon.match(/^0x[a-fA-F0-9]{40}$/)) {
          toast.error('Invalid Polygon wallet address format');
          return;
        }
        if (wallets.bsc && !wallets.bsc.match(/^0x[a-fA-F0-9]{40}$/)) {
          toast.error('Invalid BSC wallet address format');
          return;
        }
      }

      // Validate email
      if (settings.admin_receiver_email && !settings.admin_receiver_email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
        toast.error('Invalid email format');
        return;
      }

      const payload: any = {
        admin_wallet_addresses: settings.admin_wallet_addresses, // Send as object, not stringified
      };

      if (settings.admin_receiver_email) {
        payload.admin_receiver_email = settings.admin_receiver_email;
      }

      const response = await adminService.updateSettings(payload);
      
      if (response.data.success) {
        toast.success('Settings saved successfully!');
      }
    } catch (error: any) {
      console.error('Failed to save settings:', error);
      toast.error(error.response?.data?.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleWalletChange = (network: string, value: string) => {
    setSettings(prev => ({
      ...prev,
      admin_wallet_addresses: {
        ...prev.admin_wallet_addresses,
        [network]: value
      }
    }));
  };

  if (loading) {
    return (
      <AdminRoute>
        <AdminLayout>
          <div className="flex items-center justify-center min-h-[60vh]">
            <RefreshCw className="w-8 h-8 text-[#0EA5E9] animate-spin" />
          </div>
        </AdminLayout>
      </AdminRoute>
    );
  }

  return (
    <AdminRoute>
      <AdminLayout>
        <div className="space-y-6 max-w-4xl mx-auto">
          {/* Header */}
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-2">
              Admin Settings
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Configure admin wallet addresses and notification settings
            </p>
          </div>

          {/* Admin Wallet Addresses */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl p-4 sm:p-6 space-y-6"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#0EA5E9] to-purple-500 flex items-center justify-center">
                <Wallet className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  Admin Wallet Addresses
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Configure wallet addresses where package purchase funds will be transferred
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Ethereum */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Ethereum Wallet Address
                </label>
                <input
                  type="text"
                  value={settings.admin_wallet_addresses.ethereum}
                  onChange={(e) => handleWalletChange('ethereum', e.target.value)}
                  placeholder="0x..."
                  className="w-full px-4 py-2.5 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#0EA5E9] font-mono text-sm"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Ethereum mainnet wallet address (receives USDT from package purchases)
                </p>
              </div>

              {/* Polygon */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Polygon Wallet Address
                </label>
                <input
                  type="text"
                  value={settings.admin_wallet_addresses.polygon}
                  onChange={(e) => handleWalletChange('polygon', e.target.value)}
                  placeholder="0x..."
                  className="w-full px-4 py-2.5 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#0EA5E9] font-mono text-sm"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Polygon mainnet wallet address
                </p>
              </div>

              {/* BSC */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  BSC Wallet Address
                </label>
                <input
                  type="text"
                  value={settings.admin_wallet_addresses.bsc}
                  onChange={(e) => handleWalletChange('bsc', e.target.value)}
                  placeholder="0x..."
                  className="w-full px-4 py-2.5 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#0EA5E9] font-mono text-sm"
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  Binance Smart Chain wallet address
                </p>
              </div>
            </div>

            {/* Info Box */}
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-blue-800 dark:text-blue-300">
                  <p className="font-medium mb-1">How it works:</p>
                  <ul className="list-disc list-inside space-y-1 text-xs">
                    <li>When admin approves a package purchase, funds are automatically transferred to the configured admin wallet</li>
                    <li>The internal balance is also added to the admin user account</li>
                    <li>If no wallet address is configured, only internal balance transfer occurs</li>
                    <li>Funds are transferred from user's blockchain wallet to admin's blockchain wallet</li>
                  </ul>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Admin Receiver Email */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl p-4 sm:p-6 space-y-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                <Mail className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  Admin Receiver Email
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Admin user email that receives package purchase funds
                </p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Email Address
              </label>
              <input
                type="email"
                value={settings.admin_receiver_email}
                onChange={(e) => setSettings(prev => ({ ...prev, admin_receiver_email: e.target.value }))}
                placeholder="admin@example.com"
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-lg text-gray-900 dark:text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#0EA5E9] text-sm"
              />
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                The admin user account with this email will receive internal balance from approved purchases
              </p>
            </div>
          </motion.div>

          {/* Save Button */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleSave}
            disabled={saving}
            className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-[#0EA5E9] to-purple-500 text-white rounded-lg font-medium hover:from-[#0EA5E9]/90 hover:to-purple-500/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg"
          >
            {saving ? (
              <>
                <RefreshCw className="w-5 h-5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                <span>Save Settings</span>
              </>
            )}
          </motion.button>
        </div>
      </AdminLayout>
    </AdminRoute>
  );
}

