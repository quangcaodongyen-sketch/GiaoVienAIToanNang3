// Service worker cho dekiemtraso.com — chiến lược "mạng trước, cache sau"
// để học sinh không bao giờ thấy bản cũ sau khi Thầy Đinh Thành cập nhật web.
// Đổi VERSION mỗi lần build nếu muốn ép xóa cache ngay.
const VERSION = 'dkt-20261222-lotrinh2';
const OFFLINE_URL = '/';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Không cache API, admin, kho JSON động, bản cài .exe/.zip
  if (
    url.pathname.startsWith('/api/') ||
    url.pathname === '/admin_activate.html' ||
    url.pathname === '/keytong.html' ||
    /\.(exe|zip|mp4|dotm|docx|pdf)$/i.test(url.pathname) ||
    /_registrations\.json$|approved_licenses\.json$|trial_anchors\.json$|online_machines\.json$|cloud_registrations\.json$|security_alerts\.json$/.test(url.pathname)
  ) return;
  event.respondWith(
    (async () => {
      try {
        const net = await fetch(req);
        if (net && net.ok && net.type === 'basic') {
          const copy = net.clone();
          caches.open(VERSION).then(c => c.put(req, copy)).catch(() => {});
        }
        return net;
      } catch {
        const cached = await caches.match(req);
        if (cached) return cached;
        if (req.mode === 'navigate') {
          const home = await caches.match(OFFLINE_URL);
          if (home) return home;
        }
        throw new Error('Mạng đang yếu, em thử lại sau.');
      }
    })()
  );
});

// Cho phép trang gọi lệnh ép cập nhật ngay
self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});
