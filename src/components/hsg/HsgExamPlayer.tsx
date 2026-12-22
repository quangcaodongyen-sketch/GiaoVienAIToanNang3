import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, Clock, Download, Headphones, Link2, ListChecks, RotateCcw, Send } from 'lucide-react';
import {
  fmtClock, grade, HsgAnswer, HsgAudio, HsgExamData, HsgExamInfo, HsgNode, HsgProgress, loadJson, Mistake, score10,
  shareLink, stripHtml, Verdict, vn, ZALO,
} from './hsgCore';
import './hsg.css';

export interface HsgResult { title: string; grade: number; correct: number; total: number; score: number; seconds: number }

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Ô nhập cho một câu (trong đoạn văn, bảng hoặc phiếu trả lời) */
function field(id: string, a: HsgAnswer, wide = false, chips = false): string {
  const label = `aria-label="Câu ${a.n}"`;
  if (a.t === 'tf') {
    const o = a.ng || a.a === 'NG' ? ['T', 'F', 'NG'] : ['T', 'F'];
    if (chips) return o.map(v => `<button type="button" class="op" data-q="${id}" data-v="${v}">${{ T: 'True', F: 'False', NG: 'Not given' }[v]}</button>`).join('');
    return `<select class="in" data-q="${id}" ${label}><option value="">Chọn</option><option value="T">True</option><option value="F">False</option><option value="NG">Not given</option></select>`;
  }
  if (a.t === 'l') {
    const last = a.m || 'H';
    const o = Array.from({ length: last.charCodeAt(0) - 64 }, (_, i) => String.fromCharCode(65 + i));
    if (chips && o.length <= 4) return o.map(v => `<button type="button" class="op" data-q="${id}" data-v="${v}"><b class="L">${v}</b></button>`).join('');
    return `<select class="in" data-q="${id}" ${label}><option value="">–</option>${o.map(v => `<option>${v}</option>`).join('')}</select>`;
  }
  return `<input class="in${wide ? ' w' : ''}" data-q="${id}" ${label} autocomplete="off" autocapitalize="off" spellcheck="false">`;
}

export function renderNodes(nodes: HsgNode[], ans: Record<string, HsgAnswer>): string {
  const inline = (h: string) => h.replace(/\{\{(q\d+)\}\}/g, (_, id: string) => (ans[id] ? field(id, ans[id]) + `<span class="fb" id="fb-${id}"></span>` : ''));
  let hi = 0;
  return nodes.map(nd => {
    switch (nd[0]) {
      case 'h': return `<h4 id="h${hi++}">${inline(nd[1])}</h4>`;
      case 'p': return `<p>${inline(nd[1])}</p>`;
      case 't': return `<div class="tbw">${inline(nd[1])}</div>`;
      case 'q': {
        const [, id, q, ops] = nd;
        const max = Math.max(...ops.map(o => stripHtml(o[1]).length));
        const img = ops.some(o => o[1].includes('<img'));
        const cols = ops.length >= 3 && max <= 16 && !img ? 'c4' : max <= 44 ? 'c2' : '';
        return `<div class="q" id="${id}"><div class="qs"><span class="qn">${ans[id].n}</span>${q}</div><div class="ops ${cols}">` +
          ops.map(([L, t]) => `<button type="button" class="op" data-q="${id}" data-v="${L}"><b class="L">${L}</b><span>${t}</span></button>`).join('') +
          `</div><div class="fb" id="fb-${id}"></div></div>`;
      }
      case 'i': {
        const [, id, q] = nd;
        const long = (ans[id].a || '').length > 28 || stripHtml(q).length > 70;
        return `<div class="q" id="${id}"><div class="qs"><span class="qn">${ans[id].n}</span>${q}</div>${field(id, ans[id], long)}<div class="fb" id="fb-${id}"></div></div>`;
      }
      case 's': {
        const ids = nd[1];
        return `<div class="sheet"><b>Phiếu trả lời – câu ${ans[ids[0]].n}${ids.length > 1 ? '–' + ans[ids[ids.length - 1]].n : ''}</b><div class="row">` +
          ids.map(id => `<div class="c${(ans[id].a || '').length > 34 ? ' long' : ''}" id="${id}"><span class="qn">${ans[id].n}</span>${field(id, ans[id], false, true)}<span class="fb" id="fb-${id}"></span></div>`).join('') + '</div></div>';
      }
    }
  }).join('');
}

const show = (a: string) => ({ T: 'True', F: 'False', NG: 'Not given' }[a] || a);

interface Props {
  info: HsgExamInfo;
  audio: HsgAudio | null;
  progress: HsgProgress;
  isTeacher: boolean;
  onBack: () => void;
  onResult: (r: HsgResult) => void;
}

export const HsgExamPlayer: React.FC<Props> = ({ info, audio, progress, isTeacher, onBack, onResult }) => {
  const [data, setData] = useState<HsgExamData | null>(null);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [timed, setTimed] = useState(true);
  const [count, setCount] = useState(0);
  const [asking, setAsking] = useState(false);
  const [onlyWrong, setOnlyWrong] = useState(false);
  const [copied, setCopied] = useState(false);
  const [finished, setFinished] = useState(false);
  const [sent, setSent] = useState(false);
  const [result, setResult] = useState<{ ok: number; no: number; soat: number; blank: number; total: number } | null>(null);
  const [, tick] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const vals = useRef<Record<string, string>>({});
  const verdicts = useRef<Record<string, Verdict>>({});
  const sec = useRef(0);
  const reported = useRef(false);

  const load = useCallback(() => {
    setError('');
    loadJson<HsgExamData>(`de/${info.id}.json`).then(d => {
      const draft = progress.data.draft[info.id];
      vals.current = { ...(draft?.v || {}) };
      sec.current = draft?.sec || 0;
      setCount(Object.values(vals.current).filter(Boolean).length);
      setData(d);
    }).catch(() => setError('Chưa tải được đề. Em kiểm tra mạng rồi bấm “Tải lại”.'));
  }, [info.id, progress]);
  useEffect(load, [load]);

  const html = useMemo(() => (data ? renderNodes(data.nodes, data.ans) : ''), [data]);
  const heads = useMemo(() => (data ? data.nodes.filter(n => n[0] === 'h').map((n, i) => ({ i, t: stripHtml(String(n[1]).replace(/\{\{q\d+\}\}/g, '')) }))
    .filter(h => /^(section|part|phần|[A-H]\s*[.:]|[IVX]+\s*[.:)]|question|task|bài|câu)/i.test(h.t)) : []), [data]);

  // Điền lại bài làm dở
  useEffect(() => {
    if (!data || !box.current) return;
    for (const [id, v] of Object.entries(vals.current)) paint(id, v);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [html]);

  const paint = (id: string, v: string) => {
    box.current?.querySelectorAll<HTMLElement>(`[data-q="${id}"]`).forEach(el => {
      if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement) el.value = v;
      else { const on = el.dataset.v === v; el.classList.toggle('on', on); el.setAttribute('aria-pressed', String(on)); }
    });
  };

  const saveTimer = useRef<number>();
  const persist = useCallback(() => {
    progress.data.draft[info.id] = { v: vals.current, sec: sec.current };
    progress.save(false);
  }, [info.id, progress]);
  const setVal = (id: string, v: string) => {
    if (done) return;
    vals.current = { ...vals.current, [id]: v };
    setCount(Object.values(vals.current).filter(x => x.trim()).length);
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(persist, 500);
  };
  const doneRef = useRef(false);
  doneRef.current = done;
  useEffect(() => () => {
    window.clearTimeout(saveTimer.current);
    if (!doneRef.current && Object.values(vals.current).some(Boolean)) persist();
  }, [persist]);

  const onClick = (e: React.MouseEvent) => {
    const t = e.target as HTMLElement;
    const self = t.closest<HTMLElement>('[data-self]');
    if (self) {
      const id = self.dataset.id!;
      verdicts.current[id] = self.dataset.self === '1' ? 'ok' : 'no';
      reveal(id); summarize();
      return;
    }
    const b = t.closest<HTMLElement>('button[data-q]');
    if (!b || done) return;
    const id = b.dataset.q!, v = vals.current[id] === b.dataset.v ? '' : b.dataset.v!;
    setVal(id, v); paint(id, v);
  };
  const onInput = (e: React.FormEvent) => {
    const el = e.target as HTMLInputElement;
    if (el.dataset.q) setVal(el.dataset.q, el.value);
  };

  useEffect(() => {
    if (!data || done) return;
    const t = window.setInterval(() => { sec.current += 1; tick(x => x + 1); }, 1000);
    return () => window.clearInterval(t);
  }, [data, done]);

  const limit = info.tm * 60;
  const left = limit - sec.current;

  const reveal = (id: string) => {
    if (!data || !box.current) return;
    const a = data.ans[id], r = verdicts.current[id], u = vals.current[id];
    const fb = box.current.querySelector(`#fb-${id}`);
    box.current.querySelectorAll<HTMLElement>(`[data-q="${id}"]`).forEach(el => {
      if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement) {
        el.disabled = true; el.classList.remove('ok', 'no', 'soat');
        if (r === 'ok' || r === 'no' || r === 'soat') el.classList.add(r);
        else if (r === 'trong') el.classList.add('no');
      } else {
        (el as HTMLButtonElement).disabled = true; el.classList.remove('ok', 'no');
        if (a.a && el.dataset.v === a.a) el.classList.add('ok');
        else if (el.dataset.v === u && r === 'no') el.classList.add('no');
      }
    });
    box.current.querySelector(`#${id}.q`)?.setAttribute('data-r', r === 'ok' ? 'ok' : 'x');
    if (!fb) return;
    fb.className = 'fb ' + r;
    const key = a.a ? esc(show(a.a)) : '';
    fb.innerHTML = r === 'ok' ? (a.t === 'x' && u && u.trim() !== a.a ? ` ✓ Đúng. Đáp án: <b>${key}</b>` : ' ✓ Đúng')
      : r === 'no' ? ` ✗ Đáp án: <b>${key}</b>`
      : r === 'trong' ? ` Em bỏ trống. Đáp án: <b>${key}</b>`
      : r === 'soat' ? ` Đáp án gợi ý: <b>${key}</b>. Em so với câu của mình: <button type="button" data-self="1" data-id="${id}">Em đúng</button><button type="button" data-self="0" data-id="${id}">Em sai</button>`
      : ` Câu này chưa có đáp án máy chấm${data.key ? ', em xem hướng dẫn chấm ở cuối đề' : ', thầy sẽ chấm'}.`;
  };

  const summarize = () => {
    const all = Object.values(verdicts.current);
    const n = (v: Verdict) => all.filter(x => x === v).length;
    const total = all.length - n('chua');
    const r = { ok: n('ok'), no: n('no'), soat: n('soat'), blank: n('trong'), total };
    setResult(r);
    const s = score10(r.ok, r.total), old = progress.data.exams[info.id];
    progress.data.exams[info.id] = {
      best: Math.max(old?.best || 0, s), last: s, times: (old?.times || 0) + (reported.current ? 0 : 1), at: Date.now(), c: r.ok, t: r.total,
    };
    progress.save();
    return r;
  };

  // Đề không có đáp án: không chấm, không tính điểm 0; em chép bài làm gửi thầy
  const graded = data ? Object.values(data.ans).some(a => a.a) : info.c > 0;
  const copyWork = () => {
    if (!data) return;
    const text = `Bài làm Đề ${info.n} lớp ${info.g} – ${info.t}\n` + Object.entries(data.ans).map(([id, a]) => `${a.n}. ${show((vals.current[id] || '').trim()) || '(bỏ trống)'}`).join('\n');
    navigator.clipboard?.writeText(text).then(() => setSent(true)).catch(() => {});
  };

  const submit = () => {
    if (!data) return;
    window.clearTimeout(saveTimer.current);
    setAsking(false);
    if (!graded) { persist(); setFinished(true); setSent(false); return; }
    verdicts.current = {};
    const wrong: Mistake[] = [];
    const stem: Record<string, string> = {};
    data.nodes.forEach(n => { if (n[0] === 'q') stem[n[1]] = n[2] + '<br>' + n[3].map(o => `<b>${o[0]}.</b> ${o[1]}`).join(' &nbsp; '); if (n[0] === 'i') stem[n[1]] = n[2]; });
    for (const [id, a] of Object.entries(data.ans)) {
      const r = grade(a, vals.current[id]);
      verdicts.current[id] = r;
      if (r === 'no' && stem[id]) wrong.push({ id: `${info.id}-${id}`, src: `Đề ${info.n} lớp ${info.g} – ${info.t}`, link: `de-${info.id}`, n: a.n, q: stem[id], u: show(vals.current[id]), a: show(a.a!), at: Date.now() });
    }
    progress.addMistakes(wrong);
    delete progress.data.draft[info.id];
    Object.keys(data.ans).forEach(reveal);
    const r = summarize();
    setDone(true);
    if (!reported.current) {
      reported.current = true;
      onResult({ title: `[Đề HSG ${info.g}] Đề ${info.n} – ${info.t}`, grade: info.g, correct: r.ok, total: r.total, score: score10(r.ok, r.total), seconds: sec.current });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const again = () => {
    vals.current = {}; verdicts.current = {}; sec.current = 0; reported.current = false;
    delete progress.data.draft[info.id]; progress.save(false);
    setFinished(false);
    setDone(false); setResult(null); setCount(0); setOnlyWrong(false);
    box.current?.querySelectorAll<HTMLElement>('[data-q]').forEach(el => {
      (el as HTMLButtonElement).disabled = false; el.classList.remove('on', 'ok', 'no', 'soat');
      if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement) el.value = '';
    });
    box.current?.querySelectorAll('.fb').forEach(el => { el.className = 'fb'; el.innerHTML = ''; });
    box.current?.querySelectorAll('[data-r]').forEach(el => el.removeAttribute('data-r'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const tracks = audio?.files[info.id] || [];
  const canSeeKey = isTeacher || done || !!progress.data.exams[info.id];
  const answered = count, all = data ? Object.keys(data.ans).length : info.q;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-lg font-bold text-[#1d4ed8] min-h-[44px]">
            <ArrowLeft className="w-5 h-5" /> Danh sách đề lớp {info.g}
          </button>
          <h2 className="text-2xl sm:text-3xl font-black leading-snug text-[#10245c]">Đề {info.n}. {info.t}</h2>
          <p className="text-lg text-[#334155] mt-1">{all} câu làm online, thời gian {info.tm} phút{info.nghe ? `, phần nghe ${info.nghe} file` : ', không có file nghe'}{data && !graded ? '. Đề này chưa có đáp án máy chấm.' : ''}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {info.f.de?.map(f => (
            <a key={f.u} href={f.u} download={f.n} className={f.x === 'pdf' ? 'nut-pdf' : 'nut-word'}>
              <Download className="w-5 h-5" /> {f.l} ({f.x === 'pdf' ? 'PDF' : 'Word'})
            </a>
          ))}
          <button type="button" onClick={() => { navigator.clipboard?.writeText(shareLink(`de-${info.id}`)).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1800); }).catch(() => {}); }}
            className="inline-flex items-center gap-1.5 px-4 min-h-[46px] rounded-xl border-2 border-[#c3d3f2] font-bold text-base bg-white text-[#10245c]">
            <Link2 className="w-5 h-5" /> {copied ? 'Đã chép link' : 'Chép link giao bài'}
          </button>
        </div>
      </div>

      {result && (
        <div className="rounded-2xl border border-[#c9d6e4] bg-white p-4 sm:p-5 mb-5" role="status">
          <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
            <div><div className="text-4xl font-extrabold text-[#1d4ed8] tabular-nums">{vn(score10(result.ok, result.total))}<span className="text-lg text-[#52606d]">/10</span></div>
              <div className="text-sm text-[#52606d]">tương đương {vn(Math.round((result.ok / Math.max(1, result.total)) * 200) / 10)}/20</div></div>
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-1 text-sm">
              <div><dt className="text-[#52606d]">Đúng</dt><dd className="font-extrabold text-lg text-[#15803d]">{result.ok}/{result.total}</dd></div>
              <div><dt className="text-[#52606d]">Sai</dt><dd className="font-extrabold text-lg text-[#b91c1c]">{result.no}</dd></div>
              <div><dt className="text-[#52606d]">Bỏ trống</dt><dd className="font-extrabold text-lg">{result.blank}</dd></div>
              <div><dt className="text-[#52606d]">Em tự đối chiếu</dt><dd className="font-extrabold text-lg text-[#92400e]">{result.soat}</dd></div>
            </dl>
          </div>
          {result.soat > 0 && <p className="text-sm mt-3">Còn {result.soat} câu viết dài: em so với đáp án gợi ý rồi bấm “Em đúng” hoặc “Em sai”, điểm sẽ cập nhật. Bài viết đoạn văn, thư do thầy chấm.</p>}
          <div className="flex flex-wrap gap-2 mt-4">
            <button type="button" onClick={() => setOnlyWrong(v => !v)} aria-pressed={onlyWrong} className="px-4 min-h-[44px] rounded-xl bg-[#1d4ed8] text-white font-bold text-sm">{onlyWrong ? 'Xem cả đề' : 'Chỉ xem câu chưa đúng'}</button>
            <button type="button" onClick={again} className="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-xl border border-[#c9d6e4] bg-white font-bold text-sm"><RotateCcw className="w-4 h-4" /> Làm lại từ đầu</button>
            {[...(info.f.da || []), ...(info.f.ln || [])].map(f => <a key={f.u} href={f.u} download={f.n} className={f.x === 'pdf' ? 'nut-pdf' : 'nut-word'}><Download className="w-5 h-5" /> {f.l} ({f.x === 'pdf' ? 'PDF' : 'Word'})</a>)}
          </div>
        </div>
      )}

      {data && info.nghe > 0 && tracks.length === 0 && (
        <p className="mb-3 rounded-xl border-2 border-[#f0c36d] bg-[#fff6e0] px-4 py-2 text-base text-[#7c4a03] font-semibold">File nghe của đề này đang được đưa lên. Em làm trước các phần khác, phần nghe để trống.</p>
      )}

      {data && (
        <div className="sticky top-14 z-20 -mx-2 sm:mx-0 mb-4 rounded-b-xl bg-[#10245c] text-white px-2 sm:px-4 py-2 shadow-lg">
          <div className="flex flex-wrap items-center gap-x-2 sm:gap-x-4 gap-y-2">
            {!done && (
              <button type="button" onClick={() => setTimed(t => !t)} title="Bấm để đổi cách tính giờ" className={`inline-flex items-center gap-1.5 text-base sm:text-lg font-extrabold tabular-nums whitespace-nowrap min-h-[44px] ${timed && left < 600 ? 'text-[#ffb4a9]' : 'text-[#ffd43b]'}`}>
                <Clock className="w-5 h-5" />{timed ? (left >= 0 ? `Còn ${fmtClock(left)}` : `Quá giờ ${fmtClock(-left)}`) : `Đã làm ${fmtClock(sec.current)}`}
              </button>
            )}
            <span className="text-base font-bold inline-flex items-center gap-1.5 whitespace-nowrap"><ListChecks className="w-5 h-5 hidden sm:block" /> {answered}/{all}<span className="hidden sm:inline"> câu</span></span>
            {!done && data.nodes.length > 0 && (
              <button type="button" onClick={() => setAsking(true)} className="ml-auto sm:order-last inline-flex items-center gap-1.5 px-3 sm:px-4 min-h-[46px] rounded-xl bg-[#ffd43b] text-[#10245c] font-extrabold text-base sm:text-lg whitespace-nowrap"><Send className="w-5 h-5 hidden sm:block" /> {graded ? 'Nộp bài' : 'Làm xong'}</button>
            )}
            {heads.length > 2 && (
              <select aria-label="Đi tới phần" className="rounded-lg px-2 min-h-[44px] text-base font-bold bg-white text-[#10245c] w-full sm:w-auto sm:max-w-[260px]" value=""
                onChange={e => box.current?.querySelector(`#h${e.target.value}`)?.scrollIntoView({ behavior: 'smooth' })}>
                <option value="">Đi tới phần…</option>
                {heads.map(h => <option key={h.i} value={h.i}>{h.t.slice(0, 70)}</option>)}
              </select>
            )}
          </div>
          {asking && (
            <div className="mt-2 rounded-xl bg-white text-[#0f172a] p-3 flex flex-wrap items-center gap-3 text-base" role="alertdialog" aria-label="Xác nhận nộp bài">
              <span className="font-bold">{answered < all ? `Em còn ${all - answered} câu chưa làm. ${graded ? 'Nộp bài' : 'Kết thúc'} luôn?` : graded ? 'Em đã làm hết. Nộp bài để xem điểm?' : 'Em đã làm hết. Kết thúc bài?'}</span>
              <button type="button" onClick={submit} className="px-4 min-h-[46px] rounded-xl bg-[#c2410c] text-white font-extrabold">{graded ? 'Nộp bài' : 'Làm xong'}</button>
              <button type="button" onClick={() => setAsking(false)} className="px-4 min-h-[46px] rounded-xl border-2 border-[#c3d3f2] font-bold">Làm tiếp</button>
            </div>
          )}
          {finished && !asking && (
            <div className="mt-2 rounded-xl bg-white text-[#0f172a] p-3 flex flex-wrap items-center gap-3 text-base" role="status">
              <span className="font-bold">Đề này chưa có đáp án máy chấm. Em chép bài làm rồi gửi thầy qua Zalo.</span>
              <button type="button" onClick={copyWork} className="nut-chinh">{sent ? 'Đã chép, dán vào Zalo' : 'Chép bài làm'}</button>
              <a href={ZALO} target="_blank" rel="noreferrer" className="nut-chinh">Mở Zalo thầy</a>
              <button type="button" onClick={() => setFinished(false)} className="px-4 min-h-[46px] rounded-xl border-2 border-[#c3d3f2] font-bold">Đóng</button>
            </div>
          )}
          {info.nghe > 0 && tracks.length > 0 && (
            <div className="mt-2 flex gap-3 overflow-x-auto">
              {tracks.map((f, i) => (
                <label key={f} className="flex items-center gap-2 text-base font-bold shrink-0"><Headphones className="w-5 h-5 text-[#ffd43b]" />{tracks.length > 1 ? `Nghe ${i + 1}` : 'Bài nghe'}
                  <audio controls preload="none" onTimeUpdate={e => { const s = Math.floor(e.currentTarget.currentTime); if (s % 20 === 0) window.dispatchEvent(new Event('touchmove')); }} src={audio!.base + f} className="h-10 max-w-[260px]" /></label>
              ))}
            </div>
          )}
        </div>
      )}

      {error && <div className="rounded-xl border border-[#b91c1c] bg-white p-4 font-semibold">{error} <button type="button" onClick={load} className="ml-2 px-4 min-h-[44px] rounded-xl bg-[#1d4ed8] text-white font-bold">Tải lại</button></div>}
      {!data && !error && <p className="py-10 text-center text-[#52606d]">Đang mở đề…</p>}

      {data && (
        <div className={data.pages ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-6' : ''}>
          {data.pages && (
            <div className="hsgx">
              <p className="text-sm text-[#52606d]">Đề gốc là bản PDF. Em đọc đề ở đây và trả lời vào phiếu {`(bên phải; trên điện thoại phiếu nằm dưới đề)`}.</p>
              {data.pages.map((p, i) => <img key={p} src={p} alt={`Trang ${i + 1} của đề`} loading={i ? 'lazy' : 'eager'} className="page" />)}
            </div>
          )}
          <div className={data.pages ? 'lg:sticky lg:top-24 lg:max-h-[calc(100vh-110px)] lg:overflow-y-auto' : '-mx-2 sm:mx-auto rounded-2xl bg-white border border-[#cddcf6] p-3 sm:p-7 max-w-[940px]'}>
            {data.nodes.length > 0
              ? <ExamBody html={html} refBox={box} onClick={onClick} onInput={onInput} onlyWrong={onlyWrong} />
              : <p className="rounded-xl bg-white border border-[#dbe4ee] p-4">Bản gốc của đề này không có đáp án nên chưa chấm online được. Em làm vào phiếu trả lời giấy và nộp cho thầy.</p>}
          </div>
        </div>
      )}

      {data && canSeeKey && (data.key || data.tape) && (
        <div className="max-w-[940px] mx-auto mt-6 space-y-3">
          {data.key && <Fold title="Hướng dẫn chấm và đáp án đầy đủ" html={data.key} />}
          {data.tape && <Fold title="Lời nghe (tapescript)" html={data.tape} />}
        </div>
      )}
      {done && (
        <p className="max-w-[940px] mx-auto mt-6 text-base text-[#334155]"><CheckCircle2 className="inline w-4 h-4 mr-1 text-[#15803d]" />Câu sai đã được ghi vào Sổ lỗi sai. Thấy đáp án nào chưa đúng, em <a className="font-bold text-[#1d4ed8] underline" href={ZALO} target="_blank" rel="noreferrer">báo thầy qua Zalo</a>, ghi rõ “Đề {info.n} lớp {info.g}, câu …”.</p>
      )}
    </div>
  );
};

/** Nội dung đề chỉ dựng một lần; lựa chọn của học sinh được tô trực tiếp nên đề dài vẫn mượt */
const ExamBody = React.memo<{ html: string; refBox: React.RefObject<HTMLDivElement>; onlyWrong: boolean; onClick: (e: React.MouseEvent) => void; onInput: (e: React.FormEvent) => void }>(
  ({ html, refBox, onClick, onInput, onlyWrong }) => {
    const inner = useMemo(() => ({ __html: html }), [html]);
    return <div className={onlyWrong ? 'only-wrong hsgx' : 'hsgx'} onClick={onClick} onInput={onInput}><div ref={refBox} dangerouslySetInnerHTML={inner} /></div>;
  });

export const Fold: React.FC<{ title: string; html: string }> = ({ title, html }) => (
  <details className="rounded-2xl bg-white border border-[#dbe4ee]">
    <summary className="cursor-pointer px-4 sm:px-6 py-3.5 text-lg font-extrabold text-[#10245c]">{title}</summary>
    <div className="hsgx px-4 sm:px-6 pb-5 [&_table]:block [&_table]:overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} />
  </details>
);
