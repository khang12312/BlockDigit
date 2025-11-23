'use client';

import { useState, useEffect } from 'react';
import { AdminRoute } from '@/components/auth/AdminRoute';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { Bell, Mail, Send, MessageSquare, Plus } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { buildApiPath } from '@/config/env';

export default function NotificationAdminPage() {
  const [stats, setStats] = useState({
    totalAnnouncements: 0,
    activeAnnouncements: 0,
    totalUsers: 0,
    reachRate: 0
  });
  const [showPushModal, setShowPushModal] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    subject: '',
    body: '',
    content: '',
    targetUsers: 'all',
    type: 'general',
    priority: 'normal'
  });

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await axios.get(buildApiPath('/notification-admin/dashboard'), {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(response.data.data.statistics);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to fetch dashboard');
    }
  };

  const handleSendPush = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      await axios.post(buildApiPath('/notification-admin/send-push'), {
        title: formData.title,
        message: formData.message,
        targetUsers: formData.targetUsers,
        type: formData.type
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Push notification sent successfully');
      setShowPushModal(false);
      setFormData({ ...formData, title: '', message: '' });
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to send push notification');
    }
  };

  const handleSendEmail = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      await axios.post(buildApiPath('/notification-admin/send-email'), {
        subject: formData.subject,
        body: formData.body,
        targetUsers: formData.targetUsers,
        type: formData.type
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Email notification sent successfully');
      setShowEmailModal(false);
      setFormData({ ...formData, subject: '', body: '' });
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to send email');
    }
  };

  const handleCreateAnnouncement = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      await axios.post(buildApiPath('/notification-admin/create-announcement'), {
        title: formData.title,
        content: formData.content,
        type: formData.type,
        priority: formData.priority
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Announcement created successfully');
      setShowAnnouncementModal(false);
      setFormData({ ...formData, title: '', content: '' });
      fetchDashboard();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create announcement');
    }
  };

  return (
    <AdminRoute>
      <AdminLayout>
        <div className="space-y-8">
          {/* Header */}
          <div>
            <h1 className="text-3xl font-bold text-white mb-2">Notification Admin Dashboard</h1>
            <p className="text-secondary-300">Send notifications and manage announcements</p>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-secondary-300">Total Announcements</h3>
                <MessageSquare className="w-5 h-5 text-primary-400" />
              </div>
              <p className="text-2xl font-bold text-white">{stats.totalAnnouncements}</p>
            </div>

            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-secondary-300">Active Announcements</h3>
                <Bell className="w-5 h-5 text-success-400" />
              </div>
              <p className="text-2xl font-bold text-white">{stats.activeAnnouncements}</p>
            </div>

            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-secondary-300">Total Users</h3>
                <Mail className="w-5 h-5 text-warning-400" />
              </div>
              <p className="text-2xl font-bold text-white">{stats.totalUsers}</p>
            </div>

            <div className="card p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-secondary-300">Reach Rate</h3>
                <Send className="w-5 h-5 text-blue-400" />
              </div>
              <p className="text-2xl font-bold text-white">{stats.reachRate}%</p>
            </div>
          </div>

          {/* Actions */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="card p-6 hover:bg-secondary-700/50 transition-colors cursor-pointer" onClick={() => setShowPushModal(true)}>
              <div className="flex items-center gap-3 mb-4">
                <Bell className="w-8 h-8 text-primary-400" />
                <div>
                  <h3 className="text-lg font-semibold text-white">Send Push Notification</h3>
                  <p className="text-sm text-secondary-400">Instant notification to users</p>
                </div>
              </div>
              <button className="btn btn-primary w-full">
                <Bell className="w-4 h-4 mr-2" />
                Send Push
              </button>
            </div>

            <div className="card p-6 hover:bg-secondary-700/50 transition-colors cursor-pointer" onClick={() => setShowEmailModal(true)}>
              <div className="flex items-center gap-3 mb-4">
                <Mail className="w-8 h-8 text-success-400" />
                <div>
                  <h3 className="text-lg font-semibold text-white">Send Email</h3>
                  <p className="text-sm text-secondary-400">Email notification to users</p>
                </div>
              </div>
              <button className="btn btn-primary w-full">
                <Mail className="w-4 h-4 mr-2" />
                Send Email
              </button>
            </div>

            <div className="card p-6 hover:bg-secondary-700/50 transition-colors cursor-pointer" onClick={() => setShowAnnouncementModal(true)}>
              <div className="flex items-center gap-3 mb-4">
                <MessageSquare className="w-8 h-8 text-warning-400" />
                <div>
                  <h3 className="text-lg font-semibold text-white">Create Announcement</h3>
                  <p className="text-sm text-secondary-400">Platform-wide announcement</p>
                </div>
              </div>
              <button className="btn btn-primary w-full">
                <Plus className="w-4 h-4 mr-2" />
                Create
              </button>
            </div>
          </div>

          {/* Push Notification Modal */}
          {showPushModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="card max-w-lg w-full p-6">
                <h3 className="text-xl font-bold text-white mb-4">Send Push Notification</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-secondary-300 mb-2">Title</label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData({...formData, title: e.target.value})}
                      className="input w-full"
                      placeholder="Notification title"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-secondary-300 mb-2">Message</label>
                    <textarea
                      value={formData.message}
                      onChange={(e) => setFormData({...formData, message: e.target.value})}
                      className="input w-full h-24 resize-none"
                      placeholder="Notification message"
                    />
                  </div>
                  <div className="flex gap-3">
                    <button onClick={() => setShowPushModal(false)} className="btn btn-outline flex-1">Cancel</button>
                    <button onClick={handleSendPush} className="btn btn-primary flex-1">Send</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Email Modal */}
          {showEmailModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="card max-w-lg w-full p-6">
                <h3 className="text-xl font-bold text-white mb-4">Send Email Notification</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-secondary-300 mb-2">Subject</label>
                    <input
                      type="text"
                      value={formData.subject}
                      onChange={(e) => setFormData({...formData, subject: e.target.value})}
                      className="input w-full"
                      placeholder="Email subject"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-secondary-300 mb-2">Body</label>
                    <textarea
                      value={formData.body}
                      onChange={(e) => setFormData({...formData, body: e.target.value})}
                      className="input w-full h-32 resize-none"
                      placeholder="Email body"
                    />
                  </div>
                  <div className="flex gap-3">
                    <button onClick={() => setShowEmailModal(false)} className="btn btn-outline flex-1">Cancel</button>
                    <button onClick={handleSendEmail} className="btn btn-primary flex-1">Send</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Announcement Modal */}
          {showAnnouncementModal && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="card max-w-lg w-full p-6">
                <h3 className="text-xl font-bold text-white mb-4">Create Announcement</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-secondary-300 mb-2">Title</label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData({...formData, title: e.target.value})}
                      className="input w-full"
                      placeholder="Announcement title"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-secondary-300 mb-2">Content</label>
                    <textarea
                      value={formData.content}
                      onChange={(e) => setFormData({...formData, content: e.target.value})}
                      className="input w-full h-32 resize-none"
                      placeholder="Announcement content"
                    />
                  </div>
                  <div className="flex gap-3">
                    <button onClick={() => setShowAnnouncementModal(false)} className="btn btn-outline flex-1">Cancel</button>
                    <button onClick={handleCreateAnnouncement} className="btn btn-primary flex-1">Create</button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </AdminLayout>
    </AdminRoute>
  );
}
