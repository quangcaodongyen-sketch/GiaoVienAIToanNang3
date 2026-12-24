/** Trang chấm bài: camera, ảnh chụp, nhập tay, bảng điểm, thống kê. Mọi dữ liệu chỉ nằm trên máy của giáo viên. */
(function () {
  'use strict';
  const $ = (i) => document.getElementById(i); const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const so = (n, k) => (Math.round(n * 10 ** (k == null ? 2 : k)) / 10 ** (k == null ? 2 : k)).toLocaleString('vi-VN'); const doc = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }; const ghi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  let d = null, L = null, kho = null, khoa = '', goi = '', dang = null;   // d: đáp án, kho: { bai: [], lop: [], cd: {} }, dang: bài đang xem
  const luu = () => { if (!ghi(khoa, kho)) baoMay('Bộ nhớ trình duyệt đầy, hãy tải Excel về để giữ điểm.'); $('dem').textContent = kho.bai.length; };
  const bam = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };

  // ================================================================ mở đề
  async function moDe(g) {
    try { const x = await Goi.mo(g); if (!Goi.kiem(x)) throw new Error('thiếu dữ liệu'); d = x; } catch (e) { $('mo-loi').textContent = 'Đường dẫn chấm bài bị thiếu hoặc hỏng. Thầy/cô mở lại từ trang trộn đề.'; return false; }
    goi = g; khoa = 'tronde_cham_' + bam(JSON.stringify([d.s, d.c])); kho = Object.assign({ bai: [], lop: [], cd: {} }, doc(khoa, {})); if (kho.cd.p) kho.cd.p.forEach((ps, i) => { if (d.s[i]) d.s[i].p = ps; }); else Phieu.chiaDiem(d, 10);
    L = Phieu.boTri(d); const k = doc('tronde_goi', []).filter((x) => x.g !== g); k.unshift({ t: d.t, n: Date.now(), g, m: Object.keys(d.c).join(', ') }); ghi('tronde_goi', k.slice(0, 20));
    $('ten-de').textContent = `${d.t}, mã đề ${Object.keys(d.c).join(', ')}`; document.title = `Chấm bài: ${d.t}`; $('chon-de').hidden = true; $('cham').hidden = false; $('b-doi').hidden = false; dang = null; luu(); veKet(); veBang(); veCd(); return true;
  }
  function veDs() {
    const k = doc('tronde_goi', []); $('ds-de').innerHTML = k.length ? k.map((x, i) => `<button type="button" data-i="${i}">${esc(x.t)}<small>Mã đề ${esc(x.m)}, trộn ngày ${new Date(x.n).toLocaleDateString('vi-VN')}</small></button>`).join('') : '<p class="canh">Máy này chưa có đề nào. <a href="./">Trộn đề</a> trước, rồi bấm “Chấm trên máy này” hoặc quét mã QR bằng điện thoại.</p>';
    $('ds-de').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { const g = k[+b.dataset.i].g; history.replaceState(null, '', '#' + g); moDe(g); }));
  }
  $('b-doi').addEventListener('click', () => { tatCam(); $('cham').hidden = true; $('chon-de').hidden = false; $('b-doi').hidden = true; $('ten-de').textContent = 'Chưa mở đề nào'; $('mo-loi').textContent = ''; veDs(); });
  document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => { document.querySelectorAll('.tabs button').forEach((x) => x.classList.toggle('on', x === b)); document.querySelectorAll('.tab').forEach((x) => x.classList.toggle('on', x.id === 't-' + b.dataset.t)); if (b.dataset.t !== 'quet') tatCam(); if (b.dataset.t === 'bang') veBang(); if (b.dataset.t === 'tk') veTk(); if (b.dataset.t === 'cd') veCd(); }));

  // ================================================================ camera và ảnh
  let luong = null, chay = 0, truoc = '', daLuu = '', nghi = 0; const video = $('video'), phu = $('phu');
  const baoMay = (s) => { $('may-bao').textContent = s || ''; };
  const xam = (ctx, w, h) => { const p = ctx.getImageData(0, 0, w, h).data; const g = new Uint8Array(w * h); for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = (p[j] * 77 + p[j + 1] * 150 + p[j + 2] * 29) >> 8; return { g, w, h }; };
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  function lay(ng, w0, h0, mx) { const k = Math.min(1, mx / Math.max(w0, h0)); cv.width = Math.round(w0 * k); cv.height = Math.round(h0 * k); cx.drawImage(ng, 0, 0, cv.width, cv.height); return xam(cx, cv.width, cv.height); }
  async function batCam() {
    if (luong) { tatCam(); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { baoMay('Trình duyệt này không mở được camera. Thầy/cô bấm “Chọn ảnh chụp”.'); return; }
    try { luong = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } } }); } catch (e) { baoMay(e && e.name === 'NotAllowedError' ? 'Chưa được phép dùng camera. Mở cài đặt trang web, cho phép Camera rồi bấm lại, hoặc dùng “Chọn ảnh chụp”.' : 'Không mở được camera. Thầy/cô bấm “Chọn ảnh chụp”.'); return; }
    $('anh').hidden = true; video.hidden = false; $('may-cho').hidden = true; $('may-cho').style.display = 'none'; video.srcObject = luong; await video.play().catch(() => {}); $('b-cam').textContent = 'Tắt camera'; truoc = ''; daLuu = ''; chay++; vong(chay); baoMay('Đưa phiếu vào khung hình');
  }
  function tatCam() { chay++; if (luong) luong.getTracks().forEach((t) => t.stop()); luong = null; video.srcObject = null; $('b-cam').textContent = 'Bật camera'; phu.getContext('2d').clearRect(0, 0, phu.width, phu.height); baoMay(''); }
  function vong(id) {
    if (id !== chay || !luong) return;
    if (video.videoWidth && Date.now() > nghi) {
      const a = lay(video, video.videoWidth, video.videoHeight, 1300); const r = Phieu.doc(a, d, L); veKhung(r, a);
      if (!r) { if (!dang || !dang.cho) baoMay('Chưa thấy đủ 4 ô vuông đen'); truoc = ''; }
      else { const dau = r.ma + r.sbd + JSON.stringify(r.a); if (dau === truoc && r.ma + r.sbd !== daLuu) nhan(r, a, true); else if (dau !== truoc) baoMay('Giữ yên máy'); truoc = dau; }
    }
    setTimeout(() => vong(id), 160);
  }
  function veKhung(r, a) { phu.width = a.w; phu.height = a.h; const c = phu.getContext('2d'); c.clearRect(0, 0, a.w, a.h); if (!r) return; const M = Phieu.mocDinhVi(L).map(([x, y]) => r.T(x, y)); c.strokeStyle = '#34D399'; c.lineWidth = Math.max(3, a.w / 250); c.beginPath(); M.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.stroke(); }
  let am = null; function keu(tot) { try { am = am || new (window.AudioContext || window.webkitAudioContext)(); const o = am.createOscillator(), g = am.createGain(); o.frequency.value = tot ? 880 : 330; g.gain.value = 0.08; o.connect(g).connect(am.destination); o.start(); o.stop(am.currentTime + (tot ? 0.12 : 0.3)); if (navigator.vibrate) navigator.vibrate(tot ? 60 : [60, 60, 60]); } catch (e) { /* máy không có loa */ } }

  /** Một phiếu vừa đọc xong. live: đang quét liên tục bằng camera. */
  function nhan(r, a, live) {
    const mas = Object.keys(d.c); const canh = []; const ma = d.c[r.ma] ? r.ma : mas.length === 1 ? mas[0] : ''; if (!ma) canh.push('chưa rõ mã đề'); if (/\?/.test(r.sbd)) canh.push('số báo danh tô thiếu hoặc mờ');
    r.co.forEach((c, si) => { const m = {}; c.forEach(([q, l]) => { (m[l] = m[l] || new Set()).add(d.s[si].no[q]); }); Object.keys(m).forEach((l) => canh.push(`${l}: câu ${[...m[l]].join(', ')}`)); });
    const b = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), sbd: r.sbd.replace(/\?/g, ''), ma, a: r.a, tl: '', co: r.co.map((c) => [...new Set(c.map((x) => x[0]))]) }; if (/\?/.test(r.sbd)) b.sbd = '';
    veAnh(r, a, b); const trung = b.sbd && kho.bai.find((x) => x.sbd === b.sbd); if (trung) canh.push(`số báo danh ${b.sbd} đã có bài, lưu sẽ thay bài cũ`);
    dang = { b, canh, cho: true };
    if (live && !canh.length) { luuBai(); daLuu = r.ma + r.sbd; nghi = Date.now() + 1300; keu(true); $('may').classList.add('xong'); setTimeout(() => $('may').classList.remove('xong'), 900); }
    else { keu(!canh.length); if (live) { daLuu = r.ma + r.sbd; baoMay('Bài này cần xem lại, kiểm tra rồi bấm Lưu'); nghi = Date.now() + 2500; } }
    veKet(); if (live && !canh.length) { const k = cham(b); baoMay(`${ten(b.sbd) || 'SBD ' + b.sbd}: ${so(k.diem)} điểm, đúng ${k.dung}/${k.tong}`); }
  }
  /** Ảnh phiếu có vòng xanh ở ô đúng, đỏ ở ô sai. */
  function veAnh(r, a, b) {
    const c = $('anh'); c.width = a.w; c.height = a.h; const x = c.getContext('2d'); x.drawImage(cv, 0, 0); const k = b.ma ? cham(b) : null; x.lineWidth = Math.max(2, a.w / 420);
    L.b.forEach((o, i) => { if (o.s === undefined || !k) return; const sec = d.s[o.s]; const kq = d.c[b.ma][o.s]; const den = r.F[i] >= r.ng; let dung; if (sec.k === 'M') dung = kq[o.q] === 'ABCDE'[o.k]; else if (sec.k === 'T') dung = kq[o.q * 4 + o.v] === 'ĐS'[o.k]; else { if (!den) return; dung = k.ct[o.s][o.q].ty === 1; } if (!den && !dung) return; const [u, v] = r.T(o.x + r.lech[i][0], o.y + r.lech[i][1]), [u1, v1] = r.T(o.x + r.lech[i][0] + o.r * 1.25, o.y + r.lech[i][1]); x.strokeStyle = dung ? (den ? '#059669' : '#D97706') : '#DC2626'; x.beginPath(); x.arc(u, v, Math.hypot(u1 - u, v1 - v), 0, 7); x.stroke(); });
    if (!luong) { c.hidden = false; video.hidden = true; $('may-cho').style.display = 'none'; phu.getContext('2d').clearRect(0, 0, phu.width, phu.height); }
  }
  async function docAnh(files) {
    tatCam(); let xong = 0; const hong = [];
    for (const f of files) {
      baoMay(`Đang đọc ảnh ${xong + hong.length + 1}/${files.length}`); await new Promise((r) => setTimeout(r, 20)); let bm; try { bm = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch (e) { hong.push(f.name); continue; }
      let r = null, a = null; for (const mx of [1500, 2200, 1000]) { a = lay(bm, bm.width, bm.height, mx); r = Phieu.doc(a, d, L); if (r) break; } if (bm.close) bm.close();
      if (!r) { hong.push(f.name); continue; } nhan(r, a, false); xong++; if (files.length > 1 && dang && !dang.canh.length) luuBai(); else if (files.length > 1 && dang) { const cu = kho.bai.find((x) => x.sbd && x.sbd === dang.b.sbd); const y = cu && JSON.stringify(cu.a) === JSON.stringify(dang.b.a) && cu.ma === dang.b.ma; if (!y || dang.canh.length > 1) dang.b.xem = 1; luuBai(!y); }
    }
    veKet(); baoMay(hong.length ? `Đọc được ${xong} bài. Không thấy đủ 4 ô vuông đen ở ${hong.length} ảnh: ${hong.slice(0, 3).join(', ')}${hong.length > 3 ? '...' : ''}` : files.length > 1 ? `Đã chấm ${xong} bài. Bài cần xem lại có dấu “xem lại” ở Bảng điểm.` : '');
  }
  $('b-cam').addEventListener('click', batCam); $('b-anh').addEventListener('click', () => { $('f-anh').value = ''; $('f-anh').click(); }); $('f-anh').addEventListener('change', (e) => { if (e.target.files.length) docAnh([...e.target.files]); });
  $('b-tay').addEventListener('click', () => { tatCam(); $('anh').hidden = true; $('may-cho').style.display = ''; const mas = Object.keys(d.c); dang = { b: { id: Date.now().toString(36), sbd: '', ma: mas[0], a: d.s.map((s) => s.no.map(() => (s.k === 'T' ? '----' : s.k === 'M' ? '-' : ''))), tl: '', co: d.s.map(() => []) }, canh: [], cho: true, tay: true }; veKet(); $('k-sbd').focus(); });

  // ================================================================ kết quả một bài
  const cham = (b) => Phieu.cham(d, b.ma, b.a, { deuY: kho.cd.deuY }); const ten = (sbd) => (sbd && kho.lop[+sbd - 1]) || ''; const tong = (b) => { const k = b.ma ? cham(b) : null; if (!k) return null; let t = k.diem + (parseFloat(String(b.tl).replace(',', '.')) || 0); const tr = kho.cd.tron; if (tr) t = Math.round(t / tr + 1e-9) * tr; return Math.round(t * 100) / 100; };
  function luuBai(giuCa) { const b = dang.b; const i = kho.bai.findIndex((x) => x.id === b.id || (!giuCa && b.sbd && x.sbd === b.sbd)); if (i >= 0) { if (!b.tl) b.tl = kho.bai[i].tl; kho.bai[i] = b; } else kho.bai.push(b); dang.cho = false; luu(); }
  function veKet() {
    const o = $('ket'); if (!dang) { o.innerHTML = '<h3>Kết quả</h3><p class="muted">Điểm của từng bài hiện ở đây ngay sau khi quét.</p>'; return; }
    const { b, canh } = dang; const k = b.ma ? cham(b) : null; const mas = Object.keys(d.c);
    o.innerHTML = `${k ? `<div class="diem-to"><b>${so(k.diem)}</b><span>điểm trắc nghiệm, đúng ${k.dung}/${k.tong} câu${dang.cho ? '' : '. Đã lưu'}</span></div>` : '<h3>Chọn mã đề để chấm</h3>'}
      <div class="dong"><label>Số báo danh<input class="input" id="k-sbd" inputmode="numeric" maxlength="3" value="${esc(b.sbd)}"></label><label>Mã đề<select class="input" id="k-ma"><option value="">Chọn</option>${mas.map((m) => `<option ${m === b.ma ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select></label></div>
      ${ten(b.sbd) ? `<p><b>${esc(ten(b.sbd))}</b></p>` : ''}${canh.length ? `<div class="canh">Xem lại: ${canh.map(esc).join('; ')}.</div>` : ''}
      ${d.s.map((s, si) => `<h4>${{ M: 'Trắc nghiệm', T: 'Đúng/Sai (a b c d)', S: 'Trả lời ngắn' }[s.k]}${s.t ? ', ' + esc(s.t) : ''}</h4>${dang.tay && s.k === 'M' ? `<input class="input go-nhanh" data-g="${si}" autocapitalize="characters" autocomplete="off" maxlength="${s.no.length}" value="${esc(b.a[si].join('').replace(/-+$/, ''))}" placeholder="Gõ liền: ABCDA..." aria-label="Gõ nhanh đáp án, câu bỏ trống gõ dấu cách">` : ''}<div class="cau ${s.k === 'M' ? '' : 'rong'}">${s.no.map((n, q) => { const t = b.a[si][q], c = k && k.ct[si][q]; const l = `${c ? (c.ty === 1 ? 'dung' : c.ty > 0 ? 'mot' : 'sai') : ''} ${b.co[si] && b.co[si].includes(q) ? 'nghi' : ''}`; return `<div class="${l}"><i>${n}</i>${s.k === 'M' ? `<select data-s="${si}" data-q="${q}" aria-label="Câu ${n}">${['-', ...'ABCDE'.slice(0, s.n[q] || 4)].concat(t === '*' ? ['*'] : []).map((x) => `<option value="${x}" ${x === t ? 'selected' : ''}>${x === '-' ? '–' : x === '*' ? '2 ô' : x}</option>`).join('')}</select>` : `<input data-s="${si}" data-q="${q}" value="${esc(t)}" maxlength="4" aria-label="Câu ${n}">`}${c && c.ty < 1 && c.k ? `<small>${esc(c.k)}</small>` : ''}</div>`; }).join('')}</div>`).join('')}
      <div class="row">${dang.cho ? '<button type="button" class="btn btn-primary" id="k-luu">Lưu bài này</button><button type="button" class="btn btn-light" id="k-bo">Bỏ</button>' : ''}</div>`;
    const sua = () => { if (!dang.cho) luuBai(); veKet(); }; $('k-sbd').addEventListener('change', (e) => { const v = e.target.value.replace(/\D/g, ''); b.sbd = v ? v.padStart(3, '0') : ''; dang.canh = dang.canh.filter((x) => !/số báo danh/.test(x)); const tr = b.sbd && kho.bai.find((x) => x.sbd === b.sbd && x.id !== b.id); if (tr) dang.canh.push(`số báo danh ${b.sbd} đã có bài, lưu sẽ thay bài cũ`); sua(); });
    $('k-ma').addEventListener('change', (e) => { b.ma = e.target.value; dang.canh = dang.canh.filter((x) => !/mã đề/.test(x)); sua(); });
    o.querySelectorAll('[data-q]').forEach((x) => x.addEventListener('change', () => { const si = +x.dataset.s, q = +x.dataset.q; let v = x.value.trim(); if (d.s[si].k === 'T') v = v.toUpperCase().replace(/D/g, 'Đ').replace(/[^ĐS]/g, '-').padEnd(4, '-').slice(0, 4); b.a[si][q] = v; if (b.co[si]) b.co[si] = b.co[si].filter((y) => y !== q); sua(); }));
    o.querySelectorAll('[data-g]').forEach((x) => x.addEventListener('change', () => { const si = +x.dataset.g; const v = x.value.toUpperCase().replace(/[^A-E]/g, '-'); b.a[si] = d.s[si].no.map((_, q) => { const c = v[q] || '-'; return 'ABCDE'.indexOf(c) < (d.s[si].n[q] || 4) ? c : '-'; }); sua(); }));
    if (dang.cho) { $('k-luu').addEventListener('click', () => { if (!b.ma) { dang.canh = ['hãy chọn mã đề trước khi lưu']; veKet(); return; } delete b.xem; luuBai(); veKet(); baoMay(luong ? 'Đã lưu. Đưa phiếu tiếp theo vào khung hình' : 'Đã lưu'); nghi = 0; }); $('k-bo').addEventListener('click', () => { dang = null; daLuu = ''; veKet(); }); }
  }

  // ================================================================ bảng điểm
  function hang() { const o = kho.bai.map((b) => ({ b, k: b.ma ? cham(b) : null })); const co = new Set(kho.bai.map((b) => b.sbd)); kho.lop.forEach((t, i) => { const s = String(i + 1).padStart(3, '0'); if (t && !co.has(s)) o.push({ vang: s, ten: t }); }); return o.sort((x, y) => (x.b ? x.b.sbd || '999' : x.vang).localeCompare(y.b ? y.b.sbd || '999' : y.vang)); }
  function veBang() {
    const h = hang(); $('bang').innerHTML = h.length ? `<thead><tr><th>SBD</th><th>Họ và tên</th><th>Mã đề</th><th>Câu đúng</th><th>Trắc nghiệm</th><th>Tự luận</th><th>Tổng</th><th></th></tr></thead><tbody>${h.map((x) => (x.vang ? `<tr class="vang"><td>${x.vang}</td><td class="trai">${esc(x.ten)}</td><td colspan="6">chưa có bài</td></tr>` : `<tr data-id="${x.b.id}"><td>${esc(x.b.sbd) || '?'}</td><td class="trai">${esc(ten(x.b.sbd))}${x.b.xem ? ' <span class="pill">xem lại</span>' : ''}</td><td>${esc(x.b.ma) || '?'}</td><td>${x.k ? `${x.k.dung}/${x.k.tong}` : ''}</td><td>${x.k ? so(x.k.diem) : ''}</td><td><input class="input" inputmode="decimal" value="${esc(x.b.tl)}" aria-label="Điểm tự luận"></td><td class="to">${x.k ? so(tong(x.b)) : ''}</td><td><button type="button" data-xem>Xem</button><button type="button" data-xoa>Xoá</button></td></tr>`)).join('')}</tbody>` : '<tbody><tr><td>Chưa có bài nào. Bài chấm xong sẽ hiện ở đây.</td></tr></tbody>';
    $('bang').querySelectorAll('tr[data-id]').forEach((tr) => { const b = kho.bai.find((x) => x.id === tr.dataset.id); tr.querySelector('input').addEventListener('change', (e) => { b.tl = e.target.value.trim(); luu(); veBang(); }); tr.querySelector('[data-xem]').addEventListener('click', () => { dang = { b, canh: [], cho: false }; delete b.xem; $('anh').hidden = true; document.querySelector('.tabs [data-t="quet"]').click(); veKet(); $('ket').scrollIntoView({ block: 'start' }); }); tr.querySelector('[data-xoa]').addEventListener('click', () => { if (confirm(`Xoá bài của ${ten(b.sbd) || 'số báo danh ' + (b.sbd || 'chưa rõ')}? Bài đã xoá không lấy lại được.`)) { kho.bai = kho.bai.filter((x) => x !== b); if (dang && dang.b === b) dang = null; luu(); veKet(); veBang(); } }); });
  }
  $('b-lop').addEventListener('click', () => { $('lop').hidden = !$('lop').hidden; $('ds-lop').value = kho.lop.join('\n'); }); $('b-luu-lop').addEventListener('click', () => { kho.lop = $('ds-lop').value.split('\n').map((s) => s.replace(/^\s*\d+\s*[.)\t]\s*/, '').trim()); while (kho.lop.length && !kho.lop[kho.lop.length - 1]) kho.lop.pop(); luu(); $('lop').hidden = true; veBang(); });
  $('b-xl').addEventListener('click', async () => {
    const h = hang(); if (!h.length) { alert('Chưa có bài nào để xuất.'); return; } const f = (x) => parseFloat(String(x).replace(',', '.')) || 0;
    const A = [['SBD', 'Họ và tên', 'Mã đề', 'Số câu đúng', 'Điểm trắc nghiệm', 'Điểm tự luận', 'Tổng điểm']]; h.forEach((x) => A.push(x.vang ? [x.vang, x.ten, '', '', '', '', 'chưa có bài'] : [x.b.sbd || '?', ten(x.b.sbd), x.b.ma, x.k ? `${x.k.dung}/${x.k.tong}` : '', x.k ? x.k.diem : '', x.b.tl === '' ? '' : f(x.b.tl), x.k ? tong(x.b) : '']));
    const B = [['SBD', 'Họ và tên', 'Mã đề', ...d.s.flatMap((s) => s.no.map((n) => (s.k === 'M' ? `${n}` : s.k === 'T' ? `ĐS ${n}` : `TLN ${n}`)))]]; h.filter((x) => x.b).forEach((x) => B.push([x.b.sbd || '?', ten(x.b.sbd), x.b.ma, ...x.b.a.flatMap((a) => a.map((t) => t || '-'))]));
    const C = [['Câu ở đề gốc', 'Loại câu', 'Số bài làm', 'Số em đúng', 'Tỉ lệ đúng (%)']]; theoCau().forEach((c) => C.push([c.n, { M: 'Trắc nghiệm', T: 'Đúng/Sai', S: 'Trả lời ngắn' }[c.k], c.t, c.d, Math.round((c.d * 100) / c.t)]));
    const u = await taoXlsx([{ name: 'Bảng điểm', rows: A }, { name: 'Bài làm', rows: B }, { name: 'Tỉ lệ đúng từng câu', rows: C }]); const l = URL.createObjectURL(new Blob([u], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); const a = document.createElement('a'); a.href = l; a.download = `Bảng điểm - ${d.t}.xlsx`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(l), 5000);
  });

  // ================================================================ thống kê
  function theoCau() { const m = {}; kho.bai.forEach((b) => { const k = b.ma && cham(b); if (!k || !d.d[b.ma]) return; k.ct.forEach((ct, si) => ct.forEach((c, q) => { const sq = d.d[b.ma][si][q]; const g = d.q.find((x) => x[0] === sq); const o = m[sq] = m[sq] || { n: g ? g[1] : sq, k: d.s[si].k, t: 0, d: 0, sq }; o.t++; if (c.ty === 1) o.d++; })); }); return Object.values(m).sort((a, b) => a.sq - b.sq); }
  function veTk() {
    const ds = kho.bai.filter((b) => b.ma).map(tong); const o = $('tk'); if (!ds.length) { o.innerHTML = '<div class="card"><p class="muted">Chấm vài bài rồi quay lại, ở đây sẽ có phổ điểm và những câu nhiều em sai.</p></div>'; return; }
    const tb = ds.reduce((a, b) => a + b, 0) / ds.length; const pho = Array(10).fill(0); ds.forEach((x) => { pho[Math.min(9, Math.max(0, Math.ceil(x) - 1))]++; }); const mx = Math.max(...pho); const c = theoCau().map((x) => Object.assign(x, { p: x.d / x.t })).sort((a, b) => a.p - b.p); const kh = c.filter((x) => x.p < 0.5).length; const o1 = (v, k, l) => `<div class="stat ${l || ''}"><div class="v">${v}</div><div class="k">${k}</div></div>`; const ten1 = (x) => `${x.k === 'T' ? 'Đ/S ' : x.k === 'S' ? 'TLN ' : 'Câu '}${x.n}`;
    o.innerHTML = `<div class="so">${o1(ds.length, 'bài đã chấm')}${o1(so(tb), 'điểm trung bình')}${o1(so(Math.max(...ds)), 'cao nhất')}${o1(so(Math.min(...ds)), 'thấp nhất')}${o1(Math.round((ds.filter((x) => x >= 5).length * 100) / ds.length) + '%', 'từ 5 điểm trở lên', 'good')}</div>
      <div class="tk2"><div class="card"><h3>Phổ điểm</h3><div class="cot">${pho.map((n, i) => `<div><em>${n || ''}</em><b style="height:${mx ? (n / mx) * 78 : 0}%"></b>${i}-${i + 1}</div>`).join('')}</div></div>
      <div class="card"><h3>Câu nhiều em sai</h3><p class="muted small" style="margin-bottom:10px">${kh ? `${kh} câu có dưới một nửa số em làm đúng, nên chữa trước.` : 'Không câu nào có dưới một nửa số em làm đúng.'} Số câu tính theo đề gốc.</p><div class="thanh">${c.slice(0, 12).map((x) => `<div class="${x.p < 0.5 ? 'yeu' : x.p < 0.75 ? 'vua' : ''}">${ten1(x)}<span><b style="width:${Math.round(x.p * 100)}%"></b></span>${Math.round(x.p * 100)}%</div>`).join('')}</div></div></div>`;
  }

  // ================================================================ cài đặt
  function veCd() {
    const o = $('cd'); o.innerHTML = `<div class="cdat"><h3>Điểm mỗi câu</h3>${d.s.map((s, i) => s.p.map(([n, p], j) => { const a = s.p.slice(0, j).reduce((x, y) => x + y[0], 0); return `<label class="h"><span>${{ M: 'Trắc nghiệm', T: 'Đúng/Sai', S: 'Trả lời ngắn' }[s.k]}, câu ${s.no[a]}${n > 1 ? ` đến ${s.no[a + n - 1]}` : ''}</span><input class="input" type="text" inputmode="decimal" data-i="${i}" data-j="${j}" value="${so(p, 4)}"></label>`; }).join('')).join('')}<p class="muted small">Tổng điểm tối đa phần chấm máy: <b>${so(Phieu.diemToiDa(d))}</b></p>
      ${d.s.some((s) => s.k === 'T') ? `<label class="check"><input type="checkbox" id="cd-y" ${kho.cd.deuY ? 'checked' : ''}><span><b>Đúng/Sai tính đều từng ý</b><small>Bỏ tích thì theo cách của Bộ: đúng 1 ý được 10%, 2 ý 25%, 3 ý 50%, 4 ý 100% điểm câu.</small></span></label>` : ''}
      <label class="h"><span>Làm tròn tổng điểm</span><select class="input" id="cd-tr"><option value="0">Không</option><option value="0.25">0,25</option><option value="0.5">0,5</option><option value="0.1">0,1</option></select></label>
      <h3>In thêm phiếu trả lời</h3><div class="row"><button type="button" class="btn btn-light" id="cd-in">Tải phiếu PDF</button></div>
      <h3>Dữ liệu trên máy này</h3><div class="row"><button type="button" class="btn btn-light" id="cd-xoa">Xoá ${kho.bai.length} bài đã chấm</button></div></div>`;
    $('cd-tr').value = String(kho.cd.tron || 0); o.querySelectorAll('[data-i]').forEach((x) => x.addEventListener('change', () => { const v = parseFloat(x.value.replace(',', '.')); if (v >= 0) d.s[+x.dataset.i].p[+x.dataset.j][1] = v; kho.cd.p = d.s.map((s) => s.p); luu(); veCd(); veKet(); })); const y = $('cd-y'); if (y) y.addEventListener('change', () => { kho.cd.deuY = y.checked; luu(); veKet(); }); $('cd-tr').addEventListener('change', (e) => { kho.cd.tron = +e.target.value; luu(); });
    $('cd-in').addEventListener('click', async () => { const u = await Phieu.taoPdf(d, d.t); const l = URL.createObjectURL(new Blob([u], { type: 'application/pdf' })); const a = document.createElement('a'); a.href = l; a.download = `Phiếu trả lời - ${d.t}.pdf`; a.click(); setTimeout(() => URL.revokeObjectURL(l), 5000); });
    $('cd-xoa').addEventListener('click', () => { if (kho.bai.length && confirm(`Xoá cả ${kho.bai.length} bài đã chấm của đề này? Nên tải Excel trước, vì xoá rồi không lấy lại được.`)) { kho.bai = []; dang = null; luu(); veKet(); veBang(); veCd(); } });
  }

  const vao = async () => { const g = location.hash.slice(1); if (!(g && /^[zj][\w-]+$/.test(g) && (await moDe(g)))) { $('chon-de').hidden = false; $('cham').hidden = true; veDs(); } };
  window.addEventListener('hashchange', () => { if (location.hash.slice(1) !== goi) { tatCam(); vao(); } }); window.addEventListener('pagehide', tatCam); vao();
})();
