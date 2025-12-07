// app/(admin)/user-verification/page.tsx
import AuthGuard from '@/components/AuthGuard';
import UserVerificationClient from '@/components/UserVerificationClient';

export default function UserVerificationPage() {
  return (
    <AuthGuard requireAdmin={true} requireVerified={true}>
      <div className="container mx-auto p-6 space-y-8">
        <UserVerificationClient />
      </div>
    </AuthGuard>
  );
}
