import { checkUserVerificationStatus } from '@/lib/util-server';
import VerificationClient from '@/components/VerificationClient';
import AuthGuard from '@/components/AuthGuard';

export default async function VerificationPage() {
  // Get user verification status
  const status = await checkUserVerificationStatus();
  
  return (
    <AuthGuard requireVerified={false}>
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <VerificationClient status={status} />
      </div>
    </AuthGuard>
  );
}