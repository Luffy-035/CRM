'use client';

import { useEffect, useState } from 'react';
import { useUser } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export default function AuthGuard({ 
  children, 
  requireAdmin = false,
  requireVerified = true,
}) {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    // Wait until Clerk has loaded the user data
    if (!isLoaded) return;

    // If no user is logged in, they shouldn't be here
    if (!user) {
      router.replace('/');
      return;
    }

    // Get user metadata
    const role = user.publicMetadata.role;
    const status = user.publicMetadata.status;

    // Check if admin access is required but user is not an admin
    if (requireAdmin && role !== 'admin') {
      router.replace('/');
      return;
    }

    // Check if verification is required
    if (requireVerified) {
      // If user is pending or declined verification, redirect to verify page
      if (status === 'pending' || !status || status === 'declined') {
        router.replace('/verify');
        return;
      }
    }

    // If we got here, user is authorized
    setIsAuthorized(true);
  }, [user, isLoaded, router, requireAdmin, requireVerified]);

  // Show loading spinner while checking authorization
  if (!isAuthorized) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
      </div>
    );
  }

  // If authorized, render children
  return children;
}