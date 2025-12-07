import UserManagementClient from '@/components/UserManagementClient';
import AuthGuard from '@/components/AuthGuard';

export default function UserManagementPage() {
  return (
    <AuthGuard requireAdmin={true} requireVerified={true}>
      <div className="container mx-auto p-6 space-y-8">
        <UserManagementClient />
      </div>
    </AuthGuard>
  );
}
