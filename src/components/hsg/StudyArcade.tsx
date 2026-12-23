import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Flame, Heart, Star, Timer, Volume2, VolumeX } from 'lucide-react';
import { HsgProgress, HsgUnitData, loadJson, score10, stripHtml } from './hsgCore';
import type { HsgResult } from './HsgExamPlayer';
import { quizSoundEffects as quizSounds } from '../../utils/quizSoundEffects';
import { TRO_3D, TroChoi3D, type Kq3D, type Tro3D } from './TroChoi3D';
import './hsg.css';

/**
 * ĐẤU TRƯỜNG: 4 trò luyện tập dùng chính kho câu hỏi của Thầy Đinh Thành.
 * - mode "hsg": lấy từ public/hsg-on-thi (trắc nghiệm theo chủ điểm + word form)
 * - mode "standard": lấy từ ngân hàng trắc nghiệm và từ vựng Global Success theo khối
 */
export interface ArcadeQuestion { id: string; q: string; o: [string, string][]; a: string; e?: string; src: string; link: string }
export interface ArcadePair { l: string; r: string }
interface Pool { mc: ArcadeQuestion[]; pairs: ArcadePair[]; pairHint: string }

interface Props {
  mode: 'hsg' | 'standard';
  grade?: number;
  studentId?: string;
  progress?: HsgProgress;
  onResult?: (r: HsgResult) => void;
}
type Game = 'ngay' | 'dua' | 'nui' | 'ghep';
interface Save { streak: number; day: string; stars: number; best: Partial<Record<Game, number>>; play: number }

function shuffle<T>(a: T[], r: () => number = Math.random): T[] {
  const x = [...a];
  for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; }
  return x;
}
/** Bộ số cố định theo ngày: cả lớp cùng ngày làm chung một bộ câu */
const seeded = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return () => { h += 0x6d2b79f5; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
};
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function loadHsgPool(): Promise<Pool> {
  const np = shuffle(Array.from({ length: 15 }, (_, i) => String(i + 1).padStart(2, '0')));
  const files = await Promise.all([...np.map(id => ['np', id, `ngu-phap/${id}.json`]), ['wf', '03', 'word-form/03.json']].map(async ([k, id, f]) => {
    try { return { k, id, d: await loadJson<HsgUnitData>(f) }; } catch { return null; }
  }));
  const mc: ArcadeQuestion[] = [];
  files.forEach(f => f?.d.sets.forEach((s, si) => s.items.forEach((it, ii) => {
    if (!it.o || !it.a || it.o.length < 3 || stripHtml(it.q).length > 190 || it.o.some(o => stripHtml(o[1]).length > 60) || stripHtml(it.q).length < 8) return;
    mc.push({ id: `${f.k}-${f.id}-${si}-${ii}`, q: it.q, o: it.o, a: it.a, e: it.e, src: `${f.k === 'np' ? 'Trắc nghiệm' : 'Word form'}: ${f.d.title}`, link: `${f.k}-${f.id}~${si}` });
  })));
  const pairs: ArcadePair[] = [];
  const seen = new Set<string>();
  try {
    const wf = await loadJson<HsgUnitData>('word-form/01.json');
    wf.sets.forEach(s => s.items.forEach(it => {
      const m = /\(([A-Z][A-Z-]{2,14})\)/.exec(stripHtml(it.q));
      const a = (it.a || '').trim();
      if (!m || !/^[a-z-]{4,18}$/i.test(a) || seen.has(m[1]) || seen.has(a.toLowerCase()) || a.toLowerCase() === m[1].toLowerCase()) return;
      seen.add(m[1]); seen.add(a.toLowerCase());
      pairs.push({ l: m[1], r: a.toLowerCase() });
    }));
  } catch { /* thiếu bộ word form thì ẩn trò ghép cặp */ }
  return { mc, pairs, pairHint: 'Ghép từ gốc với dạng đúng của nó' };
}

async function loadStandardPool(grade: number): Promise<Pool> {
  const [{ getQuizUnitsByGrade }, vocab] = await Promise.all([import('../../data/onlineQuizData'), import('../../data/vocabularyData.json')]);
  const mc: ArcadeQuestion[] = [];
  getQuizUnitsByGrade(grade).forEach(u => u.tests.forEach(t => t.questions.forEach(q => {
    if (q.question.length > 200 || q.options.length < 3 || !q.options[q.correctAnswer] || q.options.some(o => o.length > 60)) return;
    mc.push({
      id: `u${u.unitNumber}-${t.testNumber}-${q.id}`, q: esc(q.question).replace(/\n/g, '<br>'),
      o: q.options.map((o, i) => ['ABCD'[i], esc(o.replace(/^[A-D][.)]\s*/, ''))] as [string, string]), a: 'ABCD'[q.correctAnswer], e: esc(q.explanation || ''), src: `Lớp ${grade}, ${u.title}`, link: '',
    });
  })));
  const data = (vocab.default || vocab) as unknown as Record<string, { words: { word: string; meaning: string }[] }[]>;
  const seen = new Set<string>();
  const pairs: ArcadePair[] = [];
  (data[String(grade)] || []).forEach(u => u.words.forEach(w => {
    const l = w.word.trim(), r = w.meaning.trim();
    if (!l || !r || l.length > 20 || r.length > 34 || seen.has(l) || seen.has(r)) return;
    seen.add(l); seen.add(r); pairs.push({ l, r });
  }));
  return { mc, pairs, pairHint: 'Ghép từ tiếng Anh với nghĩa tiếng Việt' };
}

const GAMES: { id: Game; t: string; d: string; c: string }[] = [
  { id: 'ngay', t: 'Thử thách hôm nay', d: '10 câu, cả lớp chung một bộ. Làm mỗi ngày để giữ chuỗi.', c: '#c2410c' },
  { id: 'dua', t: 'Đua 60 giây', d: 'Đúng thêm 3 giây, sai mất 5 giây. Đúng liền nhau được nhân điểm.', c: '#0f766e' },
  { id: 'nui', t: 'Leo núi 3 mạng', d: 'Leo 15 chặng lên đỉnh. Sai một câu mất một mạng.', c: '#6d28d9' },
  { id: 'ghep', t: 'Ghép cặp thần tốc', d: '6 cặp mỗi lượt. Ghép càng nhanh càng nhiều sao.', c: '#1d4ed8' },
];

export const StudyArcade: React.FC<Props> = ({ mode, grade = 8, studentId, progress, onResult }) => {
  const key = `gvai_arcade_v1_${mode}_${studentId || 'guest'}`;
  const [pool, setPool] = useState<Pool | null>(null);
  const [error, setError] = useState(false);
  const [game, setGame] = useState<Game | null>(null);
  const [tro3D, setTro3D] = useState<Tro3D | null>(null);
  const [round, setRound] = useState(0);
  const [sound, setSound] = useState(quizSounds.isEnabled());
  const [save, setSave] = useState<Save>(() => {
    const e: Save = { streak: 0, day: '', stars: 0, best: {}, play: 0 };
    try { return { ...e, ...JSON.parse(localStorage.getItem(key) || '{}') }; } catch { return e; }
  });

  const load = useCallback(() => {
    setError(false); setPool(null);
    (mode === 'hsg' ? loadHsgPool() : loadStandardPool(grade)).then(p => (p.mc.length >= 20 ? setPool(p) : setError(true))).catch(() => setError(true));
  }, [mode, grade]);
  useEffect(load, [load]);

  const today = dayKey();
  const yesterday = dayKey(new Date(Date.now() - 86400000));
  const streak = save.day === today || save.day === yesterday ? save.streak : 0;

  const finish = useCallback((g: Game, stars: number, value: number, better: 'max' | 'min', res: Omit<HsgResult, 'title' | 'grade'>) => {
    setSave(s => {
      const old = s.best[g];
      const best = old === undefined ? value : better === 'max' ? Math.max(old, value) : Math.min(old, value);
      const n: Save = { ...s, stars: s.stars + stars, play: s.play + 1, best: { ...s.best, [g]: best } };
      if (g === 'ngay' && s.day !== today) { n.streak = s.day === yesterday ? s.streak + 1 : 1; n.day = today; }
      try { localStorage.setItem(key, JSON.stringify(n)); } catch { /* bỏ qua */ }
      return n;
    });
    quizSounds.playFinish(stars >= 2);
    if (res.total > 0) onResult?.({ title: `[Đấu trường] ${GAMES.find(x => x.id === g)!.t}`, grade: mode === 'hsg' ? 9 : grade, ...res });
  }, [grade, key, mode, onResult, today, yesterday]);

  const wrong = useCallback((q: ArcadeQuestion, u: string) => {
    if (!progress || !q.link) return;
    progress.addMistakes([{ id: `game-${q.id}`, src: q.src, link: q.link, n: 0, q: q.q + '<br>' + q.o.map(o => `<b>${o[0]}.</b> ${o[1]}`).join(' &nbsp; '), u, a: q.a, e: q.e, at: Date.now() }]);
    progress.save();
  }, [progress]);

  const ket3D = (k: Kq3D) => {
    setSave(s => { const n = { ...s, stars: s.stars + Math.round((k.dung / (k.tong || 1)) * 3), play: s.play + 1 }; try { localStorage.setItem(key, JSON.stringify(n)); } catch { /* bỏ qua */ } return n; });
    if (k.tong > 0) onResult?.({ title: `[Đấu trường] ${k.tro} 3D`, grade: mode === 'hsg' ? 9 : grade, correct: k.dung, total: k.tong, score: score10(k.dung, k.tong), seconds: k.giay });
    k.sai.forEach(id => { const q = pool?.mc.find(x => x.id === id); if (q) wrong(q, ''); });
  };

  const cur = GAMES.find(g => g.id === game);
  const back = () => setGame(null);
  const again = () => setRound(r => r + 1);
  const shared = { pool: pool!, onDone: finish, onWrong: wrong, onAgain: again, onBack: back };

  return (
    <section className="hsg-arcade text-[#14202e]">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        {game ? <button type="button" onClick={back} className="inline-flex items-center gap-1.5 min-h-[44px] font-bold text-[#1d4ed8]"><ArrowLeft className="w-4 h-4" /> Các trò khác</button>
          : <div><h2 className="text-lg sm:text-xl font-extrabold">Trò chơi luyện tập</h2><p className="text-sm text-[#52606d]">Vừa chơi vừa ôn. Câu hỏi lấy từ {mode === 'hsg' ? 'bộ ôn thi HSG' : `chương trình lớp ${grade}`}, điểm vẫn được ghi cho thầy xem.</p></div>}
        <div className="flex items-center gap-4 font-extrabold tabular-nums">
          <span className="inline-flex items-center gap-1 text-[#c2410c]" title="Số ngày liên tiếp làm Thử thách hôm nay"><Flame className="w-5 h-5" /> {streak} ngày</span>
          <span className="inline-flex items-center gap-1 text-[#a16207]" title="Tổng số sao"><Star className="w-5 h-5 fill-current" /> {save.stars}</span>
          <button type="button" onClick={() => { quizSounds.setEnabled(!sound); setSound(!sound); }} aria-label={sound ? 'Tắt âm thanh' : 'Bật âm thanh'} className="w-11 h-11 grid place-items-center rounded-xl border border-[#c9d6e4] bg-white">{sound ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}</button>
        </div>
      </div>

      {error && <div className="rounded-xl border border-[#b91c1c] bg-white p-4 font-semibold">Chưa tải được câu hỏi. <button type="button" onClick={load} className="ml-2 px-4 min-h-[44px] rounded-xl bg-[#1d4ed8] text-white font-bold">Tải lại</button></div>}
      {!pool && !error && <p className="py-12 text-center text-[#52606d]">Đang chuẩn bị câu hỏi…</p>}

      {pool && tro3D && <TroChoi3D tro={tro3D} cau={pool.mc} onKet={ket3D} onDong={() => setTro3D(null)} />}
      {pool && !game && (
        <ul className="grid sm:grid-cols-3 gap-3 mb-5" aria-label="Trò chơi 3D">
          {TRO_3D.map(t => (
            <li key={t.id}><button type="button" onClick={() => setTro3D(t.id)} className="w-full h-full text-left rounded-xl overflow-hidden bg-white border-2 cursor-pointer" style={{ borderColor: t.c }}>
              <img src={`/tro-choi-3d/${t.id}.jpg`} alt="" width="640" height="360" loading="lazy" className="w-full aspect-video object-cover" />
              <span className="block p-3"><span className="block text-xl font-extrabold" style={{ color: t.c }}>{t.t}</span><span className="block text-[#334155]">{t.d}</span></span>
            </button></li>
          ))}
        </ul>
      )}
      {pool && !game && (
        <ul className="grid sm:grid-cols-2 gap-4">
          {GAMES.filter(g => g.id !== 'ghep' || pool.pairs.length >= 12).map(g => {
            const b = save.best[g.id];
            const note = g.id === 'ngay' ? (save.day === today ? 'Hôm nay đã xong. Vẫn làm lại được.' : streak ? `Đang giữ chuỗi ${streak} ngày, đừng để đứt!` : 'Bắt đầu chuỗi ngày đầu tiên')
              : b === undefined ? 'Chưa chơi lần nào' : g.id === 'dua' ? `Kỷ lục ${b} điểm` : g.id === 'nui' ? `Cao nhất chặng ${b}/15` : `Nhanh nhất ${b} giây`;
            return (
              <li key={g.id}><button type="button" onClick={() => { setGame(g.id); quizSounds.playSelect(); }} className="arc-card w-full h-full text-left rounded-xl p-5 bg-white border border-[#dbe2ea] hover:border-[#0f4c81]">
                <span className="block text-lg font-bold" style={{ color: g.c }}>{g.t}</span>
                <span className="block mt-1 text-[#475569]">{g.d}</span>
                <span className="block mt-3 text-[15px] font-semibold">{note}</span>
              </button></li>
            );
          })}
        </ul>
      )}

      {pool && cur && (
        <div key={`${cur.id}-${round}`}>
          <h2 className="text-lg font-extrabold mb-3" style={{ color: cur.c }}>{cur.t}</h2>
          {cur.id === 'ngay' && <Daily {...shared} seed={`${today}-${mode}-${grade}`} />}
          {cur.id === 'dua' && <Race {...shared} />}
          {cur.id === 'nui' && <Climb {...shared} />}
          {cur.id === 'ghep' && <Match {...shared} />}
        </div>
      )}
    </section>
  );
};

interface GameProps {
  pool: Pool;
  onDone: (g: Game, stars: number, value: number, better: 'max' | 'min', r: Omit<HsgResult, 'title' | 'grade'>) => void;
  onWrong: (q: ArcadeQuestion, u: string) => void;
  onAgain: () => void;
  onBack: () => void;
}

const Card: React.FC<{ q: ArcadeQuestion; picked: string | null; onPick: (v: string) => void }> = ({ q, picked, onPick }) => {
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      const i = '1234'.indexOf(e.key), L = i >= 0 ? q.o[i]?.[0] : q.o.find(o => o[0].toLowerCase() === e.key.toLowerCase())?.[0];
      if (L && !picked) onPick(L);
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [q, picked, onPick]);
  return (
    <div className="hsgx rounded-2xl bg-white border border-[#dbe4ee] p-4 sm:p-6">
      <div className="text-lg font-semibold leading-relaxed" dangerouslySetInnerHTML={{ __html: q.q }} />
      <div className="ops c2 mt-3">
        {q.o.map(([L, t]) => (
          <button key={L} type="button" disabled={!!picked} onClick={() => onPick(L)} className={`op ${picked && L === q.a ? 'ok arc-pop' : picked === L ? 'no arc-shake' : ''}`}>
            <b className="L">{L}</b><span dangerouslySetInnerHTML={{ __html: t }} />
          </button>
        ))}
      </div>
    </div>
  );
};

const End: React.FC<{ stars: number; head: string; lines: string[]; onAgain: () => void; onBack: () => void; review?: { q: ArcadeQuestion; u: string }[] }> = ({ stars, head, lines, onAgain, onBack, review }) => (
  <div className="rounded-2xl bg-white border border-[#dbe4ee] p-5 sm:p-8 text-center" role="status">
    <div className="flex justify-center gap-2" aria-label={`${stars} trên 3 sao`}>{[0, 1, 2].map(i => <Star key={i} className={`w-12 h-12 ${i < stars ? 'text-[#f59e0b] fill-current arc-pop' : 'text-[#c9d6e4]'}`} style={{ animationDelay: `${i * 0.18}s` }} />)}</div>
    <p className="text-2xl font-extrabold mt-3">{head}</p>
    {lines.map(l => <p key={l} className="mt-1">{l}</p>)}
    <div className="flex flex-wrap justify-center gap-2 mt-5">
      <button type="button" onClick={onAgain} className="px-6 min-h-[48px] rounded-xl bg-[#c2410c] text-white font-extrabold">Chơi lại</button>
      <button type="button" onClick={onBack} className="px-5 min-h-[48px] rounded-xl border border-[#c9d6e4] font-bold">Chọn trò khác</button>
    </div>
    {!!review?.length && (
      <details className="mt-6 text-left"><summary className="cursor-pointer font-extrabold text-[#1d4ed8] py-2">Xem lại {review.length} câu sai</summary>
        <ul className="space-y-3 mt-2">{review.map(({ q, u }) => (
          <li key={q.id} className="hsgx border-t border-[#dbe4ee] pt-3"><div dangerouslySetInnerHTML={{ __html: q.q }} />
            <p>Em chọn <b className="text-[#b91c1c]">{q.o.find(o => o[0] === u)?.[1].replace(/<[^>]+>/g, '') || 'chưa kịp'}</b>, đáp án <b className="text-[#15803d]">{q.o.find(o => o[0] === q.a)?.[1].replace(/<[^>]+>/g, '')}</b></p>
            {q.e && <div className="text-[.94em]" dangerouslySetInnerHTML={{ __html: q.e }} />}</li>
        ))}</ul>
      </details>
    )}
  </div>
);

/* ---------- Thử thách hôm nay ---------- */
const Daily: React.FC<GameProps & { seed: string }> = ({ pool, seed, onDone, onWrong, onAgain, onBack }) => {
  const qs = useMemo(() => {
    const byId = [...pool.mc].sort((a, b) => (a.id < b.id ? -1 : 1));
    return shuffle(byId, seeded(seed)).slice(0, 10);
  }, [pool, seed]);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const ok = useRef(0);
  const run = useRef(0);
  const bad = useRef<{ q: ArcadeQuestion; u: string }[]>([]);
  const start = useRef(Date.now());
  const [marks, setMarks] = useState<boolean[]>([]);
  const pick = useCallback((v: string) => {
    if (picked) return;
    const q = qs[i], good = v === q.a;
    setPicked(v); setMarks(m => [...m, good]);
    if (good) { ok.current++; run.current++; quizSounds.playCorrect(run.current); } else { run.current = 0; quizSounds.playWrong(); bad.current.push({ q, u: v }); onWrong(q, v); }
  }, [i, onWrong, picked, qs]);
  const stars = ok.current >= 9 ? 3 : ok.current >= 7 ? 2 : ok.current >= 5 ? 1 : 0;
  const next = () => {
    if (i + 1 >= qs.length) onDone('ngay', stars, ok.current, 'max', { correct: ok.current, total: 10, score: score10(ok.current, 10), seconds: Math.round((Date.now() - start.current) / 1000) });
    setPicked(null); setI(i + 1);
  };
  if (i >= qs.length) return <End stars={stars} head={`Đúng ${ok.current}/10 câu`} lines={['Mai quay lại để giữ chuỗi ngày học nhé!']} onAgain={onAgain} onBack={onBack} review={bad.current} />;
  const q = qs[i];
  return (
    <div className="max-w-[760px]">
      <ol className="flex gap-1.5 mb-4" aria-label={`Câu ${i + 1} trên 10`}>{qs.map((_, k) => <li key={k} className={`h-2.5 flex-1 rounded-full ${k < marks.length ? (marks[k] ? 'bg-[#15803d]' : 'bg-[#b91c1c]') : k === i ? 'bg-[#f59e0b]' : 'bg-[#dbe4ee]'}`} />)}</ol>
      <Card key={q.id} q={q} picked={picked} onPick={pick} />
      {picked && (
        <div className="mt-3 rounded-2xl bg-white border border-[#dbe4ee] p-4" aria-live="polite">
          <p className={`font-extrabold ${picked === q.a ? 'text-[#15803d]' : 'text-[#b91c1c]'}`}>{picked === q.a ? (run.current >= 3 ? `Chính xác! ${run.current} câu liền` : 'Chính xác!') : `Chưa đúng. Đáp án ${q.a}`}</p>
          {q.e && <div className="hsgx mt-1" dangerouslySetInnerHTML={{ __html: q.e }} />}
          <button type="button" autoFocus onClick={next} className="mt-3 px-6 min-h-[46px] rounded-xl bg-[#1d4ed8] text-white font-extrabold">{i === 9 ? 'Xem kết quả' : 'Câu tiếp'}</button>
        </div>
      )}
    </div>
  );
};

/* ---------- Đua 60 giây ---------- */
const Race: React.FC<GameProps> = ({ pool, onDone, onWrong, onAgain, onBack }) => {
  const qs = useMemo(() => { const s = pool.mc.filter(q => stripHtml(q.q).length < 120); return shuffle(s.length > 60 ? s : pool.mc); }, [pool]);
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(60);
  const [pts, setPts] = useState(0);
  const [run, setRun] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const ok = useRef(0), tot = useRef(0), end = useRef(Date.now() + 60000), start = useRef(Date.now());
  const bad = useRef<{ q: ArcadeQuestion; u: string }[]>([]);
  const wait = useRef<number>();
  useEffect(() => {
    if (over) return;
    const t = window.setInterval(() => { const s = Math.max(0, Math.ceil((end.current - Date.now()) / 1000)); setLeft(s); if (s <= 0) setOver(true); }, 200);
    return () => window.clearInterval(t);
  }, [over]);
  useEffect(() => () => window.clearTimeout(wait.current), []);
  const stars = pts >= 200 ? 3 : pts >= 110 ? 2 : pts >= 50 ? 1 : 0;
  const sent = useRef(false);
  useEffect(() => {
    if (!over || sent.current) return;
    sent.current = true;
    onDone('dua', stars, pts, 'max', { correct: ok.current, total: tot.current, score: score10(ok.current, tot.current), seconds: Math.round((Date.now() - start.current) / 1000) });
  }, [over, onDone, pts, stars]);
  const pick = useCallback((v: string) => {
    if (picked || over) return;
    const q = qs[i % qs.length], good = v === q.a;
    setPicked(v); tot.current++;
    if (good) { ok.current++; end.current += 3000; setPts(p => p + 10 * Math.min(4, 1 + Math.floor(run / 3))); setRun(run + 1); quizSounds.playCorrect(run + 1); }
    else { end.current -= 5000; setRun(0); quizSounds.playWrong(); bad.current.push({ q, u: v }); onWrong(q, v); }
    wait.current = window.setTimeout(() => { setPicked(null); setI(x => x + 1); }, good ? 420 : 1100);
  }, [i, onWrong, over, picked, qs, run]);
  if (over) return <End stars={stars} head={`${pts} điểm`} lines={[`Đúng ${ok.current}/${tot.current} câu. Đạt 200 điểm để được 3 sao.`]} onAgain={onAgain} onBack={onBack} review={bad.current} />;
  return (
    <div className="max-w-[760px]">
      <div className="flex items-center justify-between gap-4 font-extrabold tabular-nums mb-2">
        <span className={`inline-flex items-center gap-1.5 text-2xl ${left <= 10 ? 'text-[#b91c1c] arc-beat' : 'text-[#1d4ed8]'}`}><Timer className="w-6 h-6" />{left}s</span>
        {run >= 3 && <span key={run} className="arc-pop px-3 py-1 rounded-full bg-[#f59e0b] text-[#14202e]">{run} câu liền, x{Math.min(4, 1 + Math.floor(run / 3))}</span>}
        <span className="text-2xl">{pts} điểm</span>
      </div>
      <div className="h-2.5 rounded-full bg-[#dbe4ee] mb-4 overflow-hidden"><div className="h-full bg-[#0f766e] transition-[width] duration-200" style={{ width: `${Math.min(100, (left / 60) * 100)}%` }} /></div>
      <Card key={i} q={qs[i % qs.length]} picked={picked} onPick={pick} />
    </div>
  );
};

/* ---------- Leo núi ---------- */
const Climb: React.FC<GameProps> = ({ pool, onDone, onWrong, onAgain, onBack }) => {
  const N = 15;
  const qs = useMemo(() => shuffle(pool.mc).slice(0, N + 3).sort((a, b) => stripHtml(a.q).length - stripHtml(b.q).length), [pool]);
  const [i, setI] = useState(0);
  const [step, setStep] = useState(0);
  const [life, setLife] = useState(3);
  const [picked, setPicked] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const bad = useRef<{ q: ArcadeQuestion; u: string }[]>([]);
  const start = useRef(Date.now());
  const pick = useCallback((v: string) => {
    if (picked) return;
    const q = qs[i], good = v === q.a;
    setPicked(v);
    if (good) { setStep(s => s + 1); quizSounds.playCorrect(1 + (step % 5)); } else { setLife(l => l - 1); quizSounds.playWrong(); bad.current.push({ q, u: v }); onWrong(q, v); }
  }, [i, onWrong, picked, qs, step]);
  const stars = step >= N ? (life === 3 ? 3 : 2) : step >= 8 ? 1 : 0;
  const next = () => {
    if (step >= N || life <= 0 || i + 1 >= qs.length) {
      setOver(true);
      onDone('nui', stars, step, 'max', { correct: step, total: step + bad.current.length, score: score10(step, step + bad.current.length), seconds: Math.round((Date.now() - start.current) / 1000) });
      return;
    }
    setPicked(null); setI(i + 1);
  };
  if (over) return <End stars={stars} head={step >= N ? 'Em đã lên tới đỉnh!' : `Em leo được ${step}/15 chặng`} lines={[step >= N ? (life === 3 ? 'Không mất mạng nào, xuất sắc!' : `Còn ${life} mạng.`) : 'Xem lại câu sai rồi leo tiếp nhé.']} onAgain={onAgain} onBack={onBack} review={bad.current} />;
  const pts = Array.from({ length: N + 1 }, (_, k) => [24 + k * 34 + (k % 2 ? 6 : 0), 168 - Math.pow(k / N, 1.25) * 138 + (k % 2 ? 9 : 0)] as const);
  return (
    <div className="max-w-[760px]">
      <div className="rounded-2xl overflow-hidden mb-4 relative" style={{ background: 'linear-gradient(#bfdbfe,#eff6ff)' }}>
        <svg viewBox="0 0 560 190" className="block w-full" role="img" aria-label={`Đang ở chặng ${step} trên 15, còn ${life} mạng`}>
          <path d="M300 190 L470 34 L560 110 V190Z" fill="#a5b4fc" /><path d="M0 190 L24 176 L200 128 L380 66 L540 22 L560 40 V190Z" fill="#6d28d9" opacity=".82" />
          <path d="M498 36 L540 22 L560 40 L548 48 L534 40 L520 50Z" fill="#fff" />
          <polyline points={pts.map(p => p.join(',')).join(' ')} fill="none" stroke="#ddd6fe" strokeWidth="3" strokeDasharray="6 6" />
          {pts.map((p, k) => <circle key={k} cx={p[0]} cy={p[1]} r={k % 5 === 0 ? 7 : 4.5} fill={k <= step ? '#facc15' : '#ede9fe'} />)}
          <g className="arc-move" style={{ transform: `translate(${pts[step][0]}px, ${pts[step][1]}px)` }}>
            <path d="M0 -8 V-40" stroke="#14202e" strokeWidth="2.5" /><path d="M0 -40 L22 -33 L0 -26Z" fill="#dc2626" /><circle cx="0" cy="-3" r="8" fill="#dc2626" stroke="#fff" strokeWidth="2.5" />
          </g>
        </svg>
        <span className="absolute left-3 top-2 font-extrabold">Chặng {step}/15</span>
        <span className="absolute right-3 top-2 flex gap-1">{[0, 1, 2].map(k => <Heart key={k} className={`w-6 h-6 ${k < life ? 'text-[#dc2626] fill-current' : 'text-[#94a3b8]'}`} />)}</span>
      </div>
      <Card key={qs[i].id} q={qs[i]} picked={picked} onPick={pick} />
      {picked && (
        <div className="mt-3 rounded-2xl bg-white border border-[#dbe4ee] p-4" aria-live="polite">
          <p className={`font-extrabold ${picked === qs[i].a ? 'text-[#15803d]' : 'text-[#b91c1c]'}`}>{picked === qs[i].a ? 'Lên một chặng!' : `Trượt chân. Đáp án ${qs[i].a}`}</p>
          {picked !== qs[i].a && qs[i].e && <div className="hsgx mt-1" dangerouslySetInnerHTML={{ __html: qs[i].e! }} />}
          <button type="button" autoFocus onClick={next} className="mt-3 px-6 min-h-[46px] rounded-xl bg-[#6d28d9] text-white font-extrabold">{step >= N || life <= 0 ? 'Xem kết quả' : 'Leo tiếp'}</button>
        </div>
      )}
    </div>
  );
};

/* ---------- Ghép cặp ---------- */
const Match: React.FC<GameProps> = ({ pool, onDone, onAgain, onBack }) => {
  const set = useMemo(() => shuffle(pool.pairs).slice(0, 6), [pool]);
  const tiles = useMemo(() => ({ l: shuffle(set.map((p, i) => ({ i, t: p.l }))), r: shuffle(set.map((p, i) => ({ i, t: p.r }))) }), [set]);
  const [sel, setSel] = useState<{ s: 'l' | 'r'; i: number } | null>(null);
  const [done, setDone] = useState<number[]>([]);
  const [miss, setMiss] = useState<string | null>(null);
  const [sec, setSec] = useState(0);
  const err = useRef(0), start = useRef(Date.now()), wait = useRef<number>();
  const over = done.length === set.length;
  useEffect(() => {
    if (over) return;
    const t = window.setInterval(() => setSec(Math.round((Date.now() - start.current) / 1000)), 500);
    return () => window.clearInterval(t);
  }, [over]);
  useEffect(() => () => window.clearTimeout(wait.current), []);
  const stars = sec <= 25 && err.current <= 1 ? 3 : sec <= 45 && err.current <= 4 ? 2 : 1;
  const tap = (s: 'l' | 'r', i: number) => {
    if (done.includes(i) || miss) return;
    if (!sel || sel.s === s) { setSel({ s, i }); quizSounds.playSelect(); return; }
    if (sel.i === i) {
      const d = [...done, i]; setDone(d); setSel(null); quizSounds.playCorrect(d.length);
      if (d.length === set.length) {
        const t = Math.max(1, Math.round((Date.now() - start.current) / 1000)); setSec(t);
        const st = t <= 25 && err.current <= 1 ? 3 : t <= 45 && err.current <= 4 ? 2 : 1;
        const tries = set.length + err.current;
        onDone('ghep', st, t, 'min', { correct: set.length, total: tries, score: score10(set.length, tries), seconds: t });
      }
    } else {
      err.current++; quizSounds.playWrong(); setMiss(`${sel.s}${sel.i} ${s}${i}`);
      wait.current = window.setTimeout(() => { setMiss(null); setSel(null); }, 500);
    }
  };
  if (over) return (<>
    <End stars={stars} head={`Xong trong ${sec} giây`} lines={[err.current ? `Ghép nhầm ${err.current} lần.` : 'Không nhầm lần nào!']} onAgain={onAgain} onBack={onBack} />
    <ul className="mt-4 grid sm:grid-cols-2 gap-x-8 gap-y-1">{set.map(p => <li key={p.l} className="flex justify-between gap-3 border-b border-[#dbe4ee] py-1.5"><b>{p.l}</b><span className="text-right">{p.r}</span></li>)}</ul>
  </>);
  const col = (s: 'l' | 'r') => (
    <div className="grid gap-2.5">{tiles[s].map(x => {
      const ok = done.includes(x.i), on = sel?.s === s && sel.i === x.i, bad = miss?.split(' ').includes(s + x.i);
      return <button key={x.t} type="button" disabled={ok} aria-pressed={on} onClick={() => tap(s, x.i)}
        className={`min-h-[56px] px-3 rounded-xl border-2 font-bold break-words transition ${ok ? 'opacity-30 border-[#15803d] bg-[#e6f6ec]' : bad ? 'arc-shake border-[#b91c1c] bg-[#fdeaea]' : on ? 'border-[#1d4ed8] bg-[#dbeafe]' : 'border-[#c9d6e4] bg-white'}`}>{x.t}</button>;
    })}</div>
  );
  return (
    <div className="max-w-[640px]">
      <div className="flex items-center justify-between mb-3 font-extrabold"><span>{pool.pairHint}</span><span className="tabular-nums inline-flex items-center gap-1.5 text-[#1d4ed8] text-xl"><Timer className="w-5 h-5" />{sec}s</span></div>
      <div className="grid grid-cols-2 gap-3 sm:gap-6">{col('l')}{col('r')}</div>
    </div>
  );
};

export default StudyArcade;
