// lib/actions/dashboard.js
'use server';

import connectToDatabase from '@/lib/db';
import Lead from '@/lib/models/Lead';

export async function getDashboardStats(userId = null) {
  try {
    await connectToDatabase();

    // Base query - exclude archived leads
    const baseQuery = { is_archived: false };
    
    // If userId is provided, filter by assigned_to
    if (userId) {
      baseQuery.assigned_to = userId;
    }

    // Lead counts
    const totalLeads = await Lead.countDocuments(baseQuery);
    const newLeads = await Lead.countDocuments({ ...baseQuery, status: 'new' });
    const contactedLeads = await Lead.countDocuments({ ...baseQuery, status: 'contacted' });
    const convertedLeads = await Lead.countDocuments({ ...baseQuery, status: 'converted' });
    const rejectedLeads = await Lead.countDocuments({ ...baseQuery, status: 'rejected' });

    // Recent leads
    const recentLeads = await Lead.find(baseQuery)
      .sort({ createdAt: -1 })
      .limit(5)
      .select('full_name email phone_number status createdAt');

    // Leads per day (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const leadsPerDay = await Lead.aggregate([
      { $match: { ...baseQuery, createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Lead status distribution
    const statusDistribution = await Lead.aggregate([
      { $match: baseQuery },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ]);

    // Leads by source
    const leadsBySource = await Lead.aggregate([
      { $match: baseQuery },
      {
        $group: {
          _id: "$source",
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    return {
      counts: { totalLeads, newLeads, contactedLeads, convertedLeads, rejectedLeads },
      recentLeads: JSON.parse(JSON.stringify(recentLeads)),
      leadsPerDay: leadsPerDay.map(item => ({ date: item._id, leads: item.count })),
      statusDistribution: statusDistribution.map(item => ({ name: item._id, value: item.count })),
      leadsBySource: leadsBySource.map(item => ({ name: item._id, leads: item.count }))
    };
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return {
      counts: { totalLeads: 0, newLeads: 0, contactedLeads: 0, convertedLeads: 0, rejectedLeads: 0 },
      recentLeads: [],
      leadsPerDay: [],
      statusDistribution: [],
      leadsBySource: []
    };
  }
}
