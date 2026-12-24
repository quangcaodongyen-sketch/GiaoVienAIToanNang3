/** Gói dữ liệu chấm vào đường dẫn: chỉ có số câu, đáp án và thứ tự câu, không có nội dung đề. */
(function (root) {
  'use strict';
  const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const un64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const qua = async (u, S) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(S)).arrayBuffer());
  const gon = (d) => { const o = Object.assign({}, d); o.q = d.q.map((x) => x[1]); o.d = {}; for (const c of Object.keys(d.d)) o.d[c] = d.d[c].map((a) => (d.q.length < 80 ? String.fromCharCode(...a.map((x) => 40 + x)) : a)); return o; };
  const no = (o) => { const d = Object.assign({}, o); d.q = (o.q || []).map((n, i) => (Array.isArray(n) ? n : [i + 1, n, 0])); d.d = {}; for (const c of Object.keys(o.d || {})) d.d[c] = o.d[c].map((a) => (typeof a === 'string' ? [...a].map((x) => x.charCodeAt(0) - 40) : a)); return d; };
  root.Goi = {
    async nen(d) { const u = new TextEncoder().encode(JSON.stringify(gon(d))); if (typeof CompressionStream === 'function') { try { return 'z' + b64(await qua(u, new CompressionStream('deflate-raw'))); } catch (e) { /* trình duyệt cũ */ } } return 'j' + b64(u); },
    async mo(s) { const u = un64(s.slice(1)); return no(JSON.parse(new TextDecoder().decode(s[0] === 'z' ? await qua(u, new DecompressionStream('deflate-raw')) : u))); },
    kiem(d) { return !!d && Array.isArray(d.s) && d.s.length > 0 && !!d.c && Object.keys(d.c).length > 0 && d.s.every((x) => 'MTS'.includes(x.k) && Array.isArray(x.no) && Array.isArray(x.p)); },
    /** Mã QR thành ảnh SVG, trả về null nếu dữ liệu quá dài. */
    qr(text, px) { try { const q = root.qrcode(0, 'L'); q.addData(text, 'Byte'); q.make(); const n = q.getModuleCount(); if (n > 129) return null; let p = ''; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) p += `M${c + 4} ${r + 4}h1v1h-1z`; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 8} ${n + 8}" width="${px}" height="${px}" role="img" aria-label="Mã QR mở trang chấm bài"><path fill="#fff" d="M0 0h${n + 8}v${n + 8}H0z"/><path d="${p}"/></svg>`; } catch (e) { return null; } },
  };
})(self);
