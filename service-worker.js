// Chess Club Ultimate - Service Worker
const CACHE_NAME = 'chess-club-ultimate-v1.0.0';
const STATIC_CACHE = 'chess-club-static-v1';
const DYNAMIC_CACHE = 'chess-club-dynamic-v1';

// Assets to cache immediately
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './service-worker.js'
];

// Install event - cache static assets
self.addEventListener('install', event => {
  console.log('🔧 Service Worker: Installing...');
  
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(cache => {
        console.log('📦 Service Worker: Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => {
        console.log('✅ Service Worker: Static assets cached');
        return self.skipWaiting();
      })
      .catch(error => {
        console.error('❌ Service Worker: Failed to cache static assets:', error);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', event => {
  console.log('🔄 Service Worker: Activating...');
  
  event.waitUntil(
    caches.keys()
      .then(cacheNames => {
        return Promise.all(
          cacheNames.map(cacheName => {
            // Delete old caches
            if (cacheName !== STATIC_CACHE && cacheName !== DYNAMIC_CACHE) {
              console.log('🗑️ Service Worker: Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('✅ Service Worker: Activated');
        return self.clients.claim();
      })
  );
});

// Fetch event - serve from cache with network fallback
self.addEventListener('fetch', event => {
  // Skip non-GET requests
  if (event.request.method !== 'GET') {
    return;
  }

  // Skip external requests
  if (!event.request.url.startsWith(self.location.origin)) {
    return;
  }

  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Return cached version if available
        if (response) {
          console.log('📦 Service Worker: Serving from cache:', event.request.url);
          return response;
        }

        // Otherwise fetch from network
        console.log('🌐 Service Worker: Fetching from network:', event.request.url);
        return fetch(event.request)
          .then(response => {
            // Check if valid response
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }

            // Clone response for caching
            const responseToCache = response.clone();

            // Add to dynamic cache
            caches.open(DYNAMIC_CACHE)
              .then(cache => {
                cache.put(event.request, responseToCache);
              });

            return response;
          })
          .catch(error => {
            console.error('❌ Service Worker: Fetch failed:', error);
            
            // Return offline page for navigation requests
            if (event.request.mode === 'navigate') {
              return caches.match('./index.html');
            }
            
            // For other requests, try to return cached version
            return caches.match(event.request);
          });
      })
  );
});

// Background sync for offline actions
self.addEventListener('sync', event => {
  console.log('🔄 Service Worker: Background sync:', event.tag);
  
  if (event.tag === 'background-sync-game-data') {
    event.waitUntil(
      // Sync game data when back online
      syncGameData()
    );
  }
});

// Push notification handling
self.addEventListener('push', event => {
  console.log('📨 Service Worker: Push received');
  
  const options = {
    body: event.data ? event.data.text() : 'Time for a new chess game!',
    icon: './index.html',
    badge: './index.html',
    vibrate: [200, 100, 200],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: '2'
    },
    actions: [
      {
        action: 'explore',
        title: 'Play Now',
        icon: './index.html'
      },
      {
        action: 'close',
        title: 'Close',
        icon: './index.html'
      }
    ]
  };

  event.waitUntil(
    self.registration.showNotification('Chess Club', options)
  );
});

// Notification click handling
self.addEventListener('notificationclick', event => {
  console.log('🔔 Service Worker: Notification clicked');
  
  event.notification.close();

  if (event.action === 'explore') {
    event.waitUntil(
      clients.openWindow('./index.html')
    );
  }
});

// Message handling for communication with main thread
self.addEventListener('message', event => {
  console.log('💬 Service Worker: Message received:', event.data);
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'GET_VERSION') {
    event.ports[0].postMessage({ version: CACHE_NAME });
  }
});

// Helper function to sync game data
async function syncGameData() {
  try {
    // This would sync any pending game data when back online
    console.log('🔄 Service Worker: Syncing game data...');
    
    // Example: Sync achievements, statistics, etc.
    const gameData = await caches.match('./index.html');
    if (gameData) {
      console.log('✅ Service Worker: Game data synced');
    }
    
  } catch (error) {
    console.error('❌ Service Worker: Failed to sync game data:', error);
  }
}

// Error handling
self.addEventListener('error', event => {
  console.error('❌ Service Worker: Global error:', event.error);
});

self.addEventListener('unhandledrejection', event => {
  console.error('❌ Service Worker: Unhandled promise rejection:', event.reason);
});

// Periodic background sync (if supported)
if ('periodicSync' in self.registration) {
  self.addEventListener('periodicsync', event => {
    console.log('⏰ Service Worker: Periodic sync:', event.tag);
    
    if (event.tag === 'daily-challenge') {
      event.waitUntil(
        // Update daily challenge or perform periodic tasks
        console.log('🔄 Service Worker: Daily challenge update')
      );
    }
  });
}

console.log('🚀 Service Worker: Chess Club Ultimate service worker loaded');