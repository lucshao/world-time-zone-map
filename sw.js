/* 世界時區地圖 service worker：network-first，有網路一定拿最新版；
   語音 mp3 不攔截、不快取（Range seek 播放，iOS 首字完整）。 */
var CACHE = 'world-time-zone-map-shell-v1';
var SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/app-icon-180.png',
  './assets/app-icon-192.png',
  './assets/app-icon-512.png'
];
self.addEventListener('install', function(event){
  event.waitUntil(caches.open(CACHE).then(function(cache){
    return cache.addAll(SHELL);
  }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener('activate', function(event){
  event.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.map(function(key){
      if (key !== CACHE) return caches.delete(key);
    }));
  }).then(function(){ return self.clients.claim(); }));
});
self.addEventListener('fetch', function(event){
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (req.headers.get('range')) return;
  if (/\.mp3$/i.test(url.pathname)) return;
  event.respondWith(
    fetch(req).then(function(res){
      if (res && res.status === 200 && res.type === 'basic') {
        var copy = res.clone();
        caches.open(CACHE).then(function(cache){ cache.put(req, copy); });
      }
      return res;
    }).catch(function(){
      return caches.match(req, { ignoreSearch: true }).then(function(hit){
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      });
    })
  );
});
