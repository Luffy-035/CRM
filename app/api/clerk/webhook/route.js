import { NextResponse } from 'next/server';
import { Webhook } from 'svix';
import { clerkClient } from '@clerk/nextjs/server';

// This is the Clerk webhook handler for user events
export async function POST(request) {
  try {
    // Get the webhook secret from environment variables
    const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
    
    if (!webhookSecret) {
      console.error('Missing CLERK_WEBHOOK_SECRET');
      return NextResponse.json({ error: 'Webhook secret not configured' }, { status: 500 });
    }

    // Get the headers and body
    const headerPayload = request.headers;
    const svixId = headerPayload.get('svix-id');
    const svixTimestamp = headerPayload.get('svix-timestamp');
    const svixSignature = headerPayload.get('svix-signature');

    // If there are no headers, error out
    if (!svixId || !svixTimestamp || !svixSignature) {
      return NextResponse.json({ error: 'Missing svix headers' }, { status: 400 });
    }

    // Get the body
    const payload = await request.json();
    const body = JSON.stringify(payload);

    // Create a new Svix instance with the webhook secret
    const webhook = new Webhook(webhookSecret);

    // Verify the webhook
    try {
      webhook.verify(body, {
        'svix-id': svixId,
        'svix-timestamp': svixTimestamp,
        'svix-signature': svixSignature,
      });
    } catch (error) {
      console.error('Error verifying webhook:', error);
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }

    // Get the event type
    const { type, data } = payload;
    
    // Handle user creation event
    if (type === 'user.created') {
      const { id } = data;

      const client = await clerkClient();
      
      // Set the user's role to 'user' in publicMetadata
      await client.users.updateUserMetadata(id, {
        publicMetadata: { role: 'user' },
      });
      
      console.log(`Set role 'user' for new user ${id}`);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error processing webhook:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}