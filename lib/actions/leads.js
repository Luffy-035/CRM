'use server';

import connectToDatabase from '@/lib/db';
import Lead from '@/lib/models/Lead';
import connectToCommercialPropertiesDatabase from '@/lib/db-properties';
import mongoose from 'mongoose';
import clerkClient from '@clerk/clerk-sdk-node';

export async function getLeads({ status = null, searchQuery = '', page = 1, limit = 10, userId = null, source = null }) {
  try {
    await connectToDatabase();

    // Base query - exclude archived leads
    const baseQuery = { is_archived: false };

    // Add status filter if provided
    if (status && status !== 'all') {
      baseQuery.status = status;
    }

    // Add source filter if provided
    if (source && source !== 'all') {
      baseQuery.source = source;
    }

    // Add search query if provided
    if (searchQuery) {
      baseQuery.$or = [
        { full_name: { $regex: searchQuery, $options: 'i' } },
        { email: { $regex: searchQuery, $options: 'i' } },
        { phone_number: { $regex: searchQuery, $options: 'i' } }
      ];
    }
    
    // Add userId filter if provided (for regular users)
    if (userId) {
      baseQuery.assigned_to = userId;
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Get total count for pagination
    const totalLeads = await Lead.countDocuments(baseQuery);

    // Get leads with pagination
    const leads = await Lead.find(baseQuery)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('_id full_name email phone_number status createdAt');

    // Calculate total pages
    const totalPages = Math.ceil(totalLeads / limit);

    return {
      leads: JSON.parse(JSON.stringify(leads)),
      pagination: {
        totalLeads,
        totalPages,
        currentPage: page,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    };
  } catch (error) {
    console.error('Error fetching leads:', error);
    return {
      leads: [],
      pagination: {
        totalLeads: 0,
        totalPages: 0,
        currentPage: page,
        hasNextPage: false,
        hasPrevPage: false
      }
    };
  }
}

// Get a single lead by ID
export async function getLead(id) {
  try {
    await connectToDatabase(); // connect to leads DB

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return null;
    }

    const lead = await Lead.findById(id);
    if (!lead) return null;

    const leadObject = JSON.parse(JSON.stringify(lead));

    // Fetch assigned user if available
    let assignedUser = null;
    if (lead.assigned_to) {
      assignedUser = await getAssignedUser(lead.assigned_to);
    }

    let properties = [];
    if (lead.properties && lead.properties.length > 0) {
      // Connect and get the CommercialProperty model
      const CommercialProperty = await connectToCommercialPropertiesDatabase();

      // Fetch properties
      properties = await CommercialProperty.find({
        _id: { $in: lead.properties }
      }).select('title location price description images projectName');

      properties = JSON.parse(JSON.stringify(properties));
    }

    return {
      lead: leadObject,
      properties,
      assignedUser
    };
  } catch (error) {
    console.error('Error fetching lead:', error);
    return null;
  }
}

// Update lead information
export async function updateLead(id, data) {
  try {
    await connectToDatabase();

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new Error('Invalid lead ID');
    }

    // Find the lead first
    const lead = await Lead.findById(id);
    if (!lead) {
      throw new Error('Lead not found');
    }

    // Check if status is changing
    const isStatusChanged = lead.status !== data.status;

    // Update the lead
    const updatedLead = await Lead.findByIdAndUpdate(
      id,
      {
        ...data,
        updatedAt: new Date(),
        // If converting, set convertedAt
        ...(data.status === 'converted' && lead.status !== 'converted' ? { convertedAt: new Date() } : {})
      },
      { new: true }
    );

    // Add timeline entry if status changed
    if (isStatusChanged) {
      await Lead.findByIdAndUpdate(id, {
        $push: {
          timeline: {
            action: data.status,
            note: `Status changed to ${data.status}`,
            timestamp: new Date()
          }
        }
      });
    } else {
      // Add a general update timeline entry
      await Lead.findByIdAndUpdate(id, {
        $push: {
          timeline: {
            action: 'updated',
            note: 'Lead information updated',
            timestamp: new Date()
          }
        }
      });
    }

    return JSON.parse(JSON.stringify(updatedLead));
  } catch (error) {
    console.error('Error updating lead:', error);
    throw error;
  }
}

// Add a timeline note
export async function addTimelineNote(id, note) {
  try {
    await connectToDatabase();

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new Error('Invalid lead ID');
    }

    const result = await Lead.findByIdAndUpdate(
      id,
      {
        $push: {
          timeline: {
            action: 'note',
            note,
            timestamp: new Date()
          }
        }
      },
      { new: true }
    );

    if (!result) {
      throw new Error('Lead not found');
    }

    return JSON.parse(JSON.stringify(result));
  } catch (error) {
    console.error('Error adding timeline note:', error);
    throw error;
  }
}

// Search properties from the properties database with Fuse.js
export async function searchProperties(query) {
  try {
    // Connect to the properties database
    const Property = await connectToCommercialPropertiesDatabase();

    if (!query) return [];

    // Fetch all properties (or add pagination if you have many)
    // You can add .limit(100) if you want to limit the initial fetch
    const allProperties = await Property.find({}).limit(100);

    if (allProperties.length === 0) return [];

    // Import Fuse.js dynamically (works in server actions)
    const Fuse = (await import('fuse.js')).default;

    // Configure Fuse.js options
    const fuseOptions = {
      keys: [
        { name: 'title', weight: 2 },           
        { name: 'projectName', weight: 1.5 },   
        { name: 'location.address', weight: 1.3 },
        { name: 'location.city', weight: 1.2 },
      ],
      threshold: 0.3,      
      distance: 100,         // Maximum distance for fuzzy matching
      minMatchCharLength: 2, // Minimum characters before searching
      includeScore: true,    // Include match score in results
      ignoreLocation: true,  // Search in any position of the string
      useExtendedSearch: false
    };

    // Create Fuse instance
    const fuse = new Fuse(allProperties, fuseOptions);

    // Perform search
    const results = fuse.search(query);

    // Extract items from Fuse results and limit to 10
    const searchResults = results.slice(0, 10).map(result => result.item);

    return JSON.parse(JSON.stringify(searchResults));
  } catch (error) {
    console.error('Error searching properties:', error);
    return [];
  }
}


// Add a property to a lead's interested properties
export async function addProperty(leadId, propertyId) {
  try {
    await connectToDatabase();

    if (!mongoose.Types.ObjectId.isValid(leadId) || !mongoose.Types.ObjectId.isValid(propertyId)) {
      throw new Error('Invalid ID format');
    }

    // Check if property exists in the properties database
    const Property = await connectToCommercialPropertiesDatabase();
    const property = await Property.findById(propertyId);

    if (!property) {
      throw new Error('Property not found');
    }

    // Add property to lead's properties array if not already there
    const result = await Lead.findByIdAndUpdate(
      leadId,
      {
        $addToSet: { properties: propertyId },
        $push: {
          timeline: {
            action: 'property_added',
            note: `Added interest in property: ${property.title}`,
            timestamp: new Date()
          }
        }
      },
      { new: true }
    );

    if (!result) {
      throw new Error('Lead not found');
    }

    return JSON.parse(JSON.stringify(result));
  } catch (error) {
    console.error('Error adding property to lead:', error);
    throw error;
  }
}

// Remove a property from a lead's interested properties
export async function removeProperty(leadId, propertyId) {
  try {
    await connectToDatabase();

    if (!mongoose.Types.ObjectId.isValid(leadId) || !mongoose.Types.ObjectId.isValid(propertyId)) {
      throw new Error('Invalid ID format');
    }

    // Get property name for the timeline note
    const Property = await connectToCommercialPropertiesDatabase();
    const property = await Property.findById(propertyId);

    // Remove property from lead's properties array
    const result = await Lead.findByIdAndUpdate(
      leadId,
      {
        $pull: { properties: propertyId },
        $push: {
          timeline: {
            action: 'property_removed',
            note: `Removed interest in property: ${property ? property.title : 'Unknown property'}`,
            timestamp: new Date()
          }
        }
      },
      { new: true }
    );

    if (!result) {
      throw new Error('Lead not found');
    }

    return JSON.parse(JSON.stringify(result));
  } catch (error) {
    console.error('Error removing property from lead:', error);
    throw error;
  }
}

// Add this new function to fetch assigned user details
export async function getAssignedUser(userId) {
  try {
    if (!userId) return null;

    const user = await clerkClient.users.getUser(userId);

    return {
      id: user.id,
      name: `${user.firstName} ${user.lastName}`,
      email: user.emailAddresses[0]?.emailAddress || '',
      imageUrl: user.imageUrl
    };
  } catch (error) {
    console.error('Error fetching assigned user:', error);
    return null;
  }
}


// Add this new function to assign a user to a lead
export async function assignUserToLead(leadId, userId) {
  try {
    await connectToDatabase();

    if (!mongoose.Types.ObjectId.isValid(leadId)) {
      throw new Error('Invalid lead ID');
    }

    // Update the lead with the assigned user
    const updatedLead = await Lead.findByIdAndUpdate(
      leadId,
      {
        assigned_to: userId,
        updatedAt: new Date()
      },
      { new: true }
    );

    if (!updatedLead) {
      throw new Error('Lead not found');
    }

    // Add a timeline entry for the assignment
    await Lead.findByIdAndUpdate(leadId, {
      $push: {
        timeline: {
          action: 'assigned',
          note: `Lead assigned to user ${userId}`,
          timestamp: new Date()
        }
      }
    });

    // Get the assigned user details
    const assignedUser = await getAssignedUser(userId);

    return {
      lead: JSON.parse(JSON.stringify(updatedLead)),
      assignedUser
    };
  } catch (error) {
    console.error('Error assigning user to lead:', error);
    throw error;
  }
}