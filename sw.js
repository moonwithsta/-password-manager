// Service Worker — 密码管理器离线缓存
const CACHE_NAME = 'password-manager-v2';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
];

// === install: 预缓存所有静态资源 ===
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS);
    }).then(() => {
      return self.skipWaiting(); // 立即激活
    })
  );
});

// === activate: 清理旧缓存 ===
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => {
      return self.clients.claim(); // 立即接管所有页面
    })
  );
});

// === fetch: 缓存优先策略 ===
self.addEventListener('fetch', (event) => {
  // 跳过非 GET 请求
  if (event.request.method !== 'GET') return;

  // 跳过浏览器扩展和 chrome-extension 请求
  const url = new URL(event.request.url);
  if (url.protocol === 'chrome-extension:' || url.protocol === 'moz-extension:') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      // 缓存命中：返回缓存，后台更新
      const fetchPromise = fetch(event.request).then((response) => {
        if (response && response.status === 200) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return response;
      }).catch(() => {
        // 网络失败，返回缓存
        return cached || new Response('离线状态', { status: 503 });
      });

      return cached || fetchPromise;
    })
  );
});
