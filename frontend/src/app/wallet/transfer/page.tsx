'use client';

import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { motion } from 'framer-motion';
import { 
  Send, 
  Search,
  User,
  CheckCircle,
  AlertCircle,
  Wallet
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { buildApiPath } from '@/config/env';

interface UserSearchResult {
  _id: string;
  username: string;
  email: string;
  walletAddress: string;
}

export default function TransferPage() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserSearchResult[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserSearchResult | null>(null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);

  const searchUsers = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    if (!searchQuery || searchQuery.length < 3) {
      toast.error('Enter at least 3 characters to search');
      return;
    }

    try {
      setSearching(true);
      const response = await fetch(buildApiPath(`/users/search?q=${encodeURIComponent(searchQuery)}`), {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await response.json();

      if (data.success) {
        setSearchResults(data.data || []);
        if (data.data.length === 0) {
          toast.error('No users found');
        }
      }
    } catch (error) {
      toast.error('Failed to search users');
      console.error(error);
    } finally {
      setSearching(false);
    }
  };

  const handleTransfer = async () => {
    if (!selectedUser) {
      toast.error('Please select a recipient');
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (!user || user.availableBalance < parseFloat(amount)) {
      toast.error('Insufficient balance');
      return;
    }

    setShowConfirmation(true);
  };

  const confirmTransfer = async () => {
    try {
      setLoading(true);
      const response = await fetch(buildApiPath('/wallet/transfer'), {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          toUserId: selectedUser?._id,
          amount: parseFloat(amount),
          note
        })
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Transfer completed successfully!');
        setAmount('');
        setNote('');
        setSelectedUser(null);
        setSearchQuery('');
        setSearchResults([]);
        setShowConfirmation(false);
      } else {
        toast.error(data.message || 'Transfer failed');
      }
    } catch (error) {
      toast.error('Failed to complete transfer');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const maxAmount = user?.availableBalance || 0;

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center">
            <Send className="w-6 h-6 text-blue-400" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white">Transfer Funds</h1>
            <p className="text-secondary-300">Send money to other users instantly</p>
          </div>
        </div>

        {/* Balance Card */}
        <div className="card p-6 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 border-blue-500/30">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-secondary-300">Available Balance</p>
              <p className="text-3xl font-bold text-white">${maxAmount.toFixed(2)}</p>
            </div>
            <Wallet className="w-12 h-12 text-blue-400" />
          </div>
        </div>

        {!showConfirmation ? (
          /* Transfer Form */
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card p-8 space-y-6"
          >
            {/* User Search */}
            <div className="space-y-3">
              <label className="block text-sm font-medium text-white">
                Search Recipient
              </label>
              <form onSubmit={(e) => { e.preventDefault(); searchUsers(); }} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by username or email..."
                    className="w-full pl-10 pr-4 py-3 bg-secondary-800 border border-secondary-700 rounded-xl text-white placeholder-secondary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/50"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searching}
                  className="px-6 py-3 bg-primary-500 hover:bg-primary-600 disabled:bg-secondary-700 rounded-xl text-white font-medium transition-colors"
                >
                  {searching ? 'Searching...' : 'Search'}
                </button>
              </form>

              {/* Search Results */}
              {searchResults.length > 0 && !selectedUser && (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {searchResults.map((result) => (
                    <button
                      key={result._id}
                      onClick={() => {
                        setSelectedUser(result);
                        setSearchResults([]);
                      }}
                      className="w-full p-4 bg-secondary-800 hover:bg-secondary-700 border border-secondary-700 hover:border-primary-500/50 rounded-xl transition-all text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary-500/20 rounded-full flex items-center justify-center">
                          <User className="w-5 h-5 text-primary-400" />
                        </div>
                        <div>
                          <p className="font-semibold text-white">{result.username}</p>
                          <p className="text-sm text-secondary-400">{result.email}</p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {/* Selected User */}
              {selectedUser && (
                <div className="p-4 bg-primary-500/10 border border-primary-500/30 rounded-xl">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary-500/20 rounded-full flex items-center justify-center">
                        <User className="w-5 h-5 text-primary-400" />
                      </div>
                      <div>
                        <p className="font-semibold text-white">{selectedUser.username}</p>
                        <p className="text-sm text-secondary-400">{selectedUser.email}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setSelectedUser(null)}
                      className="text-sm text-red-400 hover:text-red-300"
                    >
                      Change
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Amount Input */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-white">
                Transfer Amount
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Enter amount"
                  min="0.01"
                  max={maxAmount}
                  className="w-full px-4 py-4 bg-secondary-800 border border-secondary-700 rounded-xl text-white text-2xl font-bold placeholder-secondary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/50"
                />
                <button
                  onClick={() => setAmount(maxAmount.toString())}
                  className="absolute right-4 top-1/2 -translate-y-1/2 px-3 py-1 bg-primary-500 hover:bg-primary-600 rounded-lg text-white text-sm font-medium transition-colors"
                >
                  MAX
                </button>
              </div>
              <p className="text-xs text-secondary-400">Maximum: ${maxAmount.toFixed(2)}</p>
            </div>

            {/* Note (Optional) */}
            <div className="space-y-2">
              <label className="block text-sm font-medium text-white">
                Note (Optional)
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add a note to this transfer..."
                rows={3}
                className="w-full px-4 py-3 bg-secondary-800 border border-secondary-700 rounded-xl text-white placeholder-secondary-400 focus:outline-none focus:ring-2 focus:ring-primary-500/50 resize-none"
              />
            </div>

            {/* Info */}
            <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-blue-400 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-blue-300">
                  <p className="font-semibold mb-1">Transfer Information</p>
                  <ul className="space-y-1 text-blue-300/80">
                    <li>• Transfers are instant and free</li>
                    <li>• No blockchain transaction needed</li>
                    <li>• Funds are immediately available to recipient</li>
                    <li>• This action cannot be undone</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleTransfer}
              disabled={!selectedUser || !amount || parseFloat(amount) <= 0}
              className="w-full py-4 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 disabled:from-secondary-700 disabled:to-secondary-700 disabled:cursor-not-allowed text-white font-bold rounded-xl transition-all duration-300 shadow-lg"
            >
              Review Transfer
            </motion.button>
          </motion.div>
        ) : (
          /* Confirmation Modal */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="card p-8 space-y-6"
          >
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Send className="w-8 h-8 text-blue-400" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">Confirm Transfer</h2>
              <p className="text-secondary-300">Please review the details</p>
            </div>

            {/* Details */}
            <div className="space-y-4 bg-secondary-800/50 rounded-xl p-6">
              <div className="flex justify-between items-center">
                <span className="text-secondary-300">Recipient:</span>
                <div className="text-right">
                  <p className="text-white font-semibold">{selectedUser?.username}</p>
                  <p className="text-sm text-secondary-400">{selectedUser?.email}</p>
                </div>
              </div>
              <div className="flex justify-between">
                <span className="text-secondary-300">Amount:</span>
                <span className="text-white font-bold text-xl">${amount}</span>
              </div>
              {note && (
                <div className="border-t border-secondary-700 pt-4">
                  <p className="text-secondary-300 text-sm mb-2">Note:</p>
                  <p className="text-white text-sm bg-secondary-900 p-3 rounded-lg">{note}</p>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-4">
              <button
                onClick={() => setShowConfirmation(false)}
                className="flex-1 py-4 bg-secondary-700 hover:bg-secondary-600 text-white font-bold rounded-xl transition-colors"
              >
                Cancel
              </button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={confirmTransfer}
                disabled={loading}
                className="flex-1 py-4 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 disabled:from-secondary-700 disabled:to-secondary-700 text-white font-bold rounded-xl transition-all duration-300 shadow-lg"
              >
                {loading ? 'Processing...' : 'Confirm Transfer'}
              </motion.button>
            </div>
          </motion.div>
        )}
      </div>
    </DashboardLayout>
  );
}
