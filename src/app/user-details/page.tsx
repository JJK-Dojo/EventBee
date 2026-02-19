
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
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
import { useToast } from '@/hooks/use-toast';
import { LoaderCircle, AlertTriangle, UserCog, LogOut } from 'lucide-react';
import Header from '@/components/header';
import type { UserProfile, GlobalSettings } from '@/lib/types';
import {
  useCollection,
  useDoc,
  useFirestore,
  useUser,
  useMemoFirebase,
  errorEmitter,
  FirestorePermissionError,
} from '@/firebase';
import { collection, doc, updateDoc, setDoc } from 'firebase/firestore';

const roleOptions = [
  { value: 'viewer', label: 'Viewer' },
  { value: 'tester', label: 'Tester' },
  { value: 'user', label: 'User' },
  { value: 'admin', label: 'Admin' },
  { value: 'moderator', label: 'Moderator' },
];

const roleBadges: Record<string, React.ReactNode> = {
  viewer: <Badge variant="outline">Viewer</Badge>,
  tester: <Badge variant="outline" className="border-purple-500 text-purple-500">Tester</Badge>,
  user: <Badge variant="secondary">User</Badge>,
  admin: <Badge variant="outline" className="border-blue-500 text-blue-500">Admin</Badge>,
  moderator: <Badge variant="destructive">Moderator</Badge>,
  '': <Badge variant="secondary">User</Badge>,
};

const accessRestrictionOptions = [
  { value: 'no', label: 'No' },
  { value: 'yes', label: 'Yes' },
];

export default function UserDetailsPage() {
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user: currentUser, isUserLoading } = useUser();

  // Fetch current user's profile to check for 'moderator' role
  const currentUserProfileRef = useMemoFirebase(() => {
    if (!firestore || !currentUser) return null;
    return doc(firestore, 'users', currentUser.uid);
  }, [firestore, currentUser]);
  const { data: currentUserProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(currentUserProfileRef);

  const isModerator = currentUserProfile?.role === 'moderator';

  // Fetch all users if current user is moderator
  const usersCollectionRef = useMemoFirebase(() => {
    if (!firestore || !isModerator) return null;
    return collection(firestore, 'users');
  }, [firestore, isModerator]);
  const { data: users, isLoading: areUsersLoading, error: usersError } = useCollection<UserProfile>(usersCollectionRef);

  // Fetch global settings
  const settingsDocRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'settings', 'global');
  }, [firestore]);
  const { data: settings, isLoading: areSettingsLoading } = useDoc<GlobalSettings>(settingsDocRef);

  const handleRoleChange = (uid: string, newRole: string) => {
    if (!firestore || !isModerator) return;

    const userDocRef = doc(firestore, 'users', uid);
    const updateData = { role: newRole };

    updateDoc(userDocRef, updateData)
      .then(() => {
        toast({
          title: 'Role Updated!',
          description: `User's role has been changed to ${newRole}.`,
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
  };

  const handleAccessRestrictionChange = (value: string) => {
    if (!firestore || !isModerator) return;
    const restrictionsApplied = value === 'yes';
    const settingsRef = doc(firestore, 'settings', 'global');
    const settingData = { accessRestrictionsApplied };

    setDoc(settingsRef, settingData, { merge: true })
      .then(() => {
        toast({
          title: 'Setting Updated',
          description: `Access Restrictions Applied has been set to "${value}".`,
        });
      })
      .catch((serverError) => {
        const permissionError = new FirestorePermissionError({
          path: settingsRef.path,
          operation: 'update',
          requestResourceData: settingData,
        });
        errorEmitter.emit('permission-error', permissionError);
      });
  };

  const handleRevokeSessions = () => {
    toast({
      title: 'Backend Feature Required',
      description:
        'Revoking all user sessions requires a secure backend function. This button is a placeholder for that functionality.',
      duration: 5000,
    });
  };

  const isLoading = isUserLoading || isProfileLoading;

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <LoaderCircle className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (!isModerator) {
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
              <p>You must be a Moderator to view this page.</p>
              <Button asChild className="mt-4">
                <a href="/user-dashboard-New">Go to User-dashboard</a>
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  const isDataLoading = areUsersLoading || areSettingsLoading;

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <Header />
      <main className="flex-1">
        <div className="container mx-auto max-w-5xl px-4 py-8 space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Global Settings</CardTitle>
              <CardDescription>
                These settings affect all users of the application.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isDataLoading ? (
                <Skeleton className="h-10 w-1/3" />
              ) : (
                <div className="flex items-center gap-4">
                  <Label className="font-semibold">Access Restrictions Applied</Label>
                  <div className="w-48">
                    <Combobox
                      items={accessRestrictionOptions}
                      value={settings?.accessRestrictionsApplied ? 'yes' : 'no'}
                      onValueChange={handleAccessRestrictionChange}
                      disabled={!isModerator}
                    />
                  </div>
                </div>
              )}
            </CardContent>
            <CardFooter>
                 <p className="text-xs text-muted-foreground">This setting is a placeholder and does not currently enforce any restrictions.</p>
            </CardFooter>
          </Card>

           <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-xl text-destructive">
                <AlertTriangle />
                Danger Zone
              </CardTitle>
              <CardDescription>
                These are powerful actions that can affect all users. Proceed
                with caution.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between rounded-lg border border-destructive/50 p-4">
                <div>
                  <h3 className="font-semibold">Revoke All User Sessions</h3>
                  <p className="text-sm text-muted-foreground">
                    This will immediately sign out all users from all devices.
                  </p>
                </div>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="destructive">
                      <LogOut className="mr-2 h-4 w-4" />
                      Revoke Sessions
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Are you absolutely sure?</DialogTitle>
                      <DialogDescription>
                        This action cannot be undone. This will force all users
                        to sign in again.
                      </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                      <DialogClose asChild>
                        <Button variant="ghost">Cancel</Button>
                      </DialogClose>
                      <DialogClose asChild>
                        <Button
                          variant="destructive"
                          onClick={handleRevokeSessions}
                        >
                          I understand, revoke all sessions
                        </Button>
                      </DialogClose>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-2xl md:text-3xl">
                <UserCog className="h-8 w-8 text-primary" />
                User Roles
              </CardTitle>
              <CardDescription>
                Assign roles to users to manage their permissions.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isDataLoading ? (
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
                      <TableHead className="w-[200px]">Role</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users?.map((user) => (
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
                          {currentUser?.uid === user.uid ? (
                            roleBadges[user.role || 'user']
                          ) : (
                            <Combobox
                              items={roleOptions}
                              value={user.role || 'user'}
                              onValueChange={(newRole) => handleRoleChange(user.uid, newRole)}
                              disabled={!isModerator}
                            />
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
    </div>
  );
}
