const VERSION = '2026-07-02-v1';
const CACHE_NAME = 'wellness-' + VERSION;

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE_NAME).then(function(cache){
      return cache.addAll([
        '/wellness-dashboard/',
        '/wellness-dashboard/index.html'
      ]);
    }).then(function(){
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(
        keys.filter(function(k){ return k !== CACHE_NAME; })
            .map(function(k){ return caches.delete(k); })
      );
    }).then(function(){
      return self.clients.claim();
    }).then(function(){
      return self.clients.matchAll({type:'window'}).then(function(clients){
        clients.forEach(function(client){
          client.postMessage({type:'SW_UPDATED',version:VERSION});
        });
      });
    })
  );
});

// Network first — her zaman güncel kodu çek
self.addEventListener('fetch', function(e){
  if(e.request.method !== 'GET') return;
  var url = e.request.url;
  if(url.includes('api.anthropic')||url.includes('workers.dev')||url.includes('api.github')||url.includes('cdnjs')) return;

  e.respondWith(
    fetch(e.request).then(function(response){
      if(response && response.status === 200){
        var clone = response.clone();
        caches.open(CACHE_NAME).then(function(cache){ cache.put(e.request, clone); });
      }
      return response;
    }).catch(function(){
      return caches.match(e.request).then(function(cached){
        return cached || caches.match('/wellness-dashboard/');
      });
    })
  );
});

self.addEventListener('message', function(e){
  if(e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});
