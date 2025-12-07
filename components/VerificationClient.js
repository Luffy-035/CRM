'use client';

import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useClerk } from '@clerk/nextjs';
import { CheckCircle, XCircle, Clock } from 'lucide-react';

export default function VerificationClient({ status }) {
  const router = useRouter();
  const { signOut } = useClerk();
  
  // Handle sign out
  const handleSignOut = async () => {
    await signOut();
    router.push('/');
  };
  
  return (
    <Card className="w-full max-w-md shadow-lg rounded-xl overflow-hidden">
      <CardHeader className="pb-2">
        <CardTitle className="text-xl font-bold text-center">
          {status === 'pending' && 'Verification Pending'}
          {status === 'declined' && 'Access Declined'}
          {status === 'approved' && 'Verification Approved'}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6 text-center">
        <div className="flex justify-center mb-6">
          {status === 'pending' && (
            <Clock className="h-16 w-16 text-yellow-500" />
          )}
          {status === 'declined' && (
            <XCircle className="h-16 w-16 text-red-500" />
          )}
          {status === 'approved' && (
            <CheckCircle className="h-16 w-16 text-green-500" />
          )}
        </div>
        
        <div className="space-y-4">
          {status === 'pending' && (
            <>
              <p className="text-gray-600">
                Your account is pending verification by an administrator.
                Please check back later or contact support for assistance.
              </p>
              <Button 
                variant="outline" 
                className="w-full" 
                onClick={handleSignOut}
              >
                Sign Out
              </Button>
            </>
          )}
          
          {status === 'declined' && (
            <>
              <p className="text-gray-600">
                Your account access has been declined by an administrator.
                Please contact support for more information.
              </p>
              <Button 
                variant="outline" 
                className="w-full" 
                onClick={handleSignOut}
              >
                Sign Out
              </Button>
            </>
          )}
          
          {status === 'approved' && (
            <>
              <p className="text-gray-600">
                Your account has been verified and approved.
                You now have full access to the application.
              </p>
              <Button 
                className="w-full" 
                onClick={() => router.push('/')}
              >
                Go to Dashboard
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}