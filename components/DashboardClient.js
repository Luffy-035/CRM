'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, Legend } from "recharts";
import { Users, UserPlus, Phone, CheckCircle, Eye, Ban } from "lucide-react";

const statusColors = {
  new: '#3b82f6',
  contacted: '#8b5cf6',
  converted: '#10b981',
  rejected: '#ef4444',
  facebook: '#1877F2',
  instagram: '#E4405F',
  manual: '#6366f1',
  website: '#0ea5e9',
  referral: '#f59e0b'
};

export default function DashboardClient({ data }) {
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <>

      {/* Top Section: Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <Card className="shadow-sm hover:shadow-md transition-shadow rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Total Leads</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center">
              <Users className="h-8 w-8 text-blue-500 mr-3" />
              <span className="text-3xl font-bold">{data.counts.totalLeads}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm hover:shadow-md transition-shadow rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">New Leads</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center">
              <UserPlus className="h-8 w-8 text-indigo-500 mr-3" />
              <span className="text-3xl font-bold">{data.counts.newLeads}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm hover:shadow-md transition-shadow rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Contacted Leads</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center">
              <Phone className="h-8 w-8 text-violet-500 mr-3" />
              <span className="text-3xl font-bold">{data.counts.contactedLeads}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm hover:shadow-md transition-shadow rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Converted Leads</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center">
              <CheckCircle className="h-8 w-8 text-emerald-500 mr-3" />
              <span className="text-3xl font-bold">{data.counts.convertedLeads}</span>
            </div>
          </CardContent>
        </Card>
        
        <Card className="shadow-sm hover:shadow-md transition-shadow rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">Rejected Leads</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center">
              <Ban className="h-8 w-8 text-red-500 mr-3" />
              <span className="text-3xl font-bold">{data.counts.rejectedLeads}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Leads Table */}
      <div className="mt-10">
        <Card className="shadow-sm rounded-2xl">
          <CardHeader>
            <CardTitle>Recent Leads</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Full Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created At</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.recentLeads.map((lead, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium">{lead.full_name}</TableCell>
                    <TableCell>{lead.email}</TableCell>
                    <TableCell>{lead.phone_number}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                        lead.status === 'new' ? 'bg-blue-100 text-blue-800' :
                        lead.status === 'contacted' ? 'bg-violet-100 text-violet-800' :
                        lead.status === 'converted' ? 'bg-emerald-100 text-emerald-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {lead.status.charAt(0).toUpperCase() + lead.status.slice(1)}
                      </span>
                    </TableCell>
                    <TableCell>{formatDate(lead.createdAt)}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" asChild>
                        <a href={`/leads/${lead._id}`}>
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </a>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="mt-4 flex justify-center">
              <Button asChild className="transition-all hover:shadow-md">
                <a href="/leads">View all leads</a>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Analytics Graphs */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Leads per day */}
        <Card className="shadow-sm rounded-2xl lg:col-span-2">
          <CardHeader>
            <CardTitle>Leads Acquired (Last 30 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.leadsPerDay}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" tickFormatter={(value) =>
                    new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    interval={4} 
                  />
                  <YAxis />
                  <Tooltip formatter={(value) => [`${value} leads`, 'Count']} />
                  <Line type="monotone" dataKey="leads" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Status distribution */}
        <Card className="shadow-sm rounded-2xl">
          <CardHeader>
            <CardTitle>Lead Status Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80 flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data.statusDistribution} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={2} dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                    {data.statusDistribution.map((entry, index) => (
                      <Cell key={index} fill={statusColors[entry.name] || '#9ca3af'} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value, name) => [`${value} leads`, name]} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Leads by source */}
        <Card className="shadow-sm rounded-2xl lg:col-span-3">
          <CardHeader>
            <CardTitle>Leads by Source</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.leadsBySource}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="name" tickFormatter={(v) => v.charAt(0).toUpperCase() + v.slice(1)} />
                  <YAxis />
                  <Tooltip formatter={(value) => [`${value} leads`, 'Count']} />
                  <Legend />
                  <Bar dataKey="leads" radius={[4, 4, 0, 0]}>
                    {data.leadsBySource.map((entry, index) => (
                      <Cell key={index} fill={statusColors[entry.name] || '#6366f1'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
