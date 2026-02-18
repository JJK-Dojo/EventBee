
'use client';

import React, { useState } from 'react';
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
import { LoaderCircle, Users, AlertTriangle, Edit, MoreHorizontal, UserX, UserCheck, Trash2 } from 'lucide-react';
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
import { collection, doc, updateDoc } from 'firebase/firestore';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

const roleOptions = [
  { value: 'user', label: 'User' },
  { value: 'admin', label: 'Admin' },
  { value: 'owner', label: 'Owner' },
];

const roleBadges: Record<string, React.ReactNode> = {
  user: <Badge variant="secondary">User</Badge>,
  admin: <Badge variant="outline" className="border-blue-500 text-blue-500">Admin</Badge>,
  owner: <Badge variant="destructive">Owner</Badge>,
};

const statusBadges: Record<string, React.ReactNode> = {
    active: <Badge variant="secondary" className="bg-green-100 text-green-800">Active</Badge>,
    inactive: <Badge variant="destructive">Inactive</Badge>,
}

export default function UsersPage() {
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user: currentUser, isUserLoading } = useUser();

  const [isEditRoleDialogOpen, setIsEditRoleDialogOpen] = useState(false);
  const [isDeactivateAlertOpen, setIsDeactivateAlertOpen] = useState(false);
  const [isReactivateAlertOpen, setIsReactivateAlertOpen] = useState(false);
  const [isDeleteAlertOpen, setIsDeleteAlertOpen] = useState(false);

  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [selectedRole, setSelectedRole] = useState('');

  const currentUserProfileRef = useMemoFirebase(() => {
    if (!firestore || !currentUser) return null;
    return doc(firestore, 'users', currentUser.uid);
  }, [firestore, currentUser]);
  const { data: currentUserProfile, isLoading: isProfileLoading } =
    useDoc<UserProfile>(currentUserProfileRef);

  const isPrivilegedUser = currentUserProfile?.role === 'admin' || currentUserProfile?.role === 'owner';

  const usersCollectionRef = useMemoFirebase(() => {
    if (!firestore || !isPrivilegedUser) return null;
    return collection(firestore, 'users');
  }, [firestore, isPrivilegedUser]);

  const {
    data: users,
    isLoading: areUsersLoading,
    error: usersError,
  } = useCollection<UserProfile>(usersCollectionRef);

  const handleOpenEditRoleDialog = (user: UserProfile) => {
    setSelectedUser(user);
    setSelectedRole(user.role || 'user');
    setIsEditRoleDialogOpen(true);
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
      })
      .catch((serverError) => {
        const permissionError = new FirestorePermissionError({
            path: userDocRef.path,
            operation: 'update',
            requestResourceData: updateData,
        });
        errorEmitter.emit('permission-error', permissionError);
      });
    setIsEditRoleDialogOpen(false);
    setSelectedUser(null);
  };

  const handleUpdateStatus = (status: 'active' | 'inactive' | 'deleted') => {
    if (!selectedUser || !firestore) return;
    const userDocRef = doc(firestore, 'users', selectedUser.uid);
    const updateData = { status: status };

    let actionVerb = status.charAt(0).toUpperCase() + status.slice(1);
    if (status === 'deleted') actionVerb = 'Deleted';
    if (status === 'inactive') actionVerb = 'Deactivated';
    if (status === 'active') actionVerb = 'Reactivated';

    updateDoc(userDocRef, updateData)
      .then(() => {
        toast({
          title: `User ${actionVerb}`,
          description: `${selectedUser.displayName} has been successfully ${actionVerb.toLowerCase()}.`,
        });
      })
      .catch((serverError) => {
        const permissionError = new FirestorePermissionError({
            path: userDocRef.path,
            operation: 'update',
            requestResourceData: updateData,
        });
        errorEmitter.emit('permission-error', permissionError);
      });
    
    // Close all dialogs
    setIsDeactivateAlertOpen(false);
    setIsReactivateAlertOpen(false);
    setIsDeleteAlertOpen(false);
    setSelectedUser(null);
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
                View all users and manage their access permissions and status.
              </CardDescription>
            </CardHeader>
            <CardContent>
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
                    {users?.filter(user => user.status !== 'deleted').map((user) => (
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
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent>
                                    <DropdownMenuItem onClick={() => handleOpenEditRoleDialog(user)}>
                                        <Edit className="mr-2 h-4 w-4" /> Edit Role
                                    </DropdownMenuItem>
                                    {user.status === 'inactive' ? (
                                        <DropdownMenuItem onClick={() => { setSelectedUser(user); setIsReactivateAlertOpen(true); }}>
                                            <UserCheck className="mr-2 h-4 w-4" /> Reactivate
                                        </DropdownMenuItem>
                                    ) : (
                                        <DropdownMenuItem onClick={() => { setSelectedUser(user); setIsDeactivateAlertOpen(true); }}>
                                            <UserX className="mr-2 h-4 w-4" /> Deactivate
                                        </DropdownMenuItem>
                                    )}
                                    <DropdownMenuItem className="text-destructive focus:bg-destructive/10 focus:text-destructive" onClick={() => { setSelectedUser(user); setIsDeleteAlertOpen(true); }}>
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
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      <Dialog open={isEditRoleDialogOpen} onOpenChange={setIsEditRoleDialogOpen}>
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
      
      <AlertDialog open={isDeactivateAlertOpen} onOpenChange={setIsDeactivateAlertOpen}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Deactivate {selectedUser?.displayName}?</AlertDialogTitle>
                <AlertDialogDescription>
                    This will prevent the user from logging in. They can be reactivated later.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setSelectedUser(null)}>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => handleUpdateStatus('inactive')}>Deactivate</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={isReactivateAlertOpen} onOpenChange={setIsReactivateAlertOpen}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Reactivate {selectedUser?.displayName}?</AlertDialogTitle>
                <AlertDialogDescription>
                    This will allow the user to log in again.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setSelectedUser(null)}>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => handleUpdateStatus('active')}>Reactivate</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

       <AlertDialog open={isDeleteAlertOpen} onOpenChange={setIsDeleteAlertOpen}>
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Delete {selectedUser?.displayName}?</AlertDialogTitle>
                <AlertDialogDescription>
                    This action cannot be undone. This will mark the user as deleted and block their access permanently.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel onClick={() => setSelectedUser(null)}>Cancel</AlertDialogCancel>
                <AlertDialogAction className="bg-destructive hover:bg-destructive/90 text-destructive-foreground" onClick={() => handleUpdateStatus('deleted')}>
                    Delete User
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
