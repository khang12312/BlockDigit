'use client';

import { AdminRoute } from '@/components/auth/AdminRoute';
import { AdminLayout } from '@/components/layout/AdminLayout';
import ConversionRateManager from '@/components/admin/ConversionRateManager';

export default function AdminConversionRatePage() {
  return (
    <AdminRoute>
      <AdminLayout>
        <ConversionRateManager />
      </AdminLayout>
    </AdminRoute>
  );
}
