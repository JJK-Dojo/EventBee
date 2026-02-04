
'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/header';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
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
  DialogDescription,
} from '@/components/ui/dialog';
import { Send, Mail, LoaderCircle, Inbox, AlertCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  useUser,
  useFirestore,
  useCollection,
  useMemoFirebase,
} from '@/firebase';
import {
  collection,
  addDoc,
  serverTimestamp,
  query,
  orderBy,
} from 'firebase/firestore';
import type { MailerEmail } from '@/lib/types';
import { format } from 'date-fns';
import { Alert, AlertTitle } from '@/components/ui/alert';

function ComposeEmail() {
  const { toast } = useToast();
  const { user } = useUser();
  const firestore = useFirestore();
  const [isSending, setIsSending] = useState(false);

  const [to, setTo] = useState('');
  const [cc, setCc] = useState('');
  const [bcc, setBcc] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  useEffect(() => {
    setBcc('jjkalexaskill@gmail.com');
  }, []);

  const handleSend = async () => {
    if (!user || !firestore) {
      toast({
        variant: 'destructive',
        title: 'Not logged in',
        description: 'You must be logged in to send an email.',
      });
      return;
    }
    if (!to || !subject || !body) {
      toast({
        variant: 'destructive',
        title: 'Missing fields',
        description: 'Please fill in To, Subject, and Body fields.',
      });
      return;
    }

    setIsSending(true);

    const emailPayload = {
      senderId: user.uid,
      senderEmail: user.email,
      recipientEmail: to,
      cc: cc,
      bcc: bcc,
      subject: subject,
      body: body,
      sentAt: serverTimestamp(),
    };
    
    const emailsCollectionRef = collection(firestore, 'users', user.uid, 'emails');

    try {
      await addDoc(emailsCollectionRef, emailPayload);
      toast({
        title: 'Email Logged!',
        description: 'A copy of your email has been saved to your account.',
      });
      // Reset form
      setTo('');
      setCc('');
      setSubject('');
      setBody('');
    } catch (error) {
      console.error('Error logging email:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not log your email. Please try again.',
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-6">
       <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>This is an email simulation.</AlertTitle>
        <AlertDescription>
          Emails composed here are saved to your "Sent" tab but are not delivered to a real inbox.
        </AlertDescription>
      </Alert>
      <div className="space-y-2">
        <Label htmlFor="to">To</Label>
        <Input id="to" placeholder="recipient@example.com" value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="cc">Cc</Label>
        <Input id="cc" placeholder="carbon.copy@example.com" value={cc} onChange={(e) => setCc(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="bcc">Bcc</Label>
        <Input id="bcc" placeholder="blind.copy@example.com" value={bcc} onChange={(e) => setBcc(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="subject">Subject</Label>
        <Input id="subject" placeholder="Your subject line" value={subject} onChange={(e) => setSubject(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="body">Body</Label>
        <Textarea id="body" rows={10} placeholder="Compose your email..." value={body} onChange={(e) => setBody(e.target.value)} />
      </div>
      <Button onClick={handleSend} disabled={isSending}>
        {isSending ? (
          <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <Send className="mr-2 h-4 w-4" />
        )}
        Send Email
      </Button>
    </div>
  );
}

function SentEmailsList() {
  const { user } = useUser();
  const firestore = useFirestore();
  const [selectedEmail, setSelectedEmail] = useState<MailerEmail | null>(null);

  const sentEmailsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'users', user.uid, 'emails'),
      orderBy('sentAt', 'desc')
    );
  }, [firestore, user]);

  const { data: sentEmails, isLoading, error } = useCollection<MailerEmail>(sentEmailsQuery);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoaderCircle className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return <div className="text-destructive">Error: {error.message}</div>;
  }

  if (!sentEmails || sentEmails.length === 0) {
    return (
      <div className="py-24 text-center rounded-lg border-2 border-dashed">
        <Inbox className="mx-auto h-12 w-12 text-muted-foreground" />
        <h3 className="mt-4 text-lg font-semibold">No Sent Emails</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Emails you send from the "Compose" tab will appear here.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="border rounded-md">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[250px]">To</TableHead>
              <TableHead>Subject</TableHead>
              <TableHead className="text-right">Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sentEmails.map((email) => (
              <TableRow
                key={email.id}
                onClick={() => setSelectedEmail(email)}
                className="cursor-pointer"
              >
                <TableCell className="font-medium">{email.recipientEmail}</TableCell>
                <TableCell>{email.subject}</TableCell>
                <TableCell className="text-right">
                  {email.sentAt ? format(email.sentAt, 'PPp') : '...'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!selectedEmail} onOpenChange={(open) => !open && setSelectedEmail(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{selectedEmail?.subject}</DialogTitle>
            <DialogDescription>
              To: {selectedEmail?.recipientEmail} | Sent on {selectedEmail?.sentAt ? format(selectedEmail.sentAt, 'PPp') : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 prose prose-sm max-w-none whitespace-pre-wrap rounded-md border p-4 bg-muted/50 h-96 overflow-y-auto">
            {selectedEmail?.body}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function MailerPage() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <Header />
      <main className="flex-1">
        <div className="container mx-auto max-w-4xl px-4 py-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-2xl md:text-3xl">
                <Mail className="h-8 w-8 text-primary" />
                In-App Mailer
              </CardTitle>
              <CardDescription>
                Compose and review copies of sent emails directly within the
                application.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="compose">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="compose">Compose</TabsTrigger>
                  <TabsTrigger value="sent">Sent</TabsTrigger>
                </TabsList>
                <TabsContent value="compose" className="pt-6">
                  <ComposeEmail />
                </TabsContent>
                <TabsContent value="sent" className="pt-6">
                  <SentEmailsList />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
