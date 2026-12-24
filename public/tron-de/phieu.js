/**
 * PHIẾU TRẢ LỜI TRẮC NGHIỆM: vẽ phiếu, tạo PDF và đọc phiếu từ ảnh chụp.
 * Bản vẽ và phần đọc dùng chung một hàm bố trí nên ô nào in ra ở đâu thì đọc đúng ở đó.
 * Tác giả: Thầy giáo Đinh Văn Thành (0915.213717) - dekiemtraso.com
 */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Phieu = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const L4 = ['A', 'B', 'C', 'D', 'E'];
  const MOC = 5;            // cạnh ô vuông định vị, mm
  const SO = ['-', ',', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

  /** Bố trí phiếu, đơn vị mm. d là dữ liệu chấm (gradeData). Thử khổ A5 trước, không đủ chỗ thì dùng A4. */
  function boTri(d) {
    const ma = Math.max(...Object.keys(d.c).map((c) => c.length)); const maSo = Object.keys(d.c).every((c) => /^\d+$/.test(c)) ? Math.min(ma, 4) : 0;
    const thu = (W, H) => {
      const L = { W, H, b: [], t: [], l: [], r: [], maSo, sbd: 3 }; const lx = 8, rx = W - 8, rong = rx - lx; const p = 5, R = 1.95;
      const chu = (x, y, s, o) => L.t.push(Object.assign({ x, y, s, c: 3 }, o)); const o = (x, y, key, nhan) => L.b.push(Object.assign({ x, y, r: R, nhan }, key));
      chu(W / 2, 12.6, 'PHIẾU TRẢ LỜI TRẮC NGHIỆM', { c: 4.6, b: 1, a: 'c' }); L.t.push({ x: W / 2, y: 17.2, s: '@TEN', c: 2.9, a: 'c' });
      chu(lx, 24.5, 'Họ và tên:'); L.l.push([lx + 17, 25, rx - 40, 25]); chu(rx - 38, 24.5, 'Lớp:'); L.l.push([rx - 30, 25, rx, 25]);
      chu(lx, 31.5, 'Trường:'); L.l.push([lx + 14, 32, rx - 40, 32]); chu(rx - 38, 31.5, 'Điểm:'); L.r.push([rx - 28, 27.6, 28, 6.4]);
      // số báo danh và mã đề
      let y = 37; const y0 = y; let x = lx + 4; const cot = (ten, n, id) => {
        chu(x + (n * p) / 2 - p / 2, y + 2.6, ten, { b: 1, a: 'c', c: 2.9 });
        for (let c = 0; c < n; c++) { L.r.push([x + c * p - 2.3, y + 4, 4.6, 5]); for (let k = 0; k < 10; k++) o(x + c * p, y + 12.5 + k * 4.7, { id, c, k }, String(k)); }
        x += n * p + 6;
      };
      cot('Số báo danh', 3, 'sbd'); if (maSo) cot('Mã đề', maSo, 'ma'); else { chu(x, y + 2.6, 'Mã đề:', { b: 1 }); L.l.push([x + 12, y + 3, x + 30, y + 3]); x += 34; }
      const hx = x + 1; const hd = ['Tô kín ô bằng bút chì hoặc bút mực đậm.', 'Mỗi câu chỉ tô một ô. Tô sai thì tẩy sạch.', 'Số báo danh ghi đủ 3 số, ví dụ 007.', 'Không viết, không gấp vào 4 ô vuông đen ở góc.'];
      hd.forEach((s, i) => chu(hx, y + 5 + i * 4.6, '• ' + s, { c: 2.7, w: rx - hx })); chu(hx, y + 26, 'Tô đúng:', { c: 2.7 }); L.t.push({ x: hx + 15, y: y + 25.1, s: '@TO', c: R }); chu(hx + 21, y + 26, 'Tô sai:', { c: 2.7 }); L.t.push({ x: hx + 34, y: y + 25.1, s: '@SAI', c: R });
      y = y0 + 12.5 + 9 * 4.7 + 5.5;
      d.s.forEach((g, si) => {
        const ten = { M: 'TRẮC NGHIỆM', T: 'ĐÚNG / SAI', S: 'TRẢ LỜI NGẮN' }[g.k] + (g.t ? ` - ${g.t}` : ''); L.l.push([lx, y - 1.2, rx, y - 1.2]); chu(lx, y + 2.6, ten, { b: 1, c: 2.9 }); y += 6.4;
        if (g.k === 'M') {
          const n = Math.max(...g.n), wC = 7.5 + n * 5.3 + 3; const nc = Math.max(1, Math.floor((rong + 3) / wC)); const h = Math.ceil(Math.max(5, Math.ceil(g.no.length / nc)) / 5) * 5; const wd = rong / nc; let day = y;
          g.no.forEach((so, i) => { const c = Math.floor(i / h), r = i % h; const yy = y + 1 + r * 4.9 + Math.floor(r / 5) * 1.2, xx = lx + c * wd; chu(xx + 5, yy + 1, String(so), { b: 1, a: 'r', c: 2.9 }); for (let k = 0; k < g.n[i]; k++) o(xx + 9 + k * 5.3, yy, { s: si, q: i, k }, L4[k]); day = Math.max(day, yy); });
          y = day + 5.2;
        } else if (g.k === 'T') {
          const wq = 17, nc = Math.min(g.no.length, Math.floor(rong / wq)); const wd = rong / Math.max(nc, 4);
          g.no.forEach((so, i) => { const c = i % nc, r = Math.floor(i / nc); const xx = lx + c * wd, yy = y + r * 28; chu(xx + 7.5, yy + 0.6, `Câu ${so}`, { b: 1, c: 2.7, a: 'c' }); chu(xx + 6.5, yy + 3.6, 'Đ', { c: 2.4, a: 'c' }); chu(xx + 11.9, yy + 3.6, 'S', { c: 2.4, a: 'c' }); for (let k = 0; k < 4; k++) { chu(xx + 2.4, yy + 7.3 + k * 4.8, 'abcd'[k], { c: 2.8, b: 1, a: 'c' }); o(xx + 6.5, yy + 6.4 + k * 4.8, { s: si, q: i, v: k, k: 0 }, 'Đ'); o(xx + 11.9, yy + 6.4 + k * 4.8, { s: si, q: i, v: k, k: 1 }, 'S'); } });
          y += Math.ceil(g.no.length / nc) * 28 + 0.5;
        } else {
          const wq = 21.5, nc = Math.min(g.no.length, Math.floor((rong + 2) / wq)); const wd = rong / Math.max(nc, 4);
          g.no.forEach((so, i) => { const c = i % nc, r = Math.floor(i / nc); const xx = lx + c * wd + 2.4, yy = y + r * 66; chu(xx + 7, yy + 0.6, `Câu ${so}`, { b: 1, c: 2.7, a: 'c' }); for (let v = 0; v < 4; v++) { L.r.push([xx + v * 4.7 - 2.1, yy + 1.8, 4.2, 4.6]); SO.forEach((s, k) => { if ((k === 0 && v) || (k === 1 && (v === 0 || v === 3))) return; o(xx + v * 4.7, yy + 9.4 + k * 4.55, { s: si, q: i, v, k }, s); }); } });
          y += Math.ceil(g.no.length / nc) * 66 + 0.5;
        }
      });
      L.day = y; return L;
    };
    const a = thu(148.5, 210); if (a.day <= 201) { a.kho = 'A5'; return a; }
    const b = thu(210, 297); b.kho = 'A4'; b.qua = b.day > 288; return b;
  }
  const mocDinhVi = (L) => { const a = 6, m = MOC / 2; return [[a + m, a + m], [L.W - a - m, a + m], [L.W - a - m, L.H - a - m], [a + m, L.H - a - m]]; };
  const VACH = [13, 6.6, 6, 2.2];   // vạch cạnh ô vuông góc trên trái, để biết chiều của phiếu

  /** Vẽ phiếu lên canvas. k: số điểm ảnh trên mm. */
  function ve(ctx, L, k, o) {
    o = o || {}; const X = (o.x || 0) * k, Y = (o.y || 0) * k; ctx.save(); ctx.translate(X, Y); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, L.W * k, L.H * k); ctx.fillStyle = '#000'; ctx.strokeStyle = '#000';
    for (const [x, y] of mocDinhVi(L)) ctx.fillRect((x - MOC / 2) * k, (y - MOC / 2) * k, MOC * k, MOC * k); ctx.fillRect(VACH[0] * k, VACH[1] * k, VACH[2] * k, VACH[3] * k);
    const font = (c, b) => { ctx.font = `${b ? '700 ' : ''}${c * k}px Arial, "Liberation Sans", Helvetica, sans-serif`; }; ctx.lineWidth = 0.22 * k;
    for (const [a, b, c, d] of L.l) { ctx.beginPath(); ctx.moveTo(a * k, b * k); ctx.lineTo(c * k, d * k); ctx.stroke(); } for (const [a, b, c, d] of L.r) ctx.strokeRect(a * k, b * k, c * k, d * k);
    const tron = (x, y, r) => { ctx.beginPath(); ctx.arc(x * k, y * k, r * k, 0, Math.PI * 2); };
    for (const t of L.t) {
      if (t.s === '@TO') { tron(t.x, t.y, t.c); ctx.fill(); continue; }
      if (t.s === '@SAI') { for (let i = 0; i < 2; i++) { tron(t.x + i * 5, t.y, t.c); ctx.stroke(); } ctx.beginPath(); ctx.moveTo((t.x - 1.2) * k, (t.y - 1.2) * k); ctx.lineTo((t.x + 1.2) * k, (t.y + 1.2) * k); ctx.moveTo((t.x + 1.2) * k, (t.y - 1.2) * k); ctx.lineTo((t.x - 1.2) * k, (t.y + 1.2) * k); ctx.stroke(); tron(t.x + 5, t.y, 0.7); ctx.fill(); continue; }
      const s = t.s === '@TEN' ? o.ten || '' : t.s; font(t.c, t.b); ctx.textAlign = t.a === 'c' ? 'center' : t.a === 'r' ? 'right' : 'left'; let c = t.c; while (t.s === '@TEN' && c > 1.8 && ctx.measureText(s).width > (L.W - 50) * k) { c -= 0.1; font(c, t.b); }
      if (t.w && ctx.measureText(s).width > t.w * k) { const w = s.split(' '); let d = '', y = t.y; for (const x of w) { if (d && ctx.measureText(d + ' ' + x).width > t.w * k) { ctx.fillText(d, t.x * k, y * k); y += t.c * 1.05; d = '  ' + x; } else d = d ? d + ' ' + x : x; } ctx.fillText(d, t.x * k, y * k); } else ctx.fillText(s, t.x * k, t.y * k);
    }
    ctx.textAlign = 'center';
    for (const b of L.b) {
      const to = b.id === 'ma' && o.ma && String(o.ma).padStart(L.maSo, '0')[b.c] === String(b.k); tron(b.x, b.y, b.r); ctx.lineWidth = 0.2 * k; ctx.strokeStyle = '#444'; if (to) { ctx.fillStyle = '#000'; ctx.fill(); } ctx.stroke();
      if (!to) { ctx.fillStyle = '#777'; font(2.35, 0); ctx.fillText(b.nhan, b.x * k, (b.y + 0.85) * k); }
    }
    ctx.fillStyle = '#000'; if (o.ma && L.maSo) { font(3.4, 1); const c0 = L.b.find((b) => b.id === 'ma' && b.k === 0); String(o.ma).padStart(L.maSo, '0').split('').forEach((s, i) => ctx.fillText(s, (c0.x + i * 5) * k, (c0.y - 4.9) * k)); }
    ctx.restore();
  }

  /** PDF gọn: mỗi trang là một ảnh JPEG. */
  function pdf(trang, wmm, hmm) {
    const enc = new TextEncoder(); const ph = []; let vt = 0; const dc = []; const ghi = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; ph.push(b); vt += b.length; }; const pt = (m) => ((m * 72) / 25.4).toFixed(2);
    const obj = (n, s) => { dc[n] = vt; ghi(`${n} 0 obj\n${s}\nendobj\n`); }; ghi('%PDF-1.4\n%\u00e2\u00e3\n'); const N = trang.length;
    obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${N}/Kids[${trang.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
    trang.forEach((t, i) => { const a = 3 + i * 3; obj(a, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${pt(wmm)} ${pt(hmm)}]/Resources<</XObject<</I ${a + 2} 0 R>>>>/Contents ${a + 1} 0 R>>`); const c = `q ${pt(wmm)} 0 0 ${pt(hmm)} 0 0 cm /I Do Q`; obj(a + 1, `<</Length ${c.length}>>stream\n${c}\nendstream`); dc[a + 2] = vt; ghi(`${a + 2} 0 obj\n<</Type/XObject/Subtype/Image/Width ${t.w}/Height ${t.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${t.data.length}>>stream\n`); ghi(t.data); ghi('\nendstream\nendobj\n'); });
    const x = vt; const M = 3 + N * 3; ghi(`xref\n0 ${M}\n0000000000 65535 f \n${dc.slice(1).map((v) => String(v).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${M}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
    const o = new Uint8Array(vt); let k = 0; for (const b of ph) { o.set(b, k); k += b.length; } return o;
  }
  /** Mỗi mã đề một trang A4, đã tô sẵn mã đề. Khổ A5 thì hai phiếu trên một trang ngang. */
  async function taoPdf(d, ten) {
    const L = boTri(d); const k = 200 / 25.4; const doi = L.kho === 'A5'; const wmm = doi ? 297 : 210, hmm = doi ? 210 : 297; const tr = []; const mas = L.maSo ? Object.keys(d.c) : [''];
    for (const ma of mas) {
      const c = document.createElement('canvas'); c.width = Math.round(wmm * k); c.height = Math.round(hmm * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      ve(x, L, k, { ten, ma }); if (doi) { ve(x, L, k, { ten, ma, x: 148.5 }); x.setLineDash([6, 8]); x.strokeStyle = '#999'; x.lineWidth = 1; x.beginPath(); x.moveTo(148.5 * k, 0); x.lineTo(148.5 * k, c.height); x.stroke(); }
      const bl = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88)); tr.push({ w: c.width, h: c.height, data: new Uint8Array(await bl.arrayBuffer()) });
    }
    return pdf(tr, wmm, hmm);
  }

  // =================================================================== ĐỌC PHIẾU
  /** Biến đổi phối cảnh từ 4 điểm mm sang 4 điểm ảnh. */
  function phoiCanh(a, b) {
    const A = []; for (let i = 0; i < 4; i++) { const [x, y] = a[i], [u, v] = b[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); }
    for (let c = 0; c < 8; c++) { let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; if (Math.abs(A[p][c]) < 1e-9) return null; [A[c], A[p]] = [A[p], A[c]]; for (let r = 0; r < 8; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let j = c; j < 9; j++) A[r][j] -= f * A[c][j]; } }
    const h = A.map((r, i) => r[8] / r[i]); return (x, y) => { const w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; };
  }
  /** Tìm các khối đen gần vuông. */
  function timKhoi(g, w, h) {
    const I = new Float64Array((w + 1) * (h + 1)); for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += g[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + s; } }
    const R = Math.round(Math.max(w, h) / 14); const B = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) { const y0 = Math.max(0, y - R), y1 = Math.min(h, y + R + 1); for (let x = 0; x < w; x++) { const x0 = Math.max(0, x - R), x1 = Math.min(w, x + R + 1); const m = (I[y1 * (w + 1) + x1] - I[y0 * (w + 1) + x1] - I[y1 * (w + 1) + x0] + I[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0)); if (g[y * w + x] < m * 0.7) B[y * w + x] = 1; } }
    const st = new Int32Array(w * h); const out = []; const S = Math.max(w, h), mn = S * 0.009, mx = S * 0.07;
    for (let i = 0; i < w * h; i++) {
      if (B[i] !== 1) continue; let n = 0; st[n++] = i; B[i] = 2; let a = 0, x0 = w, x1 = 0, y0 = h, y1 = 0, sx = 0, sy = 0;
      while (n) { const p = st[--n]; const x = p % w, y = (p - x) / w; a++; sx += x; sy += y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (x && B[p - 1] === 1) { B[p - 1] = 2; st[n++] = p - 1; } if (x < w - 1 && B[p + 1] === 1) { B[p + 1] = 2; st[n++] = p + 1; } if (y && B[p - w] === 1) { B[p - w] = 2; st[n++] = p - w; } if (y < h - 1 && B[p + w] === 1) { B[p + w] = 2; st[n++] = p + w; } }
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1; if (bw < mn || bh < mn || bw > mx || bh > mx || bw / bh > 1.8 || bh / bw > 1.8) continue; const f = a / (bw * bh); if (f < 0.52) continue; out.push({ x: sx / a, y: sy / a, a, f });
    }
    return out;
  }
  const lay = (g, w, h, x, y) => { x = Math.round(x); y = Math.round(y); return x < 0 || y < 0 || x >= w || y >= h ? 255 : g[y * w + x]; };

  /** Đọc phiếu. anh: { g: Uint8Array xám, w, h }. Trả về null nếu không thấy đủ 4 ô vuông. */
  function doc(anh, d, L) {
    L = L || boTri(d); const { g, w, h } = anh; const K = timKhoi(g, w, h); if (K.length < 4) return null;
    const M = mocDinhVi(L); const huong = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; const nhom = huong.map(([a, b]) => K.slice().sort((p, q) => a * q.x + b * q.y - (a * p.x + b * p.y)).slice(0, 7));
    let best = null; const tl = L.H / L.W; const vongDen = (T, bs) => { let s = 0; for (const b of bs) { let den = 0, trong = 0; for (let k = 0; k < 12; k++) { const c = Math.cos((k * Math.PI) / 6), n = Math.sin((k * Math.PI) / 6); const [x, y] = T(b.x + b.r * c, b.y + b.r * n), [u, v] = T(b.x + b.r * 1.22 * c, b.y + b.r * 1.22 * n); den += lay(g, w, h, x, y); trong += lay(g, w, h, u, v); } if (trong - den > 12 * 8) s++; } return s / bs.length; };
    const mau = L.b.filter((b, i) => i % Math.max(1, Math.floor(L.b.length / 60)) === 0);
    for (const a of nhom[0]) for (const b of nhom[1]) for (const c of nhom[2]) for (const e of nhom[3]) {
      if (a === b || b === c || c === e || a === c || b === e || a === e) continue; const q = [a, b, c, e]; const S = q.map((p) => p.a); if (Math.max(...S) > 3.2 * Math.min(...S)) continue;
      const D = (p, r) => Math.hypot(p.x - r.x, p.y - r.y); const tr = D(a, b), du = D(e, c), tra = D(a, e), ph = D(b, c); if (Math.max(tr, du) > 1.6 * Math.min(tr, du) || Math.max(tra, ph) > 1.6 * Math.min(tra, ph)) continue;
      const t = (tra + ph) / (tr + du); const doc1 = Math.abs(Math.log(t / tl)) < 0.3, ngang = Math.abs(Math.log(t * tl)) < 0.3; if (!doc1 && !ngang) continue; if ((tr + du) * (tra + ph) < 0.35 * w * h) continue;
      const canh = Math.sqrt(S.reduce((x, y) => x + y, 0) / 4) / Math.sqrt((((tr + du) / 2) * ((tra + ph) / 2)) / ((L.W - 17) * (L.H - 17))); if (canh < 3.4 || canh > 6.8) continue;   // cạnh ô vuông phải cỡ 5 mm
      for (const xoay of doc1 ? [0, 2] : [1, 3]) {
        const T = phoiCanh(M, [0, 1, 2, 3].map((i) => { const p = q[(i + xoay) % 4]; return [p.x, p.y]; })); if (!T) continue; const tb = (x, y, ww, hh) => { let s = 0; for (let i = 0; i < 9; i++) { const [u, v] = T(x + (ww * ((i % 3) + 0.5)) / 3, y + (hh * (Math.floor(i / 3) + 0.5)) / 3); s += lay(g, w, h, u, v); } return s / 9; };
        const vach = tb(...VACH), nen = tb(VACH[0], VACH[1] + 4.2, VACH[2], 1); if (vach > nen * 0.7) continue; // diện tích bốn ô vuông phải khớp với phép chiếu, nhờ vậy không nhầm ô tròn đã tô với ô vuông định vị
        let lk = 0; M.forEach(([x, y], i) => { const [ax, ay] = T(x - MOC / 2, y), [bx, by] = T(x + MOC / 2, y), [cx, cy] = T(x, y - MOC / 2), [dx, dy] = T(x, y + MOC / 2); lk += Math.abs(Math.log(q[(i + xoay) % 4].a / Math.max(1, Math.hypot(bx - ax, by - ay) * Math.hypot(dx - cx, dy - cy)))); });
        const s = vongDen(T, mau); const tong = s - lk * 0.6; if (!best || tong > best.tong) best = { s, tong, T, q };
      }
    }
    if (!best || best.s < 0.1) return null;
    // chỉnh lệch nhỏ theo từng cụm ô (giấy cong, máy ảnh méo)
    const cum = {}; L.b.forEach((b, i) => { const k = b.id ? `${b.id}${Math.floor(b.k / 5)}` : `${b.s}_${Math.floor(b.x / 32)}_${Math.floor(b.y / 24)}`; (cum[k] = cum[k] || []).push(i); }); const lech = new Array(L.b.length); const ds = Object.values(cum);
    const diem = (ix, dx, dy) => { let s = 0; for (const i of ix) { const b = L.b[i]; for (let k = 0; k < 12; k++) { const c = Math.cos((k * Math.PI) / 6), n = Math.sin((k * Math.PI) / 6); const [x, y] = best.T(b.x + dx + b.r * c, b.y + dy + b.r * n), [u, v] = best.T(b.x + dx + b.r * 1.25 * c, b.y + dy + b.r * 1.25 * n); s += Math.min(60, lay(g, w, h, u, v) - lay(g, w, h, x, y)); } } return s / ix.length; };
    for (const ix of ds) { let bd = [0, 0], bs = diem(ix, 0, 0) + 12; for (const buoc of [0.7, 0.35]) { const [cx, cy] = bd; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const s = diem(ix, cx + i * buoc, cy + j * buoc) - (Math.abs(cx + i * buoc) + Math.abs(cy + j * buoc)) * 6; if (s > bs) { bs = s; bd = [cx + i * buoc, cy + j * buoc]; } } } ix.forEach((i) => { lech[i] = bd; }); }
    // độ đậm từng ô so với nền giấy ngay cạnh
    const F = L.b.map((b, i) => {
      const [dx, dy] = lech[i]; const n = []; for (let k = 0; k < 16; k++) { const c = Math.cos((k * Math.PI) / 8), s = Math.sin((k * Math.PI) / 8); const [x, y] = best.T(b.x + dx + b.r * 1.3 * c, b.y + dy + b.r * 1.3 * s); n.push(lay(g, w, h, x, y)); } n.sort((x, y) => x - y); const nen = Math.max(30, n[11]);
      let s = 0, m = 0; for (let yy = -4; yy <= 4; yy++) for (let xx = -4; xx <= 4; xx++) { if (xx * xx + yy * yy > 17) continue; const [x, y] = best.T(b.x + dx + (xx / 4) * b.r * 0.74, b.y + dy + (yy / 4) * b.r * 0.74); s += lay(g, w, h, x, y); m++; } return Math.max(0, 1 - s / m / nen);
    });
    // ngưỡng: tách nhóm ô trống và nhóm ô đã tô
    const sx = F.slice().sort((a, b) => a - b); const trong = sx[Math.floor(sx.length * 0.45)]; let ng = trong + 0.2, hv = 0; for (let i = Math.floor(sx.length * 0.5); i < sx.length - 1; i++) { const k = sx[i + 1] - sx[i]; const v = k * (1 - Math.abs((sx[i] + sx[i + 1]) / 2 - trong - 0.28)); if (sx[i] > trong + 0.04 && sx[i + 1] > trong + 0.16 && v > hv) { hv = v; ng = (sx[i] + sx[i + 1]) / 2; } } ng = Math.min(Math.max(ng, trong + 0.13), trong + 0.34);
    const chon = (loc) => { const v = []; L.b.forEach((b, i) => { if (loc(b)) v.push([F[i], b.k]); }); v.sort((x, y) => y[0] - x[0]); const [m1, k1] = v[0], m2 = v[1] ? v[1][0] : 0; if (m1 < ng) return m1 > trong + 0.1 && m1 - m2 > 0.07 ? { k: k1, mo: 1 } : { k: -1 }; if (m2 >= ng && m2 > trong + (m1 - trong) * 0.62) return { k: -2 }; return { k: k1, mo: m1 < ng + 0.03 || (m2 >= ng && m2 > trong + (m1 - trong) * 0.45) ? 1 : 0 }; };
    const R0 = { ma: '', sbd: '', a: [], co: [], T: best.T, L, F, ng, lech, tin: best.s }; const so = (id, n) => { let s = ''; for (let c = 0; c < n; c++) { const r = chon((b) => b.id === id && b.c === c); s += r.k >= 0 ? r.k : '?'; } return s; };
    R0.sbd = so('sbd', L.sbd); if (L.maSo) { // mã đề in sẵn: so với các mã có thật, mã nào khớp rõ nhất thì lấy
      const o = {}; L.b.forEach((b, i) => { if (b.id === 'ma') o[b.c + '_' + b.k] = F[i]; }); const ds2 = Object.keys(d.c).map((c) => { const p = c.padStart(L.maSo, '0'); let t = 0; for (let j = 0; j < L.maSo; j++) t += o[j + '_' + p[j]] - Math.max(...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((x) => String(x) !== p[j]).map((x) => o[j + '_' + x])); return [t / L.maSo, c]; }).sort((x, y) => y[0] - x[0]);
      R0.ma = ds2[0][0] > 0.08 && (!ds2[1] || ds2[0][0] - ds2[1][0] > 0.06) ? ds2[0][1] : ''; R0.maDoc = so('ma', L.maSo);
    }
    d.s.forEach((sec, si) => {
      const tl1 = [], co = []; const xem = (q, r) => { if (r.k === -2) co.push([q, 'tô nhiều ô']); else if (r.mo) co.push([q, 'tô mờ']); };
      sec.no.forEach((_, q) => {
        if (sec.k === 'M') { const r = chon((b) => b.s === si && b.q === q); xem(q, r); tl1.push(r.k >= 0 ? L4[r.k] : r.k === -2 ? '*' : '-'); }
        else if (sec.k === 'T') { let s = ''; for (let y = 0; y < 4; y++) { const r = chon((b) => b.s === si && b.q === q && b.v === y); xem(q, r); s += r.k === 0 ? 'Đ' : r.k === 1 ? 'S' : r.k === -2 ? '*' : '-'; } tl1.push(s); }
        else { let s = ''; for (let y = 0; y < 4; y++) { const r = chon((b) => b.s === si && b.q === q && b.v === y); xem(q, r); if (r.k >= 0) s += SO[r.k]; else if (r.k === -2) s += '*'; } tl1.push(s); }
      });
      R0.a.push(tl1); R0.co.push(co);
    });
    return R0;
  }

  // =================================================================== CHẤM ĐIỂM
  const BAC = [0, 0.1, 0.25, 0.5, 1];   // số ý đúng của một câu Đúng/Sai và phần điểm được hưởng
  const chuan = (s) => String(s || '').trim().replace(/\./g, ',').replace(/^(-?)0+(?=\d)/, '$1').replace(/(,\d*?)0+$/, '$1').replace(/,$/, '');
  /** a: trả lời theo từng phần; trả về điểm và đúng sai từng câu. */
  function cham(d, ma, a, cd) {
    const K = d.c[ma]; if (!K) return null; cd = cd || {}; let diem = 0, dung = 0, tong = 0; const ct = [];
    d.s.forEach((sec, si) => {
      const kq = sec.k === 'S' ? K[si].split('|') : sec.k === 'T' ? K[si].match(/.{4}/g) || [] : K[si].split(''); const dg = diemCau(sec);
      ct.push(sec.no.map((_, q) => {
        const t = (a[si] || [])[q] || ''; let ty = 0; if (sec.k === 'M') ty = kq[q] !== '?' && t === kq[q] ? 1 : 0; else if (sec.k === 'S') ty = kq[q] && chuan(t) === chuan(kq[q]) ? 1 : 0; else { const n = [0, 1, 2, 3].filter((y) => t[y] === kq[q][y] && kq[q][y] !== '?').length; ty = cd.deuY ? n / 4 : BAC[n]; }
        tong++; if (ty === 1) dung++; diem += ty * dg[q]; return { t, k: kq[q], ty };
      }));
    });
    return { diem: Math.round(diem * 100) / 100, dung, tong, ct };
  }
  function diemCau(sec) { const o = []; for (const [n, p] of sec.p) for (let i = 0; i < n; i++) o.push(p); return o; }
  const diemToiDa = (d) => Math.round(d.s.reduce((s, x) => s + diemCau(x).reduce((a, b) => a + b, 0), 0) * 100) / 100;
  /** Chỗ nào đề gốc không ghi điểm thì chia đều phần còn lại của thang 10. */
  function chiaDiem(d, tong) { const o = []; d.s.forEach((x) => x.p.forEach((p) => { if (!p[1]) o.push(p); })); if (!o.length) return d; const con = Math.max(0, (tong || 10) - diemToiDa(d)); const n = o.reduce((s, p) => s + p[0], 0); o.forEach((p) => { p[1] = +(con / n).toFixed(4); }); return d; }

  return { boTri, ve, pdf, taoPdf, doc, cham, diemCau, diemToiDa, chiaDiem, mocDinhVi, SO, BAC };
});
