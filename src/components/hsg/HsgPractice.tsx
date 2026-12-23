import { PhongLamBai } from '../PhongLamBai';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { grade, HsgItem, HsgProgress, HsgUnitData, loadJson, score10, vn } from './hsgCore';
import type { HsgResult } from './HsgExamPlayer';
import './hsg.css';

const PER = 10;

interface Props {
  file: string;            // vd: ngu-phap/01.json
  unitId: string;          // vd: np-01
  unitTitle: string;
  setIndex: number;
  progress: HsgProgress;
  onBack: () => void;
  onResult: (r: HsgResult) => void;
}

/** Làm bài theo nhóm 10 câu: chọn xong biết đúng/sai và đọc lời giải ngay */
export const HsgPractice: React.FC<Props> = ({ file, unitId, unitTitle, setIndex, progress, onBack, onResult }) => {
  const [data, setData] = useState<HsgUnitData | null>(null);
  const [error, setError] = useState(false);
  const [page, setPage] = useState(0);
  const [, force] = useState(0);
  const top = useRef<HTMLDivElement>(null);
  const started = useRef(Date.now());
  const pid = `${unitId}-${setIndex}`;

  const load = () => { setError(false); loadJson<HsgUnitData>(file).then(setData).catch(() => setError(true)); };
  useEffect(load, [file]);

  const set = data?.sets[setIndex];
  const items = useMemo(() => set?.items || [], [set]);
  const st = (progress.data.sets[pid] ||= { d: {} });
  const pages = Math.ceil(items.length / PER);

  useEffect(() => {
    if (!items.length) return;
    const first = items.findIndex((_, i) => !st.d[i]);
    setPage(first < 0 ? 0 : Math.floor(first / PER));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  const graded = items.filter(i => i.a).length;
  const vals = Object.entries(st.d);
  const ok = vals.filter(([, v]) => v[1] === 1).length;
  const answered = vals.filter(([k]) => items[+k]?.a).length;

  const answer = (i: number, u: string, self?: 0 | 1) => {
    const it = items[i];
    const r = self !== undefined ? (self ? 'ok' : 'no') : grade({ t: it.o ? 'mc' : 'x', a: it.a }, u);
    if (r === 'trong') return;
    st.d[i] = [u, r === 'ok' ? 1 : r === 'no' ? 0 : 2];
    if (r === 'no') {
      progress.addMistakes([{
        id: `${pid}-${i}`, src: `${unitTitle} – ${set!.title}`, link: `${unitId}~${setIndex}`, n: it.n,
        q: it.q + (it.o && it.o.some(o => o[1]) ? '<br>' + it.o.map(o => `<b>${o[0]}.</b> ${o[1]}`).join(' &nbsp; ') : ''), u, a: it.a!, e: it.e, at: Date.now(),
      }]);
    }
    const all = Object.entries(st.d).filter(([k]) => items[+k]?.a);
    if (graded && all.length === graded && !st.done && all.every(([, v]) => v[1] !== 2)) {
      st.done = Date.now();
      const c = all.filter(([, v]) => v[1] === 1).length;
      onResult({ title: `[${unitTitle}] ${set!.title}`.slice(0, 140), grade: 9, correct: c, total: graded, score: score10(c, graded), seconds: Math.round((Date.now() - started.current) / 1000) });
    }
    progress.save();
    force(x => x + 1);
  };
  const go = (p: number) => { setPage(p); };
  const reset = () => { progress.data.sets[pid] = { d: {} }; progress.save(); started.current = Date.now(); go(0); force(x => x + 1); };

  return (
    <PhongLamBai mo ten={set?.title || unitTitle} daLam={graded > 0 ? [answered, graded] : undefined} onThoat={onBack} dau={page}>
    <div ref={top} className="max-w-[860px] mx-auto">
      <button type="button" onClick={onBack} className="an-lam-bai inline-flex items-center gap-1.5 text-lg font-bold text-[#1d4ed8] min-h-[44px]"><ArrowLeft className="w-5 h-5" /> {unitTitle}</button>
      {error && <div className="rounded-xl border border-[#b91c1c] bg-white p-4 font-semibold">Chưa tải được bài. <button type="button" onClick={load} className="ml-2 px-4 min-h-[44px] rounded-xl bg-[#1d4ed8] text-white font-bold">Tải lại</button></div>}
      {!data && !error && <p className="py-10 text-center text-[#52606d]">Đang mở bài…</p>}
      {set && (
        <>
          <h2 className="text-2xl sm:text-3xl font-black leading-snug text-[#10245c]">{set.title}</h2>
          {set.intro && <div className="hsgx mt-2 [&_table]:block [&_table]:overflow-x-auto" dangerouslySetInnerHTML={{ __html: set.intro }} />}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 my-4 text-sm">
            {graded > 0
              ? <span className="font-bold tabular-nums">Đã làm {answered}/{graded} câu, đúng {ok}{answered > 0 && ` (${vn(score10(ok, answered))} điểm)`}</span>
              : <span className="text-[#92400e] font-semibold">Bản gốc của bài này không kèm đáp án. Em làm rồi đưa thầy chữa; câu trả lời vẫn được lưu lại.</span>}
            {vals.length > 0 && <button type="button" onClick={reset} className="inline-flex items-center gap-1.5 font-bold text-[#1d4ed8] min-h-[40px]"><RotateCcw className="w-4 h-4" /> Làm lại từ đầu</button>}
          </div>
          <div className="space-y-4">
            {items.slice(page * PER, page * PER + PER).map((it, k) => <Item key={`${pid}-${page * PER + k}`} it={it} saved={st.d[page * PER + k]} onAnswer={(u, s) => answer(page * PER + k, u, s)} />)}
          </div>
          <nav className="flex flex-wrap items-center justify-center gap-1.5 mt-6" aria-label="Chuyển nhóm câu">
            <button type="button" disabled={!page} onClick={() => go(page - 1)} className="px-3 min-h-[44px] rounded-xl border border-[#c9d6e4] bg-white font-bold disabled:opacity-40 inline-flex items-center gap-1"><ChevronLeft className="w-4 h-4" /> Trước</button>
            {pages > 1 && <select aria-label="Chọn nhóm câu" value={page} onChange={e => go(+e.target.value)} className="min-h-[44px] rounded-xl border border-[#c9d6e4] bg-white px-3 font-bold tabular-nums">
              {Array.from({ length: pages }, (_, p) => <option key={p} value={p}>Câu {items[p * PER].n}–{items[Math.min(items.length, p * PER + PER) - 1].n}</option>)}
            </select>}
            <button type="button" disabled={page >= pages - 1} onClick={() => go(page + 1)} className="px-4 min-h-[44px] rounded-xl bg-[#1d4ed8] text-white font-bold disabled:opacity-40 inline-flex items-center gap-1">Tiếp <ChevronRight className="w-4 h-4" /></button>
          </nav>
        </>
      )}
    </div>
    </PhongLamBai>
  );
};

export const Item: React.FC<{ it: HsgItem; saved?: [string, 0 | 1 | 2]; onAnswer: (u: string, self?: 0 | 1) => void }> = ({ it, saved, onAnswer }) => {
  const [text, setText] = useState(saved?.[0] || '');
  useEffect(() => setText(saved?.[0] || ''), [saved]);
  const lock = !!saved && !!it.a;
  const max = it.o ? Math.max(...it.o.map(o => o[1].replace(/<[^>]+>/g, '').length)) : 0;
  const cols = it.o && it.o.length >= 3 && max <= 16 ? 'c4' : max <= 44 ? 'c2' : '';
  return (
    <div>
      {it.h && <div className="hsgx font-bold mt-6 mb-2" dangerouslySetInnerHTML={{ __html: it.h }} />}
      <div className="hsgx rounded-2xl bg-white border-2 border-[#dbe6fa] p-4 sm:p-5">
        <div className="qs flex gap-1"><span className="qn">{it.n}</span><div className="min-w-0" dangerouslySetInnerHTML={{ __html: it.q }} /></div>
        {it.o ? (
          <div className={`ops ${cols}`}>
            {it.o.map(([L, t]) => {
              const on = saved?.[0] === L;
              const c = lock ? (L === it.a ? 'ok' : on ? 'no' : '') : on ? 'on' : '';
              return <button key={L} type="button" disabled={lock} aria-pressed={on} onClick={() => onAnswer(L)} className={`op ${c}`}><b className="L">{L}</b><span dangerouslySetInnerHTML={{ __html: t }} /></button>;
            })}
          </div>
        ) : (
          <form className="flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); if (text.trim()) onAnswer(text); }}>
            <input className={`in w flex-1 ${lock ? ['no', 'ok', 'soat'][saved![1]] : ''}`} style={{ minWidth: 200 }} value={text} disabled={lock} onChange={e => setText(e.target.value)} aria-label={`Câu ${it.n}`} autoComplete="off" autoCapitalize="off" spellCheck={false} />
            {!lock && <button type="submit" className="px-4 min-h-[44px] rounded-xl bg-[#1d4ed8] text-white font-bold">{it.a ? 'Kiểm tra' : 'Lưu'}</button>}
          </form>
        )}
        {lock && (
          <div className="mt-2.5">
            <div className={`fb ${['no', 'ok', 'soat'][saved![1]]}`}>
              {saved![1] === 1 ? <>✓ Đúng{!it.o && <>. Đáp án: <b>{it.a}</b></>}</> : saved![1] === 0 ? <>✗ Chưa đúng. Đáp án: <b>{it.a}</b></>
                : <>Đáp án gợi ý: <b>{it.a}</b>. Em so với câu của mình: <button type="button" onClick={() => onAnswer(text, 1)}>Em đúng</button><button type="button" onClick={() => onAnswer(text, 0)}>Em sai</button></>}
            </div>
            {it.e && <details className="mt-1.5" open={saved![1] !== 1}><summary className="cursor-pointer font-bold text-[#1d4ed8] py-1">Lời giải</summary><div className="mt-1 text-[.95em]" dangerouslySetInnerHTML={{ __html: it.e }} /></details>}
          </div>
        )}
        {saved && !it.a && it.e && <details className="mt-2"><summary className="cursor-pointer font-bold text-[#1d4ed8] py-1">Xem lời giải để tự đối chiếu</summary><div className="mt-1 text-[.95em]" dangerouslySetInnerHTML={{ __html: it.e }} /></details>}
      </div>
    </div>
  );
};
