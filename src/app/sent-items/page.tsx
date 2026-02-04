'use client';

import Header from '@/components/header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableCaption } from '@/components/ui/table';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import type { SentEmail } from '@/lib/types';
import { format } from 'date-fns';
import { Mail, LoaderCircle } from 'lucide-react';
import Link from 'next/link';

export default function SentItemsPage() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();

    const sentEmailsQuery = useMemoFirebase(() => {
        if (!firestore || !user) return null;
        return query(collection(firestore, 'users', user.uid, 'sentEmails'), orderBy('sentAt', 'desc'));
    }, [firestore, user]);

    const { data: sentEmails, isLoading: areEmailsLoading, error } = useCollection<SentEmail>(sentEmailsQuery);
    
    const isLoading = isUserLoading || areEmailsLoading;

    return (
        <div className="flex min-h-screen w-full flex-col bg-background">
            <Header />
            <main className="flex-1">
                <div className="container mx-auto max-w-4xl px-4 py-8">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-2xl md:text-3xl">
                                <Mail className="h-8 w-8 text-primary" />
                                Sent Invites
                            </CardTitle>
                            <CardDescription>
                                A log of all event invitations you have sent from the platform.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {isLoading ? (
                                <div className="flex justify-center items-center h-64">
                                    <LoaderCircle className="h-12 w-12 animate-spin text-primary" />
                                </div>
                            ) : error ? (
                                <div className="py-24 text-center text-red-500">
                                    <p>Error loading sent items: {error.message}</p>
                                </div>
                            ) : !sentEmails || sentEmails.length === 0 ? (
                                <div className="py-24 text-center rounded-lg border-2 border-dashed">
                                    <p className="text-lg font-semibold">No Invites Sent</p>
                                    <p className="text-muted-foreground">When you share an event via email, it will be logged here.</p>
                                </div>
                            ) : (
                                <Table>
                                    <TableCaption>A list of event invitations you've sent.</TableCaption>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Event</TableHead>
                                            <TableHead>Recipient</TableHead>
                                            <TableHead className="text-right">Date Sent</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {sentEmails.map((email) => (
                                            <TableRow key={email.id}>
                                                <TableCell className="font-medium">
                                                    <Link href={`/events/${email.eventId}`} className="hover:underline hover:text-primary">
                                                        {email.eventTitle}
                                                    </Link>
                                                </TableCell>
                                                <TableCell>{email.recipientEmail}</TableCell>
                                                <TableCell className="text-right">
                                                    {email.sentAt ? format(email.sentAt, 'PPp') : 'N/A'}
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
