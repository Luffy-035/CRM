'use client';

import { useState, useEffect, useCallback, useTransition } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, ChevronLeft, ChevronRight, Eye, Plus, Loader2, X, Check, ChevronDown } from "lucide-react";
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { createManualLead } from '@/lib/actions/manualLeadActions';
import { useUser } from '@clerk/nextjs';

// Status colors matching dashboard
const statusColors = {
  new: '#3b82f6',      // blue-500
  contacted: '#8b5cf6', // violet-500
  converted: '#10b981', // emerald-500
  rejected: '#ef4444'   // red-500
};

// Status background and text colors for badges
const statusStyles = {
  new: 'bg-blue-100 text-blue-800',
  contacted: 'bg-violet-100 text-violet-800',
  converted: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-red-100 text-red-800'
};

// Source filter options
const sourceOptions = [
  { value: 'all', label: 'All Leads' },
  { value: 'manual', label: 'Manual' },
  { value: 'facebook', label: 'Facebook' }
];

export default function LeadsClient({ initialData, isAdmin }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const { user } = useUser();

  const status = searchParams.get('status') || 'all';
  const search = searchParams.get('search') || '';
  const page = parseInt(searchParams.get('page') || '1', 10);
  const source = searchParams.get('source') || 'all';

  const [data, setData] = useState(initialData);
  const [searchInput, setSearchInput] = useState(search);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone_number: '',
    location: '',
    assigned_to: '',
    tags: '',
    note: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [users, setUsers] = useState([]);
  const [formError, setFormError] = useState('');
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  // Fetch users for the dropdown
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const response = await fetch('/api/users');
        if (response.ok) {
          const userData = await response.json();
          setUsers(userData);
        }
      } catch (error) {
        console.error('Error fetching users:', error);
      }
    };

    if (isAdmin && isModalOpen) {
      fetchUsers();
    }
  }, [isAdmin, isModalOpen]);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const createQueryString = useCallback(
    (params) => {
      const newParams = new URLSearchParams(searchParams.toString());
      Object.entries(params).forEach(([key, value]) => {
        if (value === null) {
          newParams.delete(key);
        } else {
          newParams.set(key, value);
        }
      });
      return newParams.toString();
    },
    [searchParams]
  );

  const handleStatusChange = (newStatus) => {
    startTransition(() => {
      router.push(
        `${pathname}?${createQueryString({ status: newStatus, page: 1 })}`,
        { scroll: false }
      );
    });
  };

  const handleSourceChange = (newSource) => {
    startTransition(() => {
      router.push(
        `${pathname}?${createQueryString({ source: newSource, page: 1 })}`,
        { scroll: false }
      );
    });
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== search) {
        startTransition(() => {
          router.push(
            `${pathname}?${createQueryString({ search: searchInput || null, page: 1 })}`,
            { scroll: false }
          );
        });
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, search, pathname, createQueryString, router]);

  const handlePageChange = (newPage) => {
    startTransition(() => {
      router.push(
        `${pathname}?${createQueryString({ page: newPage })}`,
        { scroll: false }
      );
    });
  };

  useEffect(() => {
    setData(initialData);
  }, [initialData]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleUserSelect = (user) => {
    setFormData(prev => ({ ...prev, assigned_to: user.id }));
    setSelectedUser(user);
    setIsUserDropdownOpen(false);
  };

  const handleUserSearchChange = (e) => {
    setUserSearchQuery(e.target.value);
  };

  const filteredUsers = userSearchQuery.trim() === ''
    ? users
    : users.filter(user => {
      const query = userSearchQuery.toLowerCase();
      return (
        user.name?.toLowerCase().includes(query) ||
        user.email?.toLowerCase().includes(query) ||
        user.id?.toLowerCase().includes(query)
      );
    });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setFormError('');

    try {
      // Validate required fields
      if (!formData.full_name) {
        setFormError('Full Name is required');
        setIsSubmitting(false);
        return;
      }

      // Create the lead
      await createManualLead(formData);

      // Reset form and close modal
      setFormData({
        full_name: '',
        email: '',
        phone_number: '',
        location: '',
        assigned_to: '',
        tags: '',
        note: ''
      });
      setIsModalOpen(false);
      setSelectedUser(null);

      // Refresh the page to show the new lead
      router.refresh();
    } catch (error) {
      console.error('Error creating lead:', error);
      setFormError('Failed to create lead. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      full_name: '',
      email: '',
      phone_number: '',
      location: '',
      assigned_to: '',
      tags: '',
      note: ''
    });
    setSelectedUser(null);
    setFormError('');
    setUserSearchQuery('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
          <Input
            type="text"
            placeholder="Search by name, email, or phone..."
            className="pl-9 w-full"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        {isAdmin && (
          <Button onClick={() => setIsModalOpen(true)} className="whitespace-nowrap">
            <Plus className="h-4 w-4 mr-2" />
            Add Manual Lead
          </Button>

        )}

      </div>

      {/* Status Tabs */}
      <Tabs defaultValue={status} onValueChange={handleStatusChange} className="mt-6">
        <TabsList>
          <TabsTrigger value="all">All Leads</TabsTrigger>
          <TabsTrigger value="new">New Leads</TabsTrigger>
          <TabsTrigger value="contacted">Contacted Leads</TabsTrigger>
          <TabsTrigger value="converted">Converted Leads</TabsTrigger>
          <TabsTrigger value="rejected">Rejected Leads</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Source Filter */}
      <Tabs defaultValue={source} onValueChange={handleSourceChange} className="mt-2">
        <TabsList>
          {sourceOptions.map(option => (
            <TabsTrigger key={option.value} value={option.value}>
              {option.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Leads Table */}
      <Card className="shadow-sm rounded-2xl">
        <CardHeader>
          <CardTitle>
            {status === 'all' ? 'All Leads' :
              status === 'new' ? 'New Leads' :
                status === 'contacted' ? 'Contacted Leads' :
                  status === 'converted' ? 'Converted Leads' : 'Rejected Leads'}
            {search && <span className="ml-2 text-sm font-normal text-gray-500">matching "{search}"</span>}
            {source !== 'all' && (
              <span className="ml-2 text-sm font-normal text-gray-500">
                ({source === 'manual' ? 'Manual' : 'Facebook'} leads only)
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isPending && (
            <div className="flex justify-center items-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          )}

          {!isPending && (
            <>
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
                  {data.leads.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                        No leads found
                      </TableCell>
                    </TableRow>
                  ) : (
                    data.leads.map((lead) => (
                      <TableRow key={lead._id}>
                        <TableCell className="font-medium">{lead.full_name}</TableCell>
                        <TableCell>{lead.email}</TableCell>
                        <TableCell>{lead.phone_number}</TableCell>
                        <TableCell>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusStyles[lead.status] || 'bg-gray-100 text-gray-800'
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
                    ))
                  )}
                </TableBody>
              </Table>

              {/* Pagination */}
              {data.pagination.totalPages > 1 && (
                <div className="flex items-center justify-between mt-6">
                  <div className="text-sm text-gray-500">
                    Showing {((data.pagination.currentPage - 1) * 10) + 1} to {Math.min(data.pagination.currentPage * 10, data.pagination.totalLeads)} of {data.pagination.totalLeads} leads
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(data.pagination.currentPage - 1)}
                      disabled={!data.pagination.hasPrevPage}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handlePageChange(data.pagination.currentPage + 1)}
                      disabled={!data.pagination.hasNextPage}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Improved Modal for adding manual lead */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg w-full max-w-md max-h-[90vh] overflow-y-auto relative">
            <button
              onClick={() => {
                setIsModalOpen(false);
                resetForm();
              }}
              className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 focus:outline-none"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="p-6">
              <h2 className="text-xl font-bold mb-4">Add Manual Lead</h2>

              {formError && (
                <div className="bg-red-50 text-red-600 p-3 rounded-md mb-4">
                  {formError}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <Input
                      name="full_name"
                      value={formData.full_name}
                      onChange={handleInputChange}
                      placeholder="John Doe"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email
                    </label>
                    <Input
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="john@example.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Phone Number
                    </label>
                    <Input
                      name="phone_number"
                      value={formData.phone_number}
                      onChange={handleInputChange}
                      placeholder="+1 (555) 123-4567"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Location
                    </label>
                    <Input
                      name="location"
                      value={formData.location}
                      onChange={handleInputChange}
                      placeholder="City, State"
                    />
                  </div>

                  {isAdmin && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Assigned To
                      </label>
                      <div className="relative">
                        <div
                          className="w-full flex items-center justify-between rounded-md border border-gray-300 px-3 py-2 text-gray-900 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
                          onClick={() => setIsUserDropdownOpen(!isUserDropdownOpen)}
                        >
                          {selectedUser ? (
                            <div className="flex flex-col">
                              <span className="font-medium">{selectedUser.name}</span>
                              <span className="text-xs text-gray-500">{selectedUser.email}</span>
                            </div>
                          ) : (
                            <span className="text-gray-500">Select User</span>
                          )}
                          <ChevronDown className="h-4 w-4 opacity-50" />
                        </div>

                        {isUserDropdownOpen && (
                          <div className="absolute z-50 mt-1 w-full overflow-auto rounded-md bg-white py-1 shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none max-h-60">
                            <div className="px-3 py-2 border-b border-gray-100">
                              <Input
                                type="text"
                                placeholder="Search users..."
                                value={userSearchQuery}
                                onChange={handleUserSearchChange}
                                className="w-full"
                              />
                            </div>
                            <div className="max-h-48 overflow-y-auto">
                              {filteredUsers.length === 0 ? (
                                <div className="px-3 py-2 text-sm text-gray-500">No users found</div>
                              ) : (
                                filteredUsers.map(user => (
                                  <div
                                    key={user.id}
                                    className="relative flex cursor-pointer select-none items-center px-3 py-2 text-gray-900 hover:bg-blue-50"
                                    onClick={() => handleUserSelect(user)}
                                  >
                                    <div className="flex flex-col w-full">
                                      <div className="flex justify-between">
                                        <span className="font-medium">{user.name}</span>
                                        {formData.assigned_to === user.id && (
                                          <Check className="h-4 w-4 text-blue-600" />
                                        )}
                                      </div>
                                      <span className="text-xs text-gray-500">{user.email}</span>
                                      <span className="text-xs text-gray-400">ID: {user.id.substring(0, 8)}...</span>
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tags (comma-separated)
                    </label>
                    <Input
                      name="tags"
                      value={formData.tags}
                      onChange={handleInputChange}
                      placeholder="vip, follow-up, urgent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Note
                    </label>
                    <textarea
                      name="note"
                      value={formData.note}
                      onChange={handleInputChange}
                      placeholder="Additional information about this lead..."
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[100px]"
                    />
                  </div>
                </div>

                <div className="mt-6 flex justify-end space-x-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsModalOpen(false);
                      resetForm();
                    }}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Creating...
                      </>
                    ) : 'Create Lead'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
