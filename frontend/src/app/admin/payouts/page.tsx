'use client';

import { useState, useEffect } from 'react';
import { AdminRoute } from '@/components/auth/AdminRoute';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { DollarSign, TrendingUp, Clock, CheckCircle, Download } from 'lucide-react';
import { WithdrawalApprovals } from '@/components/admin/WithdrawalApprovals';
import axios from 'axios';
import toast from 'react-hot-toast';
import { buildApiPath } from '@/config/env';

export default function PayoutAdminPage() {
  const [stats, setStats] = useState({
    pendingWithdrawals: 0,
    approvedToday: 0,
    totalPayoutsToday: 0,
    processingRate: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await axios.get(buildApiPath('/payout-admin/dashboard'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(response.data.data.statistics);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch dashboard');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminRoute>
      <AdminLayout>
        <div className="space-y-8">
          {/* Header */}
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Payout Admin Dashboard</h1>
            <p className="text-secondary-300">Manage withdrawals and process payouts</p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-secondary-300">Pending Withdrawals</h3>
                <Clock className="w-5 h-5 text-warning-400" />
              </div>
              <p className="text-2xl font-bold text-white">{stats.pendingWithdrawals}</p>
              <p className="text-sm text-warning-400 mt-2">Requires attention</p>
            </div>

            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-secondary-300">Approved Today</h3>
                <CheckCircle className="w-5 h-5 text-success-400" />
              </div>
              <p className="text-2xl font-bold text-white">{stats.approvedToday}</p>
              <p className="text-sm text-success-400 mt-2">Processed successfully</p>
            </div>

            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-secondary-300">Total Payouts Today</h3>
                <DollarSign className="w-5 h-5 text-primary-400" />
              </div>
              <p className="text-2xl font-bold text-white">{stats.totalPayoutsToday.toFixed(2)} USDT.z</p>
              <p className="text-sm text-primary-400 mt-2">Volume processed</p>
            </div>

            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-secondary-300">Processing Rate</h3>
                <TrendingUp className="w-5 h-5 text-success-400" />
              </div>
              <p className="text-2xl font-bold text-white">{stats.processingRate}%</p>
              <p className="text-sm text-secondary-400 mt-2">Efficiency rate</p>
            </div>
          </div>

          {/* Withdrawal Management */}
          <WithdrawalApprovals />
        </div>
      </AdminLayout>
    </AdminRoute>
  );
}
