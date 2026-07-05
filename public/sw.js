var CACHE_NAME = 'anabah-cache-v1';
var urlsToCache = [
    '/',
    '/index.html',
    '/booking.html',
    '/rooms.html',
    '/complaints.html',
    '/style.css',
    '/manifest.json'
];

// Install Service Worker
self.addEventListener('install', function(event) {
    event.waitUntil(
        caches.open(CACHE_NAME)
        .then(function(cache) {
            console.log('✅ Cache opened');
            return cache.addAll(urlsToCache);
        })
    );
});

// Fetch From Cache When Offline
self.addEventListener('fetch', function(event) {
    event.respondWith(
        caches.match(event.request)
        .then(function(response) {
            if (response) {
                return response;
            }
            return fetch(event.request)
            .then(function(response) {
                if (!response || response.status !== 200) {
                    return response;
                }
                var responseToCache = response.clone();
                caches.open(CACHE_NAME)
                .then(function(cache) {
                    cache.put(event.request, responseToCache);
                });
                return response;
            })
            .catch(function() {
                return caches.match('/index.html');
            });
        })
    );
});

// Update Cache
self.addEventListener('activate', function(event) {
    event.waitUntil(
        caches.keys().then(function(cacheNames) {
            return Promise.all(
                cacheNames.filter(function(cacheName) {
                    return cacheName !== CACHE_NAME;
                }).map(function(cacheName) {
                    return caches.delete(cacheName);
                })
            );
        })
    );
});