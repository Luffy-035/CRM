'use server';

import connectToDatabase from '@/lib/db';
import Lead from '@/lib/models/Lead';
import { assignUserToLead } from '@/lib/actions/leads';
import { clerkClient } from '@clerk/nextjs/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import mongoose from 'mongoose';

/**
 * Check if current user is admin
 */
async function checkAdmin() {
  const user = await currentUser();
  
  if (!user) {
    throw new Error('Unauthorized');
  }

  const role = user.publicMetadata?.role;
  
  if (role !== 'admin') {
    throw new Error('Admin access required');
  }
  
  return true;
}

/**
 * Get count of active leads for a specific user
 * Only counts leads with status 'new' or 'contacted'
 */
export async function getLeadCountForUser(userId) {
  try {
    await connectToDatabase();

    const count = await Lead.countDocuments({
      assigned_to: userId,
      status: { $in: ['new', 'contacted'] },
      is_archived: false
    });

    return count;
  } catch (error) {
    console.error('Error getting lead count for user:', error);
    return 0;
  }
}

/**
 * Get all users from Clerk with their auto-assignment status and lead counts
 */
export async function getAllUsers() {
  try {
    await checkAdmin();
    await connectToDatabase();

    const client = await clerkClient();
    
    // Fetch all users from Clerk
    const clerkUsers = await client.users.getUserList({ limit: 100 });

    // Combine Clerk data with lead counts
    const usersWithStats = await Promise.all(
      clerkUsers.data.map(async (clerkUser) => {
        const leadCount = await getLeadCountForUser(clerkUser.id);
        const autoAssignEnabled = clerkUser.publicMetadata?.autoAssignEnabled || false;
        const lastAssignedAt = clerkUser.publicMetadata?.lastAssignedAt || null;

        return {
          id: clerkUser.id,
          name: `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || 'Unknown',
          email: clerkUser.emailAddresses[0]?.emailAddress || '',
          imageUrl: clerkUser.imageUrl || '',
          autoAssignEnabled,
          leadCount,
          lastAssignedAt
        };
      })
    );

    return JSON.parse(JSON.stringify(usersWithStats));
  } catch (error) {
    console.error('Error getting all users:', error);
    throw error;
  }
}

/**
 * Toggle auto-assignment for a user
 */
export async function toggleUserAutoAssignment(clerkUserId, enabled) {
  try {
    await checkAdmin();

    const client = await clerkClient();
    
    // Get current user to preserve other metadata
    const user = await client.users.getUser(clerkUserId);
    
    // Update publicMetadata with autoAssignEnabled
    await client.users.updateUserMetadata(clerkUserId, {
      publicMetadata: {
        ...user.publicMetadata,
        autoAssignEnabled: enabled
      }
    });

    console.log(`[Assignment] Auto-assignment ${enabled ? 'enabled' : 'disabled'} for user ${clerkUserId}`);

    return { success: true };
  } catch (error) {
    console.error('Error toggling auto-assignment:', error);
    throw error;
  }
}

/**
 * Get all users eligible for auto-assignment
 */
export async function getEligibleUsers() {
  try {
    await connectToDatabase();
    
    const client = await clerkClient();
    
    // Fetch all users from Clerk
    const clerkUsers = await client.users.getUserList({ limit: 100 });

    // Filter users who have autoAssignEnabled set to true
    const eligibleUsers = clerkUsers.data
      .filter(user => user.publicMetadata?.autoAssignEnabled === true)
      .map(user => ({
        clerkUserId: user.id,
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Unknown',
        email: user.emailAddresses[0]?.emailAddress || '',
        imageUrl: user.imageUrl || ''
      }));

    return JSON.parse(JSON.stringify(eligibleUsers));
  } catch (error) {
    console.error('Error getting eligible users:', error);
    return [];
  }
}

/**
 * Core auto-assignment algorithm - Least Loaded
 * Assigns lead to user with fewest active leads
 * If tie, randomly selects one
 */
export async function assignLeadAutomatically(leadId) {
  try {
    await connectToDatabase();

    // Validate lead ID
    if (!mongoose.Types.ObjectId.isValid(leadId)) {
      throw new Error('Invalid lead ID');
    }

    // Check if lead exists and is not already assigned
    const lead = await Lead.findById(leadId);
    if (!lead) {
      throw new Error('Lead not found');
    }

    if (lead.assigned_to) {
      console.log(`[Assignment] Lead ${leadId} already assigned to ${lead.assigned_to}`);
      return { success: false, reason: 'already_assigned' };
    }

    // Get all eligible users
    const eligibleUsers = await getEligibleUsers();

    if (eligibleUsers.length === 0) {
      console.log('[Assignment] No users eligible for auto-assignment');
      return { success: false, reason: 'no_eligible_users' };
    }

    // Get lead counts for all eligible users
    const usersWithCounts = await Promise.all(
      eligibleUsers.map(async (user) => ({
        ...user,
        activeLeadCount: await getLeadCountForUser(user.clerkUserId)
      }))
    );

    // Find the minimum lead count
    const minLeadCount = Math.min(...usersWithCounts.map(u => u.activeLeadCount));

    // Get all users with the minimum lead count
    const leastLoadedUsers = usersWithCounts.filter(u => u.activeLeadCount === minLeadCount);

    // If multiple users have same count, randomly select one
    const selectedUser = leastLoadedUsers[Math.floor(Math.random() * leastLoadedUsers.length)];

    console.log(`[Assignment] Assigning lead ${leadId} to user ${selectedUser.name} (${selectedUser.clerkUserId}) with ${selectedUser.activeLeadCount} active leads`);

    // Assign the lead using existing function
    await assignUserToLead(leadId, selectedUser.clerkUserId);

    // Update user's lastAssignedAt timestamp in Clerk metadata
    try {
      const client = await clerkClient();
      const user = await client.users.getUser(selectedUser.clerkUserId);
      
      await client.users.updateUserMetadata(selectedUser.clerkUserId, {
        publicMetadata: {
          ...user.publicMetadata,
          lastAssignedAt: new Date().toISOString()
        }
      });
    } catch (metadataError) {
      console.error('[Assignment] Failed to update lastAssignedAt:', metadataError);
      // Don't fail the assignment if metadata update fails
    }

    return { 
      success: true, 
      assignedTo: {
        id: selectedUser.clerkUserId,
        name: selectedUser.name,
        email: selectedUser.email,
        leadCount: selectedUser.activeLeadCount
      }
    };
  } catch (error) {
    console.error('[Assignment] Error in auto-assignment:', error);
    throw error;
  }
}

/**
 * Get auto-assignment statistics
 */
export async function getAssignmentStats() {
  try {
    await checkAdmin();
    await connectToDatabase();
    
    const client = await clerkClient();
    
    // Fetch all users from Clerk
    const clerkUsers = await client.users.getUserList({ limit: 100 });
    
    // Filter enabled users
    const enabledUsers = clerkUsers.data.filter(
      user => user.publicMetadata?.autoAssignEnabled === true
    );
    
    const totalEnabledUsers = enabledUsers.length;
    
    let totalActiveLeads = 0;
    for (const user of enabledUsers) {
      const count = await getLeadCountForUser(user.id);
      totalActiveLeads += count;
    }

    const avgLeadsPerUser = totalEnabledUsers > 0 ? (totalActiveLeads / totalEnabledUsers).toFixed(1) : 0;

    return {
      totalEnabledUsers,
      totalActiveLeads,
      avgLeadsPerUser
    };
  } catch (error) {
    console.error('Error getting assignment stats:', error);
    return {
      totalEnabledUsers: 0,
      totalActiveLeads: 0,
      avgLeadsPerUser: 0
    };
  }
}
