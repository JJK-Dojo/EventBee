
'use client';

import React, { useState, useMemo } from 'react';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Combobox } from '@/components/ui/combobox';
import { Skeleton } from '@/components/ui/skeleton';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { LoaderCircle, Users, AlertTriangle, Edit, Trash2, UserCheck, UserX, Search } from 'lucide-react';
import Header from '@/components/header';
import type { UserProfile } from '@/lib/types';
import {
  useCollection,
  useDoc,
  useFirestore,
  useUser,
  useMemoFirebase,
  errorEmitter,
  FirestorePermissionError,
} from '@/firebase';
import { collection, doc, updateDoc, deleteDoc } from 'firebase/firestore';

const roleOptions = [
  { value: 'viewer', label: 'Viewer' },
  { value: 'tester', label: 'Tester' },
  { value: 'user', label: 'User' },
  { value: 'admin', label: 'Admin' },
  { value: 'owner', label: 'Owner' },
];

const roleBadges: Record<string, React.ReactNode> = {
  viewer: <Badge variant="outline">Viewer</Badge>,
  tester: <Badge variant="outline" className="border-purple-500 text-purple-500">Tester</Badge>,
  user: <Badge variant="secondary">User</Badge>,
  admin: <Badge variant="outline" className="border-blue-500 text-blue-500">Admin</Badge>,
  owner: <Badge variant="destructive">Owner</Badge>,
  '': <Badge variant="secondary">User</Badge>, // Fallback for undefined/empty role
};

const statusBadges: Record<string, React.ReactNode> = {
    active: <Badge className="bg-green-100 text-green-800">Active</Badge>,
    inactive: <Badge variant="destructive">Inactive</Badge>,
};

const USERS_PER_PAGE = 25;

export default function UsersPage() {
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user: currentUser, isUserLoading } = useUser();

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [selectedRole, setSelectedRole] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const currentUserProfileRef = useMemoFirebase(() => {
    if (!firestore || !currentUser) return null;
    return doc(firestore, 'users', currentUser.uid);
  }, [firestore, currentUser]);
  const { data: currentUserProfile, isLoading: isProfileLoading } =
    useDoc<UserProfile>(currentUserProfileRef);

  const isPrivilegedUser = currentUserProfile?.role === 'admin' || currentUserProfile?.role === 'owner';
  const isOwner = currentUserProfile?.role === 'owner';

  const usersCollectionRef = useMemoFirebase(() => {
    if (!firestore || !isPrivilegedUser) return null;
    return collection(firestore, 'users');
  }, [firestore, isPrivilegedUser]);

  const {
    data: users,
    isLoading: areUsersLoading,
    error: usersError,
  } = useCollection<UserProfile>(usersCollectionRef);

  const filteredUsers = useMemo(() => {
    if (!users) return [];
    if (!searchTerm) return users;
    const lowercasedSearch = searchTerm.toLowerCase();
    return users.filter(user => 
        user.displayName?.toLowerCase().includes(lowercasedSearch) ||
        user.email?.toLowerCase().includes(lowercasedSearch) ||
        user.role?.toLowerCase().includes(lowercasedSearch)
    );
  }, [users, searchTerm]);

  const totalPages = Math.ceil(filteredUsers.length / USERS_PER_PAGE);

  const paginatedUsers = useMemo(() => {
    const startIndex = (currentPage - 1) * USERS_PER_PAGE;
    return filteredUsers.slice(startIndex, startIndex + USERS_PER_PAGE);
  }, [filteredUsers, currentPage]);

  const handleOpenEditDialog = (user: UserProfile) => {
    setSelectedUser(user);
    setSelectedRole(user.role || 'user');
    setIsEditDialogOpen(true);
  };

  const handleSaveChanges = () => {
    if (!selectedUser || !firestore) return;

    const userDocRef = doc(firestore, 'users', selectedUser.uid);
    const updateData = { role: selectedRole };

    updateDoc(userDocRef, updateData)
      .then(() => {
        toast({
          title: 'Success!',
          description: `${selectedUser.displayName}'s role has been updated to ${selectedRole}.`,
        });
        setIsEditDialogOpen(false);
        setSelectedUser(null);
      })
      .catch((serverError) => {
        const permissionError = new FirestorePermissionError({
            path: userDocRef.path,
            operation: 'update',
            requestResourceData: updateData,
        });
        errorEmitter.emit('permission-error', permissionError);
      });
  };

  const handleStatusChange = (user: UserProfile, status: 'active' | 'inactive') => {
      if (!firestore) return;
      const userDocRef = doc(firestore, 'users', user.uid);
      const updateData = { status: status };
      updateDoc(userDocRef, updateData)
        .then(() => {
            toast({ title: 'Status Updated', description: `${user.displayName} is now ${status}.`});
        })
        .catch(serverError => {
            const permissionError = new FirestorePermissionError({
                path: userDocRef.path,
                operation: 'update',
                requestResourceData: updateData,
            });
            errorEmitter.emit('permission-error', permissionError);
        });
  };

  const handleDeleteUser = (user: UserProfile) => {
      if (!firestore) return;
      const userDocRef = doc(firestore, 'users', user.uid);
      deleteDoc(userDocRef)
        .then(() => {
            toast({ variant: 'destructive', title: 'User Deleted', description: `${user.displayName} has been permanently deleted.`});
        })
        .catch(serverError => {
            const permissionError = new FirestorePermissionError({
                path: userDocRef.path,
                operation: 'delete',
            });
            errorEmitter.emit('permission-error', permissionError);
        })
  }
  
  const handleSearchChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(event.target.value);
    setCurrentPage(1); // Reset to first page on new search
  };


  const isLoading = isUserLoading || isProfileLoading;
  
  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <LoaderCircle className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (!isPrivilegedUser) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-background">
        <Header />
        <main className="flex flex-1 items-center justify-center p-4">
          <Card className="w-full max-w-md text-center">
            <CardHeader>
              <CardTitle className="flex items-center justify-center gap-2 text-xl text-destructive">
                <AlertTriangle />
                Access Denied
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p>You do not have permission to view this page.</p>
              <Button asChild className="mt-4">
                <a href="/dashboard">Go to Dashboard</a>
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <Header />
      <main className="flex-1">
        <div className="container mx-auto max-w-5xl px-4 py-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-2xl md:text-3xl">
                <Users className="h-8 w-8 text-primary" />
                User Management
              </CardTitle>
              <CardDescription>
                View all users and manage their access permissions.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                  <Input 
                    placeholder="Search by name, email, or role..."
                    value={searchTerm}
                    onChange={handleSearchChange}
                    className="pl-10"
                  />
                </div>
              </div>
              {areUsersLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : usersError ? (
                <div className="text-destructive">
                  Error loading users: {usersError.message}
                </div>
              ) : (
                <Table>
                  <TableCaption>A list of all registered users.</TableCaption>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedUsers.map((user) => (
                      <TableRow key={user.uid}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar>
                              <AvatarImage
                                src={user.photoURL ?? undefined}
                                alt={user.displayName ?? ''}
                              />
                              <AvatarFallback>
                                {user.displayName?.charAt(0) || user.email?.charAt(0)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{user.displayName}</p>
                              <p className="text-sm text-muted-foreground">
                                {user.email}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {roleBadges[user.role || 'user']}
                        </TableCell>
                        <TableCell>
                          {statusBadges[user.status || 'active']}
                        </TableCell>
                        <TableCell className="text-right">
                           {currentUser?.uid !== user.uid && (
                            <div className="flex items-center justify-end gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleOpenEditDialog(user)}
                                >
                                    <Edit className="mr-2 h-4 w-4" />
                                    Edit Role
                                </Button>
                                {user.status === 'inactive' ? (
                                    <Button size="sm" onClick={() => handleStatusChange(user, 'active')}><UserCheck className="mr-2 h-4 w-4"/>Reactivate</Button>
                                ) : (
                                    <Button size="sm" variant="secondary" onClick={() => handleStatusChange(user, 'inactive')}><UserX className="mr-2 h-4 w-4"/>Deactivate</Button>
                                )}
                                {isOwner && (
                                     <Dialog>
                                        <DialogTrigger asChild>
                                            <Button variant="destructive" size="sm"><Trash2 className="mr-2 h-4 w-4"/>Delete</Button>
                                        </DialogTrigger>
                                        <DialogContent>
                                            <DialogHeader>
                                                <DialogTitle>Delete {user.displayName}?</DialogTitle>
                                                <DialogDescription>
                                                    This action is permanent and cannot be undone. Are you sure you want to delete this user?
                                                </DialogDescription>
                                            </DialogHeader>
                                            <DialogFooter>
                                                <DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose>
                                                <DialogClose asChild><Button variant="destructive" onClick={() => handleDeleteUser(user)}>Delete User</Button></DialogClose>
                                            </DialogFooter>
                                        </DialogContent>
                                     </Dialog>
                                )}
                            </div>
                           )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
            <CardFooter className="flex items-center justify-between border-t pt-4">
              <div className="text-sm text-muted-foreground">
                Page {currentPage} of {totalPages}
              </div>
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                <Button 
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage >= totalPages}
                >
                  Next
                </Button>
              </div>
            </CardFooter>
          </Card>
        </div>
      </main>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Edit Role for {selectedUser?.displayName}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="role">User Role</Label>
              <Combobox
                items={roleOptions}
                value={selectedRole}
                onValueChange={setSelectedRole}
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
            <Button onClick={handleSaveChanges}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
