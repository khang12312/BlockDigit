'use client';

import { useState, useEffect } from 'react';
import { 
  Users, 
  Search, 
  Filter, 
  Edit, 
  Ban, 
  CheckCircle,
  XCircle,
  Eye,
  DollarSign,
  Shield,
  Mail,
  Phone,
  Calendar,
  TrendingUp
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { buildApiPath } from '@/config/env';

interface User {
  _id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  country?: string;
  isActive: boolean;
  kycStatus: string;
  role: string;
  availableBalance: number;
  totalEarnings: number;
  miningStatus: string;
  createdAt: string;
  lastLogin?: string;
}

export function UserManagement() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [kycFilter, setKycFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showAddBalanceModal, setShowAddBalanceModal] = useState(false);
  const [balanceAmount, setBalanceAmount] = useState('');

  useEffect(() => {
    fetchUsers();
  }, [page, statusFilter, kycFilter, search]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('accessToken');
      
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        ...(search && { search }),
        ...(statusFilter !== 'all' && { status: statusFilter }),
        ...(kycFilter !== 'all' && { kycStatus: kycFilter })
      });

      const response = await axios.get(buildApiPath(`/admin/users?${params}`), {
        headers: { Authorization: `Bearer ${token}` }
      });

      setUsers(response.data.data.users);
      setTotalPages(response.data.data.pagination.totalPages);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const handleSuspendUser = async (userId: string) => {
    if (!confirm('Are you sure you want to suspend this user?')) return;

    try {
      const token = localStorage.getItem('accessToken');
      await axios.post(buildApiPath(`/admin/users/${userId}/suspend`), {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('User suspended successfully');
      fetchUsers();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to suspend user');
    }
  };

  const handleActivateUser = async (userId: string) => {
    try {
      const token = localStorage.getItem('accessToken');
      await axios.post(buildApiPath(`/admin/users/${userId}/activate`), {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('User activated successfully');
      fetchUsers();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to activate user');
    }
  };

  const handleAddBalance = async () => {
    if (!selectedUser || !balanceAmount) return;

    try {
      const token = localStorage.getItem('accessToken');
      await axios.post(buildApiPath(`/admin/users/${selectedUser._id}/add-balance`), {
        amount: parseFloat(balanceAmount),
        reason: 'Admin adjustment'
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Balance added successfully');
      setShowAddBalanceModal(false);
      setBalanceAmount('');
      fetchUsers();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to add balance');
    }
  };

  const getStatusBadge = (isActive: boolean) => {
    return isActive ? (
      <span className="px-2 py-1 text-xs rounded-full bg-success-500/20 text-success-400 flex items-center gap-1">
        <CheckCircle className="w-3 h-3" />
        Active
      </span>
    ) : (
      <span className="px-2 py-1 text-xs rounded-full bg-red-500/20 text-red-400 flex items-center gap-1">
        <XCircle className="w-3 h-3" />
        Suspended
      </span>
    );
  };

  const getKYCBadge = (status: string) => {
    const colors = {
      approved: 'bg-success-500/20 text-success-400',
      pending: 'bg-warning-500/20 text-warning-400',
      rejected: 'bg-red-500/20 text-red-400',
      none: 'bg-secondary-500/20 text-secondary-400'
    };
    return (
      <span className={`px-2 py-1 text-xs rounded-full ${colors[status as keyof typeof colors] || colors.none}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">User Management</h2>
          <p className="text-secondary-300 mt-1">Manage all platform users</p>
        </div>
        <button className="btn btn-primary">
          <Users className="w-5 h-5 mr-2" />
          Export Users
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Search */}
          <div className="md:col-span-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-secondary-400" />
              <input
                type="text"
                placeholder="Search by name, email, username..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input pl-10 w-full"
              />
            </div>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input w-full"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Suspended</option>
            </select>
          </div>

          {/* KYC Filter */}
          <div>
            <select
              value={kycFilter}
              onChange={(e) => setKycFilter(e.target.value)}
              className="input w-full"
            >
              <option value="all">All KYC</option>
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
              <option value="rejected">Rejected</option>
              <option value="none">None</option>
            </select>
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-secondary-700/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-300 uppercase tracking-wider">
                  User
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-300 uppercase tracking-wider">
                  Contact
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-300 uppercase tracking-wider">
                  Balance
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-300 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-300 uppercase tracking-wider">
                  KYC
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-300 uppercase tracking-wider">
                  Joined
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-secondary-300 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary-700">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-secondary-400">
                    Loading users...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-secondary-400">
                    No users found
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user._id} className="hover:bg-secondary-700/30 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 rounded-full bg-primary-500/20 flex items-center justify-center">
                          <span className="text-primary-400 font-semibold">
                            {user.firstName[0]}{user.lastName[0]}
                          </span>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-white">{user.firstName} {user.lastName}</div>
                          <div className="text-sm text-secondary-400">@{user.username}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-white flex items-center gap-1">
                        <Mail className="w-4 h-4 text-secondary-400" />
                        {user.email}
                      </div>
                      {user.phoneNumber && (
                        <div className="text-sm text-secondary-400 flex items-center gap-1 mt-1">
                          <Phone className="w-4 h-4" />
                          {user.phoneNumber}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-semibold text-white">{user.availableBalance.toFixed(2)} USDT.z</div>
                      <div className="text-xs text-secondary-400">Total: {user.totalEarnings.toFixed(2)}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(user.isActive)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getKYCBadge(user.kycStatus)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-secondary-400">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => {
                            setSelectedUser(user);
                            setShowEditModal(true);
                          }}
                          className="text-primary-400 hover:text-primary-300"
                          title="View Details"
                        >
                          <Eye className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedUser(user);
                            setShowAddBalanceModal(true);
                          }}
                          className="text-success-400 hover:text-success-300"
                          title="Add Balance"
                        >
                          <DollarSign className="w-5 h-5" />
                        </button>
                        {user.isActive ? (
                          <button
                            onClick={() => handleSuspendUser(user._id)}
                            className="text-red-400 hover:text-red-300"
                            title="Suspend User"
                          >
                            <Ban className="w-5 h-5" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleActivateUser(user._id)}
                            className="text-success-400 hover:text-success-300"
                            title="Activate User"
                          >
                            <CheckCircle className="w-5 h-5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-4 border-t border-secondary-700 flex items-center justify-between">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="btn btn-outline btn-sm"
            >
              Previous
            </button>
            <span className="text-sm text-secondary-300">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="btn btn-outline btn-sm"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Add Balance Modal */}
      {showAddBalanceModal && selectedUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-white mb-4">Add Balance</h3>
            <p className="text-secondary-300 mb-4">
              Add balance to {selectedUser.firstName} {selectedUser.lastName}'s account
            </p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-secondary-300 mb-2">
                  Amount (USDT.z)
                </label>
                <input
                  type="number"
                  value={balanceAmount}
                  onChange={(e) => setBalanceAmount(e.target.value)}
                  className="input w-full"
                  placeholder="Enter amount"
                  min="0"
                  step="0.01"
                />
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowAddBalanceModal(false);
                    setBalanceAmount('');
                  }}
                  className="btn btn-outline flex-1"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddBalance}
                  className="btn btn-primary flex-1"
                  disabled={!balanceAmount || parseFloat(balanceAmount) <= 0}
                >
                  Add Balance
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
