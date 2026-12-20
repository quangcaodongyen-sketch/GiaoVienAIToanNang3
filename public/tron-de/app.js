/**
 * TRỘN ĐỀ KIỂM TRA CÁC MÔN PRO – BẢN WEB: điều khiển giao diện 3 bước
 * Nguyên tắc: mỗi bước một việc; nút chính luôn ở góc phải thanh dưới; câu cần xem lại luôn nổi bật.
 * Tác giả: Thầy giáo Đinh Văn Thành – Hotline/Zalo: 0915.213717
 */
document.addEventListener('DOMContentLoaded', () => {
  const KIND_LABEL = SmartExamEngine.KIND_LABEL;
  const LETTERS = ['A', 'B', 'C', 'D'];
  let engine = null, model = null, result = null, salt = '', step = 0, running = false, filter = 'all';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const qs = () => (engine ? engine.questions() : []);
  const needsReview = (q) => (q.kind === 'MCQ' && !q.correct) || (q.kind === 'TF' && (!q.tfKey || q.tfKey.includes('?')));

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
      hint.innerHTML = miss ? `<b>Bước 2/3</b> – còn <b style="color:#B45309">${miss} câu cần xem lại</b> (vẫn có thể trộn, file đáp án sẽ ghi “?”)` : '<b>Bước 2/3</b> – ✓ tất cả câu đã có đáp án';
    } else {
      next.textContent = running ? '⏳ Đang trộn…' : (result ? '🔁 Trộn lại' : '⚡ TRỘN ĐỀ');
      const n = getCodes().length;
      hint.innerHTML = result ? `<b>✓ Xong</b> – đã tải file .zip về máy (thư mục Tải xuống)` : `<b>Bước 3/3</b> – ${n} mã đề, ${countFiles()} file Word`;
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
      engine = new SmartExamEngine();
      model = await engine.load(await file.arrayBuffer(), file.name);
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
  function renderStep2() { renderStats(); renderParts(); renderMap(); renderQuestions(); updateBar(); }

  function renderStats() {
    const s = engine.summary(); const miss = qs().filter(needsReview).length;
    const tile = (v, k, cls) => `<div class="stat ${cls || ''}"><div class="v">${v}</div><div class="k">${k}</div></div>`;
    $('stats').innerHTML =
      tile(s.total, (s.subject ? esc(s.subject) + ' • ' : '') + 'tổng số câu') +
      tile(`${s.mcq}`, `trắc nghiệm A–D (có đáp án ${s.mcqWithAnswer})`) +
      tile(`${s.tf}`, `Đúng/Sai (có đáp án ${s.tfWithAnswer})`) +
      tile(`${s.short + s.essay}`, 'trả lời ngắn / tự luận – giữ nguyên') +
      (miss ? tile(miss, 'câu cần xem lại', 'warn') : tile('✓', 'đủ đáp án', 'good'));
    $('warn-count').textContent = miss;
  }
  function renderParts() {
    const box = $('parts'); box.innerHTML = '';
    model.parts.forEach((part, i) => {
      if (!part.questions.length) return;
      const div = document.createElement('div'); div.className = 'part';
      const movable = part.kind === 'MCQ' || part.kind === 'TF';
      div.innerHTML = `<div class="part-title">${esc(partName(part, i))} <span class="badge ${part.kind}">${KIND_LABEL[part.kind]}</span> <span class="muted small">${part.questions.length} câu</span></div>
        <label><input type="checkbox" data-k="q" ${part.shuffleQuestions ? 'checked' : ''}> Đảo thứ tự câu</label>
        ${part.kind === 'MCQ' ? `<label><input type="checkbox" data-k="o" ${part.shuffleOptions ? 'checked' : ''}> Đảo A–B–C–D</label>` : ''}
        ${!movable ? '<span class="fixed">(thường giữ nguyên)</span>' : ''}`;
      div.querySelector('[data-k="q"]').addEventListener('change', (e) => { part.shuffleQuestions = e.target.checked; });
      const o = div.querySelector('[data-k="o"]'); if (o) o.addEventListener('change', (e) => { part.shuffleOptions = e.target.checked; });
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
    if (q.kind === 'MCQ') ctrl = `<span class="small muted">Đáp án</span><span class="abcd" role="group" aria-label="Đáp án đúng">${LETTERS.map((L) => `<button type="button" data-a="${L}" class="${q.correct === L ? 'on' : ''}" aria-pressed="${q.correct === L}">${L}</button>`).join('')}</span>`;
    if (q.kind === 'TF') { const k = q.tfKey || ['?', '?', '?', '?']; ctrl = `<span class="small muted">Đáp án</span><span class="tf">${k.map((v, i) => `<button type="button" data-t="${i}" class="${v}" title="Bấm để đổi Đúng/Sai">${'abcd'[i]}) ${v}</button>`).join('')}</span>`; }
    const warnTxt = q.kind === 'MCQ' && !q.correct ? 'Chưa có đáp án – bấm A, B, C hoặc D để chọn.' : (q.kind === 'TF' && needsReview(q) ? 'Chưa đủ đáp án – bấm từng ô a) b) c) d) để chọn Đ/S.' : '');
    el.innerHTML = `<div class="q-top"><span class="q-no">${esc(q.prefix || 'Câu')} ${q.number}</span><span class="badge ${q.kind}">${KIND_LABEL[q.kind]}</span>
        ${q.hasMath ? '<span class="tag">∑ công thức</span>' : ''}${q.hasImage ? '<span class="tag">🖼 hình</span>' : ''}
        <span class="q-ctrl">${ctrl}<label class="lock" title="Câu này giữ nguyên vị trí ở mọi mã đề"><input type="checkbox" ${q.lockPosition ? 'checked' : ''}> Giữ chỗ</label></span></div>
      ${warnTxt ? `<div class="q-warn">⚠ ${warnTxt}</div>` : ''}
      <div class="q-stem">${esc(q.stem.length > 240 ? q.stem.slice(0, 240) + '…' : q.stem)}</div>
      ${q.kind === 'MCQ' ? `<div class="q-opts">${q.optionTexts.map((t, i) => `<span class="${q.correct === LETTERS[i] ? 'ok' : ''}">${q.correct === LETTERS[i] ? '✔ ' : ''}${LETTERS[i]}. ${esc(t.slice(0, 80))}${q.pinned.includes(i) ? ' <i>(cố định)</i>' : ''}</span>`).join('')}</div>` : ''}
      ${q.kind === 'TF' ? `<div class="q-tf">${q.tfStatements.map((s) => esc(s.slice(0, 160))).join('<br>')}</div>` : ''}`;
    el.querySelector('.lock input').addEventListener('change', (e) => { q.lockPosition = e.target.checked; });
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
  ['cb-student', 'cb-teacher', 'cb-key'].forEach((id) => $(id).addEventListener('change', () => { invalidate(); refreshStep3(); }));
  function genCodes() {
    const n = +(segBtns.find((b) => b.classList.contains('on')) || { dataset: { v: 4 } }).dataset.v;
    const st = $('start-code').value.trim() || '101';
    const codes = /^\d+$/.test(st) ? [...Array(n).keys()].map((i) => String(+st + i).padStart(st.length, '0')) : [...Array(n).keys()].map((i) => `${st}${i + 1}`);
    $('codes').value = codes.join(', ');
    invalidate(); refreshStep3();
  }
  function getCodes() { return [...new Set($('codes').value.split(/[,;\s]+/).map((s) => s.trim()).filter(Boolean))]; }
  function opts() { return { student: $('cb-student').checked, teacher: $('cb-teacher').checked, key: $('cb-key').checked }; }
  function countFiles() { const o = opts(), n = getCodes().length; return n * ((o.student ? 1 : 0) + (o.teacher ? 1 : 0)) + (o.key && n ? 1 : 0); }
  function plannedFiles() {
    if (!model) return [];
    const base = SmartExamEngine.safeName(model.baseName).slice(0, 60), o = opts(), out = [];
    getCodes().forEach((c) => {
      if (o.student) out.push({ name: `${base} - Mã đề ${c}.docx`, t: 's', d: `Mã đề ${c} – đề học sinh` });
      if (o.teacher) out.push({ name: `${base} - Mã đề ${c} - bản giáo viên.docx`, t: 't', d: `Mã đề ${c} – đáp án tô đỏ` });
    });
    if (o.key && getCodes().length) out.push({ name: `${base} - Đáp án ${getCodes().length} mã đề.docx`, t: 'k', d: 'Bảng đáp án + đối chiếu + hướng dẫn chấm' });
    return out;
  }
  const fileHtml = (f, btn) => `<div class="file ${f.t}"><span class="ic">${f.t === 'k' ? '📋' : '📄'}</span><span class="nm">${esc(f.d)}<small>${esc(f.name)}</small></span>${btn ? `<button type="button" data-dl="${esc(f.name)}">Tải</button>` : ''}</div>`;
  function refreshStep3() {
    if (!model) return;
    const parts = model.parts.filter((p) => p.questions.length).map((p, i) => {
      const act = []; if (p.shuffleQuestions) act.push('đảo câu'); if (p.kind === 'MCQ' && p.shuffleOptions) act.push('đảo A–D');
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
    if (!o.student && !o.teacher && !o.key) { alert('Thầy/Cô hãy tích ít nhất 1 loại file cần tạo.'); return; }
    running = true; updateBar();
    $('preview').hidden = true; $('done').hidden = true; $('running').hidden = false;
    const total = codes.length + (o.key ? 1 : 0); let doneN = 0;
    $('bar').style.width = '3%'; $('run-msg').textContent = '';
    log(`Bắt đầu trộn ${codes.length} mã đề: ${codes.join(', ')}`);
    try {
      result = await engine.generateZip(codes, Object.assign({ salt }, o), (m) => {
        log(m); $('run-msg').textContent = m;
        doneN++; $('bar').style.width = Math.min(96, Math.round((doneN / total) * 100)) + '%';
      });
      $('bar').style.width = '100%';
      log(`✓ Xong! Đã tạo ${result.files.length} file Word.`);
      showDone(codes);
      downloadZip();
    } catch (err) {
      console.error(err); log('✗ Lỗi: ' + err.message); alert('Có lỗi khi trộn đề:\n' + err.message);
      $('running').hidden = true; $('preview').hidden = false;
    } finally { running = false; updateBar(); }
  }
  function showDone(codes) {
    $('running').hidden = true; $('done').hidden = false;
    $('done-title').textContent = `✓ Trộn xong ${codes.length} mã đề – ${result.files.length} file Word`;
    const pf = plannedFiles().filter((f) => result.files.includes(f.name));
    $('done-files').innerHTML = pf.map((f) => fileHtml(f, true)).join('');
    $('done-files').querySelectorAll('[data-dl]').forEach((b) => b.addEventListener('click', () => saveBlob(new Blob([result.blobs[b.dataset.dl]], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), b.dataset.dl)));
    // bảng đáp án trắc nghiệm nhanh
    const mcqParts = model.parts.map((p, i) => ({ p, i })).filter((x) => x.p.kind === 'MCQ');
    if (mcqParts.length) {
      const { i } = mcqParts[0]; const n = model.parts[i].questions.length;
      let h = `<h4>Đáp án trắc nghiệm (${esc(partName(model.parts[i], i))})</h4><table><tr><th>Mã</th>${[...Array(n).keys()].map((k) => `<th>${k + 1}</th>`).join('')}</tr>`;
      codes.forEach((c) => { h += `<tr><td>${esc(c)}</td>${result.answers[c][i].items.map((it) => `<td>${it.answer || '?'}</td>`).join('')}</tr>`; });
      $('answers').innerHTML = h + '</table>';
    } else $('answers').innerHTML = '';
  }
  function saveBlob(blob, name) {
    const url = URL.createObjectURL(blob); const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  function downloadZip() { if (result) { saveBlob(result.zip, `${result.baseName} - ${result.codes.length} mã đề.zip`); log('✓ Đã tải file .zip về máy (thư mục Tải xuống).'); } }
  $('btn-download').addEventListener('click', downloadZip);
  $('btn-again').addEventListener('click', () => { salt = String(Math.floor(Math.random() * 1e9)); result = null; run(); });

  genCodes();
  go(0);
});
