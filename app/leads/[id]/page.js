import { getLead } from '@/lib/actions/leads';
import LeadDetailClient from '@/components/LeadDetailClient';
import { checkUserRole, hasLeadAccess } from '@/lib/util-server';
import { redirect } from 'next/navigation';
import AuthGuard from '@/components/AuthGuard';

export default async function LeadDetailPage({ params }) {
  const leadId = params.id;
  const lead = await getLead(leadId);
  
  if (!lead) {
    return (
      <div className="container mx-auto p-6 space-y-8">
        <h1 className="text-3xl font-bold mb-8">Lead Not Found</h1>
        <p>The lead you're looking for doesn't exist or has been removed.</p>
      </div>
    );
  }
  
  // Check if user has access to this lead
  const isAdmin = await checkUserRole('admin');
  const hasAccess = await hasLeadAccess(leadId);
  
  if (!isAdmin && !hasAccess) {
    // Redirect to leads page with access denied message
    redirect('/leads?access=denied');
  }

  return (
    <AuthGuard requireVerified={true}>

    <div className="container mx-auto p-6 space-y-8">
      <LeadDetailClient lead={lead} isAdmin={isAdmin} />
    </div>
    </ AuthGuard>
  );
}