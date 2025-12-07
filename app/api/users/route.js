import { NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import clerkClient from '@clerk/clerk-sdk-node';

export async function GET(request) {
  try {
    // Check if the user is authenticated
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is admin
    const user = await currentUser();
    const role = user?.publicMetadata?.role;
    
    if (role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    
    // Get the search query from the URL
    const url = new URL(request.url);
    const query = url.searchParams.get('query') || '';

    // Fetch users from Clerk
    const users = await clerkClient.users.getUserList({
      limit: 200,
    });

    
    // Filter users based on the search query
    const filteredUsers = users.filter(user => {
      const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();
      const email = user.emailAddresses[0]?.emailAddress.toLowerCase() || '';
      const userId = user.id.toLowerCase();
      
      return !query || 
        fullName.includes(query.toLowerCase()) || 
        email.includes(query.toLowerCase()) || 
        userId.includes(query.toLowerCase());
    });
    
    // Format the response
    const formattedUsers = filteredUsers.map(user => ({
      id: user.id,
      name: `${user.firstName} ${user.lastName}`,
      email: user.emailAddresses[0]?.emailAddress || '',
      imageUrl: user.imageUrl
    }));
    
    return NextResponse.json(formattedUsers);
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}