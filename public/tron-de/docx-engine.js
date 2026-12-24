/**
 * TRỘN ĐỀ KIỂM TRA CÁC MÔN PRO - Lõi đọc và trộn đề v4 (bản 7.0)
 * Tác giả: Thầy giáo Đinh Văn Thành (0915.213717) - dekiemtraso.com
 *
 *  1. Tách tệp Word thành: ma trận/đặc tả, từng đề (một tệp có thể chứa nhiều mã đề), hướng dẫn chấm.
 *  2. Nhận câu: trắc nghiệm 2-5 lựa chọn (cùng dòng với câu hỏi, nhiều dòng, trong bảng), Đúng/Sai (đoạn văn hoặc bảng), trả lời ngắn, tự luận.
 *  3. Đáp án: chữ tô đỏ, gạch chân chữ cái, tô nền, dòng "Đáp án: ...", bảng đáp án theo từng mã đề. Không tự đoán.
 *  4. Trộn theo từng nhóm câu dùng chung ngữ liệu; bài nghe và bài điền từ có đánh số giữ nguyên thứ tự câu.
 *  5. Có thể bốc ngẫu nhiên N trên M câu, chia đều theo mức độ NB, TH, VD, VDC.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('jszip'), require('@xmldom/xmldom'));
  else root.SmartExamEngine = factory(root.JSZip, null);
})(typeof self !== 'undefined' ? self : this, function (JSZip, xmldom) {
  'use strict';
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const M = 'http://schemas.openxmlformats.org/officeDocument/2006/math';
  const MC = 'http://schemas.openxmlformats.org/markup-compatibility/2006';
  const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const LETTERS = ['A', 'B', 'C', 'D', 'E'];
  const KIND = { MCQ: 'MCQ', TF: 'TF', SHORT: 'SHORT', ESSAY: 'ESSAY' };
  const KIND_LABEL = { MCQ: 'Trắc nghiệm', TF: 'Đúng/Sai', SHORT: 'Trả lời ngắn', ESSAY: 'Tự luận' };
  const LEVELS = ['NB', 'TH', 'VD', 'VDC'];
  const TNR = '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>';
  const VIS = '\u2063';   // một công thức hoặc một hình tính là một kí tự
  const DOMParserImpl = xmldom ? xmldom.DOMParser : DOMParser;
  const XMLSerializerImpl = xmldom ? xmldom.XMLSerializer : XMLSerializer;

  // ------------------------------------------------------------------ mẫu nhận dạng
  const NUM = '(?:[A-H]\\s*[./]\\s*|[IVX]+\\s*[./]\\s*|\\d+\\s*[./]\\s*)?';
  const RE_QUESTION = /^[\s\u2063]*(Câu hỏi|Câu|Question|Bài)\s*(\d{1,3})(?!\d|[.,]\d)\s*([.:)])?/i;
  const RE_QNUM = /^[\s\u2063]*(\d{1,3})\s*([.)])(?!\d)/;
  const RE_PART = /^\s*(PHẦN|Phần|PART|Part|SECTION|Section|Exercise|EXERCISE|Task|TASK)\s+([IVX]+|\d+|[A-H])(?![A-Za-zÀ-ỹ0-9])/;
  const RE_PART_ROMAN = /^\s*([IVX]+|[A-H])\s*[./-]\s*(?:PHẦN\s+)?(TRẮC NGHIỆM|TỰ LUẬN|ĐỌC|VIẾT|NGHE|NÓI|LISTENING|READING|WRITING|SPEAKING|PHONETICS|PRONUNCIATION|VOCABULARY|GRAMMAR|LANGUAGE|USE OF|LEXICO|TNKQ|CÂU HỎI|LÀM VĂN|TIẾNG VIỆT)/;
  const RE_MATRIX = new RegExp('^\\s*' + NUM + '(?:KHUNG\\s+|BẢNG\\s+|BẢN\\s+)*(MA\\s+TRẬN|ĐẶC\\s+TẢ)', 'i');
  const RE_TITLE = new RegExp('^\\s*' + NUM + '(ĐỀ\\s+(KIỂM\\s+TRA|BÀI|THI|GỐC|SỐ)|NỘI\\s+DUNG\\s+ĐỀ|BÀI\\s+KIỂM\\s+TRA|KIỂM\\s+TRA)', 'i');
  const RE_GRADE_UP = new RegExp('^\\s*' + NUM + '(?:BẢNG\\s+)?(HƯỚNG\\s+DẪN\\s*,?\\s*(?:CHẤM|ĐÁP|GIẢI|TRẢ|BIỂU)|ĐÁP\\s+ÁN|BIỂU\\s+ĐIỂM|ANSWER\\s+KEY|KEYS?\\s*$)');
  const RE_GRADE_LOW = new RegExp('^\\s*' + NUM + '(Hướng\\s+dẫn\\s+chấm|Đáp\\s+án(?:\\s+(?:và|chi tiết|đề|mã)[^:]*)?|Answer\\s+keys?|Keys?)\\s*:?\\s*$', 'i');
  const RE_PURPOSE = /^\s*(I|1|A)\s*[./]\s*(MỤC\s+(ĐÍCH|TIÊU)|HÌNH\s+THỨC|PHẠM\s+VI|THIẾT\s+LẬP|YÊU\s+CẦU)/i;
  const RE_END = /^[\s\-–—_.*=~]*(HẾT|THE\s*END)[\s\-–—_.*=~]*(\([\s\S]*)?$/i;
  const RE_END_NOTE = /^\s*[-*(]?\s*\(?\s*(Cán bộ|Giáo viên|Giám thị|Thí sinh|Học sinh|Lưu ý)/i;
  const RE_TF = /^\s*([a-d])\s*[.),]\s*/;
  const RE_LEAK_END = /[\s.]*[([]\s*(Đúng|Sai|Đ|S|T|F|True|False)\s*[)\]]\s*\.?\s*$/i;
  const RE_SOLUTION = /^\s*(?:→|⇒|=>|➜|->|\*|•)?\s*(?:Đáp án(?: đúng)?|ĐÁP ÁN|Đ\/A|ĐA|Hướng dẫn(?: chấm| giải| trả lời)?(?: tóm tắt| chi tiết)?|HƯỚNG DẪN GIẢI|Lời giải(?: chi tiết)?|LỜI GIẢI|Gợi ý(?: trả lời| đáp án| chấm)?|Giải thích|Answer|Key)\s*[:.]/;
  const RE_INSTR = /^\s*(?:[IVX]+\s*[./]\s*)?(Mark the letter|Read the|Read and|Choose the|Choose and|Listen|Circle|Fill in|Complete the|Rewrite|Reorder|Give the|Find the|Identify|Look at|Use the|Questions?\s+\d|Đọc (?:đoạn|văn bản|thông tin|tư liệu|bài)|Dựa vào|Căn cứ vào|Sử dụng (?:dữ kiện|thông tin|đoạn)|Cho (?:đoạn|thông tin|bảng|biểu đồ|hình|dữ kiện|đồ thị))/i;
  const RE_RANGE = /(?:câu|questions?|from)\s*(\d{1,3})\s*(?:đến|tới|to|-|–|—|và|and|,)\s*(?:câu\s*)?(\d{1,3})/i;
  const RE_LEVEL = /\s*[[(<{]\s*(NB|TH|VDC|VD|Nhận biết|Thông hiểu|Vận dụng cao|Vận dụng|Biết|Hiểu)\s*[\])>}]\s*/i;
  const TF_WORDS = /^(true|false|t|f|not given|ng|doesn'?t say|yes|no|đúng|sai|có|không)\.?$/i;
  const SPECIAL = /cả\s+[a-e](?:\s*[,và&.\s]+\s*[a-e])+(?![a-zà-ỹ])|tất\s*cả\s+(?:các\s+)?(?:đáp|phương|ý|câu|đều|những)|cả\s+(?:ba|bốn|hai|2|3|4)\s+(?:đáp|phương|ý|câu)|không\s+có\s+(?:đáp|phương|câu|ý)|(?:đáp án|phương án)\s+[a-e]\s*(?:và|,|&)\s*[a-e](?![a-zà-ỹ])|^\s*[a-e]\s*(?:và|and|&)\s*[a-e]\s*(?:đều.*|đúng.*)?\.?$|all of the above|none of the above|both\s+[a-e]\s+and\s+[a-e](?![a-z])|neither\s+[a-e]\s+nor\s+[a-e](?![a-z])/i;
  const RE_CODE = /mã\s*đề(?:\s*thi)?(?:\s*số)?\s*[:.]?\s*([0-9]{2,6}|[A-Z]{1,2}[0-9]{1,4}|[0-9]{1,3}[A-Z])(?![0-9A-Z])/i;

  const PPR_ORDER = ['pStyle', 'keepNext', 'keepLines', 'pageBreakBefore', 'framePr', 'widowControl', 'numPr', 'suppressLineNumbers', 'pBdr', 'shd', 'tabs', 'suppressAutoHyphens', 'kinsoku', 'wordWrap', 'overflowPunct', 'topLinePunct', 'autoSpaceDE', 'autoSpaceDN', 'bidi', 'adjustRightInd', 'snapToGrid', 'spacing', 'ind', 'contextualSpacing', 'mirrorIndents', 'suppressOverlap', 'jc', 'textDirection', 'textAlignment', 'textboxTightWrap', 'outlineLvl', 'divId', 'cnfStyle', 'rPr', 'sectPr', 'pPrChange'];
  const RPR_ORDER = ['rStyle', 'rFonts', 'b', 'bCs', 'i', 'iCs', 'caps', 'smallCaps', 'strike', 'dstrike', 'outline', 'shadow', 'emboss', 'imprint', 'noProof', 'snapToGrid', 'vanish', 'webHidden', 'color', 'spacing', 'w', 'kern', 'position', 'sz', 'szCs', 'highlight', 'u', 'effect', 'bdr', 'shd', 'fitText', 'vertAlign', 'rtl', 'cs', 'em', 'lang', 'eastAsianLayout', 'specVanish', 'oMath'];
  const TBLPR_ORDER = ['tblStyle', 'tblpPr', 'tblOverlap', 'bidiVisual', 'tblStyleRowBandSize', 'tblStyleColBandSize', 'tblW', 'jc', 'tblCellSpacing', 'tblInd', 'tblBorders', 'shd', 'tblLayout', 'tblCellMar', 'tblLook'];

  // ------------------------------------------------------------------ tiện ích XML
  const kids = (el) => { const o = []; if (el) for (let n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 1) o.push(n); return o; };
  const isW = (el, name) => !!el && el.nodeType === 1 && el.namespaceURI === W && el.localName === name;
  const isP = (el) => isW(el, 'p');
  const isTbl = (el) => isW(el, 'tbl');
  const desc = (el, ns, name) => Array.from(el.getElementsByTagNameNS(ns, name));
  const firstKid = (el, name) => { for (const k of kids(el)) if (isW(k, name)) return k; return null; };
  const kidsNamed = (el, name) => kids(el).filter((k) => isW(k, name));
  const wattr = (el, name) => (el ? el.getAttributeNS(W, name) || el.getAttribute('w:' + name) || '' : '');
  const setW = (el, name, val) => el.setAttributeNS(W, 'w:' + name, String(val));
  const drop = (n) => { if (n && n.parentNode) n.parentNode.removeChild(n); };
  const norm = (s) => String(s || '').replace(/[\s\u00a0]+/g, ' ').trim();
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // Đoạn văn được đọc thành chuỗi "nguyên tử": mỗi chữ, dấu tab, xuống dòng, công thức, hình là một vị trí.
  function atoms(p, cb) {
    const go = (n) => {
      for (let c = n.firstChild; c;) {
        const next = c.nextSibling;
        if (c.nodeType === 1) {
          const ln = c.localName, ns = c.namespaceURI;
          if (ns === W && (ln === 'pPr' || ln === 'rPr')) { /* bỏ qua */ }
          else if (ns === W && ln === 't') cb(c, 't');
          else if (ns === W && (ln === 'tab' || ln === 'ptab')) cb(c, '\t');
          else if (ns === W && (ln === 'br' || ln === 'cr')) cb(c, wattr(c, 'type') === 'page' ? '\f' : '\n');
          else if (ns === W && ln === 'noBreakHyphen') cb(c, '-');
          else if (ns === W && ln === 'sym') cb(c, VIS);
          else if ((ns === W && (ln === 'drawing' || ln === 'pict' || ln === 'object')) || (ns === M && (ln === 'oMath' || ln === 'oMathPara')) || ns === MC) cb(c, VIS);
          else if (ns === W && (ln === 'del' || ln === 'instrText' || ln === 'moveFrom')) { /* chữ đã xoá */ }
          else go(c);
        }
        c = next;
      }
    };
    go(p);
  }
  function ptext(p) { let s = ''; atoms(p, (n, k) => { s += k === 't' ? n.textContent || '' : k; }); return s.replace(/\u00a0/g, ' '); }
  const mathText = (el) => desc(el, M, 't').map((t) => t.textContent || '').join('');
  const elText = (el) => (isP(el) ? ptext(el) : desc(el, W, 'p').map(ptext).join('\n'));
  /** Chữ để xem trước: công thức ghi gọn thành chữ thường. */
  function preview(p) { let s = ''; atoms(p, (n, k) => { s += k === 't' ? n.textContent || '' : k === VIS ? (mathText(n) || ' ▣ ') : ' '; }); return norm(s); }
  /** Giữ lại phần [a, b) của đoạn văn, xoá phần còn lại. */
  function keepRange(p, a, b) {
    let pos = 0; const bo = [];
    atoms(p, (n, k) => {
      if (k === 't') {
        const s = n.textContent || '', x = pos, y = pos + s.length; pos = y;
        const lo = Math.max(a, x), hi = Math.min(b, y);
        if (lo >= hi) bo.push(n); else if (lo > x || hi < y) { n.textContent = s.slice(lo - x, hi - x); n.setAttribute('xml:space', 'preserve'); }
      } else { if (pos < a || pos >= b) bo.push(n); pos++; }
    });
    bo.forEach(drop);
    for (const r of desc(p, W, 'r')) if (!kids(r).some((k) => !isW(k, 'rPr'))) drop(r);
    return p;
  }
  const cutPara = (p, a, b) => keepRange(p.cloneNode(true), a, b);
  /** Thay chữ trong [a, b) bằng text, giữ định dạng của chữ đầu. */
  function replaceSpan(p, a, b, text) {
    let pos = 0, first = true; const bo = [];
    atoms(p, (n, k) => {
      if (k === 't') {
        const s = n.textContent || '', x = pos, y = pos + s.length; pos = y;
        if (y <= a || x >= b) return;
        n.textContent = s.slice(0, Math.max(a, x) - x) + (first ? text : '') + s.slice(Math.min(b, y) - x); first = false;
        n.setAttribute('xml:space', 'preserve');
      } else { if (pos >= a && pos < b) bo.push(n); pos++; }
    });
    bo.forEach(drop);
  }
  /** Định dạng chữ trong [a, b): danh sách [rPr, số chữ]. */
  function formats(p, a, b) {
    let pos = 0; const o = [];
    atoms(p, (n, k) => {
      if (k !== 't') { pos++; return; }
      const s = n.textContent || ''; const x = pos; pos += s.length;
      const t = s.slice(Math.max(0, a - x), Math.max(0, b - x)).replace(/[\s\u00a0]/g, '');
      if (t.length) { let r = n.parentNode; while (r && !isW(r, 'r')) r = r.parentNode; o.push([firstKid(r, 'rPr'), t.length]); }
    });
    return o;
  }
  const hasMath = (el) => desc(el, M, 'oMath').length > 0 || desc(el, W, 'object').length > 0;
  const hasImage = (el) => desc(el, W, 'drawing').length > 0 || desc(el, W, 'pict').length > 0;
  const hasVisual = (el) => hasMath(el) || hasImage(el);
  const isBlank = (el) => isP(el) && !norm(ptext(el).replace(/\f/g, '')) && !hasVisual(el);

  function mk(doc, name, attrs) { const e = doc.createElementNS(W, 'w:' + name); if (attrs) for (const k of Object.keys(attrs)) setW(e, k, attrs[k]); return e; }
  function setChild(parent, el, order) {
    for (const c of kids(parent)) if (c.namespaceURI === W && c.localName === el.localName) { parent.insertBefore(el, c); parent.removeChild(c); return el; }
    const idx = order.indexOf(el.localName);
    for (const c of kids(parent)) { const ci = order.indexOf(c.localName); if (ci >= 0 && ci > idx) { parent.insertBefore(el, c); return el; } }
    parent.appendChild(el); return el;
  }
  function getPPr(p) { let x = firstKid(p, 'pPr'); if (!x) { x = mk(p.ownerDocument, 'pPr'); p.insertBefore(x, p.firstChild); } return x; }
  function rprOf(r) { let x = firstKid(r, 'rPr'); if (!x) { x = mk(r.ownerDocument, 'rPr'); r.insertBefore(x, r.firstChild); } return x; }
  const setJc = (p, v) => setChild(getPPr(p), mk(p.ownerDocument, 'jc', { val: v }), PPR_ORDER);
  const setInd = (p, left, first) => setChild(getPPr(p), mk(p.ownerDocument, 'ind', { left: left || 0, right: 0, firstLine: first || 0 }), PPR_ORDER);
  const keepNext = (p) => { if (isP(p)) setChild(getPPr(p), mk(p.ownerDocument, 'keepNext'), PPR_ORDER); };
  const removeKids = (el, names) => { for (const c of kids(el)) if (c.namespaceURI === W && names.includes(c.localName)) el.removeChild(c); };
  function frag(doc, xml) {
    const d = new DOMParserImpl().parseFromString(`<root xmlns:w="${W}" xmlns:m="${M}" xmlns:r="${R}">${xml}</root>`, 'application/xml');
    return kids(d.documentElement).map((n) => doc.importNode(n, true));
  }

  // ------------------------------------------------------------------ dấu hiệu đáp án
  function isRed(v) {
    if (!v || /^(auto|000000)$/i.test(v)) return false;
    const r = parseInt(v.slice(0, 2), 16), g = parseInt(v.slice(2, 4), 16), b = parseInt(v.slice(4, 6), 16);
    return ![r, g, b].some(isNaN) && r >= 150 && g <= 110 && b <= 110;
  }
  const isOn = (el) => !!el && !/^(0|false|none|off)$/i.test(wattr(el, 'val') || '1');
  const shaded = (r) => { const s = firstKid(r, 'shd'); return !!s && !/^(auto|ffffff|none|)$/i.test(wattr(s, 'fill')); };
  const MARKS = {
    red: (r) => isRed(wattr(firstKid(r, 'color'), 'val')),
    hl: (r) => { const h = firstKid(r, 'highlight'); return (!!h && (wattr(h, 'val') || 'none') !== 'none') || shaded(r); },
    u: (r) => isOn(firstKid(r, 'u')),
    b: (r) => isOn(firstKid(r, 'b')),
    i: (r) => isOn(firstKid(r, 'i')),
  };
  /** Tỉ lệ chữ có dấu trong danh sách định dạng. */
  function ratio(fmt, mark) { let n = 0, m = 0; for (const [r, k] of fmt) { n += k; if (r && MARKS[mark](r)) m += k; } return n ? m / n : 0; }

  function clearMarks(el, kinds) {
    for (const rpr of desc(el, W, 'rPr')) {
      const c = firstKid(rpr, 'color'); if (c && isRed(wattr(c, 'val'))) { while (c.attributes.length) c.removeAttributeNode(c.attributes[0]); setW(c, 'val', '000000'); }
      removeKids(rpr, ['highlight']);
      if (shaded(rpr)) removeKids(rpr, ['shd']);
      if (kinds && kinds.u) removeKids(rpr, ['u']);
      if (kinds && kinds.b) removeKids(rpr, ['b', 'bCs']);
      if (kinds && kinds.i) removeKids(rpr, ['i', 'iCs']);
    }
  }
  const removeCharSpacing = (el) => { for (const rpr of desc(el, W, 'rPr')) removeKids(rpr, ['spacing', 'w', 'position']); };
  function ensureFont(el) {
    for (const r of desc(el, W, 'r')) {
      const rp = rprOf(r); const f = firstKid(rp, 'rFonts');
      if (!f) { setChild(rp, frag(r.ownerDocument, TNR)[0], RPR_ORDER); continue; }
      for (const a of ['ascii', 'hAnsi', 'cs', 'eastAsia']) if (/^Times New Roman[\s,]+(Bold|Italic|Bold Italic|Bold,Italic)$/.test(wattr(f, a))) setW(f, a, 'Times New Roman');
      if (!wattr(f, 'ascii') || wattr(f, 'asciiTheme')) {
        for (const a of ['asciiTheme', 'hAnsiTheme', 'cstheme']) if (f.hasAttribute('w:' + a)) f.removeAttribute('w:' + a);
        for (const a of ['ascii', 'hAnsi', 'cs']) if (!wattr(f, a)) setW(f, a, 'Times New Roman');
      }
    }
  }
  function fitTables(elems, textW) {
    for (const e of elems) for (const t of (isTbl(e) ? [e] : desc(e, W, 'tbl'))) {
      if (isW(t.parentNode, 'tc')) continue;
      const cols = desc(t, W, 'gridCol'); const tot = cols.reduce((a, g) => a + (parseInt(wattr(g, 'w'), 10) || 0), 0);
      if (tot <= textW * 1.02 || !tot) continue;
      const f = textW / tot;
      for (const g of cols) setW(g, 'w', Math.floor(parseInt(wattr(g, 'w'), 10) * f));
      for (const w of desc(t, W, 'tcW')) if (!wattr(w, 'type') || wattr(w, 'type') === 'dxa') setW(w, 'w', Math.floor((parseInt(wattr(w, 'w'), 10) || 0) * f));
      const tp = firstKid(t, 'tblPr');
      if (tp) { setChild(tp, mk(t.ownerDocument, 'tblW', { w: textW, type: 'dxa' }), TBLPR_ORDER); const ti = firstKid(tp, 'tblInd'); if (ti) setW(ti, 'w', 0); }
    }
  }

  // ------------------------------------------------------------------ ngẫu nhiên có hạt giống
  function seedFrom(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^ (h >>> 16)) >>> 0; }
  function rng(str) { let a = seedFrom(str); return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shuffle(arr, rnd) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function permutations(arr) { if (arr.length <= 1) return [arr.slice()]; const out = []; arr.forEach((x, i) => { for (const p of permutations(arr.slice(0, i).concat(arr.slice(i + 1)))) out.push([x].concat(p)); }); return out; }
  const range = (n) => [...Array(n).keys()];

  // ------------------------------------------------------------------ chuẩn bị tệp Word
  /** Đổi số tự động của Word ("Câu 1.", "A.") thành chữ thật để đọc và đánh số lại được. */
  function materializeNumbering(body, numXml, styleXml) {
    if (!numXml) return;
    const nd = new DOMParserImpl().parseFromString(numXml, 'application/xml').documentElement;
    const abs = {}, nums = {}, styleNum = {};
    for (const a of kidsNamed(nd, 'abstractNum')) {
      const lv = {};
      for (const l of kidsNamed(a, 'lvl')) lv[+wattr(l, 'ilvl')] = { start: parseInt(wattr(firstKid(l, 'start'), 'val') || '1', 10), fmt: wattr(firstKid(l, 'numFmt'), 'val'), text: wattr(firstKid(l, 'lvlText'), 'val'), rpr: firstKid(l, 'rPr') };
      abs[wattr(a, 'abstractNumId')] = lv;
    }
    for (const n of kidsNamed(nd, 'num')) {
      const ov = {}; for (const o of kidsNamed(n, 'lvlOverride')) { const s = firstKid(o, 'startOverride'); if (s) ov[+wattr(o, 'ilvl')] = parseInt(wattr(s, 'val'), 10); }
      nums[wattr(n, 'numId')] = { abs: wattr(firstKid(n, 'abstractNumId'), 'val'), ov };
    }
    if (styleXml) for (const s of desc(new DOMParserImpl().parseFromString(styleXml, 'application/xml').documentElement, W, 'style')) {
      const np = firstKid(firstKid(s, 'pPr'), 'numPr');
      if (np && firstKid(np, 'numId')) styleNum[wattr(s, 'styleId')] = { id: wattr(firstKid(np, 'numId'), 'val'), lv: +(wattr(firstKid(np, 'ilvl'), 'val') || 0) };
    }
    const roman = (n) => { let s = ''; for (const [v, r] of [[10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]) while (n >= v) { s += r; n -= v; } return s; };
    const fm = (n, f) => (f === 'upperLetter' ? String.fromCharCode(65 + ((n - 1) % 26)) : f === 'lowerLetter' ? String.fromCharCode(97 + ((n - 1) % 26)) : f === 'upperRoman' ? roman(n).toUpperCase() : f === 'lowerRoman' ? roman(n) : String(n));
    const dem = {}, seen = {};
    for (const p of desc(body, W, 'p')) {
      const ppr = firstKid(p, 'pPr'); if (!ppr) continue;
      const np = firstKid(ppr, 'numPr'); let id = np ? wattr(firstKid(np, 'numId'), 'val') : '', lv = np ? +(wattr(firstKid(np, 'ilvl'), 'val') || 0) : 0;
      if (!id) { const st = styleNum[wattr(firstKid(ppr, 'pStyle'), 'val')]; if (!st) continue; id = st.id; if (!np) lv = st.lv; }
      const nm = nums[id]; if (!nm || !abs[nm.abs] || !abs[nm.abs][lv]) continue;
      const L = abs[nm.abs][lv]; const c = dem[nm.abs] = dem[nm.abs] || {};
      if (!seen[id]) { seen[id] = 1; for (const k of Object.keys(nm.ov)) c[k] = nm.ov[k] - 1; }
      c[lv] = c[lv] == null ? L.start : c[lv] + 1;
      for (const k of Object.keys(c)) if (+k > lv) delete c[k];
      if (!L.fmt || L.fmt === 'bullet' || L.fmt === 'none') continue;
      const label = String(L.text || '').replace(/%(\d)/g, (_, k) => fm(c[+k - 1] == null ? 1 : c[+k - 1], (abs[nm.abs][+k - 1] || L).fmt));
      if (!/^\s*((Câu|Question|Bài|Phần|Part)\s*\w+|[A-Ea-d]|\d{1,3}|[IVX]+)\s*[.:)/]?\s*$/i.test(label)) continue;
      const r = mk(p.ownerDocument, 'r'); let rp = null;
      const r0 = desc(p, W, 'r').find((x) => firstKid(x, 't'));
      if (r0 && firstKid(r0, 'rPr')) { rp = firstKid(r0, 'rPr').cloneNode(true); removeKids(rp, ['u', 'color', 'highlight', 'shd', 'vertAlign']); }
      if (L.rpr) { rp = rp || mk(p.ownerDocument, 'rPr'); for (const t of ['b', 'color', 'u']) { const x = firstKid(L.rpr, t); if (x) setChild(rp, p.ownerDocument.importNode(x, true), RPR_ORDER); } }
      if (rp) r.appendChild(rp);
      const t = mk(p.ownerDocument, 't'); t.setAttribute('xml:space', 'preserve'); t.textContent = label.trim() + ' '; r.appendChild(t);
      p.insertBefore(r, ppr.nextSibling);
      setChild(ppr, frag(p.ownerDocument, '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="0"/></w:numPr>')[0], PPR_ORDER);
      if (!firstKid(ppr, 'ind')) setInd(p, 0, 0);
    }
  }
  const RE_LINE = /^\s*((Câu hỏi|Câu|Question|Bài)\s*\d+|[A-E]\s*[.)]|[a-d]\s*[.),]\s|\d{1,3}\s*[.)]\s|(PHẦN|Phần|PART|Part)\s+[IVX\d]+)/;
  /** Tách đoạn văn có nhiều dòng (Shift+Enter) khi dòng sau là một câu, một phương án hay một ý. */
  function splitLines(body) {
    for (const p of desc(body, W, 'p')) {
      const s = ptext(p); if (!s.includes('\n')) continue;
      const cut = []; let pos = 0;
      s.split('\n').forEach((ln, i) => { if (i && RE_LINE.test(ln)) cut.push(pos); pos += ln.length + 1; });
      if (!cut.length) continue;
      const moc = [0].concat(cut, [s.length + 1]);
      const parts = moc.slice(0, -1).map((a, i) => cutPara(p, a, moc[i + 1] - 1));
      parts.slice(0, -1).forEach((x) => desc(x, W, 'sectPr').forEach(drop));
      parts.forEach((x) => p.parentNode.insertBefore(x, p)); drop(p);
    }
  }
  function liftWrappers(body) {
    for (let again = true; again;) {
      again = false;
      for (const c of kids(body)) if (isW(c, 'sdt')) { for (const k of kids(firstKid(c, 'sdtContent'))) body.insertBefore(k, c); body.removeChild(c); again = true; }
    }
    for (const n of ['del', 'moveFrom', 'proofErr', 'lastRenderedPageBreak']) desc(body, W, n).forEach(drop);
  }

  // ------------------------------------------------------------------ mô hình đề
  class Question {
    constructor() {
      Object.assign(this, { partIndex: 0, number: 0, seq: 0, elements: [], kind: KIND.ESSAY, prefix: 'Câu', sep: ':', labelEnd: 0, head: [], after: [], solution: [], rows: null,
        options: [], optionTexts: [], optionVisual: [], n: 0, inline: false, correct: null, correctSource: '', mark: '', pinned: [], groups: [],
        items: [], tfKey: null, tfStatements: [], shortKey: '', level: '', hasMath: false, hasImage: false, stem: '', warnings: [], lockPosition: false, lockOptions: false });
    }
  }
  class Part {
    constructor() { Object.assign(this, { heading: [], questions: [], title: '', kind: KIND.ESSAY, table: null, sub: false, shuffleQuestions: true, shuffleOptions: true, shuffleItems: false, take: 0, keepWhy: '', points: 0 }); }
  }

  // ------------------------------------------------------------------ đọc đáp án
  const normDS = (t) => { t = norm(t).toUpperCase().replace(/[.()]/g, ''); return ['Đ', 'ĐÚNG', 'TRUE', 'T'].includes(t) ? 'Đ' : ['S', 'SAI', 'FALSE', 'F'].includes(t) ? 'S' : null; };
  function parseDS(text) {
    const t = norm(text); const o = {};
    for (const m of t.matchAll(/(?:^|[\s;,.(|])([a-d])\s*[).:\-–]*\s*(Đúng|Sai|Đ|S)(?![a-zà-ỹ])/gi)) if (!o[m[1].toLowerCase()]) o[m[1].toLowerCase()] = normDS(m[2]);
    if (o.a && o.b && o.c && o.d) return ['a', 'b', 'c', 'd'].map((k) => o[k]);
    const s = t.replace(/^.*?:\s*/, ''); const w = s.split(/[\s\-–,;/|]+/).map(normDS);
    if (w.length === 4 && w.every(Boolean)) return w;
    if (/^[ĐS]{4}$/.test(s)) return s.split('');
    return null;
  }
  const letterOf = (t) => { const m = /^\s*([A-E])(?=$|[\s(.:;,\-–/)])/.exec(t || ''); return m ? m[1] : null; };
  const numOf = (t) => { const m = /^\s*(?:Câu\s*)?(\d{1,3})(?=$|[\s(.:|])/i.exec(t || ''); return m ? +m[1] : null; };
  const codeOf = (t) => { const m = /mã(?:\s*đề)?\s*(?:số)?\s*[:.]?\s*([0-9A-Z]{2,6})/i.exec(t || '') || /^\s*(\d{3,4})\s*$/.exec(t || ''); return m ? m[1].toUpperCase() : null; };
  /** Bảng Word thành lưới, ô gộp được lặp lại chữ. */
  function gridOf(tbl) {
    const g = [];
    kidsNamed(tbl, 'tr').forEach((tr, r) => {
      const row = [];
      for (const tc of kidsNamed(tr, 'tc')) {
        const pr = firstKid(tc, 'tcPr'); const span = parseInt(wattr(firstKid(pr, 'gridSpan'), 'val'), 10) || 1; const vm = firstKid(pr, 'vMerge');
        const cont = vm && wattr(vm, 'val') !== 'restart';
        const t = cont && r ? (g[r - 1][row.length] || '') : norm(desc(tc, W, 'p').map(ptext).join(' '));
        for (let i = 0; i < span; i++) row.push(t);
      }
      g.push(row);
    });
    return g;
  }
  /** Trả về { M: {mã: {câu: 'A'}}, T: {mã: {câu: [Đ,S,S,Đ]}}, S: {mã: {câu: '12,5'}}, tables: [bảng đã dùng] }, mã '' là dùng chung. */
  function readKeys(els) {
    const K = { M: {}, T: {}, S: {}, tables: [] };
    const put = (loai, ma, n, v) => { const o = K[loai][ma || ''] = K[loai][ma || ''] || {}; if (!(n in o)) o[n] = v; };
    for (const e of els) {
      if (isP(e)) {
        const t = norm(ptext(e)); const mq = /^(?:Câu\s*)?(\d{1,3})\s*[.:)\-]?\s*(.*)$/i.exec(t);
        if (mq) { const ds = parseDS(mq[2]); if (ds) { put('T', '', +mq[1], ds); continue; } const da = /Đáp án\s*:?\s*(.+)$/i.exec(mq[2]); if (da) { const L = letterOf(da[1]); if (L) put('M', '', +mq[1], L); else put('S', '', +mq[1], shortOf(da[1])); } else if (/=[^=]*\d[^=]*$/.test(mq[2])) put('S', '', +mq[1], shortOf(mq[2].slice(mq[2].lastIndexOf('=') + 1))); }
        const cap = [...t.matchAll(/(?:^|[\s;,|])(?:Câu\s*)?(\d{1,3})\s*[.\-:)]?\s*([A-E])(?![a-zà-ỹA-Z])/gi)].filter((m) => /[A-E]/.test(m[2]));
        if (cap.length >= 3) { const ma = codeOf(t.slice(0, 24)); cap.forEach((m) => put('M', ma, +m[1], m[2])); }
        continue;
      }
      if (!isTbl(e)) continue;
      const g = gridOf(e); let dung = 0;
      const H = g[0] || [];
      // câu theo cột, a b c d theo dòng: "Câu 13 | Câu 14 ..." rồi các dòng a, b, c, d
      const cauCot = H.map(numOf);
      if (H.length >= 2 && cauCot.every((n) => n !== null) || (cauCot.filter((n) => n !== null).length >= 2 && g.some((r) => /^a[.)]?$/i.test(r[0] || r[1] || '')))) {
        const o = {};
        for (const r of g.slice(1)) {
          r.forEach((c, i) => { const y = /^([a-d])[.)]?$/i.exec(c); if (!y) return; for (let j = i + 1; j < r.length && j <= i + 2; j++) { const v = normDS(r[j]); if (v) { const n = cauCot[j] !== null ? cauCot[j] : cauCot[i]; if (n !== null) (o[n] = o[n] || {})[y[1].toLowerCase()] = v; break; } } });
          const y0 = /^(?:ý\s*)?([a-d])[.)]?$/i.exec(r[0] || ''); if (y0) r.forEach((c, i) => { const v = normDS(c); if (i && v && cauCot[i] !== null) (o[cauCot[i]] = o[cauCot[i]] || {})[y0[1].toLowerCase()] = v; });
        }
        for (const n of Object.keys(o)) if (o[n].a && o[n].b && o[n].c && o[n].d) { put('T', '', +n, ['a', 'b', 'c', 'd'].map((k) => o[n][k])); dung++; }
      }
      // dòng Đúng/Sai có cột a, b, c, d
      for (let r = 0; r < Math.min(2, g.length) && !dung; r++) {
        const cot = ['a', 'b', 'c', 'd'].map((k) => g[r].findIndex((c) => new RegExp('^(?:ý\\s*)?' + k + '[.)]?$', 'i').test(c)));
        if (cot.some((c) => c < 1)) continue;
        for (const row of g.slice(r + 1)) { const v = cot.map((c) => normDS(row[c])); if (v.some((x) => !x)) continue; const cn = row.slice(0, cot[0]); const n = cn.map(numOf).filter((x) => x !== null).pop(); if (n == null) continue; put('T', cn.length > 1 ? codeOf(cn[0]) : null, n, v); dung++; }
      }
      // tiêu đề cột là mã đề: "Câu | Mã đề 801 | Mã đề 802"
      const maCot = H.map((c, i) => (i ? /mã/i.test(c) && codeOf(c) : null));
      if (!dung && maCot.some(Boolean)) for (const row of g.slice(1)) {
        let n = null; maCot.forEach((ma, i) => { if (!ma) { if (i === 0 || /câu|stt|tt/i.test(H[i])) n = numOf(row[i]); return; } if (n === null || !row[i]) return; const L = letterOf(row[i]), ds = L ? null : parseDS(row[i]); if (L) put('M', ma, n, L); else if (ds) put('T', ma, n, ds); else put('S', ma, n, shortOf(row[i])); dung++; });
      }
      // dòng số câu, các dòng dưới là đáp án của từng mã
      if (!dung) for (let r = 0; r < g.length - 1; r++) {
        const so = g[r].map((c, i) => (i || /^\d/.test(c) ? numOf(c) : null)); if (so.filter((n) => n !== null).length < 2) continue;
        for (let k = r + 1; k < g.length; k++) {
          const row = g[k]; if (row.filter((c) => numOf(c) !== null && /^(Câu\s*)?\d{1,3}$/i.test(c)).length > so.filter((n) => n !== null).length / 2 && !/đáp|kết quả/i.test(row[0])) break;
          const ma = codeOf(row[0]); let c1 = 0;
          so.forEach((n, i) => { if (n === null || !row[i] || (i === 0 && ma)) return; const L = letterOf(row[i]), ds = L ? null : parseDS(row[i]); if (L) put('M', ma, n, L); else if (ds) put('T', ma, n, ds); else if (/\d/.test(row[i])) put('S', ma, n, shortOf(row[i])); else return; c1++; });
          dung += c1;
        }
      }
      // từng cặp "Câu | Đáp án"
      if (!dung) for (const row of g) for (let i = 0; i + 1 < row.length; i++) {
        const n = /^(Câu\s*)?\d{1,3}$/i.test(row[i]) ? numOf(row[i]) : null; if (n === null) continue;
        const L = /^[A-E]$/i.test(row[i + 1]) ? row[i + 1].toUpperCase() : null, ds = L ? null : parseDS(row[i + 1]);
        if (L) { put('M', '', n, L); dung++; } else if (ds) { put('T', '', n, ds); dung++; } else if (/^-?\d+([.,]\d+)?$/.test(row[i + 1]) && /đáp|kết quả/i.test(H.join(' '))) { put('S', '', n, row[i + 1]); dung++; }
      }
      if (dung) K.tables.push(e);
    }
    return K;
  }
  /** Đáp án trả lời ngắn: bỏ phần giải thích phía sau. */
  function shortOf(t) { return norm(norm(t).split(/\.\s+|;|\s*Cách tính|\s*Giải thích|\s*Vì\s|\s+\(/)[0]).replace(/[.\s]+$/, ''); }

  // ------------------------------------------------------------------ máy trộn
  class SmartExamEngine {
    constructor() { this.model = null; this.zip = null; this.doc = null; this.plans = {}; }
    static get KIND() { return KIND; }
    static get KIND_LABEL() { return KIND_LABEL; }

    async load(data, fileName) {
      this.zip = await JSZip.loadAsync(data);
      const doc = async (n) => { const f = this.zip.file(n); return f ? f.async('string') : ''; };
      const xml = await doc('word/document.xml');
      if (!xml) throw new Error('Tệp này không phải Word .docx (thiếu word/document.xml).');
      this.doc = new DOMParserImpl().parseFromString(xml, 'application/xml');
      this.body = desc(this.doc.documentElement, W, 'body')[0];
      if (!this.body) throw new Error('Không tìm thấy nội dung trong tệp.');
      this.fileName = fileName || 'De kiem tra.docx';
      liftWrappers(this.body);
      materializeNumbering(this.body, await doc('word/numbering.xml'), await doc('word/styles.xml'));
      splitLines(this.body);
      this._segment();
      if (!this.exams.length) throw new Error('Không tìm thấy câu hỏi nào. Mỗi câu cần bắt đầu bằng "Câu 1.", "Question 1:" hoặc "1.".');
      return this.pick(this.exams.reduce((b, e, i) => (e.marked > this.exams[b].marked ? i : b), 0));
    }

    /** Chia tệp thành từng đề và từng phần hướng dẫn chấm. */
    _segment() {
      const els = kids(this.body).filter((c) => !isW(c, 'sectPr')); this.els = els;
      const tx = this.tx = els.map((e) => (isP(e) ? norm(ptext(e).replace(/^[\s\u2063]+/, '')) : '')); const full = els.map((e) => (isTbl(e) ? norm(elText(e)) : ''));
      const headTbl = (i) => full[i] && full[i].length < 700 && /UBND|SỞ\s|PHÒNG\s|TRƯỜNG|HỌC K[ỲÌ]|KIỂM TRA|ĐỀ THI/.test(full[i]) && !/Chủ đề|Mức độ|Câu\s*1(?!\d)/i.test(full[i]);
      const loai = els.map((e, i) => {
        if (isTbl(e)) { if (!headTbl(i)) return ''; const t = full[i]; if (/MA TRẬN|ĐẶC TẢ/i.test(t)) return 'M'; if (/HƯỚNG\s*DẪN|BIỂU\s*ĐIỂM|ĐÁP\s*ÁN/.test(t.replace(/\([^)]*\)/g, ''))) return 'G'; return /KIỂM TRA|ĐỀ THI|ĐỀ\s|HỌC K[ỲÌ]/i.test(t) ? 'E' : 'e'; }
        const t = tx[i]; if (!t) return '';
        if (RE_END.test(t) && t.length < 420) return 'X';
        if (t.length < 260 && (RE_GRADE_UP.test(t) || (RE_GRADE_LOW.test(t) && t.length < 60))) return 'G';
        if (t.length < 260 && RE_MATRIX.test(t)) return 'M';
        if (t.length < 90 && RE_TITLE.test(t)) return 'T';
        if (/^\s*(họ|full name|name|lớp|class)/i.test(t) && RE_CODE.test(t)) return 'c';
        return '';
      });
      const isQ = (i, so) => isP(els[i]) && (so ? RE_QNUM.test(tx[i]) : RE_QUESTION.test(tx[i]));
      const nWord = els.filter((e, i) => isQ(i, false)).length, nNum = els.filter((e, i) => isQ(i, true)).length;
      this.numOnly = nWord < 3 && nNum > nWord; const so = this.numOnly;
      // vùng: mỗi đề bắt đầu ở phần đầu trang và kết thúc ở dòng HẾT, hướng dẫn chấm hoặc đề kế tiếp
      const exams = [], grads = []; let cur = null, zone = 'top', g = null, last = 0, seenPart = {};
      const mo = (i) => { cur = { start: i, end: els.length, q: [], tail: -1, titled: false }; exams.push(cur); zone = 'E'; last = 0; seenPart = {}; };
      const dong = (i) => { if (cur && cur.end > i) cur.end = i; };
      for (let i = 0; i < els.length; i++) {
        const L = loai[i];
        if (L === 'G') { dong(i); g = { start: i, end: els.length }; grads.push(g); zone = 'G'; cur = null; continue; }
        if (L === 'M') { dong(i); if (g && zone === 'G') g.end = i; zone = 'M'; cur = null; continue; }
        if (zone === 'G') { if (L === 'E' || (L === 'c' && !isTbl(els[i]))) { g.end = i; mo(i); } continue; }
        if (L === 'E' || L === 'e') { if (!cur || cur.q.length) { dong(i); mo(i); } continue; }
        if (L === 'T') { if (!cur || (cur.q.length && zone === 'X')) { dong(i); mo(i); cur.titled = true; } else if (!cur.q.length) cur.titled = cur.titled || zone === 'M'; continue; }
        if (L === 'X') { if (cur && cur.q.length) { cur.tail = i; zone = 'X'; } continue; }
        if (zone === 'X') { if (!tx[i] && !full[i]) continue; if (RE_END_NOTE.test(tx[i]) || (tx[i] && !isQ(i, so) && !RE_PART.test(tx[i]) && /^\(/.test(tx[i]))) continue; dong(i); mo(i); }
        const mp = isP(els[i]) && RE_PART.exec(tx[i]);
        if (mp) { const k = mp[1].toUpperCase() + mp[2]; if (cur && cur.q.length >= 3 && seenPart[k] && /^(I|1|A)$/.test(mp[2])) { dong(i); mo(i); } seenPart[k] = 1; }
        const mq = isQ(i, so) ? (so ? RE_QNUM : RE_QUESTION).exec(els[i] && ptext(els[i])) : null;
        if (!mq) continue;
        const n = +(so ? mq[1] : mq[2]);
        if (so && last && !(n > last && n <= last + 3) && !(n === 1 && zone !== 'M')) continue;
        if (zone === 'M' || zone === 'top') { if (zone === 'M') continue; mo(0); cur.start = 0; }
        if (!cur) continue;
        cur.q.push(i); last = n;
      }
      this.grads = grads.map((x) => els.slice(x.start, x.end));
      const that = exams.filter((x) => x.q.length >= 2); const m0 = loai.indexOf('M'), p0 = tx.findIndex((t) => RE_PURPOSE.test(t)); const topEnd = Math.min(...[m0, p0, that.length ? that[0].start : 0].filter((x) => x >= 0));
      this.top = els.slice(0, Math.max(0, topEnd)).filter((e) => !isBlank(e));
      if (m0 >= 0 && m0 === topEnd && isP(els[m0]) && /MA TRẬN\s+(?:VÀ ĐẶC TẢ\s+)?ĐỀ/i.test(tx[m0]) && !this.top.some((e) => /KIỂM TRA|ĐỀ THI/i.test(elText(e)))) {
        const c = els[m0].cloneNode(true); const mm = /MA TRẬN\s+(?:VÀ ĐẶC TẢ\s+)?(?=ĐỀ)/i.exec(ptext(c)); replaceSpan(c, mm.index, mm.index + mm[0].length, ''); this.top.push(c);
        for (let i = m0 + 1; i < els.length && i < m0 + 6 && isP(els[i]) && !RE_PURPOSE.test(tx[i]) && tx[i].length < 90; i++) if (tx[i]) this.top.push(els[i]);
      }
      const keys = this.grads.map(readKeys); this.keys = keys;
      this.exams = exams.filter((x) => x.q.length >= 2).map((x) => {
        const h = els.slice(x.start, x.q[0]).map((e) => norm(elText(e))).join(' '); const m = RE_CODE.exec(h);
        const vung = els.slice(x.q[0], x.end); let marked = 0;
        for (const e of vung) if (desc(e, W, 'color').some((c) => isRed(wattr(c, 'val'))) || (isP(e) && RE_SOLUTION.test(ptext(e)))) marked++;
        return Object.assign(x, { code: m ? m[1] : '', count: x.q.length, marked });
      });
      const maDem = {}; this.exams.forEach((x, i) => { const k = x.code || `Đề ${i + 1}`; maDem[k] = (maDem[k] || 0) + 1; x.label = (x.code ? `Mã đề ${x.code}` : `Đề ${i + 1}`) + (maDem[k] > 1 ? ' (bản học sinh)' : ''); });
    }

    /** Chọn đề thứ k trong tệp làm đề gốc rồi đọc từng câu. */
    pick(k) {
      const x = this.exams[k], els = this.els, tx = this.tx, so = this.numOnly;
      const m = { fileName: this.fileName, baseName: this.fileName.replace(/\.(docx|doc)$/i, ''), examIndex: k, code: x.code, header: [], parts: [], tail: [], grading: [], sect: null, textWidth: 9600, subject: '', hasCodeField: false, hasNameLine: false, warnings: [] };
      this.model = m;
      let q0 = x.q[0]; while (q0 - 1 >= x.start && !RE_TITLE.test(tx[q0 - 1])) { let j = q0 - 1; while (j >= x.start && (this._isPart(tx[j]) === false)) j--; if (j >= x.start && this._isPart(tx[j]) && j < x.q[0]) q0 = j; break; }
      if (q0 === x.q[0]) while (q0 - 1 >= x.start && isP(els[q0 - 1]) && RE_INSTR.test(tx[q0 - 1])) q0--;
      let head = els.slice(x.start, q0);
      const it = head.findIndex((e) => isP(e) && RE_TITLE.test(norm(ptext(e))) && norm(ptext(e)).length < 60);
      const coDau = head.some((e, i) => isTbl(e) && /TRƯỜNG|UBND|SỞ|KIỂM TRA|HỌC K/i.test(norm(elText(e)))) || (x.start === 0);
      if (it >= 0 && !coDau) head = this.top.filter((e) => !/MA TRẬN|ĐẶC TẢ/i.test(norm(elText(e)))).concat(head.slice(it + 1));
      while (head.length && isBlank(head[head.length - 1])) head.pop();
      m.header = head;
      let tail = x.end; if (x.tail >= 0) tail = x.tail;
      m.tail = x.tail >= 0 ? [els[x.tail]].concat(els.slice(x.tail + 1, x.end).filter((e) => isP(e) && RE_END_NOTE.test(norm(ptext(e))) && !/SẢN PHẨM/.test(ptext(e)))) : [];
      for (let i = q0; i < els.length && !m.sect; i++) m.sect = desc(els[i], W, 'sectPr')[0] || null;
      if (!m.sect) m.sect = firstKid(this.body, 'sectPr') || frag(this.doc, '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="851" w:right="851" w:bottom="851" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr>')[0];
      const tw = parseInt(wattr(firstKid(m.sect, 'pgSz'), 'w'), 10) - parseInt(wattr(firstKid(m.sect, 'pgMar'), 'left'), 10) - parseInt(wattr(firstKid(m.sect, 'pgMar'), 'right'), 10); if (tw > 3000) m.textWidth = tw;

      const qs = new Set(x.q); let part = null, q = null;
      const moPart = (e, t) => { part = new Part(); if (e) { part.heading.push(e); part.title = t; } m.parts.push(part); q = null; };
      for (let i = q0; i < tail; i++) {
        const e = els[i], t = tx[i];
        if (isP(e) && !qs.has(i) && this._isPart(t) && !(q && RE_PART_ROMAN.test(t) && /^[A-E]/.test(t) && !/TRẮC NGHIỆM|TỰ LUẬN|LISTENING|READING|WRITING|PHONETICS|VOCABULARY|GRAMMAR/.test(t))) { moPart(e, t); continue; }
        if (qs.has(i)) {
          if (!part) moPart();
          q = new Question(); const s = ptext(e); const mq = (so ? RE_QNUM : RE_QUESTION).exec(s);
          q.prefix = so ? '' : mq[1]; q.number = +(so ? mq[1] : mq[2]); q.sep = (so ? mq[2] : mq[3]) || ''; q.labelEnd = mq[0].length;
          q.elements.push(e); part.questions.push(q); continue;
        }
        if (q) q.elements.push(e); else if (part) part.heading.push(e); else moPart(e, isP(e) ? t : '');
      }
      m.parts.forEach((p) => this._tableQuestions(p));
      for (let pi = 0; pi < m.parts.length; pi++) {
        const p = m.parts[pi]; const ht = norm(p.heading.map((e) => (isTbl(e) ? norm(elText(e)).slice(0, 120) : ptext(e))).join(' '));
        p.headText = ht;
        for (let qi = 0; qi < p.questions.length; qi++) { const qq = p.questions[qi]; this._analyze(qq, (p.sub ? p.parentText || '' : '') + ' ' + ht); if (this._splitContext(m, pi, qi)) break; }
      }
      m.parts = m.parts.filter((p) => p.questions.length || p.heading.some((e) => !isBlank(e)));
      let seq = 0;
      m.parts.forEach((p, pi) => p.questions.forEach((qq) => { qq.seq = ++seq; qq.partIndex = pi; }));
      m.parts.forEach((p) => this._defaults(p));
      this._applyKeys(k);
      const htxt = m.header.map(elText).join(' ');
      m.hasCodeField = /mã\s*đề/i.test(htxt); m.hasNameLine = /họ\s*(và|,)?\s*tên|full name|họ tên/i.test(htxt + ' ' + (m.parts[0] ? m.parts[0].headText || '' : ''));
      const sm = htxt.replace(/\n/g, '  ').match(/Môn(?:\s*thi)?\s*:?\s*([^\n\t]{2,50}?)(?:\s*[-–]\s*Lớp|\s*Lớp|\s{2,}|\t|$|Thời|\(|•)/i); m.subject = sm ? norm(sm[1]).replace(/^[ .:\-–]+|[ .:\-–]+$/g, '') : '';
      if (this.exams.length > 1) m.warnings.push(`Tệp có ${this.exams.length} đề, app đang dùng ${x.label} làm đề gốc.`);
      const gi = this.grads.findIndex((g) => g.length && els.indexOf(g[0]) >= x.end); m.grading = this.grads[gi >= 0 ? gi : 0] || [];
      return m;
    }

    _isPart(t) { return !!t && t.length < 400 && (RE_PART.test(t) || RE_PART_ROMAN.test(t)); }

    /** Phần Đúng/Sai nằm trọn trong một bảng: mỗi nhóm dòng "Câu 1", a, b, c, d là một câu. */
    _tableQuestions(p) {
      if (p.questions.length) return;
      const i = p.heading.findIndex((e) => isTbl(e) && kidsNamed(e, 'tr').filter((r) => RE_QUESTION.test(ptext(desc(r, W, 'p')[0] || r))).length >= 1 && /đúng|true/i.test(norm(elText(e)).slice(0, 60) + p.title));
      if (i < 0) return;
      const tbl = p.heading[i]; const pre = []; let q = null;
      for (const tr of kidsNamed(tbl, 'tr')) {
        const p0 = desc(tr, W, 'p').find((x) => norm(ptext(x))); const mq = p0 && RE_QUESTION.exec(ptext(p0));
        if (mq) { q = new Question(); q.prefix = mq[1]; q.number = +mq[2]; q.sep = mq[3] || ''; q.labelEnd = mq[0].length; q.rows = [tr]; q.kind = KIND.TF; p.questions.push(q); }
        else if (q) q.rows.push(tr); else pre.push(tr);
      }
      p.table = { tbl, pre, after: p.heading.slice(i + 1) }; p.heading = p.heading.slice(0, i);
    }

    _analyze(q, ht) {
      if (q.rows) { this._analyzeRows(q, q.rows, kids(q.rows[0].parentNode).filter((r) => isW(r, 'tr'))[0]); const c0 = desc(q.rows[0], W, 'p').find((x) => norm(ptext(x))); q.stem = norm(preview(c0)).replace(RE_QUESTION, '').replace(/^[ :.]+/, ''); q.hasImage = q.rows.some(hasImage); q.hasMath = q.rows.some(hasMath); return; }
      let els = q.elements; while (els.length > 1 && isBlank(els[els.length - 1]) && !els[els.length - 1].getElementsByTagNameNS(W, 'sectPr').length) els = els.slice(0, -1);
      const si = els.findIndex((e, i) => i && isP(e) && RE_SOLUTION.test(ptext(e)));
      if (si > 0) { q.solution = els.slice(si); els = els.slice(0, si); }
      q.hasMath = els.some(hasMath); q.hasImage = els.some(hasImage);
      const h0 = els[0], t0 = ptext(h0);
      const lv = RE_LEVEL.exec(t0); if (lv) { const v = lv[1].toLowerCase(); q.level = { nb: 'NB', th: 'TH', vd: 'VD', vdc: 'VDC', 'nhận biết': 'NB', 'biết': 'NB', 'thông hiểu': 'TH', 'hiểu': 'TH', 'vận dụng': 'VD', 'vận dụng cao': 'VDC' }[v] || ''; q.levelText = lv[0]; }
      q.elements = els;
      q.stem = norm(preview(cutPara(h0, q.labelEnd, 1e9))).replace(RE_LEVEL, ' ').replace(/^[ :.]+|[ :]+$/g, '');
      if (this._options(q, els)) return this._solution(q);
      // Đúng/Sai
      const dsHead = /đúng\s*[,–\-/(hoặc ]*\s*sai|true\s*(?:or|\/|,|\()\s*false|\(đ\)|đúng.{0,40}sai/i.test(ht);
      const tb = els.find((e) => isTbl(e) && kidsNamed(e, 'tr').filter((r) => RE_TF.test(norm(elText(kidsNamed(r, 'tc')[0] || r)))).length >= 2);
      if (tb && (dsHead || /đúng|sai|true|đ\s*s/i.test(norm(elText(kidsNamed(tb, 'tr')[0]))))) { q.tfTable = tb; q.kind = KIND.TF; this._analyzeRows(q, kidsNamed(tb, 'tr'), kidsNamed(tb, 'tr')[0]); if (q.items.length >= 2) return this._solution(q); q.kind = KIND.ESSAY; }
      if (dsHead) {
        const ne = []; els.forEach((e, i) => { // "a) ... b) ... c) ..." viết liền trong một đoạn thì tách ra
          if (!i || !isP(e)) { ne.push(e); return; }
          const t = ptext(e); const cut = [0]; let L = RE_TF.exec(t) ? RE_TF.exec(t)[1] : null;
          while (L && L < 'd') { const nx = String.fromCharCode(L.charCodeAt(0) + 1); const r = new RegExp('\\s' + nx + '\\s*[.)]\\s', 'g'); r.lastIndex = cut[cut.length - 1] + 2; const mm = r.exec(t); if (!mm) break; cut.push(mm.index + 1); L = nx; }
          if (cut.length === 1) { ne.push(e); return; }
          cut.push(t.length); for (let j = 0; j + 1 < cut.length; j++) ne.push(cutPara(e, cut[j], cut[j + 1]));
        });
        const its = ne.map((e, i) => [i, i && isP(e) ? RE_TF.exec(ptext(e)) : null]).filter((v) => v[1]);
        if (its.length >= 3 && its.slice(0, 3).map((v) => v[1][1]).join('') === 'abc') {
          q.kind = KIND.TF; q.elements = ne; const i0 = its[0][0]; q.items = its.slice(0, 4).map(([i, mm]) => ({ el: ne[i], labelEnd: mm[0].length }));
          q.head = ne.slice(0, i0); q.after = ne.slice(its[Math.min(3, its.length - 1)][0] + 1);
          q.tfStatements = q.items.map((v) => norm(preview(v.el).replace(RE_LEAK_END, '')));
          const leak = q.items.map((v) => { const mm = RE_LEAK_END.exec(ptext(v.el)); return mm ? normDS(mm[1]) : null; });
          if (leak.length === 4 && leak.every(Boolean)) { q.tfKey = leak; q.correctSource = 'mark'; }
          else { const dau = q.items.map((v) => { const f = formats(v.el, 0, ptext(v.el).length); return ratio(f, 'red') >= 0.5 || ratio(f, 'hl') >= 0.5; }); if (dau.length === 4 && dau.some(Boolean) && !dau.every(Boolean)) { q.tfKey = dau.map((d) => (d ? 'Đ' : 'S')); q.correctSource = 'mark'; q.warnings.push('ý tô màu được hiểu là Đúng, ý không tô là Sai, thầy/cô xem lại.'); } }
          return this._solution(q);
        }
      }
      q.kind = /trả lời ngắn|short answer|điền (?:số|đáp án|kết quả)/i.test(ht) ? KIND.SHORT : KIND.ESSAY;
      return this._solution(q);
    }

    _solution(q) {
      if (!q.solution.length) return;
      const t = norm(q.solution.map(ptext0).join(' ')).replace(RE_SOLUTION, '');
      if (q.kind === KIND.MCQ && !q.correct) { const L = /^\s*(?:là\s*)?([A-E])(?![a-zà-ỹA-Z])/.exec(t); if (L && LETTERS.indexOf(L[1]) < q.n) { q.correct = L[1]; q.correctSource = 'line'; } }
      if (q.kind === KIND.TF && !q.tfKey) { const ds = parseDS(t); if (ds) { q.tfKey = ds; q.correctSource = 'line'; } }
      if (q.kind === KIND.SHORT && !q.shortKey) q.shortKey = shortOf(t).slice(0, 60);
    }

    _analyzeRows(q, rows, headRow) {
      const hc = kidsNamed(headRow, 'tc').map((c) => norm(elText(c)).toUpperCase()); const cD = hc.findIndex((c) => /^(ĐÚNG|Đ|TRUE|T)$/.test(c)), cS = hc.findIndex((c) => /^(SAI|S|FALSE|F)$/.test(c));
      q.items = []; const key = [];
      for (const r of rows) {
        const cells = kidsNamed(r, 'tc'); const p = cells.map((c) => desc(c, W, 'p').find((x) => norm(ptext(x)))).find((x) => x && RE_TF.test(ptext(x))); if (!p || q.items.length >= 4) continue;
        const ci = cells.findIndex((c) => desc(c, W, 'p').includes(p)); let v = null; const marks = [];
        cells.forEach((c, i) => { if (i <= ci) return; const s = norm(elText(c)); if (!s || s.length > 5) return; marks.push(c); const ds = normDS(s); if (ds && !(i === cD && ds === 'S') && !(i === cS && ds === 'Đ')) v = ds; else if (/^[xX✓✔vV×+]$/.test(s)) v = i === cD ? 'Đ' : i === cS ? 'S' : v; });
        const lk = RE_LEAK_END.exec(ptext(p)); if (!v && lk) v = normDS(lk[1]);
        q.items.push({ row: r, el: p, labelEnd: RE_TF.exec(ptext(p))[0].length, marks }); key.push(v);
      }
      q.tfStatements = q.items.map((v) => norm(preview(v.el).replace(RE_LEAK_END, '')));
      if (key.length === 4 && key.every(Boolean)) { q.tfKey = key; q.correctSource = 'mark'; }
    }

    /** Tìm các phương án A, B, C... Trả về true nếu là câu trắc nghiệm. */
    _options(q, els) {
      const L = [];
      els.forEach((e, k) => {
        if (isP(e)) { L.push({ k, p: e, t: ptext(e) }); return; }
        if (!isTbl(e)) return;
        const ps = desc(e, W, 'p').filter((p) => norm(ptext(p)) || hasVisual(p)); const op = ps.filter((p) => /^\s*[A-E]\s*[.)]/.test(ptext(p)));
        if (op.length >= 2 && op.length >= ps.length * 0.6) ps.forEach((p) => L.push({ k, p, t: ptext(p), cell: true })); else L.push({ k, p: null, t: '', stop: true });
      });
      const lab = (c) => new RegExp('(^|[\\s\u2063.;,)])(' + c + '\\s*[.)])(?![.)])', 'g');
      const chain = (i, a, b) => {
        const mk1 = [{ i, a, b }]; let li = i, pos = b;
        for (const c of LETTERS.slice(1)) {
          let f = null;
          for (let j = li, le = 0; j < L.length && !f && j <= li + 3; j++) {
            if (L[j].stop) break;
            const r = lab(c); r.lastIndex = j === li ? pos : 0; const mm = r.exec(L[j].t);
            if (mm && (j === li || L[j].cell || !norm(L[j].t.slice(0, mm.index + mm[1].length)))) f = { i: j, a: mm.index + mm[1].length, b: mm.index + mm[0].length };
            else if (j > li && norm(L[j].t)) { if (++le > 1 || RE_INSTR.test(L[j].t) || this._isPart(norm(L[j].t))) break; }
          }
          if (!f) break;
          mk1.push(f); li = f.i; pos = f.b;
        }
        return mk1;
      };
      let marks = null;
      for (let i = 1; i < L.length && !marks; i++) { const mm = !L[i].stop && /^\s*(A\s*[.)])/.exec(L[i].t); if (mm) { const c = chain(i, mm[0].length - mm[1].length, mm[0].length); if (c.length >= 2) marks = c; } }
      for (let i = 0; i < L.length && !marks; i++) {
        if (L[i].stop) continue; const r = lab('A'); r.lastIndex = i ? 0 : Math.max(0, q.labelEnd - 1); const c = []; let mm;
        while ((mm = r.exec(L[i].t))) c.push([mm.index + mm[1].length, mm.index + mm[0].length]);
        for (const [a, b] of c.reverse()) { const ch = chain(i, a, b); if (ch.length >= 2) { marks = ch; q.inline = true; break; } }
      }
      if (!marks) return false;
      const n = marks.length; const lastI = marks[n - 1].i;
      const opts = marks.map((mm, x) => {
        const nx = marks[x + 1]; const pcs = [];
        for (let j = mm.i; j <= (nx ? nx.i : mm.i); j++) {
          let a = j === mm.i ? mm.b : 0, b = nx && j === nx.i ? nx.a : L[j].t.length; const t = L[j].t;
          while (a < b && /\s/.test(t[a])) a++; while (b > a && /\s/.test(t[b - 1])) b--;
          if (b > a) pcs.push({ p: L[j].p, a, b });
        }
        return { pcs, label: { p: L[mm.i].p, a: mm.a, b: mm.b } };
      });
      if (opts.some((o) => !o.pcs.length)) return false;
      q.kind = KIND.MCQ; q.n = n; q.options = opts;
      q.optionTexts = opts.map((o) => norm(o.pcs.map((c) => preview(cutPara(c.p, c.a, c.b))).join(' ')));
      q.optionVisual = opts.map((o) => o.pcs.some((c) => L.find((l) => l.p === c.p).t.slice(c.a, c.b).includes(VIS)));
      const m0 = marks[0], k0 = L[m0.i].k;
      if (q.inline) { q.head = els.slice(0, k0).concat([cutPara(L[m0.i].p, 0, trimEnd(L[m0.i].t, m0.a))]); if (m0.i === 0) q.stem = norm(preview(cutPara(q.head[0], q.labelEnd, 1e9))).replace(/^[ :.]+/, ''); }
      else q.head = els.slice(0, k0);
      q.inlineTail = q.inline && lastI === m0.i;
      q.after = els.slice(L[lastI].k + 1).filter((e) => !isBlank(e));
      q.template = L[m0.i].p; q.labelRpr = (formats(opts[0].label.p, opts[0].label.a, opts[0].label.b)[0] || [null])[0];
      // đáp án theo dấu hiệu trong đề
      const fl = opts.map((o) => formats(o.label.p, o.label.a, o.label.b)), fb = opts.map((o) => o.pcs.flatMap((c) => formats(c.p, c.a, c.b)));
      const one = (f) => { const v = range(n).filter(f); return v.length === 1 ? v[0] : v.length > 1 ? -2 : -1; };
      for (const mm of ['red', 'hl', 'u', 'b']) {
        let v = mm === 'b' ? one((i) => ratio(fb[i], 'b') >= 0.6) : mm === 'u' ? one((i) => ratio(fl[i], 'u') >= 0.5) : one((i) => ratio(fb[i], mm) >= 0.5 || (ratio(fl[i], mm) >= 0.5 && !fl.every((f) => ratio(f, mm) >= 0.5)));
        if (mm === 'u' && v === -1) { v = one((i) => ratio(fb[i], 'u') >= 0.99); if (v >= 0 && fb.some((f, i) => i !== v && ratio(f, 'u') > 0)) v = -1; }
        if (mm === 'b' && v >= 0 && fb.some((f, i) => i !== v && ratio(f, 'b') > 0.2)) v = -1;
        if (v === -2 && (mm === 'red' || mm === 'hl')) { q.warnings.push('có nhiều hơn một phương án được tô màu.'); break; }
        if (v >= 0) { q.correct = LETTERS[v]; q.correctSource = 'mark'; q.mark = mm; break; }
      }
      // phương án đúng khác hẳn các phương án còn lại về chữ đậm, gạch chân, nghiêng: phải xoá ở đề học sinh
      const dv = q.correct ? LETTERS.indexOf(q.correct) : -1; q.emph = {};
      if (dv >= 0) for (const mm of ['b', 'u', 'i']) if (ratio(fb[dv], mm) >= 0.6 && fb.every((f, i) => i === dv || ratio(f, mm) < 0.2)) q.emph[mm] = true;
      // phương án phải giữ chỗ
      if (q.optionTexts.every((t) => TF_WORDS.test(t))) { q.pinned = range(n); q.groups = []; }
      else {
        q.pinned = range(n).filter((i) => SPECIAL.test(q.optionTexts[i]));
        const nhac = new Set(); q.pinned.forEach((i) => { const t = q.optionTexts[i]; for (const x of t.matchAll(/(?<![A-Za-zÀ-ỹ])([A-E])(?![A-Za-zÀ-ỹ'’])/g)) { const j = LETTERS.indexOf(x[1]); if (j < n && !q.pinned.includes(j)) nhac.add(j); } });
        const con = range(n).filter((i) => !q.pinned.includes(i));
        q.groups = nhac.size && nhac.size < con.length ? [[...nhac].sort(), con.filter((i) => !nhac.has(i))] : [con];
      }
      return true;
    }

    /** Đoạn văn, bảng, hình đứng sau câu trắc nghiệm mà dùng cho các câu sau thì mở nhóm mới. */
    _splitContext(m, pi, qi) {
      const p = m.parts[pi], q = p.questions[qi]; if (p.table) return false;
      const con = p.questions.slice(qi + 1);
      const moi = (heading, qs, khac) => {
        const n = new Part(); n.heading = heading; n.sub = true; n.questions = qs; n.parentText = (p.parentText || '') + ' ' + (p.headText || ''); n.title = ''; p.questions = p.questions.slice(0, qi + 1);
        const ds = [n]; if (khac && khac.length) { const r = new Part(); r.sub = true; r.parentText = n.parentText; r.questions = khac; ds.push(r); }
        m.parts.splice(pi + 1, 0, ...ds); return true;
      };
      const rg = (t) => { const mm = RE_RANGE.exec(t); return mm ? [+mm[1], +mm[2]] : null; };
      if (con.length && q.kind === KIND.MCQ && q.after.length) {
        const j = q.after.findIndex((e) => (isP(e) ? RE_INSTR.test(ptext(e)) || (rg(ptext(e)) && rg(ptext(e))[0] === con[0].number) || norm(ptext(e)).length > 160 : norm(elText(e)).length > 160));
        if (j >= 0) {
          const h = q.after.slice(j); q.after = q.after.slice(0, j); const r = h.filter(isP).map((e) => rg(ptext(e))).find((v) => v && v[0] === con[0].number); const c = r ? con.findIndex((x) => x.number > r[1]) : -1;
          return moi(h, c > 0 ? con.slice(0, c) : con, c > 0 ? con.slice(c) : null);
        }
      }
      if (con.length && q.kind !== KIND.MCQ) { const j = q.elements.findIndex((e, i) => i && isP(e) && RE_INSTR.test(ptext(e)) && rg(ptext(e)) && rg(ptext(e))[0] === con[0].number); if (j > 0) { const h = q.elements.slice(j); q.elements = q.elements.slice(0, j); q.after = q.after.filter((e) => !h.includes(e)); return moi(h, con); } }
      if (con.length && p.heading.length) { const r = p.heading.filter(isP).map((e) => RE_INSTR.test(ptext(e)) && !this._isPart(norm(ptext(e))) && rg(ptext(e))).find((v) => v && v[0] === p.questions[0].number); if (r && q.number === r[1] && con[0].number > r[1]) return moi([], con); }
      return false;
    }

    _defaults(p) {
      const ks = p.questions.map((q) => q.kind); const c = {}; ks.forEach((k) => { c[k] = (c[k] || 0) + 1; });
      p.kind = ks.length ? Object.keys(c).sort((a, b) => c[b] - c[a])[0] : KIND.ESSAY;
      const ht = norm((p.headText || '') + ' ' + p.title); const dien = [...norm(p.heading.map(elText).join(' ')).matchAll(/\(\s*(\d{1,3})\s*\)/g)].map((x) => +x[1]).filter((n) => p.questions.some((q) => q.number === n)).length;
      p.keepWhy = /\blisten|(?:bài|phần|kĩ năng|kỹ năng)\s+nghe|nghe\s+(?:và|đoạn|bài)|tapescript|\baudio/i.test(norm(p.title + ' ' + p.heading.filter(isP).slice(0, 2).map(ptext).join(' ')).slice(0, 400)) ? 'bài nghe, giữ thứ tự câu' : dien >= 2 || (p.questions.length > 1 && p.questions.every((q) => q.kind === KIND.MCQ && !norm(q.stem).replace(/[_.…\s]/g, ''))) ? 'bài điền từ, giữ thứ tự câu' : '';
      p.questions.forEach((q) => { if (q.kind !== p.kind) q.lockPosition = true; });   // phần có lẫn vài câu tự luận: các câu đó giữ chỗ
      p.shuffleQuestions = p.kind !== KIND.ESSAY && !p.keepWhy && (c[p.kind] || 0) > 1;
      p.shuffleOptions = p.kind === KIND.MCQ; p.take = 0;
      const d = /(\d+(?:[.,]\d+)?)\s*(?:điểm|đ(?![a-zà-ỹ])|pts?(?![a-z])|points?|marks?)/i.exec(p.title || ''); p.points = d ? parseFloat(d[1].replace(',', '.')) : 0;
      p.questions.forEach((q) => { if (/(?:ở|của|trong|theo|kết quả)\s+câu\s+(?:trên|trước|\d+)|previous question/i.test(q.stem)) q.lockPosition = true; });
    }

    /** Điền đáp án từ bảng đáp án của hướng dẫn chấm, đúng mã đề đang chọn. */
    _applyKeys(k) {
      const x = this.exams[k], m = this.model; const ma = (x.code || '').toUpperCase();
      const lay = (loai) => { for (const K of this.keys) { const o = K[loai]; const mas = Object.keys(o); if (!mas.length) continue; if (ma && o[ma]) return o[ma]; const rieng = mas.filter(Boolean); if (rieng.length) { const i = this.exams.filter((e, j) => j < k && e.code !== x.code).length; return o[rieng[Math.min(i, rieng.length - 1)]]; } return o['']; } return {}; };
      const dien = (kind, o, f) => { const qs = this.questions().filter((q) => q.kind === kind); const rieng = new Set(qs.map((q) => q.number)).size === qs.length; const khop = qs.some((q) => o[q.number] !== undefined); qs.forEach((q, i) => { const v = o[rieng && khop ? q.number : i + 1]; if (v !== undefined) f(q, v); }); };
      dien(KIND.MCQ, lay('M'), (q, v) => { if (q.correct && q.correct !== v) q.warnings.push(`đáp án đánh dấu trong đề là ${q.correct}, bảng đáp án ghi ${v}. App đang dùng ${q.correct}.`); else if (!q.correct && LETTERS.indexOf(v) < q.n) { q.correct = v; q.correctSource = 'key'; } });
      dien(KIND.TF, lay('T'), (q, v) => { if (!q.tfKey) { q.tfKey = v.slice(); q.correctSource = 'key'; } else if (q.tfKey.join('') !== v.join('')) q.warnings.push(`đáp án trong đề (${q.tfKey.join('')}) khác bảng đáp án (${v.join('')}).`); });
      dien(KIND.SHORT, lay('S'), (q, v) => { if (!q.shortKey) q.shortKey = String(v).slice(0, 60); });
      m.keyTables = this.keys.flatMap((K) => K.tables);
    }

    questions() { return this.model ? this.model.parts.flatMap((p) => p.questions) : []; }
    needsReview(q) { return (q.kind === KIND.MCQ && !q.correct) || (q.kind === KIND.TF && (!q.tfKey || q.tfKey.includes('?'))); }
    summary() {
      const m = this.model, qs = this.questions(); const c = (k) => qs.filter((q) => q.kind === k);
      return { file: m.fileName, subject: m.subject, total: qs.length, mcq: c('MCQ').length, tf: c('TF').length, short: c('SHORT').length, essay: c('ESSAY').length,
        mcqWithAnswer: c('MCQ').filter((q) => q.correct).length, tfWithAnswer: c('TF').filter((q) => !this.needsReview(q)).length, shortWithAnswer: c('SHORT').filter((q) => q.shortKey).length,
        math: qs.filter((q) => q.hasMath).length, image: qs.filter((q) => q.hasImage).length,
        warnings: m.warnings.concat(qs.flatMap((q) => q.warnings.map((w) => `${q.prefix || 'Câu'} ${q.number}: ${w}`))) };
    }

    // ---------------------------------------------------------------- lập kế hoạch trộn
    /** Các câu có mặt trong một mã đề của phần p (khi bốc N trên M câu). */
    _chon(p, pi, ci, salt) {
      const N = p.questions.length, tk = p.take > 0 && p.take < N ? p.take : N;
      if (tk === N) return range(N);
      const giu = range(N).filter((i) => p.questions[i].lockPosition).slice(0, tk); let can = tk - giu.length;
      const con = range(N).filter((i) => !giu.includes(i)); const nhom = {};
      con.forEach((i) => { const k = p.questions[i].level || '-'; (nhom[k] = nhom[k] || []).push(i); });
      const ks = Object.keys(nhom).sort((a, b) => LEVELS.indexOf(a) - LEVELS.indexOf(b)); const phan = ks.map((k) => (nhom[k].length * can) / con.length); const so = phan.map(Math.floor);
      let du = can - so.reduce((a, b) => a + b, 0); phan.map((v, i) => [v - so[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (du > 0 && so[i] < nhom[ks[i]].length) { so[i]++; du--; } });
      const ra = giu.slice(); const it = this._itSuDung = this._itSuDung || {};
      ks.forEach((k, i) => { // câu ít được dùng nhất ở các mã trước thì lấy trước, để các mã đề ít trùng nhau
        const rnd = rng(`${this.model.baseName}|${salt}|boc${pi}${k}|${ci}`); const d = shuffle(nhom[k], rnd).sort((a, b) => (it[`${pi}_${a}`] || 0) - (it[`${pi}_${b}`] || 0));
        d.slice(0, so[i]).forEach((x) => { ra.push(x); it[`${pi}_${x}`] = (it[`${pi}_${x}`] || 0) + 1; });
      });
      return ra.sort((a, b) => a - b);
    }

    plan(codes, salt) {
      salt = salt || ''; this._itSuDung = {};
      const m = this.model, plans = {}, small = {};
      m.parts.forEach((p, pi) => {
        const mv = range(p.questions.length).filter((i) => !p.questions[i].lockPosition);
        small[pi] = !p.shuffleQuestions || mv.length < 2 || mv.length > 5 || (p.take > 0 && p.take < p.questions.length) ? [] : shuffle(permutations(mv).filter((a) => a.some((x, i) => x !== mv[i])), rng(`${m.baseName}|${salt}|part${pi}`));
      });
      codes.forEach((code, ci) => {
        const rnd = rng(`${m.baseName}|${salt}|${code}`); const order = {}, perm = {}, iperm = {};
        m.parts.forEach((p, pi) => {
          const co = this._chon(p, pi, ci, salt); const boc = co.length < p.questions.length;
          let best = null;
          for (let lan = 0; lan < 250; lan++) {
            let ord = co.slice();
            if (p.shuffleQuestions) {
              if (small[pi].length) { const mv = range(co.length).filter((i) => !p.questions[i].lockPosition); const s = small[pi][(ci + lan) % small[pi].length]; mv.forEach((slot, k) => { ord[slot] = s[k]; }); }
              else { const vt = range(co.length).filter((i) => !p.questions[co[i]].lockPosition); const s = shuffle(vt.map((i) => co[i]), rnd); vt.forEach((slot, k) => { ord[slot] = s[k]; }); }
            }
            const pm = {};
            co.forEach((i) => {
              const q = p.questions[i]; if (q.kind !== KIND.MCQ) return; const a = range(q.n);
              if (p.shuffleOptions && !q.lockOptions) q.groups.forEach((g) => { const s = shuffle(g, rnd); g.forEach((slot, k) => { a[slot] = s[k]; }); });
              pm[i] = a;
            });
            const ans = ord.map((i) => p.questions[i]).map((q, k) => (q.kind === KIND.MCQ && q.correct && q.n > 2 ? pm[ord[k]].indexOf(LETTERS.indexOf(q.correct)) : null)).filter((x) => x !== null);
            let score = 0;
            if (ans.length > 2) {
              const n = Math.max(...co.map((i) => p.questions[i].n || 0)); const cnt = range(n).map((x) => ans.filter((v) => v === x).length); const lo = Math.floor(ans.length / n), hi = Math.ceil(ans.length / n);
              score = cnt.reduce((s, c) => s + Math.max(0, lo - 1 - c) + Math.max(0, c - hi - 1), 0);
              for (let k = 2; k < ans.length; k++) if (ans[k] === ans[k - 1] && ans[k] === ans[k - 2]) score++;
            }
            if (!best || score < best.score) best = { score, ord, pm };
            if (!score) break;
          }
          order[pi] = best.ord; Object.keys(best.pm).forEach((i) => { perm[`${pi}_${i}`] = best.pm[i]; });
          co.forEach((i) => { const q = p.questions[i]; if (q.kind === KIND.TF) iperm[`${pi}_${i}`] = p.shuffleItems && q.items.length > 2 ? shuffle(range(q.items.length), rnd) : range(q.items.length); });
          void boc;
        });
        plans[code] = { order, perm, iperm, nums: this._numbers(order) };
      });
      this.plans = plans; return plans;
    }

    /** Số thứ tự câu in ra: giữ đúng cách đánh số của đề gốc (liền mạch hoặc đếm lại từng phần). */
    _numbers(order) {
      const m = this.model, o = {}; const boc = m.parts.some((p, pi) => order[pi].length < p.questions.length);
      let last = 0, lai = false; for (const p of m.parts) { if (!p.questions.length) continue; if (last && p.questions[0].number <= last) lai = true; last = p.questions[p.questions.length - 1].number; }
      let chay = 0;
      m.parts.forEach((p, pi) => { if (!boc) { o[pi] = p.questions.map((q) => q.number); return; } if (lai && !p.sub) chay = 0; o[pi] = order[pi].map(() => ++chay); });
      return o;
    }

    answersFor(code) {
      const pl = this.plans[code];
      return this.model.parts.map((p, pi) => ({
        title: p.title, kind: p.kind,
        items: pl.order[pi].map((src, i) => {
          const q = p.questions[src]; let a = null;
          if (q.kind === KIND.MCQ) a = q.correct ? LETTERS[pl.perm[`${pi}_${src}`].indexOf(LETTERS.indexOf(q.correct))] : '?';
          else if (q.kind === KIND.TF) a = this.needsReview(q) ? null : pl.iperm[`${pi}_${src}`].map((j) => q.tfKey[j]);
          else if (q.kind === KIND.SHORT) a = q.shortKey || '';
          return { no: pl.nums[pi][i], orig: q.number, seq: q.seq, kind: q.kind, n: q.n, answer: a };
        }),
      }));
    }

    // ---------------------------------------------------------------- dựng câu
    _cp(e) { const c = e.cloneNode(true); desc(c, W, 'sectPr').forEach(drop); return c; }

    _label(p, q, n) {
      const doc = p.ownerDocument; const s = ptext(p); const mq = (q.prefix ? RE_QUESTION : RE_QNUM).exec(s); if (!mq) return;
      const lv = RE_LEVEL.exec(s); if (lv && q.level) replaceSpan(p, lv.index, lv.index + lv[0].length, ' ');
      if (!q.prefix) { const a = s.search(/\d/); replaceSpan(p, a, a + mq[1].length, String(n)); keepNext(p); return; }
      const a = s.indexOf(mq[1]); let b = mq[0].length; while (b < s.length && /[ \t]/.test(s[b])) b++;
      const f = formats(p, a, mq[0].length)[0]; const t = f && f[0] ? f[0].cloneNode(true) : mk(doc, 'rPr');
      replaceSpan(p, a, b, '');
      removeKids(t, ['u', 'spacing', 'color', 'i', 'iCs', 'highlight', 'shd', 'vertAlign']); setChild(t, mk(doc, 'b'), RPR_ORDER); setChild(t, mk(doc, 'color', { val: '000000' }), RPR_ORDER);
      const run = (text, u) => { const r = mk(doc, 'r'); const rp = t.cloneNode(true); if (u) setChild(rp, mk(doc, 'u', { val: 'single' }), RPR_ORDER); r.appendChild(rp); const x = mk(doc, 't'); x.textContent = text; x.setAttribute('xml:space', 'preserve'); r.appendChild(x); return r; };
      const pp = firstKid(p, 'pPr'); const ref = pp ? pp.nextSibling : p.firstChild; const r1 = run(`${q.prefix} ${n}`, true), r2 = run((q.sep || '') + ' ', false);
      p.insertBefore(r1, ref); p.insertBefore(r2, ref);
      setJc(p, /^both$/.test(wattr(firstKid(pp, 'jc'), 'val')) ? 'both' : 'left'); setInd(p, 0, 0); keepNext(p);
    }

    _run(text, rpr, o) {
      const doc = this.doc; const r = mk(doc, 'r'); const rp = rpr ? rpr.cloneNode(true) : mk(doc, 'rPr');
      removeKids(rp, ['color', 'highlight', 'u', 'spacing', 'shd', 'w', 'position']);
      if (o && o.red) setChild(rp, mk(doc, 'color', { val: 'FF0000' }), RPR_ORDER);
      r.appendChild(rp); if (o && o.tab) r.appendChild(mk(doc, 'tab'));
      if (text) { const t = mk(doc, 't'); t.textContent = text; t.setAttribute('xml:space', 'preserve'); r.appendChild(t); }
      return r;
    }
    /** Chữ của phương án src, nhãn mới label. */
    _optNodes(q, src, label, o) {
      const out = [this._run(label + '. ', q.labelRpr, o)]; const dung = q.correct && LETTERS.indexOf(q.correct) === src;
      q.options[src].pcs.forEach((c, i) => {
        const p = cutPara(c.p, c.a, c.b); clearMarks(p, dung ? q.emph : null);
        if (o.red) for (const r of desc(p, W, 'r')) setChild(rprOf(r), mk(this.doc, 'color', { val: 'FF0000' }), RPR_ORDER);
        if (i) out.push(this._run(' ', q.labelRpr, {}));
        kids(p).filter((k) => !isW(k, 'pPr')).forEach((k) => out.push(k));
      });
      return out;
    }
    _optWidth(q, src) {
      const sz = parseInt(wattr(firstKid((formats(q.options[src].pcs[0].p, 0, 1e6)[0] || [null])[0], 'sz'), 'val'), 10) || 26; let w = (q.optionTexts[src].replace(/▣/g, '').length + 3) * 128 * (sz / 26);
      for (const c of q.options[src].pcs) if (q.optionVisual[src]) for (const x of Array.from(cutPara(c.p, c.a, c.b).getElementsByTagName('wp:extent'))) w += (parseInt(x.getAttribute('cx'), 10) || 0) / 635;
      return w;
    }
    _optParas(q, perm, red) {
      const doc = this.doc, n = q.n, width = this.model.textWidth - 284; const mx = Math.max(...perm.map((s) => this._optWidth(q, s)));
      const per = (n === 4 ? [4, 2, 1] : n === 5 ? [5, 3, 1] : [n, 1]).find((c) => c === 1 || mx <= width / c - 120); const step = Math.floor(width / per); const out = [];
      for (let row = 0; row < n; row += per) {
        const p = mk(doc, 'p'); const src = firstKid(q.template, 'pPr'); const pp = src ? src.cloneNode(true) : mk(doc, 'pPr');
        removeKids(pp, ['tabs', 'numPr', 'sectPr', 'pBdr', 'keepNext', 'pageBreakBefore', 'rPr']); p.appendChild(pp);
        if (per > 1) { const tabs = mk(doc, 'tabs'); for (let k = 1; k < per; k++) tabs.appendChild(mk(doc, 'tab', { val: 'left', pos: 284 + k * step })); setChild(pp, tabs, PPR_ORDER); }
        setInd(p, 284, 0); setJc(p, 'left');
        for (let k = row; k < Math.min(n, row + per); k++) this._optNodes(q, perm[k], LETTERS[k], { tab: k !== row, red: k === red }).forEach((r) => p.appendChild(r));
        out.push(p);
      }
      out.slice(0, -1).forEach(keepNext); return out;
    }
    _mcq(q, no, perm, teacher) {
      const head = q.head.map((e) => this._cp(e)); head.forEach((h) => clearMarks(h)); const red = teacher && q.correct ? perm.indexOf(LETTERS.indexOf(q.correct)) : -1; this._label(head[0], q, no); head.forEach(keepNext);
      const after = q.after.map((e) => this._cp(e));
      if (q.inlineTail && isP(head[head.length - 1])) {
        const p = head[head.length - 1]; const trong = !norm(q.stem);
        const dai = perm.reduce((s, x) => s + this._optWidth(q, x), 0) + ptext(p).length * 128;
        if (trong || dai < this.model.textWidth * 1.9) {
          if (trong) { const st = Math.floor((this.model.textWidth - 560) / Math.max(4, q.n)); const tabs = mk(this.doc, 'tabs'); range(q.n).forEach((k) => tabs.appendChild(mk(this.doc, 'tab', { val: 'left', pos: 560 + k * st }))); setChild(getPPr(p), tabs, PPR_ORDER); setInd(p, 0, 0); }
          perm.forEach((s, k) => { if (!trong) p.appendChild(this._run('     ', q.labelRpr, {})); this._optNodes(q, s, LETTERS[k], { tab: trong, red: k === red }).forEach((r) => p.appendChild(r)); });
          removeKids(getPPr(p), ['keepNext']); return head.concat(after);
        }
      }
      return head.concat(this._optParas(q, perm, red), after);
    }
    _relabelItem(p, letter) { const t = ptext(p); const a = t.search(/[a-d]/); replaceSpan(p, a, a + 1, letter); const mm = RE_LEAK_END.exec(ptext(p)); if (mm) replaceSpan(p, mm.index, mm.index + mm[0].length, /\.\s*$/.test(t) || /\./.test(mm[0]) ? '.' : ''); }
    /** Dựng lại các dòng a, b, c, d trong bảng. rows: dòng gốc, tra về dòng mới. */
    _tfRows(q, rows, ip, teacher) {
      const vt = q.items.map((v) => rows.indexOf(v.row)); const out = rows.map((r) => r.cloneNode(true)); const moi = out.slice();
      ip.forEach((src, k) => {
        const r = rows[vt[src]].cloneNode(true); const p = desc(r, W, 'p').find((x) => RE_TF.test(ptext(x))); if (p) this._relabelItem(p, 'abcd'[k]);
        const goc = kidsNamed(rows[vt[src]], 'tc'), cs = kidsNamed(r, 'tc');
        q.items[src].marks.forEach((c) => { const x = cs[goc.indexOf(c)]; if (x) desc(x, W, 'p').forEach((y) => keepRange(y, 0, 0)); });
        clearMarks(r);
        if (teacher && !this.needsReview(q) && cs.length >= 3) { const v = q.tfKey[src]; const x = cs[cs.length - (v === 'Đ' ? 2 : 1)]; const y = x && desc(x, W, 'p')[0]; if (y) { setJc(y, 'center'); y.appendChild(this._run(v, null, { red: true })); const rp = firstKid(y.lastChild, 'rPr'); setChild(rp, frag(this.doc, TNR)[0], RPR_ORDER); setChild(rp, mk(this.doc, 'b'), RPR_ORDER); } }
        moi[vt[k]] = r;
      });
      return moi;
    }
    _tfLine(q, ip) { const s = ip.map((j, k) => `${'abcd'[k]}) ${q.tfKey[j]}`).join('   '); return frag(this.doc, `<w:p><w:pPr><w:spacing w:before="0" w:after="60"/><w:ind w:left="284"/></w:pPr><w:r><w:rPr>${TNR}<w:b/><w:color w:val="FF0000"/><w:sz w:val="26"/></w:rPr><w:t xml:space="preserve">Đáp án: ${esc(s)}</w:t></w:r></w:p>`)[0]; }
    _other(q, no, ip, teacher) {
      const xong = teacher && q.kind === KIND.TF && !this.needsReview(q); let blk;
      if (q.kind === KIND.TF && q.tfTable) {
        blk = q.elements.map((e) => { const c = this._cp(e); if (e !== q.tfTable) return c; const rows = kidsNamed(e, 'tr'); kidsNamed(c, 'tr').forEach(drop); this._tfRows(q, rows, ip, teacher).forEach((r) => c.appendChild(r)); return c; });
        if (xong && kidsNamed(kidsNamed(q.tfTable, 'tr')[0], 'tc').length < 3) blk.push(this._tfLine(q, ip));
      } else if (q.kind === KIND.TF && q.items.length) {
        const its = ip.map((j, k) => { const c = this._cp(q.items[j].el); this._relabelItem(c, 'abcd'[k]); return c; });
        blk = q.head.map((e) => this._cp(e)).concat(its, xong ? [this._tfLine(q, ip)] : [], q.after.map((e) => this._cp(e)));
      } else blk = q.elements.map((e) => this._cp(e));
      blk.forEach((e) => clearMarks(e)); if (q.kind === KIND.TF && q.tfTable && teacher) blk.filter(isTbl).forEach((t) => desc(t, W, 'r').forEach((r) => { if (/^[ĐS]$/.test(norm(desc(r, W, 't').map((x) => x.textContent).join(''))) && firstKid(firstKid(r, 'rPr'), 'color')) setW(firstKid(firstKid(r, 'rPr'), 'color'), 'val', 'FF0000'); }));
      this._label(blk[0], q, no); if (blk.length === 1) removeKids(getPPr(blk[0]), ['keepNext']);
      if (!teacher && q.kind === KIND.SHORT && q.solution.length) blk.push(frag(this.doc, `<w:p><w:pPr><w:spacing w:before="60" w:after="60"/><w:ind w:left="284"/></w:pPr><w:r><w:rPr>${TNR}<w:sz w:val="26"/></w:rPr><w:t xml:space="preserve">Trả lời: ${'.'.repeat(70)}</w:t></w:r></w:p>`)[0]);
      if (teacher) q.solution.forEach((e) => { const c = this._cp(e); for (const r of desc(c, W, 'r')) setChild(rprOf(r), mk(this.doc, 'color', { val: 'C00000' }), RPR_ORDER); blk.push(c); });
      return blk;
    }

    // ---------------------------------------------------------------- phần đầu, phần cuối
    _header(code) {
      const m = this.model, doc = this.doc; const hdr = m.header.map((e) => this._cp(e)); while (hdr.length && isBlank(hdr[0])) hdr.shift();
      hdr.forEach((e) => { removeCharSpacing(e); for (const p of (isP(e) ? [e] : desc(e, W, 'p'))) { removeKids(firstKid(p, 'pPr') || p, ['pageBreakBefore']); desc(p, W, 'br').filter((b) => wattr(b, 'type') === 'page').forEach(drop); } });
      fitTables(hdr, m.textWidth);
      if (code == null) return hdr;
      if (m.hasCodeField) {
        let thay = 0;
        for (const e of hdr) for (const p of (isP(e) ? [e] : desc(e, W, 'p'))) {
          const t = ptext(p); const mm = /(mã\s*đề(?:\s*thi)?(?:\s*số)?\s*[:.]?\s*)([0-9]{1,6}[A-Z]?|[A-Z]{1,2}[0-9]{1,4}|[.…_]{2,}|(?=\s*$))(?![0-9A-Za-zà-ỹ])/i.exec(t);
          if (mm) { const a = mm.index + mm[1].length; if (mm[2]) replaceSpan(p, a, a + mm[2].length, code); else { const f = formats(p, mm.index, a)[0]; p.appendChild(this._run((/\s$/.test(t) ? '' : ' ') + code, f ? f[0] : null, {})); } thay++; }
        }
        if (thay) return hdr;
      }
      const box = (l, r) => `<w:p><w:pPr><w:pBdr>${['top', 'left', 'bottom', 'right'].map((s) => `<w:${s} w:val="single" w:sz="6" w:space="${s === 'left' || s === 'right' ? 4 : 1}" w:color="000000"/>`).join('')}</w:pBdr><w:spacing w:before="80" w:after="0"/><w:ind w:left="${l}" w:right="${r}"/><w:jc w:val="center"/></w:pPr><w:r><w:rPr>${TNR}<w:b/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr><w:t>MÃ ĐỀ: ${esc(code)}</w:t></w:r></w:p>`;
      const tb = hdr.find((e) => isTbl(e) && kidsNamed(kidsNamed(e, 'tr')[0], 'tc').length >= 2);
      if (tb) {
        const cs = kidsNamed(kidsNamed(tb, 'tr')[0], 'tc'), cell = cs[cs.length - 1]; const cw = parseInt(wattr(firstKid(firstKid(cell, 'tcPr'), 'tcW'), 'w'), 10) || Math.floor(m.textWidth / 2);
        const ps = kidsNamed(cell, 'p'); cell.insertBefore(frag(doc, box(Math.floor(cw * 0.28), Math.floor(cw * 0.28)))[0], ps[ps.length - 1].nextSibling); return hdr;
      }
      hdr.push(frag(doc, box(Math.floor(m.textWidth * 0.36), Math.floor(m.textWidth * 0.36)))[0]); return hdr;
    }

    /** Mã đề ghi sẵn ở đầu trang, chân trang của tệp gốc cũng phải đổi theo. */
    _thayMa(xml, code) {
      if (!/m\s*ã|đ\s*ề/i.test(xml.replace(/<[^>]+>/g, ''))) return xml;
      const d = new DOMParserImpl().parseFromString(xml, 'application/xml'); let co = 0;
      for (const p of desc(d.documentElement, W, 'p')) { const t = ptext(p); const mm = /(mã\s*đề(?:\s*thi)?(?:\s*số)?\s*[:.]?\s*)([0-9]{1,6}[A-Z]?|[A-Z]{1,2}[0-9]{1,4}|[.…_]{2,})(?![0-9A-Za-zà-ỹ])/i.exec(t); if (mm) { replaceSpan(p, mm.index + mm[1].length, mm.index + mm[0].length, code); co++; } }
      return co ? new XMLSerializerImpl().serializeToString(d) : xml;
    }

    async _pack(newEls, footer, code) {
      const saved = kids(this.body); const sect = this.model.sect.cloneNode(true); removeKids(sect, ['type']);
      let rels = await (this.zip.file('word/_rels/document.xml.rels') ? this.zip.file('word/_rels/document.xml.rels').async('string') : ''), ct = await this.zip.file('[Content_Types].xml').async('string'); let foot = null;
      if (footer && !firstKid(sect, 'footerReference') && rels) {
        foot = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr xmlns:w="${W}"><w:p><w:pPr><w:jc w:val="right"/></w:pPr>${[['t', footer + ' - Trang '], ['f', 'PAGE'], ['t', '/'], ['f', 'NUMPAGES']].map(([k, v]) => (k === 't' ? `<w:r><w:rPr>${TNR}<w:sz w:val="20"/></w:rPr><w:t xml:space="preserve">${esc(v)}</w:t></w:r>` : `<w:r><w:rPr>${TNR}<w:sz w:val="20"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr>${TNR}<w:sz w:val="20"/></w:rPr><w:instrText xml:space="preserve"> ${v} </w:instrText></w:r><w:r><w:rPr>${TNR}<w:sz w:val="20"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:rPr>${TNR}<w:sz w:val="20"/></w:rPr><w:t>1</w:t></w:r><w:r><w:rPr>${TNR}<w:sz w:val="20"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r>`)).join('')}</w:p></w:ftr>`;
        rels = rels.replace('</Relationships>', '<Relationship Id="rIdTronDeF" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footerTronDe.xml"/></Relationships>');
        ct = ct.replace('</Types>', '<Override PartName="/word/footerTronDe.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>');
        const fr = mk(this.doc, 'footerReference', { type: 'default' }); fr.setAttributeNS(R, 'r:id', 'rIdTronDeF'); const h = kidsNamed(sect, 'headerReference').pop(); sect.insertBefore(fr, h ? h.nextSibling : sect.firstChild);
      }
      while (this.body.firstChild) this.body.removeChild(this.body.firstChild);
      newEls.forEach((e) => this.body.appendChild(e)); this.body.appendChild(sect);
      let xml; try { xml = new XMLSerializerImpl().serializeToString(this.doc); } finally { while (this.body.firstChild) this.body.removeChild(this.body.firstChild); saved.forEach((e) => this.body.appendChild(e)); }
      const out = new JSZip();
      for (const name of Object.keys(this.zip.files)) {
        const f = this.zip.files[name]; if (f.dir) continue;
        out.file(name, name === 'word/document.xml' ? xml : foot && name === 'word/_rels/document.xml.rels' ? rels : foot && name === '[Content_Types].xml' ? ct : /^word\/(header|footer)\d*\.xml$/.test(name) ? this._thayMa(await f.async('string'), code || '') : await f.async('uint8array'));
      }
      if (foot) out.file('word/footerTronDe.xml', foot);
      return out.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
    }

    async buildExam(code, teacher) {
      const m = this.model, pl = this.plans[code], doc = this.doc; const out = this._header(code);
      if (!m.hasNameLine) out.push(frag(doc, `<w:p><w:pPr><w:spacing w:before="120" w:after="120"/></w:pPr><w:r><w:rPr>${TNR}<w:sz w:val="26"/></w:rPr><w:t xml:space="preserve">Họ và tên: ........................................................... Lớp: ............ SBD: ............</w:t></w:r></w:p>`)[0]);
      const nd = out.length;
      m.parts.forEach((p, pi) => {
        if (p.questions.length && !pl.order[pi].length) return;
        for (const e of p.heading) { const c = this._cp(e); if (isP(c)) { const t = ptext(c); const lead = t.length - t.replace(/^[ \t]+/, '').length; if (lead) replaceSpan(c, 0, lead, ''); if (!isBlank(c) && this._isPart(norm(t))) { setInd(c, 0, 0); keepNext(c); } } clearMarks(c); out.push(c); }
        if (p.table) {
          const t = p.table.tbl.cloneNode(false); kids(p.table.tbl).filter((k) => !isW(k, 'tr')).forEach((k) => t.appendChild(k.cloneNode(true))); p.table.pre.forEach((r) => t.appendChild(r.cloneNode(true)));
          pl.order[pi].forEach((src, i) => { const q = p.questions[src]; const rs = this._tfRows(q, q.rows, pl.iperm[`${pi}_${src}`], teacher); const p0 = desc(rs[0], W, 'p').find((x) => RE_QUESTION.test(ptext(x))); if (p0) { const mm = RE_QUESTION.exec(ptext(p0)); const a = mm[0].search(/\d/); replaceSpan(p0, a, a + mm[2].length, String(pl.nums[pi][i])); } clearMarksKeep(rs, teacher); rs.forEach((r) => t.appendChild(r)); });
          out.push(t); p.table.after.forEach((e) => out.push(this._cp(e))); return;
        }
        pl.order[pi].forEach((src, i) => { const q = p.questions[src], no = pl.nums[pi][i], k = `${pi}_${src}`; out.push(...(q.kind === KIND.MCQ ? this._mcq(q, no, pl.perm[k], teacher) : this._other(q, no, pl.iperm[k] || [], teacher))); });
      });
      const tail = m.tail.map((e) => this._cp(e)); if (!tail.length) tail.push(frag(doc, `<w:p><w:pPr><w:spacing w:before="240"/><w:jc w:val="center"/></w:pPr><w:r><w:rPr>${TNR}<w:b/><w:sz w:val="26"/></w:rPr><w:t>------ HẾT ------</w:t></w:r></w:p>`)[0]);
      desc(tail[0], W, 'br').filter((b) => wattr(b, 'type') === 'page').forEach(drop); out.push(...tail);
      out.slice(nd).forEach((e) => { removeCharSpacing(e); ensureFont(e); }); fitTables(out, m.textWidth);
      return this._pack(out, `Mã đề ${code}`, code);
    }

    /** Các cột câu hỏi dùng chung cho bảng đáp án, Excel và phiếu trả lời. */
    columns(kind, codes) {
      const c0 = codes[0]; const all = {}; codes.forEach((c) => { all[c] = this.answersFor(c); }); const cot = [];
      this.model.parts.forEach((p, pi) => all[c0][pi].items.forEach((it, i) => { const loai = codes.map((c) => all[c][pi].items[i].kind); if (loai.every((k) => k === kind)) cot.push({ pi, i, no: it.no, n: Math.max(...codes.map((c) => all[c][pi].items[i].n || 0)) }); }));
      const rieng = new Set(cot.map((c) => c.no)).size === cot.length; const nhom = []; cot.forEach((c) => { const g = nhom[nhom.length - 1]; if (g && (rieng || g.pi === c.pi || (this.model.parts[c.pi].sub && g.last < c.no))) { g.cot.push(c); g.last = c.no; } else nhom.push({ pi: c.pi, title: rieng ? '' : this.model.parts[c.pi].title, cot: [c], last: c.no }); });
      return { nhom, all };
    }

    async buildAnswerKey(codes) {
      const m = this.model, doc = this.doc, tw = m.textWidth; const out = this._header(null).filter((e) => (isTbl(e) ? /TRƯỜNG|UBND|SỞ|KIỂM TRA|HỌC K/i.test(norm(elText(e))) : !/^\s*(họ|full name|name|điểm|lớp|mã đề)/i.test(ptext(e)) && !isBlank(e)));
      const P = (text, o) => { o = Object.assign({ size: 26, before: 120, after: 60 }, o); return frag(doc, `<w:p><w:pPr>${text ? '<w:keepNext/>' : ''}<w:spacing w:before="${o.before}" w:after="${o.after}"/>${o.center ? '<w:jc w:val="center"/>' : ''}</w:pPr><w:r><w:rPr>${TNR}${o.bold ? '<w:b/>' : ''}${o.italic ? '<w:i/>' : ''}${o.color ? `<w:color w:val="${o.color}"/>` : ''}<w:sz w:val="${o.size}"/><w:szCs w:val="${o.size}"/></w:rPr><w:t xml:space="preserve">${esc(text)}</w:t></w:r></w:p>`)[0]; };
      const T = (rows, widths, red) => {
        const nc = rows[0].length; if (!widths) widths = [1000].concat(Array(nc - 1).fill(Math.max(370, Math.min(900, Math.floor((tw - 1000) / Math.max(1, nc - 1))))));
        let x = `<w:tbl><w:tblPr><w:tblW w:w="${widths.reduce((a, b) => a + b, 0)}" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((s) => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="000000"/>`).join('')}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="40" w:type="dxa"/><w:right w:w="40" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`;
        rows.forEach((row, ri) => { x += '<w:tr><w:trPr><w:cantSplit/></w:trPr>' + row.map((v, ci) => { const h = !ri || !ci, r = red && !h && v !== '' && v !== '-'; return `<w:tc><w:tcPr><w:tcW w:w="${widths[ci]}" w:type="dxa"/>${ri ? '' : '<w:shd w:val="clear" w:color="auto" w:fill="E7E6E6"/>'}<w:vAlign w:val="center"/></w:tcPr><w:p><w:pPr>${ri < rows.length - 1 ? '<w:keepNext/>' : ''}<w:spacing w:before="30" w:after="30"/><w:jc w:val="center"/></w:pPr><w:r><w:rPr>${TNR}${h || r ? '<w:b/>' : ''}${r ? '<w:color w:val="FF0000"/>' : ''}<w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr><w:t xml:space="preserve">${esc(v)}</w:t></w:r></w:p></w:tc>`; }).join('') + '</w:tr>'; });
        return frag(doc, x + '</w:tbl>')[0];
      };
      const gon = (t, d) => { t = norm(t || d); return t.length > 90 ? t.slice(0, 90).replace(/\s+\S*$/, '') + '…' : t; };
      out.push(P(codes.length > 1 ? `ĐÁP ÁN CÁC MÃ ĐỀ ${codes[0]} – ${codes[codes.length - 1]}` : `ĐÁP ÁN MÃ ĐỀ ${codes[0]}`, { bold: 1, center: 1, size: 28, before: 240 }));
      const bang = (kind, ten, f, B, red, w) => { const { nhom, all } = this.columns(kind, codes); nhom.forEach((g) => { out.push(P(gon(g.title, ten), { bold: 1, before: 200 })); for (let s = 0; s < g.cot.length; s += B) { const c = g.cot.slice(s, s + B); out.push(T([['Mã đề'].concat(c.map((x) => (B > 6 ? String(x.no) : `Câu ${x.no}`)))].concat(codes.map((ma) => [ma].concat(c.map((x) => f(all[ma][x.pi].items[x.i]))))), w ? [1000].concat(Array(c.length).fill(Math.floor((tw - 1000) / Math.max(c.length, 2)))) : null, red)); out.push(P('', { before: 0, after: 40 })); } }); };
      bang('MCQ', 'Trắc nghiệm nhiều lựa chọn', (it) => it.answer || '?', 20, true);
      bang('TF', 'Đúng/Sai (theo thứ tự ý a, b, c, d)', (it) => (it.answer ? it.answer.join(' ') : '?'), 6, true, true);
      if (this.questions().some((q) => q.kind === KIND.SHORT && q.shortKey)) bang('SHORT', 'Trả lời ngắn', (it) => it.answer || '?', 4, true, true);
      if (this.questions().some((q) => this.needsReview(q))) out.push(P('Dấu ? là câu chưa có đáp án trong đề gốc, thầy/cô điền tay.', { italic: 1, size: 24, color: 'C00000' }));
      if (m.parts.some((p) => p.shuffleQuestions || (p.take && p.take < p.questions.length))) {
        out.push(P('BẢNG ĐỐI CHIẾU VỚI ĐỀ GỐC', { bold: 1, center: 1, before: 320 }), P('Số trong ô là số câu ở đề gốc. Ví dụ ô câu 1 ghi 5 nghĩa là câu 1 của mã đề này là câu 5 của đề gốc.', { italic: 1, size: 24 }));
        const all = {}; codes.forEach((c) => { all[c] = this.answersFor(c); });
        m.parts.forEach((p, pi) => { if (!(p.shuffleQuestions || (p.take && p.take < p.questions.length)) || p.questions.length < 2) return; const its = all[codes[0]][pi].items; out.push(P(gon(p.title, `Nhóm câu ${its[0].no} đến ${its[its.length - 1].no}`), { bold: 1, size: 24 })); for (let s = 0; s < its.length; s += 20) { const c = range(Math.min(its.length, s + 20) - s).map((k) => k + s); out.push(T([['Mã đề'].concat(c.map((i) => String(its[i].no)))].concat(codes.map((ma) => [ma].concat(c.map((i) => String(all[ma][pi].items[i].orig))))))); out.push(P('', { before: 0, after: 40 })); } });
      }
      const gd = m.grading; if (gd.length) {
        const bo = new Set(); gd.forEach((e, i) => { if (!this.keys.some((K) => K.tables.includes(e))) return; if (Object.keys(this.keys.find((K) => K.tables.includes(e)).S).length && /giải|hướng dẫn/i.test(norm(elText(e)).slice(0, 200))) return; bo.add(e); for (let j = i - 1, c = 0; j >= 0 && c < 4 && isP(gd[j]) && ptext(gd[j]).length < 220 && !/transcript|^\s*•/i.test(ptext(gd[j])); j--, c++) bo.add(gd[j]); });
        const con = gd.filter((e, i) => !bo.has(e) && !(isTbl(e) && i < 3 && /HƯỚNG\s*DẪN|BIỂU\s*ĐIỂM/.test(elText(e)))).map((e) => this._cp(e)); while (con.length && isBlank(con[0])) con.shift();
        if (con.some((e) => !isBlank(e))) { out.push(P('HƯỚNG DẪN CHẤM (theo đề gốc)', { bold: 1, center: 1, before: 360 })); out.push(...con); }
      }
      out.forEach(removeCharSpacing); fitTables(out, tw);
      return this._pack(out, null, '(đáp án)');
    }

    /** Dữ liệu để in phiếu và chấm bài: không có chữ của đề, chỉ có số câu và đáp án. */
    gradeData(codes) {
      const m = this.model; const d = { v: 1, t: m.baseName.slice(0, 60), s: [], c: {}, d: {} };
      const M = this.columns('MCQ', codes), T = this.columns('TF', codes), S = this.columns('SHORT', codes);
      const diem = (g) => { const ps = [...new Set(g.cot.map((c) => c.pi))]; return ps.map((pi) => { let goc = pi; while (goc > 0 && m.parts[goc].sub) goc--; const nh = range(m.parts.length).filter((i) => { let r = i; while (r > 0 && m.parts[r].sub) r--; return r === goc; }); const dem = nh.reduce((a, i) => a + this.plans[codes[0]].order[i].length, 0); return [g.cot.filter((c) => c.pi === pi).length, m.parts[goc].points && dem ? +(m.parts[goc].points / dem).toFixed(4) : 0]; }); };
      const so = (v) => { const x = String(v || '').replace(/\s*(%|[a-zA-Zà-ỹđ°Ω/²³]+\d*)+\s*$/i, '').replace('.', ',').trim(); return /^-?\d{1,4}(,\d{1,3})?$/.test(x) && x.length <= 4 ? x : ''; };
      const them = (k, g, all) => {
        if (k === 'S' && !g.cot.every((c) => codes.every((ma) => so(all[ma][c.pi].items[c.i].answer)))) return;   // trả lời bằng chữ thì chấm tay
        d.s.push({ k, t: g.title ? norm(g.title).replace(/\s*[.:(].*$/, '').slice(0, 24) : '', no: g.cot.map((c) => c.no), n: g.cot.map((c) => c.n), p: diem(g) });
        codes.forEach((ma) => { (d.c[ma] = d.c[ma] || []).push(g.cot.map((c) => { const a = all[ma][c.pi].items[c.i].answer; return k === 'M' ? a || '?' : k === 'T' ? (a ? a.join('') : '????') : so(a); }).join(k === 'S' ? '|' : '')); (d.d[ma] = d.d[ma] || []).push(g.cot.map((c) => all[ma][c.pi].items[c.i].seq)); });
      };
      M.nhom.forEach((g) => them('M', g, M.all)); T.nhom.forEach((g) => them('T', g, T.all)); S.nhom.forEach((g) => them('S', g, S.all));
      d.q = this.questions().map((q) => [q.seq, q.number, q.partIndex]);
      return d;
    }

    /** Ba trang Excel: đáp án các mã, danh sách từng câu, đối chiếu đề gốc. */
    answerSheets(codes) {
      const A = [['Mã đề']], all = {}; codes.forEach((c) => { all[c] = this.answersFor(c); A.push([c]); });
      const L = [['Mã đề', 'Phần', 'Câu', 'Loại câu', 'Đáp án', 'Câu ở đề gốc']], D = [['Mã đề']]; codes.forEach((c) => D.push([c]));
      const moi = this.model.parts.flatMap((p, pi) => all[codes[0]][pi].items.filter((x) => x.kind !== KIND.ESSAY).map((x) => x.no)); const lap = new Set(moi).size < moi.length;
      this.model.parts.forEach((p, pi) => all[codes[0]][pi].items.forEach((it, i) => { if (it.kind === KIND.ESSAY) return; const nh = lap && it.kind !== KIND.MCQ ? `${it.kind === KIND.TF ? 'ĐS' : 'TLN'} ${it.no}` : it.no; A[0].push(nh); D[0].push(nh); codes.forEach((c, k) => { const x = all[c][pi].items[i]; A[k + 1].push(Array.isArray(x.answer) ? x.answer.join('') : x.answer || '?'); D[k + 1].push(x.orig); }); }));
      codes.forEach((c) => this.model.parts.forEach((p, pi) => all[c][pi].items.forEach((x) => { if (x.kind !== KIND.ESSAY) L.push([c, norm(p.title).slice(0, 60), x.no, KIND_LABEL[x.kind], Array.isArray(x.answer) ? x.answer.join('') : x.answer || '?', x.orig]); })));
      return [{ name: 'Đáp án', rows: A }, { name: 'Từng câu', rows: L }, { name: 'Đối chiếu đề gốc', rows: D }];
    }

    async generateZip(codes, opts, onProgress) {
      opts = Object.assign({ student: true, teacher: true, key: true, salt: '' }, opts || {}); this.plan(codes, opts.salt);
      const base = safeName(this.model.baseName).slice(0, 60); const zip = new JSZip(), files = [], blobs = {}; const them = (fn, d) => { blobs[fn] = d; zip.file(fn, d); files.push(fn); };
      for (let i = 0; i < codes.length; i++) {
        const c = codes[i]; if (onProgress) onProgress(`Đang tạo mã đề ${c} (${i + 1}/${codes.length})`);
        if (opts.student) them(`${base} - Mã đề ${c}.docx`, await this.buildExam(c, false));
        if (opts.teacher) them(`${base} - Mã đề ${c} - bản giáo viên.docx`, await this.buildExam(c, true));
      }
      if (onProgress) onProgress('Đang tạo đáp án và phiếu trả lời');
      if (opts.key) them(`${base} - Đáp án ${codes.length} mã đề.docx`, await this.buildAnswerKey(codes));
      const grade = this.gradeData(codes);
      if (opts.extra) for (const [fn, d] of await opts.extra(base, grade, this)) them(fn, d);
      const answers = {}; codes.forEach((c) => { answers[c] = this.answersFor(c); });
      return { zip: await zip.generateAsync({ type: typeof Blob !== 'undefined' && !xmldom ? 'blob' : 'uint8array', compression: 'DEFLATE' }), files, blobs, codes, answers, grade, baseName: base };
    }
  }
  function clearMarksKeep(rows, teacher) { if (!teacher) rows.forEach((r) => clearMarks(r)); }
  const ptext0 = (e) => (isP(e) ? ptext(e) : elText(e));
  const trimEnd = (t, b) => { while (b > 0 && /\s/.test(t[b - 1])) b--; return b; };
  function safeName(s) { return (s || '').replace(/[\\/:*?"<>|&#'%]/g, ' ').replace(/\s+/g, ' ').trim() || 'De kiem tra'; }
  SmartExamEngine.LETTERS = LETTERS; SmartExamEngine.LEVELS = LEVELS; SmartExamEngine.safeName = safeName;
  return SmartExamEngine;
});
