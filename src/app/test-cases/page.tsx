'use client';

import { useState } from 'react';
import Header from '@/components/header';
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
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from '@/components/ui/card';
import { ClipboardCheck, Plus, Trash2, Download, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Combobox } from '@/components/ui/combobox';
import { Badge } from '@/components/ui/badge';

type TestCase = {
  id: number;
  feature: string;
  testCase: string;
  steps: string;
  expectedResult: string;
  status: 'Pass' | 'Fail' | 'Not Tested';
};

const statusOptions = [
  { value: 'Not Tested', label: 'Not Tested' },
  { value: 'Pass', label: 'Pass' },
  { value: 'Fail', label: 'Fail' },
];

const statusBadges: Record<TestCase['status'], React.ReactNode> = {
  'Pass': <Badge variant="secondary" className="bg-green-100 text-green-800">Pass</Badge>,
  'Fail': <Badge variant="destructive">Fail</Badge>,
  'Not Tested': <Badge variant="outline">Not Tested</Badge>,
};

const initialTestCases: TestCase[] = [
    { id: 1, feature: 'User Signup', testCase: 'Successful signup with Email/Password', steps: '1. Go to /signup.\n2. Fill in all required fields.\n3. Click "Create account".', expectedResult: 'User is redirected to /dashboard and a success toast appears.', status: 'Not Tested' },
    { id: 2, feature: 'User Signup', testCase: 'Successful signup with Google', steps: '1. Go to /signup.\n2. Click "Sign up with Google".\n3. Complete Google auth flow.', expectedResult: 'User is redirected to /dashboard.', status: 'Not Tested' },
    { id: 3, feature: 'User Login', testCase: 'Successful login with Email/Password', steps: '1. Go to /login.\n2. Enter valid credentials.\n3. Click "Sign in with Email".', expectedResult: 'User is redirected to /dashboard.', status: 'Not Tested' },
    { id: 4, feature: 'User Login', testCase: 'Failed login with wrong password', steps: '1. Go to /login.\n2. Enter valid email and wrong password.\n3. Click "Sign in with Email".', expectedResult: 'A "Login Failed" toast appears with an error message.', status: 'Not Tested' },
    { id: 5, feature: 'User Logout', testCase: 'Successful logout', steps: '1. Be logged in.\n2. Open user menu.\n3. Click "Log out".', expectedResult: 'User is redirected to the homepage and can no longer access authenticated routes.', status: 'Not Tested' },
    { id: 6, feature: 'Create Event', testCase: 'Submit a new event for review', steps: '1. Go to /create-event.\n2. Fill all required fields.\n3. Select visibility "Public".\n4. Click "Save Event".', expectedResult: 'Event is saved with "pending" status. User is redirected to /find-events. A success toast is shown.', status: 'Not Tested' },
    { id: 7, feature: 'Create Event', testCase: 'Save a new event as a draft', steps: '1. Go to /create-event.\n2. Fill title field.\n3. Select visibility "Private".\n4. Click "Save Event".', expectedResult: 'Event is saved with "draft" status. User is redirected to /profile. A success toast is shown.', status: 'Not Tested' },
    { id: 8, feature: 'Create Event', testCase: 'AI Extraction from image', steps: '1. Go to /create-event.\n2. Upload an event poster image.\n3. Click "AI Extraction".\n4. Review dialog and click Confirm.', expectedResult: 'Form fields (title, description, date, etc.) are populated with data from the image.', status: 'Not Tested' },
    { id: 9, feature: 'Create Event', testCase: 'Pincode/Location search', steps: '1. Go to /create-event.\n2. In Location section, type a pincode or area name in "Area / Pincode" input.', expectedResult: 'A popover appears with location suggestions. Selecting one populates the State and District fields.', status: 'Not Tested' },
    { id: 10, feature: 'Admin Panel', testCase: 'Approve a pending event', steps: '1. Log in as an admin.\n2. Go to /admin.\n3. Find a pending event.\n4. Click "Approve".', expectedResult: 'The event status changes to "published" and it disappears from the review list. A success toast appears.', status: 'Not Tested' },
    { id: 11, feature: 'Admin Panel', testCase: 'Deny a pending event', steps: '1. Log in as an admin.\n2. Go to /admin.\n3. Find a pending event.\n4. Click "Deny".\n5. Enter a feedback reason and confirm.', expectedResult: 'The event status changes to "denied" and it disappears from the review list. A toast appears.', status: 'Not Tested' },
    { id: 12, feature: 'User Profile', testCase: 'View denied event and feedback', steps: '1. Have an event denied by an admin.\n2. Log in as the event creator.\n3. Go to /profile.\n4. Find the event under "Denied Events".', expectedResult: 'The event card is visible with the "denied" status and shows the admin\'s feedback.', status: 'Not Tested' },
    { id: 13, feature: 'User Profile', testCase: 'Edit and resubmit a denied event', steps: '1. On a denied event card in /profile, click the Edit button.\n2. Make changes on the /create-event page.\n3. Set visibility to "Public" and save.', expectedResult: 'The event status becomes "pending" and it moves to the "Pending Review" section of the profile page.', status: 'Not Tested' },
    { id: 14, feature: 'Find Events', testCase: 'Filter events by category', steps: '1. Go to /find-events.\n2. Select a category from the dropdown.\n3. Click "Find Events".', expectedResult: 'Only events matching the selected category are displayed.', status: 'Not Tested' },
    { id: 15, feature: 'Find Events', testCase: 'Search events by keyword', steps: '1. Go to /find-events.\n2. Enter a keyword in the search input.\n3. Click "Find Events".', expectedResult: 'Only events with the keyword in their title, description, or location are displayed.', status: 'Not Tested' },
    { id: 16, feature: 'Share Page', testCase: 'Copy share link', steps: '1. Go to /share.\n2. Click the copy button next to the link.', expectedResult: 'A toast notification "Link Copied!" appears.', status: 'Not Tested' },
];

const emptyTestCase: Omit<TestCase, 'id'> = {
  feature: '',
  testCase: '',
  steps: '',
  expectedResult: '',
  status: 'Not Tested',
};

export default function TestCasesPage() {
  const [testCases, setTestCases] = useState(initialTestCases);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [currentTestCase, setCurrentTestCase] = useState<Omit<TestCase, 'id'> | TestCase>(emptyTestCase);
  const { toast } = useToast();

  const handleOpenDialog = (testCase?: TestCase) => {
    if (testCase) {
      setIsEditMode(true);
      setCurrentTestCase(JSON.parse(JSON.stringify(testCase)));
    } else {
      setIsEditMode(false);
      setCurrentTestCase(emptyTestCase);
    }
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (!currentTestCase.feature || !currentTestCase.testCase) {
        toast({ variant: 'destructive', title: 'Missing Fields', description: 'Feature and Test Case are required.' });
        return;
    }

    if (isEditMode && 'id' in currentTestCase) {
        setTestCases(testCases.map(tc => tc.id === (currentTestCase as TestCase).id ? (currentTestCase as TestCase) : tc));
        toast({ title: 'Test Case Updated!' });
    } else {
        const newId = testCases.length > 0 ? Math.max(...testCases.map(tc => tc.id)) + 1 : 1;
        setTestCases([...testCases, { ...currentTestCase, id: newId }]);
        toast({ title: 'Test Case Added!' });
    }
    setIsDialogOpen(false);
  }

  const handleDelete = (id: number) => {
    setTestCases(testCases.filter(tc => tc.id !== id));
    toast({ variant: 'destructive', title: 'Test Case Deleted' });
  }

  const handleDownload = () => {
    const headers = ['ID', 'Feature', 'Test Case', 'Steps', 'Expected Result', 'Status'];
    const rows = testCases.map(tc => [
        tc.id,
        `"${tc.feature.replace(/"/g, '""')}"`,
        `"${tc.testCase.replace(/"/g, '""')}"`,
        `"${tc.steps.replace(/"/g, '""')}"`,
        `"${tc.expectedResult.replace(/"/g, '""')}"`,
        tc.status
    ].join(','));
    
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'portal-test-cases.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderDialogContent = () => (
    <div className="grid gap-4 py-4 max-h-[70vh] overflow-y-auto pr-4">
        <div className="space-y-2">
            <Label htmlFor="feature">Page / Feature</Label>
            <Input id="feature" value={currentTestCase.feature} onChange={e => setCurrentTestCase({...currentTestCase, feature: e.target.value})} placeholder="e.g., User Login"/>
        </div>
        <div className="space-y-2">
            <Label htmlFor="testCase">Test Case Description</Label>
            <Input id="testCase" value={currentTestCase.testCase} onChange={e => setCurrentTestCase({...currentTestCase, testCase: e.target.value})} placeholder="e.g., Successful login with valid credentials"/>
        </div>
        <div className="space-y-2">
            <Label htmlFor="steps">Steps to Reproduce</Label>
            <Textarea id="steps" value={currentTestCase.steps} onChange={e => setCurrentTestCase({...currentTestCase, steps: e.target.value})} placeholder="1. Go to /login..." rows={5}/>
        </div>
        <div className="space-y-2">
            <Label htmlFor="expectedResult">Expected Result</Label>
            <Textarea id="expectedResult" value={currentTestCase.expectedResult} onChange={e => setCurrentTestCase({...currentTestCase, expectedResult: e.target.value})} placeholder="User is redirected to /dashboard." rows={3}/>
        </div>
        <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <Combobox 
                items={statusOptions}
                value={currentTestCase.status}
                onValueChange={value => setCurrentTestCase({...currentTestCase, status: value as TestCase['status']})}
            />
        </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <Header />
      <main className="flex-1">
        <div className="container mx-auto max-w-7xl px-4 py-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-2xl md:text-3xl">
                <ClipboardCheck className="h-8 w-8 text-primary" />
                Portal Test Cases
              </CardTitle>
              <CardDescription>
                An exhaustive list of test cases for all portal functions. Add,
                edit, or delete as needed.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableCaption>A list of all test cases for the portal.</TableCaption>
                <TableHeader>
                  <TableRow>
                    <TableHead>Feature</TableHead>
                    <TableHead>Test Case</TableHead>
                    <TableHead className="hidden md:table-cell">Steps</TableHead>
                    <TableHead className="hidden lg:table-cell">Expected Result</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {testCases.map((tc) => (
                    <TableRow key={tc.id}>
                      <TableCell className="font-medium">{tc.feature}</TableCell>
                      <TableCell>{tc.testCase}</TableCell>
                      <TableCell className="hidden md:table-cell whitespace-pre-line text-xs">{tc.steps}</TableCell>
                      <TableCell className="hidden lg:table-cell whitespace-pre-line text-xs">{tc.expectedResult}</TableCell>
                      <TableCell>{statusBadges[tc.status]}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(tc)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(tc.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
             <CardFooter className="justify-between border-t pt-6">
                <Button variant="outline" onClick={handleDownload}>
                    <Download className="mr-2 h-4 w-4" />
                    Download as CSV
                </Button>
                <Button onClick={() => handleOpenDialog()}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Test Case
                </Button>
            </CardFooter>
          </Card>
        </div>
      </main>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-2xl">
              <DialogHeader>
                  <DialogTitle>{isEditMode ? 'Edit Test Case' : 'Add New Test Case'}</DialogTitle>
                  <DialogDescription>
                      Fill in the details for the test case below.
                  </DialogDescription>
              </DialogHeader>
              {renderDialogContent()}
              <DialogFooter>
                  <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                  <Button onClick={handleSave}>Save</Button>
              </DialogFooter>
          </DialogContent>
      </Dialog>
    </div>
  );
}
