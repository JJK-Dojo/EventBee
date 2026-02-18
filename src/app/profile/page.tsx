
'use client';

import Image from 'next/image';
import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  User,
  Edit,
  FileCheck,
  FileText,
  BarChart2,
  MessageSquare,
  Award,
  AlertCircle,
  FileX,
  History,
  LoaderCircle,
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
import { Combobox } from '@/components/ui/combobox';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import type { Event } from '@/lib/types';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { useUser, useUserEvents } from '@/firebase';

type UserEvent = Event & {
    views: number;
    comments: number;
    points: number;
}

const sortOptions = [
    { value: 'recent', label: 'Recent posts' },
    { value: 'today', label: 'Posted Today' },
    { value: 'state', label: 'Location: State' },
    { value: 'district', label: 'Location: District' },
    { value: 'next3-5', label: 'For the next 3-5 days' },
    { value: 'next6-10', label: 'For the next 6-10 days' },
];

const statusIcons = {
    published: <FileCheck className="h-6 w-6 text-green-500" />,
    draft: <FileText className="h-6 w-6 text-gray-500" />,
    pending: <History className="h-6 w-6 text-yellow-500" />,
    denied: <FileX className="h-6 w-6 text-red-500" />,
};

const statusBadges: Record<Event['status'], React.ReactNode> = {
    published: <Badge variant="secondary" className="bg-green-100 text-green-800">Published</Badge>,
    draft: <Badge variant="outline">Draft</Badge>,
    pending: <Badge variant="outline" className="bg-yellow-100 text-yellow-800">Pending</Badge>,
    denied: <Badge variant="destructive">Denied</Badge>,
};


function EventListItem({ event }: { event: UserEvent }) {
    return (
        <Card key={event.id} className="flex flex-col overflow-hidden transition-shadow hover:shadow-md md:flex-row">
            <div className="relative h-48 w-full flex-shrink-0 md:h-auto md:w-48">
            <Image
                src={event.imageUrl}
                alt={event.title}
                fill
                className="object-cover"
                data-ai-hint={event.imageHint}
            />
            </div>
            <div className="flex flex-1 flex-col p-4">
            <div className="flex-1">
                <div className="flex justify-between items-start">
                    {statusBadges[event.status]}
                    {(event.status === 'draft' || event.status === 'denied') && event.editCount < 5 && (
                        <Link href={`/create-event?edit=${event.id}`}>
                            <Button variant="ghost" size="icon">
                                <Edit className="h-4 w-4 text-muted-foreground" />
                            </Button>
                        </Link>
                    )}
                </div>
                <h3 className="text-xl font-bold font-headline mt-2">
                {event.title}
                </h3>
                <p className="text-sm text-muted-foreground">
                {event.date && `${format(new Date(event.date), 'EEE, MMM d, yyyy')} • ${event.location}`}
                </p>

                {event.status === 'denied' && event.feedback && (
                  <Alert variant="destructive" className="mt-3">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Admin Feedback</AlertTitle>
                    <AlertDescription>{event.feedback}</AlertDescription>
                  </Alert>
                )}

            </div>
            <Separator className="my-3" />
            <div className="grid grid-cols-3 gap-2 text-center text-sm">
                <div className="flex flex-col items-center justify-center gap-1 rounded-md bg-muted/50 p-2">
                <BarChart2 className="h-5 w-5 text-muted-foreground" />
                <span className="font-semibold">{event.views?.toLocaleString() || 0}</span>
                <span className="text-xs text-muted-foreground">Views</span>
                </div>
                <div className="flex flex-col items-center justify-center gap-1 rounded-md bg-muted/50 p-2">
                <MessageSquare className="h-5 w-5 text-muted-foreground" />
                <span className="font-semibold">{event.comments || 0}</span>
                <span className="text-xs text-muted-foreground">Comments</span>
                </div>
                <div className="flex flex-col items-center justify-center gap-1 rounded-md bg-muted/50 p-2">
                <Award className="h-5 w-5 text-muted-foreground" />
                <span className="font-semibold">{event.points || 0}</span>
                <span className="text-xs text-muted-foreground">Points Earned</span>
                </div>
            </div>
            </div>
        </Card>
    );
}

export default function ProfilePage() {
    const { user, isUserLoading } = useUser();
    const { data: events, isLoading: areEventsLoading } = useUserEvents(user?.uid);
    
    const [userEvents, setUserEvents] = useState<UserEvent[]>([]);
    const [sortedUserEvents, setSortedUserEvents] = useState<UserEvent[]>([]);
    const [totalPoints, setTotalPoints] = useState<number | null>(null);
    const [sortOption, setSortOption] = useState('today');

    const isLoading = isUserLoading || areEventsLoading;
    
    useEffect(() => {
        if (!isLoading && events) {
            const eventsWithStats = events.map((event) => ({
                ...event,
                views: Math.floor(Math.random() * 5000) + 200,
                comments: Math.floor(Math.random() * 100) + 10,
                points: Math.floor(Math.random() * 50) + 5,
            }));
            setUserEvents(eventsWithStats);

            const calculatedPoints = eventsWithStats.reduce((acc, event) => acc + (event.points || 0), 0) + 500;
            setTotalPoints(calculatedPoints);
        }
    }, [events, isLoading]);


    useEffect(() => {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const threeDays = new Date(now);
        threeDays.setDate(now.getDate() + 3);
        const fiveDays = new Date(now);
        fiveDays.setDate(now.getDate() + 5);
        const sixDays = new Date(now);
        sixDays.setDate(now.getDate() + 6);
        const tenDays = new Date(now);
        tenDays.setDate(now.getDate() + 10);

        let filtered = [...userEvents];

        if (sortOption === 'today') {
            filtered = filtered.filter(event => {
                const eventCreationDate = event.createdAt;
                if (!eventCreationDate) return false;
                const eventDay = new Date(eventCreationDate.getFullYear(), eventCreationDate.getMonth(), eventCreationDate.getDate());
                return eventDay.getTime() === today.getTime();
            });
        } else if (sortOption === 'next3-5') {
            filtered = filtered.filter(event => {
                const eventDate = event.date;
                return eventDate && eventDate >= threeDays && eventDate <= fiveDays;
            });
        } else if (sortOption === 'next6-10') {
            filtered = filtered.filter(event => {
                const eventDate = event.date;
                return eventDate && eventDate >= sixDays && eventDate <= tenDays;
            });
        }
        
        filtered.sort((a, b) => {
            switch (sortOption) {
                case 'state':
                    return (a.location.split(',')[1] || '').localeCompare(b.location.split(',')[1] || '');
                case 'district':
                     return (a.location.split(',')[0] || '').localeCompare(b.location.split(',')[0] || '');
                case 'recent':
                case 'today':
                default: {
                    const timeA = a.createdAt?.getTime() || 0;
                    const timeB = b.createdAt?.getTime() || 0;
                    return timeB - timeA;
                }
            }
        });

        setSortedUserEvents(filtered);
    }, [userEvents, sortOption]);

    const eventsByStatus = (status: Event['status']) => sortedUserEvents.filter(e => e.status === status);

    const publishedEvents = eventsByStatus('published');
    const draftEvents = eventsByStatus('draft');
    const pendingEvents = eventsByStatus('pending');
    const deniedEvents = eventsByStatus('denied');

    if (isLoading) {
        return (
             <div className="flex min-h-screen w-full flex-col bg-background">
                <Header />
                <main className="flex-1 flex items-center justify-center">
                    <LoaderCircle className="h-12 w-12 animate-spin text-primary" />
                </main>
            </div>
        )
    }

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <Header />
      <main className="flex-1">
        <div className="container mx-auto max-w-5xl px-4 py-8">
          <Card className="w-full overflow-hidden">
            <CardHeader className="bg-muted/30 p-6">
              <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
                <Avatar className="h-24 w-24 border-4 border-background shadow-md">
                  <AvatarImage
                    src={user?.photoURL || "https://picsum.photos/seed/9/100/100"}
                    alt={user?.displayName || "User"}
                    data-ai-hint="person portrait"
                  />
                  <AvatarFallback>{user?.displayName?.charAt(0) || 'U'}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <CardTitle className="font-headline text-3xl">
                    {user?.displayName || "Guest User"}
                  </CardTitle>
                  <CardDescription className="mt-1">
                    {user?.email || "guest@example.com"}
                  </CardDescription>
                  <div className="mt-4 flex items-center justify-center gap-2 sm:justify-start">
                    <Award className="h-6 w-6 text-primary" />
                    <span className="text-xl font-bold text-foreground">
                      {totalPoints !== null ? totalPoints.toLocaleString() : '...'} Points
                    </span>
                    <Badge variant="secondary">Redeem for Vouchers</Badge>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6">
                 <div className="mb-8">
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                       <div className="flex items-center gap-3">
                         {statusIcons.published}
                         <h2 className="text-2xl font-bold font-headline">
                             Published Events
                         </h2>
                         <Badge variant="outline">{publishedEvents.length} Events</Badge>
                       </div>
                       <div className="w-full sm:w-auto sm:min-w-[200px]">
                         <Combobox
                            items={sortOptions}
                            value={sortOption}
                            onValueChange={setSortOption}
                            placeholder="Sort by..."
                            searchPlaceholder="Search options..."
                            noResultsText="No options found."
                         />
                       </div>
                    </div>

                    {publishedEvents.length > 0 ? (
                        <div className="space-y-6">
                        {publishedEvents.map((event) => (
                           <EventListItem key={event.id} event={event} />
                        ))}
                        </div>
                    ) : (
                        <div className="py-12 text-center rounded-lg border-2 border-dashed">
                        <p className="text-lg font-semibold">No published events</p>
                        <p className="text-muted-foreground">
                            Create and publish an event to see it here.
                        </p>
                        </div>
                    )}
                </div>
                
                <Separator className="my-12"/>

                <div className="mb-8">
                    <div className="mb-6 flex items-center gap-3">
                        {statusIcons.pending}
                        <h2 className="text-2xl font-bold font-headline">
                            Pending Review
                        </h2>
                        <Badge variant="outline">{pendingEvents.length} Events</Badge>
                    </div>
                    {pendingEvents.length > 0 ? (
                        <div className="space-y-6">
                        {pendingEvents.map((event) => (
                            <EventListItem key={event.id} event={event} />
                        ))}
                        </div>
                    ) : (
                        <div className="py-12 text-center rounded-lg border-2 border-dashed">
                        <p className="text-lg font-semibold">No events pending review</p>
                        <p className="text-muted-foreground">
                            Submit an event for review to see it here.
                        </p>
                        </div>
                    )}
                </div>

                <Separator className="my-12"/>
                
                <div className="mb-8">
                    <div className="mb-6 flex items-center gap-3">
                        {statusIcons.denied}
                        <h2 className="text-2xl font-bold font-headline">
                            Denied Events
                        </h2>
                        <Badge variant="outline">{deniedEvents.length} Events</Badge>
                    </div>
                    {deniedEvents.length > 0 ? (
                        <div className="space-y-6">
                        {deniedEvents.map((event) => (
                            <EventListItem key={event.id} event={event} />
                        ))}
                        </div>
                    ) : (
                        <div className="py-12 text-center rounded-lg border-2 border-dashed">
                        <p className="text-lg font-semibold">No denied events</p>
                        <p className="text-muted-foreground">
                            You have no events that require changes.
                        </p>
                        </div>
                    )}
                </div>

                <Separator className="my-12"/>

                <div>
                    <div className="mb-6 flex items-center gap-3">
                        {statusIcons.draft}
                        <h2 className="text-2xl font-bold font-headline">
                            Drafts
                        </h2>
                        <Badge variant="outline">{draftEvents.length} Events</Badge>
                    </div>
                    {draftEvents.length > 0 ? (
                        <div className="space-y-6">
                        {draftEvents.map((event) => (
                            <EventListItem key={event.id} event={event} />
                        ))}
                        </div>
                    ) : (
                        <div className="py-12 text-center rounded-lg border-2 border-dashed">
                        <p className="text-lg font-semibold">No drafts saved</p>
                        <p className="text-muted-foreground">
                            Save an event as a draft to see it here.
                        </p>
                        </div>
                    )}
                </div>

            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
