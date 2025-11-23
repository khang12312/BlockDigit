'use client';

import { useState, useEffect } from 'react';
import { 
  DollarSign, 
  CheckCircle, 
  XCircle, 
  Clock,
  ExternalLink,
  AlertTriangle,
  Eye,
  Filter
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { buildApiPath } from '@/config/env';

interface WithdrawalRequest {
  _id: string;
  userId: {
    _id: string;
    username: string;
    email: string;
    firstName: string;
    lastName: string;
  };
  amount: number;
  toAddress: string;
  network: string;
  status: 'pending' | 'approved' | 'rejected' | 'processing' | 'completed';
  createdAt: string;
  processedAt?: string;
  txHash?: string;
  rejectionReason?: string;
}

export function WithdrawalApprovals() {
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [selectedWithdrawal, setSelectedWithdrawal] = useState<WithdrawalRequest | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    fetchWithdrawals();
  }, [statusFilter]);

  const fetchWithdrawals = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('accessToken');
      
      const response = await axios.get(buildApiPath(`/admin/withdrawals?status=${statusFilter}`), {
        headers: { Authorization: `Bearer ${token}` }
      });

      setWithdrawals(response.data.data.withdrawals || []);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch withdrawals');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (withdrawalId: string) => {
    if (!confirm('Are you sure you want to approve this withdrawal? This will process the blockchain transaction.')) return;

    try {
      const token = localStorage.getItem('accessToken');
      await axios.post(buildApiPath(`/admin/withdrawals/${withdrawalId}/approve`), {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Withdrawal approved and processing');
      fetchWithdrawals();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to approve withdrawal');
    }
  };

  const handleReject = async (withdrawalId: string) => {
    if (!rejectionReason.trim()) {
      toast.error('Please provide a rejection reason');
      return;
    }

    try {
      const token = localStorage.getItem('accessToken');
      await axios.post(buildApiPath(`/admin/withdrawals/${withdrawalId}/reject`), {
        reason: rejectionReason
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Withdrawal rejected');
      setShowDetailsModal(false);
      setRejectionReason('');
      fetchWithdrawals();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to reject withdrawal');
    }
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      pending: 'bg-warning-500/20 text-warning-400',
      approved: 'bg-success-500/20 text-success-400',
      rejected: 'bg-red-500/20 text-red-400',
      processing: 'bg-blue-500/20 text-blue-400',
      completed: 'bg-success-500/20 text-success-400'
    };

    const icons = {
      pending: Clock,
      approved: CheckCircle,
      rejected: XCircle,
      processing: Clock,
      completed: CheckCircle
    };

    const Icon = icons[status as keyof typeof icons] || Clock;

    return (
      <span className={`px-3 py-1 text-xs rounded-full ${styles[status as keyof typeof styles]} flex items-center gap-1 w-fit`}>
        <Icon className="w-3 h-3" />
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  const getNetworkBadge = (network: string) => {
    const colors = {
      ethereum: 'bg-blue-500/20 text-blue-400',
      polygon: 'bg-purple-500/20 text-purple-400',
      bsc: 'bg-yellow-500/20 text-yellow-400'
    };

    return (
      <span className={`px-2 py-1 text-xs rounded ${colors[network as keyof typeof colors] || colors.ethereum}`}>
        {network.toUpperCase()}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Withdrawal Approvals</h2>
          <p className="text-secondary-300 mt-1">Review and approve withdrawal requests</p>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex items-center gap-4">
          <Filter className="w-5 h-5 text-secondary-400" />
          <div className="flex gap-2 flex-wrap">
            {['pending', 'approved', 'rejected', 'processing', 'completed'].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  statusFilter === status
                    ? 'bg-primary-500 text-white'
                    : 'bg-secondary-700 text-secondary-300 hover:bg-secondary-600'
                }`}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Withdrawals List */}
      <div className="grid gap-4">
        {loading ? (
          <div className="card p-12 text-center text-secondary-400">
            Loading withdrawals...
          </div>
        ) : withdrawals.length === 0 ? (
          <div className="card p-12 text-center text-secondary-400">
            No {statusFilter} withdrawals found
          </div>
        ) : (
          withdrawals.map((withdrawal) => (
            <div key={withdrawal._id} className="card p-6 hover:bg-secondary-700/50 transition-colors">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                {/* User Info */}
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 h-12 w-12 rounded-full bg-primary-500/20 flex items-center justify-center">
                    <span className="text-primary-400 font-semibold text-lg">
                      {withdrawal.userId.firstName[0]}{withdrawal.userId.lastName[0]}
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-lg font-semibold text-white">
                        {withdrawal.userId.firstName} {withdrawal.userId.lastName}
                      </h3>
                      {getStatusBadge(withdrawal.status)}
                    </div>
                    <p className="text-sm text-secondary-400">@{withdrawal.userId.username}</p>
                    <p className="text-sm text-secondary-400">{withdrawal.userId.email}</p>
                  </div>
                </div>

                {/* Withdrawal Details */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
                  <div>
                    <p className="text-xs text-secondary-400 mb-1">Amount</p>
                    <p className="text-lg font-bold text-white">{withdrawal.amount} USDT.z</p>
                  </div>
                  <div>
                    <p className="text-xs text-secondary-400 mb-1">Network</p>
                    {getNetworkBadge(withdrawal.network)}
                  </div>
                  <div>
                    <p className="text-xs text-secondary-400 mb-1">Requested</p>
                    <p className="text-sm text-white">
                      {new Date(withdrawal.createdAt).toLocaleDateString()}
                    </p>
                    <p className="text-xs text-secondary-400">
                      {new Date(withdrawal.createdAt).toLocaleTimeString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-secondary-400 mb-1">To Address</p>
                    <p className="text-xs text-white font-mono break-all">
                      {withdrawal.toAddress.slice(0, 10)}...{withdrawal.toAddress.slice(-8)}
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setSelectedWithdrawal(withdrawal);
                      setShowDetailsModal(true);
                    }}
                    className="btn btn-outline btn-sm"
                  >
                    <Eye className="w-4 h-4 mr-1" />
                    Details
                  </button>
                  {withdrawal.status === 'pending' && (
                    <>
                      <button
                        onClick={() => handleApprove(withdrawal._id)}
                        className="btn btn-success btn-sm"
                      >
                        <CheckCircle className="w-4 h-4 mr-1" />
                        Approve
                      </button>
                      <button
                        onClick={() => {
                          setSelectedWithdrawal(withdrawal);
                          setShowDetailsModal(true);
                        }}
                        className="btn btn-danger btn-sm"
                      >
                        <XCircle className="w-4 h-4 mr-1" />
                        Reject
                      </button>
                    </>
                  )}
                  {withdrawal.txHash && (
                    <a
                      href={`https://etherscan.io/tx/${withdrawal.txHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline btn-sm"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>

              {/* Rejection Reason */}
              {withdrawal.status === 'rejected' && withdrawal.rejectionReason && (
                <div className="mt-4 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-400 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-red-400">Rejection Reason</p>
                      <p className="text-sm text-red-300 mt-1">{withdrawal.rejectionReason}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {/* Details Modal */}
      {showDetailsModal && selectedWithdrawal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-white mb-4">Withdrawal Details</h3>
            
            <div className="space-y-4">
              {/* User Info */}
              <div className="p-4 bg-secondary-700/50 rounded-lg">
                <h4 className="text-sm font-medium text-secondary-300 mb-2">User Information</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-secondary-400">Name</p>
                    <p className="text-sm text-white">
                      {selectedWithdrawal.userId.firstName} {selectedWithdrawal.userId.lastName}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-secondary-400">Username</p>
                    <p className="text-sm text-white">@{selectedWithdrawal.userId.username}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-xs text-secondary-400">Email</p>
                    <p className="text-sm text-white">{selectedWithdrawal.userId.email}</p>
                  </div>
                </div>
              </div>

              {/* Withdrawal Info */}
              <div className="p-4 bg-secondary-700/50 rounded-lg">
                <h4 className="text-sm font-medium text-secondary-300 mb-2">Withdrawal Information</h4>
                <div className="space-y-3">
                  <div>
                    <p className="text-xs text-secondary-400">Amount</p>
                    <p className="text-lg font-bold text-white">{selectedWithdrawal.amount} USDT.z</p>
                  </div>
                  <div>
                    <p className="text-xs text-secondary-400">Network</p>
                    {getNetworkBadge(selectedWithdrawal.network)}
                  </div>
                  <div>
                    <p className="text-xs text-secondary-400">Destination Address</p>
                    <p className="text-sm text-white font-mono break-all">{selectedWithdrawal.toAddress}</p>
                  </div>
                  <div>
                    <p className="text-xs text-secondary-400">Status</p>
                    {getStatusBadge(selectedWithdrawal.status)}
                  </div>
                  <div>
                    <p className="text-xs text-secondary-400">Requested At</p>
                    <p className="text-sm text-white">
                      {new Date(selectedWithdrawal.createdAt).toLocaleString()}
                    </p>
                  </div>
                  {selectedWithdrawal.txHash && (
                    <div>
                      <p className="text-xs text-secondary-400">Transaction Hash</p>
                      <a
                        href={`https://etherscan.io/tx/${selectedWithdrawal.txHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-primary-400 hover:text-primary-300 flex items-center gap-1"
                      >
                        {selectedWithdrawal.txHash.slice(0, 20)}...
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </div>
              </div>

              {/* Rejection Form */}
              {selectedWithdrawal.status === 'pending' && (
                <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
                  <h4 className="text-sm font-medium text-red-400 mb-2">Reject Withdrawal</h4>
                  <textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Enter rejection reason..."
                    className="input w-full h-24 resize-none"
                  />
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowDetailsModal(false);
                    setRejectionReason('');
                  }}
                  className="btn btn-outline flex-1"
                >
                  Close
                </button>
                {selectedWithdrawal.status === 'pending' && (
                  <>
                    <button
                      onClick={() => handleReject(selectedWithdrawal._id)}
                      className="btn btn-danger flex-1"
                      disabled={!rejectionReason.trim()}
                    >
                      <XCircle className="w-4 h-4 mr-2" />
                      Reject
                    </button>
                    <button
                      onClick={() => {
                        handleApprove(selectedWithdrawal._id);
                        setShowDetailsModal(false);
                      }}
                      className="btn btn-success flex-1"
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Approve
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
