'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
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
  CheckCircle,
  XCircle,
  AlertCircle,
  Link as LinkIcon,
  Tag,
  User,
  List,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import Header from '@/components/header';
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
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Event, UserProfile } from '@/lib/types';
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
  updateDoc,
} from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import LinkPreviewCard from '@/components/LinkPreviewCard';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';


function DenyEventDialog({ eventTitle, onDeny }: { eventTitle: string; onDeny: (feedback: string) => void }) {
  const [feedback, setFeedback] = useState('');
  
  const handleDeny = () => {
    onDeny(feedback);
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="destructive" size="lg" className="w-full">
          <XCircle className="mr-2 h-5 w-5" />
          Deny
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Deny Event: {eventTitle}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="feedback">Feedback for Denial</Label>
            <Textarea
              id="feedback"
              placeholder="Provide a reason for denying this event..."
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button variant="destructive" onClick={handleDeny} disabled={!feedback}>
              Confirm Denial
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function EventDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const searchParams = useSearchParams();
  const firestore = useFirestore();
  const { toast } = useToast();
  const { user: currentUser, isUserLoading } = useUser();

  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);
  const [recipient, setRecipient] = useState('');
  const [isEmailShareDialogOpen, setIsEmailShareDialogOpen] = useState(false);
  const [recipientEmail, setRecipientEmail] = useState('');
  
  const isReviewMode = searchParams.get('review') === 'true';

  const eventDocRef = useMemoFirebase(() => {
    if (!firestore || !id) return null;
    return doc(firestore, 'events', id);
  }, [firestore, id]);

  const { data: event, isLoading: isEventLoading } = useDoc<Event>(eventDocRef);

  const currentUserProfileRef = useMemoFirebase(() => {
      if (!firestore || !currentUser) return null;
      return doc(firestore, 'users', currentUser.uid);
  }, [firestore, currentUser]);
  const { data: currentUserProfile, isLoading: isProfileLoading } = useDoc<UserProfile>(currentUserProfileRef);

  const isPrivilegedUser = currentUserProfile?.role === 'admin' || currentUserProfile?.role === 'owner';
  const showReviewActions = isReviewMode && isPrivilegedUser && event?.status === 'pending';

  const isOwner = currentUser && event && currentUser.uid === event.organizer.id;

  useEffect(() => {
    if (isEmailShareDialogOpen && currentUser?.email) {
      setRecipientEmail(currentUser.email);
    }
  }, [currentUser, isEmailShareDialogOpen]);

  const handleApprove = () => {
    if (!event || !firestore) return;

    const eventDocRef = doc(firestore, 'events', event.id);
    const updateData = { status: 'published' };

    updateDoc(eventDocRef, updateData)
      .then(() => {
          toast({ title: "Event Approved", description: `"${event.title}" has been published.` });
          router.push('/admin');
      })
      .catch((serverError) => {
          const permissionError = new FirestorePermissionError({
              path: eventDocRef.path,
              operation: 'update',
              requestResourceData: updateData,
          });
          errorEmitter.emit('permission-error', permissionError);
      });
  };

  const handleDeny = (feedback: string) => {
      if (!event || !firestore) return;

      const eventDocRef = doc(firestore, 'events', event.id);
      const updateData = { status: 'denied', feedback };

      updateDoc(eventDocRef, updateData)
          .then(() => {
              toast({ variant: "destructive", title: "Event Denied", description: `"${event.title}" has been denied.` });
              router.push('/admin');
          })
          .catch((serverError) => {
              const permissionError = new FirestorePermissionError({
                  path: eventDocRef.path,
                  operation: 'update',
                  requestResourceData: updateData,
              });
              errorEmitter.emit('permission-error', permissionError);
          });
  };


  const handleShareClick = () => {
    if (!event) return;
    setRecipient(''); // Clear previous recipient
    setIsShareDialogOpen(true);
  };

  const handleConfirmEmailShare = () => {
    if (!event || !currentUser || !currentUser.email || !firestore || !recipientEmail) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description:
          'Could not send the invite. Please ensure you are logged in and have provided a valid email.',
      });
      return;
    }

    const sentEmailsRef = collection(firestore, 'users', currentUser.uid, 'sentEmails');

    const newEmailPayload = {
      eventId: event.id,
      eventTitle: event.title,
      recipientEmail: recipientEmail,
      sentAt: serverTimestamp(),
      senderId: currentUser.uid,
      senderEmail: currentUser.email,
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

  if (isEventLoading || isUserLoading || isProfileLoading) {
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

  const images = event.imageUrls?.length ? event.imageUrls : [event.imageUrl];
  const optionalLinksArray = event.optionalLinks ? Object.entries(event.optionalLinks).filter(([, url]) => url) : [];

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <Header />
      <main className="flex-1">
        <div className="container mx-auto px-4 py-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-8">
              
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

              {images.length > 0 && (
                <Carousel className="w-full">
                  <CarouselContent>
                    {images.map((imgUrl, index) => (
                      <CarouselItem key={index}>
                        <div className="relative aspect-video">
                          <Image src={imgUrl} alt={`${event.title} image ${index + 1}`} fill className="object-cover rounded-lg border" />
                        </div>
                      </CarouselItem>
                    ))}
                  </CarouselContent>
                  {images.length > 1 && <>
                    <CarouselPrevious className="left-4" />
                    <CarouselNext className="right-4" />
                  </>}
                </Carousel>
              )}
              
              <Card>
                <CardHeader>
                    <CardTitle>About this event</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-lg text-muted-foreground">
                        {event.description}
                    </p>
                </CardContent>
              </Card>

              {event.tags && event.tags.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Tag className="h-5 w-5 text-primary" />Tags</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-2">
                       {event.tags.map(tag => <Badge key={tag} variant="secondary">{tag}</Badge>)}
                    </CardContent>
                </Card>
              )}
               
               {optionalLinksArray.length > 0 && (
                  <Card>
                    <CardHeader>
                       <CardTitle className="flex items-center gap-2"><LinkIcon className="h-5 w-5 text-primary"/>Links & Socials</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {optionalLinksArray.map(([key, url]) => (
                        <LinkPreviewCard key={key} url={url} />
                      ))}
                    </CardContent>
                  </Card>
                )}

                 <Card>
                    <CardHeader>
                       <CardTitle className="flex items-center gap-2"><MapPin className="h-5 w-5 text-primary"/>Location & Directions</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                       <div className="aspect-video w-full">
                        <div className="flex h-full w-full items-center justify-center rounded-lg bg-muted text-muted-foreground">
                          Map Placeholder
                        </div>
                      </div>
                      <Button size="lg" className="w-full">
                        <Navigation className="mr-2 h-5 w-5" />
                        Get Directions
                      </Button>
                    </CardContent>
                </Card>

            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                    <CardTitle>Event Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-start">
                        <CalendarDays className="mr-3 mt-1 h-5 w-5 flex-shrink-0 text-primary" />
                        <div>
                          <p className="font-semibold">Date</p>
                          <p className="text-muted-foreground">
                            {event.date && format(event.date, 'EEEE, MMMM d, yyyy')}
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
                         <List className="mr-3 mt-1 h-5 w-5 flex-shrink-0 text-primary" />
                        <div>
                          <p className="font-semibold">Category</p>
                          <p className="text-muted-foreground">{event.category}</p>
                        </div>
                      </div>
                      <div className="flex items-start">
                         <User className="mr-3 mt-1 h-5 w-5 flex-shrink-0 text-primary" />
                        <div>
                          <p className="font-semibold">Organizer</p>
                          <div className="flex items-center gap-2 mt-1">
                                <Avatar className="h-6 w-6">
                                    <AvatarImage src={event.organizer.avatarUrl} />
                                    <AvatarFallback>{event.organizer.name.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <p className="text-sm text-muted-foreground">{event.organizer.name}</p>
                          </div>
                        </div>
                      </div>
                </CardContent>
              </Card>

              {showReviewActions ? (
                <Card>
                    <CardHeader>
                        <CardTitle>Admin Actions</CardTitle>
                        <CardDescription>This event is pending your review.</CardDescription>
                    </CardHeader>
                    <CardContent className="grid grid-cols-2 gap-4">
                        <Button size="lg" className="w-full" onClick={handleApprove}>
                            <CheckCircle className="mr-2 h-5 w-5" />
                            Approve
                        </Button>
                        <DenyEventDialog eventTitle={event.title} onDeny={handleDeny} />
                    </CardContent>
                </Card>
              ) : event.status === 'published' ? (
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
              ) : event.status === 'pending' ? (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Sharing is Pending Approval</AlertTitle>
                  <AlertDescription>
                    This event is live and visible, but sharing features will be enabled once an admin approves it.
                  </AlertDescription>
                </Alert>
              ) : null}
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
