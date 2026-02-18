# EventBee Portal Documentation

A comprehensive overview of the EventBee platform, its architecture, and its core concepts. This document provides a high-level summary of the system's design and will be updated as new logic and rules are added. For a more detailed, interactive view, please see the `/docs` page within the application.

## 1. Vision & Core Concepts

### Project Vision
EventBee is a hyperlocal event discovery platform designed for students and young professionals. It aims to be the go-to hub for finding and sharing local happenings, from campus workshops to city music festivals. The platform emphasizes ease of use for both event seekers and organizers.

### Core Data Entities
- **User**: Represents an individual on the platform. Stores profile info (name, email, photo), manages authentication, and has a role (`user`, `admin`, `owner`) for permission control.
- **Event**: Represents an event listing. Contains all event details (title, date, location, etc.), is linked to a creator (User), and has a `status` (`pending`, `published`, `draft`, `denied`) to manage the moderation workflow.

## 2. Technical Stack

- **Frontend Framework**: Next.js (React) with the App Router for server-centric rendering and performance.
- **Styling**: Tailwind CSS for utility-first styling, with ShadCN UI for pre-built, accessible components.
- **Backend & Database**: Firebase is used for all backend services.
  - **Authentication**: Manages user sign-up and login (Email/Password, Google).
  - **Firestore**: A NoSQL database for storing all user and event data.
- **Generative AI**: Genkit (with Google's Gemini models) powers AI features like extracting event details from uploaded images.
- **Deployment**: Hosted on Firebase App Hosting for seamless integration and scalability.

## 3. User Flows & Roles

### User Roles & Permissions
- **Guest (Unauthenticated)**: Can view the landing page and public event detail pages.
- **User (Authenticated)**: Can create, edit, and manage their own events.
- **Admin (Authenticated)**: Has all user permissions, plus access to the admin review panel to approve/deny events, manage user roles, and manage global settings.
- **Owner (Authenticated)**: Has all admin permissions, plus access to global application settings.

### Core Flow: User Registration & Login
1.  A new user navigates to the `/signup` page.
2.  The user fills in their details (name, email, password) and clicks "Create Account".
3.  A user account is created in Firebase Authentication, and a corresponding user profile document is created in Firestore with a default `role` of 'user'.
4.  The user is redirected to the `/login` page with a message prompting them to sign in.
5.  On the `/login` page, the user enters their credentials. Upon success, they are granted full access and redirected to the `/dashboard`.
6.  Alternatively, users can sign up or log in using Google, which provides a more seamless, single-step authentication experience.

### Core Flow: Event Creation & Moderation
1.  A user signs up or logs in.
2.  The user navigates to the "Create Event" page and fills out the form.
3.  When saving, if visibility is 'Public', the event `status` is set to 'pending'. If 'Private', the status is 'draft'.
4.  The event is now **immediately visible** on public pages (like the homepage and `/find-events`) with its 'pending' status, but sharing features are disabled.
5.  An `Admin` or `Owner` reviews all 'pending' events in the `/admin` panel to approve them for sharing.
6.  The admin can approve (status -> 'published') or deny (status -> 'denied') the event.
7.  If approved, the `published` status enables the sharing functionality (Email, WhatsApp) on the event's detail page.
8.  If denied, the user can see the feedback on their `/profile` page, edit the event, and resubmit it for review.

## 4. Database & Security Rules

### Firestore Data Structure
- **/users/{userId}**: Stores profile information for each user. Security rules ensure a user can only read and write their own document.
- **/events/{eventId}**: Stores all event documents. These are publicly readable. Write access (create, update, delete) is restricted to the user who created the event.
- **/settings/global**: A special document to hold global application settings, only modifiable by an `Admin` or `Owner`.

### Security Rules Philosophy
- **Public Read, Private Write**: Event data is public for discovery, but all user data and all write operations are authenticated and authorized.
- **Ownership Model**: A user can only modify content they own. This is enforced by comparing `request.auth.uid` with the `userId` field stored inside each resource (e.g., an event document).
- **Denormalization for Speed**: To avoid slow and insecure `get()` calls within security rules, critical data like the event creator's `userId` is denormalized (copied) directly onto the event document itself.

## 5. Sitemap (Primary Pages)

- `/`: Public landing page.
- `/find-events`: Main event discovery page with search and filtering.
- `/events/[id]`: Detail page for a single event.
- `/create-event`: Form for creating or editing an event.
- `/login` & `/signup`: Authentication pages.
- `/dashboard`: Personalized homepage for authenticated users.
- `/profile`: User's personal page showing their created events by status.
- `/admin`: Admin panel for reviewing pending events.
- `/users`: Page for admins to manage user roles.
- `/docs`: The interactive documentation page.
