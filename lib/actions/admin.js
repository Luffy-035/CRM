'use server';

import connectToDatabase from '@/lib/db';
import Lead from '@/lib/models/Lead';
import clerkClient from '@clerk/clerk-sdk-node';

// Get all users with pagination and search
export async function getUsers(searchQuery = '') {
  try {
    const users = await clerkClient.users.getUserList({
      limit: 100,
    });

    // Filter users based on search query
    const filteredUsers = users.filter(user => {
      if (!searchQuery) return true;
      
      const fullName = `${user.firstName} ${user.lastName}`.toLowerCase();
      const email = user.emailAddresses[0]?.emailAddress.toLowerCase() || '';
      const userId = user.id.toLowerCase();
      
      return fullName.includes(searchQuery.toLowerCase()) || 
        email.includes(searchQuery.toLowerCase()) || 
        userId.includes(searchQuery.toLowerCase());
    });

    // Format user data
    return filteredUsers.map(user => ({
      id: user.id,
      name: `${user.firstName} ${user.lastName}`,
      email: user.emailAddresses[0]?.emailAddress || '',
      imageUrl: user.imageUrl,
      role: user.publicMetadata?.role || 'user',
      status: user.publicMetadata?.status || 'pending'
    }));
  } catch (error) {
    console.error('Error fetching users:', error);
    throw new Error('Failed to fetch users');
  }
}

// Get leads assigned to a specific user
export async function getLeadsByUserId(userId) {
  try {
    await connectToDatabase();
    
    const leads = await Lead.find({ 
      assigned_to: userId,
      is_archived: false 
    })
    .sort({ createdAt: -1 })
    .select('_id full_name email phone_number status createdAt');
    
    return JSON.parse(JSON.stringify(leads));
  } catch (error) {
    console.error('Error fetching user leads:', error);
    throw new Error('Failed to fetch user leads');
  }
}

// Get users pending verification
export async function getPendingUsers() {
  try {
    const users = await clerkClient.users.getUserList({
      limit: 100,
    });
    
    // Filter users with pending status
    const pendingUsers = users.filter(user => 
      user.publicMetadata?.status === 'pending' || !user.publicMetadata?.status
    );
    
    // Format user data
    return pendingUsers.map(user => ({
      id: user.id,
      name: `${user.firstName} ${user.lastName}`,
      email: user.emailAddresses[0]?.emailAddress || '',
      imageUrl: user.imageUrl,
      createdAt: user.createdAt
    }));
  } catch (error) {
    console.error('Error fetching pending users:', error);
    throw new Error('Failed to fetch pending users');
  }
}