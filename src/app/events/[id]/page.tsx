'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { format } from 'date-fns';
import {
  CalendarDays,
  MapPin,
  Navigation,
  Clock,
  LoaderCircle,
  MessageSquare,
  Edit,
  Mail,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import Header from '@/components/header';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Event } from '@/lib/types';
import {
  useDoc,
  useFirestore,
  useMemoFirebase,
  useUser,
  errorEmitter,
  FirestorePermissionError,
} from '@/firebase';
import {
  doc,
  collection,
  addDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export default function EventDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const firestore = useFirestore();
  const { toast } = useToast();
  const { user } = useUser();

  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);
  const [recipient, setRecipient] = useState('');

  const [isEmailShareDialogOpen, setIsEmailShareDialogOpen] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState('');

  const eventDocRef = useMemoFirebase(() => {
    if (!firestore || !id) return null;
    return doc(firestore, 'events', id);
  }, [firestore, id]);

  const { data: event, isLoading } = useDoc<Event>(eventDocRef);

  const isOwner = user && event && user.uid === event.organizer.id;

  useEffect(() => {
    if (isEmailShareDialogOpen && user?.email) {
      setRecipientEmail(user.email);
    }
  }, [user, isEmailShareDialogOpen]);

  const handleShareClick = () => {
    if (!event) return;
    setRecipient(''); // Clear previous recipient
    setIsShareDialogOpen(true);
  };

  const handleConfirmEmailShare = () => {
    if (!event || !user || !user.email || !firestore || !recipientEmail) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description:
          'Could not send the invite. Please ensure you are logged in and have provided a valid email.',
      });
      return;
    }

    const sentEmailsRef = collection(firestore, 'users', user.uid, 'sentEmails');

    const newEmailPayload = {
      eventId: event.id,
      eventTitle: event.title,
      recipientEmail: recipientEmail,
      sentAt: serverTimestamp(),
      senderId: user.uid,
      senderEmail: user.email,
    };

    addDoc(sentEmailsRef, newEmailPayload)
      .then(() => {
        toast({
          title: 'Invite Sent!',
          description: `An invitation for "${event.title}" has been logged for ${recipientEmail}.`,
        });
        // This does not actually send an email, only logs the intent.
      })
      .catch((serverError) => {
        const contextualError = new FirestorePermissionError({
          path: sentEmailsRef.path,
          operation: 'create',
          requestResourceData: newEmailPayload,
        });
        errorEmitter.emit('permission-error', contextualError);
      });

    setIsEmailShareDialogOpen(false);
    setRecipientEmail(''); // Reset for next time
  };

  const handleConfirmShare = () => {
    if (!event || !recipient) return;

    const text = `
Check out this event: *${event.title}*

*Date*: ${event.date ? format(event.date, 'PPPP p') : 'TBA'}
*Location*: ${event.location}

View more details here: ${window.location.href}
    `.trim();

    // Basic phone number cleaning
    const phone = recipient.replace(/[^0-9]/g, '');
    if (!phone) {
      toast({
        variant: 'destructive',
        title: 'Invalid Phone Number',
        description: 'Please enter a valid phone number.',
      });
      return;
    }
    const whatsappLink = `https://api.whatsapp.com/send?phone=${phone}&text=${encodeURIComponent(
      text
    )}`;
    const newTab = window.open(whatsappLink, '_blank');
    if (newTab) {
      newTab.focus();
      toast({
        title: 'Opening WhatsApp',
        description: 'A new tab will open to share the event details.',
      });
    } else {
      toast({
        variant: 'destructive',
        title: 'Popup Blocked',
        description: 'Please allow popups for this site to share via WhatsApp.',
      });
    }

    setIsShareDialogOpen(false);
    setRecipient('');
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-background">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <LoaderCircle className="h-12 w-12 animate-spin text-primary" />
        </main>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="flex min-h-screen w-full flex-col bg-background">
        <Header />
        <main className="flex-1">
          <div className="container mx-auto px-4 py-8 text-center">
            <p>Event not found.</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <Header />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <div className="flex items-start justify-between gap-4 mb-4">
                <h1 className="font-headline text-3xl font-bold tracking-tight md:text-4xl">
                  {event.title}
                </h1>
                {isOwner && (
                  <Link href={`/create-event?edit=${event.id}`} passHref>
                    <Button variant="outline">
                      <Edit className="mr-2 h-4 w-4" />
                      Edit Event
                    </Button>
                  </Link>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>
                  <Dialog>
                    <DialogContent className="max-w-4xl p-0">
                      <div className="relative h-[80vh] w-full">
                        <Image
                          src={event.imageUrl}
                          alt={event.title}
                          fill
                          className="object-contain"
                        />
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
                <div>
                  <p className="text-lg text-muted-foreground">
                    {event.description}
                  </p>
                </div>
              </div>
            </div>
            <div className="space-y-6">
              <Card>
                <CardContent className="p-6">
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2 text-sm">
                    <div className="space-y-4">
                      <div className="flex items-start">
                        <CalendarDays className="mr-3 mt-1 h-5 w-5 flex-shrink-0 text-primary" />
                        <div>
                          <p className="font-semibold">Date</p>
                          <p className="text-muted-foreground">
                            {event.date &&
                              format(event.date, 'EEEE, MMMM d, yyyy')}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start">
                        <Clock className="mr-3 mt-1 h-5 w-5 flex-shrink-0 text-primary" />
                        <div>
                          <p className="font-semibold">Time</p>
                          <p className="text-muted-foreground">
                            {event.date && format(event.date, 'h:mm a')}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start">
                        <MapPin className="mr-3 mt-1 h-5 w-5 flex-shrink-0 text-primary" />
                        <div>
                          <p className="font-semibold">Location</p>
                          <p className="text-muted-foreground">
                            {event.location}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div className="aspect-video w-full">
                        <div className="flex h-full w-full items-center justify-center rounded-lg bg-muted text-muted-foreground">
                          Map Placeholder
                        </div>
                      </div>
                      <Button size="lg" className="w-full">
                        <Navigation className="mr-2 h-5 w-5" />
                        Get Directions
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {event.status === 'published' ? (
                <div className="grid grid-cols-1 gap-2">
                  <Button
                    size="lg"
                    className="w-full"
                    variant="outline"
                    onClick={() => setIsEmailShareDialogOpen(true)}
                  >
                    <Mail className="mr-2 h-5 w-5" />
                    Share on Email
                  </Button>
                  <Button
                    size="lg"
                    className="w-full"
                    variant="outline"
                    onClick={handleShareClick}
                  >
                    <MessageSquare className="mr-2 h-5 w-5" />
                    Share on WhatsApp
                  </Button>
                </div>
              ) : (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Sharing is Pending Approval</AlertTitle>
                  <AlertDescription>
                    This event is live and visible, but sharing features will be enabled once an admin approves it.
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </div>
        </div>
      </main>

      <Dialog open={isShareDialogOpen} onOpenChange={setIsShareDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share via WhatsApp</DialogTitle>
            <DialogDescription>
              Enter the phone number you want to send this event to.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="recipient">Phone Number</Label>
              <Input
                id="recipient"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder={'+919876543210'}
                type={'tel'}
              />
              <p className="text-xs text-muted-foreground mt-2">
                Include the country code (e.g., +91 for India).
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsShareDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleConfirmShare}>Send</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={isEmailShareDialogOpen}
        onOpenChange={setIsEmailShareDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share Event via Email</DialogTitle>
            <DialogDescription>
              Enter the recipient's email address below. A record of this will be
              saved to your "Sent Invites" page.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="recipient-email">Recipient's Email</Label>
              <Input
                id="recipient-email"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                placeholder="name@example.com"
                type={'email'}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsEmailShareDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleConfirmEmailShare}>Send Invite</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
