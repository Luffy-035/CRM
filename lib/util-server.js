"use server"
import { auth, currentUser } from '@clerk/nextjs/server';
import { getLead } from './actions/leads';
import { clerkClient } from '@clerk/nextjs/server';

// Function to check if the current user has a specific role
export async function checkUserRole(role) {
    const user = await currentUser();
    return user?.publicMetadata?.role === role;
}

// Function to get the current user's ID
export async function getCurrentUserId() {
    const { userId } = await auth();
    return userId;
}

// Function to check if a user has access to a specific lead
export async function hasLeadAccess(leadId) {
    const { userId } = await auth();
    const user = await currentUser();
    const role = user?.publicMetadata?.role;

    // Admins always have access
    if (role === 'admin') return true;

    // For regular users, check if they are assigned to the lead
    const lead = await getLead(leadId);
    return lead?.lead?.assigned_to === userId;
}

// Function to check user verification status
export async function checkUserVerificationStatus() {
    const user = await currentUser();
    return user?.publicMetadata?.status || 'pending';
}

// Function to update user verification status
export async function updateUserVerificationStatus(userId, status) {
    try {
        const client = await clerkClient();
        await client.users.updateUserMetadata(userId, {
            publicMetadata: { status }
        });
        return { success: true };
    } catch (error) {
        console.error('Error updating user status:', error);
        return { success: false, error: error.message };
    }
}
