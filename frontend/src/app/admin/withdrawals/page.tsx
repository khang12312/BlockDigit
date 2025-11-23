'use client';

import { AdminRoute } from '@/components/auth/AdminRoute';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { WithdrawalApprovals } from '@/components/admin/WithdrawalApprovals';

export default function AdminWithdrawalsPage() {
  return (
    <AdminRoute>
      <AdminLayout>
          <WithdrawalApprovals />
      </AdminLayout>
    </AdminRoute>
  );
}
