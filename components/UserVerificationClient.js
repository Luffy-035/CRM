'use client';

import { useState, useEffect } from 'react';
import { getPendingUsers } from '@/lib/actions/admin';
import { updateUserVerificationStatus } from '@/lib/util-server';
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';

export default function UserVerificationClient() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState({});
  const [loadingUsers, setLoadingUsers] = useState(true);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await getPendingUsers();
        setUsers(res);
      } catch (err) {
        console.error('Failed to load pending users:', err);
      } finally {
        setLoadingUsers(false);
      }
    };
    fetchUsers();
  }, []);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const handleApproveUser = async (userId) => {
    setLoading(prev => ({ ...prev, [userId]: 'approving' }));
    try {
      const result = await updateUserVerificationStatus(userId, 'approved');
      if (result.success) {
        setUsers(prev => prev.filter(user => user.id !== userId));
      }
    } catch (error) {
      console.error('Error approving user:', error);
    } finally {
      setLoading(prev => ({ ...prev, [userId]: null }));
    }
  };

  const handleDeclineUser = async (userId) => {
    setLoading(prev => ({ ...prev, [userId]: 'declining' }));
    try {
      const result = await updateUserVerificationStatus(userId, 'declined');
      if (result.success) {
        setUsers(prev => prev.filter(user => user.id !== userId));
      }
    } catch (error) {
      console.error('Error declining user:', error);
    } finally {
      setLoading(prev => ({ ...prev, [userId]: null }));
    }
  };

  return (
    <>

      <Card>
        <CardContent className="p-6">
          <h2 className="text-xl font-semibold mb-4">Pending Verification</h2>

          {loadingUsers ? (
            <div className="text-center py-12">Loading users...</div>
          ) : users.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>ID</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full overflow-hidden bg-gray-100">
                          {user.imageUrl ? (
                            <img src={user.imageUrl} alt={user.name} className="h-full w-full object-cover" />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center bg-blue-100 text-blue-600 font-bold text-sm">
                              {user.name.charAt(0)}
                            </div>
                          )}
                        </div>
                        <span className="font-medium">{user.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell className="font-mono text-xs">{user.id}</TableCell>
                    <TableCell>{formatDate(user.createdAt)}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="bg-green-50 text-green-600 border-green-200 hover:bg-green-100"
                          onClick={() => handleApproveUser(user.id)}
                          disabled={loading[user.id]}
                        >
                          {loading[user.id] === 'approving' ? (
                            <Loader2 className="h-4 w-4 animate-spin mr-1" />
                          ) : (
                            <CheckCircle className="h-4 w-4 mr-1" />
                          )}
                          Approve
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="bg-red-50 text-red-600 border-red-200 hover:bg-red-100"
                          onClick={() => handleDeclineUser(user.id)}
                          disabled={loading[user.id]}
                        >
                          {loading[user.id] === 'declining' ? (
                            <Loader2 className="h-4 w-4 animate-spin mr-1" />
                          ) : (
                            <XCircle className="h-4 w-4 mr-1" />
                          )}
                          Decline
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12 bg-gray-50 rounded-xl">
              <p className="text-gray-500">No users pending verification</p>
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}
