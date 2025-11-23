'use client';

import { AdminRoute } from '@/components/auth/AdminRoute';
import { AdminLayout } from '@/components/layout/AdminLayout';
import KYCManagement from '@/components/admin/KYCManagement';

export default function AdminKYCPage() {
  return (
    <AdminRoute>
      <AdminLayout>
        <KYCManagement />
      </AdminLayout>
    </AdminRoute>
  );
}
