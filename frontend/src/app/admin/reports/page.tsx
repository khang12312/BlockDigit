'use client';

import { useState, useEffect } from 'react';
import { AdminRoute } from '@/components/auth/AdminRoute';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Download, FileText, Users, DollarSign, TrendingUp } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export default function ReportAdminPage() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    kycApproved: 0,
    totalWithdrawals: 0,
    totalVolume: 0
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await axios.get(`${API_BASE}/report-admin/dashboard`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(response.data.data.statistics);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch dashboard');
    }
  };

  const handleExport = async (type: string) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('accessToken');
      const response = await axios.get(`${API_BASE}/report-admin/export/${type}?format=csv`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${type}-report.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      
      toast.success(`${type} report downloaded successfully`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to export report');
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
            <h1 className="text-3xl font-bold text-white mb-2">Report Admin Dashboard</h1>
            <p className="text-secondary-300">Export and analyze platform data</p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-secondary-300">Total Users</h3>
                <Users className="w-5 h-5 text-primary-400" />
              </div>
              <p className="text-2xl font-bold text-white">{stats.totalUsers}</p>
            </div>

            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-secondary-300">KYC Approved</h3>
                <Users className="w-5 h-5 text-success-400" />
              </div>
              <p className="text-2xl font-bold text-white">{stats.kycApproved}</p>
            </div>

            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-secondary-300">Total Withdrawals</h3>
                <TrendingUp className="w-5 h-5 text-warning-400" />
              </div>
              <p className="text-2xl font-bold text-white">{stats.totalWithdrawals}</p>
            </div>

            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-secondary-300">Total Volume</h3>
                <DollarSign className="w-5 h-5 text-success-400" />
              </div>
              <p className="text-2xl font-bold text-white">{stats.totalVolume.toFixed(2)} USDT.z</p>
            </div>
          </div>

          {/* Export Reports */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="card p-6">
              <div className="flex items-center gap-3 mb-4">
                <FileText className="w-6 h-6 text-primary-400" />
                <div>
                  <h3 className="text-lg font-semibold text-white">Transaction Report</h3>
                  <p className="text-sm text-secondary-400">Export all transaction data</p>
                </div>
              </div>
              <button
                onClick={() => handleExport('transactions')}
                disabled={loading}
                className="btn btn-primary w-full"
              >
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </button>
            </div>

            <div className="card p-6">
              <div className="flex items-center gap-3 mb-4">
                <FileText className="w-6 h-6 text-success-400" />
                <div>
                  <h3 className="text-lg font-semibold text-white">KYC Report</h3>
                  <p className="text-sm text-secondary-400">Export KYC verification data</p>
                </div>
              </div>
              <button
                onClick={() => handleExport('kyc')}
                disabled={loading}
                className="btn btn-primary w-full"
              >
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </button>
            </div>

            <div className="card p-6">
              <div className="flex items-center gap-3 mb-4">
                <FileText className="w-6 h-6 text-warning-400" />
                <div>
                  <h3 className="text-lg font-semibold text-white">Referral Report</h3>
                  <p className="text-sm text-secondary-400">Export referral data</p>
                </div>
              </div>
              <button
                onClick={() => handleExport('referrals')}
                disabled={loading}
                className="btn btn-primary w-full"
              >
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </button>
            </div>

            <div className="card p-6">
              <div className="flex items-center gap-3 mb-4">
                <FileText className="w-6 h-6 text-blue-400" />
                <div>
                  <h3 className="text-lg font-semibold text-white">Mining Report</h3>
                  <p className="text-sm text-secondary-400">Export mining statistics</p>
                </div>
              </div>
              <button
                onClick={() => handleExport('mining')}
                disabled={loading}
                className="btn btn-primary w-full"
              >
                <Download className="w-4 h-4 mr-2" />
                Export CSV
              </button>
            </div>
          </div>

          {/* Info */}
          <div className="card p-6 bg-blue-500/10 border border-blue-500/20">
            <div className="flex items-start gap-3">
              <FileText className="w-5 h-5 text-blue-400 mt-0.5" />
              <div>
                <h4 className="font-semibold text-white mb-1">Read-Only Access</h4>
                <p className="text-sm text-secondary-300">
                  As a Report Admin, you have read-only access to all data. You can export reports but cannot modify any information.
                </p>
              </div>
            </div>
          </div>
        </div>
      </AdminLayout>
    </AdminRoute>
  );
}
