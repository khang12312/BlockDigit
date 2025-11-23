'use client';

import { AdminRoute } from '@/components/auth/AdminRoute';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { AdminManagement } from '@/components/admin/AdminManagement';

export default function AdminManagementPage() {
  return (
    <AdminRoute>
      <AdminLayout>
          <AdminManagement />
      </AdminLayout>
    </AdminRoute>
  );
}
