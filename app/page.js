import { getDashboardStats } from '@/lib/actions/dashboard';
import DashboardClient from '@/components/DashboardClient';
import { checkUserRole,getCurrentUserId } from '@/lib/util-server';
import AuthGuard from '@/components/AuthGuard';

export default async function DashboardPage() {
  const isAdmin = await checkUserRole('admin');
  const userId = await getCurrentUserId();
  
  // Get dashboard stats based on user role
  const data = await getDashboardStats(isAdmin ? null : userId);

  return (
    <AuthGuard>

    <div className="container mx-auto p-6 space-y-8">
      <DashboardClient data={data} isAdmin={isAdmin} />
    </div>
    </AuthGuard>
  );
}