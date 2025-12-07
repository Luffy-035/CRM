import { getAllUsers, getAssignmentStats } from '@/lib/actions/assignment';
import AssignmentClient from '@/components/AssignmentClient';
import { checkUserRole } from '@/lib/util-server';
import { redirect } from 'next/navigation';
import AuthGuard from '@/components/AuthGuard';

export default async function AssignmentPage() {
  // Check if user is admin
  const isAdmin = await checkUserRole('admin');
  
  if (!isAdmin) {
    redirect('/leads?access=denied');
  }

  // Fetch all users and stats
  const users = await getAllUsers();
  const stats = await getAssignmentStats();

  return (
    <AuthGuard requireVerified={true}>
      <div className="container mx-auto p-6 space-y-8">
        <AssignmentClient 
          initialUsers={users} 
          initialStats={stats}
        />
      </div>
    </AuthGuard>
  );
}
