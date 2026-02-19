'use client';

import Image from 'next/image';
import React, { useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { User as AuthUser } from 'firebase/auth';
import {
  User,
  FileCheck,
  LoaderCircle,
  Edit,
} from 'lucide-react';
import Header from '@/components/header';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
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
import type { Event } from '@/lib/types';
import { useUser } from '@/firebase';
import { useUserEvents } from '@/firebase/firestore/use-user-events';

function EventListItem({ event }: { event: Event }) {
    return (
        <div className="group block">
            <Card className="flex flex-col overflow-hidden transition-shadow hover:shadow-md md:flex-row">
                 <Link href={`/events/${event.id}`} className="relative h-24 w-full flex-shrink-0 md:h-auto md:w-32">
                    <Image
                        src={event.imageUrl}
                        alt={event.title}
                        fill
                        className="object-cover"
                        data-ai-hint={event.imageHint}
                    />
                </Link>
                <div className="flex flex-1 flex-col p-3">
                    <div className="flex-1">
                        <div className="flex justify-between items-start">
                             <div className="flex items-center gap-2">
                                <Badge variant={event.status === 'published' ? 'secondary' : 'outline'} className="mb-2">{event.status}</Badge>
                                {(event.status === 'draft' || event.status === 'published') && (
                                    <Link href={`/create-event?edit=${event.id}`} onClick={(e) => e.stopPropagation()}>
                                        <Button variant="ghost" size="icon" className="h-6 w-6">
                                            <Edit className="h-4 w-4 text-muted-foreground" />
                                        </Button>
                                    </Link>
                                )}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {event.createdAt && `${format(new Date(event.createdAt), 'MMM d, h:mm a')}`}
                            </p>
                        </div>
                         <Link href={`/events/${event.id}`}>
                            <h3 className="font-bold group-hover:text-primary">
                                {event.title}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                                {event.date && `${format(new Date(event.date), 'EEE, MMM d, yyyy')} • ${event.location}`}
                            </p>
                        </Link>
                    </div>
                </div>
            </Card>
        </div>
    );
}

function DashboardNewContent({ user }: { user: AuthUser }) {
    const { data: userEvents, isLoading: areEventsLoading } = useUserEvents(user.uid);

    const recentEvents = useMemo(() => {
        if (!userEvents) return [];
        return [...userEvents]
            .sort((a, b) => {
                if (a.createdAt && b.createdAt) {
                    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
                }
                return 0;
            })
            .slice(0, 10);
    }, [userEvents]);

    return (
        <div className="flex min-h-screen w-full flex-col bg-background">
          <Header />
          <main className="flex-1">
            <div className="container mx-auto max-w-5xl px-4 py-8">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8">
                    <div className="flex items-center gap-4">
                        <Avatar className="h-16 w-16 border-2 border-primary">
                            <AvatarImage
                                src={user.photoURL || `https://picsum.photos/seed/${user.uid}/100/100`}
                                alt={user.displayName || "User"}
                                data-ai-hint="person portrait"
                            />
                            <AvatarFallback>{user.displayName?.charAt(0) || 'U'}</AvatarFallback>
                        </Avatar>
                        <div>
                            <h1 className="text-2xl font-bold font-headline">Welcome, {user.displayName || "User"}!</h1>
                            <p className="text-muted-foreground">Here's a quick look at your recent activity.</p>
                        </div>
                    </div>
                     <div className="flex gap-2">
                        <Link href="/profile" passHref>
                            <Button variant="outline"><User className="mr-2 h-4 w-4"/> View Profile</Button>
                        </Link>
                    </div>
                </div>
    
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <FileCheck className="h-6 w-6 text-primary"/>
                            Your 10 Recent Posts
                        </CardTitle>
                         <CardDescription>
                            A quick summary of the latest events you've created.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                         {areEventsLoading ? (
                            <div className="py-12 text-center rounded-lg border-2 border-dashed flex flex-col items-center justify-center">
                                <LoaderCircle className="h-8 w-8 animate-spin text-primary mb-4" />
                                <p className="text-lg font-semibold">Loading Your Events</p>
                            </div>
                         ) : recentEvents.length > 0 ? (
                            <div className="space-y-4">
                            {recentEvents.map((event) => (
                              <EventListItem key={event.id} event={event} />
                            ))}
                            </div>
                        ) : (
                            <div className="py-12 text-center rounded-lg border-2 border-dashed">
                            <p className="text-lg font-semibold">No events created yet</p>
                            <p className="text-muted-foreground">
                                Click "Create Event" to get started.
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

export default function UserDashboardNewPage() {
    const router = useRouter();
    const { user, isUserLoading } = useUser();
    
    useEffect(() => {
        if (!isUserLoading && !user) {
            router.replace('/login-New');
        }
    }, [isUserLoading, user, router]);

    if (isUserLoading || !user) {
        return (
            <div className="flex min-h-screen w-full flex-col bg-background">
                <Header />
                <main className="flex-1 flex items-center justify-center">
                    <LoaderCircle className="h-12 w-12 animate-spin text-primary" />
                </main>
            </div>
        );
    }

  return <DashboardNewContent user={user} />;
}
