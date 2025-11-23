'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAuth?: boolean;
  requireAdmin?: boolean;
  requireKYC?: boolean;
  redirectTo?: string;
}

export default function ProtectedRoute({
  children,
  requireAuth = true,
  requireAdmin = false,
  requireKYC = false,
  redirectTo
}: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    // If authentication is required but user is not authenticated
    if (requireAuth && !isAuthenticated) {
      router.push(redirectTo || '/auth/login');
      return;
    }

    // If admin access is required but user is not admin
    if (requireAdmin && (!user || user.role !== 'admin')) {
      router.push('/dashboard');
      return;
    }

    // If KYC is required but user hasn't completed KYC
    if (requireKYC && (!user || user.kycStatus !== 'approved')) {
      router.push('/kyc');
      return;
    }

    // If user is authenticated but trying to access auth pages
    if (!requireAuth && isAuthenticated) {
      if (user?.role === 'super_admin') {
        router.push('/admin');
      } else if (user?.role === 'payout_admin') {
        router.push('/admin/payouts');
      } else if (user?.role === 'report_admin') {
        router.push('/admin/reports');
      } else if (user?.role === 'notification_admin') {
        router.push('/admin/notifications');
      } else if (user?.role === 'admin') {
        router.push('/admin');
      } else {
        router.push('/dashboard');
      }
      return;
    }
  }, [isLoading, isAuthenticated, user, requireAuth, requireAdmin, requireKYC, router, redirectTo]);

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary-500 mx-auto mb-4" />
          <p className="text-secondary-300">Loading...</p>
        </div>
      </div>
    );
  }

  // If authentication is required but user is not authenticated, don't render children
  if (requireAuth && !isAuthenticated) {
    return null;
  }

  // If admin access is required but user is not admin, don't render children
  if (requireAdmin && (!user || user.role !== 'admin')) {
    return null;
  }

  // If KYC is required but user hasn't completed KYC, don't render children
  if (requireKYC && (!user || user.kycStatus !== 'approved')) {
    return null;
  }

  // If user is authenticated but trying to access auth pages, don't render children
  if (!requireAuth && isAuthenticated) {
    return null;
  }

  return <>{children}</>;
}
