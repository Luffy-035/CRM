import { getLeads } from '@/lib/actions/leads';
import LeadsClient from '@/components/LeadsClient';
import { checkUserRole,getCurrentUserId } from '@/lib/util-server';
import AuthGuard from '@/components/AuthGuard';

export default async function LeadsPage({ searchParams }) {  // Get query parameters with defaults
  const params = await searchParams
  const status = params?.status;
  const search = params?.search || '';
  const source = params?.source;
  const page = parseInt(params.page || '1', 10);
  
  const isAdmin = await checkUserRole('admin');
  const userId = await getCurrentUserId();
  
  // Fetch leads data
  const data = await getLeads({
    status: status === 'all' ? null : status,
    source: source,
    searchQuery: search,
    page,
    limit: 10,
    userId: isAdmin ? null : userId // Only filter by userId for non-admin users
  });

  return (
    <AuthGuard requireVerified={true}>

    <div className="container mx-auto p-6 space-y-8">
      <LeadsClient initialData={data} isAdmin={isAdmin} />
    </div>
    </AuthGuard>
  );
}