// 인터넷이 되면 항상 최신 파일을 쓰고, 안 되면 저장해 둔 파일로 연다.
// GitHub Pages는 max-age=600을 주므로, 브라우저 HTTP 캐시를 건너뛰도록 cache:'no-cache'로 받는다.
// 환자 기록은 여기가 아니라 localStorage에 있다.
// 같은 github.io 주소의 다른 사이트 캐시를 지우지 않도록 madi-site- 로 시작하는 것만 정리한다.
const CACHE = 'madi-site-2';
const FILES = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('madi-site-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, url = new URL(r.url);
  if (r.method !== 'GET' || url.origin !== location.origin) return;
  const home = new URL('./', self.registration.scope).href;
  const isApp = r.mode === 'navigate';
  const key = isApp ? home : r;
  e.respondWith((isApp ? fetch(home, { cache: 'no-cache' }) : fetch(r, { cache: 'no-cache' })).then(res => {
    if (res.ok && (isApp || FILES.some(f => new URL(f, home).href === url.href))) {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy)));
    }
    return res;
  }).catch(async () => (await caches.match(key)) || (await caches.match(home)) || Response.error()));
});
