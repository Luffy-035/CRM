'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getUsers, getLeadsByUserId } from '@/lib/actions/admin';
import { ChevronDown, ChevronUp, Search, Loader2, Eye } from 'lucide-react';
import Link from 'next/link';

export default function UserManagementClient() {
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedUser, setExpandedUser] = useState(null);
  const [userLeads, setUserLeads] = useState({});
  const [loadingLeads, setLoadingLeads] = useState({});
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    const fetchInitialUsers = async () => {
      setIsSearching(true);
      try {
        const results = await getUsers('');
        setUsers(results);
      } catch (error) {
        console.error('Error fetching users:', error);
      } finally {
        setIsSearching(false);
      }
    };

    fetchInitialUsers();
  }, []);

  // ✅ Handle search
  const handleSearch = async () => {
    setIsSearching(true);
    try {
      const results = await getUsers(searchQuery);
      setUsers(results);
    } catch (error) {
      console.error('Error searching users:', error);
    } finally {
      setIsSearching(false);
    }
  };

  // ✅ Handle toggle leads
  const handleToggleLeads = async (userId) => {
    if (expandedUser === userId) {
      setExpandedUser(null);
      return;
    }

    setExpandedUser(userId);

    if (!userLeads[userId]) {
      setLoadingLeads(prev => ({ ...prev, [userId]: true }));
      try {
        const leads = await getLeadsByUserId(userId);
        setUserLeads(prev => ({ ...prev, [userId]: leads }));
      } catch (error) {
        console.error('Error fetching user leads:', error);
      } finally {
        setLoadingLeads(prev => ({ ...prev, [userId]: false }));
      }
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <>

      {/* Search Bar */}
      <div className="flex gap-4 mb-6">
        <div className="relative flex-1">
          <Input
            type="text"
            placeholder="Search by name, email, or user ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pr-10"
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          />
          <button
            onClick={handleSearch}
            className="absolute right-3 top-1/2 -translate-y-1/2"
            disabled={isSearching}
          >
            {isSearching ? (
              <Loader2 className="h-5 w-5 text-gray-400 animate-spin" />
            ) : (
              <Search className="h-5 w-5 text-gray-400" />
            )}
          </button>
        </div>
      </div>

      {/* User List */}
      <div className="grid grid-cols-1 gap-6">
        {users.map((user) => (
          <Card key={user.id} className="shadow-sm hover:shadow-md transition-shadow rounded-xl overflow-hidden">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-full overflow-hidden bg-gray-100">
                    {user.imageUrl ? (
                      <img src={user.imageUrl} alt={user.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center bg-blue-100 text-blue-600 font-bold text-lg">
                        {user.name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold">{user.name}</h3>
                    <p className="text-sm text-gray-500">{user.email}</p>
                    <p className="text-xs text-gray-400 mt-1">ID: {user.id}</p>
                    <div className="flex gap-2 mt-2">
                      <span className={`text-xs px-2 py-1 rounded-full ${user.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                        {user.role}
                      </span>
                      <span className={`text-xs px-2 py-1 rounded-full ${user.status === 'approved' ? 'bg-green-100 text-green-700' : user.status === 'declined' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                        {user.status || 'pending'}
                      </span>
                    </div>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleToggleLeads(user.id)}
                  className="flex items-center gap-1"
                >
                  Show Leads
                  {expandedUser === user.id ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </Button>
              </div>

              {/* Expanded Leads Section */}
              {expandedUser === user.id && (
                <div className="mt-6 border-t pt-4">
                  <h4 className="text-md font-medium mb-3">Assigned Leads</h4>

                  {loadingLeads[user.id] ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="h-8 w-8 text-blue-500 animate-spin" />
                    </div>
                  ) : userLeads[user.id]?.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Phone</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Created</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {userLeads[user.id].map((lead) => (
                          <TableRow key={lead._id}>
                            <TableCell className="font-medium">{lead.full_name}</TableCell>
                            <TableCell>{lead.email}</TableCell>
                            <TableCell>{lead.phone_number}</TableCell>
                            <TableCell>
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                                ${lead.status === 'new' ? 'bg-blue-100 text-blue-800' :
                                  lead.status === 'contacted' ? 'bg-purple-100 text-purple-800' :
                                    lead.status === 'converted' ? 'bg-green-100 text-green-800' :
                                      'bg-red-100 text-red-800'}`}>
                                {lead.status.charAt(0).toUpperCase() + lead.status.slice(1)}
                              </span>
                            </TableCell>
                            <TableCell>{formatDate(lead.createdAt)}</TableCell>
                            <TableCell>
                              <Link href={`/leads/${lead._id}`} passHref>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                  <Eye className="h-4 w-4" />
                                </Button>
                              </Link>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      No leads assigned to this user
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        ))}

        {users.length === 0 && (
          <div className="text-center py-12 bg-gray-50 rounded-xl">
            <p className="text-gray-500">No users found</p>
          </div>
        )}
      </div>
    </>
  );
}
