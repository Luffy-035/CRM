'use server';

import connectToDatabase from '@/lib/db';
import Lead from '@/lib/models/Lead';
import { currentUser } from '@clerk/nextjs/server';

export async function createManualLead(data) {
  await connectToDatabase();
  const user = await currentUser();

  // Process tags if they're provided as a comma-separated string
  let tags = [];
  if (data.tags) {
    if (typeof data.tags === 'string') {
      tags = data.tags.split(',').map(tag => tag.trim()).filter(tag => tag);
    } else if (Array.isArray(data.tags)) {
      tags = data.tags;
    }
  }

  const newLead = new Lead({
    ...data,
    source: 'manual',
    assigned_to: data.assigned_to || user.id,
    status: 'new',
    tags: tags,
    timeline: [{
      action: 'created',
      note: 'Manually added by user',
      timestamp: new Date()
    }],
  });

  await newLead.save();
  return JSON.parse(JSON.stringify(newLead));
}