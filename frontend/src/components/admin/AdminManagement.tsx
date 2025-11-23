'use client';

import { useState, useEffect } from 'react';
import { 
  Shield, 
  UserPlus, 
  Edit, 
  Trash2,
  CheckCircle,
  XCircle,
  Eye,
  Search,
  Filter
} from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { buildApiPath } from '@/config/env';

interface Admin {
  _id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  permissions: string[];
  isActive: boolean;
  createdAt: string;
}

const ROLE_LABELS = {
  super_admin: 'Super Admin',
  payout_admin: 'Payout Admin',
  report_admin: 'Report Admin',
  notification_admin: 'Notification Admin'
};

const ROLE_DESCRIPTIONS = {
  super_admin: 'Full control - Manage everything',
  payout_admin: 'Manual/Auto payouts & withdrawals',
  report_admin: 'Export reports (CSV) - Read only',
  notification_admin: 'Push/Email notifications'
};

const DEFAULT_PERMISSIONS = {
  super_admin: ['user_management', 'kyc_management', 'payout_management', 'withdrawal_approval', 'report_export', 'notification_send', 'admin_management', 'system_settings', 'mining_management'],
  payout_admin: ['payout_management', 'withdrawal_approval', 'report_export'],
  report_admin: ['report_export'],
  notification_admin: ['notification_send']
};

export function AdminManagement() {
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    username: '',
    password: '',
    firstName: '',
    lastName: '',
    phoneNumber: '',
    role: 'payout_admin',
    permissions: DEFAULT_PERMISSIONS.payout_admin
  });

  useEffect(() => {
    fetchAdmins();
  }, []);

  const fetchAdmins = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('accessToken');
      const response = await axios.get(buildApiPath('/super-admin/admins'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAdmins(response.data.data.admins);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch admins');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const token = localStorage.getItem('accessToken');
      await axios.post(buildApiPath('/super-admin/create-admin'), formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Admin created successfully');
      setShowCreateModal(false);
      setFormData({
        email: '',
        username: '',
        password: '',
        firstName: '',
        lastName: '',
        phoneNumber: '',
        role: 'payout_admin',
        permissions: DEFAULT_PERMISSIONS.payout_admin
      });
      fetchAdmins();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create admin');
    }
  };

  const handleRoleChange = (role: string) => {
    setFormData({
      ...formData,
      role,
      permissions: DEFAULT_PERMISSIONS[role as keyof typeof DEFAULT_PERMISSIONS]
    });
  };

  const handleActivate = async (adminId: string) => {
    try {
      const token = localStorage.getItem('accessToken');
      await axios.post(buildApiPath(`/super-admin/admins/${adminId}/activate`), {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Admin activated');
      fetchAdmins();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to activate admin');
    }
  };

  const handleDeactivate = async (adminId: string) => {
    if (!confirm('Are you sure you want to deactivate this admin?')) return;
    
    try {
      const token = localStorage.getItem('accessToken');
      await axios.post(buildApiPath(`/super-admin/admins/${adminId}/deactivate`), {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Admin deactivated');
      fetchAdmins();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to deactivate admin');
    }
  };

  const handleDelete = async (adminId: string) => {
    if (!confirm('Are you sure you want to delete this admin? This action cannot be undone.')) return;
    
    try {
      const token = localStorage.getItem('accessToken');
      await axios.delete(buildApiPath(`/super-admin/admins/${adminId}`), {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Admin deleted');
      fetchAdmins();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete admin');
    }
  };

  const getRoleBadge = (role: string) => {
    const colors = {
      super_admin: 'bg-purple-500/20 text-purple-400',
      payout_admin: 'bg-blue-500/20 text-blue-400',
      report_admin: 'bg-green-500/20 text-green-400',
      notification_admin: 'bg-orange-500/20 text-orange-400'
    };
    return (
      <span className={`px-3 py-1 text-xs rounded-full ${colors[role as keyof typeof colors]}`}>
        {ROLE_LABELS[role as keyof typeof ROLE_LABELS]}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Admin Management</h2>
          <p className="text-secondary-300 mt-1">Create and manage admin accounts</p>
        </div>
        <button 
          onClick={() => setShowCreateModal(true)}
          className="btn btn-primary"
        >
          <UserPlus className="w-5 h-5 mr-2" />
          Create New Admin
        </button>
      </div>

      {/* Admin Types Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Object.entries(ROLE_DESCRIPTIONS).map(([role, description]) => (
          <div key={role} className="card p-4">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-5 h-5 text-primary-400" />
              <h3 className="font-semibold text-white">{ROLE_LABELS[role as keyof typeof ROLE_LABELS]}</h3>
            </div>
            <p className="text-sm text-secondary-300">{description}</p>
          </div>
        ))}
      </div>

      {/* Admins Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-secondary-700/50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-300 uppercase">Admin</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-300 uppercase">Role</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-300 uppercase">Permissions</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-300 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-secondary-300 uppercase">Created</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-secondary-300 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary-700">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-secondary-400">
                    Loading admins...
                  </td>
                </tr>
              ) : admins.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-secondary-400">
                    No admins found
                  </td>
                </tr>
              ) : (
                admins.map((admin) => (
                  <tr key={admin._id} className="hover:bg-secondary-700/30">
                    <td className="px-6 py-4">
                      <div>
                        <div className="text-sm font-medium text-white">{admin.firstName} {admin.lastName}</div>
                        <div className="text-sm text-secondary-400">@{admin.username}</div>
                        <div className="text-xs text-secondary-500">{admin.email}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {getRoleBadge(admin.role)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-xs text-secondary-400">
                        {admin.permissions?.length || 0} permissions
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {admin.isActive ? (
                        <span className="px-2 py-1 text-xs rounded-full bg-success-500/20 text-success-400">
                          Active
                        </span>
                      ) : (
                        <span className="px-2 py-1 text-xs rounded-full bg-red-500/20 text-red-400">
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-secondary-400">
                      {new Date(admin.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        {admin.isActive ? (
                          <button
                            onClick={() => handleDeactivate(admin._id)}
                            className="text-red-400 hover:text-red-300"
                            title="Deactivate"
                          >
                            <XCircle className="w-5 h-5" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleActivate(admin._id)}
                            className="text-success-400 hover:text-success-300"
                            title="Activate"
                          >
                            <CheckCircle className="w-5 h-5" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(admin._id)}
                          className="text-red-400 hover:text-red-300"
                          title="Delete"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Admin Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="card max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-white mb-4">Create New Admin</h3>
            
            <form onSubmit={handleCreateAdmin} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-secondary-300 mb-2">
                    First Name *
                  </label>
                  <input
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => setFormData({...formData, firstName: e.target.value})}
                    className="input w-full"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-secondary-300 mb-2">
                    Last Name *
                  </label>
                  <input
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => setFormData({...formData, lastName: e.target.value})}
                    className="input w-full"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-secondary-300 mb-2">
                  Email *
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className="input w-full"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-secondary-300 mb-2">
                  Username *
                </label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({...formData, username: e.target.value})}
                  className="input w-full"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-secondary-300 mb-2">
                  Password *
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  className="input w-full"
                  required
                  minLength={8}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-secondary-300 mb-2">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={formData.phoneNumber}
                  onChange={(e) => setFormData({...formData, phoneNumber: e.target.value})}
                  className="input w-full"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-secondary-300 mb-2">
                  Admin Role *
                </label>
                <select
                  value={formData.role}
                  onChange={(e) => handleRoleChange(e.target.value)}
                  className="input w-full"
                  required
                >
                  {Object.entries(ROLE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                <p className="text-xs text-secondary-400 mt-1">
                  {ROLE_DESCRIPTIONS[formData.role as keyof typeof ROLE_DESCRIPTIONS]}
                </p>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn btn-outline flex-1"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary flex-1"
                >
                  Create Admin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
