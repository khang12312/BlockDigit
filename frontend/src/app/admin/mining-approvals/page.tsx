'use client';

import { useState, useEffect } from 'react';
import { AdminRoute } from '@/components/auth/AdminRoute';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { adminService } from '@/lib/api/admin';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { 
  Package, 
  User, 
  DollarSign, 
  CheckCircle, 
  XCircle, 
  Clock,
  RefreshCw,
  AlertCircle,
  TrendingUp
} from 'lucide-react';

interface MiningRequest {
  id: number;
  status: string;
  amount: number;
  currency: string;
  payment_method?: string;
  created_at: string;
  updated_at?: string;
  user?: {
    id: number;
    username: string;
    email: string;
    first_name?: string;
    last_name?: string;
    balance?: number;
    kyc_status?: string;
  };
  package?: {
    id: number;
    name: string;
    type?: string;
    price: number;
    hash_rate?: number;
    duration_days: number;
    daily_reward?: number;
  };
  metadata?: {
    package_name?: string;
    package_type?: string;
    duration_days?: number;
    hash_rate?: number;
  };
}

export default function MiningApprovalsPage() {
  const [requests, setRequests] = useState<MiningRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<string>('pending');
  const [stats, setStats] = useState({ pending: 0, active: 0, rejected: 0 });
  const [selectedRequest, setSelectedRequest] = useState<MiningRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [processing, setProcessing] = useState<number | null>(null);

  const fetchRequests = async () => {
    try {
      setRefreshing(true);
      const response = await adminService.getMiningApprovals(
        filter === 'all' ? undefined : filter,
        { limit: 100, offset: 0 }
      );
      
      if (response.data.success || response.data.data) {
        const requestsData = response.data.data?.requests || response.data.data || [];
        const counts = response.data.data?.counts || response.data.stats || response.data.summary || {};
        
        // Handle both array and object with rows
        const requestsList = Array.isArray(requestsData) 
          ? requestsData 
          : (requestsData.rows || requestsData);
        
        setRequests(requestsList || []);
        
        // Calculate stats from data if not provided
        if (counts && (counts.pending !== undefined || counts.approved !== undefined || counts.rejected !== undefined)) {
          setStats({
            pending: counts.pending || 0,
            active: counts.approved || counts.active || 0,
            rejected: counts.rejected || 0
          });
        } else if (requestsList && requestsList.length > 0) {
          // Fallback: calculate from data
          setStats({
            pending: requestsList.filter((r: MiningRequest) => r.status === 'pending').length,
            active: requestsList.filter((r: MiningRequest) => r.status === 'approved' || r.status === 'active').length,
            rejected: requestsList.filter((r: MiningRequest) => r.status === 'rejected' || r.status === 'cancelled').length
          });
        } else {
          setStats({ pending: 0, active: 0, rejected: 0 });
        }
      }
    } catch (error: any) {
      console.error('Failed to fetch mining approvals:', error);
      toast.error(error.response?.data?.message || error.response?.data?.error || 'Failed to load package approvals');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [filter]);

  const handleApprove = async (requestId: number) => {
    try {
      setProcessing(requestId);
      const response = await adminService.approveMining(requestId);
      
      if (response.data.success) {
        toast.success(response.data.message || 'Mining request approved successfully!');
        fetchRequests();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to approve request');
    } finally {
      setProcessing(null);
    }
  };

  const handleReject = async () => {
    if (!selectedRequest || !rejectReason.trim()) {
      toast.error('Please provide a rejection reason');
      return;
    }

    try {
      setProcessing(selectedRequest.id);
      const response = await adminService.rejectMining(selectedRequest.id, rejectReason);
      
      if (response.data.success) {
        toast.success(response.data.message || 'Mining request rejected successfully!');
        setShowRejectModal(false);
        setSelectedRequest(null);
        setRejectReason('');
        fetchRequests();
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to reject request');
    } finally {
      setProcessing(null);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'N/A';
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; className: string; icon: any }> = {
      pending: { label: 'Pending', className: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30', icon: Clock },
      approved: { label: 'Approved', className: 'bg-green-500/20 text-green-400 border-green-500/30', icon: CheckCircle },
      active: { label: 'Active', className: 'bg-green-500/20 text-green-400 border-green-500/30', icon: CheckCircle },
      rejected: { label: 'Rejected', className: 'bg-red-500/20 text-red-400 border-red-500/30', icon: XCircle },
      cancelled: { label: 'Cancelled', className: 'bg-red-500/20 text-red-400 border-red-500/30', icon: XCircle },
    };

    const statusInfo = statusMap[status] || statusMap.pending;
    const Icon = statusInfo.icon;

    return (
      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium border ${statusInfo.className}`}>
        <Icon className="w-3 h-3" />
        {statusInfo.label}
      </span>
    );
  };

  if (loading) {
    return (
      <AdminRoute>
        <AdminLayout>
          <div className="flex items-center justify-center min-h-screen">
            <RefreshCw className="w-8 h-8 text-[#0EA5E9] animate-spin" />
          </div>
        </AdminLayout>
      </AdminRoute>
    );
  }

  return (
    <AdminRoute>
      <AdminLayout>
        <div className="space-y-6">
          <div className="max-w-7xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-2">
                  Package Approvals
                </h1>
                <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">
                  Review and approve/reject package purchase requests. Approved packages automatically transfer funds to admin address.
                </p>
              </div>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => fetchRequests()}
                disabled={refreshing}
                className="px-4 py-2 bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl text-gray-700 dark:text-white hover:bg-gray-100 dark:hover:bg-white/10 transition-all flex items-center gap-2 disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh</span>
              </motion.button>
            </div>

            {/* Stats - Gradient Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gradient-to-br from-yellow-500 to-orange-500 rounded-xl p-6 text-white shadow-lg"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm opacity-90">Pending</p>
                    <p className="text-3xl font-bold">{stats.pending}</p>
                  </div>
                  <div className="text-4xl opacity-80">⏳</div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl p-6 text-white shadow-lg"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm opacity-90">Approved</p>
                    <p className="text-3xl font-bold">{stats.active}</p>
                  </div>
                  <div className="text-4xl opacity-80">✅</div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="bg-gradient-to-br from-red-500 to-pink-500 rounded-xl p-6 text-white shadow-lg"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm opacity-90">Rejected</p>
                    <p className="text-3xl font-bold">{stats.rejected}</p>
                  </div>
                  <div className="text-4xl opacity-80">❌</div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl p-6 text-white shadow-lg"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm opacity-90">Total</p>
                    <p className="text-3xl font-bold">{requests.length}</p>
                  </div>
                  <div className="text-4xl opacity-80">📦</div>
                </div>
              </motion.div>
            </div>

            {/* Filters - Gradient Buttons */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <div className="flex flex-wrap gap-2">
                {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => {
                  const filterStyles: { [key: string]: { active: string; inactive: string; icon: string } } = {
                    all: {
                      active: 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md',
                      inactive: 'bg-gray-100 text-gray-700 hover:bg-gray-200',
                      icon: '📋'
                    },
                    pending: {
                      active: 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white shadow-md',
                      inactive: 'bg-gray-100 text-gray-700 hover:bg-gray-200',
                      icon: '⏳'
                    },
                    approved: {
                      active: 'bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-md',
                      inactive: 'bg-gray-100 text-gray-700 hover:bg-gray-200',
                      icon: '✅'
                    },
                    rejected: {
                      active: 'bg-gradient-to-r from-red-500 to-pink-500 text-white shadow-md',
                      inactive: 'bg-gray-100 text-gray-700 hover:bg-gray-200',
                      icon: '❌'
                    }
                  };
                  
                  const styles = filterStyles[f] || filterStyles.all;
                  
                  return (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      className={`px-5 py-2.5 rounded-lg font-semibold transition-all duration-200 transform hover:scale-105 ${
                        filter === f ? styles.active : styles.inactive
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {styles.icon}
                        {f.charAt(0).toUpperCase() + f.slice(1)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Requests List */}
            <div className="space-y-4">
              {requests.length === 0 ? (
                <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl p-8 sm:p-12 text-center">
                  <Package className="w-12 h-12 sm:w-16 sm:h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg sm:text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    No Package Requests
                  </h3>
                  <p className="text-sm sm:text-base text-gray-600 dark:text-gray-400">
                    {filter === 'all' 
                      ? 'No package purchase requests found' 
                      : `No ${filter} package requests found`}
                  </p>
                </div>
              ) : (
                requests.map((request) => (
                  <motion.div
                    key={request.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow cursor-pointer"
                    onClick={() => {
                      setSelectedRequest(request);
                      setShowDetailsModal(true);
                    }}
                  >
                    <div className="flex flex-col gap-4">
                      {/* Header - Mobile Optimized */}
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                        <div className="flex items-start gap-3 sm:gap-4">
                          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-br from-[#0EA5E9] to-purple-500 flex items-center justify-center flex-shrink-0">
                            <Package className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white truncate">
                              {request.package?.name || request.metadata?.package_name || 'Unknown Package'}
                            </h3>
                            <div className="flex flex-col gap-0.5 mt-1">
                              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                                ID: #{request.id}
                              </p>
                              {(request.metadata?.package_type || request.package?.type) && (
                                <p className="text-xs text-gray-400 dark:text-gray-500">
                                  Type: {request.metadata?.package_type || request.package?.type || 'Regular'}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex-shrink-0">
                          {getStatusBadge(request.status)}
                        </div>
                      </div>

                        {/* Details Grid - Responsive */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                          <div className="p-3 sm:p-4 bg-gray-50 dark:bg-white/5 rounded-xl">
                            <div className="flex items-center gap-2 mb-2">
                              <User className="w-4 h-4 text-gray-500 flex-shrink-0" />
                              <span className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">User</span>
                            </div>
                            <p className="text-sm sm:text-base font-semibold text-gray-900 dark:text-white truncate">
                              {request.user?.username || 'N/A'}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                              {request.user?.email || 'N/A'}
                            </p>
                            {request.user?.balance !== undefined && (
                              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                Balance: ${parseFloat(request.user.balance.toString()).toFixed(2)}
                              </p>
                            )}
                            {request.user?.kyc_status && (
                              <p className="text-xs mt-1">
                                KYC: <span className={`${request.user.kyc_status === 'approved' ? 'text-green-500' : 'text-yellow-500'}`}>
                                  {request.user.kyc_status}
                                </span>
                              </p>
                            )}
                          </div>

                          <div className="p-3 sm:p-4 bg-gray-50 dark:bg-white/5 rounded-xl">
                            <div className="flex items-center gap-2 mb-2">
                              <DollarSign className="w-4 h-4 text-gray-500 flex-shrink-0" />
                              <span className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">Package Details</span>
                            </div>
                            <p className="text-sm sm:text-base font-semibold text-gray-900 dark:text-white">
                              ${(request.amount || request.package?.price || 0).toFixed(2)}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              Duration: {request.package?.duration_days || request.metadata?.duration_days || 0} days
                            </p>
                            {request.package?.hash_rate && (
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                Hash: {request.package.hash_rate.toLocaleString()} H/s
                              </p>
                            )}
                            {request.package?.daily_reward && (
                              <p className="text-xs text-green-500 dark:text-green-400 font-medium">
                                Daily: ${request.package.daily_reward.toFixed(2)}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          <Clock className="w-3 h-3 inline mr-1" />
                          Submitted: {formatDate(request.created_at)}
                        </div>

                        {/* Action Buttons - Responsive */}
                        {request.status === 'pending' && (
                          <div 
                            className="flex flex-col sm:flex-row gap-2 pt-4 border-t border-gray-200"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <motion.button
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleApprove(request.id);
                              }}
                              disabled={processing === request.id}
                              className="flex-1 px-4 py-2.5 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg font-semibold hover:from-green-600 hover:to-green-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg"
                            >
                              {processing === request.id ? (
                                <>
                                  <RefreshCw className="w-4 h-4 animate-spin" />
                                  <span>Processing...</span>
                                </>
                              ) : (
                                <>
                                  <CheckCircle className="w-4 h-4" />
                                  <span>Approve</span>
                                </>
                              )}
                            </motion.button>
                            <motion.button
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedRequest(request);
                                setShowRejectModal(true);
                              }}
                              disabled={processing === request.id}
                              className="flex-1 px-4 py-2.5 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg font-semibold hover:from-red-600 hover:to-red-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg"
                            >
                              <XCircle className="w-4 h-4" />
                              <span>Reject</span>
                            </motion.button>
                          </div>
                        )}
                      </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Package Details Modal */}
        {showDetailsModal && selectedRequest && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowDetailsModal(false)}>
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white sticky top-0 z-10">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold">Package Review</h2>
                    <p className="text-blue-100 mt-1">
                      {selectedRequest.user?.first_name} {selectedRequest.user?.last_name} ({selectedRequest.user?.username})
                    </p>
                  </div>
                  <button
                    onClick={() => setShowDetailsModal(false)}
                    className="text-white hover:bg-white/20 rounded-full p-2 transition-colors"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Modal Content */}
              <div className="p-6 space-y-6">
                {/* Package Information */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Package Information</h3>
                  <div className="grid grid-cols-2 gap-4 bg-gray-50 rounded-lg p-4">
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Package Name</p>
                      <p className="font-semibold text-gray-900">{selectedRequest.package?.name || selectedRequest.metadata?.package_name || 'Unknown'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Package Type</p>
                      <p className="font-semibold text-gray-900">{selectedRequest.package?.type || selectedRequest.metadata?.package_type || 'Regular'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Amount</p>
                      <p className="font-semibold text-gray-900">${(selectedRequest.amount || selectedRequest.package?.price || 0).toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Duration</p>
                      <p className="font-semibold text-gray-900">{selectedRequest.package?.duration_days || selectedRequest.metadata?.duration_days || 0} days</p>
                    </div>
                    {selectedRequest.package?.hash_rate && (
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Hash Rate</p>
                        <p className="font-semibold text-gray-900">{selectedRequest.package.hash_rate.toLocaleString()} H/s</p>
                      </div>
                    )}
                    {selectedRequest.package?.daily_reward && (
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Daily Reward</p>
                        <p className="font-semibold text-green-600">${selectedRequest.package.daily_reward.toFixed(2)}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* User Information */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4">User Information</h3>
                  <div className="grid grid-cols-2 gap-4 bg-gray-50 rounded-lg p-4">
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Username</p>
                      <p className="font-semibold text-gray-900">@{selectedRequest.user?.username || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Email</p>
                      <p className="font-semibold text-gray-900">{selectedRequest.user?.email || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Full Name</p>
                      <p className="font-semibold text-gray-900">
                        {selectedRequest.user?.first_name} {selectedRequest.user?.last_name || 'N/A'}
                      </p>
                    </div>
                    {selectedRequest.user?.balance !== undefined && (
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Balance</p>
                        <p className="font-semibold text-gray-900">${parseFloat(selectedRequest.user.balance.toString()).toFixed(2)}</p>
                      </div>
                    )}
                    {selectedRequest.user?.kyc_status && (
                      <div>
                        <p className="text-sm text-gray-500 mb-1">KYC Status</p>
                        <p className={`font-semibold ${selectedRequest.user.kyc_status === 'approved' ? 'text-green-600' : 'text-yellow-600'}`}>
                          {selectedRequest.user.kyc_status}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Status Information */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Request Status</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-blue-50 rounded-lg p-4">
                      <p className="text-sm text-blue-600 mb-1">Request ID</p>
                      <p className="text-2xl font-bold text-blue-900">#{selectedRequest.id}</p>
                    </div>
                    <div className="bg-purple-50 rounded-lg p-4">
                      <p className="text-sm text-purple-600 mb-1">Status</p>
                      <p className="text-lg font-bold text-purple-900 capitalize">{selectedRequest.status}</p>
                    </div>
                    <div className="bg-green-50 rounded-lg p-4">
                      <p className="text-sm text-green-600 mb-1">Submitted</p>
                      <p className="text-lg font-bold text-green-900">{formatDate(selectedRequest.created_at)}</p>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                {selectedRequest.status === 'pending' && (
                  <div className="flex gap-4 pt-4 border-t border-gray-200">
                    <button
                      onClick={() => {
                        handleApprove(selectedRequest.id);
                        setShowDetailsModal(false);
                      }}
                      disabled={processing === selectedRequest.id}
                      className="flex-1 bg-gradient-to-r from-green-500 to-green-600 text-white py-3 rounded-lg font-semibold hover:from-green-600 hover:to-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg"
                    >
                      {processing === selectedRequest.id ? (
                        <>
                          <RefreshCw className="w-5 h-5 animate-spin" />
                          <span>Processing...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle className="w-5 h-5" />
                          <span>Approve Package</span>
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => {
                        setShowDetailsModal(false);
                        setShowRejectModal(true);
                      }}
                      disabled={processing === selectedRequest.id}
                      className="flex-1 bg-gradient-to-r from-red-500 to-red-600 text-white py-3 rounded-lg font-semibold hover:from-red-600 hover:to-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg"
                    >
                      <XCircle className="w-5 h-5" />
                      <span>Reject Package</span>
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}

        {/* Reject Modal */}
        {showRejectModal && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowRejectModal(false)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="bg-gradient-to-r from-red-500 to-pink-500 p-6 text-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                      <AlertCircle className="w-5 h-5 text-white" />
                    </div>
                    <h3 className="text-xl font-bold">Reject Package Request</h3>
                  </div>
                  <button
                    onClick={() => {
                      setShowRejectModal(false);
                      setSelectedRequest(null);
                      setRejectReason('');
                    }}
                    className="text-white hover:bg-white/20 rounded-full p-2 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
              
              <div className="p-6">

                <p className="text-sm text-gray-600 mb-4">
                  Please provide a reason for rejecting this package purchase request. The user will be refunded.
                </p>

                {selectedRequest && (
                  <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Package</p>
                        <p className="font-semibold text-gray-900">{selectedRequest.package?.name || 'Unknown'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500 mb-1">User</p>
                        <p className="font-semibold text-gray-900">{selectedRequest.user?.email || 'N/A'}</p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-xs text-gray-500 mb-1">Amount</p>
                        <p className="font-semibold text-gray-900">${(selectedRequest.amount || 0).toFixed(2)}</p>
                      </div>
                    </div>
                  </div>
                )}

                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Enter rejection reason (required)..."
                  className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-gray-900 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent mb-4 min-h-[120px] text-sm resize-none"
                  required
                  autoFocus
                />

                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setShowRejectModal(false);
                      setSelectedRequest(null);
                      setRejectReason('');
                    }}
                    className="flex-1 px-4 py-3 bg-gray-100 text-gray-700 rounded-lg font-semibold hover:bg-gray-200 transition-all"
                  >
                    Cancel
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleReject}
                    disabled={!rejectReason.trim() || processing !== null}
                    className="flex-1 px-4 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg font-semibold hover:from-red-600 hover:to-red-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg"
                  >
                    {processing !== null && <RefreshCw className="w-4 h-4 animate-spin" />}
                    Reject Request
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AdminLayout>
    </AdminRoute>
  );
}

