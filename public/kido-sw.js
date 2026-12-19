// Service worker Kido-Desk / Kido Admin:
//  - Cho phép cài ra màn hình chính (không lưu bộ nhớ đệm, luôn tải bản mới nhất).
//  - NHẬN THÔNG BÁO ĐẨY khi con nhắn tin: hiện thông báo có âm thanh + rung, kể cả khi app đang đóng.
const ICON = "https://dekiemtraso.com/kd_icon2_192.png";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(fetch(e.request).catch(() => new Response(
    "<meta charset=utf-8><meta name=viewport content='width=device-width'><body style='font-family:system-ui;padding:40px;text-align:center'><h2>Chưa có Internet</h2><p>Kiểm tra mạng rồi mở lại.</p>",
    { headers: { "Content-Type": "text/html; charset=utf-8" } })));
});

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : "" }; }
  const title = d.title || "Kido-Desk";
  const opts = {
    body: d.body || "Có thông báo mới từ máy tính của con.",
    icon: ICON, badge: ICON,
    tag: d.tag || "kido", renotify: true,          // tin mới cùng máy vẫn kêu & rung lại
    vibrate: [220, 90, 220, 90, 380],               // Android: rung 3 nhịp
    silent: false, requireInteraction: d.kind === "chat",
    timestamp: d.ts || Date.now(),
    data: { url: d.url || "/netdvt.html", mid: d.mid || "" },
  };
  e.waitUntil((async () => {
    await self.registration.showNotification(title, opts);
    const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of list) c.postMessage({ type: "kido-push", ...d });   // app đang mở => phát chuông + rung ngay trong app
  })());
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const data = e.notification.data || {};
  const target = new URL(data.url || "/netdvt.html", self.location.origin).href;
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of list) {
      if (c.url.includes("/netdvt")) {
        try { await c.focus(); } catch (err) {}
        c.postMessage({ type: "kido-open", mid: data.mid || "" });
        return;
      }
    }
    await self.clients.openWindow(target);
  })());
});
