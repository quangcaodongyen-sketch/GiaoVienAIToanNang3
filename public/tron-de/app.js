/**
 * TRỘN ĐỀ KIỂM TRA CÁC MÔN PRO, bản 7.0: điều khiển giao diện 3 bước
 * Nguyên tắc: mỗi bước một việc; nút chính luôn ở góc phải thanh dưới; câu cần xem lại luôn nổi bật.
 * Tác giả: Thầy giáo Đinh Văn Thành – Hotline/Zalo: 0915.213717
 */
document.addEventListener('DOMContentLoaded', () => {
  const KIND_LABEL = SmartExamEngine.KIND_LABEL;
  const LETTERS = SmartExamEngine.LETTERS;
  let engine = null, model = null, result = null, salt = '', step = 0, running = false, filter = 'all';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const qs = () => (engine ? engine.questions() : []);
  const needsReview = (q) => engine.needsReview(q);
  const BO_MA = 'https://dekiemtraso.com/tron-de/cham.html';
  const PC = window.MAY_TINH || null;   // bản cài trên máy tính: lưu thẳng vào thư mục, xem may-tinh.js

  // ============================================================ ĐIỀU HƯỚNG
  const steps = [...document.querySelectorAll('.step')];
  function go(k) {
    if (k > 0 && !model) return;
    step = k;
    document.querySelectorAll('.page').forEach((p, i) => p.classList.toggle('active', i === k));
    steps.forEach((b, i) => { b.classList.toggle('active', i === k); b.classList.toggle('done', !!model && i < k); b.disabled = i > 0 && !model; });
    if (k === 2) refreshStep3();
    updateBar();
    window.scrollTo({ top: 0 });
  }
  steps.forEach((b) => b.addEventListener('click', () => !running && go(+b.dataset.step)));

  function updateBar() {
    const back = $('btn-back'), next = $('btn-next'), hint = $('action-hint');
    back.hidden = step === 0;
    next.disabled = running;
    if (step === 0) {
      next.textContent = model ? 'Tiếp tục ▶' : '📂 Chọn file đề';
      hint.innerHTML = model ? `Đã đọc <b>${esc(model.fileName)}</b> – bấm Tiếp tục để kiểm tra` : '<b>Bước 1/3</b> – chọn file đề Word để bắt đầu';
    } else if (step === 1) {
      const miss = qs().filter(needsReview).length;
      next.textContent = 'Tiếp tục: Trộn đề ▶';
      hint.innerHTML = miss ? `<b>Bước 2/3</b> – còn <b style="color:#B45309">${miss} câu cần xem lại</b> (vẫn trộn được, tệp đáp án sẽ ghi “?”)` : '<b>Bước 2/3</b> – ✓ tất cả câu đã có đáp án';
    } else {
      next.textContent = running ? '⏳ Đang trộn…' : (result ? '🔁 Trộn lại' : '⚡ TRỘN ĐỀ');
      const n = getCodes().length;
      hint.innerHTML = result ? `<b>✓ Xong</b> – ${PC ? 'đã lưu vào máy, bấm Mở thư mục để xem' : 'đã tải file .zip về máy (thư mục Tải xuống)'}` : `<b>Bước 3/3</b> – ${n} mã đề, ${countFiles()} tệp`;
    }
  }
  $('btn-back').addEventListener('click', () => !running && go(step - 1));
  $('btn-next').addEventListener('click', () => {
    if (step === 0) { model ? go(1) : pick(); }
    else if (step === 1) go(2);
    else run();
  });

  // ============================================================ BƯỚC 1
  const drop = $('drop-zone'), input = $('file-input'), status = $('file-status');
  const pick = () => { input.value = ''; input.click(); };
  $('btn-pick').addEventListener('click', (e) => { e.stopPropagation(); pick(); });
  drop.addEventListener('click', pick);
  drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
  input.addEventListener('change', () => input.files[0] && loadFile(input.files[0]));
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', (e) => { const f = e.dataTransfer.files[0]; if (f) loadFile(f); });
  // kéo thả ở bất cứ đâu trên Bước 1
  document.addEventListener('dragover', (e) => { if (step === 0) e.preventDefault(); });
  document.addEventListener('drop', (e) => { if (step === 0 && e.dataTransfer.files[0]) { e.preventDefault(); loadFile(e.dataTransfer.files[0]); } });

  async function loadFile(file) {
    if (/\.doc$/i.test(file.name)) { setStatus('err', 'File .doc (Word cũ): thầy/cô mở bằng Word, chọn Lưu thành… → “Word Document (.docx)” rồi chọn lại.'); return; }
    if (!/\.docx$/i.test(file.name)) { setStatus('err', 'Vui lòng chọn file Word .docx'); return; }
    setStatus('busy', `⏳ Đang đọc đề: ${file.name}…`);
    try {
      const eng = new SmartExamEngine(); model = await eng.load(await file.arrayBuffer(), file.name); engine = eng;
      result = null; salt = ''; filter = 'all';
      const s = engine.summary();
      setStatus('ok', `✓ ${file.name} – ${s.total} câu`);
      $('log').textContent = '';
      log(`Đã đọc đề ${file.name}: ${s.total} câu.`);
      resetStep3();
      renderStep2();
      go(1);
    } catch (err) {
      console.error(err); model = null; engine = null;
      setStatus('err', '✗ ' + err.message);
      updateBar();
    }
  }
  function setStatus(kind, text) { status.className = 'status ' + kind; status.textContent = text; }

  // ============================================================ BƯỚC 2
  function partName(part, i) {
    const t = (part.title || '').replace(/\s+/g, ' ').trim();
    const m = t.match(/^(PHẦN|Phần|PART|Part)\s+([IVX]+|\d+)/) || t.match(/^([IVX]+)\s*[.\-]\s*([^(:.]{2,24})/);
    if (m) return m[0].replace(/[ .\-]+$/, '');
    return (t.split(/[(:]/)[0].trim().replace(/[ .]+$/, '') || `Phần ${i + 1}`).slice(0, 26);
  }
  function renderStep2() { renderExamPick(); renderNotes(); renderStats(); renderParts(); renderMap(); renderQuestions(); updateBar(); }

  function renderExamPick() {
    const box = $('exam-pick'), ds = engine.exams; box.hidden = ds.length < 2; if (box.hidden) return;
    box.innerHTML = `<b>Tệp này có ${ds.length} đề.</b> <label>Lấy đề gốc là <select id="exam-sel" class="input">${ds.map((x, i) => `<option value="${i}" ${i === model.examIndex ? 'selected' : ''}>${esc(x.label)}, ${x.count} câu</option>`).join('')}</select></label> <span class="muted small">Các đề còn lại không đưa vào đề học sinh.</span>`;
    $('exam-sel').addEventListener('change', (e) => { model = engine.pick(+e.target.value); result = null; resetStep3(); setFilter('all'); renderStep2(); });
  }
  function renderNotes() {
    const w = engine.summary().warnings.filter((x) => !/^Tệp có \d+ đề/.test(x)); $('notes').hidden = !w.length;
    $('notes').innerHTML = w.length ? `<b>App lưu ý</b><ul>${w.slice(0, 8).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>${w.length > 8 ? `<span class="small">và ${w.length - 8} lưu ý khác.</span>` : ''}` : '';
  }
  function renderStats() {
    const s = engine.summary(); const miss = qs().filter(needsReview).length;
    const tile = (v, k, cls) => `<div class="stat ${cls || ''}"><div class="v">${v}</div><div class="k">${k}</div></div>`;
    $('stats').innerHTML =
      tile(s.total, (s.subject ? esc(s.subject) + ' • ' : '') + 'tổng số câu') +
      (s.mcq ? tile(`${s.mcq}`, `trắc nghiệm (có đáp án ${s.mcqWithAnswer})`) : '') +
      (s.tf ? tile(`${s.tf}`, `Đúng/Sai (có đáp án ${s.tfWithAnswer})`) : '') +
      (s.short + s.essay ? tile(`${s.short + s.essay}`, s.short ? `trả lời ngắn ${s.short}, tự luận ${s.essay}` : 'tự luận, giữ nguyên') : '') +
      (miss ? tile(miss, 'câu cần xem lại', 'warn') : tile('✓', 'đủ đáp án', 'good'));
    $('warn-count').textContent = miss;
  }
  function renderParts() {
    const box = $('parts'); box.innerHTML = '';
    model.parts.forEach((part, i) => {
      if (!part.questions.length) return;
      const div = document.createElement('div'); div.className = 'part';
      const N = part.questions.length, movable = part.kind !== 'ESSAY';
      const lv = SmartExamEngine.LEVELS.map((k) => [k, part.questions.filter((q) => q.level === k).length]).filter((x) => x[1]);
      div.innerHTML = `<div class="part-title">${esc(partName(part, i))} <span class="badge ${part.kind}">${KIND_LABEL[part.kind]}</span> <span class="muted small">${N} câu</span></div>
        ${movable ? `<label><input type="checkbox" data-k="q" ${part.shuffleQuestions ? 'checked' : ''}> Đảo thứ tự câu</label>` : ''}
        ${part.kind === 'MCQ' ? `<label><input type="checkbox" data-k="o" ${part.shuffleOptions ? 'checked' : ''}> Đảo phương án</label>` : ''}
        ${part.kind === 'TF' ? `<label><input type="checkbox" data-k="i" ${part.shuffleItems ? 'checked' : ''}> Đảo ý a, b, c, d</label>` : ''}
        ${part.keepWhy ? `<div class="fixed">${esc(part.keepWhy[0].toUpperCase() + part.keepWhy.slice(1))}.</div>` : ''}
        ${!movable ? '<span class="fixed">Giữ nguyên thứ tự.</span>' : N > 3 ? `<div class="take">Mỗi mã đề lấy <input type="number" class="input" min="1" max="${N}" value="${part.take || N}" aria-label="Số câu lấy cho mỗi mã đề"> / ${N} câu${lv.length ? `<div class="fixed">Chia theo mức độ: ${lv.map(([k, n]) => `${k} ${n}`).join(', ')}</div>` : ''}</div>` : ''}`;
      const doi = (k, f) => { const x = div.querySelector(`[data-k="${k}"]`); if (x) x.addEventListener('change', (e) => { f(e.target.checked); invalidate(); }); };
      doi('q', (v) => { part.shuffleQuestions = v; }); doi('o', (v) => { part.shuffleOptions = v; }); doi('i', (v) => { part.shuffleItems = v; });
      const tk = div.querySelector('.take input'); if (tk) tk.addEventListener('change', () => { const v = Math.max(1, Math.min(N, Math.round(+tk.value) || N)); tk.value = v; part.take = v < N ? v : 0; if (part.take && !part.shuffleQuestions && !part.keepWhy) part.shuffleQuestions = true; invalidate(); renderParts(); });
      box.appendChild(div);
    });
  }
  function renderMap() {
    const box = $('map'); box.innerHTML = '';
    model.parts.forEach((part, i) => {
      if (!part.questions.length) return;
      const h = document.createElement('div'); h.className = 'map-part'; h.textContent = partName(part, i); box.appendChild(h);
      const g = document.createElement('div'); g.className = 'map-grid';
      part.questions.forEach((q) => {
        const b = document.createElement('button'); b.type = 'button';
        const cls = (q.kind === 'MCQ' || q.kind === 'TF') ? (needsReview(q) ? 'miss' : 'ok') : 'none';
        b.className = cls;
        b.textContent = q.kind === 'MCQ' && q.correct ? `${q.number}${q.correct}` : q.number;
        b.title = `${q.prefix || 'Câu'} ${q.number} – ${KIND_LABEL[q.kind]}${needsReview(q) ? ' – cần xem lại' : ''}`;
        b.addEventListener('click', () => jumpTo(q));
        g.appendChild(b);
      });
      box.appendChild(g);
    });
  }
  function jumpTo(q) {
    if (filter === 'warn' && !needsReview(q)) setFilter('all');
    const el = document.querySelector(`.q[data-seq="${q.seq}"]`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1400);
  }
  document.querySelectorAll('.filter button').forEach((b) => b.addEventListener('click', () => setFilter(b.dataset.f)));
  function setFilter(f) { filter = f; document.querySelectorAll('.filter button').forEach((b) => b.classList.toggle('on', b.dataset.f === f)); renderQuestions(); }

  function renderQuestions() {
    const box = $('questions'); box.innerHTML = '';
    let shown = 0;
    model.parts.forEach((part, pi) => {
      const list = part.questions.filter((q) => filter === 'all' || needsReview(q));
      if (!list.length) return;
      const h = document.createElement('div'); h.className = 'q-part'; h.textContent = (part.title || `Phần ${pi + 1}`).replace(/\s+/g, ' ').slice(0, 160); box.appendChild(h);
      list.forEach((q) => { box.appendChild(questionCard(q)); shown++; });
    });
    $('no-warn').hidden = !(filter === 'warn' && shown === 0);
  }
  function questionCard(q) {
    const el = document.createElement('div');
    el.className = 'q' + (needsReview(q) ? ' warn' : ''); el.dataset.seq = q.seq;
    let ctrl = '';
    if (q.kind === 'SHORT') ctrl = `<label class="small muted">Đáp án <input class="input short-key" data-s value="${esc(q.shortKey)}" placeholder="ví dụ 12,5"></label>`;
    if (q.kind === 'MCQ') ctrl = `<span class="small muted">Đáp án</span><span class="abcd" role="group" aria-label="Đáp án đúng">${LETTERS.slice(0, q.n).map((L) => `<button type="button" data-a="${L}" class="${q.correct === L ? 'on' : ''}" aria-pressed="${q.correct === L}">${L}</button>`).join('')}</span>`;
    if (q.kind === 'TF') { const k = q.tfKey || ['?', '?', '?', '?']; ctrl = `<span class="small muted">Đáp án</span><span class="tf">${k.map((v, i) => `<button type="button" data-t="${i}" class="${v}" title="Bấm để đổi Đúng/Sai">${'abcd'[i]}) ${v}</button>`).join('')}</span>`; }
    const warnTxt = q.kind === 'MCQ' && !q.correct ? 'Chưa có đáp án – bấm A, B, C hoặc D để chọn.' : (q.kind === 'TF' && needsReview(q) ? 'Chưa đủ đáp án – bấm từng ô a) b) c) d) để chọn Đ/S.' : '');
    el.innerHTML = `<div class="q-top"><span class="q-no">${esc(q.prefix || 'Câu')} ${q.number}</span><span class="badge ${q.kind}">${KIND_LABEL[q.kind]}</span>
        ${q.level ? `<span class="tag">${q.level}</span>` : ''}${q.hasMath ? '<span class="tag">∑ công thức</span>' : ''}${q.hasImage ? '<span class="tag">có hình</span>' : ''}
        <span class="q-ctrl">${ctrl}<label class="lock" title="Câu này giữ nguyên vị trí ở mọi mã đề"><input type="checkbox" ${q.lockPosition ? 'checked' : ''}> Giữ chỗ</label></span></div>
      ${warnTxt ? `<div class="q-warn">⚠ ${warnTxt}</div>` : ''}
      <div class="q-stem">${esc(q.stem.length > 240 ? q.stem.slice(0, 240) + '…' : q.stem)}</div>
      ${q.kind === 'MCQ' ? `<div class="q-opts">${q.optionTexts.map((t, i) => `<span class="${q.correct === LETTERS[i] ? 'ok' : ''}">${q.correct === LETTERS[i] ? '✔ ' : ''}${LETTERS[i]}. ${esc(t.slice(0, 80))}${q.pinned.includes(i) ? ' <i>(cố định)</i>' : ''}</span>`).join('')}</div>` : ''}
      ${q.kind === 'TF' ? `<div class="q-tf">${q.tfStatements.map((s) => esc(s.slice(0, 160))).join('<br>')}</div>` : ''}`;
    el.querySelector('.lock input').addEventListener('change', (e) => { q.lockPosition = e.target.checked; });
    const sk = el.querySelector('[data-s]'); if (sk) sk.addEventListener('change', () => { q.shortKey = sk.value.trim(); invalidate(); });
    el.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => {
      q.correct = b.dataset.a; q.correctSource = 'user';
      q.warnings = q.warnings.filter((w) => !/đáp án/.test(w));
      afterEdit(el, q);
    }));
    el.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => {
      const k = (q.tfKey || ['?', '?', '?', '?']).slice(); const i = +b.dataset.t;
      k[i] = k[i] === 'Đ' ? 'S' : 'Đ'; q.tfKey = k;
      if (!k.includes('?')) q.warnings = q.warnings.filter((w) => !/Đúng\/Sai/.test(w));
      afterEdit(el, q);
    }));
    return el;
  }
  function afterEdit(el, q) {
    invalidate();
    const fresh = questionCard(q);
    if (filter === 'warn' && !needsReview(q)) { el.remove(); $('no-warn').hidden = qs().some(needsReview); }
    else el.replaceWith(fresh);
    renderStats(); renderMap(); updateBar();
  }

  // ============================================================ BƯỚC 3
  const segBtns = [...document.querySelectorAll('#seg-num button')];
  segBtns.forEach((b) => b.addEventListener('click', () => { segBtns.forEach((x) => x.classList.toggle('on', x === b)); genCodes(); }));
  $('start-code').addEventListener('input', genCodes);
  $('codes').addEventListener('input', () => { invalidate(); refreshStep3(); });
  ['cb-student', 'cb-teacher', 'cb-key', 'cb-sheet'].forEach((id) => $(id).addEventListener('change', () => { invalidate(); refreshStep3(); }));
  function genCodes() {
    const n = +(segBtns.find((b) => b.classList.contains('on')) || { dataset: { v: 4 } }).dataset.v;
    const st = $('start-code').value.trim() || '101';
    const codes = /^\d+$/.test(st) ? [...Array(n).keys()].map((i) => String(+st + i).padStart(st.length, '0')) : [...Array(n).keys()].map((i) => `${st}${i + 1}`);
    $('codes').value = codes.join(', ');
    invalidate(); refreshStep3();
  }
  function getCodes() { return [...new Set($('codes').value.split(/[,;\s]+/).map((s) => s.trim()).filter(Boolean))]; }
  function opts() { return { student: $('cb-student').checked, teacher: $('cb-teacher').checked, key: $('cb-key').checked, sheet: $('cb-sheet').checked && qs().some((q) => q.kind === 'MCQ' || q.kind === 'TF') }; }
  function countFiles() { const o = opts(), n = getCodes().length; return n * ((o.student ? 1 : 0) + (o.teacher ? 1 : 0)) + (o.key && n ? 2 : 0) + (o.sheet && n ? 1 : 0); }
  function plannedFiles() {
    if (!model) return [];
    const base = SmartExamEngine.safeName(model.baseName).slice(0, 60), o = opts(), out = [];
    getCodes().forEach((c) => {
      if (o.student) out.push({ name: `${base} - Mã đề ${c}.docx`, t: 's', d: `Mã đề ${c} – đề học sinh` });
      if (o.teacher) out.push({ name: `${base} - Mã đề ${c} - bản giáo viên.docx`, t: 't', d: `Mã đề ${c} – đáp án tô đỏ` });
    });
    const n = getCodes().length;
    if (o.sheet && n) out.push({ name: `${base} - Phiếu trả lời.pdf`, t: 'p', d: 'Phiếu trả lời, in sẵn mã đề' });
    if (o.key && n) out.push({ name: `${base} - Đáp án ${n} mã đề.docx`, t: 'k', d: 'Đáp án, đối chiếu, hướng dẫn chấm' }, { name: `${base} - Đáp án ${n} mã đề.xlsx`, t: 'k', d: 'Đáp án dạng Excel' });
    return out;
  }
  const fileHtml = (f, btn) => `<div class="file ${f.t}"><span class="ic">${f.t === 'k' ? '📋' : f.t === 'p' ? '📝' : '📄'}</span><span class="nm">${esc(f.d)}<small>${esc(f.name)}</small></span>${btn ? `<button type="button" data-dl="${esc(f.name)}">${PC ? 'Mở' : 'Tải'}</button>` : ''}</div>`;
  function refreshStep3() {
    if (!model) return;
    const parts = model.parts.filter((p) => p.questions.length).map((p, i) => {
      const act = []; if (p.take) act.push(`lấy ${p.take}/${p.questions.length} câu`); if (p.shuffleQuestions) act.push('đảo câu'); if (p.kind === 'MCQ' && p.shuffleOptions) act.push('đảo phương án'); if (p.kind === 'TF' && p.shuffleItems) act.push('đảo ý');
      return `<div>• <b>${esc(partName(p, i))}</b>: ${act.length ? act.join(', ') : 'giữ nguyên'}</div>`;
    });
    const locked = qs().filter((q) => q.lockPosition).length;
    const miss = qs().filter(needsReview).length;
    $('setup-summary').innerHTML = parts.join('') + (locked ? `<div>• ${locked} câu giữ chỗ</div>` : '') +
      (miss ? `<div class="w">⚠ ${miss} câu chưa có đáp án – file đáp án sẽ ghi “?”. <a href="#" id="fix-miss">Sửa ở Bước 2</a></div>` : '');
    const fm = $('fix-miss'); if (fm) fm.addEventListener('click', (e) => { e.preventDefault(); go(1); setFilter('warn'); });
    if (!result && !running) {
      const pf = plannedFiles();
      $('preview-count').textContent = pf.length;
      $('preview-files').innerHTML = pf.map((f) => fileHtml(f, false)).join('');
    }
    updateBar();
  }
  function invalidate() { if (result && !running) { result = null; $('done').hidden = true; $('preview').hidden = false; } }
  function resetStep3() { result = null; $('done').hidden = true; $('running').hidden = true; $('preview').hidden = false; }
  function log(msg) { const t = new Date().toTimeString().slice(0, 8); const el = $('log'); el.textContent += `[${t}] ${msg}\n`; el.scrollTop = el.scrollHeight; }

  async function run() {
    if (!model || running) return;
    if (result) { salt = String(Math.floor(Math.random() * 1e9)); result = null; }
    const codes = getCodes();
    if (!codes.length) { alert('Thầy/Cô hãy nhập ít nhất 1 mã đề.'); return; }
    const o = opts();
    if (!o.student && !o.teacher && !o.key && !o.sheet) { alert('Thầy/Cô hãy tích ít nhất 1 loại file cần tạo.'); return; }
    if (PC && !(await PC.luot())) return;
    running = true; updateBar();
    $('preview').hidden = true; $('done').hidden = true; $('running').hidden = false;
    const total = codes.length + 1; let doneN = 0;
    $('bar').style.width = '3%'; $('run-msg').textContent = '';
    log(`Bắt đầu trộn ${codes.length} mã đề: ${codes.join(', ')}`);
    try {
      result = await engine.generateZip(codes, Object.assign({ salt, extra: async (base, grade, eng) => { const x = []; if (grade.s.length) Phieu.chiaDiem(grade, 10 - eng.model.parts.filter((p) => p.kind === 'ESSAY').reduce((a, p) => a + p.points, 0)); if (o.sheet && grade.s.length) x.push([`${base} - Phiếu trả lời.pdf`, await Phieu.taoPdf(grade, eng.model.subject && eng.model.subject.length > 3 ? `${eng.model.subject}. ${grade.t}`.slice(0, 80) : grade.t)]); if (o.key) x.push([`${base} - Đáp án ${codes.length} mã đề.xlsx`, await taoXlsx(eng.answerSheets(codes))]); return x; } }, o), (m) => {
        log(m); $('run-msg').textContent = m;
        doneN++; $('bar').style.width = Math.min(96, Math.round((doneN / total) * 100)) + '%';
      });
      $('bar').style.width = '100%';
      log(`✓ Xong! Đã tạo ${result.files.length} tệp.`);
      showDone(codes);
      await downloadZip();
    } catch (err) {
      console.error(err); log('✗ Lỗi: ' + err.message); alert('Có lỗi khi trộn đề:\n' + err.message);
      $('running').hidden = true; $('preview').hidden = false;
    } finally { running = false; updateBar(); }
  }
  function showDone(codes) {
    $('running').hidden = true; $('done').hidden = false;
    $('done-title').textContent = `✓ Trộn xong ${codes.length} mã đề, ${result.files.length} tệp`;
    const pf = plannedFiles().filter((f) => result.files.includes(f.name));
    $('done-files').innerHTML = pf.map((f) => fileHtml(f, true)).join('');
    $('done-files').querySelectorAll('[data-dl]').forEach((b) => b.addEventListener('click', () => PC ? PC.mo(b.dataset.dl) : saveBlob(new Blob([result.blobs[b.dataset.dl]], { type: /pdf$/.test(b.dataset.dl) ? 'application/pdf' : /xlsx$/.test(b.dataset.dl) ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), b.dataset.dl)));
    showGrade();
    // bảng đáp án trắc nghiệm nhanh
    const mcqParts = model.parts.map((p, i) => ({ p, i })).filter((x) => x.p.kind === 'MCQ' && result.answers[codes[0]][x.i].items.length);
    if (mcqParts.length) {
      const ds = (c) => mcqParts.flatMap(({ i }) => result.answers[c][i].items);
      let h = `<h4>Đáp án trắc nghiệm</h4><table><tr><th>Mã</th>${ds(codes[0]).map((it) => `<th>${it.no}</th>`).join('')}</tr>`;
      codes.forEach((c) => { h += `<tr><td>${esc(c)}</td>${ds(c).map((it) => `<td>${it.answer || '?'}</td>`).join('')}</tr>`; });
      $('answers').innerHTML = h + '</table>';
    } else $('answers').innerHTML = '';
  }
  async function showGrade() {
    const box = $('grade-box'); box.hidden = !result.grade.s.length; if (box.hidden) return;
    const goi = await Goi.nen(result.grade); const link = `${/^https?:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname) ? new URL('cham.html', location.href).href : BO_MA}#${goi}`; const qr = link.length < 2300 ? Goi.qr(link, 190) : null;
    try { const k = JSON.parse(localStorage.getItem('tronde_goi') || '[]').filter((x) => x.g !== goi); k.unshift({ t: result.grade.t, n: Date.now(), g: goi, m: result.codes.join(', ') }); localStorage.setItem('tronde_goi', JSON.stringify(k.slice(0, 20))); } catch (e) { /* bộ nhớ đầy hoặc bị chặn */ }
    box.innerHTML = `${qr ? `<div class="qr">${qr}</div>` : ''}<div><h3>Chấm bài bằng điện thoại</h3><p>${qr ? 'Mở camera điện thoại, quét mã này là vào trang chấm đã có sẵn đáp án.' : 'Đề nhiều câu nên mã QR quá dày. Thầy/cô chép đường dẫn rồi gửi sang điện thoại của mình.'} Phiếu trả lời đi kèm bộ đề đã in sẵn mã đề.</p><p class="muted small">Đường dẫn có chứa đáp án, chỉ dùng trên máy của thầy/cô, không gửi cho học sinh.</p><div class="row"><a class="btn btn-primary" href="cham.html#${goi}" target="_blank" rel="noopener">Chấm trên máy này</a><button type="button" class="btn btn-light" id="btn-link">Chép đường dẫn</button></div></div>`;
    $('btn-link').addEventListener('click', async (e) => { const b = e.target; try { await navigator.clipboard.writeText(link); b.textContent = 'Đã chép'; } catch (er) { prompt('Chép đường dẫn này:', link); } });
  }
  function saveBlob(blob, name) {
    const url = URL.createObjectURL(blob); const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  async function downloadZip() { if (!result) return; if (PC) { const d = await PC.luu(result, `${result.baseName} - ${result.codes.length} mã đề`); log(d ? `✓ Đã lưu vào ${d}` : '✗ Chưa lưu được tệp.'); updateBar(); } else { saveBlob(result.zip, `${result.baseName} - ${result.codes.length} mã đề.zip`); log('✓ Đã tải file .zip về máy (thư mục Tải xuống).'); } }
  $('btn-download').addEventListener('click', () => (PC ? PC.mo('') : downloadZip()));
  $('btn-again').addEventListener('click', () => { salt = String(Math.floor(Math.random() * 1e9)); result = null; run(); });

  genCodes();
  go(0);
});
