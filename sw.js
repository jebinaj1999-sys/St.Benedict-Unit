const CACHE_NAME = 'st-benedict-cache-v1';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './icon.png'
];

// ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുമ്പോൾ തന്നെ പ്രധാന ഫയലുകൾ ഫോണിൽ സേവ് ചെയ്യുന്നു
self.addEventListener('install', function(event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
});

// പഴയ കാഷുകൾ ഉണ്ടെങ്കിൽ നീക്കം ചെയ്യുന്നു
self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(key) {
          return key !== CACHE_NAME;
        }).map(function(key) {
          return caches.delete(key);
        })
      );
    }).then(function() {
      return self.clients.claim();
    })
  );
});

// നെറ്റ് ഉണ്ടെങ്കിൽ പുതിയത് എടുക്കും, ഇല്ലെങ്കിൽ ഫോണിൽ സേവ് ചെയ്തത് തുറക്കും
self.addEventListener('fetch', function(event) {
  // Google Apps Script API കോളുകൾ കാഷ് ചെയ്യാതെ നേരിട്ട് വിടുന്നു (അത് index.html-ലെ localStorage കൈകാര്യം ചെയ്യും)
  if (event.request.url.includes('script.google.com') || event.request.method !== 'GET') {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then(function(networkResponse) {
        if (networkResponse && networkResponse.status === 200) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then(function(cache) {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(function() {
        return caches.match(event.request).then(function(cachedResponse) {
          if (cachedResponse) {
            return cachedResponse;
          }
          // നെറ്റ് ഇല്ലാത്തപ്പോൾ ഏത് പേജ് തുറന്നാലും index.html കാണിക്കുന്നു
          return caches.match('./index.html');
        });
      })
  );
});
