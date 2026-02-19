'use client';

import React, { useState, useMemo, useEffect } from 'react';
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
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Combobox } from '@/components/ui/combobox';
import { Skeleton } from '@/components/ui/skeleton';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { LoaderCircle, Users, AlertTriangle, Edit, MoreHorizontal, UserX, UserCheck, Trash2, Search, UserCog } from 'lucide-react';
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
import { collection, doc, updateDoc, writeBatch } from 'firebase/firestore';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';

type DialogType = 'edit-role' | 'deactivate' | 'reactivate' | 'delete' | null;

const roleOptions = [
  { value: 'user', label: 'User' },
  { value: 'admin', label: 'Admin' },
  { value: 'moderator', label: 'Moderator' },
];

const roleBadges: Record<string, React.ReactNode> = {
  user: <Badge variant="secondary">User</Badge>,
  admin: <Badge variant="outline" className="border-blue-500 text-blue-500">Admin</Badge>,
  moderator: <Badge variant="destructive">Moderator</Badge>,
};

const statusBadges: Record<string, React.ReactNode> = {
    active: <Badge variant="secondary" className="bg-green-100 text-green-800">Active</Badge>,
    inactive: <Badge variant="destructive">Inactive</Badge>,
}

export default function UsersPage() {
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user: currentUser, isUserLoading } = useUser();

  const [activeDialog, setActiveDialog] = useState<DialogType>(null);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [selectedRole, setSelectedRole] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const usersPerPage = 25;

  // State for bulk actions
  const [selectedUids, setSelectedUids] = useState<string[]>([]);
  const [isBulkRoleDialogOpen, setIsBulkRoleDialogOpen] = useState(false);
  const [isBulkDeactivateDialogOpen, setIsBulkDeactivateDialogOpen] = useState(false);
  const [isBulkReactivateDialogOpen, setIsBulkReactivateDialogOpen] = useState(false);
  const [isBulkDeleteDialogOpen, setIsBulkDeleteDialogOpen] = useState(false);
  const [bulkRole, setBulkRole] = useState('');

  const currentUserProfileRef = useMemoFirebase(() => {
    if (!firestore || !currentUser) return null;
    return doc(firestore, 'users', currentUser.uid);
  }, [firestore, currentUser]);
  const { data: currentUserProfile, isLoading: isProfileLoading } =
    useDoc<UserProfile>(currentUserProfileRef);

  const isPrivilegedUser = currentUserProfile?.role === 'admin' || currentUserProfile?.role === 'moderator';

  const usersCollectionRef = useMemoFirebase(() => {
    if (!firestore || !isPrivilegedUser) return null;
    return collection(firestore, 'users');
  }, [firestore, isPrivilegedUser]);

  const {
    data: users,
    isLoading: areUsersLoading,
    error: usersError,
  } = useCollection<UserProfile>(usersCollectionRef);

  useEffect(() => {
    setSelectedUids([]);
  }, [searchQuery, currentPage]);

  const filteredUsers = useMemo(() => {
    if (!users) return [];
    const lowercasedQuery = searchQuery.toLowerCase();
    return users.filter(user => 
        user.status !== 'deleted' &&
        ((user.displayName?.toLowerCase() || '').includes(lowercasedQuery) ||
         (user.email?.toLowerCase() || '').includes(lowercasedQuery) ||
         (user.role?.toLowerCase() || '').includes(lowercasedQuery))
    );
  }, [users, searchQuery]);

  const paginatedUsers = useMemo(() => {
    const startIndex = (currentPage - 1) * usersPerPage;
    return filteredUsers.slice(startIndex, startIndex + usersPerPage);
  }, [filteredUsers, currentPage]);
  
  const totalPages = Math.ceil(filteredUsers.length / usersPerPage);

  const handleSelectRow = (uid: string, isSelected: boolean) => {
    setSelectedUids(prev => 
      isSelected ? [...prev, uid] : prev.filter(id => id !== uid)
    );
  };

  const handleSelectAllOnPage = (isSelected: boolean) => {
    if (isSelected) {
      const uidsOnPage = paginatedUsers.map(u => u.uid).filter(uid => uid !== currentUser?.uid);
      setSelectedUids(prev => [...new Set([...prev, ...uidsOnPage])]);
    } else {
      const uidsOnPage = paginatedUsers.map(u => u.uid);
      setSelectedUids(prev => prev.filter(uid => !uidsOnPage.includes(uid)));
    }
  };

  const isAllOnPageSelected = useMemo(() => {
    const pageUids = paginatedUsers.map(u => u.uid).filter(uid => uid !== currentUser?.uid);
    if (pageUids.length === 0) return false;
    return pageUids.every(uid => selectedUids.includes(uid));
  }, [paginatedUsers, selectedUids, currentUser]);


  const handleOpenDialog = (user: UserProfile, dialogType: DialogType) => {
    setSelectedUser(user);
    if (dialogType === 'edit-role') {
        setSelectedRole(user.role || 'user');
    }
    setActiveDialog(dialogType);
  };

  const handleCloseDialogs = () => {
    setActiveDialog(null);
    setSelectedUser(null);
  };

  const handleSaveChanges = async () => {
    if (!selectedUser || !firestore) return;
    setIsSubmitting(true);
    const userDocRef = doc(firestore, 'users', selectedUser.uid);
    const updateData = { role: selectedRole };
    
    try {
        await updateDoc(userDocRef, updateData);
        toast({
            title: 'Success!',
            description: `${selectedUser.displayName}'s role has been updated to ${selectedRole}.`,
        });
    } catch (serverError) {
        const permissionError = new FirestorePermissionError({
            path: userDocRef.path,
            operation: 'update',
            requestResourceData: updateData,
        });
        errorEmitter.emit('permission-error', permissionError);
    } finally {
        setIsSubmitting(false);
        handleCloseDialogs();
    }
  };
  
  const handleBulkRoleUpdate = async () => {
    if (!bulkRole) {
      toast({ variant: 'destructive', title: 'Error', description: 'Please select a role.' });
      return;
    }
    setIsSubmitting(true);
    const batch = writeBatch(firestore);
    selectedUids.forEach(uid => {
        const userDocRef = doc(firestore, 'users', uid);
        batch.update(userDocRef, { role: bulkRole });
    });

    try {
        await batch.commit();
        toast({
            title: 'Bulk Role Assignment Successful',
            description: `${selectedUids.length} users have been assigned the role of ${bulkRole}.`,
        });
    } catch (err) {
        const permissionError = new FirestorePermissionError({
            path: 'users/{userId}',
            operation: 'update',
            requestResourceData: { role: bulkRole },
        });
        errorEmitter.emit('permission-error', permissionError);
    } finally {
        setIsSubmitting(false);
        setSelectedUids([]);
        setIsBulkRoleDialogOpen(false);
        setBulkRole('');
    }
  };

  const handleBulkStatusUpdate = async (status: 'active' | 'inactive' | 'deleted') => {
    if (selectedUids.length === 0 || !firestore) return;
    setIsSubmitting(true);
    const actionVerb = {
        active: 'Reactivated',
        inactive: 'Deactivated',
        deleted: 'Deleted'
    }[status];

    const batch = writeBatch(firestore);
    selectedUids.forEach(uid => {
        const userDocRef = doc(firestore, 'users', uid);
        batch.update(userDocRef, { status });
    });

    try {
        await batch.commit();
        toast({
            title: `Bulk Update Successful`,
            description: `${selectedUids.length} users have been ${actionVerb.toLowerCase()}.`,
        });
    } catch (err) {
        const permissionError = new FirestorePermissionError({
            path: 'users/{userId}',
            operation: 'update',
            requestResourceData: { status: status },
        });
        errorEmitter.emit('permission-error', permissionError);
    } finally {
        setIsSubmitting(false);
        setSelectedUids([]);
        setIsBulkDeactivateDialogOpen(false);
        setIsBulkReactivateDialogOpen(false);
        setIsBulkDeleteDialogOpen(false);
    }
};

  const handleUpdateStatus = async (status: 'active' | 'inactive' | 'deleted') => {
    if (!selectedUser || !firestore) return;
    setIsSubmitting(true);
    const userDocRef = doc(firestore, 'users', selectedUser.uid);
    const updateData = { status: status };

    let actionVerb = status.charAt(0).toUpperCase() + status.slice(1);
    if (status === 'deleted') actionVerb = 'Deleted';
    if (status === 'inactive') actionVerb = 'Deactivated';
    if (status === 'active') actionVerb = 'Reactivated';

    try {
        await updateDoc(userDocRef, updateData);
        toast({
            title: `User ${actionVerb}`,
            description: `${selectedUser.displayName} has been successfully ${actionVerb.toLowerCase()}.`,
        });
    } catch (serverError) {
        const permissionError = new FirestorePermissionError({
            path: userDocRef.path,
            operation: 'update',
            requestResourceData: updateData,
        });
        errorEmitter.emit('permission-error', permissionError);
    } finally {
        setIsSubmitting(false);
        handleCloseDialogs();
    }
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
                <a href="/user-dashboard-New">Go to User-dashboard</a>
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
                View all users and manage their access permissions and status.
              </CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex items-center justify-between mb-4 gap-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input 
                            placeholder="Search by name, email, or role..."
                            value={searchQuery}
                            onChange={(e) => {
                                setSearchQuery(e.target.value);
                                setCurrentPage(1); // Reset to first page on search
                            }}
                            className="pl-10"
                        />
                    </div>
                     {selectedUids.length > 0 && (
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground">{selectedUids.length} selected</span>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button>
                                        <Edit className="mr-2 h-4 w-4"/>
                                        Bulk Actions
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent>
                                    <DropdownMenuItem onSelect={() => setIsBulkRoleDialogOpen(true)}>
                                        <UserCog className="mr-2 h-4 w-4" /> Assign Role
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onSelect={() => setIsBulkDeactivateDialogOpen(true)}>
                                        <UserX className="mr-2 h-4 w-4" /> Deactivate Users
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onSelect={() => setIsBulkReactivateDialogOpen(true)}>
                                        <UserCheck className="mr-2 h-4 w-4" /> Reactivate Users
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive" onSelect={() => setIsBulkDeleteDialogOpen(true)}>
                                        <Trash2 className="mr-2 h-4 w-4" /> Delete Users
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    )}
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
                <>
                <div className="border rounded-md">
                <Table>
                  <TableCaption>A list of all registered users.</TableCaption>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[50px]">
                         <Checkbox
                            checked={isAllOnPageSelected}
                            onCheckedChange={(checked) => handleSelectAllOnPage(!!checked)}
                            aria-label="Select all users on this page"
                            disabled={paginatedUsers.filter(u => u.uid !== currentUser?.uid).length === 0}
                          />
                      </TableHead>
                      <TableHead>User</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedUsers.map((user) => (
                      <TableRow key={user.uid} data-state={selectedUids.includes(user.uid) && "selected"}>
                        <TableCell>
                            {currentUser?.uid !== user.uid && (
                                <Checkbox
                                    checked={selectedUids.includes(user.uid)}
                                    onCheckedChange={(checked) => handleSelectRow(user.uid, !!checked)}
                                    aria-label={`Select ${user.displayName}`}
                                />
                            )}
                        </TableCell>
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
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent>
                                    <DropdownMenuItem onSelect={() => handleOpenDialog(user, 'edit-role')}>
                                        <Edit className="mr-2 h-4 w-4" /> Edit Role
                                    </DropdownMenuItem>
                                    {user.status === 'inactive' ? (
                                        <DropdownMenuItem onSelect={() => handleOpenDialog(user, 'reactivate')}>
                                            <UserCheck className="mr-2 h-4 w-4" /> Reactivate
                                        </DropdownMenuItem>
                                    ) : (
                                        <DropdownMenuItem onSelect={() => handleOpenDialog(user, 'deactivate')}>
                                            <UserX className="mr-2 h-4 w-4" /> Deactivate
                                        </DropdownMenuItem>
                                    )}
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive" onSelect={() => handleOpenDialog(user, 'delete')}>
                                        <Trash2 className="mr-2 h-4 w-4" /> Delete
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                           )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                </div>
                <div className="flex items-center justify-between space-x-2 py-4">
                    <div className="text-sm text-muted-foreground">
                        Page {currentPage} of {totalPages}
                    </div>
                    <div className="space-x-2">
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
                            disabled={currentPage === totalPages}
                        >
                            Next
                        </Button>
                    </div>
                </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

        <Dialog open={isBulkRoleDialogOpen} onOpenChange={setIsBulkRoleDialogOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Bulk Assign Role</DialogTitle>
                    <DialogDescription>
                        Assign a new role to the {selectedUids.length} selected users.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <Label htmlFor="bulk-role">New Role</Label>
                    <Combobox
                    items={roleOptions}
                    value={bulkRole}
                    onValueChange={setBulkRole}
                    placeholder="Select a role..."
                    />
                </div>
                <DialogFooter>
                    <Button variant="ghost" onClick={() => setIsBulkRoleDialogOpen(false)} disabled={isSubmitting}>Cancel</Button>
                    <Button onClick={handleBulkRoleUpdate} disabled={isSubmitting}>
                        {isSubmitting && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
                        Apply to All
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>

        <AlertDialog open={isBulkDeactivateDialogOpen} onOpenChange={setIsBulkDeactivateDialogOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Deactivate {selectedUids.length} users?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This will prevent the selected users from logging in. They can be reactivated later.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isSubmitting}>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => handleBulkStatusUpdate('inactive')} disabled={isSubmitting}>
                        {isSubmitting && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
                        Deactivate
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={isBulkReactivateDialogOpen} onOpenChange={setIsBulkReactivateDialogOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Reactivate {selectedUids.length} users?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This will allow the selected users to log in again.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isSubmitting}>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => handleBulkStatusUpdate('active')} disabled={isSubmitting}>
                        {isSubmitting && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
                        Reactivate
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={isBulkDeleteDialogOpen} onOpenChange={setIsBulkDeleteDialogOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Delete {selectedUids.length} users?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action is permanent and cannot be undone. Users will be marked as 'deleted'.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={isSubmitting}>Cancel</AlertDialogCancel>
                    <AlertDialogAction className="bg-destructive hover:bg-destructive/90 text-destructive-foreground" onClick={() => handleBulkStatusUpdate('deleted')} disabled={isSubmitting}>
                        {isSubmitting && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
                        Delete Users
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>


      <Dialog open={activeDialog === 'edit-role'} onOpenChange={(isOpen) => !isOpen && handleCloseDialogs()}>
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
              <Button variant="ghost" disabled={isSubmitting}>Cancel</Button>
            </DialogClose>
            <Button onClick={handleSaveChanges} disabled={isSubmitting}>
                {isSubmitting && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
                Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <AlertDialog open={activeDialog === 'deactivate'} onOpenChange={(isOpen) => !isOpen && handleCloseDialogs()}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Deactivate {selectedUser?.displayName}?</AlertDialogTitle>
                <AlertDialogDescription>
                    This will prevent the user from logging in. They can be reactivated later.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel onClick={handleCloseDialogs} disabled={isSubmitting}>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => handleUpdateStatus('inactive')} disabled={isSubmitting}>
                    {isSubmitting && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
                    Deactivate
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={activeDialog === 'reactivate'} onOpenChange={(isOpen) => !isOpen && handleCloseDialogs()}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Reactivate {selectedUser?.displayName}?</AlertDialogTitle>
                <AlertDialogDescription>
                    This will allow the user to log in again.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel onClick={handleCloseDialogs} disabled={isSubmitting}>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => handleUpdateStatus('active')} disabled={isSubmitting}>
                    {isSubmitting && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
                    Reactivate
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

       <AlertDialog open={activeDialog === 'delete'} onOpenChange={(isOpen) => !isOpen && handleCloseDialogs()}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Delete {selectedUser?.displayName}?</AlertDialogTitle>
                <AlertDialogDescription>
                    This action cannot be undone. This will mark the user as deleted and block their access permanently.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel onClick={handleCloseDialogs} disabled={isSubmitting}>Cancel</AlertDialogCancel>
                <AlertDialogAction className="bg-destructive hover:bg-destructive/90 text-destructive-foreground" onClick={() => handleUpdateStatus('deleted')} disabled={isSubmitting}>
                    {isSubmitting && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}
                    Delete User
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
