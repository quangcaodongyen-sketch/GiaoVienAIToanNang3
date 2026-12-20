/**
 * TRỘN ĐỀ KIỂM TRA CÁC MÔN PRO - BẢN WEB
 * Engine trộn đề thông minh v3 (cùng thuật toán với bản máy tính core/smart_exam_engine.py)
 * Tác giả: Thầy giáo Đinh Văn Thành (0915.213717) - dekiemtraso.com
 *
 *  1. Đọc đề: tách đầu đề, các PHẦN, từng câu, dòng HẾT, Hướng dẫn chấm; bỏ qua Ma trận/Đặc tả.
 *  2. Nhận diện loại câu: Trắc nghiệm A–D, Đúng/Sai (a–d), Trả lời ngắn, Tự luận.
 *  3. Đáp án: phương án tô đỏ/gạch chân/tô nền, hoặc bảng đáp án trong Hướng dẫn chấm. Không tự bịa đáp án.
 *  4. Trộn theo từng PHẦN: đảo câu, đảo A–D (giữ cố định "Cả A và B", "Tất cả..."), đảo câu Đúng/Sai.
 *  5. Xuất: đề học sinh (sạch), đề giáo viên (đáp án đỏ), file đáp án tổng hợp. Giữ nguyên công thức & hình.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('jszip'), require('@xmldom/xmldom'));
  } else {
    root.SmartExamEngine = factory(root.JSZip, null);
  }
})(typeof self !== 'undefined' ? self : this, function (JSZip, xmldom) {
  'use strict';

  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const M = 'http://schemas.openxmlformats.org/officeDocument/2006/math';
  const MC = 'http://schemas.openxmlformats.org/markup-compatibility/2006';
  const LETTERS = ['A', 'B', 'C', 'D'];
  const KIND = { MCQ: 'MCQ', TF: 'TF', SHORT: 'SHORT', ESSAY: 'ESSAY' };
  const KIND_LABEL = { MCQ: 'Trắc nghiệm', TF: 'Đúng/Sai', SHORT: 'Trả lời ngắn', ESSAY: 'Tự luận' };
  const TNR = '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>';

  const DOMParserImpl = xmldom ? xmldom.DOMParser : DOMParser;
  const XMLSerializerImpl = xmldom ? xmldom.XMLSerializer : XMLSerializer;

  const RE_QUESTION = /^[\s\u00a0]*(Câu|Question|Bài)[\s\u00a0]*(\d+)[\s\u00a0]*([.:)])?/i;
  const RE_QUESTION_NUM_ONLY = /^[\s\u00a0]*(\d+)[\s\u00a0]*([.)])[\s\u00a0]+\S/;
  const RE_PART = /^[\s\u00a0]*(PHẦN|Phần|PART|Part)[\s\u00a0]+([IVX]+|\d+)(?![A-Za-z0-9])/;
  const RE_PART_ROMAN = /^[\s\u00a0]*(I|II|III|IV|V|VI)[\s\u00a0]*[.\-][\s\u00a0]*[A-ZĐÀ-Ỹ][A-ZĐÀ-Ỹ ]{2,}/;
  const RE_MATRIX = /^[\s\u00a0]*(?:[A-D]\.[\s\u00a0]*|[IVX]+\.[\s\u00a0]*|\d+\.[\s\u00a0]*)?(?:KHUNG[\s\u00a0]+)?MA[\s\u00a0]+TRẬN/i;
  const RE_EXAM_TITLE = /^[\s\u00a0]*(?:[A-D]\.[\s\u00a0]*|[IVX]+\.[\s\u00a0]*)?(ĐỀ[\s\u00a0]+(KIỂM[\s\u00a0]+TRA|BÀI|THI)|NỘI[\s\u00a0]+DUNG[\s\u00a0]+ĐỀ)/i;
  const RE_GRADING = /^[\s\u00a0]*(?:[A-D]\.[\s\u00a0]*|[IVX]+\.[\s\u00a0]*)?(HƯỚNG[\s\u00a0]+DẪN[\s\u00a0]+CHẤM|ĐÁP[\s\u00a0]+ÁN[\s\u00a0]+VÀ|ĐÁP[\s\u00a0]+ÁN[\s\u00a0]*$|ĐÁP[\s\u00a0]+ÁN[\s\u00a0]*[-–:])/i;
  const RE_END = /^[-–—_.\s]*HẾT[-–—_.\s]*$/i;
  const RE_TF_ITEM = /^[\s\u00a0]*([a-dA-D])[\s\u00a0]*[.)]/;
  const RE_LEAK = /[\s\u00a0]*\((?:Đ|S|Đúng|Sai|đúng|sai)\)/g;
  const SPECIAL_OPTION = /cả\s+[a-d](\s*,\s*[a-d])*\s*(và|v\.)\s*[a-d]|tất\s+cả\s+(các\s+)?(đáp\s+án|phương\s+án|ý|câu)|tất\s+cả\s+đều|không\s+có\s+(đáp\s+án|phương\s+án|câu|ý)|cả\s+(ba|bốn|hai)\s+(đáp\s+án|phương\s+án|ý)|all\s+of\s+the\s+above|none\s+of\s+the\s+above|both\s+[a-d]\s+and\s+[a-d]/i;

  const PPR_ORDER = ['pStyle', 'keepNext', 'keepLines', 'pageBreakBefore', 'framePr', 'widowControl', 'numPr', 'suppressLineNumbers', 'pBdr', 'shd', 'tabs', 'suppressAutoHyphens', 'kinsoku', 'wordWrap', 'overflowPunct', 'topLinePunct', 'autoSpaceDE', 'autoSpaceDN', 'bidi', 'adjustRightInd', 'snapToGrid', 'spacing', 'ind', 'contextualSpacing', 'mirrorIndents', 'suppressOverlap', 'jc', 'textDirection', 'textAlignment', 'textboxTightWrap', 'outlineLvl', 'divId', 'cnfStyle', 'rPr', 'sectPr', 'pPrChange'];
  const RPR_ORDER = ['rStyle', 'rFonts', 'b', 'bCs', 'i', 'iCs', 'caps', 'smallCaps', 'strike', 'dstrike', 'outline', 'shadow', 'emboss', 'imprint', 'noProof', 'snapToGrid', 'vanish', 'webHidden', 'color', 'spacing', 'w', 'kern', 'position', 'sz', 'szCs', 'highlight', 'u', 'effect', 'bdr', 'shd', 'fitText', 'vertAlign', 'rtl', 'cs', 'em', 'lang', 'eastAsianLayout', 'specVanish', 'oMath'];
  const TBLPR_ORDER = ['tblStyle', 'tblpPr', 'tblOverlap', 'bidiVisual', 'tblStyleRowBandSize', 'tblStyleColBandSize', 'tblW', 'jc', 'tblCellSpacing', 'tblInd', 'tblBorders', 'shd', 'tblLayout', 'tblCellMar', 'tblLook'];

  // ------------------------------------------------------------------ XML helpers
  const kids = (el) => { const o = []; for (let n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 1) o.push(n); return o; };
  const isW = (el, name) => el && el.nodeType === 1 && el.namespaceURI === W && el.localName === name;
  const isM = (el, name) => el && el.nodeType === 1 && el.namespaceURI === M && el.localName === name;
  const isP = (el) => isW(el, 'p');
  const isTbl = (el) => isW(el, 'tbl');
  function desc(el, ns, name) { return Array.from(el.getElementsByTagNameNS(ns, name)); }
  function firstKid(el, name) { for (const k of kids(el)) if (isW(k, name)) return k; return null; }
  function kidsNamed(el, name) { return kids(el).filter((k) => isW(k, name)); }
  function wattr(el, name) { return el.getAttributeNS(W, name) || el.getAttribute('w:' + name) || ''; }
  function setW(el, name, val) { el.setAttributeNS(W, 'w:' + name, String(val)); }
  function walk(el, fn) { fn(el); for (const k of kids(el)) walk(k, fn); }

  function elText(el) {
    const out = [];
    walk(el, (n) => {
      if ((isW(n, 't') || isM(n, 't'))) out.push(n.textContent || '');
      else if (isW(n, 'tab') && n.parentNode && isW(n.parentNode, 'r')) out.push('\t');
      else if (isW(n, 'br') || isW(n, 'cr')) out.push('\n');
    });
    return out.join('');
  }
  function wtText(p) { return desc(p, W, 't').map((t) => t.textContent || '').join(''); }
  function hasMath(el) { return desc(el, M, 'oMath').length > 0 || desc(el, W, 'object').length > 0; }
  function hasImage(el) { return desc(el, W, 'drawing').length > 0 || desc(el, W, 'pict').length > 0; }
  function hasVisual(el) { return hasMath(el) || hasImage(el); }

  function mk(doc, name, attrs) {
    const e = doc.createElementNS(W, 'w:' + name);
    if (attrs) for (const k of Object.keys(attrs)) setW(e, k, attrs[k]);
    return e;
  }
  function setChild(parent, newEl, order) {
    const local = newEl.localName;
    for (const c of kids(parent)) {
      if (c.namespaceURI === W && c.localName === local) { parent.insertBefore(newEl, c); parent.removeChild(c); return newEl; }
    }
    const idx = order.indexOf(local) < 0 ? order.length : order.indexOf(local);
    for (const c of kids(parent)) {
      const ci = order.indexOf(c.localName);
      if (ci >= 0 && ci > idx) { parent.insertBefore(newEl, c); return newEl; }
    }
    parent.appendChild(newEl);
    return newEl;
  }
  function getPPr(p) {
    let ppr = firstKid(p, 'pPr');
    if (!ppr) { ppr = mk(p.ownerDocument, 'pPr'); p.insertBefore(ppr, p.firstChild); }
    return ppr;
  }
  function rprOf(r) {
    let rp = firstKid(r, 'rPr');
    if (!rp) { rp = mk(r.ownerDocument, 'rPr'); r.insertBefore(rp, r.firstChild); }
    return rp;
  }
  const setJc = (p, v) => setChild(getPPr(p), mk(p.ownerDocument, 'jc', { val: v }), PPR_ORDER);
  const setInd = (p, left, first) => setChild(getPPr(p), mk(p.ownerDocument, 'ind', { left: left || 0, right: 0, firstLine: first || 0 }), PPR_ORDER);
  const keepNext = (p) => setChild(getPPr(p), mk(p.ownerDocument, 'keepNext'), PPR_ORDER);
  function removeKids(el, names) { for (const c of kids(el)) if (c.namespaceURI === W && names.includes(c.localName)) el.removeChild(c); }

  function isRed(v) {
    if (!v || /^(auto|000000)$/i.test(v)) return false;
    const r = parseInt(v.slice(0, 2), 16), g = parseInt(v.slice(2, 4), 16), b = parseInt(v.slice(4, 6), 16);
    if ([r, g, b].some(isNaN)) return false;
    return r >= 150 && g <= 110 && b <= 110;
  }
  function runMarked(rpr) {
    if (!rpr) return false;
    const c = firstKid(rpr, 'color'); if (c && isRed(wattr(c, 'val'))) return true;
    const u = firstKid(rpr, 'u'); if (u && (wattr(u, 'val') || 'single') !== 'none') return true;
    const h = firstKid(rpr, 'highlight'); if (h && (wattr(h, 'val') || 'none') !== 'none') return true;
    const s = firstKid(rpr, 'shd'); if (s && !/^(auto|ffffff|none|)$/i.test(wattr(s, 'fill'))) return true;
    return false;
  }
  function runBold(rpr) { if (!rpr) return false; const b = firstKid(rpr, 'b'); return !!b && !/^(0|false)$/.test(wattr(b, 'val')); }

  function replaceSpan(p, start, end, text) {
    let pos = 0, first = true;
    for (const t of desc(p, W, 't')) {
      const s = t.textContent || ''; const a = pos, b = pos + s.length; pos = b;
      if (b <= start || a >= end) continue;
      const lo = Math.max(start, a) - a, hi = Math.min(end, b) - a;
      t.textContent = s.slice(0, lo) + (first ? text : '') + s.slice(hi);
      first = false;
      t.setAttribute('xml:space', 'preserve');
    }
  }
  function stripAnswerMarks(el) {
    for (const c of desc(el, W, 'color')) { while (c.attributes.length) c.removeAttributeNode(c.attributes[0]); setW(c, 'val', '000000'); }
    for (const h of desc(el, W, 'highlight')) h.parentNode.removeChild(h);
    for (const rpr of desc(el, W, 'rPr')) { const s = firstKid(rpr, 'shd'); if (s) rpr.removeChild(s); }
  }
  function removeCharSpacing(el) { for (const rpr of desc(el, W, 'rPr')) removeKids(rpr, ['spacing', 'w', 'position']); }
  function ensureFont(el) {
    for (const r of desc(el, W, 'r')) {
      const rp = rprOf(r); const f = firstKid(rp, 'rFonts');
      if (f) for (const a of ['ascii', 'hAnsi', 'cs', 'eastAsia']) { const v = wattr(f, a); if (v && /^Times New Roman[\s,]+(Bold|Italic|Bold Italic|Bold,Italic)$/.test(v)) setW(f, a, 'Times New Roman'); }
      if (!f) { setChild(rp, frag(r.ownerDocument, TNR)[0], RPR_ORDER); continue; }
      if (!wattr(f, 'ascii') || wattr(f, 'asciiTheme')) {
        for (const a of ['asciiTheme', 'hAnsiTheme', 'cstheme']) { if (f.hasAttribute('w:' + a)) f.removeAttribute('w:' + a); }
        for (const a of ['ascii', 'hAnsi', 'cs']) if (!wattr(f, a)) setW(f, a, 'Times New Roman');
      }
    }
  }
  function frag(doc, xml) {
    const d = new DOMParserImpl().parseFromString(`<root xmlns:w="${W}" xmlns:m="${M}">${xml}</root>`, 'application/xml');
    return kids(d.documentElement).map((n) => doc.importNode(n, true));
  }
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function fitTables(elems, textW) {
    for (const e of elems) {
      const tbls = isTbl(e) ? [e] : desc(e, W, 'tbl');
      for (const t of tbls) {
        if (t.parentNode && isW(t.parentNode, 'tc')) continue;
        const cols = desc(t, W, 'gridCol');
        const tot = cols.reduce((a, g) => a + (parseInt(wattr(g, 'w'), 10) || 0), 0);
        if (tot <= textW || tot === 0) continue;
        const f = textW / tot;
        for (const g of cols) setW(g, 'w', Math.floor(parseInt(wattr(g, 'w'), 10) * f));
        for (const w of desc(t, W, 'tcW')) if (!wattr(w, 'type') || wattr(w, 'type') === 'dxa') setW(w, 'w', Math.floor((parseInt(wattr(w, 'w'), 10) || 0) * f));
        const tp = firstKid(t, 'tblPr');
        if (tp) {
          setChild(tp, mk(t.ownerDocument, 'tblW', { w: textW, type: 'dxa' }), TBLPR_ORDER);
          const ti = firstKid(tp, 'tblInd'); if (ti) setW(ti, 'w', 0);
        }
        replaceDrawnLines(t);
      }
    }
  }
  function ancestorP(n) { while (n && !isP(n)) n = n.parentNode; return n; }
  function addShortLineAfter(p) {
    const nx = p.nextSibling;
    if (nx && nx.nodeType === 1 && nx.getAttribute && nx.getAttribute('data-line') === '1') return;
    const line = frag(p.ownerDocument, '<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="000000"/></w:pBdr><w:spacing w:before="0" w:after="60" w:line="100" w:lineRule="exact"/><w:ind w:left="1300" w:right="1300"/><w:jc w:val="center"/><w:rPr><w:sz w:val="6"/></w:rPr></w:pPr></w:p>')[0];
    p.parentNode.insertBefore(line, p.nextSibling);
  }
  function replaceDrawnLines(container) {
    const ser = new XMLSerializerImpl();
    for (const ac of Array.from(container.getElementsByTagNameNS(MC, 'AlternateContent'))) {
      const xml = ser.serializeToString(ac);
      if (/prst="line"|v:line|Straight Connector/.test(xml)) {
        const p = ancestorP(ac); ac.parentNode.removeChild(ac); if (p) addShortLineAfter(p);
      }
    }
    for (const d of desc(container, W, 'drawing')) {
      const xml = ser.serializeToString(d);
      if (/prst="line"|Straight Connector/.test(xml)) { const p = ancestorP(d); d.parentNode.removeChild(d); if (p) addShortLineAfter(p); }
    }
  }

  // ------------------------------------------------------------------ seeded random
  function seedFrom(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; }; }
  function rng(str) { let a = seedFrom(str)(); return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shuffle(arr, rnd) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function permutations(arr) { if (arr.length <= 1) return [arr.slice()]; const out = []; arr.forEach((x, i) => { for (const p of permutations(arr.slice(0, i).concat(arr.slice(i + 1)))) out.push([x].concat(p)); }); return out; }
  const sameArr = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

  // ------------------------------------------------------------------ model
  class Question {
    constructor() {
      Object.assign(this, { partIndex: 0, number: 0, seq: 0, elements: [], kind: KIND.ESSAY, prefix: 'Câu', sep: ':', head: [], after: [],
        optTemplate: null, optLabelRpr: null, options: [], optionTexts: [], optionVisual: [], correct: null, correctSource: '', pinned: [],
        tfKey: null, tfStatements: [], hasMath: false, hasImage: false, stem: '', warnings: [], lockPosition: false, lockOptions: false });
    }
  }
  class Part { constructor() { Object.assign(this, { heading: [], questions: [], title: '', kind: KIND.ESSAY, shuffleQuestions: true, shuffleOptions: true }); } }

  class SmartExamEngine {
    constructor() { this.model = null; this.zip = null; this.doc = null; this.plans = {}; this.keyTables = []; }

    static get KIND() { return KIND; }
    static get KIND_LABEL() { return KIND_LABEL; }

    async load(data, fileName) {
      this.zip = await JSZip.loadAsync(data);
      const f = this.zip.file('word/document.xml');
      if (!f) throw new Error('File không phải định dạng Word .docx (thiếu word/document.xml).');
      const xml = await f.async('string');
      this.doc = new DOMParserImpl().parseFromString(xml, 'application/xml');
      const body = desc(this.doc.documentElement, W, 'body')[0];
      if (!body) throw new Error('Không tìm thấy nội dung tài liệu.');
      this.body = body;
      const m = { fileName: fileName || 'De_kiem_tra.docx', header: [], pre: [], parts: [], tail: [], grading: [], sect: null, textWidth: 9600, subject: '', hasCodeField: false, hasNameLine: false, warnings: [] };
      m.baseName = m.fileName.replace(/\.(docx|doc)$/i, '');
      const els = kids(body).filter((c) => !isW(c, 'sectPr'));
      const ptexts = els.map((e) => (isP(e) ? elText(e).trim() : ''));

      let qIdx = []; ptexts.forEach((t, i) => { if (RE_QUESTION.test(t)) qIdx.push(i); });
      let numOnly = false;
      if (!qIdx.length) { ptexts.forEach((t, i) => { if (RE_QUESTION_NUM_ONLY.test(t)) qIdx.push(i); }); numOnly = true; }
      if (!qIdx.length) throw new Error("Không tìm thấy câu hỏi nào. Mỗi câu cần bắt đầu bằng 'Câu 1.', 'Câu 2:'... (hoặc '1.', '2.').");

      const iMatrix = ptexts.findIndex((t) => RE_MATRIX.test(t));
      let iTitle = -1;
      if (iMatrix >= 0) { for (let i = iMatrix + 1; i < els.length; i++) if (RE_EXAM_TITLE.test(ptexts[i]) && ptexts[i].length < 60) { iTitle = i; break; } }
      let header, start;
      if (iMatrix >= 0 && iTitle >= 0) { header = els.slice(0, iMatrix); start = iTitle + 1; }
      else {
        let j = qIdx[0];
        while (j - 1 >= 0 && (this._isPart(ptexts[j - 1]) || this._isInstruction(ptexts[j - 1]))) j--;
        header = els.slice(0, j); start = j;
      }
      const qAfter = qIdx.filter((i) => i >= start);
      if (!qAfter.length) throw new Error('Không tìm thấy câu hỏi trong phần đề (sau Ma trận/Đặc tả).');
      let end = els.length;
      for (let i = qAfter[0]; i < els.length; i++) if (isP(els[i]) && RE_GRADING.test(ptexts[i]) && ptexts[i].length < 80) { end = i; break; }
      m.grading = els.slice(end);
      while (header.length && isP(header[header.length - 1]) && !ptexts[els.indexOf(header[header.length - 1])] && !hasVisual(header[header.length - 1])) header.pop();
      m.header = header;

      for (let k = start; k < els.length && !m.sect; k++) { const s = desc(els[k], W, 'sectPr')[0]; if (s) m.sect = s; }
      if (!m.sect) m.sect = firstKid(body, 'sectPr');
      try {
        const pg = firstKid(m.sect, 'pgSz'), mar = firstKid(m.sect, 'pgMar');
        m.textWidth = parseInt(wattr(pg, 'w'), 10) - parseInt(wattr(mar, 'left'), 10) - parseInt(wattr(mar, 'right'), 10);
        if (!m.textWidth || isNaN(m.textWidth)) m.textWidth = 9600;
      } catch (e) { m.textWidth = 9600; }

      let tailStart = end;
      for (let i = end - 1; i >= start; i--) {
        if (isP(els[i]) && ptexts[i] && RE_END.test(ptexts[i])) { tailStart = i; break; }
        if (isP(els[i]) && !ptexts[i] && !hasVisual(els[i])) continue;
        break;
      }
      m.tail = els.slice(tailStart, end);

      const qre = numOnly ? RE_QUESTION_NUM_ONLY : RE_QUESTION;
      let curPart = null, curQ = null, seq = 0;
      for (let i = start; i < tailStart; i++) {
        const e = els[i], t = ptexts[i];
        if (isP(e) && this._isPart(t)) { curPart = new Part(); curPart.title = t; curPart.heading.push(e); m.parts.push(curPart); curQ = null; continue; }
        const mq = isP(e) ? t.match(qre) : null;
        if (mq) {
          if (!curPart) { curPart = new Part(); m.parts.push(curPart); }
          const q = new Question(); q.seq = ++seq; q.partIndex = m.parts.length - 1;
          if (numOnly) { q.prefix = ''; q.number = parseInt(mq[1], 10); q.sep = mq[2]; }
          else { q.prefix = mq[1]; q.number = parseInt(mq[2], 10); q.sep = mq[3] || '.'; }
          q.elements.push(e); curPart.questions.push(q); curQ = q; continue;
        }
        if (curQ) curQ.elements.push(e); else if (curPart) curPart.heading.push(e); else m.pre.push(e);
      }
      for (const part of m.parts) {
        const ht = part.heading.map(elText).join(' ').toLowerCase();
        for (const q of part.questions) this._analyze(q, ht);
        const ks = part.questions.map((q) => q.kind);
        const counts = {}; ks.forEach((k) => { counts[k] = (counts[k] || 0) + 1; });
        part.kind = ks.length ? Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] : KIND.ESSAY;
        part.shuffleQuestions = part.kind === KIND.MCQ || part.kind === KIND.TF;
        part.shuffleOptions = part.kind === KIND.MCQ;
      }
      this.model = m;
      this._applyAnswerKeys(m);
      for (const q of this.questions()) {
        if (q.kind === KIND.MCQ && !q.correct) q.warnings.push('chưa xác định được đáp án đúng (hãy tô đỏ phương án đúng trong đề gốc, hoặc chọn đáp án ở Bước 2).');
        if (q.kind === KIND.TF && !q.tfKey) q.warnings.push('chưa có đáp án Đúng/Sai (bấm các nút a b c d ở Bước 2 để chọn).');
      }
      if (!m.grading.length) m.warnings.push('Đề không có phần Hướng dẫn chấm – file đáp án chỉ gồm bảng đáp án.');
      const htxt = m.header.map(elText).join(' ');
      m.hasCodeField = /mã[\s\u00a0]*đề/i.test(htxt);
      m.hasNameLine = /họ[\s\u00a0]*(và|,)?[\s\u00a0]*tên/i.test(htxt + ' ' + m.pre.map(elText).join(' '));
      const sm = htxt.match(/Môn[\s\u00a0]*:?[\s\u00a0]*([^\n\t]{2,60}?)(?:[\s\u00a0]*[-–][\s\u00a0]*Lớp|[\s\u00a0]{2,}|\t|$|Thời)/);
      m.subject = sm ? sm[1].trim().replace(/^[ .:\-–]+|[ .:\-–]+$/g, '') : '';
      return m;
    }

    questions() { return this.model ? this.model.parts.flatMap((p) => p.questions) : []; }

    summary() {
      const m = this.model, qs = this.questions();
      const mcq = qs.filter((q) => q.kind === KIND.MCQ), tf = qs.filter((q) => q.kind === KIND.TF);
      return {
        file: m.fileName, subject: m.subject, total: qs.length, mcq: mcq.length, tf: tf.length,
        short: qs.filter((q) => q.kind === KIND.SHORT).length, essay: qs.filter((q) => q.kind === KIND.ESSAY).length,
        mcqWithAnswer: mcq.filter((q) => q.correct).length, tfWithAnswer: tf.filter((q) => q.tfKey && !q.tfKey.includes('?')).length,
        math: qs.filter((q) => q.hasMath).length, image: qs.filter((q) => q.hasImage).length,
        warnings: m.warnings.concat(qs.flatMap((q) => q.warnings.map((w) => `${q.prefix || 'Câu'} ${q.number} (${KIND_LABEL[q.kind]}): ${w}`))),
      };
    }

    _isPart(t) { if (!t || t.length > 220) return false; return RE_PART.test(t) || RE_PART_ROMAN.test(t); }
    _isInstruction(t) { return /^[\s\u00a0]*(Hãy|Thí sinh|Học sinh|Chọn|Khoanh|Trả lời|Mỗi câu)/.test(t || ''); }

    _analyze(q, partHeadingText) {
      const els = q.elements;
      q.hasMath = els.some(hasMath); q.hasImage = els.some(hasImage);
      const headText = elText(els[0]);
      const mq = headText.match(RE_QUESTION) || headText.match(RE_QUESTION_NUM_ONLY);
      q.stem = (mq ? headText.slice(mq[0].length) : headText).replace(/\s+/g, ' ').trim().replace(/^[ :.]+|[ :.]+$/g, '');
      let kFirst = -1;
      for (let k = 0; k < els.length; k++) if (isP(els[k]) && /^[\s\u00a0]*A[\s\u00a0]*[.)]/.test(elText(els[k]))) { kFirst = k; break; }
      if (kFirst >= 1) {
        const res = this._parseOptions(els, kFirst);
        if (res) {
          const { used, labelRpr, options } = res;
          q.kind = KIND.MCQ;
          q.head = els.slice(0, kFirst);
          const maxUsed = Math.max(...used);
          q.after = els.filter((e, kk) => kk > maxUsed && !(isP(e) && !elText(e).trim() && !hasVisual(e)));
          q.optTemplate = els[used[0]]; q.optLabelRpr = labelRpr; q.options = options;
          q.optionTexts = options.map((o) => o.filter((t) => typeof t.c === 'string').map((t) => t.c).join('').replace(/\s+/g, ' ').trim());
          q.optionVisual = options.map((o) => o.some((t) => typeof t.c !== 'string'));
          const scores = options.map((o) => {
            const ch = o.filter((t) => typeof t.c === 'string' && t.c.trim());
            if (!ch.length) return [0, 0];
            return [ch.filter((t) => runMarked(t.r)).length / ch.length, ch.filter((t) => runBold(t.r)).length / ch.length];
          });
          const marked = scores.map((s, i) => (s[0] >= 0.5 ? i : -1)).filter((i) => i >= 0);
          if (marked.length === 1) { q.correct = LETTERS[marked[0]]; q.correctSource = 'mark'; }
          else {
            const bolds = scores.map((s, i) => (s[1] >= 0.6 ? i : -1)).filter((i) => i >= 0);
            if (bolds.length === 1 && scores.every((s, i) => i === bolds[0] || s[1] < 0.2)) { q.correct = LETTERS[bolds[0]]; q.correctSource = 'mark'; }
          }
          q.pinned = q.optionTexts.map((t, i) => (SPECIAL_OPTION.test(t) ? i : -1)).filter((i) => i >= 0);
          return;
        }
      }
      const lines = [];
      for (const e of els.slice(1)) if (isP(e)) for (const ln of elText(e).split('\n')) if (RE_TF_ITEM.test(ln)) lines.push(ln.trim());
      const letters = lines.map((l) => l.match(RE_TF_ITEM)[1].toLowerCase());
      if (lines.length >= 3 && letters.slice(0, 3).join('') === 'abc' && /đúng|sai|\(đ\)/.test(partHeadingText)) {
        q.kind = KIND.TF;
        q.tfStatements = lines.slice(0, 4).map((l) => l.replace(RE_LEAK, '').replace(/\s+/g, ' ').trim());
        return;
      }
      q.kind = /trả lời ngắn|điền/.test(partHeadingText) ? KIND.SHORT : KIND.ESSAY;
    }

    _parseOptions(els, kFirst) {
      const toks = []; const used = []; let foundD = false;
      const pushRunChars = (r) => {
        const rpr = firstKid(r, 'rPr');
        for (const n of kids(r)) {
          if (isW(n, 't')) for (const c of (n.textContent || '')) toks.push({ c, r: rpr });
          else if (isW(n, 'tab') || isW(n, 'br') || isW(n, 'cr')) toks.push({ c: ' ', r: null });
        }
      };
      const sOf = () => toks.map((t) => (typeof t.c === 'string' ? t.c : '\u2063')).join('').replace(/\u00a0/g, ' ');
      for (let k = kFirst; k < els.length && k < kFirst + 4; k++) {
        const e = els[k];
        if (!isP(e)) break;
        if (k > kFirst && RE_QUESTION.test(elText(e))) break;
        if (toks.length) toks.push({ c: ' ', r: null });
        for (const child of kids(e)) {
          if (isW(child, 'r')) {
            const visual = kids(child).some((n) => isW(n, 'drawing') || isW(n, 'pict') || isW(n, 'object'));
            if (visual) toks.push({ c: child, r: firstKid(child, 'rPr') }); else pushRunChars(child);
          } else if (isM(child, 'oMath') || isM(child, 'oMathPara')) toks.push({ c: child, r: null });
          else if (isW(child, 'hyperlink') || isW(child, 'smartTag') || isW(child, 'ins')) desc(child, W, 'r').forEach(pushRunChars);
        }
        used.push(k);
        if (/(?:^|\s)D\s*[.)]/.test(sOf())) { foundD = true; break; }
      }
      if (!foundD) return null;
      const s = sOf();
      const marks = []; let pos = 0;
      for (const L of LETTERS) {
        const re = new RegExp('(?:^|(?<=\\s))' + L + '\\s*[.)]', 'g'); re.lastIndex = pos;
        const mm = re.exec(s); if (!mm) return null;
        marks.push([mm.index, mm.index + mm[0].length]); pos = mm.index + mm[0].length;
      }
      const labelRpr = toks[marks[0][0]].r;
      const options = [];
      for (let i = 0; i < 4; i++) {
        let seg = toks.slice(marks[i][1], i < 3 ? marks[i + 1][0] : toks.length);
        while (seg.length && typeof seg[0].c === 'string' && (/\s/.test(seg[0].c) || seg[0].c === '.')) seg = seg.slice(1);
        while (seg.length && typeof seg[seg.length - 1].c === 'string' && /\s/.test(seg[seg.length - 1].c)) seg = seg.slice(0, -1);
        const out = [];
        for (const t of seg) {
          if (typeof t.c === 'string' && /\s/.test(t.c)) { if (out.length && out[out.length - 1].c === ' ') continue; out.push({ c: ' ', r: t.r }); }
          else out.push(t);
        }
        if (!out.length) return null;
        options.push(out);
      }
      return { used, labelRpr, options };
    }

    _normDS(t) { t = t.trim().toUpperCase().replace(/\./g, ''); if (['Đ', 'ĐÚNG', 'DUNG', 'TRUE'].includes(t)) return 'Đ'; if (['S', 'SAI', 'FALSE'].includes(t)) return 'S'; return null; }

    _applyAnswerKeys(m) {
      const mcqKey = {}; const tfSeqs = []; this.keyTables = [];
      for (const tbl of m.grading.filter(isTbl)) {
        const grid = kidsNamed(tbl, 'tr').map((tr) => kidsNamed(tr, 'tc').map((tc) => elText(tc).replace(/\s+/g, ' ').trim()));
        let used = false;
        for (let r = 0; r < grid.length - 1; r++) {
          const nums = grid[r], lets = grid[r + 1];
          if (nums.length < 3 || lets.length !== nums.length) continue;
          const pairs = [];
          for (let c = 1; c < nums.length; c++) if (/^\d+$/.test(nums[c]) && /^[A-Da-d]$/.test(lets[c])) pairs.push([parseInt(nums[c], 10), lets[c].toUpperCase()]);
          if (pairs.length >= 2) { pairs.forEach(([n, L]) => { if (!(n in mcqKey)) mcqKey[n] = L; }); used = true; }
        }
        const colPairs = [];
        for (const row of grid) if (row.length >= 2 && /^(Câu\s*)?\d+$/.test(row[0]) && /^[A-Da-d]$/.test(row[1])) colPairs.push([parseInt(row[0].replace(/\D/g, ''), 10), row[1].toUpperCase()]);
        if (colPairs.length >= 3) { colPairs.forEach(([n, L]) => { if (!(n in mcqKey)) mcqKey[n] = L; }); used = true; }
        const rowSeqs = [];
        for (const row of grid) {
          let run = [], best = [];
          for (const c of row) { const v = this._normDS(c); if (v) run.push(v); else { if (run.length >= 4) best = run; run = []; } }
          if (run.length >= 4) best = run;
          if (best.length >= 4) rowSeqs.push(best.slice(0, 4));
        }
        const colSeqs = []; const ncol = Math.max(0, ...grid.map((r) => r.length));
        for (let c = 0; c < ncol; c++) {
          let run = [];
          for (const row of grid) { const v = c < row.length ? this._normDS(row[c]) : null; if (v) run.push(v); else if (run.length) { if (run.length >= 4) colSeqs.push(run.slice(0, 4)); run = []; } }
          if (run.length >= 4) colSeqs.push(run.slice(0, 4));
        }
        const seqs = rowSeqs.length >= colSeqs.length ? rowSeqs : colSeqs;
        if (seqs.length) { tfSeqs.push(...seqs); used = true; }
        if (used) this.keyTables.push(tbl);
      }
      const mcqQs = this.questions().filter((q) => q.kind === KIND.MCQ);
      const uniq = new Set(mcqQs.map((q) => q.number)).size === mcqQs.length;
      mcqQs.forEach((q, idx) => {
        const k = mcqKey[uniq ? q.number : idx + 1]; if (!k) return;
        if (q.correct && q.correct !== k) q.warnings.push(`đáp án tô màu trong đề (${q.correct}) khác bảng đáp án (${k}) – đang dùng ${q.correct}.`);
        else if (!q.correct) { q.correct = k; q.correctSource = 'key'; }
      });
      const tfQs = this.questions().filter((q) => q.kind === KIND.TF);
      if (tfSeqs.length && tfSeqs.length >= tfQs.length) tfQs.forEach((q, i) => { q.tfKey = tfSeqs[i]; });
      else if (tfSeqs.length) m.warnings.push('Bảng đáp án Đúng/Sai không khớp số câu Đúng/Sai trong đề.');
    }

    // ---------------------------------------------------------------- plan
    plan(codes, salt) {
      salt = salt || '';
      const m = this.model; const plans = {};
      const partOrders = {};
      m.parts.forEach((part, pi) => {
        const movable = part.questions.map((q, i) => (q.lockPosition ? -1 : i)).filter((i) => i >= 0);
        if (!part.shuffleQuestions || movable.length < 2 || movable.length > 5) { partOrders[pi] = []; return; }
        partOrders[pi] = shuffle(permutations(movable).filter((p) => !sameArr(p, movable)), rng(`${m.baseName}|${salt}|part${pi}`));
      });
      codes.forEach((code, ci) => {
        const rnd = rng(`${m.baseName}|${salt}|${code}`);
        const order = {}; const perm = {};
        m.parts.forEach((part, pi) => {
          const n = part.questions.length;
          const movable = part.questions.map((q, i) => (q.lockPosition ? -1 : i)).filter((i) => i >= 0);
          let best = null;
          for (let attempt = 0; attempt < 300; attempt++) {
            const ord = [...Array(n).keys()];
            if (part.shuffleQuestions && movable.length >= 2) {
              const mv = partOrders[pi].length ? partOrders[pi][(ci + attempt) % partOrders[pi].length] : shuffle(movable, rnd);
              movable.forEach((slot, k) => { ord[slot] = mv[k]; });
            }
            const perms = {};
            part.questions.forEach((q, i) => {
              const p = [0, 1, 2, 3];
              if (q.kind === KIND.MCQ && part.shuffleOptions && !q.lockOptions) {
                const free = [0, 1, 2, 3].filter((k) => !q.pinned.includes(k));
                const sh = shuffle(free, rnd); free.forEach((slot, k) => { p[slot] = sh[k]; });
              }
              perms[i] = p;
            });
            const ans = [];
            for (const i of ord) { const q = part.questions[i]; if (q.kind === KIND.MCQ && q.correct) ans.push(LETTERS[perms[i].indexOf(LETTERS.indexOf(q.correct))]); }
            let score = 0;
            if (ans.length) {
              const cnt = LETTERS.map((L) => ans.filter((a) => a === L).length);
              const lo = Math.floor(ans.length / 4), hi = Math.ceil(ans.length / 4);
              score = cnt.reduce((s, c) => s + Math.max(0, lo - 1 - c) + Math.max(0, c - hi - 1), 0);
              for (let k = 2; k < ans.length; k++) if (ans[k] === ans[k - 1] && ans[k] === ans[k - 2]) score++;
            }
            if (!best || score < best.score) best = { score, ord, perms };
            if (score === 0) break;
          }
          order[pi] = best.ord;
          Object.keys(best.perms).forEach((i) => { perm[`${pi}_${i}`] = best.perms[i]; });
        });
        plans[code] = { order, perm };
      });
      this.plans = plans;
      return plans;
    }

    answersFor(code) {
      const m = this.model, pl = this.plans[code];
      return m.parts.map((part, pi) => ({
        title: part.title, kind: part.kind,
        items: pl.order[pi].map((src, newI) => {
          const q = part.questions[src]; const p = pl.perm[`${pi}_${src}`];
          let a = null;
          if (q.kind === KIND.MCQ) a = q.correct ? LETTERS[p.indexOf(LETTERS.indexOf(q.correct))] : '?';
          else if (q.kind === KIND.TF) a = q.tfKey && !q.tfKey.includes('?') ? q.tfKey : null;
          return { newNo: newI + 1, orig: q.number, seq: q.seq, kind: q.kind, answer: a };
        }),
      }));
    }

    // ---------------------------------------------------------------- build helpers
    _cp(e) { const c = e.cloneNode(true); for (const s of desc(c, W, 'sectPr')) s.parentNode.removeChild(s); return c; }

    _normLabel(p, n, prefix, sep) {
      const doc = p.ownerDocument;
      const txt = wtText(p);
      const mq = txt.match(/^[\s\u00a0]*(?:(?:Câu|Question|Bài)[\s\u00a0]*)?\d+[\s\u00a0]*[.:)]?[\s\u00a0]*/i);
      let tmpl = null;
      for (const r of kidsNamed(p, 'r')) { const t = firstKid(r, 't'); if (t && (t.textContent || '').trim()) { tmpl = firstKid(r, 'rPr') ? firstKid(r, 'rPr').cloneNode(true) : null; break; } }
      if (mq) replaceSpan(p, 0, mq[0].length, '');
      for (const r of desc(p, W, 'r')) { const rp = firstKid(r, 'rPr'); if (rp) removeKids(rp, ['u']); }
      if (!tmpl) tmpl = mk(doc, 'rPr');
      removeKids(tmpl, ['u', 'spacing', 'color', 'i', 'iCs', 'highlight', 'shd', 'vertAlign']);
      setChild(tmpl, mk(doc, 'b'), RPR_ORDER);
      setChild(tmpl, mk(doc, 'color', { val: '000000' }), RPR_ORDER);
      const r1 = mk(doc, 'r'); const rp1 = tmpl.cloneNode(true); setChild(rp1, mk(doc, 'u', { val: 'single' }), RPR_ORDER); r1.appendChild(rp1);
      const t1 = mk(doc, 't'); t1.textContent = prefix ? `${prefix} ${n}` : `${n}`; r1.appendChild(t1);
      const r2 = mk(doc, 'r'); r2.appendChild(tmpl.cloneNode(true)); const t2 = mk(doc, 't'); t2.textContent = (sep || '.') + ' '; t2.setAttribute('xml:space', 'preserve'); r2.appendChild(t2);
      const ppr = firstKid(p, 'pPr');
      const ref = ppr ? ppr.nextSibling : p.firstChild;
      p.insertBefore(r1, ref); p.insertBefore(r2, r1.nextSibling);
      setJc(p, 'left'); setInd(p, 0, 0); keepNext(p);
    }

    _makeRun(doc, text, rpr, tabBefore, red) {
      const r = mk(doc, 'r');
      const rp = rpr ? rpr.cloneNode(true) : mk(doc, 'rPr');
      removeKids(rp, ['color', 'highlight', 'u', 'spacing', 'shd', 'w', 'position']);
      if (red) setChild(rp, mk(doc, 'color', { val: 'FF0000' }), RPR_ORDER);
      if (kids(rp).length) r.appendChild(rp);
      if (tabBefore) r.appendChild(mk(doc, 'tab'));
      if (text) { const t = mk(doc, 't'); t.textContent = text; t.setAttribute('xml:space', 'preserve'); r.appendChild(t); }
      return r;
    }

    _optionRuns(doc, label, opt, labelRpr, tabBefore, red) {
      const runs = [this._makeRun(doc, label + '. ', labelRpr, tabBefore, red)];
      const ser = new XMLSerializerImpl();
      let buf = '', curKey = null, curRpr = null;
      const flush = () => { if (buf) { runs.push(this._makeRun(doc, buf, curRpr, false, red)); buf = ''; } };
      for (const t of opt) {
        if (typeof t.c !== 'string') {
          flush(); const node = t.c.cloneNode(true);
          if (red && isW(node, 'r')) setChild(rprOf(node), mk(doc, 'color', { val: 'FF0000' }), RPR_ORDER);
          runs.push(node); curKey = null; continue;
        }
        const rpr = t.r || labelRpr; const key = rpr ? ser.serializeToString(rpr) : '';
        if (key !== curKey) { flush(); curKey = key; curRpr = rpr; }
        buf += t.c;
      }
      flush();
      return runs;
    }

    _optionParagraphs(q, perm, redNew) {
      const doc = this.doc; const width = this.model.textWidth - 284;
      const opts = [0, 1, 2, 3].map((k) => q.options[perm[k]]);
      const texts = [0, 1, 2, 3].map((k) => q.optionTexts[perm[k]]);
      const visual = [0, 1, 2, 3].map((k) => q.optionVisual[perm[k]]);
      const mx = Math.max(...texts.map((t, i) => t.length + 3 + (visual[i] ? 8 : 0)));
      const quarter = Math.floor(width / 4);
      const anyImg = opts.some((o) => o.some((t) => typeof t.c !== 'string' && hasImage(t.c)));
      let per;
      if (anyImg) per = mx * 135 > 2 * quarter - 150 ? 1 : 2;
      else if (mx * 135 <= quarter - 150) per = 4;
      else if (mx * 135 <= 2 * quarter - 150) per = 2;
      else per = 1;
      const paras = [];
      for (let row = 0; row < 4; row += per) {
        const p = mk(doc, 'p');
        const src = firstKid(q.optTemplate, 'pPr');
        const ppr = src ? src.cloneNode(true) : mk(doc, 'pPr');
        removeKids(ppr, ['tabs', 'numPr', 'sectPr', 'pBdr', 'keepNext']);
        p.appendChild(ppr);
        if (per > 1) {
          const tabs = mk(doc, 'tabs'); const step = per === 4 ? quarter : 2 * quarter;
          for (let k = 1; k < per; k++) tabs.appendChild(mk(doc, 'tab', { val: 'left', pos: 284 + k * step }));
          setChild(ppr, tabs, PPR_ORDER);
        }
        setInd(p, 284, 0); setJc(p, 'left');
        for (let k = row; k < row + per; k++) for (const r of this._optionRuns(doc, LETTERS[k], opts[k], q.optLabelRpr, k !== row, k === redNew)) p.appendChild(r);
        paras.push(p);
      }
      paras.slice(0, -1).forEach(keepNext);
      return paras;
    }

    _headerWithCode(code) {
      const m = this.model; const doc = this.doc;
      const hdr = m.header.map((e) => this._cp(e));
      fitTables(hdr, m.textWidth); hdr.forEach(removeCharSpacing);
      if (code == null) return hdr;
      if (m.hasCodeField) {
        for (const e of hdr) for (const p of (isP(e) ? [e] : desc(e, W, 'p'))) {
          const t = wtText(p); const mm = /(mã[\s\u00a0]*đề[\s\u00a0]*(?:thi)?[\s\u00a0]*:?[\s\u00a0]*)([0-9A-Za-z.…_]*)/i.exec(t);
          if (mm) replaceSpan(p, mm.index + mm[1].length, mm.index + mm[0].length, code);
        }
        return hdr;
      }
      const boxXml = (l, r) => `<w:p><w:pPr><w:pBdr><w:top w:val="single" w:sz="6" w:space="1" w:color="000000"/><w:left w:val="single" w:sz="6" w:space="4" w:color="000000"/><w:bottom w:val="single" w:sz="6" w:space="1" w:color="000000"/><w:right w:val="single" w:sz="6" w:space="4" w:color="000000"/></w:pBdr><w:spacing w:before="80" w:after="0"/><w:ind w:left="${l}" w:right="${r}"/><w:jc w:val="center"/></w:pPr><w:r><w:rPr>${TNR}<w:b/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr><w:t>MÃ ĐỀ: ${esc(code)}</w:t></w:r></w:p>`;
      for (const e of hdr) {
        if (!isTbl(e)) continue;
        const rows = kidsNamed(e, 'tr'); if (!rows.length) continue;
        const cells = kidsNamed(rows[0], 'tc'); if (cells.length < 2) continue;
        const cell = cells[cells.length - 1];
        let cw = Math.floor(m.textWidth / 2);
        try { cw = parseInt(wattr(firstKid(firstKid(cell, 'tcPr'), 'tcW'), 'w'), 10) || cw; } catch (er) { /* ignore */ }
        const ps = kidsNamed(cell, 'p'); const last = ps[ps.length - 1];
        const box = frag(doc, boxXml(Math.floor(cw * 0.3), Math.floor(cw * 0.3)))[0];
        cell.insertBefore(box, last.nextSibling);
        return hdr;
      }
      hdr.push(frag(doc, boxXml(Math.floor(m.textWidth * 0.36), Math.floor(m.textWidth * 0.36)))[0]);
      return hdr;
    }

    _writeBody(newEls) {
      const m = this.model;
      while (this.body.firstChild) this.body.removeChild(this.body.firstChild);
      for (const e of newEls) this.body.appendChild(e);
      this.body.appendChild(m.sect.cloneNode(true));
    }

    async _pack(newEls) {
      const m = this.model;
      // giữ lại cây gốc để dựng file tiếp theo
      const saved = kids(this.body);
      this._writeBody(newEls);
      const xml = new XMLSerializerImpl().serializeToString(this.doc);
      while (this.body.firstChild) this.body.removeChild(this.body.firstChild);
      for (const e of saved) this.body.appendChild(e);
      const out = new JSZip();
      for (const name of Object.keys(this.zip.files)) {
        const f = this.zip.files[name]; if (f.dir) continue;
        if (name === 'word/document.xml') out.file(name, xml);
        else out.file(name, await f.async('uint8array'));
      }
      void m;
      return out.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
    }

    async buildExam(code, teacher) {
      const m = this.model, pl = this.plans[code], doc = this.doc;
      const out = this._headerWithCode(code);
      if (!m.hasNameLine) out.push(frag(doc, `<w:p><w:pPr><w:spacing w:before="120" w:after="120"/></w:pPr><w:r><w:rPr>${TNR}<w:sz w:val="26"/></w:rPr><w:t xml:space="preserve">Họ và tên: ........................................................... Lớp: ............ SBD: ............</w:t></w:r></w:p>`)[0]);
      const hdrLen = out.length;
      m.pre.forEach((e) => out.push(this._cp(e)));
      m.parts.forEach((part, pi) => {
        for (const e of part.heading) {
          const c = this._cp(e);
          if (isP(c)) { const t = wtText(c); const lead = t.length - t.replace(/^[ \u00a0\t]+/, '').length; if (lead) replaceSpan(c, 0, lead, ''); setInd(c, 0, 0); keepNext(c); }
          out.push(c);
        }
        pl.order[pi].forEach((src, newI) => {
          const q = part.questions[src]; const perm = pl.perm[`${pi}_${src}`];
          if (q.kind === KIND.MCQ) {
            const head = q.head.map((e) => this._cp(e));
            this._normLabel(head[0], newI + 1, q.prefix, q.sep);
            head.filter(isP).forEach(keepNext);
            out.push(...head);
            const redNew = teacher && q.correct ? perm.indexOf(LETTERS.indexOf(q.correct)) : -1;
            out.push(...this._optionParagraphs(q, perm, redNew));
            q.after.forEach((e) => out.push(this._cp(e)));
          } else {
            const blk = q.elements.map((e) => this._cp(e));
            this._normLabel(blk[0], newI + 1, q.prefix, q.sep);
            for (const e of blk) {
              if (isP(e) && RE_TF_ITEM.test(wtText(e)) && (q.kind === KIND.TF || q.kind === KIND.SHORT)) {
                const t = wtText(e); const ms = [...t.matchAll(RE_LEAK)].reverse();
                for (const mm of ms) replaceSpan(e, mm.index, mm.index + mm[0].length, '');
                setJc(e, 'left'); setInd(e, 0, 0);
              }
              if (isTbl(e)) kidsNamed(e, 'tr').slice(0, -1).forEach((tr) => desc(tr, W, 'p').forEach(keepNext));
            }
            if (q.kind === KIND.TF && blk.length) keepNext(blk[0]);
            out.push(...blk);
            if (teacher && q.kind === KIND.TF && q.tfKey && !q.tfKey.includes('?')) {
              const ans = q.tfKey.map((v, i) => `${'abcd'[i]}) ${v}`).join('   ');
              out.push(frag(doc, `<w:p><w:pPr><w:spacing w:before="0" w:after="60"/><w:ind w:left="284"/></w:pPr><w:r><w:rPr>${TNR}<w:b/><w:color w:val="FF0000"/><w:sz w:val="26"/></w:rPr><w:t xml:space="preserve">Đáp án: ${esc(ans)}</w:t></w:r></w:p>`)[0]);
            }
          }
        });
      });
      const tail = m.tail.map((e) => this._cp(e));
      while (tail.length && isP(tail[tail.length - 1]) && !wtText(tail[tail.length - 1]).trim() && !hasVisual(tail[tail.length - 1])) tail.pop();
      if (!tail.some((e) => isP(e) && wtText(e).trim() && RE_END.test(wtText(e).trim()))) tail.push(frag(doc, `<w:p><w:pPr><w:spacing w:before="240"/><w:jc w:val="center"/></w:pPr><w:r><w:rPr>${TNR}<w:b/><w:sz w:val="26"/></w:rPr><w:t>------ HẾT ------</w:t></w:r></w:p>`)[0]);
      out.push(...tail);
      out.slice(hdrLen).forEach((e) => {
        if (!teacher) stripAnswerMarks(e);
        removeCharSpacing(e); ensureFont(e);
        if (isP(e) && !firstKid(getPPr(e), 'ind')) setInd(e, 0, 0);
      });
      if (!teacher) out.slice(0, hdrLen).forEach(stripAnswerMarks);
      fitTables(out, m.textWidth);
      return this._pack(out);
    }

    async buildAnswerKey(codes) {
      const m = this.model, doc = this.doc, tw = m.textWidth;
      const out = this._headerWithCode(null);
      const P = (text, o) => {
        o = Object.assign({ bold: false, center: false, size: 26, before: 120, after: 60, italic: false, color: null }, o || {});
        return frag(doc, `<w:p><w:pPr><w:keepNext/><w:spacing w:before="${o.before}" w:after="${o.after}"/>${o.center ? '<w:jc w:val="center"/>' : ''}</w:pPr><w:r><w:rPr>${TNR}${o.bold ? '<w:b/>' : ''}${o.italic ? '<w:i/>' : ''}${o.color ? `<w:color w:val="${o.color}"/>` : ''}<w:sz w:val="${o.size}"/><w:szCs w:val="${o.size}"/></w:rPr><w:t xml:space="preserve">${esc(text)}</w:t></w:r></w:p>`)[0];
      };
      const T = (rows, widths, redBody) => {
        const ncol = rows[0].length;
        if (!widths) { const first = 1100; const rest = Math.max(380, Math.floor((tw - first) / Math.max(1, ncol - 1))); widths = [first].concat(Array(ncol - 1).fill(rest)); }
        let x = `<w:tbl><w:tblPr><w:tblW w:w="${widths.reduce((a, b) => a + b, 0)}" w:type="dxa"/><w:jc w:val="center"/><w:tblBorders>`;
        x += ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((s) => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="000000"/>`).join('');
        x += '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="40" w:type="dxa"/><w:right w:w="40" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>';
        x += widths.map((w) => `<w:gridCol w:w="${w}"/>`).join('') + '</w:tblGrid>';
        rows.forEach((row, ri) => {
          x += '<w:tr><w:trPr><w:cantSplit/></w:trPr>';
          row.forEach((val, ci) => {
            const head = ri === 0 || ci === 0; const red = redBody && !head && val !== '' && val !== '-';
            x += `<w:tc><w:tcPr><w:tcW w:w="${widths[ci]}" w:type="dxa"/><w:vAlign w:val="center"/>${ri === 0 ? '<w:shd w:val="clear" w:color="auto" w:fill="E7E6E6"/>' : ''}</w:tcPr><w:p><w:pPr><w:keepNext/><w:spacing w:before="30" w:after="30"/><w:jc w:val="center"/></w:pPr><w:r><w:rPr>${TNR}${head || red ? '<w:b/>' : ''}${red ? '<w:color w:val="FF0000"/>' : ''}<w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr><w:t xml:space="preserve">${esc(val)}</w:t></w:r></w:p></w:tc>`;
          });
          x += '</w:tr>';
        });
        return frag(doc, x + '</w:tbl>')[0];
      };
      out.push(P(codes.length > 1 ? `ĐÁP ÁN CÁC MÃ ĐỀ ${codes[0]} – ${codes[codes.length - 1]}` : `ĐÁP ÁN MÃ ĐỀ ${codes[0]}`, { bold: true, center: true, size: 28, before: 240 }));
      const all = {}; codes.forEach((c) => { all[c] = this.answersFor(c); });
      const shortTitle = (t, d) => { t = (t || d).replace(/\s+/g, ' '); return t.length > 90 ? t.slice(0, 90).replace(/\s+\S*$/, '') + '…' : t; };
      m.parts.forEach((part, pi) => {
        if (part.kind !== KIND.MCQ && part.kind !== KIND.TF) return;
        const n = part.questions.length;
        if (part.kind === KIND.MCQ) {
          out.push(P(shortTitle(part.title, 'Trắc nghiệm'), { bold: true, before: 200 }));
          for (let s = 0; s < n; s += 20) {
            const cols = [...Array(Math.min(n, s + 20) - s).keys()].map((k) => k + s);
            const rows = [['Mã đề'].concat(cols.map((i) => String(i + 1)))];
            codes.forEach((c) => rows.push([c].concat(cols.map((i) => all[c][pi].items[i].answer || '-'))));
            out.push(T(rows, null, true)); out.push(P('', { before: 0, after: 60 }));
          }
        } else {
          out.push(P(shortTitle(part.title, 'Đúng/Sai') + '  (đáp án ghi theo thứ tự ý a – b – c – d)', { bold: true, before: 200 }));
          const rows = [['Mã đề'].concat([...Array(n).keys()].map((i) => `Câu ${i + 1}`))];
          codes.forEach((c) => rows.push([c].concat(all[c][pi].items.map((it) => (it.answer ? it.answer.join(' – ') : '?')))));
          out.push(T(rows, [1100].concat(Array(n).fill(Math.max(900, Math.floor((tw - 1100) / Math.max(1, n))))), true));
        }
      });
      if (this.questions().some((q) => (q.kind === KIND.MCQ && !q.correct) || (q.kind === KIND.TF && (!q.tfKey || q.tfKey.includes('?'))))) out.push(P('Lưu ý: dấu ? là câu chưa xác định được đáp án trong đề gốc – thầy/cô điền tay.', { italic: true, size: 24, color: 'C00000' }));
      out.push(P('BẢNG ĐỐI CHIẾU VỚI ĐỀ GỐC', { bold: true, center: true, before: 320 }));
      out.push(P('Số trong ô là số thứ tự câu ở đề gốc (ví dụ: ô câu 1 ghi 5 nghĩa là câu 1 của mã đề = câu 5 của đề gốc).', { italic: true, size: 24 }));
      m.parts.forEach((part, pi) => {
        if (!part.shuffleQuestions || part.questions.length < 2) return;
        const n = part.questions.length;
        out.push(P(shortTitle(part.title, `Phần ${pi + 1}`), { bold: true, size: 24, before: 120 }));
        for (let s = 0; s < n; s += 20) {
          const cols = [...Array(Math.min(n, s + 20) - s).keys()].map((k) => k + s);
          const rows = [['Mã đề'].concat(cols.map((i) => String(i + 1)))];
          codes.forEach((c) => rows.push([c].concat(cols.map((i) => String(all[c][pi].items[i].orig)))));
          out.push(T(rows));
        }
      });
      if (m.grading.length) {
        out.push(P('HƯỚNG DẪN CHẤM (theo đề gốc) – dùng cho phần trả lời ngắn và tự luận', { bold: true, center: true, before: 360 }));
        let lastKey = 0; m.grading.forEach((e, i) => { if (this.keyTables.includes(e)) lastKey = i; });
        m.grading.slice(lastKey + 1).forEach((e) => out.push(this._cp(e)));
      }
      fitTables(out, tw); out.forEach(removeCharSpacing);
      return this._pack(out);
    }

    async generateZip(codes, opts, onProgress) {
      opts = Object.assign({ student: true, teacher: true, key: true, salt: '' }, opts || {});
      this.plan(codes, opts.salt);
      const base = safeName(this.model.baseName).slice(0, 60);
      const zip = new JSZip(); const files = []; const blobs = {};
      for (let i = 0; i < codes.length; i++) {
        const c = codes[i];
        if (onProgress) onProgress(`Đang tạo mã đề ${c} (${i + 1}/${codes.length})...`);
        if (opts.student) { const fn = `${base} - Mã đề ${c}.docx`; blobs[fn] = await this.buildExam(c, false); zip.file(fn, blobs[fn]); files.push(fn); }
        if (opts.teacher) { const fn = `${base} - Mã đề ${c} - bản giáo viên.docx`; blobs[fn] = await this.buildExam(c, true); zip.file(fn, blobs[fn]); files.push(fn); }
      }
      if (opts.key) {
        if (onProgress) onProgress('Đang tạo file đáp án tổng hợp...');
        const fn = `${base} - Đáp án ${codes.length} mã đề.docx`; blobs[fn] = await this.buildAnswerKey(codes); zip.file(fn, blobs[fn]); files.push(fn);
      }
      const blob = await zip.generateAsync({ type: (typeof Blob !== 'undefined' && !xmldom) ? 'blob' : 'uint8array', compression: 'DEFLATE' });
      const answers = {}; codes.forEach((c) => { answers[c] = this.answersFor(c); });
      return { zip: blob, files, blobs, codes, answers, baseName: base };
    }
  }

  function safeName(s) { return (s || '').replace(/[\\/:*?"<>|&#'%]/g, ' ').replace(/\s+/g, ' ').trim() || 'De kiem tra'; }

  SmartExamEngine.LETTERS = LETTERS;
  SmartExamEngine.safeName = safeName;
  return SmartExamEngine;
});
