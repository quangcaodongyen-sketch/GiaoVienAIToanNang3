import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, Award, BookOpen, Check, ChevronDown, ChevronRight, Download,
  Eye, History, Lock, Mic, RotateCcw, Sparkles, Square, Turtle, Unlock, Volume2,
} from 'lucide-react';
import { PhongLamBai } from './PhongLamBai';
import { chamPhatAm } from './LuyenNoi';
import { chamBaiNoi, datYeuCau, diemPhuLuc, type DeNoi, type KetQuaNoi, type TraLoi } from '../services/chamNoi';
import audioPronunciationService, { type VoiceAccent } from '../services/audioPronunciationService';
import { DAU_NOI_CK1 } from '../services/loTrinh';
import { studentGradebookService, type StudentProfile } from '../services/studentGradebookService';

interface CauHoiCk1 {
  phase: 1 | 2;
  hoi: string;
  hoiVN: string;
  coBan: string;
  coBanVN: string;
  moRong: string;
  moRongVN: string;
  goiY: string[];
  goiYVN: string[];
  loiDan: string | null;
  loiDanVN: string | null;
}

interface DeCk1 {
  id: string;
  ten: string;
  chuDiem: string;
  dang: 'picture' | 'topic+options';
  tranh: string;
  tranh2?: string;
  moTaTranh?: string;
  goiYChuDe?: string[];
  goiYChuDeVN?: string[];
  luaChon?: string[];
  khungCau?: string[];
  cauHoi: CauHoiCk1[];
}

interface KhoiCk1 {
  fileWord: string;
  de: DeCk1[];
  khungCau?: string[];
}

interface BuocInfo {
  buoc: 1 | 2 | 3 | 4;
  ten: string;
  moTa: string;
  dat: string;
}

interface OnTapCk1Data {
  capNhat: string;
  moTa: string;
  khoi: Record<'6' | '8', KhoiCk1>;
  loTrinh: BuocInfo[];
}

interface MockAttempt {
  at: string;
  diem2: number;
  diem20: number;
  muc: string;
}

interface LocalCk1State {
  b1Counts: Record<string, Record<number, number>>;
  b2Best: Record<string, Record<number, number>>;
  b3Best: Record<string, Record<number, number>>;
  stepsDone: Record<string, number[]>;
  mockHistory: Record<string, MockAttempt[]>;
}

const EMPTY_LOCAL: LocalCk1State = {
  b1Counts: {},
  b2Best: {},
  b3Best: {},
  stepsDone: {},
  mockHistory: {},
};

const WORD_FILES: Record<6 | 8, { href: string; label: string }> = {
  6: { href: '/exams_ck1/grade6/On_Noi_CK1_Anh6_2de_co_dap_an.docx', label: 'Tải đề Word lớp 6' },
  8: { href: '/exams_ck1/grade8/On_Noi_CK1_Anh8_2de_co_dap_an.docx', label: 'Tải đề Word lớp 8' },
};

const CachOnNoiHieuQua: React.FC<{ defaultOpen?: boolean }> = ({ defaultOpen = true }) => (
  <details open={defaultOpen} className="rounded-2xl bg-[#f5f8ff] border-2 border-[#bfd4f8] p-4 text-slate-900">
    <summary className="font-black text-base sm:text-lg text-[#10245c] cursor-pointer flex items-center justify-between gap-2 list-none">
      <span>💡 Cách ôn Nói hiệu quả (10 phút mỗi ngày)</span>
      <ChevronDown className="w-5 h-5 text-[#1d4ed8] shrink-0" />
    </summary>
    <ul className="mt-2.5 space-y-1.5 text-sm text-slate-800 list-disc pl-5">
      <li>
        <b>Mỗi ngày 10 phút:</b> 3 phút nghe – đọc theo (Bước 1), 4 phút đọc có gợi ý (Bước 2), 3 phút tự nói (Bước 3 ở tab <b>Ôn luyện nói</b>); cuối tuần làm 1 lần tab <b>Kiểm tra nói</b>.
      </li>
      <li>
        <b>Công thức trả lời:</b> <b>Trả lời + 1 chi tiết + lý do (because…)</b>.{' '}
        <span className="italic text-slate-600" lang="en">
          VD: &ldquo;I like Tet. I get lucky money. It&apos;s fun because my family is together.&rdquo;
        </span>
      </li>
      <li>
        <b>Câu &ldquo;mua thời gian&rdquo; khi quên:</b>{' '}
        <span className="font-semibold text-[#10245c]" lang="en">
          &ldquo;Let me think…&rdquo;, &ldquo;Well, …&rdquo;, &ldquo;Can you repeat, please?&rdquo;
        </span>
      </li>
      <li>
        <b>Mẹo nói trôi chảy:</b> Nói chậm, rõ; sai thì nói lại câu đó; nhìn tranh – nói cái thấy trước{' '}
        <span className="italic text-slate-600" lang="en">(He is… / They are…)</span>.
      </li>
      <li>
        <b>Mục tiêu:</b> Theo dõi điểm từng lần ở tab <b>Kiểm tra nói</b>, phấn đấu đạt <b>≥ 1,5/2 điểm</b>.
      </li>
    </ul>
  </details>
);

const STOP_WORDS = new Set(
  'a an the and or but so because of in on at to for from with by is are am was were be been do does did have has had can could will would should may might must i you he she it we they my your his her its our their me him them us this that these those there here what where when who why how which not no yes very too also as if than then about into up down out look one some any first second however usually sometimes often always never much many lot more most'.split(' ')
);

const MAU_TU: Record<'dung' | 'gan' | 'sai', string> = {
  dung: 'text-emerald-700 font-bold',
  gan: 'text-amber-600 underline decoration-dotted underline-offset-4',
  sai: 'text-red-700 underline decoration-wavy underline-offset-4',
};

const vn = (n: number) => n.toLocaleString('vi-VN');
const getSR = () => {
  const w = window as any;
  return (w.SpeechRecognition || w.webkitSpeechRecognition) as (new () => any) | undefined;
};

/** Chọn 2-3 từ khóa (danh từ / động từ / tính từ dài nhất) để che thành ____ ở Bước 2 */
function taoChoTrong(sentence: string): { parts: { text: string; blankIdx: number }[]; hidden: string[] } {
  const tokens = sentence.split(/(\s+)/);
  const candidates: { tokenIdx: number; clean: string; len: number }[] = [];
  const usedClean = new Set<string>();

  tokens.forEach((tok, idx) => {
    if (!tok || /^\s+$/.test(tok)) return;
    const clean = tok.replace(/^[^A-Za-z0-9'-]+|[^A-Za-z0-9'-]+$/g, '');
    const lower = clean.toLowerCase();
    if (!clean || clean.length < 3 || STOP_WORDS.has(lower) || /[^a-zA-Z-]/.test(clean)) return;
    if (usedClean.has(lower)) return;
    usedClean.add(lower);
    candidates.push({ tokenIdx: idx, clean, len: clean.length });
  });

  const targetCount = sentence.split(/\s+/).filter(Boolean).length <= 6 ? 2 : 3;
  const chosen = [...candidates]
    .sort((a, b) => b.len - a.len || a.tokenIdx - b.tokenIdx)
    .slice(0, targetCount)
    .sort((a, b) => a.tokenIdx - b.tokenIdx);

  const blankMap = new Map<number, { idx: number; clean: string }>();
  const hidden: string[] = [];
  chosen.forEach((c, i) => {
    blankMap.set(c.tokenIdx, { idx: i, clean: c.clean });
    hidden.push(c.clean);
  });

  const parts: { text: string; blankIdx: number }[] = [];
  tokens.forEach((tok, idx) => {
    const b = blankMap.get(idx);
    if (!b) {
      parts.push({ text: tok, blankIdx: -1 });
    } else {
      const m = /^([^A-Za-z0-9'-]*)([A-Za-z0-9'-]+)([^A-Za-z0-9'-]*)$/.exec(tok);
      if (m) {
        if (m[1]) parts.push({ text: m[1], blankIdx: -1 });
        parts.push({ text: m[2], blankIdx: b.idx });
        if (m[3]) parts.push({ text: m[3], blankIdx: -1 });
      } else {
        parts.push({ text: tok, blankIdx: b.idx });
      }
    }
  });

  return { parts, hidden };
}

/** Chấm phát âm hỗ trợ câu mẫu có "/" (ví dụ "They are in a park / in a neighbourhood.") */
function chamBienThe(mau: string, nghe: string) {
  if (!mau.includes(' / ')) return chamPhatAm(mau, nghe);
  const slashIdx = mau.indexOf(' / ');
  const left = mau.slice(0, slashIdx).trim();
  const rightPart = mau.slice(slashIdx + 3).trim();
  // Tạo 2 biến thể đầy đủ câu
  const wordsLeft = left.split(/\s+/);
  const wordsRight = rightPart.split(/\s+/);
  const v1 = left.endsWith('.') ? left : `${left}.`;
  const v2 = wordsLeft.length > wordsRight.length
    ? `${wordsLeft.slice(0, Math.max(0, wordsLeft.length - wordsRight.length)).join(' ')} ${rightPart}`
    : rightPart;
  const r1 = chamPhatAm(v1, nghe);
  const r2 = chamPhatAm(v2, nghe);
  return r2.phan > r1.phan ? r2 : r1;
}

/** Chuyển đề JSON sang cấu trúc DeNoi để dùng chamNoi.ts */
function toDeNoi(de: DeCk1, khoi: 6 | 8): DeNoi {
  return {
    ten: de.ten,
    t1: de.dang === 'picture' ? 'Picture Talk' : 'Topic Talk',
    c1: de.ten,
    g1: de.goiYChuDe || [],
    canh: de.moTaTranh || de.chuDiem || '',
    t2: de.dang === 'picture' ? 'About You' : 'Choose & Say Why',
    g2: de.luaChon || [],
    a1: de.tranh,
    a2: de.tranh2,
    q: de.cauHoi.map(c => ({
      p: c.phase,
      s: c.hoi,
      m: c.coBan,
      b: c.goiY || [],
      d: c.loiDan || undefined,
      dai: khoi === 8 && c.phase === 1 ? 1 : undefined,
    })),
  };
}

/** Đọc tiếng Anh bằng Web Speech API (giọng en-US / en-GB, tốc độ 0.85 hoặc 0.6) */
function speakWebSpeech(text: string, rate: 0.85 | 0.6, accent: VoiceAccent): Promise<boolean> {
  return new Promise(resolve => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) {
      resolve(false);
      return;
    }
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      const clean = text.replace(/\s*\/\s*/g, ' or ').replace(/\s+/g, ' ').trim();
      const utter = new SpeechSynthesisUtterance(clean);
      const voice = audioPronunciationService.getBestVoice(accent);
      if (voice && /^en/i.test(voice.lang)) {
        utter.voice = voice;
        utter.lang = voice.lang;
      } else {
        utter.lang = accent === 'UK' ? 'en-GB' : 'en-US';
      }
      utter.rate = rate;
      utter.volume = 1;

      let finished = false;
      const done = (ok: boolean) => {
        if (finished) return;
        finished = true;
        window.clearTimeout(timer);
        resolve(ok);
      };
      utter.onend = () => done(true);
      utter.onerror = () => done(false);
      const timer = window.setTimeout(() => done(true), 7000 + clean.length * 130);
      synth.speak(utter);
    } catch {
      resolve(false);
    }
  });
}

function stopSpeech() {
  try {
    window.speechSynthesis?.cancel();
  } catch {
    /* bỏ qua */
  }
}

const loiMic = (err: string) =>
  err === 'network'
    ? 'Trình duyệt này không nhận được giọng nói. Em mở dekiemtraso.com bằng Chrome, Edge hoặc Safari nhé.'
    : err === 'khong-bat'
      ? 'Chưa bật được micro. Em kiểm tra quyền micro rồi thử lại nhé.'
      : 'Em bấm "Cho phép" dùng micro ở thanh địa chỉ rồi thử lại nhé.';

interface Props {
  student: StudentProfile | null;
  grade: number;
  onHome: () => void;
  onSaved: () => void;
}

export const OnNoiCk1: React.FC<Props> = ({ student, grade, onHome, onSaved }) => {
  const lockedGrade: 6 | 8 | null = student ? (student.grade === 6 ? 6 : student.grade === 8 ? 8 : null) : null;
  const [selectedGrade, setSelectedGrade] = useState<6 | 8>(() => (grade === 8 ? 8 : 6));
  const activeGrade: 6 | 8 = lockedGrade ?? selectedGrade;

  const [data, setData] = useState<OnTapCk1Data | null>(null);
  const [loadErr, setLoadErr] = useState(false);

  const [selectedDeIdx, setSelectedDeIdx] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'on' | 'thi'>('on');
  const [practiceStep, setPracticeStep] = useState<1 | 2 | 3 | 4 | null>(null);
  const [unlockedStep, setUnlockedStep] = useState<Record<string, number>>({});

  // Accent US / UK
  const [accent, setAccent] = useState<VoiceAccent>(() => audioPronunciationService.getAccent());

  // Local state persisted per student
  const storageKey = `gvai_on_noi_ck1_${student?.id || 'guest'}`;
  const [localState, setLocalState] = useState<LocalCk1State>(EMPTY_LOCAL);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LocalCk1State>;
        setLocalState({
          b1Counts: parsed.b1Counts || {},
          b2Best: parsed.b2Best || {},
          b3Best: parsed.b3Best || {},
          stepsDone: parsed.stepsDone || {},
          mockHistory: parsed.mockHistory || {},
        });
      } else {
        setLocalState(EMPTY_LOCAL);
      }
    } catch {
      setLocalState(EMPTY_LOCAL);
    }
  }, [storageKey]);

  const updateLocal = (updater: (prev: LocalCk1State) => LocalCk1State) => {
    setLocalState(prev => {
      const next = updater(prev);
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {
        /* bỏ qua */
      }
      return next;
    });
  };

  const taiData = () => {
    setLoadErr(false);
    fetch('/kiem-tra-noi/on-tap-ck1.json?v=20261229')
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then((d: OnTapCk1Data) => setData(d))
      .catch(() => setLoadErr(true));
  };

  useEffect(() => {
    taiData();
    audioPronunciationService.initVoices();
    return () => stopSpeech();
  }, []);

  // Đọc tiến độ đã lưu trên tài khoản (từ submissions, đồng bộ cloud)
  const submissions = useMemo(
    () => (student ? studentGradebookService.getSubmissions({ studentId: student.id }) : []),
    [student, localState.stepsDone, localState.mockHistory]
  );

  const gradeData = data?.khoi[String(activeGrade) as '6' | '8'];
  const deList = gradeData?.de || [];
  const currentDe = selectedDeIdx !== null ? deList[selectedDeIdx] || null : null;

  const isStepDone = (de: DeCk1, deIdx: number, step: 1 | 2 | 3 | 4): boolean => {
    if ((localState.stepsDone[de.id] || []).includes(step)) return true;
    const tag = `Đề ${deIdx + 1} - Bước ${step}`;
    return submissions.some(
      s => s.testTitle?.startsWith(DAU_NOI_CK1) && (!s.grade || s.grade === activeGrade) && s.testTitle.includes(tag)
    );
  };

  const getDeProgress = (de: DeCk1, deIdx: number) => {
    const done = ([1, 2, 3, 4] as const).filter(b => isStepDone(de, deIdx, b));
    return { done, percent: Math.round((done.length / 4) * 100) };
  };

  const getMockHistory = (de: DeCk1, deIdx: number): MockAttempt[] => {
    const localList = localState.mockHistory[de.id] || [];
    const tag = `Đề ${deIdx + 1} - Bước 4`;
    const fromSubs: MockAttempt[] = submissions
      .filter(s => s.testTitle?.startsWith(DAU_NOI_CK1) && (!s.grade || s.grade === activeGrade) && s.testTitle.includes(tag))
      .map(s => {
        const diem2 = Math.round((Number(s.score) / 5) * 4) / 4;
        const diem20 = Math.round(Number(s.score) * 2 * 2) / 2;
        return {
          at: s.submittedAt,
          diem2,
          diem20,
          muc: diem2 >= 1.75 ? 'Xuất sắc' : diem2 >= 1.5 ? 'Giỏi' : diem2 >= 1.25 ? 'Khá' : diem2 >= 1 ? 'Đạt' : 'Cần cố gắng',
        };
      });
    const combined = [...fromSubs];
    for (const item of localList) {
      if (!combined.some(x => Math.abs(new Date(x.at).getTime() - new Date(item.at).getTime()) < 5000)) {
        combined.push(item);
      }
    }
    return combined.sort((a, b) => (a.at < b.at ? 1 : -1));
  };

  const recordStepAchieved = (
    de: DeCk1,
    deIdx: number,
    step: 1 | 2 | 3 | 4,
    score10: number,
    correctCount: number,
    totalQuestions: number,
    timeSpentSeconds: number,
    extraNote?: string
  ) => {
    const alreadyDone = (localState.stepsDone[de.id] || []).includes(step);
    updateLocal(prev => {
      const cur = prev.stepsDone[de.id] || [];
      return {
        ...prev,
        stepsDone: { ...prev.stepsDone, [de.id]: cur.includes(step) ? cur : [...cur, step] },
      };
    });

    if (!student) return;
    // Với Bước 1-3 chỉ ghi submission khi mới đạt lần đầu; Bước 4 (Thi thử) lưu mỗi lượt thi để xem lịch sử tiến bộ
    if (step !== 4 && alreadyDone) return;

    const stepInfo = data?.loTrinh.find(x => x.buoc === step);
    const stepName = stepInfo?.ten || `Bước ${step}`;
    const title = extraNote
      ? `${DAU_NOI_CK1} Lớp ${activeGrade} - Đề ${deIdx + 1} - Bước ${step}: ${stepName} (${extraNote})`
      : `${DAU_NOI_CK1} Lớp ${activeGrade} - Đề ${deIdx + 1} - Bước ${step}: ${stepName}`;

    studentGradebookService.recordSubmission({
      studentId: student.id,
      studentCode: student.studentCode,
      studentName: student.name,
      classId: student.classId,
      className: student.className,
      grade: activeGrade,
      testType: 'online_quiz',
      unitNumber: 0,
      unitTitle: 'Ôn luyện Nói cuối HK1',
      testTitle: title,
      score: Math.round(score10 * 10) / 10,
      correctCount,
      totalQuestions,
      timeSpentSeconds: Math.max(15, Math.round(timeSpentSeconds)),
    });
    onSaved();
  };

  const toggleAccent = () => {
    const next: VoiceAccent = accent === 'US' ? 'UK' : 'US';
    setAccent(next);
    audioPronunciationService.setAccent(next);
  };

  if (student && student.studyTrack === 'hsg') {
    return (
      <section className="rounded-2xl bg-white border border-[#cddcf6] p-5 text-slate-900 space-y-3">
        <p className="font-bold">Em đang học chương trình Ôn thi HSG nên không cần làm phần Ôn luyện Nói cuối HK1 này.</p>
        <button type="button" onClick={onHome} className="min-h-[44px] px-4 rounded-xl bg-[#1d4ed8] text-white font-bold cursor-pointer">
          Về lộ trình của em
        </button>
      </section>
    );
  }

  if (student && lockedGrade === null) {
    return (
      <section className="rounded-2xl bg-white border border-[#cddcf6] p-5 text-slate-900 space-y-3">
        <p className="font-bold">Mục Ôn luyện Nói cuối HK1 hiện dành cho học sinh lớp 6 và lớp 8.</p>
        <button type="button" onClick={onHome} className="min-h-[44px] px-4 rounded-xl bg-[#1d4ed8] text-white font-bold cursor-pointer">
          Về lộ trình của em
        </button>
      </section>
    );
  }

  if (loadErr) {
    return (
      <p className="rounded-xl bg-white border border-red-700 p-4 font-semibold text-slate-900">
        Chưa tải được dữ liệu Ôn luyện Nói cuối HK1.
        <button type="button" onClick={taiData} className="ml-2 min-h-[44px] px-4 rounded-xl bg-[#1d4ed8] text-white cursor-pointer">
          Tải lại
        </button>
      </p>
    );
  }

  if (!data || !gradeData) {
    return <p className="py-10 text-center text-slate-700 font-semibold">Đang mở mục Ôn luyện Nói cuối HK1…</p>;
  }

  const khungCauList = currentDe?.khungCau || gradeData.khungCau || [];

  // Đang làm bài toàn màn hình (Bước 1, 2, 3 hoặc Bước 4)
  if (currentDe && selectedDeIdx !== null && practiceStep !== null) {
    if (practiceStep === 4) {
      return (
        <MockExamRunner
          de={currentDe}
          deIdx={selectedDeIdx}
          grade={activeGrade}
          accent={accent}
          onToggleAccent={toggleAccent}
          onThoat={() => {
            stopSpeech();
            setPracticeStep(null);
          }}
          onFinished={(kq, timeSec) => {
            const diem2 = kq.tieuChi.reduce((a, t) => a + diemPhuLuc(t.diem), 0);
            const attempt: MockAttempt = {
              at: new Date().toISOString(),
              diem2,
              diem20: kq.tong,
              muc: kq.muc,
            };
            updateLocal(prev => ({
              ...prev,
              mockHistory: {
                ...prev.mockHistory,
                [currentDe.id]: [attempt, ...(prev.mockHistory[currentDe.id] || [])].slice(0, 30),
              },
            }));
            recordStepAchieved(
              currentDe,
              selectedDeIdx,
              4,
              diem2 * 5,
              Math.round(diem2 * 4),
              8,
              timeSec,
              `${vn(diem2)}/2 điểm`
            );
          }}
        />
      );
    }

    return (
      <StepPracticeRunner
        step={practiceStep}
        de={currentDe}
        deIdx={selectedDeIdx}
        grade={activeGrade}
        khungCau={khungCauList}
        accent={accent}
        onToggleAccent={toggleAccent}
        loTrinh={data.loTrinh}
        localState={localState}
        onUpdateLocal={updateLocal}
        onStepPassed={(step, score10, correct, total, timeSec) => {
          recordStepAchieved(currentDe, selectedDeIdx, step, score10, correct, total, timeSec);
        }}
        onNextStep={next => {
          stopSpeech();
          if (next === 4) setActiveTab('thi');
          setPracticeStep(next);
        }}
        onThoat={() => {
          stopSpeech();
          setPracticeStep(null);
        }}
      />
    );
  }

  // Màn hình chọn 2 TAB trong 1 đề
  if (currentDe && selectedDeIdx !== null) {
    const prog = getDeProgress(currentDe, selectedDeIdx);
    const step1Done = isStepDone(currentDe, selectedDeIdx, 1);
    const step2Done = isStepDone(currentDe, selectedDeIdx, 2);
    const manualMax = unlockedStep[currentDe.id] || 1;
    const isUnlocked = (b: 1 | 2 | 3) => {
      if (b === 1) return true;
      if (b === 2) return step1Done || manualMax >= 2;
      return (step1Done && step2Done) || step2Done || manualMax >= 3;
    };
    const history = getMockHistory(currentDe, selectedDeIdx);

    return (
      <section className="space-y-4 text-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedDeIdx(null);
              setActiveTab('on');
            }}
            className="inline-flex items-center gap-1.5 min-h-[44px] font-bold text-[#1d4ed8] cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" /> Danh sách 2 đề lớp {activeGrade}
          </button>
          <button
            type="button"
            onClick={toggleAccent}
            className="min-h-[40px] px-3 rounded-xl border border-[#cddcf6] bg-white text-sm font-bold text-[#10245c] cursor-pointer"
          >
            Giọng đọc: {accent === 'UK' ? 'Anh - Anh (en-GB)' : 'Anh - Mỹ (en-US)'}
          </button>
        </div>

        {/* Thẻ đề đang chọn */}
        <div className="rounded-2xl bg-white border border-[#cddcf6] p-4 flex flex-col sm:flex-row gap-4 items-start">
          <img
            src={`/kiem-tra-noi/${currentDe.tranh}`}
            alt={currentDe.ten}
            className="w-full sm:w-44 h-36 object-cover rounded-xl border border-slate-200 bg-slate-50 shrink-0"
          />
          <div className="flex-1 min-w-0 space-y-2 w-full">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#eef4ff] text-[#1d4ed8] text-xs font-extrabold">
              Tiếng Anh {activeGrade} • {currentDe.chuDiem}
            </span>
            <h2 className="text-lg sm:text-xl font-black text-[#10245c] leading-snug">{currentDe.ten}</h2>
            <div className="space-y-1">
              <div className="flex justify-between text-sm font-bold">
                <span className="text-slate-600">Tiến độ hoàn thành</span>
                <span className="text-[#047857] tabular-nums">{prog.done.length}/4 bước ({prog.percent}%)</span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full rounded-full transition-[width] duration-500"
                  style={{ width: `${prog.percent}%`, background: prog.percent === 100 ? '#047857' : '#1d4ed8' }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 2 TAB Ở ĐẦU TRANG ĐỀ */}
        <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Chế độ học đề nói">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'on'}
            onClick={() => setActiveTab('on')}
            className={`min-h-[68px] rounded-2xl border-2 p-3 text-left transition cursor-pointer ${
              activeTab === 'on'
                ? 'bg-[#1d4ed8] border-[#1d4ed8] text-white shadow-sm'
                : 'bg-white border-[#cddcf6] text-slate-900 hover:bg-[#f5f8ff]'
            }`}
          >
            <span className="flex items-center gap-1.5 font-black text-base sm:text-lg">
              <BookOpen className="w-5 h-5 shrink-0" />
              <span>Ôn luyện nói</span>
            </span>
            <span className={`block text-xs sm:text-sm mt-0.5 ${activeTab === 'on' ? 'text-blue-100' : 'text-slate-600'}`}>
              Đọc theo câu mẫu và gợi ý
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'thi'}
            onClick={() => setActiveTab('thi')}
            className={`min-h-[68px] rounded-2xl border-2 p-3 text-left transition cursor-pointer ${
              activeTab === 'thi'
                ? 'bg-[#be185d] border-[#be185d] text-white shadow-sm'
                : 'bg-white border-[#cddcf6] text-slate-900 hover:bg-rose-50'
            }`}
          >
            <span className="flex items-center gap-1.5 font-black text-base sm:text-lg">
              <Award className="w-5 h-5 shrink-0" />
              <span>Kiểm tra nói</span>
            </span>
            <span className={`block text-xs sm:text-sm mt-0.5 ${activeTab === 'thi' ? 'text-rose-100' : 'text-slate-600'}`}>
              Tự nói và chấm điểm ngay
            </span>
          </button>
        </div>

        {/* NỘI DUNG TAB 1: ÔN LUYỆN NÓI (BƯỚC 1–3) */}
        {activeTab === 'on' && (
          <div className="space-y-3" role="tabpanel" aria-label="Ôn luyện nói">
            {([1, 2, 3] as const).map(b => {
              const info = data.loTrinh.find(x => x.buoc === b)!;
              const done = isStepDone(currentDe, selectedDeIdx, b);
              const unlocked = isUnlocked(b);
              const qLen = currentDe.cauHoi.length;
              const progressLabel =
                b === 1
                  ? `${currentDe.cauHoi.filter((_, qi) => (localState.b1Counts[currentDe.id]?.[qi] || 0) >= 3).length}/${qLen} câu đủ 3 lần`
                  : b === 2
                    ? `${currentDe.cauHoi.filter((_, qi) => (localState.b2Best[currentDe.id]?.[qi] || 0) >= 60).length}/${qLen} câu đạt`
                    : `${currentDe.cauHoi.filter((_, qi) => (localState.b3Best[currentDe.id]?.[qi] || 0) >= 60).length}/${qLen} câu ≥ 60%`;

              return (
                <div
                  key={b}
                  className={`rounded-2xl bg-white border-2 p-4 space-y-3 ${
                    done ? 'border-emerald-600' : unlocked ? 'border-[#1d4ed8]' : 'border-slate-200 bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-full shrink-0 grid place-items-center font-black text-base ${
                          done
                            ? 'bg-emerald-700 text-white'
                            : unlocked
                              ? 'bg-[#1d4ed8] text-white'
                              : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {done ? <Check className="w-5 h-5" /> : unlocked ? b : <Lock className="w-4 h-4" />}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-base sm:text-lg font-black text-[#10245c]">
                          Bước {b}: {info.ten}
                        </h3>
                        <p className="text-sm text-slate-700 mt-0.5">{info.moTa}</p>
                        <p className="text-xs font-bold text-slate-600 mt-1">
                          Mục tiêu: {info.dat} • <span className={done ? 'text-emerald-700' : 'text-[#1d4ed8]'}>{done ? 'Đã đạt' : progressLabel}</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {unlocked ? (
                      <button
                        type="button"
                        onClick={() => setPracticeStep(b)}
                        className={`min-h-[46px] flex-1 px-4 rounded-xl font-extrabold text-sm sm:text-base cursor-pointer inline-flex items-center justify-center gap-2 ${
                          done ? 'border-2 border-emerald-700 text-emerald-800 bg-emerald-50' : 'bg-[#1d4ed8] text-white'
                        }`}
                      >
                        <span>{done ? `Ôn lại Bước ${b}` : `Bắt đầu Bước ${b}`}</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <>
                        <span className="flex-1 min-h-[44px] px-3 rounded-xl bg-slate-100 text-slate-600 text-sm font-semibold inline-flex items-center">
                          Hoàn thành Bước {b - 1} để mở
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setUnlockedStep(prev => ({ ...prev, [currentDe.id]: Math.max(prev[currentDe.id] || 1, b) }));
                            setPracticeStep(b);
                          }}
                          className="min-h-[44px] px-3.5 rounded-xl border-2 border-[#1d4ed8] text-[#1d4ed8] bg-white font-bold text-sm cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <Unlock className="w-4 h-4" />
                          <span>Thử bước sau</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* NỘI DUNG TAB 2: KIỂM TRA NÓI (BƯỚC 4 THI THỬ - KHÔNG KHÓA) */}
        {activeTab === 'thi' && (
          <div className="space-y-4" role="tabpanel" aria-label="Kiểm tra nói">
            {!step1Done && (
              <div className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-sm sm:text-base font-bold text-amber-950">
                  💡 Em nên ôn ở tab Ôn luyện nói trước nhé để quen câu hỏi và câu mẫu trước khi thi thử.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('on')}
                  className="min-h-[42px] px-4 rounded-xl bg-white border border-amber-400 text-amber-950 font-bold text-sm cursor-pointer shrink-0"
                >
                  Sang Ôn luyện nói
                </button>
              </div>
            )}

            <div className="rounded-2xl bg-white border-2 border-[#be185d] p-4 sm:p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-rose-50 text-[#be185d] text-xs font-extrabold border border-rose-200">
                    Bước 4 • Thi thử như thi thật
                  </span>
                  <h3 className="text-lg sm:text-xl font-black text-[#10245c] mt-1">
                    Kiểm tra nói theo định dạng Phụ lục 2
                  </h3>
                </div>
                {history.length > 0 && (
                  <span className="text-right shrink-0">
                    <b className="block text-xl text-[#be185d] tabular-nums">
                      {vn(Math.max(...history.map(h => h.diem2)))}/2
                    </b>
                    <span className="text-xs text-slate-600">Cao nhất</span>
                  </span>
                )}
              </div>

              <ul className="text-sm text-slate-700 space-y-1 list-disc pl-5">
                <li>Thứ tự: <b>Opening</b> (chào hỏi) → <b>Phase 1</b> (có 30 giây chuẩn bị) → <b>Phase 2</b> → <b>Closing</b>.</li>
                <li>Giám khảo ảo đọc câu hỏi bằng tiếng Anh; nếu em im lặng 8 giây sẽ tự động đọc câu gợi ý Back-up.</li>
                <li>Chấm ngay theo 4 tiêu chí × 0,5 = <b>2 điểm</b> và tô màu xanh/đỏ các từ nói đúng/sai.</li>
              </ul>

              {!getSR() && (
                <p className="rounded-xl border border-amber-400 bg-amber-50 px-3 py-2 text-sm text-amber-950 font-semibold">
                  Trình duyệt này chưa hỗ trợ nhận dạng giọng nói. Em hãy mở dekiemtraso.com bằng Chrome, Edge hoặc Safari để thi thử nhé.
                </p>
              )}

              <button
                type="button"
                disabled={!getSR()}
                onClick={() => setPracticeStep(4)}
                className="w-full min-h-[52px] rounded-xl bg-[#be185d] text-white font-extrabold text-base sm:text-lg cursor-pointer disabled:opacity-45 inline-flex items-center justify-center gap-2"
              >
                <Mic className="w-5 h-5" />
                <span>Bắt đầu kiểm tra nói</span>
              </button>
            </div>

            {/* Lịch sử các lần kiểm tra nói */}
            <CachOnNoiHieuQua defaultOpen={false} />

            <div className="rounded-2xl bg-white border border-[#cddcf6] p-4 space-y-2.5">
              <h4 className="font-extrabold text-[#10245c] flex items-center gap-2">
                <History className="w-4 h-4 text-[#be185d]" />
                <span>Lịch sử các lần kiểm tra nói ({history.length})</span>
              </h4>
              {history.length === 0 ? (
                <p className="text-sm text-slate-600">Chưa có lượt thi thử nào cho đề này. Bấm "Bắt đầu kiểm tra nói" để thử sức ngay!</p>
              ) : (
                <ul className="divide-y divide-slate-200">
                  {history.slice(0, 15).map((item, idx) => (
                    <li key={idx} className="py-2 flex items-center justify-between gap-3 text-sm">
                      <span className="text-slate-700">
                        {new Date(item.at).toLocaleString('vi-VN', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}{' '}
                        • <span className="text-slate-500">{item.muc}</span>
                      </span>
                      <b className="text-base text-[#be185d] tabular-nums whitespace-nowrap">
                        {vn(item.diem2)}/2 điểm
                      </b>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </section>
    );
  }

  // Màn hình chính của mục Ôn luyện Nói cuối HK1
  const totalStepsAll = deList.reduce((acc, de, idx) => acc + getDeProgress(de, idx).done.length, 0);
  const maxStepsAll = deList.length * 4 || 8;
  const overallPercent = Math.round((totalStepsAll / maxStepsAll) * 100);

  return (
    <section className="space-y-5 text-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onHome}
          className="inline-flex items-center gap-1.5 min-h-[44px] font-bold text-[#1d4ed8] cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" /> Trang chính
        </button>

        {!lockedGrade && (
          <div className="flex gap-1.5" role="group" aria-label="Chọn khối">
            {([6, 8] as const).map(g => (
              <button
                key={g}
                type="button"
                aria-pressed={activeGrade === g}
                onClick={() => {
                  setSelectedGrade(g);
                  setSelectedDeIdx(null);
                  setPracticeStep(null);
                }}
                className={`min-h-[40px] px-3.5 rounded-xl border-2 font-bold text-sm cursor-pointer ${
                  activeGrade === g ? 'bg-[#1d4ed8] border-[#1d4ed8] text-white' : 'bg-white border-slate-300 text-slate-800'
                }`}
              >
                Lớp {g}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Tiêu đề + 2 nút Tải đề Word về học */}
      <div className="rounded-2xl bg-white border-2 border-[#cddcf6] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#eef4ff] text-[#1d4ed8] text-xs font-extrabold">
              Tiếng Anh {activeGrade} • Cuối học kì I
            </span>
            <h2 className="text-xl sm:text-2xl font-black text-[#10245c] mt-1">
              Ôn luyện Nói cuối HK1 (Lớp {activeGrade})
            </h2>
            <p className="text-sm text-slate-700 mt-0.5">
              Lộ trình 4 bước từ dễ đến khó: nghe đọc theo, đọc có gợi ý, nói theo khung câu và thi thử chấm điểm ngay.
            </p>
          </div>
          <div className="text-right shrink-0">
            <b className="text-2xl font-black text-[#1d4ed8] tabular-nums">{overallPercent}%</b>
            <span className="block text-xs font-semibold text-slate-600">{totalStepsAll}/{maxStepsAll} bước</span>
          </div>
        </div>

        {/* 2 nút Tải đề Word về học (Lớp 6 & Lớp 8) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {([6, 8] as const).map(g => {
            const isMine = g === activeGrade;
            return (
              <a
                key={g}
                href={WORD_FILES[g].href}
                download
                className={`min-h-[48px] px-4 py-2.5 rounded-xl font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition ${
                  isMine
                    ? 'bg-[#1d4ed8] hover:bg-blue-800 text-white shadow-xs'
                    : 'bg-white hover:bg-slate-50 border-2 border-[#cddcf6] text-[#10245c]'
                }`}
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Tải đề Word về học (Lớp {g})</span>
              </a>
            );
          })}
        </div>
      </div>

      <CachOnNoiHieuQua defaultOpen />

      {/* Danh sách 2 đề của khối */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {deList.map((de, idx) => {
          const prog = getDeProgress(de, idx);
          const hist = getMockHistory(de, idx);
          const best2 = hist.length ? Math.max(...hist.map(h => h.diem2)) : null;

          return (
            <article
              key={de.id}
              className="rounded-2xl bg-white border-2 border-[#cddcf6] overflow-hidden flex flex-col justify-between shadow-2xs"
            >
              <div>
                <div className="relative bg-slate-100">
                  <img
                    src={`/kiem-tra-noi/${de.tranh}`}
                    alt={de.ten}
                    className="w-full h-44 object-cover"
                  />
                  {best2 !== null && (
                    <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-white/95 border border-[#be185d] text-[#be185d] text-xs font-black tabular-nums shadow-xs">
                      Thi thử: {vn(best2)}/2 đ
                    </span>
                  )}
                </div>

                <div className="p-4 space-y-2.5">
                  <p className="text-xs font-extrabold text-[#1d4ed8] uppercase tracking-wide">
                    {de.chuDiem}
                  </p>
                  <h3 className="text-base sm:text-lg font-black text-[#10245c] leading-snug">
                    {de.ten}
                  </h3>

                  {/* Thanh tiến độ % */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs font-bold text-slate-600">
                      <span>Tiến độ ôn &amp; thi</span>
                      <span className="text-[#047857] tabular-nums">{prog.percent}% ({prog.done.length}/4 bước)</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-[width] duration-500"
                        style={{ width: `${prog.percent}%`, background: prog.percent === 100 ? '#047857' : '#1d4ed8' }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-4 pb-4 pt-1 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDeIdx(idx);
                    setActiveTab('on');
                  }}
                  className="flex-1 min-h-[46px] px-3 rounded-xl bg-[#1d4ed8] text-white font-extrabold text-sm cursor-pointer"
                >
                  Ôn luyện nói
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDeIdx(idx);
                    setActiveTab('thi');
                  }}
                  className="min-h-[46px] px-3.5 rounded-xl border-2 border-[#be185d] text-[#be185d] bg-white font-extrabold text-sm cursor-pointer"
                >
                  Kiểm tra nói
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

/* ============================================================================
   TRÌNH ÔN LUYỆN BƯỚC 1–3 (CHẾ ĐỘ TOÀN MÀN HÌNH PhongLamBai)
   ============================================================================ */
interface StepPracticeProps {
  step: 1 | 2 | 3;
  de: DeCk1;
  deIdx: number;
  grade: 6 | 8;
  khungCau: string[];
  accent: VoiceAccent;
  onToggleAccent: () => void;
  loTrinh: BuocInfo[];
  localState: LocalCk1State;
  onUpdateLocal: (fn: (p: LocalCk1State) => LocalCk1State) => void;
  onStepPassed: (step: 1 | 2 | 3, score10: number, correct: number, total: number, timeSec: number) => void;
  onNextStep: (next: 2 | 3 | 4) => void;
  onThoat: () => void;
}

const StepPracticeRunner: React.FC<StepPracticeProps> = ({
  step, de, grade, khungCau, accent, onToggleAccent,
  localState, onUpdateLocal, onStepPassed, onNextStep, onThoat,
}) => {
  const [qi, setQi] = useState(0);
  const [showSample, setShowSample] = useState(false); // Cho Bước 3: xem câu mẫu (cơ bản + mở rộng)
  const [showAdvanced, setShowAdvanced] = useState(false); // Cho Bước 1-2: "Câu mẫu khá – giỏi"
  const [revealedHints, setRevealedHints] = useState(0); // Cho Bước 2: mở từng từ gợi ý
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [micErr, setMicErr] = useState('');
  const [lastResult, setLastResult] = useState<{
    nghe: string;
    phan: number;
    tu?: { chu: string; mau: 'dung' | 'gan' | 'sai' }[];
    loiNguPhap?: string[];
  } | null>(null);
  const [stepFinishedBanner, setStepFinishedBanner] = useState(false);

  const startedAt = useRef(Date.now());
  const recRef = useRef<any>(null);
  const aliveRef = useRef(true);
  const SR = getSR();
  const q = de.cauHoi[qi];
  const deNoi = useMemo(() => toDeNoi(de, grade), [de, grade]);

  useEffect(() => {
    aliveRef.current = true;
    startedAt.current = Date.now();
    return () => {
      aliveRef.current = false;
      try {
        recRef.current?.abort?.();
      } catch {
        /* bỏ qua */
      }
      stopSpeech();
    };
  }, [step, de.id]);

  // Reset per-question ephemeral state when switching question or step
  useEffect(() => {
    try {
      const cur = recRef.current;
      recRef.current = null;
      cur?.abort?.();
    } catch {
      /* bỏ qua */
    }
    setListening(false);
    setInterim('');
    setMicErr('');
    setLastResult(null);
    setShowSample(false);
    setShowAdvanced(false);
    setRevealedHints(0);
    stopSpeech();
  }, [qi, step]);

  const blanks = useMemo(() => taoChoTrong(q.coBan), [q.coBan]);

  const countDoneForQ = (idx: number): number => {
    if (step === 1) return localState.b1Counts[de.id]?.[idx] || 0;
    if (step === 2) return (localState.b2Best[de.id]?.[idx] || 0) >= 60 ? 1 : 0;
    return (localState.b3Best[de.id]?.[idx] || 0) >= 60 ? 1 : 0;
  };

  const isQDone = (idx: number) => (step === 1 ? countDoneForQ(idx) >= 3 : countDoneForQ(idx) >= 1);
  const doneCountAll = de.cauHoi.filter((_, idx) => isQDone(idx)).length;
  const allDone = doneCountAll === de.cauHoi.length;

  // HS tự bấm nút vuông để dừng: không tự ngắt khi em ngừng giữa các câu
  const manualStopRef = useRef(false);
  const forceFinishRef = useRef<((r: any) => void) | null>(null);
  const stopMic = () => {
    manualStopRef.current = true;
    const r = recRef.current;
    try {
      r?.stop();
    } catch {
      /* bỏ qua */
    }
    // iPhone (WebKit: Safari, Cốc Cốc, Chrome iOS) đôi khi không báo onend sau stop() → nút treo.
    // Sau 1,2 giây chưa kết thúc thì abort() và tự chốt kết quả.
    window.setTimeout(() => {
      if (r && recRef.current === r) {
        try {
          r.abort?.();
        } catch {
          /* bỏ qua */
        }
        forceFinishRef.current?.(r);
      }
    }, 1200);
  };

  const markStepCompleteIfAllDone = (updated: LocalCk1State) => {
    const okAll = de.cauHoi.every((_, idx) => {
      if (step === 1) return (updated.b1Counts[de.id]?.[idx] || 0) >= 3;
      if (step === 2) return (updated.b2Best[de.id]?.[idx] || 0) >= 60;
      return (updated.b3Best[de.id]?.[idx] || 0) >= 60;
    });
    if (!okAll) return;

    const elapsed = Math.round((Date.now() - startedAt.current) / 1000);
    const avgScore10 =
      step === 1
        ? 10
        : step === 2
          ? Math.round(
              (de.cauHoi.reduce((a, _, idx) => a + (updated.b2Best[de.id]?.[idx] || 0), 0) / de.cauHoi.length) / 10 * 10
            ) / 10
          : Math.round(
              (de.cauHoi.reduce((a, _, idx) => a + (updated.b3Best[de.id]?.[idx] || 0), 0) / de.cauHoi.length) / 10 * 10
            ) / 10;

    setStepFinishedBanner(true);
    onStepPassed(step, Math.max(6, avgScore10), de.cauHoi.length, de.cauHoi.length, elapsed);
  };

  const handleSpoken = (heard: string, confidence: number | null) => {
    if (!heard.trim()) {
      setMicErr('Máy chưa nghe thấy tiếng. Em bấm micro và nói rõ hơn nhé.');
      return;
    }

    if (step === 1) {
      const kq = chamBienThe(q.coBan, heard);
      setLastResult({ nghe: heard, phan: kq.phan, tu: kq.tu });
      // Đếm 1 lần khi đọc được >= 35% (hợp với HS yếu đang tập đọc theo)
      if (kq.phan >= 35 || heard.trim().split(/\s+/).length >= 2) {
        onUpdateLocal(prev => {
          const curMap = prev.b1Counts[de.id] || {};
          const nextVal = Math.min(3, (curMap[qi] || 0) + 1);
          const next: LocalCk1State = {
            ...prev,
            b1Counts: { ...prev.b1Counts, [de.id]: { ...curMap, [qi]: nextVal } },
          };
          window.setTimeout(() => markStepCompleteIfAllDone(next), 0);
          return next;
        });
      }
      return;
    }

    if (step === 2) {
      const kq = chamBienThe(q.coBan, heard);
      setLastResult({ nghe: heard, phan: kq.phan, tu: kq.tu });
      if (kq.phan >= 60) {
        onUpdateLocal(prev => {
          const curMap = prev.b2Best[de.id] || {};
          const next: LocalCk1State = {
            ...prev,
            b2Best: { ...prev.b2Best, [de.id]: { ...curMap, [qi]: Math.max(curMap[qi] || 0, kq.phan) } },
          };
          window.setTimeout(() => markStepCompleteIfAllDone(next), 0);
          return next;
        });
      }
      return;
    }

    // Bước 3: Chấm bằng chamNoi.ts, đạt >= 60%
    const singleDe: DeNoi = { ...deNoi, q: [deNoi.q[qi]] };
    const tl: TraLoi[] = [{ nghe: heard, ro: confidence, cho: 2, goiY: false }];
    const kqNoi = chamBaiNoi(singleDe, tl, grade);
    const pronPercent = Math.round((kqNoi.tieuChi[2].diem / 5) * 100);
    const taskOk = kqNoi.cau[0]?.dat >= 0.35;
    const effectivePercent = taskOk ? pronPercent : Math.min(45, pronPercent);

    setLastResult({
      nghe: heard,
      phan: effectivePercent,
      loiNguPhap: kqNoi.cau[0]?.loi || [],
    });

    if (effectivePercent >= 60) {
      onUpdateLocal(prev => {
        const curMap = prev.b3Best[de.id] || {};
        const next: LocalCk1State = {
          ...prev,
          b3Best: { ...prev.b3Best, [de.id]: { ...curMap, [qi]: Math.max(curMap[qi] || 0, effectivePercent) } },
        };
        window.setTimeout(() => markStepCompleteIfAllDone(next), 0);
        return next;
      });
    }
  };

  const startMic = () => {
    if (!SR) return;
    stopSpeech();
    setMicErr('');
    setInterim('');
    manualStopRef.current = false;
    const lang = accent === 'UK' ? 'en-GB' : 'en-US';
    const startedAt = Date.now();
    // Giới hạn an toàn: HS quên bấm dừng thì máy tự dừng
    const maxMs = step === 3 && grade === 8 && q.phase === 1 ? 90000 : 60000;

    let finalJoined = ''; // các đoạn đã chốt từ những lần nghe trước
    let segFinal = '';
    let segInterim = '';
    const confs: number[] = [];
    let hasErr = false;
    let fatalErr = false;

    const joinAll = () => `${finalJoined} ${segFinal} ${segInterim}`.replace(/\s+/g, ' ').trim();

    const finish = (r: any) => {
      if (recRef.current === r) recRef.current = null;
      setListening(false);
      const text = joinAll();
      if (text) {
        const conf = confs.length ? confs.reduce((x, y) => x + y, 0) / confs.length : null;
        handleSpoken(text, conf);
      } else if (!hasErr) {
        setMicErr('Máy chưa nghe thấy gì. Em bấm micro rồi nói ngay nhé.');
      }
    };
    forceFinishRef.current = finish;

    const startSegment = () => {
      const r = new SR();
      recRef.current = r;
      r.lang = lang;
      r.interimResults = true;
      r.maxAlternatives = 3;
      r.continuous = true;
      segFinal = '';
      segInterim = '';

      r.onresult = (e: any) => {
        let fin = '';
        let itm = '';
        for (let i = 0; i < e.results.length; i++) {
          const res = e.results[i];
          if (res.isFinal) {
            fin += ' ' + res[0].transcript;
            const c = Number(res[0].confidence || 0);
            if (c > 0 && i >= e.resultIndex) confs.push(c);
          } else itm += ' ' + res[0].transcript;
        }
        segFinal = fin.trim();
        segInterim = itm.trim();
        if (aliveRef.current) setInterim(joinAll());
      };

      r.onerror = (e: any) => {
        // 'no-speech' / 'aborted' khi em ngừng nói: không coi là lỗi, cứ nghe tiếp
        if (e.error === 'no-speech' || e.error === 'aborted') return;
        hasErr = true;
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture') fatalErr = true;
        if (aliveRef.current) setMicErr(loiMic(e.error));
      };

      r.onend = () => {
        if (!aliveRef.current || recRef.current !== r) return; // đã chuyển câu/bước
        finalJoined = joinAll();
        segFinal = '';
        segInterim = '';
        const timeUp = Date.now() - startedAt >= maxMs;
        if (manualStopRef.current || fatalErr || timeUp) {
          finish(r);
          return;
        }
        // Trình duyệt tự ngắt sau một quãng im lặng: mở lại micro, giữ nguyên phần đã nói
        try {
          startSegment();
        } catch {
          finish(r);
        }
      };

      r.start();
    };

    try {
      startSegment();
      setListening(true);
      window.setTimeout(() => {
        if (recRef.current) stopMic();
      }, maxMs);
    } catch {
      setMicErr('Chưa bật được micro, em thử lại nhé.');
    }
  };

  // Fallback chỉ dùng cho Bước 1 & 2 nếu trình duyệt không hỗ trợ SpeechRecognition (ví dụ WebView Zalo)
  const markManualReadStep1 = () => {
    onUpdateLocal(prev => {
      const curMap = prev.b1Counts[de.id] || {};
      const nextVal = Math.min(3, (curMap[qi] || 0) + 1);
      const next: LocalCk1State = {
        ...prev,
        b1Counts: { ...prev.b1Counts, [de.id]: { ...curMap, [qi]: nextVal } },
      };
      window.setTimeout(() => markStepCompleteIfAllDone(next), 0);
      return next;
    });
  };

  const b1Count = localState.b1Counts[de.id]?.[qi] || 0;
  const stepTitle =
    step === 1 ? 'Bước 1: Nghe và đọc theo' : step === 2 ? 'Bước 2: Đọc có gợi ý' : 'Bước 3: Trả lời bằng khung câu';
  const showPic = q.phase === 1 ? de.tranh : de.tranh2 || de.tranh;

  return (
    <PhongLamBai
      mo
      phongTo
      ten={stepTitle}
      daLam={[doneCountAll, de.cauHoi.length]}
      onThoat={onThoat}
      dau={`${step}-${qi}`}
      phu={
        <button
          type="button"
          onClick={onToggleAccent}
          className="phong-nut text-xs sm:text-sm"
          aria-label="Đổi giọng đọc Anh Mỹ hoặc Anh Anh"
        >
          {accent}
        </button>
      }
    >
      <section className="space-y-4 text-slate-900">
        {/* Thanh câu hỏi */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-extrabold text-[#10245c]">
            {de.dang === 'topic+options' ? (q.phase === 1 ? 'Phase 1: Topic Talk' : 'Phase 2: Chọn A/B/C') : `Phase ${q.phase}`} • Câu {qi + 1}/{de.cauHoi.length}
          </span>
          <div className="flex gap-1.5 flex-wrap">
            {de.cauHoi.map((_, idx) => {
              const ok = isQDone(idx);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setQi(idx)}
                  className={`min-w-[36px] h-9 px-2 rounded-lg font-extrabold text-sm cursor-pointer border-2 ${
                    idx === qi
                      ? 'bg-[#1d4ed8] border-[#1d4ed8] text-white'
                      : ok
                        ? 'bg-emerald-50 border-emerald-600 text-emerald-800'
                        : 'bg-white border-slate-300 text-slate-700'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* Hoàn thành bước */}
        {(allDone || stepFinishedBanner) && (
          <div className="rounded-2xl border-2 border-emerald-600 bg-emerald-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3" role="status">
            <div>
              <p className="font-black text-emerald-900 text-base sm:text-lg">
                🎉 Chúc mừng em đã hoàn thành Bước {step}!
              </p>
              <p className="text-sm text-emerald-800">
                {step < 3
                  ? `Bước ${step + 1} đã mở khóa. Em sẵn sàng sang bước tiếp theo chưa?`
                  : 'Em đã hoàn thành cả 3 bước ôn luyện! Giờ em có thể sang Tab Kiểm tra nói để thi thử.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNextStep((step + 1) as 2 | 3 | 4)}
              className="min-h-[46px] px-4 rounded-xl bg-emerald-700 text-white font-extrabold text-sm sm:text-base cursor-pointer shrink-0"
            >
              {step < 3 ? `Sang Bước ${step + 1} →` : 'Sang Kiểm tra nói (Thi thử) →'}
            </button>
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-4 items-start">
          {/* Cột trái: Tranh / Thẻ chủ đề / Thẻ lựa chọn */}
          <div className="lg:col-span-5 rounded-2xl bg-white border border-[#cddcf6] overflow-hidden">
            <img
              src={`/kiem-tra-noi/${showPic}`}
              alt={de.ten}
              className="w-full max-h-[34vh] object-contain bg-slate-50"
            />
            {de.dang === 'topic+options' && q.phase === 1 && de.goiYChuDe && (
              <div className="p-3 border-t border-slate-200 space-y-1.5">
                <p className="font-bold text-sm text-[#10245c]">Gợi ý chủ đề:</p>
                <ul className="space-y-1.5 text-sm">
                  {de.goiYChuDe.map((g, i) => (
                    <li key={i}>
                      <span className="font-semibold text-slate-900" lang="en">• {g}</span>
                      {de.goiYChuDeVN?.[i] && (
                        <span className="block text-xs italic text-slate-500 pl-3">{de.goiYChuDeVN[i]}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {de.dang === 'topic+options' && q.phase === 2 && de.luaChon && (
              <div className="p-3 border-t border-slate-200 space-y-1">
                <p className="font-bold text-sm text-[#10245c]">3 lựa chọn:</p>
                <ul className="space-y-1 text-xs sm:text-sm text-slate-800" lang="en">
                  {de.luaChon.map((opt, i) => (
                    <li key={i} className="font-semibold">{opt}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Cột phải: Câu hỏi + Nút nghe + Mic */}
          <div className="lg:col-span-7 rounded-2xl bg-white border-2 border-[#1d4ed8] p-4 space-y-4">
            {/* Câu hỏi */}
            <div className="space-y-1 border-b border-slate-200 pb-3">
              {q.loiDan && (
                <div className="mb-2 rounded-lg bg-[#f5f8ff] px-3 py-2">
                  <p className="text-sm font-semibold text-[#10245c]" lang="en">{q.loiDan}</p>
                  {q.loiDanVN && <p className="text-xs italic text-slate-500 mt-0.5">{q.loiDanVN}</p>}
                </div>
              )}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-base sm:text-lg font-extrabold text-[#10245c]" lang="en">{q.hoi}</p>
                  <p className="text-sm italic text-slate-500 mt-0.5">{q.hoiVN}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void speakWebSpeech(q.hoi, 0.85, accent)}
                  aria-label="Nghe câu hỏi"
                  className="w-11 h-11 shrink-0 rounded-xl bg-[#eef4ff] text-[#1d4ed8] grid place-items-center cursor-pointer"
                >
                  <Volume2 className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* NỘI DUNG RIÊNG TỪNG BƯỚC */}
            {step === 1 && (
              <div className="space-y-3">
                <div className="rounded-xl bg-[#f5f8ff] border border-[#cddcf6] p-3.5 space-y-1">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-extrabold text-[#1d4ed8] uppercase">Câu trả lời cơ bản</span>
                    <span className={`text-xs font-extrabold px-2 py-0.5 rounded-full ${b1Count >= 3 ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-[#1d4ed8]'}`}>
                      Đã đọc: {b1Count}/3 lần
                    </span>
                  </div>
                  <p className="text-base sm:text-lg font-bold text-slate-900 leading-relaxed" lang="en">
                    {lastResult?.tu
                      ? lastResult.tu.map((t, k) => (
                          <span key={k} className={MAU_TU[t.mau]}>{t.chu} </span>
                        ))
                      : q.coBan}
                  </p>
                  <p className="text-sm italic text-slate-500 mt-0.5">{q.coBanVN}</p>
                </div>

                {/* Loa đọc mẫu 0.85 & Chậm 0.6 */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void speakWebSpeech(q.coBan, 0.85, accent)}
                    className="min-h-[46px] flex-1 px-3 rounded-xl border-2 border-[#1d4ed8] text-[#1d4ed8] bg-white font-bold text-sm cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>Nghe mẫu (0.85)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void speakWebSpeech(q.coBan, 0.6, accent)}
                    className="min-h-[46px] flex-1 px-3 rounded-xl border-2 border-[#0f766e] text-[#0f766e] bg-white font-bold text-sm cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <Turtle className="w-4 h-4" />
                    <span>Chậm (0.6)</span>
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3">
                <div className="rounded-xl bg-[#f5f8ff] border border-[#cddcf6] p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#1d4ed8] uppercase">Đọc cả câu điền vào chỗ trống</span>
                    <span className={`text-xs font-extrabold px-2 py-0.5 rounded-full ${isQDone(qi) ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>
                      {isQDone(qi) ? 'Đã đạt' : 'Cần ≥ 60%'}
                    </span>
                  </div>
                  <p className="text-base sm:text-lg font-bold text-slate-900 leading-relaxed" lang="en">
                    {blanks.parts.map((part, idx) =>
                      part.blankIdx === -1 ? (
                        <span key={idx}>{part.text}</span>
                      ) : part.blankIdx < revealedHints ? (
                        <span key={idx} className="inline-block px-1.5 py-0.5 mx-0.5 rounded bg-amber-100 text-amber-900 font-black border border-amber-300">
                          {part.text}
                        </span>
                      ) : (
                        <span key={idx} className="inline-block px-2 mx-0.5 rounded bg-white border-b-2 border-[#1d4ed8] text-[#1d4ed8] font-mono">
                          ____
                        </span>
                      )
                    )}
                  </p>
                  <p className="text-sm italic text-slate-500 mt-0.5">{q.coBanVN}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={revealedHints >= blanks.hidden.length}
                    onClick={() => setRevealedHints(h => Math.min(blanks.hidden.length, h + 1))}
                    className="min-h-[44px] flex-1 px-3 rounded-xl border-2 border-amber-500 text-amber-900 bg-amber-50 font-bold text-sm cursor-pointer disabled:opacity-45 inline-flex items-center justify-center gap-1.5"
                  >
                    <Eye className="w-4 h-4" />
                    <span>
                      Xem gợi ý ({revealedHints}/{blanks.hidden.length} từ)
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void speakWebSpeech(q.coBan, 0.85, accent)}
                    className="min-h-[44px] px-3 rounded-xl border-2 border-[#1d4ed8] text-[#1d4ed8] bg-white font-bold text-sm cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>Nghe mẫu</span>
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-3">
                <div className="rounded-xl bg-[#f5f8ff] border border-[#cddcf6] p-3.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#1d4ed8] uppercase">Khung câu gợi ý</span>
                    <span className={`text-xs font-extrabold px-2 py-0.5 rounded-full ${isQDone(qi) ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>
                      {isQDone(qi) ? `Đạt (${localState.b3Best[de.id]?.[qi] || 60}%)` : 'Cần phát âm ≥ 60%'}
                    </span>
                  </div>
                  <ul className="space-y-1 text-sm sm:text-base font-semibold text-slate-800" lang="en">
                    {khungCau.map((k, idx) => (
                      <li key={idx} className="rounded-lg bg-white px-3 py-1.5 border border-[#dce6fb]">
                        {k}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Nút Xem câu mẫu (cơ bản + mở rộng) */}
                <div>
                  <button
                    type="button"
                    onClick={() => setShowSample(v => !v)}
                    className="min-h-[44px] w-full px-3 rounded-xl border-2 border-slate-300 bg-white font-bold text-sm text-slate-800 cursor-pointer inline-flex items-center justify-center gap-2"
                  >
                    <Eye className="w-4 h-4 text-[#1d4ed8]" />
                    <span>{showSample ? 'Ẩn câu mẫu' : 'Xem câu mẫu (cơ bản + mở rộng)'}</span>
                    <ChevronDown className={`w-4 h-4 transition-transform ${showSample ? 'rotate-180' : ''}`} />
                  </button>
                  {showSample && (
                    <div className="mt-2 rounded-xl border border-emerald-300 bg-emerald-50/70 p-3.5 space-y-3">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-emerald-800 uppercase">Câu mẫu cơ bản</span>
                          <button
                            type="button"
                            onClick={() => void speakWebSpeech(q.coBan, 0.85, accent)}
                            className="text-xs font-bold text-[#1d4ed8] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5" /> Nghe
                          </button>
                        </div>
                        <p className="font-bold text-slate-900 mt-0.5" lang="en">{q.coBan}</p>
                        <p className="text-sm italic text-slate-500 mt-0.5">{q.coBanVN}</p>
                      </div>
                      <div className="border-t border-emerald-200 pt-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-[#be185d] uppercase">Câu mẫu khá – giỏi (mở rộng)</span>
                          <button
                            type="button"
                            onClick={() => void speakWebSpeech(q.moRong, 0.85, accent)}
                            className="text-xs font-bold text-[#1d4ed8] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Volume2 className="w-3.5 h-3.5" /> Nghe
                          </button>
                        </div>
                        <p className="font-bold text-slate-900 mt-0.5" lang="en">{q.moRong}</p>
                        <p className="text-sm italic text-slate-500 mt-0.5">{q.moRongVN}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* KHU VỰC MICRO ĐỌC THEO / TRẢ LỜI */}
            <div className="pt-1 text-center space-y-2.5">
              {!SR ? (
                <div className="rounded-xl border border-amber-400 bg-amber-50 p-3 text-left space-y-2">
                  <p className="text-sm font-semibold text-amber-950">
                    Trình duyệt này chưa chấm giọng nói. Em mở dekiemtraso.com bằng Chrome, Edge hoặc Safari để dùng micro.
                  </p>
                  {step === 1 && (
                    <button
                      type="button"
                      onClick={markManualReadStep1}
                      className="min-h-[42px] px-3 rounded-xl bg-amber-700 text-white font-bold text-sm cursor-pointer"
                    >
                      Tôi đã tự đọc to theo mẫu ({b1Count}/3)
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={listening ? stopMic : startMic}
                    aria-label={listening ? 'Dừng ghi âm' : 'Bấm micro để nói'}
                    className={`w-20 h-20 rounded-full mx-auto grid place-items-center text-white cursor-pointer transition ${
                      listening ? 'bg-red-600 ring-8 ring-red-200' : 'bg-[#be185d] hover:bg-rose-700'
                    }`}
                  >
                    {listening ? <Square className="w-8 h-8 fill-current" /> : <Mic className="w-9 h-9" />}
                  </button>
                  <p className="font-bold text-sm text-slate-700" role="status">
                    {listening
                      ? interim || 'Em nói đi, máy đang nghe…'
                      : step === 1
                        ? 'Bấm micro và đọc to theo mẫu'
                        : step === 2
                          ? 'Bấm micro và đọc cả câu (gồm cả từ bị che)'
                          : 'Bấm micro và tự trả lời bằng khung câu'}
                  </p>
                  <p className="text-xs font-semibold text-slate-500">
                    {listening
                      ? 'Đọc hết cả đoạn, xong bấm nút vuông đỏ để dừng và chấm điểm.'
                      : 'Máy sẽ nghe đến khi em bấm nút dừng – em cứ đọc thong thả từng câu.'}
                  </p>
                </>
              )}

              {micErr && <p className="text-sm font-bold text-red-700" role="alert">{micErr}</p>}

              {lastResult && !listening && (
                <div className="rounded-xl bg-[#f5f8ff] border border-[#cddcf6] p-3 text-left space-y-1.5" role="status">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-base" style={{ color: lastResult.phan >= 60 ? '#047857' : '#b45309' }}>
                      {lastResult.phan}% {lastResult.phan >= 80 ? 'Rất tốt!' : lastResult.phan >= 60 ? 'Đạt yêu cầu!' : 'Em nói lại rõ hơn nhé.'}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700">
                    Máy nghe được: <span className="font-semibold text-slate-900" lang="en">{lastResult.nghe}</span>
                  </p>
                  {lastResult.tu && (
                    <p className="text-sm" lang="en">
                      So với câu mẫu:{' '}
                      {lastResult.tu.map((t, k) => (
                        <span key={k} className={MAU_TU[t.mau]}>{t.chu} </span>
                      ))}
                    </p>
                  )}
                  {lastResult.loiNguPhap && lastResult.loiNguPhap.length > 0 && (
                    <ul className="text-xs text-red-700 font-semibold space-y-0.5">
                      {lastResult.loiNguPhap.map(l => <li key={l}>• {l}</li>)}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* Nút "Câu mẫu khá – giỏi" cho mọi câu (Bước 1 & 2; Bước 3 đã có trong Xem câu mẫu nhưng giữ thêm nút riêng nếu ở Bước 1-2) */}
            {step !== 3 && (
              <div className="border-t border-slate-200 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAdvanced(v => !v)}
                  className="min-h-[44px] w-full px-3 rounded-xl border border-rose-300 bg-rose-50/70 text-[#be185d] font-bold text-sm cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{showAdvanced ? 'Ẩn câu mẫu khá – giỏi' : 'Câu mẫu khá – giỏi'}</span>
                </button>
                {showAdvanced && (
                  <div className="mt-2 rounded-xl border border-rose-200 bg-rose-50/40 p-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#be185d] uppercase">Mở rộng (Khá – Giỏi)</span>
                      <button
                        type="button"
                        onClick={() => void speakWebSpeech(q.moRong, 0.85, accent)}
                        className="text-xs font-bold text-[#1d4ed8] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> Nghe
                      </button>
                    </div>
                    <p className="font-bold text-slate-900" lang="en">{q.moRong}</p>
                    <p className="text-sm italic text-slate-500 mt-0.5">{q.moRongVN}</p>
                  </div>
                )}
              </div>
            )}

            {/* Điều hướng câu trước / sau */}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                disabled={qi === 0}
                onClick={() => setQi(i => Math.max(0, i - 1))}
                className="min-h-[46px] px-4 rounded-xl border-2 border-slate-300 font-bold text-sm disabled:opacity-40 cursor-pointer"
              >
                Câu trước
              </button>
              <button
                type="button"
                disabled={qi === de.cauHoi.length - 1}
                onClick={() => setQi(i => Math.min(de.cauHoi.length - 1, i + 1))}
                className="min-h-[46px] flex-1 px-4 rounded-xl bg-[#10245c] text-white font-bold text-sm disabled:opacity-40 cursor-pointer"
              >
                Câu tiếp theo ({qi + 1}/{de.cauHoi.length})
              </button>
            </div>
          </div>
        </div>
      </section>
    </PhongLamBai>
  );
};

/* ============================================================================
   TRÌNH THI THỬ BƯỚC 4 (Opening -> Phase 1 [30s prep] -> Phase 2 -> Closing)
   ============================================================================ */
interface MockExamProps {
  de: DeCk1;
  deIdx: number;
  grade: 6 | 8;
  accent: VoiceAccent;
  onToggleAccent: () => void;
  onThoat: () => void;
  onFinished: (kq: KetQuaNoi, timeSec: number) => void;
}

type TestPhase = 'ready' | 'opening' | 'prep' | 'asking' | 'listening' | 'paused' | 'result';

const CRITERIA_LABELS: Record<string, string> = {
  'Hoàn thành nhiệm vụ': 'Task achievement (Hoàn thành nhiệm vụ)',
  'Ngôn ngữ': 'Language (Ngôn ngữ)',
  'Phát âm': 'Pronunciation (Phát âm)',
  'Tương tác': 'Interaction (Tương tác)',
};

const MockExamRunner: React.FC<MockExamProps> = ({
  de, grade, accent, onToggleAccent, onThoat, onFinished,
}) => {
  const deNoi = useMemo(() => toDeNoi(de, grade), [de, grade]);
  const [phase, setPhase] = useState<TestPhase>('ready');
  const [qi, setQi] = useState(0);
  const [examinerText, setExaminerText] = useState('');
  const [examinerVN, setExaminerVN] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [interim, setInterim] = useState('');
  const [micErr, setMicErr] = useState('');
  const [answers, setAnswers] = useState<TraLoi[]>([]);
  const [kq, setKq] = useState<KetQuaNoi | null>(null);
  const [openAdvanced, setOpenAdvanced] = useState<Record<number, boolean>>({});

  const sessionRef = useRef(0);
  const recRef = useRef<any>(null);
  const stopListenRef = useRef<(() => void) | null>(null);
  const skipPrepRef = useRef<(() => void) | null>(null);
  const startedAtRef = useRef(Date.now());

  const cancelAll = () => {
    sessionRef.current++;
    try {
      recRef.current?.abort?.();
    } catch {
      /* bỏ qua */
    }
    skipPrepRef.current = null;
    stopListenRef.current = null;
    stopSpeech();
  };

  useEffect(() => () => cancelAll(), []);

  const listenAnswer = (
    maxSec: number,
    silenceFallbackSec: number,
    sessionId: number
  ): Promise<{ text: string; conf: number | null; waitSec: number; err?: string }> => {
    return new Promise(resolve => {
      const SR = getSR();
      if (!SR) {
        resolve({ text: '', conf: null, waitSec: silenceFallbackSec, err: 'khong-bat' });
        return;
      }
      const startTs = Date.now();
      let finalJoined = '';
      let segFinal = '';
      let segInterim = '';
      let confPairs: [number, number][] = [];
      let firstVoiceAt = 0;
      let lastVoiceAt = Date.now();
      let done = false;
      let errCode = '';

      const finish = () => {
        if (done) return;
        done = true;
        window.clearInterval(tick);
        stopListenRef.current = null;
        try {
          recRef.current?.stop();
        } catch {
          /* bỏ qua */
        }
        const totalWords = confPairs.reduce((a, p) => a + p[1], 0);
        const avgConf = totalWords ? confPairs.reduce((a, p) => a + p[0] * p[1], 0) / totalWords : null;
        resolve({
          text: `${finalJoined} ${segFinal} ${segInterim}`.replace(/\s+/g, ' ').trim(),
          conf: avgConf,
          waitSec: firstVoiceAt ? (firstVoiceAt - startTs) / 1000 : silenceFallbackSec,
          err: errCode || undefined,
        });
      };

      stopListenRef.current = () => {
        try {
          recRef.current?.stop();
        } catch {
          /* bỏ qua */
        }
        window.setTimeout(finish, 450);
      };

      const startRec = () => {
        if (done || sessionRef.current !== sessionId) return finish();
        const r = new SR();
        recRef.current = r;
        r.lang = accent === 'UK' ? 'en-GB' : 'en-US';
        r.interimResults = true;
        r.continuous = true;
        r.maxAlternatives = 1;
        segFinal = '';

        r.onresult = (e: any) => {
          let a = '';
          let b = '';
          for (const res of Array.from(e.results as ArrayLike<any>)) {
            if (res.isFinal) a += ' ' + res[0].transcript;
            else b += ' ' + res[0].transcript;
          }
          const newest = e.results[e.resultIndex];
          if (newest?.isFinal && newest[0].confidence > 0) {
            confPairs.push([newest[0].confidence, newest[0].transcript.trim().split(/\s+/).length]);
          }
          segFinal = a;
          segInterim = b;
          if (!firstVoiceAt) firstVoiceAt = Date.now();
          lastVoiceAt = Date.now();
          if (sessionRef.current === sessionId) setInterim(`${finalJoined} ${a} ${b}`.trim());
        };

        r.onerror = (e: any) => {
          if (['not-allowed', 'service-not-allowed', 'network', 'audio-capture'].includes(e.error)) {
            errCode = e.error;
          }
        };

        r.onend = () => {
          finalJoined = `${finalJoined} ${segFinal} ${segInterim}`.replace(/\s+/g, ' ').trim();
          segFinal = '';
          segInterim = '';
          if (errCode || done) return finish();
          window.setTimeout(startRec, 120);
        };

        try {
          r.start();
        } catch {
          errCode = 'khong-bat';
          finish();
        }
      };

      const tick = window.setInterval(() => {
        if (sessionRef.current !== sessionId) return finish();
        const elapsed = (Date.now() - startTs) / 1000;
        setCountdown(Math.max(0, Math.ceil(maxSec - elapsed)));
        // Im lặng 8 giây chưa nói thì dừng để đọc câu Back-up; đã nói xong ngừng 3.5s (hoặc 5s cho câu dài) thì dừng
        const trailSilence = maxSec >= 50 ? 5500 : 3200;
        if (
          elapsed >= maxSec ||
          (firstVoiceAt && Date.now() - lastVoiceAt > trailSilence) ||
          (!firstVoiceAt && elapsed >= silenceFallbackSec)
        ) {
          finish();
        }
      }, 250);

      startRec();
    });
  };

  const runTest = async (resumeIdx = 0, prevAnswers: TraLoi[] = []) => {
    const sid = ++sessionRef.current;
    const alive = () => sessionRef.current === sid;
    if (resumeIdx === 0) startedAtRef.current = Date.now();
    setMicErr('');
    setKq(null);
    let ansList = [...prevAnswers];
    setAnswers(ansList);

    // 1. OPENING
    if (resumeIdx === 0) {
      setQi(0);
      const openingLines: [string, string][] = [
        ["Hello. I'm your examiner today. What's your name?", 'Xin chào. Hôm nay thầy/cô là giám khảo. Em tên là gì?'],
        ['Nice to meet you. How are you today?', 'Rất vui được gặp em. Hôm nay em khỏe không?'],
      ];
      for (const [en, vnText] of openingLines) {
        if (!alive()) return;
        setExaminerText(en);
        setExaminerVN(vnText);
        setInterim('');
        setPhase('opening');
        await speakWebSpeech(en, 0.85, accent);
        if (!alive()) return;
        setPhase('listening');
        const res = await listenAnswer(15, 8, sid);
        if (!alive()) return;
        if (res.err) {
          setMicErr(loiMic(res.err));
          setPhase('paused');
          return;
        }
      }
      setExaminerText("Good. Let's start now.");
      setExaminerVN('Tốt lắm. Bây giờ chúng ta bắt đầu nhé.');
      setPhase('opening');
      await speakWebSpeech("Good. Let's start now.", 0.85, accent);
      if (!alive()) return;
    }

    // 2. PHASE 1 & PHASE 2
    for (let j = resumeIdx; j < de.cauHoi.length; j++) {
      if (!alive()) return;
      const q = de.cauHoi[j];
      const qNoi = deNoi.q[j];
      setQi(j);
      setInterim('');

      if (q.loiDan) {
        setExaminerText(q.loiDan);
        setExaminerVN(q.loiDanVN || '');
        setPhase('asking');
        await speakWebSpeech(q.loiDan, 0.85, accent);
        if (!alive()) return;
      }

      // 30 giây chuẩn bị trước câu đầu tiên của Phase 1
      if (j === 0) {
        setPhase('prep');
        setExaminerText(grade === 6 ? 'Look at the picture. You have 30 seconds to prepare.' : 'Look at the topic card. You have 30 seconds to prepare.');
        setExaminerVN('Em quan sát tranh / thẻ chủ đề và chuẩn bị trong 30 giây.');
        await new Promise<void>(donePrep => {
          let sec = 30;
          setCountdown(sec);
          const iv = window.setInterval(() => {
            if (!alive()) {
              window.clearInterval(iv);
              donePrep();
              return;
            }
            sec--;
            setCountdown(sec);
            if (sec <= 0) {
              window.clearInterval(iv);
              donePrep();
            }
          }, 1000);
          skipPrepRef.current = () => {
            window.clearInterval(iv);
            skipPrepRef.current = null;
            donePrep();
          };
        });
        if (!alive()) return;
      }

      setExaminerText(q.hoi);
      setExaminerVN(q.hoiVN);
      setPhase('asking');
      await speakWebSpeech(q.hoi, 0.85, accent);
      if (!alive()) return;

      const isLong = !!qNoi.dai;
      setPhase('listening');
      let res = await listenAnswer(isLong ? 60 : 25, 8, sid);
      if (!alive()) return;
      if (res.err) {
        setMicErr(loiMic(res.err));
        setPhase('paused');
        return;
      }

      let usedBackup = false;
      let combinedText = res.text;
      let finalConf = res.conf;

      // Im lặng 8 giây (trả về rỗng) hoặc trả lời chưa tới ý -> đọc câu Back-up (goiY)
      if (q.goiY.length > 0 && (!combinedText || datYeuCau(deNoi, qNoi, combinedText, grade) < 0.35)) {
        usedBackup = true;
        const backupQ = q.goiY[0];
        const backupVN = q.goiYVN?.[0] || '';
        setExaminerText(backupQ);
        setExaminerVN(`(Gợi ý Back-up) ${backupVN}`);
        setPhase('asking');
        await speakWebSpeech(backupQ, 0.85, accent);
        if (!alive()) return;
        setPhase('listening');
        const res2 = await listenAnswer(isLong ? 45 : 22, 10, sid);
        if (!alive()) return;
        if (res2.err) {
          setMicErr(loiMic(res2.err));
          setPhase('paused');
          return;
        }
        combinedText = `${combinedText} ${res2.text}`.trim();
        finalConf = res2.conf ?? res.conf;
      }

      ansList = [...ansList];
      ansList[j] = {
        nghe: combinedText,
        ro: finalConf,
        cho: res.waitSec,
        goiY: usedBackup,
      };
      setAnswers(ansList);
    }

    // 3. CLOSING
    if (!alive()) return;
    setExaminerText("OK. That's the end of the test. Thank you. Goodbye.");
    setExaminerVN('Được rồi. Bài thi kết thúc tại đây. Cảm ơn em. Tạm biệt.');
    setPhase('asking');
    await speakWebSpeech("OK. That's the end of the test. Thank you. Goodbye.", 0.85, accent);
    if (!alive()) return;

    const computed = chamBaiNoi(deNoi, ansList, grade);
    setKq(computed);
    setPhase('result');
    const elapsed = Math.round((Date.now() - startedAtRef.current) / 1000);
    onFinished(computed, elapsed);
  };

  const q = de.cauHoi[qi];
  const isPhase1 = !q || q.phase === 1;
  const imgSrc = isPhase1 ? de.tranh : de.tranh2 || de.tranh;

  return (
    <PhongLamBai
      mo
      phongTo
      ten="Kiểm tra nói (Thi thử)"
      daLam={[answers.length, de.cauHoi.length]}
      hoi={phase !== 'ready' && phase !== 'result' ? 'Em đang thi thử nói. Thoát thì lượt thi này chưa được lưu điểm.' : null}
      onThoat={() => {
        cancelAll();
        onThoat();
      }}
      dau={`${phase}-${qi}`}
      phu={
        <button type="button" onClick={onToggleAccent} className="phong-nut text-xs sm:text-sm">
          {accent}
        </button>
      }
    >
      {phase === 'ready' && (
        <section className="max-w-xl mx-auto rounded-2xl bg-white border-2 border-[#be185d] p-5 space-y-4 text-center">
          <h3 className="text-xl font-black text-[#10245c]">{de.ten}</h3>
          <p className="text-sm text-slate-700">
            Giám khảo ảo sẽ chào hỏi (Opening) → Phase 1 (có 30 giây chuẩn bị) → Phase 2 → Closing. Nếu em im lặng 8 giây, giám khảo sẽ đọc câu gợi ý Back-up.
          </p>
          <button
            type="button"
            onClick={() => void runTest(0, [])}
            className="w-full min-h-[52px] rounded-xl bg-[#be185d] text-white font-extrabold text-lg cursor-pointer"
          >
            Bắt đầu ngay
          </button>
        </section>
      )}

      {phase === 'result' && kq && (
        <section className="space-y-5 text-slate-900" role="status">
          {(() => {
            const tong2 = kq.tieuChi.reduce((a, t) => a + diemPhuLuc(t.diem), 0);
            return (
              <>
                <div className="rounded-2xl border-2 border-[#be185d] bg-white p-5 text-center space-y-1">
                  <p className="font-bold text-slate-700">{de.ten}</p>
                  <p className="text-5xl sm:text-6xl font-black text-[#be185d] tabular-nums">
                    {vn(tong2)}
                    <span className="text-2xl sm:text-3xl text-slate-700">/2 điểm</span>
                  </p>
                  <p className="text-lg font-extrabold text-[#10245c]">{kq.muc} <span className="text-sm font-semibold text-slate-600">(quy đổi {vn(kq.tong)}/20)</span></p>
                </div>

                {/* 4 tiêu chí x 0.5 = 2 điểm */}
                <ul className="grid sm:grid-cols-2 gap-3">
                  {kq.tieuChi.map(t => {
                    const d05 = diemPhuLuc(t.diem);
                    return (
                      <li key={t.ten} className="rounded-xl bg-white border border-[#cddcf6] p-3.5 space-y-1.5">
                        <p className="flex justify-between gap-2 text-sm sm:text-base">
                          <b className="text-[#10245c]">{CRITERIA_LABELS[t.ten] || t.ten}</b>
                          <b className="tabular-nums text-[#be185d] whitespace-nowrap">{vn(d05)}/0,5</b>
                        </p>
                        <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${(d05 / 0.5) * 100}%`,
                              background: d05 >= 0.5 ? '#047857' : d05 >= 0.25 ? '#d97706' : '#b91c1c',
                            }}
                          />
                        </div>
                        <p className="text-xs sm:text-sm text-slate-700">{t.nhanXet}</p>
                      </li>
                    );
                  })}
                </ul>

                {/* Xem lại từng câu + từ nói đúng/sai */}
                <div className="space-y-2.5">
                  <h4 className="text-lg font-black text-[#10245c]">Chi tiết từng câu &amp; từ nói đúng / sai</h4>
                  <ol className="space-y-3">
                    {de.cauHoi.map((cq, idx) => {
                      const ans = answers[idx];
                      const wordMatch = ans?.nghe ? chamBienThe(cq.coBan, ans.nghe) : null;
                      const dat = kq.cau[idx]?.dat || 0;
                      return (
                        <li
                          key={idx}
                          className={`rounded-xl bg-white border border-slate-200 border-l-8 p-3.5 space-y-1.5 ${
                            dat >= 0.7 ? 'border-l-emerald-700' : dat >= 0.35 ? 'border-l-amber-500' : 'border-l-red-700'
                          }`}
                        >
                          <p className="font-bold text-[#10245c]" lang="en">{idx + 1}. {cq.hoi}</p>
                          <p className="text-xs italic text-slate-500">{cq.hoiVN}</p>
                          <p className="text-sm">
                            <span className="text-slate-600">Em nói: </span>
                            <span className="font-semibold" lang="en">{ans?.nghe || '(chưa trả lời)'}</span>
                          </p>
                          {wordMatch && (
                            <p className="text-sm" lang="en">
                              <span className="text-slate-600">Đối chiếu từ (xanh đúng / đỏ sai hoặc thiếu): </span>
                              {wordMatch.tu.map((t, k) => (
                                <span key={k} className={MAU_TU[t.mau]}>{t.chu} </span>
                              ))}
                            </p>
                          )}
                          {ans?.goiY && <p className="text-xs font-bold text-amber-800">Đã dùng câu gợi ý Back-up.</p>}
                          {kq.cau[idx]?.loi.map(l => (
                            <p key={l} className="text-xs font-semibold text-red-700">• {l}</p>
                          ))}
                          <div className="pt-1 border-t border-slate-100">
                            <p className="text-sm">
                              <span className="text-slate-600">Mẫu cơ bản: </span>
                              <span className="font-semibold" lang="en">{cq.coBan}</span>{' '}
                              <button
                                type="button"
                                onClick={() => void speakWebSpeech(cq.coBan, 0.85, accent)}
                                aria-label="Nghe câu mẫu cơ bản"
                                className="inline-flex align-middle p-1 text-[#1d4ed8] cursor-pointer"
                              >
                                <Volume2 className="w-4 h-4" />
                              </button>
                            </p>
                            <p className="text-xs italic text-slate-500">{cq.coBanVN}</p>
                            <button
                              type="button"
                              onClick={() => setOpenAdvanced(prev => ({ ...prev, [idx]: !prev[idx] }))}
                              className="mt-1.5 text-xs font-bold text-[#be185d] hover:underline cursor-pointer"
                            >
                              {openAdvanced[idx] ? 'Ẩn câu mẫu khá – giỏi' : 'Câu mẫu khá – giỏi'}
                            </button>
                            {openAdvanced[idx] && (
                              <div className="mt-1 rounded-lg bg-rose-50/70 p-2 text-sm">
                                <p className="font-semibold" lang="en">{cq.moRong}</p>
                                <p className="text-xs italic text-slate-500">{cq.moRongVN}</p>
                              </div>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onThoat}
                    className="min-h-[50px] flex-1 px-4 rounded-xl border-2 border-[#1d4ed8] text-[#1d4ed8] bg-white font-extrabold cursor-pointer"
                  >
                    Về trang đề
                  </button>
                  <button
                    type="button"
                    onClick={() => void runTest(0, [])}
                    className="min-h-[50px] flex-1 px-4 rounded-xl bg-[#be185d] text-white font-extrabold cursor-pointer inline-flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Thi lại đề này</span>
                  </button>
                </div>
              </>
            );
          })()}
        </section>
      )}

      {phase !== 'ready' && phase !== 'result' && (
        <section className="space-y-4 text-slate-900">
          <div className="flex gap-1">
            {de.cauHoi.map((_, idx) => (
              <span
                key={idx}
                className="h-2 flex-1 rounded-full"
                style={{
                  background: answers[idx] ? '#be185d' : idx === qi && phase !== 'opening' ? '#f9a8d4' : '#dbe4ee',
                }}
              />
            ))}
          </div>

          <div className={phase === 'opening' ? 'max-w-lg mx-auto' : 'grid lg:grid-cols-2 gap-4 items-start'}>
            {phase !== 'opening' && (
              <div className="rounded-2xl bg-white border border-[#cddcf6] overflow-hidden">
                <p className="bg-[#10245c] text-white font-bold px-4 py-2 text-sm sm:text-base" lang="en">
                  {isPhase1 ? `Phase 1: ${deNoi.t1}` : `Phase 2: ${deNoi.t2}`}
                </p>
                <img src={`/kiem-tra-noi/${imgSrc}`} alt={de.ten} className="w-full max-h-[42vh] object-contain bg-slate-50" />
                {de.dang === 'topic+options' && isPhase1 && de.goiYChuDe && (
                  <ul className="px-4 py-3 space-y-1 text-sm">
                    {de.goiYChuDe.map((g, k) => (
                      <li key={k}>
                        <span className="font-semibold" lang="en">• {g}</span>
                        {de.goiYChuDeVN?.[k] && <span className="block text-xs italic text-slate-500 pl-3">{de.goiYChuDeVN[k]}</span>}
                      </li>
                    ))}
                  </ul>
                )}
                {de.dang === 'topic+options' && !isPhase1 && de.luaChon && (
                  <ul className="px-4 py-3 space-y-1 text-sm font-semibold" lang="en">
                    {de.luaChon.map((opt, k) => <li key={k}>{opt}</li>)}
                  </ul>
                )}
              </div>
            )}

            <div className="rounded-2xl bg-white border-2 border-[#be185d] p-4 sm:p-5 text-center space-y-3">
              <p className="text-lg sm:text-xl font-extrabold text-[#10245c] leading-snug" lang="en">
                {examinerText || q?.hoi}
              </p>
              {examinerVN && <p className="text-sm italic text-slate-500">{examinerVN}</p>}

              <div
                className={`w-24 h-24 rounded-full mx-auto grid place-items-center text-white ${
                  phase === 'listening' ? 'bg-red-600 ring-8 ring-red-200' : phase === 'prep' ? 'bg-[#1d4ed8]' : 'bg-slate-400'
                }`}
              >
                {phase === 'listening' ? (
                  <Mic className="w-11 h-11" />
                ) : phase === 'prep' ? (
                  <span className="text-3xl font-black tabular-nums">{countdown}</span>
                ) : (
                  <Volume2 className="w-11 h-11" />
                )}
              </div>

              <p className="font-bold text-sm sm:text-base" role="status">
                {phase === 'listening'
                  ? `Em trả lời đi, còn ${countdown} giây`
                  : phase === 'prep'
                    ? `Thời gian chuẩn bị: ${countdown} giây`
                    : phase === 'paused'
                      ? 'Đang tạm dừng'
                      : 'Giám khảo đang nói, em lắng nghe'}
              </p>

              {phase === 'prep' && (
                <button
                  type="button"
                  onClick={() => skipPrepRef.current?.()}
                  className="w-full min-h-[46px] rounded-xl bg-[#1d4ed8] text-white font-bold cursor-pointer"
                >
                  Sẵn sàng, trả lời ngay
                </button>
              )}

              {(phase === 'listening' || phase === 'paused') && (
                <p className="min-h-[3em] rounded-xl bg-[#f5f8ff] p-3 text-sm sm:text-base" lang="en">
                  {interim || '…'}
                </p>
              )}

              {phase === 'listening' && (
                <button
                  type="button"
                  onClick={() => stopListenRef.current?.()}
                  className="w-full min-h-[48px] rounded-xl bg-[#10245c] text-white font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Square className="w-4 h-4 fill-current" />
                  <span>Em nói xong</span>
                </button>
              )}

              {micErr && <p className="font-semibold text-sm text-red-700" role="alert">{micErr}</p>}

              {phase === 'paused' && (
                <button
                  type="button"
                  onClick={() => void runTest(qi, answers)}
                  className="w-full min-h-[48px] rounded-xl bg-[#be185d] text-white font-extrabold cursor-pointer"
                >
                  Tiếp tục từ câu này
                </button>
              )}
            </div>
          </div>
        </section>
      )}
    </PhongLamBai>
  );
};
