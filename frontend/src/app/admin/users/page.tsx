'use client';

import { AdminRoute } from '@/components/auth/AdminRoute';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { UserManagement } from '@/components/admin/UserManagement';

export default function AdminUsersPage() {
  return (
    <AdminRoute>
      <AdminLayout>
          <UserManagement />
      </AdminLayout>
    </AdminRoute>
  );
}
