'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { APP_CONFIG, buildApiPath } from '@/config/env';
import Cookies from 'js-cookie';

interface KYCDocument {
  id?: string | number;
  type: string;
  url: string;
  fileName?: string;
  status: string;
  uploadedAt: string;
  reviewedAt?: string;
  rejection_reason?: string;
}

interface KYCUser {
  _id?: string;
  id?: string | number;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  first_name?: string;
  last_name?: string;
  kycLevel?: number;
  kyc_level?: number;
  kycStatus?: string;
  kyc_status?: string;
  kycDocuments?: KYCDocument[];
  kycSubmittedAt?: string;
  kyc_submitted_at?: string;
  kycApprovedAt?: string;
  country?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  isVerified?: boolean;
  created_at?: string;
}

interface KYCStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  level1: number;
  level2: number;
  level3: number;
  verified: number;
  recentSubmissions: number;
}

export default function KYCManagement() {
  const [users, setUsers] = useState<KYCUser[]>([]);
  const [stats, setStats] = useState<KYCStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<KYCUser | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectingUserId, setRejectingUserId] = useState<string | null>(null);
  const [rejectingDocumentId, setRejectingDocumentId] = useState<string | number | null>(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchKYCData();
    fetchStats();
  }, [filter, page, searchTerm]);

  const fetchKYCData = async () => {
    try {
      setLoading(true);
      const token = Cookies.get('accessToken');
      
      const endpoint = filter === 'pending' 
        ? '/admin/kyc/pending'
        : '/admin/kyc/all';

      const params: any = { page, limit: 20 };
      if (filter !== 'all' && filter !== 'pending') params.status = filter;
      if (searchTerm) params.search = searchTerm;

      const response = await axios.get(buildApiPath(endpoint), {
        headers: { Authorization: `Bearer ${token}` },
        params
      });

      if (response.data.success) {
        // Ensure all users have kycDocuments array initialized and proper id
        const usersWithDocs = response.data.data.users.map((user: any) => ({
          ...user,
          _id: user._id || user.id?.toString() || user.email, // Ensure _id exists for React keys
          id: user.id || user._id, // Ensure id exists
          kycDocuments: user.kycDocuments || [],
          // Map snake_case to camelCase for consistency
          firstName: user.firstName || user.first_name || '',
          lastName: user.lastName || user.last_name || '',
          kycLevel: user.kycLevel || user.kyc_level || 0,
          kycStatus: user.kycStatus || user.kyc_status || 'none',
          kycSubmittedAt: user.kycSubmittedAt || user.created_at || new Date().toISOString()
        }));
        setUsers(usersWithDocs);
        setTotalPages(response.data.data.pagination.pages);
      }
    } catch (error: any) {
      console.error('Failed to fetch KYC data:', error);
      toast.error('Failed to load KYC data');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const token = Cookies.get('accessToken');
      const response = await axios.get(buildApiPath('/admin/kyc/stats'), {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        setStats(response.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const viewUserDetails = async (userId: string) => {
    try {
      const token = Cookies.get('accessToken');
      const response = await axios.get(buildApiPath(`/admin/kyc/user/${userId}`), {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.data.success) {
        const userData = response.data.data.user;
        // Map documents from response and ensure it's always an array
        userData.kycDocuments = Array.isArray(response.data.data.documents) 
          ? response.data.data.documents 
          : [];
        // Ensure userData has _id and id for consistency
        const userWithId = {
          ...userData,
          _id: userData._id || userData.id?.toString() || userId,
          id: userData.id || userData._id || userId,
          kycDocuments: userData.kycDocuments || []
        };
        setSelectedUser(userWithId);
        setShowModal(true);
      }
    } catch (error) {
      toast.error('Failed to load user details');
    }
  };

  const approveKYC = async (userId: string) => {
    if (!confirm('Are you sure you want to approve this KYC submission?')) return;

    try {
      const token = Cookies.get('accessToken');
      const response = await axios.post(
        buildApiPath(`/admin/kyc/approve/${userId}`),
        { notes: 'Approved by admin' },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        toast.success('KYC approved successfully!');
        fetchKYCData();
        fetchStats();
        setShowModal(false);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to approve KYC');
    }
  };

  const rejectKYC = async (userId: string) => {
    setRejectingUserId(userId);
    setRejectingDocumentId(null);
    setRejectReason('');
    setShowRejectModal(true);
  };

  const handleRejectSubmit = async () => {
    if (!rejectReason.trim()) {
      toast.error('Please enter a rejection reason');
      return;
    }

    try {
      setProcessing(true);
      const token = Cookies.get('accessToken');
      
      let endpoint = '';
      let data: any = { reason: rejectReason };
      
      if (rejectingDocumentId) {
        // Reject individual document
        endpoint = `/admin/kyc/document/${rejectingDocumentId}/reject`;
      } else if (rejectingUserId) {
        // Reject all KYC
        endpoint = `/admin/kyc/reject/${rejectingUserId}`;
      } else {
        toast.error('Invalid rejection request');
        return;
      }

      const response = await axios.post(
        buildApiPath(endpoint),
        data,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        toast.success(rejectingDocumentId ? 'Document rejected successfully' : 'KYC rejected');
        fetchKYCData();
        fetchStats();
        if (rejectingDocumentId) {
          // Reload user details to refresh document status
          if (selectedUser?._id) {
            await viewUserDetails(selectedUser._id);
          }
        } else {
          setShowModal(false);
        }
        setShowRejectModal(false);
        setRejectReason('');
        setRejectingUserId(null);
        setRejectingDocumentId(null);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to reject');
    } finally {
      setProcessing(false);
    }
  };

  const approveDocument = async (documentId: string | number) => {
    if (!confirm('Are you sure you want to approve this document?')) return;

    try {
      const token = Cookies.get('accessToken');
      const response = await axios.post(
        buildApiPath(`/admin/kyc/document/${documentId}/approve`),
        {},
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.data.success) {
        toast.success('Document approved successfully');
        // Reload user details to refresh document status
        if (selectedUser?._id) {
          await viewUserDetails(selectedUser._id);
        }
        fetchKYCData();
        fetchStats();
        
        // If all documents are approved, show success message
        if (response.data.data.allApproved) {
          toast.success('All documents approved! User KYC is now fully approved.');
          setShowModal(false);
        }
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to approve document');
    }
  };

  const rejectDocument = async (documentId: string | number) => {
    setRejectingUserId(null);
    setRejectingDocumentId(documentId);
    setRejectReason('');
    setShowRejectModal(true);
  };

  const getStatusBadge = (status: string) => {
    const badges: { [key: string]: { bg: string; text: string; label: string } } = {
      pending: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'Pending' },
      submitted: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Submitted' },
      approved: { bg: 'bg-green-100', text: 'text-green-800', label: 'Approved' },
      rejected: { bg: 'bg-red-100', text: 'text-red-800', label: 'Rejected' }
    };

    const badge = badges[status] || badges.pending;

    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${badge.bg} ${badge.text}`}>
        {badge.label}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-gradient-to-br from-yellow-500 to-orange-500 rounded-xl p-6 text-white shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90">Pending</p>
                <p className="text-3xl font-bold">{stats.pending}</p>
              </div>
              <div className="text-4xl opacity-80">⏳</div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl p-6 text-white shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90">Approved</p>
                <p className="text-3xl font-bold">{stats.approved}</p>
              </div>
              <div className="text-4xl opacity-80">✅</div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-red-500 to-pink-500 rounded-xl p-6 text-white shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90">Rejected</p>
                <p className="text-3xl font-bold">{stats.rejected}</p>
              </div>
              <div className="text-4xl opacity-80">❌</div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-blue-500 to-purple-500 rounded-xl p-6 text-white shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90">Total</p>
                <p className="text-3xl font-bold">{stats.total}</p>
              </div>
              <div className="text-4xl opacity-80">📊</div>
            </div>
          </div>
        </div>
      )}

      {/* Filters and Search */}
      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="flex flex-wrap gap-2">
            {(['all', 'pending', 'approved', 'rejected'] as const).map((f) => {
              const filterStyles: { [key: string]: { active: string; inactive: string } } = {
                all: {
                  active: 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md',
                  inactive: 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                },
                pending: {
                  active: 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white shadow-md',
                  inactive: 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                },
                approved: {
                  active: 'bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-md',
                  inactive: 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                },
                rejected: {
                  active: 'bg-gradient-to-r from-red-500 to-pink-500 text-white shadow-md',
                  inactive: 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }
              };
              
              const styles = filterStyles[f] || filterStyles.all;
              
              return (
                <button
                  key={f}
                  onClick={() => {
                    setFilter(f);
                    setPage(1);
                  }}
                  className={`px-5 py-2.5 rounded-lg font-semibold transition-all duration-200 transform hover:scale-105 ${
                    filter === f ? styles.active : styles.inactive
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {f === 'all' && '📋'}
                    {f === 'pending' && '⏳'}
                    {f === 'approved' && '✅'}
                    {f === 'rejected' && '❌'}
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                  </span>
                </button>
              );
            })}
          </div>

          <input
            type="text"
            placeholder="Search by name, email, username..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent w-full md:w-96"
          />
        </div>
      </div>

      {/* KYC List */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-12 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-4 text-gray-500">Loading KYC submissions...</p>
            </div>
          ) : users.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <p className="text-xl">No KYC submissions found</p>
            </div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">User</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Level</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Documents</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Submitted</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {users.map((user, index) => (
                  <tr key={user._id || user.id?.toString() || user.email || `user-${index}`} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-semibold text-gray-900">{user.firstName} {user.lastName}</p>
                        <p className="text-sm text-gray-500">{user.email}</p>
                        <p className="text-xs text-gray-400">@{user.username}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-semibold">
                        Level {user.kycLevel}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(user.kycStatus)}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-600">
                        {(user.kycDocuments || []).length} file(s)
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-600">
                        {user.kycSubmittedAt && !isNaN(new Date(user.kycSubmittedAt).getTime())
                          ? new Date(user.kycSubmittedAt).toLocaleDateString()
                          : user.created_at && !isNaN(new Date(user.created_at).getTime())
                          ? new Date(user.created_at).toLocaleDateString()
                          : 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => viewUserDetails((user._id || user.id || user.email) as string)}
                        className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex items-center justify-between">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-4 py-2 bg-white border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
            >
              Previous
            </button>
            <span className="text-sm text-gray-600">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-4 py-2 bg-white border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* User Details Modal */}
      <AnimatePresence>
        {showModal && selectedUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => setShowModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white sticky top-0 z-10">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold">KYC Review</h2>
                    <p className="text-blue-100 mt-1">{selectedUser.firstName} {selectedUser.lastName}</p>
                  </div>
                  <button
                    onClick={() => setShowModal(false)}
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
                {/* Personal Information */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Personal Information</h3>
                  <div className="grid grid-cols-2 gap-4 bg-gray-50 rounded-lg p-4">
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Full Name</p>
                      <p className="font-semibold text-gray-900">{selectedUser.firstName} {selectedUser.lastName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Email</p>
                      <p className="font-semibold text-gray-900">{selectedUser.email}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Username</p>
                      <p className="font-semibold text-gray-900">@{selectedUser.username}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Country</p>
                      <p className="font-semibold text-gray-900">{selectedUser.country || 'N/A'}</p>
                    </div>
                    {selectedUser.phoneNumber && (
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Phone</p>
                        <p className="font-semibold text-gray-900">{selectedUser.phoneNumber}</p>
                      </div>
                    )}
                    {selectedUser.dateOfBirth && (
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Date of Birth</p>
                        <p className="font-semibold text-gray-900">
                          {new Date(selectedUser.dateOfBirth).toLocaleDateString()}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* KYC Status */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4">KYC Status</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-blue-50 rounded-lg p-4">
                      <p className="text-sm text-blue-600 mb-1">Level</p>
                      <p className="text-2xl font-bold text-blue-900">Level {selectedUser.kycLevel}</p>
                    </div>
                    <div className="bg-purple-50 rounded-lg p-4">
                      <p className="text-sm text-purple-600 mb-1">Status</p>
                      <p className="text-lg font-bold text-purple-900">{selectedUser.kycStatus}</p>
                    </div>
                    <div className="bg-green-50 rounded-lg p-4">
                      <p className="text-sm text-green-600 mb-1">Verified</p>
                      <p className="text-lg font-bold text-green-900">{selectedUser.isVerified ? 'Yes' : 'No'}</p>
                    </div>
                  </div>
                </div>

                {/* Documents */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4">
                    Uploaded Documents ({(selectedUser.kycDocuments || []).length})
                  </h3>
                  {!selectedUser.kycDocuments || selectedUser.kycDocuments.length === 0 ? (
                    <p className="text-gray-500 text-center py-8">No documents uploaded</p>
                  ) : (
                    <div className="space-y-4">
                      {(selectedUser.kycDocuments || []).map((doc, index) => (
                        <div key={doc.id || index} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <p className="font-semibold text-gray-900 capitalize">{doc.type}</p>
                                {getStatusBadge(doc.status)}
                              </div>
                              <p className="text-xs text-gray-500 mb-1">
                                File: {doc.fileName || 'Unknown'}
                              </p>
                              <p className="text-xs text-gray-500">
                                Uploaded: {new Date(doc.uploadedAt).toLocaleString()}
                              </p>
                              {doc.reviewedAt && (
                                <p className="text-xs text-gray-500">
                                  Reviewed: {new Date(doc.reviewedAt).toLocaleString()}
                                </p>
                              )}
                              {doc.rejection_reason && doc.status === 'rejected' && (
                                <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-sm text-red-700">
                                  <strong>Rejection Reason:</strong> {doc.rejection_reason}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3 mt-4">
                            <a
                              href={doc.url.startsWith('http') ? doc.url : `${APP_CONFIG.apiBaseUrl.replace('/api/v1', '')}${doc.url}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-600 hover:text-blue-700 text-sm font-medium flex items-center gap-1 px-3 py-2 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                              View Document
                            </a>
                            {doc.status === 'pending' && (
                              <>
                                <button
                                  onClick={() => approveDocument(doc.id || doc.url)}
                                  className="text-green-600 hover:text-green-700 text-sm font-medium flex items-center gap-1 px-3 py-2 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                  </svg>
                                  Approve
                                </button>
                                <button
                                  onClick={() => rejectDocument(doc.id || doc.url)}
                                  className="text-red-600 hover:text-red-700 text-sm font-medium flex items-center gap-1 px-3 py-2 bg-red-50 rounded-lg hover:bg-red-100 transition-colors"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                  </svg>
                                  Reject
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                {(selectedUser.kycStatus === 'submitted' || selectedUser.kycStatus === 'pending') && (
                  <div className="flex gap-4 pt-4 border-t border-gray-200">
                    <button
                      onClick={() => {
                        const userId = selectedUser._id || selectedUser.id?.toString();
                        if (!userId) {
                          toast.error('User ID is missing');
                          return;
                        }
                        approveKYC(userId);
                      }}
                      className="flex-1 bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                      Approve All KYC
                    </button>
                    <button
                      onClick={() => {
                        const userId = selectedUser._id || selectedUser.id?.toString();
                        if (!userId) {
                          toast.error('User ID is missing');
                          return;
                        }
                        rejectKYC(userId);
                      }}
                      className="flex-1 bg-red-600 text-white py-3 rounded-lg font-semibold hover:bg-red-700 transition-colors flex items-center justify-center gap-2"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                      Reject All KYC
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Rejection Reason Modal */}
      <AnimatePresence>
        {showRejectModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            onClick={() => !processing && setShowRejectModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl max-w-md w-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6">
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  {rejectingDocumentId ? 'Reject Document' : 'Reject KYC'}
                </h3>
                <p className="text-gray-600 mb-4">
                  Please provide a reason for rejection. This will be shown to the user.
                </p>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Enter rejection reason..."
                  className="w-full h-32 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none"
                  disabled={processing}
                />
                <div className="flex gap-3 mt-6">
                  <button
                    onClick={() => {
                      setShowRejectModal(false);
                      setRejectReason('');
                      setRejectingUserId(null);
                      setRejectingDocumentId(null);
                    }}
                    disabled={processing}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleRejectSubmit}
                    disabled={processing || !rejectReason.trim()}
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {processing ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        Processing...
                      </>
                    ) : (
                      'Reject'
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
