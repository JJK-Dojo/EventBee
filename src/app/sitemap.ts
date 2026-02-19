import { MetadataRoute } from 'next'
 
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://studio-5253197355.web.app'; // This is your project's permanent URL

  // For now, we'll only include static pages.
  // Dynamic event pages would require access to your event data source here.
  const staticRoutes = [
    '/',
    '/user-dashboard-New',
    '/find-events',
    '/create-event',
    '/profile',
    '/admin',
    '/analytics',
    '/login',
    '/signup',
    '/share',
  ];

  return staticRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: route === '/' ? 1 : 0.8,
  }));
}
