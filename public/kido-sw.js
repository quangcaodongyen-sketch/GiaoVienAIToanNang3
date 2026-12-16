// Service worker tối giản cho Kido-Desk / Kido Admin: chỉ để điện thoại cho phép cài ra màn hình chính.
// Không lưu bộ nhớ đệm, mọi yêu cầu đi thẳng ra mạng (luôn là bản mới nhất).
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(fetch(e.request).catch(() => new Response(
    "<meta charset=utf-8><meta name=viewport content='width=device-width'><body style='font-family:system-ui;padding:40px;text-align:center'><h2>Chưa có Internet</h2><p>Kiểm tra mạng rồi mở lại.</p>",
    { headers: { "Content-Type": "text/html; charset=utf-8" } })));
});
