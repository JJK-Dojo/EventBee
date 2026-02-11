

'use client';

import Header from '@/components/header';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { List, Download } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export const allAppPages = [
  { 
    href: '/admin', 
    title: 'Admin Panel', 
    description: 'Review and approve user-submitted events.',
    fields: ['Event Title', 'Status', 'Organizer', 'Date', 'Location', 'Description', 'Approval/Denial Feedback']
  },
  { 
    href: '/analytics', 
    title: 'Analytics Dashboard', 
    description: 'View insights into event trends and engagement.',
    fields: ['Events by Category Chart', 'Events by Status Chart', 'Top Locations Chart', 'Tag Popularity Chart']
  },
  { 
    href: '/contact-us', 
    title: 'Contact Us', 
    description: 'A page for users to send messages to the support team.',
    fields: ['Name', 'Email', 'Subject', 'Message', 'Submit Button']
  },
  { 
    href: '/create-event', 
    title: 'Create Event', 
    description: 'A form for users to create and submit new events.',
    fields: ['Title', 'Description', 'Date & Time', 'Location (Country, State, District, Pincode)', 'Category', 'Tags', 'Image Upload', 'Optional Links (Social Media)']
  },
  { 
    href: '/dashboard', 
    title: 'User Dashboard', 
    description: 'A landing page for authenticated users.',
    fields: ['User Avatar & Name', 'List of Recent Posts', 'Event Status', 'Post Date']
  },
  {
    href: '/db-view',
    title: 'DB View',
    description: 'A simple page to view the contents of the Firestore database.',
    fields: ['Event ID', 'Title', 'Date', 'Location', 'Status']
  },
  {
    href: '/docs',
    title: 'Docs',
    description: 'Displays application architecture documents like sitemap, user flows, and wireframes.',
    fields: ['Sitemap', 'Information Architecture', 'User Flow Charts', 'Wireframes']
  },
  { 
    href: '/effort-tracker', 
    title: 'Effort Tracker', 
    description: 'A page to record and track development efforts and work sessions.',
    fields: ['Start/Stop Timer', 'Effort Log Table', 'Date Filters', 'Feature Filter', 'CSV/PDF Export']
  },
  { 
    href: '/events/1', 
    title: 'Event Detail Page', 
    description: 'Displays the full details for a single event. (Example link)',
    fields: ['Event Image', 'Title', 'Description', 'Date', 'Time', 'Location', 'Organizer Name', 'Map']
  },
  { 
    href: '/find-events', 
    title: 'Find Events', 
    description: 'Search, filter, and discover all published events.',
    fields: ['Search by Tags/Keywords', 'Category Filter', 'Sort Options', 'Location Filters (State, District)', 'Event Cards Grid']
  },
  { 
    href: '/', 
    title: 'Home (Website Preview)', 
    description: 'The root page, which serves as the public-facing website preview.',
    fields: ['Event Filters', 'Event Card Grid']
  },
  { 
    href: '/login', 
    title: 'Login Page', 
    description: 'Page for users to sign in to their account.',
    fields: ['Sign in with Google', 'Phone Number Input', 'Sign in with Phone Button']
  },
  {
    href: '/mailer',
    title: 'In-App Mailer',
    description: 'An internal email client to compose and log sent emails.',
    fields: ['To, CC, BCC', 'Subject', 'Body', 'Send Button', 'Sent Items List']
  },
  { 
    href: '/portal-qa', 
    title: 'Portal QA', 
    description: 'A page to run automated Playwright and Lighthouse tests via a Cloud Function.',
    fields: ['Run Tests Button', 'Test Reports List']
  },
  { 
    href: '/profile', 
    title: 'User Profile', 
    description: 'Shows a user\'s created events, drafts, and stats.',
    fields: ['User Avatar & Name', 'Total "Bees"', 'Sortable Lists (Published, Pending, Denied, Drafts)', 'Event Stats (Views, Comments, Bees)', 'Edit Button']
  },
  { 
    href: '/responsive-preview', 
    title: 'Responsive Preview', 
    description: 'Preview the app in mobile and desktop views with live functionality.',
    fields: ['Desktop View Button', 'Mobile View Button', 'Interactive Iframe']
  },
  {
    href: '/sent-items',
    title: 'Sent Invites',
    description: 'A log of all event invitations sent by the user via email.',
    fields: ['Event Title', 'Recipient Email', 'Date Sent']
  },
  { 
    href: '/share', 
    title: 'Share Page', 
    description: 'Generates a QR code and link to share the application.',
    fields: ['QR Code', 'Shareable Link']
  },
    { 
    href: '/site-planner', 
    title: 'Site Details Planner', 
    description: 'A spreadsheet-like view for detailing all application pages.',
    fields: ['Page', 'Page Logic', 'Buttons/Links', 'Button Logic', 'Current Use', 'Future Additions', 'Remarks']
  },
  { 
    href: '/signup', 
    title: 'Signup Page', 
    description: 'Page for new users to create an account.',
    fields: ['Sign up with Google', 'First/Last Name', 'Email', 'Phone Number', 'Password', 'Optional Social Links']
  },
  { 
    href: '/site-planner-excel', 
    title: 'Site Planner (Legacy)', 
    description: 'An Excel-like sheet to track development activities.',
    fields: ['Task', 'Assignee', 'Status', 'Due Date']
  },
  { 
    href: '/test-cases', 
    title: 'Test Cases', 
    description: 'A list of test cases for portal functionality with an option to download.',
    fields: ['Feature', 'Test Case', 'Steps', 'Expected Result', 'Status', 'Actions']
  },
  { 
    href: '/test-ui', 
    title: 'UI Showcase', 
    description: 'A utility page for previewing UI components.',
    fields: ['Event Card Preview', 'Event Filters Preview', 'Buttons', 'Inputs', 'Badges']
  },
  { 
    href: '/users', 
    title: 'User Management', 
    description: 'A page for admins to view and manage all users and their permissions.',
    fields: ['User Avatar & Name', 'Email', 'Role (User, Admin, Owner)', 'Edit Permission Button']
  },
  { 
    href: '/user-details', 
    title: 'User Details (Owner)', 
    description: 'A page for the app owner to manage all users, roles, and global settings.',
    fields: ['User List', 'Role Assignment Dropdown', 'Global Access Restriction Toggle']
  },
];

export default function AllPages() {
  const handleDownload = () => {
    const headers = ['Href', 'Title', 'Description', 'Key Fields'];
    const rows = allAppPages.map((page) => {
      const escapedHref = `"${page.href.replace(/"/g, '""')}"`;
      const escapedTitle = `"${page.title.replace(/"/g, '""')}"`;
      const escapedDescription = `"${page.description.replace(/"/g, '""')}"`;
      const escapedFields = `"${(page.fields || []).join('; ').replace(/"/g, '""')}"`;
      return [escapedHref, escapedTitle, escapedDescription, escapedFields].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'application-pages.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-background">
      <Header />
      <main className="flex-1">
        <div className="container mx-auto max-w-3xl px-4 py-8">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2 text-2xl md:text-3xl">
                    <List className="h-8 w-8 text-primary" />
                    Application Pages
                  </CardTitle>
                  <CardDescription>
                    Here is a complete list of all the pages available in your
                    portal, along with their key fields.
                  </CardDescription>
                </div>
                <Button variant="outline" onClick={handleDownload}>
                  <Download className="mr-2 h-4 w-4" />
                  Download as CSV
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <ul className="space-y-4">
                {allAppPages
                  .sort((a, b) => a.title.localeCompare(b.title))
                  .map((page) => (
                    <li key={page.href}>
                      <Link href={page.href}>
                        <div className="block rounded-lg border p-4 transition-all hover:bg-muted hover:shadow-md">
                          <p className="font-bold text-primary group-hover:underline">
                            {page.title}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {page.description}
                          </p>
                          <p className="text-xs font-mono text-muted-foreground/70 mt-1">
                            {page.href}
                          </p>
                          {page.fields && (
                            <div className="mt-3">
                              <h4 className="text-xs font-semibold uppercase text-muted-foreground">
                                Key Fields:
                              </h4>
                              <p className="text-xs text-muted-foreground/80">
                                {page.fields.join(' • ')}
                              </p>
                            </div>
                          )}
                        </div>
                      </Link>
                    </li>
                  ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
