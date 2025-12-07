'use client';

import { useState } from 'react';
import { toggleUserAutoAssignment } from '@/lib/actions/assignment';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, Users, BarChart3, TrendingUp, CheckCircle, XCircle } from "lucide-react";
import { useRouter } from 'next/navigation';

export default function AssignmentClient({ initialUsers, initialStats }) {
  const [users, setUsers] = useState(initialUsers);
  const [stats, setStats] = useState(initialStats);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingUserId, setLoadingUserId] = useState(null);
  const router = useRouter();

  // Filter users based on search query
  const filteredUsers = users.filter(user => 
    user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Handle toggle auto-assignment
  const handleToggle = async (userId, currentStatus) => {
    setLoadingUserId(userId);
    
    try {
      await toggleUserAutoAssignment(userId, !currentStatus);
      
      // Update local state
      setUsers(users.map(user => 
        user.id === userId 
          ? { ...user, autoAssignEnabled: !currentStatus }
          : user
      ));

      // Recalculate stats
      const enabledCount = users.filter(u => 
        u.id === userId ? !currentStatus : u.autoAssignEnabled
      ).length;
      
      const totalLeads = users
        .filter(u => u.id === userId ? !currentStatus : u.autoAssignEnabled)
        .reduce((sum, u) => sum + u.leadCount, 0);
      
      const avgLeads = enabledCount > 0 ? (totalLeads / enabledCount).toFixed(1) : 0;

      setStats({
        totalEnabledUsers: enabledCount,
        totalActiveLeads: totalLeads,
        avgLeadsPerUser: avgLeads
      });

      // Refresh to get latest data
      router.refresh();
    } catch (error) {
      console.error('Error toggling auto-assignment:', error);
      alert('Failed to update auto-assignment status');
    } finally {
      setLoadingUserId(null);
    }
  };

  return (
    <>
      {/* Header */}
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold">Lead Auto-Assignment</h1>
        <p className="text-muted-foreground">
          Configure which users receive leads automatically using least-loaded distribution
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="rounded-2xl border-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Enabled Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalEnabledUsers}</div>
            <p className="text-xs text-muted-foreground">
              Users in assignment pool
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Leads</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalActiveLeads}</div>
            <p className="text-xs text-muted-foreground">
              Total leads distributed
            </p>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-2">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Load</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.avgLeadsPerUser}</div>
            <p className="text-xs text-muted-foreground">
              Leads per enabled user
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Users Table */}
      <Card className="rounded-2xl border-2">
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <CardTitle>Users</CardTitle>
              <CardDescription>
                Enable or disable auto-assignment for each user
              </CardDescription>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search users..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="text-center">Active Leads</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Auto-Assign</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                      No users found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {user.imageUrl ? (
                            <img 
                              src={user.imageUrl} 
                              alt={user.name}
                              className="w-10 h-10 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-violet-500 flex items-center justify-center text-white font-semibold">
                              {user.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div>
                            <div className="font-medium">{user.name}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {user.email}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge 
                          variant="secondary" 
                          className="font-mono"
                        >
                          {user.leadCount}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        {user.autoAssignEnabled ? (
                          <Badge 
                            className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 gap-1"
                          >
                            <CheckCircle className="h-3 w-3" />
                            Enabled
                          </Badge>
                        ) : (
                          <Badge 
                            variant="secondary"
                            className="gap-1"
                          >
                            <XCircle className="h-3 w-3" />
                            Disabled
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Switch
                          checked={user.autoAssignEnabled}
                          onCheckedChange={() => handleToggle(user.id, user.autoAssignEnabled)}
                          disabled={loadingUserId === user.id}
                        />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          
          {filteredUsers.length > 0 && (
            <div className="mt-4 text-sm text-muted-foreground">
              Showing {filteredUsers.length} of {users.length} users
            </div>
          )}
        </CardContent>
      </Card>

    </>
  );
}
