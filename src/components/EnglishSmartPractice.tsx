// ============================================================================
// LUYỆN TIẾNG ANH THÔNG MINH (skill web-hoc-tieng-anh) — dekiemtraso.com
// Flashcard lặp lại ngắt quãng SM-2 · Nghe chọn nghĩa · Chép chính tả · Luyện nói
// · Game ghép từ · Kho từ hay sai · Chuỗi ngày học & XP. Dữ liệu: vocabularyService
// (bộ từ vựng Global Success sẵn có của web). Tiến độ lưu trên máy (localStorage).
// ============================================================================
import { PhongLamBai } from './PhongLamBai';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import vocabularyService, { VocabItem } from '../services/vocabularyService';

type Mode = 'flash' | 'listen' | 'dictation' | 'speak' | 'match' | 'review';
type Accent = 'en-US' | 'en-GB';

interface CardState { e: number; i: number; r: number; d: number; w: number; s: number }
interface Store {
  cards: Record<string, CardState>;
  xp: number;
  streak: number;
  lastDay: string;
  todayCount: number;
}

export interface EnglishSmartPracticeProps {
  currentStudent?: { id?: string; grade?: number; name?: string } | null;
}

const DAY = 86400000;
const NEW_PER_SESSION = 10;
const DUE_PER_SESSION = 20;

const todayKey = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const emptyStore = (): Store => ({ cards: {}, xp: 0, streak: 0, lastDay: '', todayCount: 0 });

function loadStore(key: string): Store {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw);
    return { ...emptyStore(), ...parsed, cards: parsed && typeof parsed.cards === 'object' ? parsed.cards : {} };
  } catch {
    return emptyStore();
  }
}

function saveStore(key: string, s: Store) {
  try { localStorage.setItem(key, JSON.stringify(s)); } catch { /* bộ nhớ đầy hoặc bị chặn */ }
}

// SM-2: quality 0..5
function nextCard(prev: CardState | undefined, q: number): CardState {
  const base: CardState = prev || { e: 2.5, i: 0, r: 0, d: 0, w: 0, s: 0 };
  const now = Date.now();
  if (q < 3) {
    return { ...base, r: 0, i: 1, d: now + 10 * 60 * 1000, w: base.w + 1, s: base.s + 1 };
  }
  const e = Math.max(1.3, base.e + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  const i = base.r === 0 ? 1 : base.r === 1 ? 6 : Math.round(base.i * e);
  return { e, i, r: base.r + 1, d: now + i * DAY, w: base.w, s: base.s + 1 };
}

const isFillerExample = (s?: string): boolean =>
  !s || /^I study the word '/i.test(s) || /^Example sentence with/i.test(s);

const normalize = (s: string): string =>
  s.toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' -]/g, ' ').replace(/\s+/g, ' ').trim();

const shuffle = <T,>(arr: T[]): T[] => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function speakEN(text: string, rate: number, accent: Accent) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = accent;
  u.rate = rate;
  const voices = window.speechSynthesis.getVoices();
  const v = voices.find(x => x.lang === accent) || voices.find(x => x.lang.startsWith('en'));
  if (v) u.voice = v;
  window.speechSynthesis.speak(u);
}

const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: 'flash', label: 'Thẻ ghi nhớ', hint: 'Lật thẻ, tự đánh giá' },
  { id: 'listen', label: 'Nghe chọn nghĩa', hint: 'Nghe từ, chọn nghĩa đúng' },
  { id: 'dictation', label: 'Chép chính tả', hint: 'Nghe và gõ lại từ' },
  { id: 'speak', label: 'Luyện nói', hint: 'Nghe mẫu rồi đọc lại' },
  { id: 'match', label: 'Ghép từ', hint: 'Trò chơi nối từ – nghĩa' },
  { id: 'review', label: 'Từ hay sai', hint: 'Ôn lại từ em hay nhầm' },
];

export const EnglishSmartPractice: React.FC<EnglishSmartPracticeProps> = ({ currentStudent }) => {
  const lockedGrade = currentStudent?.grade && [6, 7, 8, 9].includes(Number(currentStudent.grade)) ? Number(currentStudent.grade) : 0;
  const [grade, setGrade] = useState<number>(lockedGrade || 6);
  const [unit, setUnit] = useState<number>(0);
  const [mode, setMode] = useState<Mode>('flash');
  const [phong, setPhong] = useState(false);
  const [accent, setAccent] = useState<Accent>('en-US');
  const [slow, setSlow] = useState(false);
  const storeKey = `gvai_eng_smart_v1_${currentStudent?.id || 'khach'}`;
  const [store, setStore] = useState<Store>(() => loadStore(storeKey));

  useEffect(() => { setStore(loadStore(storeKey)); }, [storeKey]);
  useEffect(() => { if (lockedGrade) setGrade(lockedGrade); }, [lockedGrade]);

  const units = useMemo(() => vocabularyService.getUnitsByGrade(grade), [grade]);
  const words = useMemo(
    () => vocabularyService.getVocabulary(grade, unit).filter(w => w.word && w.meaning),
    [grade, unit]
  );
  const gradeWords = useMemo(() => vocabularyService.getVocabulary(grade, 0).filter(w => w.word && w.meaning), [grade]);

  const say = useCallback((text: string) => speakEN(text, slow ? 0.7 : 0.95, accent), [slow, accent]);

  const grade_ = useCallback((id: string, q: number, xpGain: number) => {
    setStore(prev => {
      const t = todayKey();
      let streak = prev.streak;
      if (prev.lastDay !== t) {
        const y = new Date(Date.now() - DAY);
        const yKey = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
        streak = prev.lastDay === yKey ? prev.streak + 1 : 1;
      }
      const next: Store = {
        cards: { ...prev.cards, [id]: nextCard(prev.cards[id], q) },
        xp: prev.xp + xpGain,
        streak,
        lastDay: t,
        todayCount: (prev.lastDay === t ? prev.todayCount : 0) + 1,
      };
      saveStore(storeKey, next);
      return next;
    });
  }, [storeKey]);

  const learned = useMemo(() => Object.values(store.cards).filter(c => c.r >= 2).length, [store]);
  const now = Date.now();
  const sessionWords = useMemo(() => {
    const due = words.filter(w => store.cards[w.id] && store.cards[w.id].d <= now).slice(0, DUE_PER_SESSION);
    const fresh = words.filter(w => !store.cards[w.id]).slice(0, NEW_PER_SESSION);
    return [...due, ...fresh];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [words, mode, grade, unit]);
  const wrongWords = useMemo(
    () => gradeWords.filter(w => (store.cards[w.id]?.w || 0) > 0).sort((a, b) => (store.cards[b.id]?.w || 0) - (store.cards[a.id]?.w || 0)).slice(0, 30),
    [gradeWords, store]
  );

  const supportsTTS = typeof window !== 'undefined' && 'speechSynthesis' in window;

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Đầu trang */}
      <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="px-5 sm:px-7 pt-5"><h2 className="text-2xl font-bold text-slate-900">Luyện nghe, nói và nhớ từ</h2><p className="text-slate-600">Mỗi ngày 10 đến 15 phút. Từ nào em sắp quên sẽ được nhắc lại.</p></div>
        <div className="px-5 sm:px-7 py-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat label="Chuỗi ngày học" value={`${store.streak} ngày`} />
          <Stat label="Điểm kinh nghiệm" value={`${store.xp} XP`} />
          <Stat label="Từ đã thuộc" value={`${learned}`} />
          <Stat label="Hôm nay" value={`${store.lastDay === todayKey() ? store.todayCount : 0} lượt`} />
        </div>
      </section>

      {/* Bộ chọn */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 sm:p-4 flex flex-wrap items-end gap-3">
        <label className="flex flex-col text-xs font-bold text-slate-600 dark:text-slate-300 gap-1">
          Khối lớp
          <select
            value={grade}
            disabled={Boolean(lockedGrade)}
            onChange={e => { setGrade(Number(e.target.value)); setUnit(0); }}
            className="min-h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-base font-semibold"
          >
            {[6, 7, 8, 9].map(g => <option key={g} value={g}>Lớp {g}</option>)}
          </select>
        </label>
        <label className="flex flex-col text-xs font-bold text-slate-600 dark:text-slate-300 gap-1 flex-1 min-w-[200px]">
          Bài học
          <select
            value={unit}
            onChange={e => setUnit(Number(e.target.value))}
            className="min-h-11 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-base font-semibold"
          >
            <option value={0}>Tất cả Unit ({gradeWords.length} từ)</option>
            {units.map(u => <option key={u.unitNumber} value={u.unitNumber}>Unit {u.unitNumber}: {u.title} ({u.wordCount} từ)</option>)}
          </select>
        </label>
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 p-1" role="group" aria-label="Giọng đọc">
          {(['en-US', 'en-GB'] as Accent[]).map(a => (
            <button key={a} type="button" onClick={() => setAccent(a)} aria-pressed={accent === a}
              className={`min-h-9 px-3 rounded-lg text-sm font-bold ${accent === a ? 'bg-[#0f4c81] text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
              {a === 'en-US' ? 'Giọng Mỹ' : 'Giọng Anh'}
            </button>
          ))}
          <button type="button" onClick={() => setSlow(s => !s)} aria-pressed={slow}
            className={`min-h-9 px-3 rounded-lg text-sm font-bold ${slow ? 'bg-amber-400 text-slate-900' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
            {slow ? 'Đang đọc chậm' : 'Đọc chậm'}
          </button>
        </div>
        {!supportsTTS && <p className="w-full text-sm text-rose-600 font-semibold">Trình duyệt này chưa hỗ trợ phát âm. Em hãy mở bằng Chrome hoặc Safari mới nhất.</p>}
      </section>

      {/* Chế độ */}
      <nav className="sticky top-2 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur rounded-2xl border border-slate-200 dark:border-slate-800 p-2 grid grid-cols-3 sm:grid-cols-6 gap-1.5 shadow-md" aria-label="Chế độ luyện tập">
        {MODES.map(m => (
          <button key={m.id} type="button" onClick={() => { setMode(m.id); setPhong(true); }} aria-pressed={mode === m.id} title={m.hint}
            className={`min-h-11 px-2 rounded-xl text-xs sm:text-sm font-bold transition ${mode === m.id ? 'bg-[#0f4c81] text-white shadow-md' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
            {m.label}{m.id === 'review' && wrongWords.length > 0 ? ` (${wrongWords.length})` : ''}
          </button>
        ))}
      </nav>

      <PhongLamBai mo={phong} phongTo ten={MODES.find(m => m.id === mode)?.label || 'Luyện từ'} onThoat={() => { window.speechSynthesis?.cancel(); setPhong(false); }} dau={mode}>
      {words.length === 0 ? (
        <Empty text="Bài này chưa có từ vựng. Em chọn Unit khác nhé." />
      ) : mode === 'flash' ? (
        <FlashMode key={`f-${grade}-${unit}`} items={sessionWords} say={say} onRate={grade_} />
      ) : mode === 'listen' ? (
        <ListenMode key={`l-${grade}-${unit}`} items={shuffle(words).slice(0, 15)} pool={gradeWords} say={say} onResult={grade_} />
      ) : mode === 'dictation' ? (
        <DictationMode key={`d-${grade}-${unit}`} items={shuffle(words).slice(0, 12)} say={say} onResult={grade_} />
      ) : mode === 'speak' ? (
        <SpeakMode key={`s-${grade}-${unit}`} items={shuffle(words).slice(0, 10)} say={say} accent={accent} onResult={grade_} />
      ) : mode === 'match' ? (
        <MatchMode key={`m-${grade}-${unit}`} pool={words} onWin={(xp) => grade_(`match-${grade}-${unit}`, 5, xp)} />
      ) : (
        <ReviewMode items={wrongWords} store={store} say={say} onStudy={() => setMode('flash')} />
      )}
      </PhongLamBai>

      <p className="text-xs text-slate-500 dark:text-slate-400 text-center">Tiến độ được lưu trên chính thiết bị này. Phiên âm và nghĩa lấy từ bộ từ vựng của web; thầy cô rà soát định kỳ.</p>
    </div>
  );
};

const Stat: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 px-3 py-2.5">
    <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</div>
    <div className="text-lg sm:text-xl font-black text-[#0f4c81] dark:text-sky-300 tabular-nums">{value}</div>
  </div>
);

const Empty: React.FC<{ text: string }> = ({ text }) => (
  <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center text-slate-500 dark:text-slate-400 font-semibold">{text}</div>
);

const Card: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <section className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm p-5 sm:p-8">{children}</section>
);

const Progress: React.FC<{ i: number; n: number }> = ({ i, n }) => (
  <div className="flex items-center gap-3 mb-5">
    <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
      <div className="h-full bg-[#0f4c81] transition-all" style={{ width: `${Math.round((i / Math.max(n, 1)) * 100)}%` }} />
    </div>
    <span className="text-sm font-bold text-slate-500 tabular-nums">{Math.min(i + 1, n)}/{n}</span>
  </div>
);

const SpeakBtn: React.FC<{ onClick: () => void; label?: string }> = ({ onClick, label = 'Nghe' }) => (
  <button type="button" onClick={onClick} className="min-h-11 px-4 rounded-xl bg-sky-50 dark:bg-sky-950/40 text-[#0f4c81] dark:text-sky-300 font-bold border border-sky-200 dark:border-sky-800 hover:bg-sky-100">
    {label}
  </button>
);

const Done: React.FC<{ text: string; onAgain?: () => void }> = ({ text, onAgain }) => (
  <Card>
    <div className="text-center space-y-3">
      <div className="text-4xl" aria-hidden="true">🎉</div>
      <p className="text-lg font-black text-slate-800 dark:text-white">{text}</p>
      {onAgain && <button type="button" onClick={onAgain} className="min-h-11 px-5 rounded-xl bg-[#0f4c81] text-white font-bold">Luyện lượt mới</button>}
    </div>
  </Card>
);

// ---------- 1. Thẻ ghi nhớ ----------
const FlashMode: React.FC<{ items: VocabItem[]; say: (t: string) => void; onRate: (id: string, q: number, xp: number) => void }> = ({ items, say, onRate }) => {
  const [list] = useState(items);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const w = list[idx];
  useEffect(() => { if (w) say(w.word); }, [w, say]);
  if (list.length === 0) return <Done text="Hôm nay em đã ôn hết từ đến hạn của bài này. Rất tốt! Em có thể chọn Unit khác hoặc chơi Nghe chọn nghĩa, Chép chính tả." />;
  if (!w) return <Done text={`Xong ${list.length} thẻ! Hẹn em lượt ôn tiếp theo.`} onAgain={() => { setIdx(0); setFlipped(false); }} />;
  const rate = (q: number, xp: number) => { onRate(w.id, q, xp); setFlipped(false); setIdx(i => i + 1); };
  return (
    <Card>
      <Progress i={idx} n={list.length} />
      <button type="button" onClick={() => setFlipped(f => !f)} aria-label="Lật thẻ"
        className="w-full min-h-[240px] rounded-3xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-6 flex flex-col items-center justify-center gap-2 text-center hover:border-[#0f4c81]">
        <span className="text-xs font-bold text-slate-500">{w.unit}</span>
        <span className="text-4xl sm:text-5xl font-black text-slate-900 dark:text-white break-words">{w.word}</span>
        {w.phonetic && <span className="text-lg text-slate-500 font-mono">{w.phonetic}</span>}
        {flipped ? (
          <span className="mt-3 space-y-1">
            <span className="block text-xl font-bold text-[#0f4c81] dark:text-sky-300">({w.type}) {w.meaning}</span>
            {!isFillerExample(w.example) && <span className="block text-base text-slate-600 dark:text-slate-300 italic">{w.example}</span>}
            {!isFillerExample(w.example) && w.exampleMeaning && <span className="block text-sm text-slate-500">{w.exampleMeaning}</span>}
          </span>
        ) : (
          <span className="mt-3 text-sm text-slate-500 font-semibold">Nhớ nghĩa trong đầu rồi bấm để lật thẻ</span>
        )}
      </button>
      <div className="mt-4 flex flex-wrap gap-2 justify-center">
        <SpeakBtn onClick={() => say(w.word)} />
        {!isFillerExample(w.example) && <SpeakBtn onClick={() => say(w.example)} label="Nghe câu" />}
      </div>
      {flipped && (
        <div className="mt-5 grid grid-cols-3 gap-2">
          <button type="button" onClick={() => rate(1, 1)} className="min-h-12 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-bold">✗ Chưa nhớ</button>
          <button type="button" onClick={() => rate(3, 3)} className="min-h-12 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 font-bold">~ Hơi nhớ</button>
          <button type="button" onClick={() => rate(5, 5)} className="min-h-12 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">✓ Nhớ chắc</button>
        </div>
      )}
    </Card>
  );
};

// ---------- 2. Nghe chọn nghĩa ----------
const ListenMode: React.FC<{ items: VocabItem[]; pool: VocabItem[]; say: (t: string) => void; onResult: (id: string, q: number, xp: number) => void }> = ({ items, pool, say, onResult }) => {
  const [list] = useState(items);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const w = list[idx];
  const options = useMemo(() => {
    if (!w) return [] as string[];
    const others = shuffle(pool.filter(p => p.meaning !== w.meaning)).slice(0, 3).map(p => p.meaning);
    return shuffle([w.meaning, ...others]);
  }, [w, pool]);
  useEffect(() => { if (w) say(w.word); }, [w, say]);
  if (!w) return <Done text={`Em đúng ${score}/${list.length} câu nghe.`} onAgain={() => { setIdx(0); setScore(0); setPicked(null); }} />;
  const choose = (m: string) => {
    if (picked) return;
    setPicked(m);
    const ok = m === w.meaning;
    if (ok) setScore(s => s + 1);
    onResult(w.id, ok ? 4 : 1, ok ? 4 : 0);
  };
  return (
    <Card>
      <Progress i={idx} n={list.length} />
      <div className="text-center space-y-3">
        <p className="font-bold text-slate-600 dark:text-slate-300">Nghe và chọn nghĩa đúng</p>
        <button type="button" onClick={() => say(w.word)} className="min-h-16 px-8 rounded-2xl bg-[#0f4c81] text-white text-xl font-black">Nghe lại</button>
        {picked && <p className="text-2xl font-black text-slate-900 dark:text-white">{w.word} <span className="text-base text-slate-500 font-mono">{w.phonetic}</span></p>}
      </div>
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
        {options.map((m, i) => {
          const isRight = picked && m === w.meaning;
          const isWrong = picked === m && m !== w.meaning;
          return (
            <button key={m + i} type="button" onClick={() => choose(m)} disabled={Boolean(picked)}
              className={`min-h-12 px-4 rounded-xl border-2 text-left font-semibold ${isRight ? 'border-emerald-500 bg-emerald-50 text-emerald-800' : isWrong ? 'border-rose-500 bg-rose-50 text-rose-800' : 'border-slate-200 dark:border-slate-700 hover:border-[#0f4c81]'}`}>
              <span className="font-black mr-2">{String.fromCharCode(65 + i)}.</span>{m}
              {isRight && ' ✓'}{isWrong && ' ✗'}
            </button>
          );
        })}
      </div>
      {picked && (
        <div className="mt-4 text-center">
          <button type="button" onClick={() => { setPicked(null); setIdx(i => i + 1); }} className="min-h-11 px-6 rounded-xl bg-[#0f4c81] text-white font-bold">Câu tiếp →</button>
        </div>
      )}
    </Card>
  );
};

// ---------- 3. Chép chính tả ----------
const DictationMode: React.FC<{ items: VocabItem[]; say: (t: string) => void; onResult: (id: string, q: number, xp: number) => void }> = ({ items, say, onResult }) => {
  const [list] = useState(items);
  const [idx, setIdx] = useState(0);
  const [value, setValue] = useState('');
  const [result, setResult] = useState<null | boolean>(null);
  const [score, setScore] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const w = list[idx];
  useEffect(() => { if (w) { say(w.word); inputRef.current?.focus(); } }, [w, say]);
  if (!w) return <Done text={`Em viết đúng ${score}/${list.length} từ.`} onAgain={() => { setIdx(0); setScore(0); setValue(''); setResult(null); }} />;
  const check = (e: React.FormEvent) => {
    e.preventDefault();
    if (result !== null) { setIdx(i => i + 1); setValue(''); setResult(null); return; }
    const ok = normalize(value) === normalize(w.word);
    setResult(ok);
    if (ok) setScore(s => s + 1);
    onResult(w.id, ok ? 5 : 1, ok ? 5 : 0);
  };
  return (
    <Card>
      <Progress i={idx} n={list.length} />
      <form onSubmit={check} className="text-center space-y-4">
        <p className="font-bold text-slate-600 dark:text-slate-300">Nghe và gõ lại từ tiếng Anh</p>
        <div className="flex justify-center gap-2 flex-wrap">
          <SpeakBtn onClick={() => say(w.word)} label="Nghe lại" />
          <span className="min-h-11 px-4 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold inline-flex items-center">Gợi ý: {w.meaning}</span>
        </div>
        <input ref={inputRef} value={value} onChange={e => setValue(e.target.value)} disabled={result !== null}
          autoCapitalize="off" autoCorrect="off" spellCheck={false} aria-label="Gõ từ em nghe được"
          className="w-full max-w-md mx-auto block text-center text-2xl font-bold min-h-14 rounded-2xl border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-4" />
        {result !== null && (
          <p className={`text-lg font-black ${result ? 'text-emerald-700' : 'text-rose-700'}`} role="status">
            {result ? '✓ Chính xác!' : <>✗ Đáp án đúng: <span className="underline">{w.word}</span> {w.phonetic}</>}
          </p>
        )}
        <button type="submit" className="min-h-11 px-6 rounded-xl bg-[#0f4c81] text-white font-bold">{result === null ? 'Kiểm tra' : 'Từ tiếp →'}</button>
      </form>
    </Card>
  );
};

// ---------- 4. Luyện nói ----------
type SR = { lang: string; interimResults: boolean; maxAlternatives: number; start: () => void; stop: () => void; onresult: ((e: any) => void) | null; onerror: ((e: any) => void) | null; onend: (() => void) | null };
const getSR = (): (new () => SR) | null => {
  if (typeof window === 'undefined') return null;
  const w = window as any;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
};

const SpeakMode: React.FC<{ items: VocabItem[]; say: (t: string) => void; accent: Accent; onResult: (id: string, q: number, xp: number) => void }> = ({ items, say, accent, onResult }) => {
  const [list] = useState(items);
  const [idx, setIdx] = useState(0);
  const [heard, setHeard] = useState('');
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState<null | boolean>(null);
  const [srError, setSrError] = useState('');
  const SRClass = getSR();
  const w = list[idx];
  if (!w) return <Done text="Em đã luyện nói xong lượt này!" onAgain={() => { setIdx(0); setHeard(''); setResult(null); }} />;
  const finish = (ok: boolean) => { setResult(ok); onResult(w.id, ok ? 4 : 2, ok ? 4 : 1); };
  const listen = () => {
    if (!SRClass) return;
    try {
      const rec = new SRClass();
      rec.lang = accent;
      rec.interimResults = false;
      rec.maxAlternatives = 3;
      rec.onresult = (e: any) => {
        const alts: string[] = Array.from(e.results?.[0] || []).map((a: any) => String(a.transcript || ''));
        setHeard(alts[0] || '');
        finish(alts.some(a => normalize(a).split(' ').includes(normalize(w.word)) || normalize(a) === normalize(w.word)));
      };
      rec.onerror = (e: any) => { setSrError(e?.error === 'not-allowed' ? 'Em cần cho phép dùng micro để luyện nói.' : 'Chưa nghe rõ, em thử lại nhé.'); };
      rec.onend = () => setListening(false);
      setSrError(''); setHeard(''); setListening(true);
      rec.start();
    } catch {
      setListening(false);
      setSrError('Trình duyệt chưa cho phép nhận giọng nói. Em dùng cách tự chấm bên dưới.');
    }
  };
  return (
    <Card>
      <Progress i={idx} n={list.length} />
      <div className="text-center space-y-3">
        <p className="font-bold text-slate-600 dark:text-slate-300">Nghe mẫu rồi đọc to từ này</p>
        <p className="text-4xl font-black text-slate-900 dark:text-white">{w.word}</p>
        <p className="text-lg font-mono text-slate-500">{w.phonetic} · {w.meaning}</p>
        <div className="flex justify-center gap-2 flex-wrap">
          <SpeakBtn onClick={() => say(w.word)} label="Nghe mẫu" />
          {SRClass && result === null && (
            <button type="button" onClick={listen} disabled={listening} className="min-h-11 px-5 rounded-xl bg-[#0f4c81] text-white font-bold disabled:opacity-60">
              {listening ? 'Đang nghe…' : 'Bấm và đọc'}
            </button>
          )}
        </div>
        {!SRClass && result === null && (
          <div className="space-y-2">
            <p className="text-sm text-slate-500">Thiết bị này chưa hỗ trợ chấm giọng nói tự động. Em đọc to rồi tự đánh giá:</p>
            <div className="flex justify-center gap-2">
              <button type="button" onClick={() => finish(true)} className="min-h-11 px-4 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">✓ Em đọc đúng</button>
              <button type="button" onClick={() => finish(false)} className="min-h-11 px-4 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-bold">✗ Chưa đúng</button>
            </div>
          </div>
        )}
        {srError && <p className="text-sm font-semibold text-rose-600" role="status">{srError}</p>}
        {result !== null && (
          <div className="space-y-3" role="status">
            {heard && <p className="text-slate-600 dark:text-slate-300">Máy nghe được: “{heard}”</p>}
            <p className={`text-lg font-black ${result ? 'text-emerald-700' : 'text-amber-700'}`}>{result ? '✓ Phát âm tốt!' : '~ Gần đúng rồi, nghe mẫu và thử lại lần sau nhé.'}</p>
            <button type="button" onClick={() => { setIdx(i => i + 1); setHeard(''); setResult(null); setSrError(''); }} className="min-h-11 px-6 rounded-xl bg-[#0f4c81] text-white font-bold">Từ tiếp →</button>
          </div>
        )}
      </div>
    </Card>
  );
};

// ---------- 5. Ghép từ ----------
const MatchMode: React.FC<{ pool: VocabItem[]; onWin: (xp: number) => void }> = ({ pool, onWin }) => {
  const [round, setRound] = useState(0);
  const pairs = useMemo(() => shuffle(pool).slice(0, 6), [pool, round]);
  const left = useMemo(() => shuffle(pairs.map(p => ({ id: p.id, t: p.word }))), [pairs]);
  const right = useMemo(() => shuffle(pairs.map(p => ({ id: p.id, t: p.meaning }))), [pairs]);
  const [sel, setSel] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const [miss, setMiss] = useState(0);
  const [wrongFlash, setWrongFlash] = useState<string | null>(null);
  const [t0, setT0] = useState(() => Date.now());
  const finished = done.length === pairs.length && pairs.length > 0;
  useEffect(() => { if (finished) onWin(Math.max(5, 20 - miss * 2)); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [finished]);
  const reset = () => { setRound(r => r + 1); setSel(null); setDone([]); setMiss(0); setT0(Date.now()); };
  const pickRight = (id: string) => {
    if (!sel || done.includes(id)) return;
    if (sel === id) { setDone(d => [...d, id]); setSel(null); }
    else { setMiss(m => m + 1); setWrongFlash(id); setTimeout(() => setWrongFlash(null), 450); }
  };
  if (finished) return <Done text={`Hoàn thành trong ${Math.round((Date.now() - t0) / 1000)} giây, nhầm ${miss} lần.`} onAgain={reset} />;
  return (
    <Card>
      <p className="font-bold text-slate-600 dark:text-slate-300 mb-4 text-center">Chọn một từ bên trái, rồi chọn nghĩa đúng bên phải</p>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          {left.map(x => (
            <button key={x.id} type="button" disabled={done.includes(x.id)} onClick={() => setSel(x.id)} aria-pressed={sel === x.id}
              className={`w-full min-h-12 px-3 rounded-xl border-2 font-bold text-left ${done.includes(x.id) ? 'border-emerald-300 bg-emerald-50 text-emerald-700 opacity-60' : sel === x.id ? 'border-[#0f4c81] bg-sky-50 text-[#0f4c81]' : 'border-slate-200 dark:border-slate-700 hover:border-[#0f4c81]'}`}>
              {x.t}{done.includes(x.id) ? ' ✓' : ''}
            </button>
          ))}
        </div>
        <div className="space-y-2">
          {right.map(x => (
            <button key={x.id} type="button" disabled={done.includes(x.id)} onClick={() => pickRight(x.id)}
              className={`w-full min-h-12 px-3 rounded-xl border-2 font-semibold text-left text-sm ${done.includes(x.id) ? 'border-emerald-300 bg-emerald-50 text-emerald-700 opacity-60' : wrongFlash === x.id ? 'border-rose-500 bg-rose-50 text-rose-700' : 'border-slate-200 dark:border-slate-700 hover:border-[#0f4c81]'}`}>
              {x.t}
            </button>
          ))}
        </div>
      </div>
    </Card>
  );
};

// ---------- 6. Từ hay sai ----------
const ReviewMode: React.FC<{ items: VocabItem[]; store: Store; say: (t: string) => void; onStudy: () => void }> = ({ items, store, say, onStudy }) => {
  if (items.length === 0) return <Empty text="Em chưa có từ nào làm sai. Tiếp tục luyện nhé!" />;
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h3 className="text-lg font-black text-slate-800 dark:text-white">Những từ em hay nhầm</h3>
        <button type="button" onClick={onStudy} className="min-h-11 px-4 rounded-xl bg-[#0f4c81] text-white font-bold">Ôn bằng thẻ ghi nhớ</button>
      </div>
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {items.map(w => (
          <li key={w.id} className="py-2.5 flex items-center gap-3">
            <button type="button" onClick={() => say(w.word)} aria-label={`Nghe ${w.word}`} className="w-11 h-11 shrink-0 rounded-xl bg-sky-50 text-[#0f4c81] font-bold">🔊</button>
            <div className="min-w-0 flex-1">
              <div className="font-black text-slate-900 dark:text-white">{w.word} <span className="font-mono font-normal text-slate-500 text-sm">{w.phonetic}</span></div>
              <div className="text-sm text-slate-600 dark:text-slate-300">{w.meaning}</div>
            </div>
            <span className="text-xs font-bold text-rose-600 bg-rose-50 rounded-full px-2.5 py-1 shrink-0">Sai {store.cards[w.id]?.w || 0} lần</span>
          </li>
        ))}
      </ul>
    </Card>
  );
};

export default EnglishSmartPractice;
