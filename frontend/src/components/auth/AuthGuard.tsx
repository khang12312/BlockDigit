'use client';

import { useAuth } from '@/contexts/AuthContext';
import { Loader2, Shield, AlertTriangle } from 'lucide-react';
import Link from 'next/link';

interface AuthGuardProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  requireKYC?: boolean;
  requireEmailVerification?: boolean;
}

export default function AuthGuard({
  children,
  fallback,
  requireKYC = false,
  requireEmailVerification = false
}: AuthGuardProps) {
  const { user, isAuthenticated, isLoading } = useAuth();

  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary-500 mx-auto mb-4" />
          <p className="text-secondary-300">Verifying authentication...</p>
        </div>
      </div>
    );
  }

  // Show fallback or login prompt if not authenticated
  if (!isAuthenticated || !user) {
    if (fallback) {
      return <>{fallback}</>;
    }

    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center">
          <div className="card p-8">
            <Shield className="w-16 h-16 text-primary-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">Authentication Required</h2>
            <p className="text-secondary-300 mb-6">
              You need to be logged in to access this page.
            </p>
            <div className="space-y-3">
              <Link href="/auth/login" className="btn btn-primary w-full">
                Sign In
              </Link>
              <Link href="/auth/register" className="btn btn-secondary w-full">
                Create Account
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Check email verification requirement
  if (requireEmailVerification && !user.isVerified) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center">
          <div className="card p-8">
            <AlertTriangle className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">Email Verification Required</h2>
            <p className="text-secondary-300 mb-6">
              Please verify your email address to continue using all features.
            </p>
            <div className="space-y-3">
              <button className="btn btn-primary w-full">
                Resend Verification Email
              </button>
              <Link href="/dashboard" className="btn btn-secondary w-full">
                Continue with Limited Access
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Check KYC requirement
  if (requireKYC && user.kycStatus !== 'approved') {
    const getKYCMessage = () => {
      switch (user.kycStatus) {
        case 'pending':
          return 'Please complete your KYC verification to access this feature.';
        case 'submitted':
          return 'Your KYC verification is under review. Please wait for approval.';
        case 'rejected':
          return 'Your KYC verification was rejected. Please resubmit your documents.';
        case 'expired':
          return 'Your KYC verification has expired. Please update your documents.';
        default:
          return 'KYC verification is required to access this feature.';
      }
    };

    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center">
          <div className="card p-8">
            <AlertTriangle className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-white mb-2">KYC Verification Required</h2>
            <p className="text-secondary-300 mb-6">
              {getKYCMessage()}
            </p>
            <div className="space-y-3">
              {user.kycStatus === 'pending' || user.kycStatus === 'rejected' || user.kycStatus === 'expired' ? (
                <Link href="/kyc" className="btn btn-primary w-full">
                  Complete KYC Verification
                </Link>
              ) : (
                <div className="text-sm text-secondary-400">
                  Your verification is being processed. This usually takes 1-3 business days.
                </div>
              )}
              <Link href="/dashboard" className="btn btn-secondary w-full">
                Back to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // All checks passed, render children
  return <>{children}</>;
}
