import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Download, FileText, Headphones, Search, Trash2 } from 'lucide-react';
import {
  HsgAudio, HsgExamInfo, HsgFile, HsgIndex, HsgProgress, HsgUnit, HsgUnitData, loadJson, vn,
} from './hsgCore';
import { HsgExamPlayer, HsgResult } from './HsgExamPlayer';
import { HsgPractice } from './HsgPractice';
import { StudyArcade } from './StudyArcade';
import { hsgProgressService } from '../../services/hsgProgressService';
import { studentGradebookService } from '../../services/studentGradebookService';
import './hsg.css';

/**
 * KHU ÔN THI HSG TIẾNG ANH 8–9 (22/12/2026)
 * Lộ trình 20 tuần, đề cương, chuyên đề, word form, 94 đề làm online, sổ lỗi sai và tải Word đúng mẫu gốc.
 */
export interface HsgStudyHubProps {
  studentId?: string;
  isTeacher?: boolean;
  defaultGrade?: number;
  onRecordHsgSubmission?: (d: { testType: 'hsg_practice' | 'hsg_exam'; testTitle: string; grade: number; correctCount: number; totalQuestions: number; score: number; timeSpentSeconds: number }) => void;
  onPracticeReward?: (title: string, points: number) => void;
  /** Phân hệ cũ (lớp 6–7, viết luận, tạo đề) – vẫn giữ, mở bằng một nút */
  legacy?: React.ReactNode;
}

type Tab = 'dau-truong' | 'lo-trinh' | 'de-cuong' | 'chuyen-de' | 'word-form' | 'de-8' | 'de-9' | 'so-loi' | 'tai-ve';
const TABS: [Tab, string][] = [
  ['lo-trinh', 'Lộ trình 20 tuần'], ['de-cuong', 'Đề cương'], ['chuyen-de', 'Chuyên đề'], ['word-form', 'Word form'], ['dau-truong', 'Đấu trường'],
  ['de-8', 'Đề HSG 8'], ['de-9', 'Đề HSG 9'], ['so-loi', 'Sổ lỗi sai'], ['tai-ve', 'Tải Word'],
];
const LV: Record<HsgExamInfo['lv'], string> = { truong: 'Cấp trường', huyen: 'Cấp huyện, thành phố', tinh: 'Cấp tỉnh', luyen: 'Đề luyện' };

const readBai = () => { try { return new URLSearchParams(window.location.search).get('bai') || ''; } catch { return ''; } };
const writeBai = (v: string) => {
  try {
    const p = new URLSearchParams(window.location.search);
    if (p.get('tab') !== 'hsg') p.set('tab', 'hsg');
    if (v) p.set('bai', v); else p.delete('bai');
    window.history.replaceState(null, '', `${window.location.pathname}?${p.toString()}`);
  } catch { /* bỏ qua */ }
};
const tabOf = (bai: string): Tab => {
  if (TABS.some(t => t[0] === bai)) return bai as Tab;
  if (bai.startsWith('de-8-')) return 'de-8';
  if (bai.startsWith('de-9-')) return 'de-9';
  if (bai.startsWith('wf-')) return 'word-form';
  if (bai.startsWith('cd-') || bai.startsWith('np-')) return 'chuyen-de';
  return 'lo-trinh';
};
const DIR = { cd: 'chuyen-de', np: 'ngu-phap', wf: 'word-form' } as const;
type Kind = keyof typeof DIR;

const FileLink: React.FC<{ f: HsgFile; full?: boolean }> = ({ f, full }) => (
  <a href={f.u} download={f.n} className={`inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl border border-[#c9d6e4] bg-white font-bold text-sm text-[#0f4c81] hover:border-[#0f4c81] ${full ? 'w-full justify-between' : ''}`}>
    <span className="inline-flex items-center gap-1.5"><Download className="w-4 h-4 shrink-0" />{f.l}</span>
    <span className="text-[#52606d] font-medium">{f.x === 'pdf' ? 'PDF' : 'Word'}{full ? `, ${f.k > 1000 ? vn(Math.round(f.k / 100) / 10) + ' MB' : f.k + ' KB'}` : ''}</span>
  </a>
);

const Bar: React.FC<{ v: number; max: number }> = ({ v, max }) => (
  <span className="block h-1.5 rounded-full bg-[#dbe4ee] overflow-hidden" aria-hidden="true"><span className="block h-full bg-[#15803d]" style={{ width: `${max ? Math.min(100, (v / max) * 100) : 0}%` }} /></span>
);

export const HsgStudyHub: React.FC<HsgStudyHubProps> = ({ studentId, isTeacher = false, onRecordHsgSubmission, onPracticeReward, legacy }) => {
  const [index, setIndex] = useState<HsgIndex | null>(null);
  const [audio, setAudio] = useState<HsgAudio | null>(null);
  const [error, setError] = useState(false);
  const [bai, setBai] = useState(readBai);
  const [old, setOld] = useState(false);
  const [, bump] = useState(0);
  const progress = useMemo(() => new HsgProgress(studentId), [studentId]);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => progress.subscribe(() => bump(x => x + 1)), [progress]);
  const load = useCallback(() => {
    setError(false);
    loadJson<HsgIndex>('index.json').then(setIndex).catch(() => setError(true));
    loadJson<HsgAudio>('audio.json').then(setAudio).catch(() => setAudio(null));
  }, []);
  useEffect(load, [load]);

  const open = useCallback((v: string) => {
    setBai(v); writeBai(v);
    window.setTimeout(() => root.current?.scrollIntoView({ block: 'start' }), 0);
  }, []);

  const record = useCallback((type: 'hsg_practice' | 'hsg_exam') => (r: HsgResult) => {
    if (studentId) {
      const snap = type === 'hsg_exam'
        ? hsgProgressService.recordExamAttempt({ studentId, examId: r.title.slice(0, 60), examCode: /\] Đề (\d+)/.test(r.title) ? `HSG${r.grade}-${/\] Đề (\d+)/.exec(r.title)![1]}` : r.title.slice(0, 24), title: r.title, grade: r.grade, score10: r.score, score20: r.score * 2, correct: r.correct, total: r.total, timeSpentSeconds: r.seconds }).snapshot
        : hsgProgressService.recordEntrySession({ studentId, module: 'hsg_practice', detail: `${r.title}: ${r.correct}/${r.total}`, durationDeltaSeconds: r.seconds });
      studentGradebookService.syncHsgProgressSnapshot(studentId, snap);
    }
    onRecordHsgSubmission?.({ testType: type, testTitle: r.title, grade: r.grade, correctCount: r.correct, totalQuestions: r.total, score: r.score, timeSpentSeconds: Math.max(30, r.seconds) });
    if (r.score >= 5) onPracticeReward?.(r.title, Math.max(5, Math.round(r.score * (type === 'hsg_exam' ? 3 : 2))));
  }, [onRecordHsgSubmission, onPracticeReward, studentId]);

  // Lấy tiến độ đã lưu trên máy chủ về máy này trước khi ghi thêm
  useEffect(() => {
    const stu = studentId ? studentGradebookService.getStudents().find(s => s.id === studentId) : undefined;
    if (!stu || (!stu.hsgTopicProgress && !stu.hsgExamAttempts && !stu.activityTimeline)) return;
    hsgProgressService.saveSnapshot(hsgProgressService.mergeSnapshots(hsgProgressService.loadSnapshot(studentId), { topics: stu.hsgTopicProgress, exams: stu.hsgExamAttempts, sessions: stu.activityTimeline, lastEnteredAt: stu.lastEnteredAt }));
  }, [studentId]);

  // Ghi thời gian học từng chuyên đề để thầy theo dõi (chỉ tính khi trang đang mở và em còn thao tác)
  useEffect(() => {
    const m = /^(cd|np|wf)-(\d\d)/.exec(bai);
    const u = m && index?.[m[1] as Kind].find(x => x.id === m[2]);
    if (!studentId || !m || !u) return;
    let last = Date.now();
    const touch = () => { last = Date.now(); };
    const ev = ['pointerdown', 'pointermove', 'keydown', 'scroll'];
    ev.forEach(e => window.addEventListener(e, touch, { passive: true }));
    const t = window.setInterval(() => {
      if (document.hidden || Date.now() - last > 60000) return;
      const snap = hsgProgressService.addTopicStudyTime({ studentId, topicId: `${m[1]}-${m[2]}`, topicTitle: unitName(m[1] as Kind, u), grade: 9, deltaSeconds: 30, markStudiedIfAboveSeconds: 120 });
      studentGradebookService.syncHsgProgressSnapshot(studentId, snap);
    }, 30000);
    return () => { window.clearInterval(t); ev.forEach(e => window.removeEventListener(e, touch)); };
  }, [bai.split('~')[0], index, studentId]);

  if (old && legacy) {
    return (
      <div>
        <button type="button" onClick={() => setOld(false)} className="mb-3 inline-flex items-center gap-2 px-4 min-h-[44px] rounded-xl bg-white text-[#0f4c81] font-extrabold text-sm"><ArrowLeft className="w-4 h-4" /> Về bộ ôn thi HSG 8–9</button>
        {legacy}
      </div>
    );
  }

  const tab = tabOf(bai);
  const [unitKey, setNo] = bai.split('~');
  const kind = unitKey.slice(0, 2) as Kind;
  const unit = index && /^(cd|np|wf)-\d\d$/.test(unitKey) ? index[kind].find(u => u.id === unitKey.slice(3)) : undefined;
  const exam = index && /^de-\d-\d\d$/.test(bai) ? index.exams.find(e => `de-${e.id}` === bai) : undefined;

  let body: React.ReactNode = null;
  if (index) {
    if (exam) body = <HsgExamPlayer key={exam.id} info={exam} audio={audio} progress={progress} isTeacher={isTeacher} onBack={() => open(`de-${exam.g}`)} onResult={record('hsg_exam')} />;
    else if (unit && setNo !== undefined && unit.s[+setNo]) {
      body = <HsgPractice key={bai} file={`${DIR[kind]}/${unit.id}.json`} unitId={unitKey} unitTitle={unitName(kind, unit)} setIndex={+setNo} progress={progress} onBack={() => open(unitKey)} onResult={record('hsg_practice')} />;
    } else if (unit) body = <UnitView kind={kind} unit={unit} progress={progress} isTeacher={isTeacher} open={open} />;
    else if (tab === 'lo-trinh') body = <Plan index={index} progress={progress} open={open} />;
    else if (tab === 'de-cuong') body = <Outline files={index.decuong} />;
    else if (tab === 'chuyen-de') body = <Units index={index} progress={progress} open={open} />;
    else if (tab === 'word-form') body = <UnitList title="Word form" note="Ba bộ từ dễ đến khó. Gõ dạng đúng của từ in hoa, bấm Enter để kiểm tra." kind="wf" units={index.wf} progress={progress} open={open} />;
    else if (tab === 'de-8' || tab === 'de-9') body = <Exams key={tab} grade={tab === 'de-8' ? 8 : 9} list={index.exams} audio={audio} progress={progress} open={open} />;
    else if (tab === 'dau-truong') body = <StudyArcade mode="hsg" studentId={studentId} progress={progress} onResult={record('hsg_practice')} />;
    else if (tab === 'so-loi') body = <Mistakes progress={progress} open={open} />;
    else body = <Files index={index} isTeacher={isTeacher} />;
  }

  return (
    <div ref={root} className="rounded-2xl bg-[#f6f8fb] text-[#14202e] scroll-mt-2">
      <header className="rounded-t-2xl bg-[#0f4c81] text-white px-4 sm:px-6 pt-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold leading-tight">Ôn thi HSG Tiếng Anh 8–9</h1>
            <p className="text-sm text-[#d6e6f5] mt-1">Thầy giáo Đinh Thành biên soạn. Làm bài trên web hoặc tải file Word đúng mẫu để in.</p>
          </div>
          {legacy && <button type="button" onClick={() => setOld(true)} className="text-sm font-bold underline underline-offset-4 min-h-[44px]">HSG lớp 6–7, viết luận và tạo đề</button>}
        </div>
        <nav className="flex gap-1 mt-4 -mx-4 sm:-mx-6 px-4 sm:px-6 overflow-x-auto no-scrollbar" aria-label="Các phần của bộ ôn thi HSG">
          {TABS.map(([id, label]) => (
            <button key={id} type="button" onClick={() => open(id)} aria-current={tab === id ? 'page' : undefined}
              className={`shrink-0 px-3.5 min-h-[46px] rounded-t-xl font-bold text-sm sm:text-[15px] ${tab === id ? 'bg-[#f6f8fb] text-[#0f4c81]' : 'text-white hover:bg-white/10'}`}>
              {label}{id === 'so-loi' && progress.data.err.length > 0 ? ` (${progress.data.err.length})` : ''}
            </button>
          ))}
        </nav>
      </header>
      <div className="px-4 sm:px-6 py-5 sm:py-7">
        {error && <div className="rounded-xl border border-[#b91c1c] bg-white p-4 font-semibold">Chưa tải được danh mục ôn thi. <button type="button" onClick={load} className="ml-2 px-4 min-h-[44px] rounded-xl bg-[#0f4c81] text-white font-bold">Tải lại</button></div>}
        {!index && !error && <p className="py-12 text-center text-[#52606d]">Đang mở bộ ôn thi…</p>}
        {body}
      </div>
    </div>
  );
};

const unitName = (k: Kind, u: HsgUnit) => (k === 'cd' ? `Chuyên đề ${+u.id}: ${u.t}` : k === 'np' ? `Trắc nghiệm ${+u.id}: ${u.t}` : `Word form ${+u.id}: ${u.t}`);
const unitTotals = (k: Kind, u: HsgUnit, p: HsgProgress) => {
  let done = 0, total = 0;
  u.s.forEach((s, i) => { total += s[1]; done += p.setScore(`${k}-${u.id}-${i}`).done; });
  return { done, total };
};

/* ---------- Lộ trình ---------- */
const Plan: React.FC<{ index: HsgIndex; progress: HsgProgress; open: (v: string) => void }> = ({ index, progress, open }) => {
  const units = (id: string) => index[id.slice(0, 2) as Kind].find(u => u.id === id.slice(3))!;
  const weekDone = (w: HsgIndex['plan'][number]) => w.de.length > 0 && w.de.every(d => progress.data.exams[d]);
  const next = index.plan.find(w => !weekDone(w))?.w;
  const doneCount = index.plan.filter(weekDone).length;
  return (
    <section>
      <div className="max-w-[70ch]">
        <h2 className="text-lg font-extrabold">Mỗi tuần học một phần, làm hai đề</h2>
        <p className="mt-1">Đọc lý thuyết, làm bài tập, rồi làm đề có bấm giờ. Tuần được đánh dấu xong khi em nộp đủ các đề của tuần đó.</p>
        <p className="mt-2 font-bold">{doneCount}/20 tuần đã xong</p><Bar v={doneCount} max={20} />
      </div>
      <ol className="mt-5 divide-y divide-[#dbe4ee] border-y border-[#dbe4ee]">
        {index.plan.map(w => {
          const ok = weekDone(w), now = w.w === next;
          return (
            <li key={w.w} className={`grid sm:grid-cols-[92px_minmax(0,1fr)] gap-x-4 gap-y-1 py-4 ${now ? 'bg-white -mx-4 sm:-mx-6 px-4 sm:px-6' : ''}`}>
              <div className="font-extrabold text-[#0f4c81] flex sm:block items-center gap-2">Tuần {w.w}
                {ok ? <span className="text-sm text-[#15803d] flex items-center gap-1"><Check className="w-4 h-4" /> Xong</span> : now ? <span className="block text-sm text-[#c2410c]">Học tiếp</span> : null}</div>
              <div>
                <p className="font-semibold">{w.t}</p>
                <div className="flex flex-wrap gap-2 mt-2">
                  {w.bt.map(b => { const u = units(b), k = b.slice(0, 2) as Kind; return <button key={b} type="button" onClick={() => open(b)} className="px-3 min-h-[44px] rounded-xl border border-[#c9d6e4] bg-white text-sm font-semibold text-left hover:border-[#0f4c81]">{k === 'np' ? `Trắc nghiệm: ${u.t}` : k === 'wf' ? `Word form ${+u.id}` : u.t}</button>; })}
                  {w.de.map(d => { const e = progress.data.exams[d]; return <button key={d} type="button" onClick={() => open(`de-${d}`)} className={`px-3 min-h-[44px] rounded-xl text-sm font-extrabold ${e ? 'border border-[#15803d] text-[#15803d] bg-white' : 'bg-[#0f4c81] text-white'}`}>Đề {+d.slice(2)} lớp {d[0]}{e ? `: ${vn(e.best)}` : ''}</button>; })}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
};

/* ---------- Đề cương ---------- */
const Outline: React.FC<{ files: HsgFile[] }> = ({ files }) => {
  const [d, setD] = useState<{ toc: [string, string, number][]; html: string } | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => { loadJson<{ toc: [string, string, number][]; html: string }>('de-cuong.json').then(setD).catch(() => setErr(true)); }, []);
  if (err) return <p>Chưa tải được đề cương. Em mở lại trang hoặc tải file Word: {files.map(f => <FileLink key={f.u} f={f} />)}</p>;
  if (!d) return <p className="py-10 text-center text-[#52606d]">Đang mở đề cương…</p>;
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <section className="lg:grid lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-8">
      <div className="mb-5 lg:mb-0">
        <div className="lg:sticky lg:top-4">
          {files.map(f => <FileLink key={f.u} f={f} full />)}
          <select aria-label="Đi tới mục" className="lg:hidden mt-3 w-full min-h-[44px] rounded-xl border border-[#c9d6e4] bg-white px-3 font-semibold" value="" onChange={e => go(e.target.value)}>
            <option value="">Đi tới mục…</option>{d.toc.map(t => <option key={t[0]} value={t[0]}>{t[2] === 2 ? '– ' : ''}{t[1]}</option>)}
          </select>
          <ul className="hidden lg:block mt-4 text-sm max-h-[70vh] overflow-y-auto">
            {d.toc.map(t => <li key={t[0]}><button type="button" onClick={() => go(t[0])} className={`text-left w-full py-1.5 hover:text-[#0f4c81] hover:underline ${t[2] === 1 ? 'font-extrabold mt-2' : 'pl-3'}`}>{t[1]}</button></li>)}
          </ul>
        </div>
      </div>
      <article className="hsgx bg-white rounded-2xl border border-[#dbe4ee] p-4 sm:p-7 [&_table]:block [&_table]:overflow-x-auto" dangerouslySetInnerHTML={{ __html: d.html }} />
    </section>
  );
};

/* ---------- Chuyên đề ---------- */
const Units: React.FC<{ index: HsgIndex; progress: HsgProgress; open: (v: string) => void }> = p => (
  <div className="grid lg:grid-cols-2 gap-x-10 gap-y-9">
    <UnitList title="Lý thuyết và bài tập" note="24 chuyên đề ngữ pháp, có lý thuyết và bài tập từng dạng." kind="cd" units={p.index.cd} progress={p.progress} open={p.open} />
    <UnitList title="Trắc nghiệm theo chủ điểm" note="15 chủ điểm, câu nào cũng có đáp án và lời giải." kind="np" units={p.index.np} progress={p.progress} open={p.open} />
  </div>
);
const UnitList: React.FC<{ title: string; note: string; kind: Kind; units: HsgUnit[]; progress: HsgProgress; open: (v: string) => void }> = ({ title, note, kind, units, progress, open }) => (
  <section>
    <h2 className="text-lg font-extrabold">{title}</h2>
    <p className="text-sm text-[#52606d] mt-0.5 mb-3">{note}</p>
    <ul className="divide-y divide-[#dbe4ee] border-y border-[#dbe4ee]">
      {units.map(u => {
        const t = unitTotals(kind, u, progress), key = u.s.some(s => s[2] > 0);
        return (
          <li key={u.id}>
            <button type="button" onClick={() => open(`${kind}-${u.id}`)} className="w-full text-left py-3 grid grid-cols-[34px_minmax(0,1fr)_auto] items-center gap-3 hover:bg-white rounded-lg px-1">
              <span className="font-extrabold text-[#0f4c81] tabular-nums">{+u.id}</span>
              <span className="min-w-0"><span className="block font-bold">{u.t}</span>{t.done > 0 && <span className="block mt-1.5 max-w-[220px]"><Bar v={t.done} max={t.total} /></span>}{!key && <span className="block text-sm text-[#92400e]">Bản gốc không kèm đáp án</span>}</span>
              <span className="text-sm text-[#52606d] tabular-nums whitespace-nowrap">{t.done > 0 ? `${t.done}/` : ''}{t.total} câu</span>
            </button>
          </li>
        );
      })}
    </ul>
  </section>
);

const UnitView: React.FC<{ kind: Kind; unit: HsgUnit; progress: HsgProgress; isTeacher: boolean; open: (v: string) => void }> = ({ kind, unit, progress, isTeacher, open }) => {
  const [d, setD] = useState<HsgUnitData | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => { if (kind === 'cd') loadJson<HsgUnitData>(`chuyen-de/${unit.id}.json`).then(setD).catch(() => setErr(true)); }, [kind, unit.id]);
  const files = unit.f.filter(f => !f.gv || isTeacher);
  return (
    <section>
      <button type="button" onClick={() => open(kind === 'wf' ? 'word-form' : 'chuyen-de')} className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0f4c81] min-h-[44px]"><ArrowLeft className="w-4 h-4" /> {kind === 'wf' ? 'Word form' : 'Tất cả chuyên đề'}</button>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="text-xl sm:text-2xl font-extrabold">{unitName(kind, unit)}</h2>
        <div className="flex flex-wrap gap-2">{files.map(f => <FileLink key={f.u} f={f} />)}</div>
      </div>
      <h3 className="font-extrabold mt-5 mb-2">Bài tập</h3>
      <ul className={`grid gap-2 ${unit.s.length > 12 ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5' : 'sm:grid-cols-2'}`}>
        {unit.s.map((s, i) => {
          const p = progress.setScore(`${kind}-${unit.id}-${i}`);
          return (
            <li key={i}><button type="button" onClick={() => open(`${kind}-${unit.id}~${i}`)} className="w-full h-full text-left rounded-xl border border-[#dbe4ee] bg-white px-4 py-3 hover:border-[#0f4c81]">
              <span className="block font-bold leading-snug">{s[0].length > 110 ? s[0].slice(0, 108) + '…' : s[0]}</span>
              <span className="block text-sm text-[#52606d] mt-1">{p.done ? `Đã làm ${p.done}/${s[1]}${s[2] ? `, đúng ${p.ok}` : ''}` : `${s[1]} câu${s[2] ? '' : ', chưa có đáp án'}`}</span>
              {p.done > 0 && <span className="block mt-2"><Bar v={p.done} max={s[1]} /></span>}
            </button></li>
          );
        })}
      </ul>
      {kind === 'cd' && unit.th === 1 && (
        <>
          <h3 className="font-extrabold mt-8 mb-2">Lý thuyết</h3>
          {err && <p>Chưa tải được lý thuyết. Em tải file Word ở trên để đọc.</p>}
          {!d && !err && <p className="text-[#52606d]">Đang mở lý thuyết…</p>}
          {d?.theory && <article className="hsgx bg-white rounded-2xl border border-[#dbe4ee] p-4 sm:p-7 [&_table]:block [&_table]:overflow-x-auto" dangerouslySetInnerHTML={{ __html: d.theory }} />}
        </>
      )}
    </section>
  );
};

/* ---------- Danh sách đề ---------- */
const Exams: React.FC<{ grade: number; list: HsgExamInfo[]; audio: HsgAudio | null; progress: HsgProgress; open: (v: string) => void }> = ({ grade, list, audio, progress, open }) => {
  const [q, setQ] = useState('');
  const [lv, setLv] = useState('');
  const [st, setSt] = useState('');
  const all = list.filter(e => e.g === grade);
  const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const rows = all.filter(e => (!lv || e.lv === lv) && (!q || plain(`de ${e.n} ${e.t}`).includes(plain(q)))
    && (!st || (st === 'da' ? !!progress.data.exams[e.id] : st === 'chua' ? !progress.data.exams[e.id] : !!audio?.files[e.id]?.length)));
  const done = all.filter(e => progress.data.exams[e.id]).length;
  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-lg font-extrabold">{all.length} đề HSG lớp {grade}</h2><p className="text-sm text-[#52606d]">Em đã làm {done} đề. Nộp bài là có điểm, câu sai tự ghi vào Sổ lỗi sai.</p></div>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <label className="relative flex-1 sm:flex-none"><span className="sr-only">Tìm đề</span><Search className="absolute left-3 top-3.5 w-4 h-4 text-[#52606d]" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm: Nam Định, 2025…" className="w-full sm:w-56 min-h-[44px] pl-9 pr-3 rounded-xl border border-[#c9d6e4] bg-white" /></label>
          <select aria-label="Cấp đề" value={lv} onChange={e => setLv(e.target.value)} className="min-h-[44px] rounded-xl border border-[#c9d6e4] bg-white px-3"><option value="">Mọi cấp</option>{Object.entries(LV).filter(([k]) => all.some(e => e.lv === k)).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <select aria-label="Trạng thái" value={st} onChange={e => setSt(e.target.value)} className="min-h-[44px] rounded-xl border border-[#c9d6e4] bg-white px-3"><option value="">Tất cả</option><option value="chua">Chưa làm</option><option value="da">Đã làm</option>{audio && <option value="nghe">Có file nghe</option>}</select>
        </div>
      </div>
      <ul className="mt-4 divide-y divide-[#dbe4ee] border-y border-[#dbe4ee]">
        {rows.map(e => {
          const p = progress.data.exams[e.id], dr = progress.data.draft[e.id];
          return (
            <li key={e.id} className="py-3.5 grid grid-cols-[40px_minmax(0,1fr)] sm:grid-cols-[48px_minmax(0,1fr)_auto] gap-x-3 gap-y-2 items-center">
              <span className="text-xl font-extrabold text-[#0f4c81] tabular-nums self-start sm:self-center">{e.n}</span>
              <div className="min-w-0">
                <p className="font-bold leading-snug">{e.t}</p>
                <p className="text-sm text-[#52606d] flex flex-wrap gap-x-3">
                  <span>{LV[e.lv]}</span><span>{e.c ? `${e.q} câu` : 'Chưa có đáp án'}</span><span>{e.tm} phút</span>
                  {(audio?.files[e.id]?.length || 0) > 0 && <span className="inline-flex items-center gap-1"><Headphones className="w-3.5 h-3.5" /> Có bài nghe</span>}
                  {p && <span className="font-bold text-[#15803d]">Cao nhất {vn(p.best)}/10, {p.times} lần</span>}
                  {!p && dr && <span className="font-bold text-[#c2410c]">Đang làm dở</span>}
                </p>
              </div>
              <div className="col-start-2 sm:col-start-3 flex flex-wrap gap-2">
                {e.f.de?.map((f, i) => <a key={f.u} href={f.u} download={f.n} className="inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-xl border border-[#c9d6e4] bg-white text-sm font-bold text-[#0f4c81]"><Download className="w-4 h-4" />{f.x === 'pdf' ? 'PDF' : 'Word'}{(e.f.de?.length || 0) > 1 ? ` ${i + 1}` : ''}</a>)}
                <button type="button" onClick={() => open(`de-${e.id}`)} className="px-4 min-h-[44px] rounded-xl bg-[#0f4c81] text-white text-sm font-extrabold">{e.c ? (dr ? 'Làm tiếp' : p ? 'Làm lại' : 'Làm online') : 'Xem đề'}</button>
              </div>
            </li>
          );
        })}
      </ul>
      {!rows.length && <p className="py-8 text-center">Không có đề nào khớp. <button type="button" className="font-bold text-[#0f4c81] underline min-h-[44px]" onClick={() => { setQ(''); setLv(''); setSt(''); }}>Bỏ bộ lọc</button></p>}
    </section>
  );
};

/* ---------- Sổ lỗi sai ---------- */
const Mistakes: React.FC<{ progress: HsgProgress; open: (v: string) => void }> = ({ progress, open }) => {
  const [n, setN] = useState(20);
  const err = progress.data.err;
  const drop = (id: string) => { progress.data.err = progress.data.err.filter(m => m.id !== id); progress.save(); };
  if (!err.length) return <p className="py-10 max-w-[60ch]">Sổ lỗi sai đang trống. Khi em làm sai câu nào trong bài tập hoặc đề thi, câu đó tự vào đây để cuối tuần ôn lại.</p>;
  return (
    <section className="max-w-[860px]">
      <h2 className="text-lg font-extrabold">{err.length} câu cần ôn lại</h2>
      <p className="text-sm text-[#52606d] mb-4">Che đáp án, tự làm lại. Nhớ rồi thì bấm “Đã nhớ” để bỏ khỏi sổ.</p>
      <ul className="space-y-3">
        {err.slice(0, n).map(m => (
          <li key={m.id} className="rounded-2xl bg-white border border-[#dbe4ee] p-4">
            <button type="button" onClick={() => open(m.link)} className="text-sm font-bold text-[#0f4c81] text-left underline underline-offset-2">{m.src}, câu {m.n}</button>
            <div className="hsgx mt-1.5" dangerouslySetInnerHTML={{ __html: m.q }} />
            <details className="mt-2"><summary className="cursor-pointer font-bold py-1.5">Xem đáp án</summary>
              <p>Đáp án: <b className="text-[#15803d]">{m.a}</b>. Em đã chọn: <span className="text-[#b91c1c]">{m.u || 'bỏ trống'}</span></p>
              {m.e && <div className="hsgx mt-1 text-[.95em]" dangerouslySetInnerHTML={{ __html: m.e }} />}</details>
            <button type="button" onClick={() => drop(m.id)} className="mt-2 inline-flex items-center gap-1.5 px-3 min-h-[44px] rounded-xl border border-[#c9d6e4] font-bold text-sm"><Trash2 className="w-4 h-4" /> Đã nhớ</button>
          </li>
        ))}
      </ul>
      {err.length > n && <button type="button" onClick={() => setN(n + 20)} className="mt-4 px-5 min-h-[44px] rounded-xl bg-[#0f4c81] text-white font-bold">Xem thêm 20 câu</button>}
    </section>
  );
};

/* ---------- Tải Word ---------- */
const Files: React.FC<{ index: HsgIndex; isTeacher: boolean }> = ({ index, isTeacher }) => {
  const groups: [string, { t: string; f: HsgFile[] }[]][] = [
    ['Đề cương và phiếu trả lời', [{ t: 'Đề cương ôn thi HSG Tiếng Anh 9', f: index.decuong }, ...index.phieu.map(f => ({ t: f.l, f: [{ ...f, l: 'Phiếu' }] }))]],
    ['Chuyên đề lý thuyết và bài tập', index.cd.map(u => ({ t: `${+u.id}. ${u.t}`, f: u.f }))],
    ['Trắc nghiệm theo chủ điểm', index.np.map(u => ({ t: `${+u.id}. ${u.t}`, f: u.f }))],
    ['Word form', index.wf.map(u => ({ t: `${+u.id}. ${u.t}`, f: u.f }))],
    ...([8, 9] as const).map(g => [`Đề HSG lớp ${g}`, index.exams.filter(e => e.g === g).map(e => ({ t: `Đề ${e.n}. ${e.t}`, f: [...(e.f.de || []), ...(isTeacher ? [...(e.f.da || []), ...(e.f.ln || [])].map(f => ({ ...f, gv: 1 })) : [])] }))] as [string, { t: string; f: HsgFile[] }[]]),
  ];
  return (
    <section className="max-w-[900px]">
      <h2 className="text-lg font-extrabold">Tải tài liệu để in</h2>
      <p className="mb-4">File giữ nguyên mẫu Word của thầy: khổ A4, Times New Roman, có số trang. {isTeacher ? 'Thầy đang mở quyền giáo viên nên thấy cả đáp án và lời nghe.' : 'Đáp án của đề nào mở ra sau khi em nộp bài đề đó.'}</p>
      {groups.map(([name, rows], gi) => (
        <details key={name} open={gi === 0} className="border-t border-[#dbe4ee] last:border-b">
          <summary className="cursor-pointer py-3.5 font-extrabold text-[#0f4c81]">{name} <span className="font-medium text-[#52606d]">({rows.length})</span></summary>
          <ul className="pb-3">
            {rows.map((r, i) => (
              <li key={i} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
                <span className="min-w-0 inline-flex items-start gap-2 font-semibold"><FileText className="w-4 h-4 mt-1 shrink-0 text-[#52606d]" />{r.t}</span>
                <span className="flex flex-wrap gap-2">{r.f.filter(f => !f.gv || isTeacher).map(f => <FileLink key={f.u} f={f} />)}
                  {r.f.every(f => f.gv) && !isTeacher && <span className="text-sm text-[#52606d]">Làm online, thầy giữ bản in</span>}</span>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </section>
  );
};
export default HsgStudyHub;
