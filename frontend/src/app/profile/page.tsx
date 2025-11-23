'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { TrustWalletLayout } from '@/components/layout/TrustWalletLayout';
import { profileService } from '@/lib/api/profile';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import toast from 'react-hot-toast';
import { APP_CONFIG } from '@/config/env';
import { getUserQRCodeURL } from '@/utils/qrCode';
import { QrCode, Copy, Download } from 'lucide-react';
import { 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  Save, 
  Camera, 
  X, 
  Edit2, 
  Lock, 
  Shield,
  Eye,
  EyeOff,
  CheckCircle2,
  Loader2,
  FileText,
  CheckCircle,
  Clock,
  XCircle,
  AlertTriangle,
  ArrowRight,
  Upload,
  Key
} from 'lucide-react';
import { kycService } from '@/lib/api/kyc';
import { walletService } from '@/lib/api/wallet';

// Helper function to convert relative upload URL to absolute URL
const getImageUrl = (url: string | null | undefined): string | null => {
  if (!url) return null;
  
  // If it's already an absolute URL (starts with http:// or https://), return as is
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  
  // If it's a relative URL starting with /uploads, convert to absolute
  if (url.startsWith('/uploads/')) {
    // Extract base URL without /api/v1
    const apiBaseUrl = APP_CONFIG.apiBaseUrl;
    const baseUrl = apiBaseUrl.replace('/api/v1', '');
    return `${baseUrl}${url}`;
  }
  
  // Return as is for other cases
  return url;
};

export default function ProfilePage() {
  const { user: authUser, isLoading: authLoading, updateUser } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'info' | 'security' | 'kyc'>('info');
  const [showPasswordFields, setShowPasswordFields] = useState(false);
  const [kycData, setKycData] = useState<any>(null);
  const [loadingKyc, setLoadingKyc] = useState(false);
  
  // Profile form state
  const [profileData, setProfileData] = useState({
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    phoneNumber: '',
    country: '',
    profilePicture: null as string | null,
  });

  // Password form state
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [uploadingPicture, setUploadingPicture] = useState(false);
  const [uploadingDocument, setUploadingDocument] = useState(false);
  const [selectedDocumentType, setSelectedDocumentType] = useState<string>('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [secretKeyData, setSecretKeyData] = useState<any>(null);
  const [loadingSecretKey, setLoadingSecretKey] = useState(false);
  const [passwordForSecret, setPasswordForSecret] = useState('');
  const [selectedNetwork, setSelectedNetwork] = useState<string>('ethereum');
  const [allNetworksSecrets, setAllNetworksSecrets] = useState<Record<string, any>>({});

  useEffect(() => {
    if (!authLoading && !authUser) {
      router.push('/auth/login');
    } else if (authUser) {
      loadProfile();
      loadKycStatus();
    }
  }, [authUser, authLoading, router]);

  useEffect(() => {
    if (activeTab === 'kyc' && !kycData && !loadingKyc) {
      loadKycStatus();
    }
  }, [activeTab]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const response = await profileService.getProfile();
      if (response.success && response.data.user) {
        const user = response.data.user;
        const profilePicUrl = user.profilePictureUrl || user.profile_picture_url || null;
        setProfileData({
          firstName: user.firstName || user.first_name || '',
          lastName: user.lastName || user.last_name || '',
          username: user.username || '',
          email: user.email || '',
          phoneNumber: user.phoneNumber || user.phone || '',
          country: user.country || '',
          profilePicture: profilePicUrl,
        });
        setPreviewImage(getImageUrl(profilePicUrl));
      }
    } catch (error: any) {
      console.error('Failed to load profile:', error);
      toast.error('Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const loadKycStatus = async () => {
    try {
      setLoadingKyc(true);
      const response = await kycService.getStatus();
      if (response.success && response.data) {
        setKycData(response.data);
      }
    } catch (error: any) {
      console.error('Failed to load KYC status:', error);
      // Don't show error toast for KYC - it's okay if not set up yet
    } finally {
      setLoadingKyc(false);
    }
  };

  const getKycStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'approved':
      case 'verified':
        return 'border-green-500/30 bg-green-500/10 text-green-400';
      case 'pending':
      case 'submitted':
        return 'border-yellow-500/30 bg-yellow-500/10 text-yellow-400';
      case 'rejected':
        return 'border-red-500/30 bg-red-500/10 text-red-400';
      default:
        return 'border-gray-500/30 bg-gray-500/10 text-gray-400';
    }
  };

  const handleDocumentUpload = async () => {
    if (!selectedDocumentType || selectedFiles.length === 0) {
      toast.error('Please select document type and at least one file');
      return;
    }

    try {
      setUploadingDocument(true);
      const response = await kycService.upload(selectedFiles, selectedDocumentType);
      
      if (response.success) {
        toast.success('Documents uploaded successfully! They will be reviewed by admin.');
        setSelectedFiles([]);
        setSelectedDocumentType('');
        loadKycStatus(); // Reload KYC status
      } else {
        toast.error(response.message || 'Failed to upload documents');
      }
    } catch (error: any) {
      console.error('Document upload error:', error);
      toast.error(error.response?.data?.message || 'Failed to upload documents');
    } finally {
      setUploadingDocument(false);
    }
  };

  const handleRevealSecretKey = async (network?: string) => {
    const networkToReveal = network || selectedNetwork;
    if (!passwordForSecret) {
      toast.error('Please enter your password to reveal secret key');
      return;
    }

    try {
      setLoadingSecretKey(true);
      const response = await walletService.revealSecrets({ password: passwordForSecret, network: networkToReveal });
      
      if (response.success && response.data) {
        // Store secrets for this network
        setAllNetworksSecrets(prev => ({
          ...prev,
          [networkToReveal]: response.data
        }));
        setSecretKeyData(response.data);
        setShowSecretKey(true);
        setPasswordForSecret('');
        toast.success(`Secret key for ${networkToReveal} revealed. Store it securely!`);
      } else {
        toast.error(response.message || 'Failed to reveal secret key');
      }
    } catch (error: any) {
      console.error('Reveal secret key error:', error);
      toast.error(error.response?.data?.message || 'Invalid password or failed to reveal secret key');
      setPasswordForSecret('');
    } finally {
      setLoadingSecretKey(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB');
      return;
    }

    // Show preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setPreviewImage(reader.result as string);
    };
    reader.readAsDataURL(file);

    // Upload file
    try {
      setUploadingPicture(true);
      const response = await profileService.uploadProfilePicture(file);
      
      if (response.success) {
        const uploadedUrl = response.data.profilePictureUrl || response.data.user?.profilePictureUrl || null;
        const fullImageUrl = getImageUrl(uploadedUrl);
        
        setProfileData(prev => ({
          ...prev,
          profilePicture: uploadedUrl,
        }));
        setPreviewImage(fullImageUrl);
        toast.success('Profile picture uploaded successfully');
        updateUser({ ...authUser, profilePictureUrl: uploadedUrl, profile_picture_url: uploadedUrl });
      }
    } catch (error: any) {
      console.error('Upload error:', error);
      toast.error(error.response?.data?.message || 'Failed to upload profile picture');
      setPreviewImage(getImageUrl(profileData.profilePicture));
    } finally {
      setUploadingPicture(false);
    }
  };

  const handleSaveProfile = async () => {
    try {
      setSaving(true);
      const response = await profileService.updateProfile({
        firstName: profileData.firstName,
        lastName: profileData.lastName,
        username: profileData.username,
        phoneNumber: profileData.phoneNumber,
        country: profileData.country,
      });

      if (response.success) {
        toast.success('Profile updated successfully');
        updateUser(response.data.user);
      }
    } catch (error: any) {
      console.error('Update error:', error);
      toast.error(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    try {
      setSaving(true);
      const response = await profileService.changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
        confirmPassword: passwordData.confirmPassword,
      });

      if (response.success) {
        toast.success('Password changed successfully');
        setPasswordData({
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        });
        setShowPasswordFields(false);
      }
    } catch (error: any) {
      console.error('Password change error:', error);
      const errorMsg = error.response?.data?.message || 'Failed to change password';
      toast.error(errorMsg);
    } finally {
      setSaving(false);
    }
  };

  const getInitials = () => {
    const first = profileData.firstName?.charAt(0) || '';
    const last = profileData.lastName?.charAt(0) || '';
    return (first + last).toUpperCase() || profileData.username?.charAt(0).toUpperCase() || 'U';
  };

  if (authLoading || loading) {
    return (
      <TrustWalletLayout>
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
      </TrustWalletLayout>
    );
  }

  if (!authUser) {
    return null;
  }

  return (
    <TrustWalletLayout>
      <div className="min-h-screen bg-white dark:bg-[#0B0F1C] pb-20 md:pb-0">
        <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
          
          {/* Page Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between"
        >
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Profile Settings</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">Manage your account information and security</p>
            </div>
        </motion.div>

          {/* Tabs */}
          <div className="flex gap-2 border-b border-gray-200 dark:border-white/10">
            <button
              onClick={() => setActiveTab('info')}
              className={`px-6 py-3 font-medium text-sm transition-colors relative ${
                activeTab === 'info'
                  ? 'text-[#0EA5E9] border-b-2 border-[#0EA5E9]'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
        >
              <div className="flex items-center gap-2">
                <User className="w-4 h-4" />
                <span>Profile Information</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('security')}
              className={`px-6 py-3 font-medium text-sm transition-colors relative ${
                activeTab === 'security'
                  ? 'text-[#0EA5E9] border-b-2 border-[#0EA5E9]'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4" />
                <span>Security</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('kyc')}
              className={`px-6 py-3 font-medium text-sm transition-colors relative ${
                activeTab === 'kyc'
                  ? 'text-[#0EA5E9] border-b-2 border-[#0EA5E9]'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4" />
                <span>KYC Verification</span>
              </div>
            </button>
          </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
            {activeTab === 'info' && (
          <motion.div 
                key="info"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
                className="card p-6 space-y-6"
          >
                {/* Profile Picture */}
                <div className="flex flex-col items-center">
                  <div className="relative">
                    <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-gray-200 dark:border-white/10 bg-gradient-to-br from-[#0EA5E9] to-[#3B82F6] flex items-center justify-center">
                      {previewImage ? (
                        <img 
                          src={previewImage} 
                          alt="Profile" 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-white text-4xl font-bold">{getInitials()}</span>
                      )}
            </div>
                    <label className="absolute bottom-0 right-0 w-10 h-10 bg-[#0EA5E9] rounded-full flex items-center justify-center cursor-pointer hover:bg-[#3B82F6] transition-colors shadow-lg">
                      {uploadingPicture ? (
                        <Loader2 className="w-5 h-5 text-white animate-spin" />
                      ) : (
                        <Camera className="w-5 h-5 text-white" />
                      )}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileSelect}
                        className="hidden"
                        disabled={uploadingPicture}
                      />
                    </label>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-3">
                    Click the camera icon to upload a profile picture
                  </p>
                </div>

                {/* Profile Form */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      <User className="w-4 h-4 inline mr-1" />
                      First Name
                    </label>
                    <input
                      type="text"
                      value={profileData.firstName}
                      onChange={(e) => setProfileData(prev => ({ ...prev, firstName: e.target.value }))}
                      className="input w-full"
                      placeholder="Enter your first name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      <User className="w-4 h-4 inline mr-1" />
                      Last Name
                    </label>
                    <input
                      type="text"
                      value={profileData.lastName}
                      onChange={(e) => setProfileData(prev => ({ ...prev, lastName: e.target.value }))}
                      className="input w-full"
                      placeholder="Enter your last name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      <User className="w-4 h-4 inline mr-1" />
                      Username
                    </label>
                    <input
                      type="text"
                      value={profileData.username}
                      onChange={(e) => setProfileData(prev => ({ ...prev, username: e.target.value }))}
                      className="input w-full"
                      placeholder="Enter your username"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      <Mail className="w-4 h-4 inline mr-1" />
                      Email
                    </label>
                    <input
                      type="email"
                      value={profileData.email}
                      disabled
                      className="input w-full bg-gray-100 dark:bg-white/5 cursor-not-allowed"
                    />
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Email cannot be changed</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      <Phone className="w-4 h-4 inline mr-1" />
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={profileData.phoneNumber}
                      onChange={(e) => setProfileData(prev => ({ ...prev, phoneNumber: e.target.value }))}
                      className="input w-full"
                      placeholder="+1234567890"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      <MapPin className="w-4 h-4 inline mr-1" />
                      Country
                    </label>
                    <input
                      type="text"
                      value={profileData.country}
                      onChange={(e) => setProfileData(prev => ({ ...prev, country: e.target.value }))}
                      className="input w-full"
                      placeholder="Enter your country"
                    />
                  </div>
                </div>

                {/* User QR Code */}
                <div className="border-t border-gray-200 dark:border-white/10 pt-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <QrCode className="w-5 h-5 text-[#0EA5E9]" />
                    My QR Code
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    Share this QR code so others can find you and send you funds
                  </p>
                  <div className="flex flex-col items-center gap-4 p-6 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-200 dark:border-white/10">
                    <div className="w-48 h-48 rounded-xl overflow-hidden border-4 border-[#0EA5E9]/30 bg-white p-4">
                      <img
                        src={getUserQRCodeURL(profileData.username, authUser?._id)}
                        alt="User QR Code"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex gap-2">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={async () => {
                          const qrUrl = getUserQRCodeURL(profileData.username, authUser?._id);
                          try {
                            const response = await fetch(qrUrl);
                            const blob = await response.blob();
                            const url = window.URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `my-qr-code-${profileData.username || 'user'}.png`;
                            document.body.appendChild(a);
                            a.click();
                            window.URL.revokeObjectURL(url);
                            document.body.removeChild(a);
                            toast.success('QR code downloaded!');
                          } catch (error) {
                            toast.error('Failed to download QR code');
                          }
                        }}
                        className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-xl font-medium flex items-center gap-2 transition-colors"
                      >
                        <Download className="w-4 h-4" />
                        Download
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => {
                          const qrData = `bduser:${profileData.username || authUser?._id}`;
                          navigator.clipboard.writeText(qrData);
                          toast.success('QR code data copied!');
                        }}
                        className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-xl font-medium flex items-center gap-2 transition-colors"
                      >
                        <Copy className="w-4 h-4" />
                        Copy Code
                      </motion.button>
                    </div>
                  </div>
                </div>

                {/* Save Button */}
                <div className="flex justify-end pt-4 border-t border-gray-200 dark:border-white/10">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleSaveProfile}
                    disabled={saving}
                    className="px-6 py-3 bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] text-white rounded-xl hover:shadow-lg hover:shadow-[#0EA5E9]/30 transition-all font-medium flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="w-5 h-5" />
                        Save Changes
                      </>
                    )}
                  </motion.button>
                </div>
              </motion.div>
          )}

          {activeTab === 'security' && (
              <motion.div
                key="security"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="card p-6 space-y-6"
              >
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Security Settings</h2>
                  <p className="text-gray-600 dark:text-gray-400">Manage your account security and password</p>
                </div>

                {/* Change Password Section */}
                <div className="border border-gray-200 dark:border-white/10 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                        <Lock className="w-5 h-5 text-[#0EA5E9]" />
                        Change Password
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        Update your password to keep your account secure
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setShowPasswordFields(!showPasswordFields);
                        if (showPasswordFields) {
                          setPasswordData({
                            currentPassword: '',
                            newPassword: '',
                            confirmPassword: '',
                          });
                        }
                      }}
                      className="px-4 py-2 text-sm font-medium text-[#0EA5E9] hover:text-[#3B82F6] transition-colors"
                    >
                      {showPasswordFields ? 'Cancel' : 'Change Password'}
                    </button>
                  </div>

                  {showPasswordFields && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="space-y-4 pt-4 border-t border-gray-200 dark:border-white/10"
                    >
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Current Password
                        </label>
                        <div className="relative">
                          <input
                            type={showPasswords.current ? 'text' : 'password'}
                            value={passwordData.currentPassword}
                            onChange={(e) => setPasswordData(prev => ({ ...prev, currentPassword: e.target.value }))}
                            className="input w-full pr-10"
                            placeholder="Enter current password"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPasswords(prev => ({ ...prev, current: !prev.current }))}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                          >
                            {showPasswords.current ? (
                              <EyeOff className="w-5 h-5" />
                            ) : (
                              <Eye className="w-5 h-5" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          New Password
                        </label>
                        <div className="relative">
                          <input
                            type={showPasswords.new ? 'text' : 'password'}
                            value={passwordData.newPassword}
                            onChange={(e) => setPasswordData(prev => ({ ...prev, newPassword: e.target.value }))}
                            className="input w-full pr-10"
                            placeholder="Enter new password"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPasswords(prev => ({ ...prev, new: !prev.new }))}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                          >
                            {showPasswords.new ? (
                              <EyeOff className="w-5 h-5" />
                            ) : (
                              <Eye className="w-5 h-5" />
                            )}
                          </button>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          Must be at least 8 characters with uppercase, lowercase, and number
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Confirm New Password
                        </label>
                        <div className="relative">
                          <input
                            type={showPasswords.confirm ? 'text' : 'password'}
                            value={passwordData.confirmPassword}
                            onChange={(e) => setPasswordData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                            className="input w-full pr-10"
                            placeholder="Confirm new password"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPasswords(prev => ({ ...prev, confirm: !prev.confirm }))}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                          >
                            {showPasswords.confirm ? (
                              <EyeOff className="w-5 h-5" />
                            ) : (
                              <Eye className="w-5 h-5" />
                            )}
                          </button>
                        </div>
                      </div>

                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={handleChangePassword}
                        disabled={saving || !passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword}
                        className="w-full px-6 py-3 bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] text-white rounded-xl hover:shadow-lg hover:shadow-[#0EA5E9]/30 transition-all font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {saving ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Changing Password...
                          </>
                        ) : (
                          <>
                            <Lock className="w-5 h-5" />
                            Update Password
                          </>
                        )}
                      </motion.button>
                    </motion.div>
                  )}
                </div>

                {/* Security Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="card p-4 border-[#0EA5E9]/30 bg-gray-50 dark:bg-white/5">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-900 dark:text-white mb-1">Two-Factor Authentication</div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          {authUser.twoFactorEnabled ? 'Enabled' : 'Not enabled'}
                        </div>
                      </div>
                      {authUser.twoFactorEnabled ? (
                        <CheckCircle2 className="w-8 h-8 text-green-500 dark:text-green-400" />
                      ) : (
                        <Shield className="w-8 h-8 text-gray-400" />
                      )}
                    </div>
                  </div>

                  <div className="card p-4 border-green-500/30 bg-gray-50 dark:bg-white/5">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-900 dark:text-white mb-1">Email Verified</div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          {authUser.isVerified || authUser.email_verified ? 'Verified' : 'Not verified'}
                        </div>
                      </div>
                      {authUser.isVerified || authUser.email_verified ? (
                        <CheckCircle2 className="w-8 h-8 text-green-500 dark:text-green-400" />
                      ) : (
                        <Mail className="w-8 h-8 text-gray-400" />
                      )}
                    </div>
                  </div>
                </div>
          </motion.div>
            )}

          {activeTab === 'kyc' && (
            <motion.div
              key="kyc"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="card p-6 space-y-6"
            >
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">KYC Verification</h2>
                <p className="text-gray-600 dark:text-gray-400">Verify your identity to unlock all platform features</p>
              </div>

              {loadingKyc ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 text-[#0EA5E9] animate-spin" />
                </div>
              ) : kycData ? (
                <div className="space-y-6">
                  {/* KYC Status Card */}
                  <div className="p-6 bg-gradient-to-r from-[#0EA5E9]/10 to-[#3B82F6]/10 border border-[#0EA5E9]/30 rounded-xl">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">KYC Status</h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Current verification level: {kycData.level || 0}
                        </p>
                      </div>
                      {(() => {
                        // Check if any documents are approved
                        const hasApprovedDocuments = kycData.documents && kycData.documents.some((doc: any) => doc.status === 'approved');
                        // Determine effective status: if documents are approved, show approved; otherwise use status
                        const effectiveStatus = hasApprovedDocuments && (kycData.status === 'pending' || kycData.status === 'submitted') 
                          ? 'approved' 
                          : (kycData.status || kycData.kycStatus || 'not_started');
                        return (
                          <div className={`px-4 py-2 rounded-lg border-2 font-semibold capitalize ${getKycStatusColor(effectiveStatus)}`}>
                            {effectiveStatus}
                          </div>
                        );
                      })()}
                    </div>
                    
                    {kycData.submittedAt && (
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        <Clock className="w-4 h-4 inline mr-1" />
                        Submitted: {new Date(kycData.submittedAt).toLocaleDateString()}
                      </div>
                    )}
                    {kycData.approvedAt && (
                      <div className="text-sm text-green-600 dark:text-green-400 mt-1">
                        <CheckCircle className="w-4 h-4 inline mr-1" />
                        Approved: {new Date(kycData.approvedAt).toLocaleDateString()}
                      </div>
                    )}
                  </div>

                  {/* KYC Benefits */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 bg-secondary-800/50 rounded-lg border border-secondary-700">
                      <div className="text-2xl mb-2">💰</div>
                      <h4 className="text-white font-medium mb-1">Higher Limits</h4>
                      <p className="text-sm text-secondary-400">
                        {kycData.status === 'approved' ? 'Unlimited' : 'Up to'} $50,000/day withdrawal
                      </p>
                    </div>
                    <div className="p-4 bg-secondary-800/50 rounded-lg border border-secondary-700">
                      <div className="text-2xl mb-2">🔒</div>
                      <h4 className="text-white font-medium mb-1">Enhanced Security</h4>
                      <p className="text-sm text-secondary-400">Verified identity protection</p>
                    </div>
                    <div className="p-4 bg-secondary-800/50 rounded-lg border border-secondary-700">
                      <div className="text-2xl mb-2">✨</div>
                      <h4 className="text-white font-medium mb-1">Full Access</h4>
                      <p className="text-sm text-secondary-400">
                        {kycData.status === 'approved' ? 'All features unlocked' : 'Unlock all features'}
                      </p>
                    </div>
                  </div>

                  {/* Document Upload Section */}
                  <div className="p-6 bg-secondary-800/50 rounded-lg border border-secondary-700">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h4 className="text-white font-medium mb-1">Upload KYC Documents</h4>
                        <p className="text-sm text-secondary-400">
                          Upload your identity documents for admin review. All documents are securely stored and reviewed by our team.
                        </p>
                      </div>
                      <Upload className="w-8 h-8 text-primary-400" />
                    </div>
                      
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-secondary-200 mb-2">
                            Document Type *
                          </label>
                          <select
                            value={selectedDocumentType}
                            onChange={(e) => setSelectedDocumentType(e.target.value)}
                            className="input w-full"
                          >
                            <option value="">Select document type</option>
                            <option value="id">Government ID (Passport/Driver's License/National ID)</option>
                            <option value="passport">Passport</option>
                            <option value="license">Driver's License</option>
                            <option value="selfie">Selfie with ID</option>
                            <option value="address">Proof of Address (Utility Bill/Bank Statement)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-secondary-200 mb-2">
                            Upload Documents *
                          </label>
                          <div className="border-2 border-dashed border-secondary-600 rounded-lg p-6 text-center hover:border-primary-500 transition-colors">
                            <Upload className="w-8 h-8 text-secondary-400 mx-auto mb-2" />
                            <p className="text-secondary-300 mb-2">
                              {selectedFiles.length > 0 
                                ? `${selectedFiles.length} file(s) selected` 
                                : 'Click to select files or drag and drop'}
                            </p>
                            <p className="text-xs text-secondary-400 mb-4">
                              Max 5 files, 10MB each. Supported: PDF, JPG, PNG
                            </p>
                            <input
                              type="file"
                              accept="image/*,.pdf"
                              multiple
                              max={5}
                              className="hidden"
                              id="document-upload"
                              onChange={(e) => {
                                if (e.target.files) {
                                  const files = Array.from(e.target.files);
                                  if (files.length > 5) {
                                    toast.error('Maximum 5 files allowed');
                                    return;
                                  }
                                  // Check file sizes
                                  const oversized = files.find(f => f.size > 10 * 1024 * 1024);
                                  if (oversized) {
                                    toast.error('File size must be less than 10MB');
                                    return;
                                  }
                                  setSelectedFiles(files);
                                }
                              }}
                            />
                            <label htmlFor="document-upload" className="btn btn-outline btn-sm cursor-pointer">
                              Choose Files
                            </label>
                            {selectedFiles.length > 0 && (
                              <div className="mt-4 space-y-2">
                                {selectedFiles.map((file, index) => (
                                  <div key={index} className="flex items-center justify-between p-2 bg-secondary-900/50 rounded text-sm">
                                    <span className="text-white">{file.name}</span>
                                    <button
                                      onClick={() => setSelectedFiles(prev => prev.filter((_, i) => i !== index))}
                                      className="text-red-400 hover:text-red-300"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={handleDocumentUpload}
                          disabled={uploadingDocument || !selectedDocumentType || selectedFiles.length === 0}
                          className="w-full px-6 py-3 bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] text-white rounded-xl hover:shadow-lg hover:shadow-[#0EA5E9]/30 transition-all font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {uploadingDocument ? (
                            <>
                              <Loader2 className="w-5 h-5 animate-spin" />
                              Uploading...
                            </>
                          ) : (
                            <>
                              <Upload className="w-5 h-5" />
                              Upload Documents for Review
                            </>
                          )}
                        </motion.button>
                      </div>
                    </div>

                  {/* Documents Status */}
                  {kycData.documents && kycData.documents.length > 0 && (
                    <div className="p-6 bg-secondary-800/50 rounded-lg border border-secondary-700">
                      <h4 className="text-white font-medium mb-4">Uploaded Documents</h4>
                      <div className="space-y-3">
                        {kycData.documents.map((doc: any, index: number) => (
                          <div key={index} className="flex items-center justify-between p-3 bg-secondary-900/50 rounded-lg">
                            <div className="flex items-center gap-3">
                              <FileText className="w-5 h-5 text-primary-400" />
                              <div>
                                <p className="text-white font-medium capitalize">{doc.type || 'Document'}</p>
                                <p className="text-sm text-secondary-400">
                                  Status: <span className="capitalize">{doc.status || 'pending'}</span>
                                  {doc.rejection_reason && doc.status === 'rejected' && (
                                    <span className="block text-red-400 mt-1">Reason: {doc.rejection_reason}</span>
                                  )}
                                </p>
                              </div>
                            </div>
                            {doc.status === 'approved' ? (
                              <CheckCircle className="w-5 h-5 text-green-400" />
                            ) : doc.status === 'rejected' ? (
                              <XCircle className="w-5 h-5 text-red-400" />
                            ) : (
                              <Clock className="w-5 h-5 text-yellow-400" />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Next Level Requirements */}
                  {kycData.nextLevel && (
                    <div className="p-6 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                      <h4 className="text-blue-400 font-medium mb-2">Next Level Requirements</h4>
                      <p className="text-sm text-secondary-300 mb-3">
                        To reach level {kycData.level + 1}, complete the following:
                      </p>
                      <ul className="space-y-2 text-sm text-secondary-300">
                        {kycData.nextLevel.requiredDocuments?.map((req: string, index: number) => (
                          <li key={index} className="flex items-center gap-2">
                            <AlertTriangle className="w-4 h-4 text-blue-400" />
                            {req}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Action Button */}
                  {(kycData.status === 'not_started' || kycData.status === 'rejected' || !kycData.status) && (
                    <div className="pt-4 border-t border-gray-200 dark:border-white/10">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => router.push('/kyc')}
                        className="w-full px-6 py-3 bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] text-white rounded-xl hover:shadow-lg hover:shadow-[#0EA5E9]/30 transition-all font-medium flex items-center justify-center gap-2"
                      >
                        <Shield className="w-5 h-5" />
                        {kycData.status === 'rejected' ? 'Resubmit KYC' : 'Start KYC Verification'}
                        <ArrowRight className="w-5 h-5" />
                      </motion.button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Shield className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">KYC Not Started</h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-6">
                    Complete KYC verification to unlock all platform features and higher transaction limits.
                  </p>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => router.push('/kyc')}
                    className="px-6 py-3 bg-gradient-to-r from-[#0EA5E9] to-[#3B82F6] text-white rounded-xl hover:shadow-lg hover:shadow-[#0EA5E9]/30 transition-all font-medium flex items-center gap-2 mx-auto"
                  >
                    <Shield className="w-5 h-5" />
                    Start KYC Verification
                    <ArrowRight className="w-5 h-5" />
                  </motion.button>
                </div>
              )}
            </motion.div>
          )}

          {/* Secret Key Section - Only visible when KYC is approved or has approved documents */}
          {activeTab === 'kyc' && kycData && (() => {
            // Check if overall status is approved
            const isStatusApproved = kycData.status === 'approved' || kycData.kycStatus === 'approved';
            // Check if any documents are approved
            const hasApprovedDocuments = kycData.documents && kycData.documents.some((doc: any) => doc.status === 'approved');
            return isStatusApproved || hasApprovedDocuments;
          })() && (
            <motion.div
              key="secret-key"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="card p-6 space-y-6 mt-6 border-2 border-green-500/30"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
                    <Key className="w-6 h-6 text-green-400" />
                    Secret Key (Verified Users Only)
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 text-sm">
                    Your KYC is verified. You can now view your wallet secret key.
                  </p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-400" />
              </div>

              {!showSecretKey ? (
                <div className="p-6 bg-yellow-500/10 border border-yellow-500/30 rounded-lg mb-4">
                  <div className="flex items-start gap-3 mb-4">
                    <AlertTriangle className="w-5 h-5 text-yellow-400 mt-0.5" />
                    <div>
                      <h4 className="text-yellow-400 font-medium mb-1">Important Security Warning</h4>
                      <ul className="text-sm text-secondary-300 space-y-1">
                        <li>• Never share your private key with anyone</li>
                        <li>• Store it in a secure location</li>
                        <li>• Anyone with your private key has full control of your wallet</li>
                        <li>• We cannot recover your funds if you lose your private key</li>
                      </ul>
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="block text-sm font-medium text-secondary-200 mb-2">
                      Select Network *
                    </label>
                    <select
                      value={selectedNetwork}
                      onChange={(e) => setSelectedNetwork(e.target.value)}
                      className="input w-full"
                    >
                      <option value="ethereum">Ethereum</option>
                      <option value="polygon">Polygon</option>
                      <option value="bsc">Binance Smart Chain (BSC)</option>
                    </select>
                  </div>

                  <div className="mb-4">
                    <label className="block text-sm font-medium text-secondary-200 mb-2">
                      Enter Your Password to Reveal Secret Key *
                    </label>
                    <div className="relative">
                      <input
                        type={showPasswords.current ? 'text' : 'password'}
                        value={passwordForSecret}
                        onChange={(e) => setPasswordForSecret(e.target.value)}
                        className="input w-full pr-10"
                        placeholder="Enter your account password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswords(prev => ({ ...prev, current: !prev.current }))}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300"
                      >
                        {showPasswords.current ? (
                          <EyeOff className="w-5 h-5" />
                        ) : (
                          <Eye className="w-5 h-5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleRevealSecretKey(selectedNetwork)}
                    disabled={loadingSecretKey || !passwordForSecret}
                    className="w-full px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl hover:shadow-lg hover:shadow-green-500/30 transition-all font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loadingSecretKey ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      <>
                        <Key className="w-5 h-5" />
                        Reveal Secret Key ({selectedNetwork})
                      </>
                    )}
                  </motion.button>
                </div>
              ) : secretKeyData ? (
                <div className="space-y-4">
                  <div className="p-6 bg-red-500/10 border border-red-500/30 rounded-lg">
                    <div className="flex items-start gap-3 mb-4">
                      <AlertTriangle className="w-6 h-6 text-red-400 mt-0.5" />
                      <div>
                        <h4 className="text-red-400 font-bold mb-2">⚠️ CRITICAL SECURITY WARNING</h4>
                        <p className="text-sm text-secondary-300">
                          Never share these keys with anyone! Store them in a secure, offline location. 
                          Anyone who has access to your private key can control your wallet and steal all your funds.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {/* Network Selector */}
                    <div className="p-4 bg-secondary-800/50 rounded-lg border border-secondary-700">
                      <label className="block text-sm font-medium text-secondary-400 mb-2">Select Network to View</label>
                      <div className="flex gap-2 mb-3">
                        {['ethereum', 'polygon', 'bsc'].map((network) => (
                          <button
                            key={network}
                            onClick={() => {
                              if (allNetworksSecrets[network]) {
                                setSecretKeyData(allNetworksSecrets[network]);
                                setSelectedNetwork(network);
                              } else {
                                setSelectedNetwork(network);
                                setShowSecretKey(false);
                                setSecretKeyData(null);
                              }
                            }}
                            className={`px-4 py-2 rounded-lg font-medium transition-colors capitalize ${
                              selectedNetwork === network
                                ? 'bg-primary-500 text-white'
                                : 'bg-secondary-700 text-secondary-300 hover:bg-secondary-600'
                            }`}
                          >
                            {network}
                          </button>
                        ))}
                      </div>
                      <p className="text-white font-mono capitalize text-sm">
                        Current: {secretKeyData.network || selectedNetwork}
                        {!allNetworksSecrets[selectedNetwork] && secretKeyData.network !== selectedNetwork && (
                          <span className="text-yellow-400 ml-2">(Not revealed yet)</span>
                        )}
                      </p>
                    </div>

                    <div className="p-4 bg-secondary-800/50 rounded-lg border border-secondary-700">
                      <label className="block text-sm font-medium text-secondary-400 mb-2">Wallet Address</label>
                      <div className="flex items-center gap-2">
                        <p className="text-white font-mono text-sm flex-1 break-all">{secretKeyData.address}</p>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(secretKeyData.address);
                            toast.success('Address copied!');
                          }}
                          className="p-2 hover:bg-secondary-700 rounded-lg transition-colors"
                        >
                          <Copy className="w-4 h-4 text-primary-400" />
                        </button>
                      </div>
                    </div>

                    <div className="p-4 bg-secondary-800/50 rounded-lg border border-red-500/50">
                      <label className="block text-sm font-medium text-red-400 mb-2">Private Key</label>
                      <div className="flex items-center gap-2">
                        <p className="text-white font-mono text-sm flex-1 break-all">{secretKeyData.privateKey}</p>
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(secretKeyData.privateKey);
                            toast.success('Private key copied!');
                          }}
                          className="p-2 hover:bg-secondary-700 rounded-lg transition-colors"
                        >
                          <Copy className="w-4 h-4 text-red-400" />
                        </button>
                      </div>
                    </div>

                    {secretKeyData.mnemonic && (
                      <div className="p-4 bg-secondary-800/50 rounded-lg border border-orange-500/50">
                        <label className="block text-sm font-medium text-orange-400 mb-2">Mnemonic Phrase (12 words)</label>
                        <div className="flex items-center gap-2">
                          <p className="text-white font-mono text-sm flex-1 break-all">{secretKeyData.mnemonic}</p>
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(secretKeyData.mnemonic);
                              toast.success('Mnemonic copied!');
                            }}
                            className="p-2 hover:bg-secondary-700 rounded-lg transition-colors"
                          >
                            <Copy className="w-4 h-4 text-orange-400" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-secondary-700 space-y-3">
                    {/* Show reveal button if current network's secrets not revealed */}
                    {(!allNetworksSecrets[selectedNetwork] || secretKeyData.network !== selectedNetwork) && (
                      <div className="p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
                        <p className="text-sm text-yellow-400 mb-3">
                          Secret key for <strong>{selectedNetwork}</strong> not revealed yet. Enter password to reveal.
                        </p>
                        <div className="space-y-3">
                          <div className="relative">
                            <input
                              type={showPasswords.current ? 'text' : 'password'}
                              value={passwordForSecret}
                              onChange={(e) => setPasswordForSecret(e.target.value)}
                              className="input w-full pr-10"
                              placeholder="Enter your account password"
                              onKeyPress={(e) => {
                                if (e.key === 'Enter' && passwordForSecret && !loadingSecretKey) {
                                  handleRevealSecretKey(selectedNetwork);
                                }
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => setShowPasswords(prev => ({ ...prev, current: !prev.current }))}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400"
                            >
                              {showPasswords.current ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                            </button>
                          </div>
                          <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => handleRevealSecretKey(selectedNetwork)}
                            disabled={loadingSecretKey || !passwordForSecret}
                            className="w-full px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl hover:shadow-lg transition-all font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {loadingSecretKey ? (
                              <>
                                <Loader2 className="w-5 h-5 animate-spin" />
                                Revealing...
                              </>
                            ) : (
                              <>
                                <Key className="w-5 h-5" />
                                Reveal {selectedNetwork.charAt(0).toUpperCase() + selectedNetwork.slice(1)} Secret Key
                              </>
                            )}
                          </motion.button>
                        </div>
                      </div>
                    )}
                    
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        setShowSecretKey(false);
                        setSecretKeyData(null);
                      }}
                      className="w-full px-6 py-3 bg-secondary-700 hover:bg-secondary-600 text-white rounded-xl transition-all font-medium"
                    >
                      Hide Secret Key
                    </motion.button>
                  </div>
                </div>
              ) : null}
            </motion.div>
          )}
        </AnimatePresence>
        </div>
      </div>
    </TrustWalletLayout>
  );
}
