'use client';

import { useState, useEffect, useCallback } from 'react';
import { assignUserToLead } from '@/lib/actions/leads';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Edit, Save, Plus, Trash, ChevronDown, ChevronUp,
  Download, Ban, CheckCircle, Phone, UserPlus, Tag, MapPin,
  Mail, User, FileText, Building, Clock, Info, Search, Loader2
} from "lucide-react";
import {
  updateLead,
  addTimelineNote,
  addProperty,
  removeProperty
} from '@/lib/actions/leads';
import { searchProperties } from '@/lib/actions/leads';

// Status colors matching dashboard
const statusColors = {
  new: '#3b82f6',
  contacted: '#8b5cf6',
  converted: '#10b981',
  rejected: '#ef4444'
};

// Status background and text colors for badges
const statusStyles = {
  new: 'bg-blue-100 text-blue-800',
  contacted: 'bg-violet-100 text-violet-800',
  converted: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-red-100 text-red-800'
};

// Source options
const sourceOptions = [
  'facebook',
  'instagram',
  'manual',
  'website',
  'referral',
  'other'
];

export default function LeadDetailClient({ lead, isAdmin = false }) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [showRawData, setShowRawData] = useState(false);
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [isSearchingProperty, setIsSearchingProperty] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [newNote, setNewNote] = useState('');
  const [isAssigningUser, setIsAssigningUser] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userSearchResults, setUserSearchResults] = useState([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    full_name: lead.lead.full_name || '',
    email: lead.lead.email || '',
    phone_number: lead.lead.phone_number || '',
    status: lead.lead.status || 'new',
    source: lead.lead.source || 'facebook',
    tags: lead.lead.tags?.join(', ') || '',
    location: lead.lead.location || '',
    note: lead.lead.note || ''
  });

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const processedData = {
        ...formData,
        tags: formData.tags ? formData.tags.split(',').map(tag => tag.trim()) : []
      };

      await updateLead(lead.lead._id, processedData);
      setIsEditing(false);
      router.refresh();
    } catch (error) {
      console.error('Error updating lead:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddNote = async () => {
    if (!newNote.trim()) return;

    setIsLoading(true);
    try {
      await addTimelineNote(lead.lead._id, newNote);
      setNewNote('');
      setIsAddingNote(false);
      router.refresh();
    } catch (error) {
      console.error('Error adding note:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Memoized search function with proper error handling
  const handleSearchProperty = useCallback(async (query) => {
    if (!query || query.trim().length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    try {
      const results = await searchProperties(query);
      setSearchResults(results || []);
    } catch (error) {
      console.error('Error searching properties:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  const handleAddProperty = async (propertyId) => {
    setIsLoading(true);
    try {
      await addProperty(lead.lead._id, propertyId);
      setIsSearchingProperty(false);
      setSearchQuery('');
      setSearchResults([]);
      router.refresh();
    } catch (error) {
      console.error('Error adding property:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveProperty = async (propertyId) => {
    setIsLoading(true);
    try {
      await removeProperty(lead.lead._id, propertyId);
      router.refresh();
    } catch (error) {
      console.error('Error removing property:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadPDF = () => {
    setIsLoading(true);
    try {
      window.open(`/api/leads/pdf?id=${lead.lead._id}`, '_blank');
    } catch (error) {
      console.error('Error downloading PDF: ', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearchUser = useCallback(async (query) => {
    if (!query || query.trim().length < 2) {
      setUserSearchResults([]);
      setIsLoadingUsers(false);
      return;
    }

    setIsLoadingUsers(true);
    try {
      const response = await fetch(`/api/users?query=${encodeURIComponent(query)}`);
      if (!response.ok) throw new Error('Failed to fetch users');

      const users = await response.json();
      setUserSearchResults(users || []);
    } catch (error) {
      console.error('Error searching users:', error);
      setUserSearchResults([]);
    } finally {
      setIsLoadingUsers(false);
    }
  }, []);

  const handleAssignUser = async (userId) => {
    setIsLoading(true);
    try {
      await assignUserToLead(lead.lead._id, userId);
      setIsAssigningUser(false);
      setUserSearchQuery('');
      setUserSearchResults([]);
      router.refresh();
    } catch (error) {
      console.error('Error assigning user:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Debounced property search - Fixed to prevent infinite loops
  useEffect(() => {
    if (!isSearchingProperty) {
      setSearchQuery('');
      setSearchResults([]);
      return;
    }

    if (searchQuery.trim().length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const timeoutId = setTimeout(() => {
      handleSearchProperty(searchQuery);
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchQuery, isSearchingProperty, handleSearchProperty]);

  // Debounced user search - Fixed to prevent infinite loops
  useEffect(() => {
    if (!isAssigningUser) {
      setUserSearchQuery('');
      setUserSearchResults([]);
      return;
    }

    if (userSearchQuery.trim().length < 2) {
      setUserSearchResults([]);
      setIsLoadingUsers(false);
      return;
    }

    const timeoutId = setTimeout(() => {
      handleSearchUser(userSearchQuery);
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [userSearchQuery, isAssigningUser, handleSearchUser]);

  return (
    <div className="space-y-8">
      {/* Basic Lead Information */}
      <Card className="shadow-sm rounded-2xl">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle className="text-xl">Lead Information</CardTitle>
            <CardDescription>Basic details about this lead</CardDescription>
          </div>
          <Button
            variant={isEditing ? "default" : "outline"}
            size="sm"
            onClick={() => setIsEditing(!isEditing)}
          >
            {isEditing ? (
              <>
                <Save className="h-4 w-4 mr-1" />
                Save
              </>
            ) : (
              <>
                <Edit className="h-4 w-4 mr-1" />
                Edit
              </>
            )}
          </Button>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label htmlFor="full_name" className="text-sm font-medium">
                  Full Name
                </label>
                <div className="flex items-center">
                  <User className="h-4 w-4 text-gray-500 mr-2" />
                  <Input
                    id="full_name"
                    name="full_name"
                    value={formData.full_name}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    placeholder="Full Name"
                    className="flex-1"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium">
                  Email
                </label>
                <div className="flex items-center">
                  <Mail className="h-4 w-4 text-gray-500 mr-2" />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    placeholder="Email Address"
                    className="flex-1"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="phone_number" className="text-sm font-medium">
                  Phone Number
                </label>
                <div className="flex items-center">
                  <Phone className="h-4 w-4 text-gray-500 mr-2" />
                  <Input
                    id="phone_number"
                    name="phone_number"
                    value={formData.phone_number}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    placeholder="Phone Number"
                    className="flex-1"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="status" className="text-sm font-medium">
                  Status
                </label>
                <div className="flex items-center">
                  <Info className="h-4 w-4 text-gray-500 mr-2" />
                  <select
                    id="status"
                    name="status"
                    value={formData.status}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    className="flex-1 h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="converted">Converted</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="source" className="text-sm font-medium">
                  Source
                </label>
                <div className="flex items-center">
                  <Info className="h-4 w-4 text-gray-500 mr-2" />
                  <select
                    id="source"
                    name="source"
                    value={formData.source}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    className="flex-1 h-9 rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {sourceOptions.map(option => (
                      <option key={option} value={option}>
                        {option.charAt(0).toUpperCase() + option.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="tags" className="text-sm font-medium">
                  Tags (comma-separated)
                </label>
                <div className="flex items-center">
                  <Tag className="h-4 w-4 text-gray-500 mr-2" />
                  <Input
                    id="tags"
                    name="tags"
                    value={formData.tags}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    placeholder="premium, urgent, follow-up"
                    className="flex-1"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="location" className="text-sm font-medium">
                  Location
                </label>
                <div className="flex items-center">
                  <MapPin className="h-4 w-4 text-gray-500 mr-2" />
                  <Input
                    id="location"
                    name="location"
                    value={formData.location}
                    onChange={handleInputChange}
                    disabled={!isEditing}
                    placeholder="Location"
                    className="flex-1"
                  />
                </div>
              </div>

              {isAdmin && (
                <div className="space-y-2">
                  <label htmlFor="assigned_to" className="text-sm font-medium">
                    Assigned To
                  </label>
                  <div className="flex items-center">
                    <UserPlus className="h-4 w-4 text-gray-500 mr-2" />
                    {isAssigningUser ? (
                      <div className="flex-1">
                        <div className="relative">
                          <Input
                            id="user_search"
                            value={userSearchQuery}
                            onChange={(e) => setUserSearchQuery(e.target.value)}
                            placeholder="Search users (min 2 characters)..."
                            className="mb-2"
                            autoFocus
                          />
                          {isLoadingUsers && (
                            <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-gray-400" />
                          )}
                        </div>
                        {userSearchResults.length > 0 ? (
                          <div className="border rounded-md overflow-hidden mt-1 max-h-60 overflow-y-auto">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Name</TableHead>
                                  <TableHead>Email</TableHead>
                                  <TableHead>Action</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {userSearchResults.map((user) => (
                                  <TableRow key={user.id}>
                                    <TableCell className="font-medium">{user.name}</TableCell>
                                    <TableCell>{user.email}</TableCell>
                                    <TableCell>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => handleAssignUser(user.id)}
                                      >
                                        Assign
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        ) : userSearchQuery.length >= 2 && !isLoadingUsers ? (
                          <p className="text-center py-2 text-gray-500 text-sm">No users found</p>
                        ) : userSearchQuery.length > 0 && userSearchQuery.length < 2 ? (
                          <p className="text-center py-2 text-gray-400 text-sm">Type at least 2 characters</p>
                        ) : null}
                        <div className="flex justify-end mt-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setIsAssigningUser(false);
                              setUserSearchQuery('');
                              setUserSearchResults([]);
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex-1 flex items-center justify-between">
                        {lead.assignedUser ? (
                          <div className="flex items-center space-x-2">
                            <div className="flex-1">
                              <p className="font-medium">{lead.assignedUser.name}</p>
                              <p className="text-sm text-gray-500">{lead.assignedUser.email}</p>
                              <p className="text-xs text-gray-400">ID: {lead.assignedUser.id}</p>
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-500">Unassigned</span>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setIsAssigningUser(true)}
                          disabled={isLoading || isEditing}
                        >
                          {lead.assignedUser ? 'Change' : 'Assign'}
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="note" className="text-sm font-medium">
                Note
              </label>
              <div className="flex items-start">
                <FileText className="h-4 w-4 text-gray-500 mr-2 mt-2" />
                <textarea
                  id="note"
                  name="note"
                  value={formData.note}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  placeholder="Add a note about this lead..."
                  className="flex-1 min-h-[100px] rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                />
              </div>
            </div>

            {isEditing && (
              <div className="flex justify-end space-x-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditing(false)}
                  disabled={isLoading}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Interested Properties */}
      <Card className="shadow-sm rounded-2xl">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle className="text-xl">Interested Properties</CardTitle>
            <CardDescription>Properties this lead has shown interest in</CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsSearchingProperty(true)}
            disabled={isLoading}
          >
            <Plus className="h-4 w-4 mr-1" />
            Add Property
          </Button>
        </CardHeader>
        <CardContent>
          {isSearchingProperty ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search properties (min 2 characters)..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                    autoFocus
                  />
                  {isSearching && (
                    <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 animate-spin text-gray-400" />
                  )}
                </div>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsSearchingProperty(false);
                    setSearchQuery('');
                    setSearchResults([]);
                  }}
                >
                  Cancel
                </Button>
              </div>

              {searchResults.length > 0 ? (
                <div className="border rounded-md overflow-hidden max-h-96 overflow-y-auto">
                  <Table>
                    <TableHeader className="sticky top-0 bg-white z-10">
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {searchResults.map((property) => (
                        <TableRow key={property._id}>
                          <TableCell className="font-medium">{property.title}</TableCell>
                          <TableCell>{property.location?.address || property.location || 'N/A'}</TableCell>
                          <TableCell>
                            <Button
                              size="sm"
                              onClick={() => handleAddProperty(property._id)}
                              disabled={isLoading}
                            >
                              {isLoading ? 'Adding...' : 'Add'}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : searchQuery.length >= 2 && !isSearching ? (
                <div className="text-center py-8 text-gray-500">
                  <Building className="h-12 w-12 mx-auto text-gray-300 mb-2" />
                  <p>No properties found matching "{searchQuery}"</p>
                  <p className="text-sm">Try different keywords</p>
                </div>
              ) : searchQuery.length > 0 && searchQuery.length < 2 ? (
                <div className="text-center py-8 text-gray-400">
                  <Search className="h-12 w-12 mx-auto text-gray-300 mb-2" />
                  <p className="text-sm">Type at least 2 characters to search</p>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-400">
                  <Search className="h-12 w-12 mx-auto text-gray-300 mb-2" />
                  <p className="text-sm">Start typing to search properties</p>
                </div>
              )}
            </div>
          ) : lead.properties && lead.properties.length > 0 ? (
            <div className="border rounded-md overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lead.properties.map((property) => (
                    <TableRow key={property._id}>
                      <TableCell className="font-medium">{property.title}</TableCell>
                      <TableCell>{property.location?.address || property.location || 'N/A'}</TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveProperty(property._id)}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          disabled={isLoading}
                        >
                          <Trash className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Building className="h-12 w-12 mx-auto text-gray-300 mb-2" />
              <p>No properties linked to this lead yet.</p>
              <p className="text-sm">Click "Add Property" to link a property.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Timeline */}
      <Card className="shadow-sm rounded-2xl">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle className="text-xl">Timeline</CardTitle>
            <CardDescription>History of interactions with this lead</CardDescription>
          </div>
          <div className="flex space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAddingNote(true)}
            >
              <Plus className="h-4 w-4 mr-1" />
              Add Note
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadPDF}
              disabled={isLoading}
            >
              <Download className="h-4 w-4 mr-1" />
              Download PDF
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isAddingNote ? (
            <div className="space-y-4">
              <textarea
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Add a new timeline note..."
                className="w-full min-h-[100px] rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
              <div className="flex justify-end space-x-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsAddingNote(false);
                    setNewNote('');
                  }}
                  disabled={isLoading}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleAddNote}
                  disabled={isLoading || !newNote.trim()}
                >
                  {isLoading ? 'Adding...' : 'Add Note'}
                </Button>
              </div>
            </div>
          ) : lead.lead.timeline && lead.lead.timeline.length > 0 ? (
            <div className="space-y-4">
              {lead.lead.timeline.map((item, index) => (
                <div key={index} className="border-l-2 border-gray-200 pl-4 pb-4">
                  <div className="flex items-start">
                    <div className="bg-gray-100 rounded-full p-1 -ml-6 mr-2">
                      {item.action === 'created' ? (
                        <UserPlus className="h-4 w-4 text-blue-500" />
                      ) : item.action === 'updated' ? (
                        <Edit className="h-4 w-4 text-violet-500" />
                      ) : item.action === 'contacted' ? (
                        <Phone className="h-4 w-4 text-indigo-500" />
                      ) : item.action === 'converted' ? (
                        <CheckCircle className="h-4 w-4 text-emerald-500" />
                      ) : item.action === 'rejected' ? (
                        <Ban className="h-4 w-4 text-red-500" />
                      ) : (
                        <Clock className="h-4 w-4 text-gray-500" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">
                        {item.action.charAt(0).toUpperCase() + item.action.slice(1)}
                      </p>
                      {item.note && <p className="text-gray-600 mt-1">{item.note}</p>}
                      <p className="text-xs text-gray-400 mt-1">{formatDate(item.timestamp)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Clock className="h-12 w-12 mx-auto text-gray-300 mb-2" />
              <p>No timeline entries yet.</p>
              <p className="text-sm">Add a note to start the timeline.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Raw Data */}
      {isAdmin && (
        <Card className="shadow-sm rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle className="text-xl">Raw Data</CardTitle>
              <CardDescription>Technical data for this lead</CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowRawData(!showRawData)}
            >
              {showRawData ? (
                <>
                  <ChevronUp className="h-4 w-4 mr-1" />
                  Hide Raw Data
                </>
              ) : (
                <>
                  <ChevronDown className="h-4 w-4 mr-1" />
                  Show Raw Data
                </>
              )}
            </Button>
          </CardHeader>
          {showRawData && (
            <CardContent>
              <pre className="bg-gray-50 p-4 rounded-md overflow-auto text-xs">
                {JSON.stringify(lead, null, 2)}
              </pre>
            </CardContent>
          )}
        </Card>
      )}
    </div>
  );
}
