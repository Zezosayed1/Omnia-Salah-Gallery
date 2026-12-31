const CACHE_NAME = 'gallery-omnia-salah-offline-v1';

self.addEventListener('install', event => {
    self.skipWaiting();
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => cache.addAll(['./', './index.html']))
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);

    // استثناء Firebase عشان المزامنة تفضل لحظية وحقيقية دائماً
    if (url.hostname.includes('firebaseio.com') || url.hostname.includes('firebasedatabase.app')) {
        return;
    }

    // صفحة السيستم الرئيسية: جرب النت أولاً، ولو قاطع افتح النسخة المحفوظة أوفلاين
    if (req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('index.html')) {
        event.respondWith(
            fetch(req)
                .then(res => {
                    const clone = res.clone();
                    caches.open(CACHE_NAME).then(cache => cache.put(req, clone));
                    return res;
                })
                .catch(() => caches.match(req).then(r => r || caches.match('./index.html') || caches.match('./')))
        );
        return;
    }

    // حفظ الخطوط والمكتبات والأيقونات تلقائياً للعمل بدون إنترنت
    event.respondWith(
        caches.match(req).then(cached => {
            if (cached) return cached;
            return fetch(req).then(res => {
                if (res && (res.status === 200 || res.type === 'opaque')) {
                    const clone = res.clone();
                    caches.open(CACHE_NAME).then(cache => cache.put(req, clone));
                }
                return res;
            }).catch(() => cached);
        })
    );
});
