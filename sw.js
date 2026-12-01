const CACHE_NAME = 'checkpoint-shell-v2';

self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(['./', './icon-512.png']).catch(function() {});
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(k) { return k !== CACHE_NAME; }).map(function(k) { return caches.delete(k); })
      );
    }).then(function() {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function(event) {
  var req = event.request;
  var url = req.url || '';

  // Dejar libres todas las peticiones de Firebase, Firestore, Storage, IGDB y Apps Script
  var esNavegacion = req.mode === 'navigate';
  var esIconoLocal = req.method === 'GET' && url.indexOf('/CheckPoint-FIN/icon-512.png') !== -1;
  if (!esNavegacion && !esIconoLocal) return;

  var cacheKey = esNavegacion ? './' : './icon-512.png';

  event.respondWith(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.match(cacheKey).then(function(cached) {
        var redPromise = fetch(req).then(function(networkRes) {
          if (networkRes && networkRes.ok) {
            cache.put(cacheKey, networkRes.clone());
          }
          return networkRes;
        }).catch(function() {
          return cached || new Response('Sin conexión a internet. Comprueba tu red e inténtalo de nuevo.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
        });

        // Responde al instante desde caché (evita la barra azul) y actualiza en segundo plano
        return cached || redPromise;
      });
    })
  );
});
