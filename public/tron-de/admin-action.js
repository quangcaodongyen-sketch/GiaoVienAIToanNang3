// Helper dùng chung cho phản hồi nút bấm gọi máy chủ Render (timeout 60s, sau 5s báo cold start)
(function (root) {
  'use strict';

  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function adminVibrate(pattern) {
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern);
      }
    } catch (e) { /* không hỗ trợ rung */ }
  }

  function ensureToast() {
    let el = document.getElementById('td-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'td-toast';
      el.className = 'td-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    return el;
  }

  function adminToast(msg, type = 'ok', durationMs) {
    const el = ensureToast();
    const ms = durationMs || (type === 'err' ? 5500 : type === 'warn' ? 4500 : 3800);
    el.textContent = msg;
    el.className = 'td-toast show ' + (type || 'ok');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), ms);
  }

  function flashRow(el) {
    if (!el || !el.isConnected) return;
    el.classList.remove('row-updated');
    void el.offsetWidth;
    el.classList.add('row-updated');
    clearTimeout(el._flashT);
    el._flashT = setTimeout(() => el.classList.remove('row-updated'), 3000);
  }

  function findScope(btn, customRow) {
    if (customRow) return customRow;
    if (!btn || !btn.closest) return null;
    return btn.closest('.row, .lien-ket, form, .card');
  }

  async function adminAction(btn, fetchFn, opts = {}) {
    if (!btn) {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort('timeout'), opts.timeoutMs || 60000);
      try {
        return await fetchFn(ctl.signal);
      } finally {
        clearTimeout(timer);
      }
    }
    if (btn.dataset.admBusy === '1') return { ok: false, skipped: true };

    const timeoutMs = opts.timeoutMs || 60000;
    const coldStartMs = opts.coldStartMs || 5000;
    const loadingText = opts.loadingText || 'Đang xử lý…';
    const coldStartText = opts.coldStartText || 'Máy chủ đang khởi động, vui lòng chờ…';
    const okText = opts.okText || '✓ Đã lưu';
    const okDurationMs = opts.okDurationMs || 2000;

    adminVibrate(15);
    clearTimeout(btn._admOkTimer);
    if (!btn.dataset.admOrigHtml || (!btn.classList.contains('is-busy') && !btn.classList.contains('is-ok'))) {
      btn.dataset.admOrigHtml = btn.innerHTML;
    }
    const origHtml = btn.dataset.admOrigHtml;
    const origDisabled = btn.disabled;

    btn.dataset.admBusy = '1';
    btn.classList.remove('is-ok');
    btn.classList.add('is-busy');
    btn.disabled = true;
    btn.innerHTML = `<span class="adm-spin" aria-hidden="true"></span><span class="adm-lbl">${esc(loadingText)}</span>`;

    const scope = findScope(btn, opts.row);
    const siblings = (opts.disableSiblings === false || !scope)
      ? []
      : [...scope.querySelectorAll('button')].filter((el) => el !== btn && !el.disabled);
    siblings.forEach((el) => { el.disabled = true; });

    const ctl = new AbortController();
    let timedOut = false;
    const coldTimer = setTimeout(() => {
      const lbl = btn.querySelector('.adm-lbl');
      if (lbl && btn.dataset.admBusy === '1') lbl.textContent = coldStartText;
      if (opts.coldStartToast !== false) adminToast('⏳ ' + coldStartText, 'warn', 4500);
    }, coldStartMs);

    const abortTimer = setTimeout(() => {
      timedOut = true;
      ctl.abort('timeout');
    }, timeoutMs);

    let res;
    try {
      res = await fetchFn(ctl.signal);
    } catch (err) {
      if (timedOut || (err && err.name === 'AbortError')) {
        res = { ok: false, http: 0, error: 'Máy chủ đang khởi động quá lâu (hết 60 giây – Render ngủ). Vui lòng thử lại.' };
      } else if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        res = { ok: false, http: 0, error: 'Mất kết nối mạng. Vui lòng kiểm tra Internet rồi thử lại.' };
      } else {
        res = { ok: false, http: 0, error: 'Không kết nối được máy chủ (mất mạng hoặc máy chủ đang khởi động).' };
      }
    } finally {
      clearTimeout(coldTimer);
      clearTimeout(abortTimer);
      delete btn.dataset.admBusy;
      btn.classList.remove('is-busy');
      btn.disabled = origDisabled;
      siblings.forEach((el) => { el.disabled = false; });
    }

    if (!res || res.ok === false) {
      if (btn.isConnected) btn.innerHTML = origHtml;
      adminVibrate([45, 35, 45]);
      if (opts.showErrorToast !== false) {
        adminToast('⚠️ ' + ((res && res.error) || 'Thao tác thất bại. Vui lòng thử lại.'), 'err');
      }
      if (typeof opts.onError === 'function') {
        try { await opts.onError(res, btn); } catch (e) {}
      }
      return res;
    }

    adminVibrate([18, 30, 22]);
    if (typeof opts.onSuccess === 'function') {
      await opts.onSuccess(res, btn);
    }

    let activeBtn = btn;
    if (!activeBtn.isConnected && typeof opts.findReplacementBtn === 'function') {
      const rep = opts.findReplacementBtn(res);
      if (rep) {
        rep.dataset.admOrigHtml = origHtml;
        activeBtn = rep;
      }
    }
    if (activeBtn && activeBtn.isConnected && opts.skipOkButton !== true) {
      clearTimeout(activeBtn._admOkTimer);
      activeBtn.classList.add('is-ok');
      activeBtn.innerHTML = `<span class="adm-lbl">${esc(okText)}</span>`;
      activeBtn._admOkTimer = setTimeout(() => {
        activeBtn.classList.remove('is-ok');
        if (activeBtn.dataset.admBusy !== '1') activeBtn.innerHTML = origHtml;
      }, okDurationMs);
    } else if (btn.isConnected) {
      btn.innerHTML = origHtml;
    }

    if (opts.successToast) {
      const msg = typeof opts.successToast === 'function' ? opts.successToast(res) : opts.successToast;
      if (msg) adminToast(msg, 'ok');
    }
    const hl = typeof opts.highlightEl === 'function' ? opts.highlightEl(res) : opts.highlightEl;
    if (hl) flashRow(hl);
    return res;
  }

  root.adminAction = adminAction;
  root.adminToast = adminToast;
  root.adminFlashRow = flashRow;
  root.adminVibrate = adminVibrate;
})(window);
