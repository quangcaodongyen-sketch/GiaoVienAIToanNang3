/**
 * TRỘN ĐỀ KIỂM TRA PRO: cổng tài khoản của bản web.
 * Dùng chung tài khoản với Tạo bài nghe (nghe.dekiemtraso.com). Bộ trộn đề chỉ được tải về sau khi đăng nhập và còn hạn dùng.
 * Nội dung đề không bao giờ gửi đi: máy chủ chỉ nhận cấu trúc (loại câu, số phương án, vị trí đáp án).
 * Tác giả: Thầy giáo Đinh Văn Thành, Zalo 0915.213717
 */
(() => {
  'use strict';
  const nap = (src) => new Promise((ok, hong) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => hong(new Error('Không tải được bộ trộn đề')); document.body.appendChild(s); });
  if (window.MAY_TINH) { document.body.classList.remove('khoa'); nap('docx-engine.js').then(() => nap('app.js')); return; }   // bản cài trên máy tính có bản quyền riêng

  const THU = /^(localhost|127\.0\.0\.1)$/.test(location.hostname); const API = THU ? `http://${location.hostname}:8090` : 'https://nghe.dekiemtraso.com';
  const $ = (i) => document.getElementById(i); const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ngay = (s) => (s ? new Date(s.replace(' ', 'T')).toLocaleDateString('vi-VN') : ''); const nho = (k, v) => { try { if (v === undefined) return localStorage.getItem(k) || ''; if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* bộ nhớ bị chặn */ } return ''; };
  let TK = null, Q = null, daNap = false, nhapMa = false;

  // ---------------------------------------------------------------- mã máy ngẫu nhiên duy nhất cho mỗi thiết bị/trình duyệt (giữ nguyên mã cũ nếu đã có)
  function bam(str) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return ((b >>> 0).toString(16).padStart(8, '0') + (a >>> 0).toString(16).padStart(8, '0')).toUpperCase(); }
  function gpu() { try { const g = document.createElement('canvas').getContext('webgl'); const e = g && g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_VENDOR_WEBGL) + '|' + g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; } catch (e) { return ''; } }
  const DEV_RE = /^MB-[0-9A-F]{4}-[0-9A-F]{4}(?:-[0-9A-F]{4})?$/;
  function taoMaMay() { let h = ''; try { if (window.crypto && typeof crypto.randomUUID === 'function') h = crypto.randomUUID().replace(/-/g, '').toUpperCase().slice(0, 12); else if (window.crypto && typeof crypto.getRandomValues === 'function') { const b = new Uint8Array(6); crypto.getRandomValues(b); h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase(); } } catch (e) {} while (h.length < 12) h += Math.floor(Math.random() * 16).toString(16).toUpperCase(); return `MB-${h.slice(0, 4)}-${h.slice(4, 8)}-${h.slice(8, 12)}`; }
  const FP = (() => { try { return bam([navigator.platform, screen.width + 'x' + screen.height, screen.colorDepth, Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.hardwareConcurrency, navigator.deviceMemory, gpu(), 'vi-VN'].join('#')).slice(0, 16); } catch (e) { return ''; } })();
  const ghiMay = (id) => { if (!DEV_RE.test(id || '')) return; MAY = id; nho('slp_device_id', id); document.cookie = `slp_dev=${id}; max-age=${60 * 60 * 24 * 3650}; path=/; SameSite=Lax`; };
  let MAY = (() => { let id = nho('slp_device_id'); if (!DEV_RE.test(id)) { const m = document.cookie.match(/slp_dev=(MB-[0-9A-F]{4}-[0-9A-F]{4}(?:-[0-9A-F]{4})?)/); id = m ? m[1] : ''; } if (!DEV_RE.test(id)) id = taoMaMay(); nho('slp_device_id', id); document.cookie = `slp_dev=${id}; max-age=${60 * 60 * 24 * 3650}; path=/; SameSite=Lax`; return id; })();
  const tenMay = () => { const u = navigator.userAgent; const o = /Windows/.test(u) ? 'Windows' : /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iPhone/iPad' : /Mac/.test(u) ? 'macOS' : 'Linux'; const b = /coc_coc/i.test(u) ? 'Cốc Cốc' : /Edg\//.test(u) ? 'Edge' : /Firefox/.test(u) ? 'Firefox' : /Chrome/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : 'Trình duyệt'; return `${o} · ${b} · Trộn đề`; };

  // ---------------------------------------------------------------- gọi máy chủ
  async function goi(duong, body, chu, tuyChon = {}) {
    const h = { 'X-Device-Id': MAY }; if (body) h['Content-Type'] = 'application/json';
    const dung = new AbortController();
    const onExtAbort = () => dung.abort('ext');
    if (tuyChon.signal) {
      if (tuyChon.signal.aborted) dung.abort('ext');
      else tuyChon.signal.addEventListener('abort', onExtAbort, { once: true });
    }
    const het = setTimeout(() => dung.abort('timeout'), 60000);
    const nhac = setTimeout(() => { const e = $('cong-cho'); if (e) { e.hidden = false; e.textContent = 'Máy chủ đang khởi động, vui lòng chờ…'; } }, 5000);
    try {
      const r = await fetch(API + duong, { method: body ? 'POST' : 'GET', credentials: 'include', cache: 'no-store', headers: h, body: body ? JSON.stringify(body) : undefined, signal: dung.signal });
      if (chu && r.ok) return { ok: true, chu: await r.text() };
      let j;
      try { j = await r.json(); } catch (e2) {
        j = { ok: false, error: (r.status === 502 || r.status === 503 || r.status === 504) ? `Máy chủ đang khởi động (Render ngủ, HTTP ${r.status}).` : `Lỗi máy chủ (HTTP ${r.status}).` };
      }
      if (r.status === 401) j = { ok: false, error: 'Mất phiên đăng nhập – vui lòng đăng nhập lại.' };
      if (j && j.issued_device_id) ghiMay(j.issued_device_id);
      j.http = r.status;
      return j;
    } catch (e) {
      if (e && e.name === 'AbortError') return { ok: false, http: 0, error: 'Máy chủ đang khởi động quá lâu (hết 60 giây – Render ngủ). Vui lòng thử lại.' };
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, http: 0, error: 'Mất kết nối mạng. Thầy/cô kiểm tra Internet rồi thử lại.' };
      return { ok: false, http: 0, error: 'Chưa kết nối được máy chủ (mất mạng hoặc máy chủ đang khởi động).' };
    } finally {
      if (tuyChon.signal) tuyChon.signal.removeEventListener('abort', onExtAbort);
      clearTimeout(het); clearTimeout(nhac); const e = $('cong-cho'); if (e) e.hidden = true;
    }
  }

  // ---------------------------------------------------------------- chuyển màn hình
  const cho = (s) => { document.body.classList.add('khoa'); $('cong').hidden = false; ['cong-vao', 'cong-het', 'cong-may'].forEach((i) => { $(i).hidden = i !== s; }); $('cong-tai').hidden = s !== 'cong-tai'; };
  function ve() {
    const p = $('nut-tk'); p.hidden = !TK; if (!TK) return; const c = Q.loai === 'pro' ? `Pro đến ${ngay(Q.den)}` : Q.loai === 'thu' ? `Dùng thử còn ${Q.con} ngày` : 'Hết hạn'; p.className = `btn-ghost tk ${Q.loai}`; p.innerHTML = `<b>${esc(TK.name)}</b><small>${c}</small>`;
  }
  async function vao() {
    cho('cong-tai'); const j = await goi('/api/tronde/toi'); if (!j.ok) { cho('cong-vao'); loi('vao-loi', j.error); return; }
    TK = j.tk; Q = j.quyen; nhapMa = !!j.nhap_ma; ve(); if (!TK) { cho('cong-vao'); return; } nho('td_da_vao', '1'); nho('td_ma_gt', null);
    if (Q.loai === 'het') { veHet(); cho('cong-het'); return; }
    if (!daNap) { const m = await goi('/api/tronde/ma', null, true); if (!m.ok) { if (m.http === 402) { Q = m.quyen || Q; veHet(); cho('cong-het'); } else { cho('cong-vao'); loi('vao-loi', m.error); } return; } const u = URL.createObjectURL(new Blob([m.chu], { type: 'application/javascript' })); try { await nap(u); daNap = true; } catch (e) { loi('vao-loi', e.message); cho('cong-vao'); return; } finally { URL.revokeObjectURL(u); } }
    document.body.classList.remove('khoa'); $('cong').hidden = true;
  }
  const loi = (i, s, tot) => { const e = $(i); e.textContent = s || ''; e.className = `status ${tot ? 'ok' : 'err'}`; };

  // ---------------------------------------------------------------- đăng ký, đăng nhập, quên mật khẩu
  const mau = (k) => { ['dn', 'dk', 'qm'].forEach((x) => { $('f-' + x).hidden = x !== k; }); $('t-dn').classList.toggle('on', k === 'dn'); $('t-dk').classList.toggle('on', k === 'dk'); loi('vao-loi', ''); };
  $('t-dn').addEventListener('click', () => mau('dn')); $('t-dk').addEventListener('click', () => mau('dk')); $('b-quen').addEventListener('click', () => mau('qm')); $('b-ve').addEventListener('click', () => mau('dn'));
  async function gui(f, duong, them, okText) {
    const d = Object.assign(Object.fromEntries(new FormData(f)), { device_label: tenMay(), device_fp: FP }, them);
    const b = f.querySelector('[type=submit]');
    loi('vao-loi', '');
    let kq = null;
    await adminAction(b, (signal) => goi(duong, d, false, { signal }), {
      okText: okText || '✓ Đã lưu',
      onError: (j) => {
        if (j && j.code === 'device_pending') { $('ma-may').textContent = j.device_id; cho('cong-may'); return; }
        loi('vao-loi', j.error);
      },
      onSuccess: (j) => { kq = j; }
    });
    return kq;
  }
  $('f-dn').addEventListener('submit', async (e) => { e.preventDefault(); if (await gui(e.target, '/api/tk/dang-nhap', undefined, '✓ Đã vào')) { e.target.reset(); vao(); } });
  $('f-dk').addEventListener('submit', async (e) => { e.preventDefault(); const f = e.target; if (f.password.value !== f.password2.value) { loi('vao-loi', 'Hai lần nhập mật khẩu chưa giống nhau.'); return; } if (await gui(f, '/api/tk/dang-ky', undefined, '✓ Đã đăng ký')) { f.reset(); vao(); } });
  $('f-qm').addEventListener('submit', async (e) => { e.preventDefault(); const j = await gui(e.target, '/api/tk/quen', undefined, '✓ Đã gửi'); if (!j) return; mau('dn'); loi('vao-loi', j.mode === 'reset' ? 'Đã đặt mật khẩu mới. Mời thầy/cô đăng nhập.' : 'Đã gửi yêu cầu. Thầy Thành sẽ cấp lại mật khẩu qua Zalo của thầy/cô.', true); adminToast('✓ ' + (j.mode === 'reset' ? 'Đã đặt mật khẩu mới.' : 'Đã gửi yêu cầu cấp lại mật khẩu.'), 'ok'); });
  document.querySelectorAll('[data-lam-lai]').forEach((b) => b.addEventListener('click', () => { cho('cong-vao'); mau('dn'); })); document.querySelectorAll('[data-thoat]').forEach((b) => b.addEventListener('click', () => thoat(b)));
  async function thoat(btn) {
    await adminAction(btn, (signal) => goi('/api/tk/thoat', {}, false, { signal }), {
      okText: '✓ Đã thoát',
      onSuccess: () => { nho('td_da_vao', null); location.reload(); }
    });
  }

  // mã giới thiệu trên đường dẫn: ?ref=GT-XXXXXX
  const ref = (new URLSearchParams(location.search).get('ref') || nho('td_ma_gt') || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 20);
  async function kiemMa() { const o = $('f-dk').referral_code, v = o.value.trim(), n = $('ma-kq'); if (!v) { n.textContent = ''; return; } const j = await goi('/api/tk/ma/' + encodeURIComponent(v)); n.textContent = j.dung ? `Người giới thiệu: ${j.ten}` : (j.loi || j.error || ''); n.className = `small ${j.dung ? 'tot' : 'xau'}`; }
  $('f-dk').referral_code.addEventListener('change', kiemMa);
  if (ref) { nho('td_ma_gt', ref); $('f-dk').referral_code.value = ref; }
  mau(ref || !nho('td_da_vao') ? 'dk' : 'dn');

  // ---------------------------------------------------------------- nâng cấp Pro và giới thiệu
  const nangCap = (id) => `<div class="goi">${Object.entries(Q.goi).map(([m, t], i) => `<label><input type="radio" name="goi-${id}" value="${m}" ${i ? '' : 'checked'}><span>${esc(t)}</span></label>`).join('')}</div><textarea class="input" id="nhan-${id}" rows="2" maxlength="300" placeholder="Lời nhắn (không bắt buộc)"></textarea><div class="row"><button type="button" class="btn btn-primary" data-nang="${id}">${Q.cho_duyet ? 'Gửi lại yêu cầu' : 'Đăng ký Pro'}</button><a class="btn btn-light" target="_blank" rel="noopener" href="https://zalo.me/${esc(Q.zalo)}">Nhắn Zalo thầy Thành</a></div><p class="status ok" id="kq-${id}">${Q.cho_duyet ? `Đã gửi yêu cầu gói ${Q.cho_duyet.months / 12} năm ngày ${ngay(Q.cho_duyet.created_at)}, đang chờ duyệt.` : ''}</p>`;
  function veHet() { $('het-noi').innerHTML = `<h2>${Q.chua_thu ? 'Máy này đã dùng hết lượt dùng thử' : Q.tung_pro ? 'Gói Pro đã hết hạn' : 'Đã hết thời gian dùng thử'}</h2><p class="muted">${Q.den ? `Hạn dùng của ${esc(TK.name)} kết thúc ngày ${ngay(Q.den)}. ` : ''}Đăng ký Pro để trộn đề tiếp, hoặc mời đồng nghiệp: mỗi người nâng Pro, thầy/cô được thêm ${Q.thuong} ngày.</p>${nangCap('het')}${gioiThieu()}`; gan($('het-noi')); }
  const gioiThieu = () => `<h3>Giới thiệu đồng nghiệp, thêm ${Q.thuong} ngày dùng</h3><p class="muted small">Gửi đường dẫn này. Khi người được mời nâng Pro, thời hạn của thầy/cô tự cộng ${Q.thuong} ngày.</p><div class="lien-ket"><input class="input" readonly value="${esc(Q.link)}" aria-label="Đường dẫn giới thiệu"><button type="button" class="btn btn-primary" data-chep="${esc(Q.link)}">Chép</button></div><p class="small">Mã của thầy/cô: <b>${esc(TK.referral_code)}</b></p>`;
  function gan(o) {
    o.querySelectorAll('[data-chep]').forEach((b) => b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(b.dataset.chep); b.textContent = 'Đã chép'; } catch (e) { prompt('Chép đường dẫn:', b.dataset.chep); } }));
    o.querySelectorAll('[data-nang]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.nang;
      adminAction(b, (signal) => goi('/api/tronde/nang-cap', { months: +o.querySelector(`[name="goi-${id}"]:checked`).value, message: $('nhan-' + id).value }, false, { signal }), {
        okText: '✓ Đã gửi',
        onError: (j) => loi('kq-' + id, j.error),
        onSuccess: (j) => {
          Q = j.quyen;
          loi('kq-' + id, 'Đã gửi yêu cầu. Thầy Thành duyệt xong là dùng được ngay, thầy/cô mở lại trang này.', true);
          adminToast('✓ Đã gửi yêu cầu nâng cấp Pro. Thầy Thành duyệt xong là dùng ngay.', 'ok');
        }
      });
    }));
  }
  async function moTk() {
    const j = await goi('/api/tronde/toi'); if (j.ok && j.tk) { TK = j.tk; Q = j.quyen; nhapMa = j.nhap_ma; ve(); } const d = $('hop-tk');
    $('tk-noi').innerHTML = `<h2>${esc(TK.name)}</h2><p class="muted small">${esc(TK.username)}, ${esc(TK.phone)}, ${esc(TK.school)}</p><div class="han ${Q.loai}"><b>${Q.loai === 'pro' ? 'Bản Pro' : Q.loai === 'thu' ? 'Đang dùng thử' : 'Hết hạn'}</b><span>${Q.loai === 'het' ? 'Đăng ký Pro để dùng tiếp' : `còn ${Q.con} ngày, đến ${ngay(Q.den)}`}</span></div>
      <h3>${Q.loai === 'pro' ? 'Gia hạn Pro' : 'Nâng cấp Pro'}</h3>${nangCap('tk')}${gioiThieu()}<div id="ds-moi" class="small muted"></div>
      ${nhapMa ? '<div class="lien-ket"><input class="input" id="nm" placeholder="Mã người giới thiệu thầy/cô" maxlength="20"><button type="button" class="btn btn-light" id="b-nm">Nhập mã</button></div><p class="status" id="kq-nm"></p>' : TK.referred_by_code ? `<p class="small muted">Thầy/cô được giới thiệu bằng mã ${esc(TK.referred_by_code)}.</p>` : ''}
      <details><summary>Đổi mật khẩu</summary><form id="f-mk" class="mau"><input class="input" type="password" name="old" placeholder="Mật khẩu hiện tại" autocomplete="current-password" required><input class="input" type="password" name="new" placeholder="Mật khẩu mới, ít nhất 8 ký tự" minlength="8" autocomplete="new-password" required><button type="submit" class="btn btn-light">Đổi mật khẩu</button><p class="status" id="kq-mk"></p></form></details>
      <div class="row"><button type="button" class="btn btn-light" id="b-thoat">Đăng xuất</button></div>`;
    gan($('tk-noi')); $('b-thoat').addEventListener('click', (e) => thoat(e.currentTarget)); if (!d.open) d.showModal();
    $('f-mk').addEventListener('submit', (e) => {
      e.preventDefault();
      const b = e.target.querySelector('[type=submit]');
      adminAction(b, (signal) => goi('/api/tk/doi-mat-khau', Object.fromEntries(new FormData(e.target)), false, { signal }), {
        onError: (r) => loi('kq-mk', r.error, false),
        onSuccess: () => { e.target.reset(); loi('kq-mk', 'Đã đổi. Các máy khác phải đăng nhập lại.', true); adminToast('✓ Đã đổi mật khẩu', 'ok'); }
      });
    });
    if ($('b-nm')) $('b-nm').addEventListener('click', (e) => {
      adminAction(e.currentTarget, (signal) => goi('/api/tronde/nhap-ma', { ma: $('nm').value, device_fp: FP }, false, { signal }), {
        onError: (r) => loi('kq-nm', r.error, false),
        onSuccess: (r) => { loi('kq-nm', `Đã gắn mã của ${r.ten}.`, true); adminToast(`✓ Đã gắn mã giới thiệu của ${r.ten}`, 'ok'); }
      });
    });
    const g = await goi('/api/tronde/gioi-thieu'); if (g.ok && g.ds.length) $('ds-moi').innerHTML = `Đã mời ${g.ds.length} người, được cộng ${g.tong} ngày.<ul>${g.ds.slice(0, 20).map((x) => `<li>${esc(x.ten)} (${esc(x.sdt)}): ${x.cong ? `đã nâng Pro, cộng ${x.cong} ngày` : 'đang dùng thử'}</li>`).join('')}</ul>`;
  }
  $('nut-tk').addEventListener('click', moTk); $('dong-tk').addEventListener('click', () => $('hop-tk').close()); $('hop-tk').addEventListener('click', (e) => { if (e.target === $('hop-tk')) $('hop-tk').close(); });

  // ---------------------------------------------------------------- phần trộn đề gọi vào đây
  window.MAY_CHU = {
    async tron(cau, ma) {
      const j = await goi('/api/tronde/tron', { cau, ma }); if (j.ok) return j.kh;
      if (j.http === 401) { TK = null; ve(); cho('cong-vao'); mau('dn'); loi('vao-loi', 'Phiên đăng nhập đã hết. Đăng nhập lại rồi bấm Trộn đề, đề đang mở vẫn còn nguyên.'); } else if (j.http === 402) { Q = j.quyen; ve(); veHet(); cho('cong-het'); } else alert(j.error); return null;
    },
  };
  addEventListener('focus', () => { if (TK && !$('cong-het').hidden) vao(); });   // vừa được duyệt Pro thì vào luôn
  vao();
})();
