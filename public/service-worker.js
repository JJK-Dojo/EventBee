const CACHE_NAME = 'eventbee-cache-v1';
// Add core files and routes that make up the app shell.
const urlsToCache = [
  '/',
  '/find-events',
  '/create-event',
  '/login',
  '/signup',
  '/offline.html' // A fallback page for when network requests fail
];

// Install event: open cache and add app shell files.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Opened cache');
        // Create a fallback offline page on the fly
        const offlinePage = new Response(`
          <!DOCTYPE html>
          <html lang="en">
          <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>EventBee - Offline</title>
            <style>
              body { font-family: sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background-color: #F5F5F5; color: #333; text-align: center; }
              .container { max-width: 400px; padding: 20px; }
              h1 { color: #29ABE2; }
            </style>
          </head>
          <body>
            <div class="container">
              <h1>You are offline</h1>
              <p>We can't seem to connect to the network right now. Please check your connection and try again.</p>
              <p>Some pages may be available from your cache.</p>
            </div>
          </body>
          </html>
        `, { headers: { 'Content-Type': 'text/html' }});

        cache.put('/offline.html', offlinePage);
        return cache.addAll(urlsToCache);
      })
  );
});

// Activate event: clean up old caches.
self.addEventListener('activate', (event) => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// Fetch event: serve from cache first, then network.
self.addEventListener('fetch', (event) => {
  // We only want to handle navigation requests with our strategy.
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .catch(() => {
          // If network fails, try to get it from the cache.
          return caches.match(event.request)
            .then((response) => {
              // If it's in the cache, serve it.
              // If not, serve the offline fallback page.
              return response || caches.match('/offline.html');
            });
        })
    );
  } else {
    // For non-navigation requests (assets like CSS, JS, images), use a cache-first strategy.
    event.respondWith(
      caches.match(event.request)
        .then((response) => {
          // Cache hit - return response
          if (response) {
            return response;
          }

          // Not in cache - fetch from network, cache it, and return it
          return fetch(event.request).then(
            (response) => {
              // Check if we received a valid response
              if(!response || response.status !== 200 || response.type !== 'basic') {
                return response;
              }

              // IMPORTANT: Clone the response. A response is a stream
              // and because we want the browser to consume the response
              // as well as the cache consuming the response, we need
              // to clone it so we have two streams.
              const responseToCache = response.clone();

              caches.open(CACHE_NAME)
                .then((cache) => {
                  cache.put(event.request, responseToCache);
                });

              return response;
            }
          );
        })
    );
  }
});
