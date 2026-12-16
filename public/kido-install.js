/* Kido – Nút "Cài lên màn hình chính" cho iPhone (Safari) và Android (Chrome).
   Dùng: <script src="/kido-install.js" data-app="Kido-Desk" data-scope="/netdvt"></script>
   + phần tử bất kỳ có thuộc tính data-kido-install (sẽ tự hiện/ẩn và nhận sự kiện bấm). */
(function () {
  "use strict";
  var cur = document.currentScript || {};
  var APP = (cur.getAttribute && cur.getAttribute("data-app")) || "Kido-Desk";
  var SCOPE = (cur.getAttribute && cur.getAttribute("data-scope")) || "/";
  var ua = navigator.userAgent || "";
  var isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/i.test(ua);
  var inApp = /Zalo|FBAN|FBAV|FB_IAB|Instagram|Line\/|TikTok|Messenger/i.test(ua);
  var isSafari = isIOS && /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS|CocCoc|OPiOS/i.test(ua) && !inApp;
  var standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  var deferred = null;

  // Service worker nhẹ (chỉ chuyển tiếp mạng) để Android cho phép "Cài đặt ứng dụng"
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    try { navigator.serviceWorker.register("/kido-sw.js", { scope: SCOPE }).catch(function () {}); } catch (e) {}
  }
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; refresh(); });
  window.addEventListener("appinstalled", function () { deferred = null; standalone = true; refresh(); toastMsg("✅ Đã cài " + APP + " ra màn hình chính"); });

  var css = document.createElement("style");
  css.textContent =
    ".kdi-ov{position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.55);display:flex;align-items:flex-end;justify-content:center}" +
    ".kdi-sh{background:#fff;color:#0f172a;width:100%;max-width:560px;border-radius:22px 22px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));font-family:'Segoe UI',system-ui,-apple-system,sans-serif;animation:kdiUp .22s ease-out}" +
    "@keyframes kdiUp{from{transform:translateY(40px);opacity:.4}to{transform:none;opacity:1}}" +
    ".kdi-sh h3{margin:0 0 4px;font-size:1.12rem;color:#1d4ed8}.kdi-sh p{margin:0 0 12px;color:#475569;font-size:.9rem}" +
    ".kdi-st{display:flex;gap:12px;align-items:center;padding:11px 12px;border:1px solid #e2e8f0;border-radius:14px;margin-bottom:8px;background:#f8fafc}" +
    ".kdi-n{flex:0 0 30px;height:30px;border-radius:50%;background:#1d4ed8;color:#fff;font-weight:800;display:grid;place-items:center}" +
    ".kdi-st b{color:#0f172a}.kdi-ic{display:inline-flex;vertical-align:middle;background:#e0e7ff;border-radius:8px;padding:3px 6px;margin:0 2px}" +
    ".kdi-btn{width:100%;border:none;border-radius:14px;padding:13px;font-weight:800;font-size:1rem;margin-top:6px;background:#f1f5f9;color:#0f172a}" +
    ".kdi-arrow{position:fixed;left:50%;bottom:calc(6px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:10000;font-size:2rem;animation:kdiB 1s infinite}" +
    "@keyframes kdiB{50%{transform:translate(-50%,8px)}}";
  document.head.appendChild(css);

  var SHARE = '<span class="kdi-ic"><svg width="16" height="18" viewBox="0 0 16 20" fill="none" stroke="#1d4ed8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V2M4 5.5 8 2l4 3.5"/><path d="M5 9H3v9h10V9h-2"/></svg></span>';
  var ADD = '<span class="kdi-ic"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#1d4ed8" stroke-width="2"><rect x="1.5" y="1.5" width="13" height="13" rx="3"/><path d="M8 5v6M5 8h6" stroke-linecap="round"/></svg></span>';
  var DOTS = '<span class="kdi-ic" style="font-weight:900;color:#1d4ed8">⋮</span>';

  function step(n, html) { return '<div class="kdi-st"><div class="kdi-n">' + n + "</div><div>" + html + "</div></div>"; }
  function close() { var o = document.getElementById("kdiOv"); if (o) o.remove(); var a = document.getElementById("kdiArrow"); if (a) a.remove(); }
  function sheet(title, sub, steps, arrow) {
    close();
    var o = document.createElement("div"); o.className = "kdi-ov"; o.id = "kdiOv";
    o.innerHTML = '<div class="kdi-sh"><h3>' + title + "</h3><p>" + sub + "</p>" + steps + '<button class="kdi-btn" id="kdiClose">Đã hiểu</button></div>';
    o.addEventListener("click", function (e) { if (e.target === o) close(); });
    document.body.appendChild(o);
    document.getElementById("kdiClose").onclick = close;
    if (arrow) { var a = document.createElement("div"); a.id = "kdiArrow"; a.className = "kdi-arrow"; a.textContent = "⬇️"; document.body.appendChild(a); }
  }
  function toastMsg(m) { try { if (typeof window.toast === "function") return window.toast(m); } catch (e) {} alert(m); }

  function install() {
    if (standalone) { toastMsg("✅ " + APP + " đã có trên màn hình chính"); return; }
    if (deferred) {   // Android / Chrome: hiện hộp "Cài đặt" của hệ thống, 1 chạm là xong
      deferred.prompt();
      deferred.userChoice.then(function (r) { if (r && r.outcome === "accepted") toastMsg("✅ Đang cài " + APP + "…"); deferred = null; refresh(); });
      return;
    }
    if (inApp) {
      var copy = location.href;
      try { navigator.clipboard.writeText(copy); } catch (e) {}
      sheet("📲 Mở bằng trình duyệt trước",
        "Zalo/Facebook không cho cài ứng dụng. Hãy mở trang này bằng " + (isIOS ? "<b>Safari</b>" : "<b>Chrome</b>") + " rồi bấm lại nút Cài.",
        step(1, "Bấm nút <b>⋯</b> hoặc " + DOTS + " ở góc trên bên phải") +
        step(2, "Chọn <b>" + (isIOS ? "Mở bằng Safari / Mở trong trình duyệt" : "Mở bằng trình duyệt") + "</b>") +
        step(3, "Trong trình duyệt, bấm lại nút <b>📲 Cài ra màn hình</b>") +
        '<p style="margin-top:6px">Đường dẫn đã được chép sẵn – có thể dán vào trình duyệt.</p>');
      return;
    }
    if (isIOS) {
      if (!isSafari) {
        sheet("📲 Mở bằng Safari", "Trên iPhone chỉ <b>Safari</b> mới cài được ứng dụng ra màn hình chính.",
          step(1, "Chép đường dẫn trang này") + step(2, "Mở <b>Safari</b> và dán đường dẫn") + step(3, "Bấm lại nút <b>📲 Cài ra màn hình</b>"));
        try { navigator.clipboard.writeText(location.href); } catch (e) {}
        return;
      }
      sheet("📲 Cài " + APP + " lên iPhone", "Chỉ 3 chạm – lần sau mở bằng 1 chạm như app thật.",
        step(1, "Bấm nút <b>Chia sẻ</b> " + SHARE + " ở thanh dưới cùng Safari") +
        step(2, "Kéo xuống, chọn <b>Thêm vào MH chính</b> " + ADD) +
        step(3, "Bấm <b>Thêm</b> ở góc trên bên phải"), false);
      return;
    }
    sheet("📲 Cài " + APP + " lên điện thoại", "Lần sau mở bằng 1 chạm như app thật.",
      step(1, "Bấm nút " + DOTS + " ở góc trên bên phải Chrome") +
      step(2, "Chọn <b>Cài đặt ứng dụng</b> hoặc <b>Thêm vào màn hình chính</b>") +
      step(3, "Bấm <b>Cài đặt / Thêm</b> để xác nhận"));
  }

  function refresh() {
    var els = document.querySelectorAll("[data-kido-install]");
    for (var i = 0; i < els.length; i++) {
      els[i].style.display = standalone ? "none" : "";
      els[i].onclick = install;
    }
  }
  window.kidoInstall = install;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", refresh); else refresh();
})();
