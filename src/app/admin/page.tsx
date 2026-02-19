'use client';

import Image from 'next/image';
import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  FileCheck,
  LoaderCircle,
  AlertTriangle,
} from 'lucide-react';
import Header from '@/components/header';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import type { Event, UserProfile } from '@/lib/types';
import { useCollection, useFirestore, useMemoFirebase, useUser, useDoc } from '@/firebase';
import { doc, collection, query, where } from 'firebase/firestore';


const statusBadges: Record<Event['status'], React.ReactNode> = {
    published: <Badge variant="secondary" className="bg-green-100 text-green-800">Published</Badge>,
    draft: <Badge variant="outline">Draft</Badge>,
    pending: <Badge variant="outline" className="bg-yellow-100 text-yellow-800">Pending Review</Badge>,
    denied: <Badge variant="destructive">Denied</Badge>,
};

function EventReviewCard({ event }: { event: Event; }) {
    return (
        <Link href={`/events/${event.id}?review=true`} className="group block">
            <Card className="flex flex-col overflow-hidden transition-shadow duration-300 group-hover:shadow-lg md:flex-row">
                <div className="relative h-48 w-full flex-shrink-0 md:h-auto md:w-48">
                <Image
                    src={event.imageUrl}
                    alt={event.title}
                    fill
                    className="object-cover"
                    data-ai-hint={event.imageHint}
                />
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                    <div className="flex-1">
                        <div className="flex justify-between items-start">
                            {statusBadges[event.status]}
                            <p className="text-xs text-muted-foreground">
                                Submitted by {event.organizer.name}
                            </p>
                        </div>
                        <h3 className="text-xl font-bold font-headline mt-2 group-hover:text-primary transition-colors">
                            {event.title}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                            {event.date && `${format(new Date(event.date), 'EEE, MMM d, yyyy')} • ${event.location}`}
                        </p>
                        <p className="text-sm mt-2 line-clamp-3">
                            {event.description}
                        </p>
                    </div>
                </div>
            </Card>
        </Link>
    );
}

export default function AdminPage() {
    const firestore = useFirestore();
    const { user: currentUser, isUserLoading } = useUser();
    
    const currentUserProfileRef = useMemoFirebase(() => {
        if (!firestore || !currentUser) return null;
        return doc(firestore, 'users', currentUser.uid);
    }, [firestore, currentUser]);
    const { data: currentUserProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(currentUserProfileRef);


    const pendingEventsQuery = useMemoFirebase(() => {
        // Only fetch if user is an admin or moderator
        if (!firestore || !currentUserProfile?.role) return null;
        if(currentUserProfile.role !== 'admin' && currentUserProfile.role !== 'moderator') return null;
        return query(collection(firestore, 'events'), where('status', '==', 'pending'));
    }, [firestore, currentUserProfile]);

    const { data: events, isLoading: areEventsLoading } = useCollection<Event>(pendingEventsQuery);

    const sortedEvents = useMemo(() => {
        if (!events) return [];
        return [...events].sort((a, b) => {
            const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            return timeA - timeB;
        });
    }, [events]);

    const isCheckingPermissions = isUserLoading || isProfileLoading;
    const isPrivilegedUser = currentUserProfile?.role === 'admin' || currentUserProfile?.role === 'moderator';

    if (isCheckingPermissions) {
        return (
            <div className="flex min-h-screen w-full flex-col bg-background">
                <Header />
                <main className="flex-1 flex items-center justify-center">
                    <LoaderCircle className="h-12 w-12 animate-spin text-primary" />
                </main>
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
                            <p>You must be an administrator to access this page.</p>
                            {currentUser ? (
                                <Button asChild className="mt-4">
                                    <a href="/user-dashboard">Go to User-dashboard</a>
                                </Button>
                            ) : (
                                <Button asChild className="mt-4">
                                    <a href="/login">Go to Login</a>
                                </Button>
                            )}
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
                        <FileCheck className="h-8 w-8 text-primary"/>
                        Admin Review Panel
                    </CardTitle>
                     <CardDescription>
                        Review and approve user-submitted events that are pending review. Click on a card to view details.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                     {areEventsLoading ? (
                         <div className="py-24 text-center rounded-lg border-2 border-dashed flex flex-col items-center justify-center">
                            <LoaderCircle className="h-8 w-8 animate-spin text-primary mb-4" />
                            <p className="text-lg font-semibold">Loading Events for Review</p>
                            <p className="text-muted-foreground">
                                Please wait a moment...
                            </p>
                        </div>
                     ) : sortedEvents.length > 0 ? (
                        <div className="space-y-6">
                        {sortedEvents.map((event) => (
                          <EventReviewCard key={event.id} event={event} />
                        ))}
                        </div>
                    ) : (
                        <div className="py-24 text-center rounded-lg border-2 border-dashed">
                        <p className="text-lg font-semibold">No Events to Review</p>
                        <p className="text-muted-foreground">
                           When users submit events for review, they will appear here.
                        </p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
      </main>
    </div>
  );
}
