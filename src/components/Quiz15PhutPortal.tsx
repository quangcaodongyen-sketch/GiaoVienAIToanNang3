import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Award,
  CheckCircle2,
  XCircle,
  Clock,
  RotateCw,
  ArrowLeft,
  BookOpen,
  Sparkles,
  AlertCircle,
  Trophy,
  Star,
  ChevronRight,
  ChevronLeft,
  GraduationCap,
  FileCheck2,
  Check,
  Volume2,
  VolumeX,
  Type,
  Lightbulb,
  Download,
  Eye,
  Shuffle,
  Flame,
  Zap,
  LayoutList,
  Layers,
  X,
  Printer,
  FileText,
  Package,
  School
} from 'lucide-react';
import audioPronunciationService, { VoiceAccent } from '../services/audioPronunciationService';
import { IpaChartPronunciationModal } from './IpaChartPronunciationModal';
import { studentGradebookService } from '../services/studentGradebookService';
import { quizSoundEffects } from '../utils/quizSoundEffects';
import {
  loadQuiz15mIndex,
  loadQuiz15mUnit,
  hydrateQuiz15mExam,
  getAllSavedQuiz15mAttempts,
  saveQuiz15mAttempt,
  getSavedSchoolName,
  saveSchoolName,
  Quiz15mIndex,
  RawQuiz15mUnitFile,
  Quiz15mExamModel,
  Quiz15mAttemptRecord
} from '../services/quiz15mDataService';
import {
  generateSingle15mExamDocxBlob,
  generateMulti15mUnitDocxBlob,
  triggerBlobDownload,
  buildSingleExamFilename,
  buildMultiUnitFilename
} from '../services/quiz15mDocxExportService';

// 3 MÀU 3D ĐỘC LẬP CHO 3 PHƯƠNG ÁN A, B, C CHUẨN ĐỀ 15 PHÚT (QUIZ SHOW STYLE)
const OPTION_THEMES_3 = [
  {
    label: 'A' as const,
    badge: 'bg-gradient-to-b from-rose-500 to-red-600 text-white border-b-4 border-red-800 shadow-md',
    badgeActive: 'bg-gradient-to-b from-red-600 to-rose-700 text-white border-b-2 border-red-900 shadow-lg scale-105',
    unselected: 'border-2 border-b-[5px] border-rose-300 bg-gradient-to-r from-rose-50/90 to-pink-50/60 hover:from-rose-100 hover:to-pink-100 text-slate-900 hover:border-rose-400',
    selected: 'border-2 border-b-[5px] border-rose-600 bg-rose-100 text-rose-950 ring-4 ring-rose-400/40 shadow-md translate-y-0.5',
  },
  {
    label: 'B' as const,
    badge: 'bg-gradient-to-b from-blue-500 to-indigo-600 text-white border-b-4 border-blue-800 shadow-md',
    badgeActive: 'bg-gradient-to-b from-blue-600 to-indigo-700 text-white border-b-2 border-blue-900 shadow-lg scale-105',
    unselected: 'border-2 border-b-[5px] border-blue-300 bg-gradient-to-r from-blue-50/90 to-sky-50/60 hover:from-blue-100 hover:to-sky-100 text-slate-900 hover:border-blue-400',
    selected: 'border-2 border-b-[5px] border-blue-600 bg-blue-100 text-blue-950 ring-4 ring-blue-400/40 shadow-md translate-y-0.5',
  },
  {
    label: 'C' as const,
    badge: 'bg-gradient-to-b from-amber-500 to-orange-600 text-white border-b-4 border-amber-800 shadow-md',
    badgeActive: 'bg-gradient-to-b from-amber-600 to-orange-700 text-white border-b-2 border-amber-900 shadow-lg scale-105',
    unselected: 'border-2 border-b-[5px] border-amber-300 bg-gradient-to-r from-amber-50/90 to-yellow-50/60 hover:from-amber-100 hover:to-yellow-100 text-slate-900 hover:border-amber-400',
    selected: 'border-2 border-b-[5px] border-amber-600 bg-amber-100 text-amber-950 ring-4 ring-amber-400/40 shadow-md translate-y-0.5',
  },
];

const LEVEL_LABELS: Record<string, { label: string; cls: string }> = {
  NB: { label: 'Nhận biết', cls: 'bg-emerald-400/20 text-emerald-200 border-emerald-300/30' },
  TH: { label: 'Thông hiểu', cls: 'bg-cyan-400/20 text-cyan-200 border-cyan-300/30' },
  VD: { label: 'Vận dụng', cls: 'bg-amber-400/20 text-amber-200 border-amber-300/30' },
  VDC: { label: 'Vận dụng cao', cls: 'bg-rose-400/20 text-rose-200 border-rose-300/30' },
};

export interface Quiz15PhutPortalProps {
  studentGrade?: number;
  embeddedInStudentPortal?: boolean;
  onBackHome?: () => void;
  onOpenStudentPortal?: () => void;
}

type FontSizeMode = 'normal' | 'large' | 'xlarge';
type PlayMode = 'arena' | 'timed';
type ViewLayoutMode = 'stage' | 'list';

export const Quiz15PhutPortal: React.FC<Quiz15PhutPortalProps> = ({
  studentGrade,
  embeddedInStudentPortal = false,
  onBackHome,
  onOpenStudentPortal,
}) => {
  // Catalog & Loaded Unit Data
  const [indexData, setIndexData] = useState<Quiz15mIndex | null>(null);
  const [unitData, setUnitData] = useState<RawQuiz15mUnitFile | null>(null);
  const [isLoadingIndex, setIsLoadingIndex] = useState<boolean>(true);
  const [isLoadingUnit, setIsLoadingUnit] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Selection State
  const [selectedGrade, setSelectedGrade] = useState<number>(() => {
    if (studentGrade && [6, 7, 8, 9].includes(studentGrade)) return studentGrade;
    return 6;
  });
  const [selectedUnit, setSelectedUnit] = useState<number>(1);
  const [selectedCode, setSelectedCode] = useState<string>('601');
  const [codeSearch, setCodeSearch] = useState<string>('');
  const [schoolName, setSchoolName] = useState<string>(() => getSavedSchoolName());
  const [attemptsMap, setAttemptsMap] = useState<Record<string, Quiz15mAttemptRecord>>(() =>
    getAllSavedQuiz15mAttempts()
  );

  // Sync studentGrade when student logs in
  useEffect(() => {
    if (studentGrade && [6, 7, 8, 9].includes(studentGrade)) {
      setSelectedGrade(studentGrade);
      setSelectedUnit(1);
    }
  }, [studentGrade]);

  // Active Exam Runner State
  const [activeExam, setActiveExam] = useState<Quiz15mExamModel | null>(null);
  const [playMode, setPlayMode] = useState<PlayMode>('arena');
  const [viewLayout, setViewLayout] = useState<ViewLayoutMode>('stage');
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [revealedQuestions, setRevealedQuestions] = useState<Record<number, boolean>>({});
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [timeLeft, setTimeLeft] = useState<number>(900); // 15 minutes = 900s
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [showConfirmSubmit, setShowConfirmSubmit] = useState<boolean>(false);
  const [submittedResult, setSubmittedResult] = useState<Quiz15mAttemptRecord | null>(null);

  // Streak & Lively Feedback
  const [currentStreak, setCurrentStreak] = useState<number>(0);
  const [bestStreak, setBestStreak] = useState<number>(0);
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(() => quizSoundEffects.isEnabled());
  const [isRollingDice, setIsRollingDice] = useState<boolean>(false);

  // Font & Audio Controls
  const [fontSizeMode, setFontSizeMode] = useState<FontSizeMode>(() => {
    try {
      return (localStorage.getItem('quiz15m_font_size') as FontSizeMode) || 'large';
    } catch {
      return 'large';
    }
  });
  const [isIpaModalOpen, setIsIpaModalOpen] = useState<boolean>(false);
  const [voiceAccent, setVoiceAccent] = useState<VoiceAccent>(() => audioPronunciationService.getAccent());
  const [speechRate, setSpeechRate] = useState<number>(() => audioPronunciationService.getRate());

  // Preview Modal & Word Export State
  const [previewExam, setPreviewExam] = useState<Quiz15mExamModel | null>(null);
  const [previewFace, setPreviewFace] = useState<1 | 2 | 3>(1);
  const [exportBusyMsg, setExportBusyMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const questionRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  // Load index.json once
  useEffect(() => {
    let alive = true;
    setIsLoadingIndex(true);
    loadQuiz15mIndex()
      .then((idx) => {
        if (!alive) return;
        setIndexData(idx);
        setLoadError(null);
      })
      .catch((err) => {
        if (!alive) return;
        setLoadError(err?.message || 'Lỗi tải dữ liệu đề 15 phút.');
      })
      .finally(() => {
        if (alive) setIsLoadingIndex(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  // Load unit JSON whenever (selectedGrade, selectedUnit) changes
  useEffect(() => {
    let alive = true;
    setIsLoadingUnit(true);
    loadQuiz15mUnit(selectedGrade, selectedUnit)
      .then((uData) => {
        if (!alive) return;
        setUnitData(uData);
        setLoadError(null);
        // Ensure selectedCode belongs to this grade
        const defaultCode = `${selectedGrade}01`;
        if (!uData.exams.some((e) => e.c === selectedCode)) {
          setSelectedCode(uData.exams[0]?.c || defaultCode);
        }
      })
      .catch((err) => {
        if (!alive) return;
        setLoadError(err?.message || 'Lỗi tải dữ liệu Unit.');
      })
      .finally(() => {
        if (alive) setIsLoadingUnit(false);
      });
    return () => {
      alive = false;
    };
  }, [selectedGrade, selectedUnit]);

  const currentExamModel: Quiz15mExamModel | null = useMemo(() => {
    if (!unitData) return null;
    const raw = unitData.exams.find((e) => e.c === selectedCode) || unitData.exams[0];
    if (!raw) return null;
    return hydrateQuiz15mExam(unitData, raw);
  }, [unitData, selectedCode]);

  const filteredCodes = useMemo(() => {
    const allCodes = unitData?.exams.map((e) => e.c) || [];
    const q = codeSearch.trim();
    if (!q) return allCodes;
    return allCodes.filter((c) => c.includes(q));
  }, [unitData, codeSearch]);

  // Timer countdown (15 minutes)
  useEffect(() => {
    if (!isTimerRunning || isSubmitted) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isTimerRunning, isSubmitted]);

  // Auto submit when timer hits 0
  useEffect(() => {
    if (activeExam && isTimerRunning && !isSubmitted && timeLeft === 0) {
      finishSubmission();
    }
  }, [timeLeft, activeExam, isTimerRunning, isSubmitted]);

  // Keyboard shortcuts during Stage mode
  useEffect(() => {
    if (!activeExam || showConfirmSubmit || previewExam || isIpaModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (viewLayout === 'stage' && !isSubmitted) {
        const curQ = activeExam.questions[currentIdx];
        if (curQ) {
          if (key === '1' || key === 'a') handleSelectOption(curQ.num, 0);
          else if (key === '2' || key === 'b') handleSelectOption(curQ.num, 1);
          else if (key === '3' || key === 'c') handleSelectOption(curQ.num, 2);
        }
      }
      if (viewLayout === 'stage') {
        if (e.key === 'ArrowRight' && currentIdx < activeExam.questions.length - 1) {
          setCurrentIdx((i) => i + 1);
        } else if (e.key === 'ArrowLeft' && currentIdx > 0) {
          setCurrentIdx((i) => i - 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeExam, viewLayout, currentIdx, isSubmitted, showConfirmSubmit, previewExam, isIpaModalOpen, selectedAnswers, revealedQuestions]);

  const handleToggleSfx = () => {
    const next = !sfxEnabled;
    setSfxEnabled(next);
    quizSoundEffects.setEnabled(next);
    if (next) quizSoundEffects.playSelect();
  };

  const handleSetFontSize = (mode: FontSizeMode) => {
    setFontSizeMode(mode);
    try {
      localStorage.setItem('quiz15m_font_size', mode);
    } catch {}
  };

  const handleToggleAccent = (acc: VoiceAccent) => {
    setVoiceAccent(acc);
    audioPronunciationService.setAccent(acc);
  };

  const handleToggleRate = (r: number) => {
    setSpeechRate(r);
    audioPronunciationService.setRate(r);
  };

  const speakEnglish = (text: string) => {
    const clean = text.replace(/_{2,}/g, 'blank').replace(/\[.*?\]/g, '');
    audioPronunciationService.speak(clean, { accent: voiceAccent, rate: speechRate });
  };

  const handleRollRandomCode = () => {
    if (!unitData || unitData.exams.length === 0) return;
    quizSoundEffects.playDiceRoll();
    setIsRollingDice(true);
    const allCodes = unitData.exams.map((e) => e.c);
    const unattempted = allCodes.filter((c) => !attemptsMap[`${selectedGrade}_${selectedUnit}_${c}`]);
    const pool = unattempted.length > 0 ? unattempted : allCodes;

    let step = 0;
    const rollTimer = setInterval(() => {
      const randPreview = allCodes[Math.floor(Math.random() * allCodes.length)];
      setSelectedCode(randPreview);
      step++;
      if (step >= 6) {
        clearInterval(rollTimer);
        const finalCode = pool[Math.floor(Math.random() * pool.length)];
        setSelectedCode(finalCode);
        setIsRollingDice(false);
        showToast(`🎲 Đã bốc trúng Mã đề ${finalCode}! Bấm "Làm Online Ngay" hoặc "Tải Word" để thực hiện.`);
      }
    }, 65);
  };

  const startExam = (exam: Quiz15mExamModel, mode: PlayMode) => {
    quizSoundEffects.playSelect();
    setActiveExam(exam);
    setPlayMode(mode);
    setViewLayout('stage');
    setCurrentIdx(0);
    setSelectedAnswers({});
    setRevealedQuestions({});
    setIsSubmitted(false);
    setTimeLeft(900);
    setIsTimerRunning(true);
    setSubmittedResult(null);
    setShowConfirmSubmit(false);
    setCurrentStreak(0);
    setBestStreak(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExitExam = () => {
    if (activeExam && !isSubmitted && Object.keys(selectedAnswers).length > 0) {
      if (!window.confirm('Em đang làm dở bài kiểm tra 15 phút. Em có chắc muốn thoát về bảng chọn mã đề không?')) {
        return;
      }
    }
    setActiveExam(null);
    setIsTimerRunning(false);
    setShowConfirmSubmit(false);
  };

  const handleSelectOption = (qNum: number, optIdx: number) => {
    if (!activeExam || isSubmitted) return;
    // In Arena mode, once revealed, prevent changing answer for that question
    if (playMode === 'arena' && revealedQuestions[qNum]) return;

    setSelectedAnswers((prev) => ({ ...prev, [qNum]: optIdx }));

    if (playMode === 'arena') {
      const qObj = activeExam.questions.find((q) => q.num === qNum);
      setRevealedQuestions((prev) => ({ ...prev, [qNum]: true }));
      if (qObj && qObj.correctAnswer === optIdx) {
        const nextStreak = currentStreak + 1;
        setCurrentStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
        quizSoundEffects.playCorrect(nextStreak);
      } else {
        setCurrentStreak(0);
        quizSoundEffects.playWrong();
      }
    } else {
      quizSoundEffects.playSelect();
    }
  };

  const handlePromptSubmit = () => {
    if (!activeExam) return;
    const done = Object.keys(selectedAnswers).length;
    if (done < activeExam.questions.length) {
      setShowConfirmSubmit(true);
    } else {
      finishSubmission();
    }
  };

  const finishSubmission = () => {
    if (!activeExam) return;
    setIsSubmitted(true);
    setIsTimerRunning(false);
    setShowConfirmSubmit(false);

    let correct = 0;
    const revealAll: Record<number, boolean> = {};
    activeExam.questions.forEach((q) => {
      revealAll[q.num] = true;
      if (selectedAnswers[q.num] === q.correctAnswer) {
        correct++;
      }
    });
    setRevealedQuestions(revealAll);

    const score = Number(((correct / activeExam.questions.length) * 10).toFixed(1));
    const timeSpent = Math.max(1, 900 - timeLeft);

    const record: Quiz15mAttemptRecord = {
      grade: activeExam.grade,
      unitNumber: activeExam.unitNumber,
      code: activeExam.code,
      score,
      correctCount: correct,
      totalQuestions: activeExam.questions.length,
      timeSpentSeconds: timeSpent,
      mode: playMode,
      bestStreak,
      completedAt: new Date().toISOString(),
    };

    saveQuiz15mAttempt(record);
    setAttemptsMap(getAllSavedQuiz15mAttempts());
    setSubmittedResult(record);
    quizSoundEffects.playFinish(score >= 8.0);

    // Sync to studentGradebookService if a student is logged in
    const curStudent = studentGradebookService.getActiveStudent();
    if (curStudent) {
      try {
        studentGradebookService.recordSubmission({
          studentId: curStudent.id,
          studentCode: curStudent.studentCode,
          studentName: curStudent.name,
          classId: curStudent.classId,
          className: curStudent.className,
          grade: activeExam.grade,
          testType: 'online_quiz',
          unitNumber: activeExam.unitNumber,
          unitTitle: activeExam.unitTitle,
          testTitle: `Đề 15 Phút - Mã ${activeExam.code}`,
          score,
          correctCount: correct,
          totalQuestions: activeExam.questions.length,
          timeSpentSeconds: timeSpent,
        });
      } catch {}
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDownloadSingleDocx = async (exam: Quiz15mExamModel, includeKey: boolean) => {
    try {
      setExportBusyMsg(`Đang xuất file Word chuẩn mẫu Mã ${exam.code}...`);
      const blob = await generateSingle15mExamDocxBlob(exam, {
        schoolName,
        schoolYear: exam.year,
        includeAnswerSheet: true,
        includeAnswerKey: includeKey,
      });
      const filename = buildSingleExamFilename(exam, includeKey);
      triggerBlobDownload(blob, filename);
      showToast(`✅ Đã tải file Word chuẩn mẫu: ${filename}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi không xác định';
      alert(`Không thể xuất file Word: ${msg}`);
    } finally {
      setExportBusyMsg(null);
    }
  };

  const handleDownloadAll50Docx = async () => {
    if (!unitData) return;
    try {
      setExportBusyMsg(`Đang đóng gói trọn bộ 50 mã đề Unit ${unitData.u} (Lớp ${unitData.g})...`);
      const allExams = unitData.exams.map((raw) => hydrateQuiz15mExam(unitData, raw));
      const blob = await generateMulti15mUnitDocxBlob(allExams, {
        schoolName,
        schoolYear: unitData.y,
        includeAnswerSheet: true,
        includeAnswerKey: true,
      });
      const filename = buildMultiUnitFilename(unitData.g, unitData.u, unitData.title, allExams.length);
      triggerBlobDownload(blob, filename);
      showToast(`📦 Đã tải trọn bộ ${allExams.length} mã đề Word (.docx): ${filename}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi không xác định';
      alert(`Không thể xuất trọn bộ 50 mã đề: ${msg}`);
    } finally {
      setExportBusyMsg(null);
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const getQuestionSizeClass = () => {
    if (fontSizeMode === 'normal') return 'text-base sm:text-lg font-bold';
    if (fontSizeMode === 'xlarge') return 'text-xl sm:text-2xl lg:text-3xl font-black';
    return 'text-lg sm:text-xl lg:text-2xl font-bold';
  };

  const getOptionSizeClass = () => {
    if (fontSizeMode === 'normal') return 'text-sm sm:text-base font-semibold';
    if (fontSizeMode === 'xlarge') return 'text-lg sm:text-xl font-bold';
    return 'text-base sm:text-lg font-bold';
  };

  // Helper to render one question card (used in both Stage and List views)
  const renderQuestionCard = (q: Quiz15mExamModel['questions'][number], showPassageAlways: boolean, prevPassageText?: string) => {
    if (!activeExam) return null;
    const selected = selectedAnswers[q.num];
    const isAnswered = selected !== undefined;
    const isRevealed = isSubmitted || (playMode === 'arena' && Boolean(revealedQuestions[q.num]));
    const isCorrect = selected === q.correctAnswer;
    const shouldShowPassage = Boolean(q.passageText) && (showPassageAlways || q.passageText !== prevPassageText);
    const lvlInfo = LEVEL_LABELS[q.level] || LEVEL_LABELS.NB;

    return (
      <div
        key={q.num}
        ref={(el) => {
          questionRefs.current[q.num] = el;
        }}
        className={`p-4 sm:p-6 rounded-3xl bg-white border-2 transition-all duration-200 shadow-sm space-y-4 ${
          isRevealed
            ? isCorrect
              ? 'border-emerald-500 bg-emerald-50/30'
              : 'border-rose-500 bg-rose-50/30'
            : isAnswered
            ? 'border-blue-500 ring-2 ring-blue-500/15 shadow-md'
            : 'border-slate-200'
        }`}
      >
        {/* Reading Passage Card (if question belongs to Reading section) */}
        {shouldShowPassage && q.passageText && (
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-amber-50 via-orange-50/50 to-yellow-50 border-2 border-amber-300 shadow-xs space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-amber-950 font-black text-xs sm:text-sm uppercase tracking-wide">
                <BookOpen className="w-4 h-4 text-amber-700 shrink-0" />
                <span>📖 Reading Passage — Read and choose A, B, or C</span>
              </div>
              <button
                type="button"
                onClick={() => speakEnglish(q.passageText || '')}
                className="px-3 py-1 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Nghe đọc đoạn văn</span>
              </button>
            </div>
            <p className="text-sm sm:text-base text-slate-800 leading-relaxed font-medium italic">
              {q.passageText}
            </p>
          </div>
        )}

        {/* 3D Podium Question Header */}
        <div className="relative rounded-2xl sm:rounded-3xl p-4 sm:p-6 bg-gradient-to-r from-[#1e3a8a] via-[#1d4ed8] to-[#312e81] text-white shadow-xl border-t-2 border-white/25 border-b-[6px] border-blue-950 overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />
          <div className="flex items-center justify-between gap-2 mb-3 relative z-10 flex-wrap">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3.5 py-1 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider shadow-md border-b-2 border-orange-700">
                CÂU {q.num} / 20
              </span>
              <span className="text-[11px] px-2.5 py-1 rounded-xl bg-white/15 text-sky-100 font-bold border border-white/20">
                {q.part === 1 ? 'Part I: Vocabulary & Comm.' : 'Part II: Grammar & Reading'}
              </span>
              <span className={`text-[11px] px-2.5 py-1 rounded-xl font-bold border ${lvlInfo.cls}`}>
                {lvlInfo.label}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => speakEnglish(q.question)}
                className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 active:scale-95 text-cyan-100 font-bold text-xs transition cursor-pointer flex items-center gap-1.5 border border-white/20"
                title="Nghe đọc câu hỏi bằng giọng bản xứ"
              >
                <Volume2 className="w-4 h-4 text-cyan-300" />
                <span className="hidden sm:inline">Nghe câu</span>
              </button>

              {isRevealed && (
                isCorrect ? (
                  <span className="flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-500 text-white font-black text-xs shadow-md border-b-2 border-emerald-700">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>ĐÚNG (+0.5đ)</span>
                  </span>
                ) : (
                  <span className="flex items-center gap-1 px-3 py-1 rounded-xl bg-rose-500 text-white font-black text-xs shadow-md border-b-2 border-rose-700">
                    <XCircle className="w-4 h-4" />
                    <span>{isAnswered ? 'CHƯA ĐÚNG' : 'CHƯA CHỌN'}</span>
                  </span>
                )
              )}
            </div>
          </div>

          <div className="relative z-10">
            <h3 className={`${getQuestionSizeClass()} text-white tracking-tight leading-relaxed drop-shadow-xs`}>
              {q.question}
            </h3>
          </div>
        </div>

        {/* 3 Quiz-Show 3D Options (A, B, C) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          {q.options.map((opt, optIdx) => {
            const theme = OPTION_THEMES_3[optIdx];
            const isSelected = selected === optIdx;
            const isTargetRight = q.correctAnswer === optIdx;

            let btnStyle = theme.unselected;
            let badgeStyle = theme.badge;

            if (!isRevealed) {
              if (isSelected) {
                btnStyle = theme.selected;
                badgeStyle = theme.badgeActive;
              }
            } else {
              if (isTargetRight) {
                btnStyle = 'border-2 border-b-[5px] border-emerald-600 bg-emerald-100 text-emerald-950 ring-4 ring-emerald-500/30 shadow-md';
                badgeStyle = 'bg-gradient-to-b from-emerald-500 to-green-600 text-white border-b-4 border-emerald-800 shadow-md scale-105';
              } else if (isSelected && !isTargetRight) {
                btnStyle = 'border-2 border-b-[5px] border-rose-500 bg-rose-100 text-rose-950 opacity-90';
                badgeStyle = 'bg-gradient-to-b from-rose-500 to-red-600 text-white border-b-4 border-rose-800 shadow-md';
              } else {
                btnStyle = 'opacity-55 border-2 border-b-[5px] border-slate-200 text-slate-500 bg-slate-50';
              }
            }

            return (
              <button
                key={optIdx}
                type="button"
                disabled={isRevealed}
                onClick={() => handleSelectOption(q.num, optIdx)}
                className={`w-full text-left p-3.5 sm:p-4 rounded-2xl transition-all duration-150 flex items-center justify-between gap-2.5 cursor-pointer active:border-b-2 active:translate-y-0.5 ${btnStyle}`}
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center font-black text-base shrink-0 transition-transform ${badgeStyle}`}>
                    {theme.label}
                  </div>
                  <span className={`flex-1 ${getOptionSizeClass()} leading-snug break-words ${isRevealed && isSelected && !isTargetRight ? 'line-through' : ''}`}>
                    {opt}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      speakEnglish(opt);
                    }}
                    title="Nghe phát âm phương án này"
                    className="p-1.5 rounded-xl bg-white/90 hover:bg-white text-blue-600 shadow-xs border border-blue-200 transition hover:scale-110 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </span>
                  {isRevealed && isTargetRight && (
                    <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Pedagogical Explanation */}
        {isRevealed && (
          <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 text-slate-800 space-y-1.5 animate-fadeIn">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="font-black text-amber-900 flex items-center gap-1.5 text-xs sm:text-sm uppercase">
                <Lightbulb className="w-4 h-4 text-amber-600" />
                <span>Đáp án đúng: {q.correctLetter}. {q.options[q.correctAnswer]}</span>
              </div>
              <button
                type="button"
                onClick={() => speakEnglish(q.options[q.correctAnswer])}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Nghe đáp án ({voiceAccent})</span>
              </button>
            </div>
            {q.explanation && (
              <p className="text-xs sm:text-sm leading-relaxed text-slate-700 font-medium pl-5">
                {q.explanation}
              </p>
            )}
          </div>
        )}
      </div>
    );
  };

  // Current unit stats across 50 codes
  const unitCompletedCount = useMemo(() => {
    if (!unitData) return 0;
    return unitData.exams.filter((e) => Boolean(attemptsMap[`${selectedGrade}_${selectedUnit}_${e.c}`])).length;
  }, [unitData, attemptsMap, selectedGrade, selectedUnit]);

  return (
    <div className="space-y-5 relative">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 max-w-md px-4 py-3 rounded-2xl bg-slate-900 text-white font-bold text-xs sm:text-sm shadow-2xl border border-emerald-400/50 flex items-center gap-2 animate-fadeIn">
          <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Busy Overlay while generating 50-code DOCX */}
      {exportBusyMsg && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full text-center space-y-3 shadow-2xl border border-blue-200">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center mx-auto animate-bounce">
              <Download className="w-6 h-6" />
            </div>
            <h4 className="font-black text-slate-900 text-base">{exportBusyMsg}</h4>
            <p className="text-xs text-slate-500">Đang khởi tạo file Word (.docx) chuẩn A4 Times New Roman kèm Phiếu TLTN 20 câu...</p>
          </div>
        </div>
      )}

      {/* =================================================================
          PHẦN A: ĐANG LÀM BÀI KIỂM TRA 15 PHÚT ONLINE SÔI ĐỘNG
         ================================================================= */}
      {activeExam ? (
        <div className="space-y-5 animate-fadeIn">
          {/* STICKY TOP ARENA BAR */}
          <div className="bg-white/95 backdrop-blur-md p-3.5 sm:p-4 rounded-3xl border-2 border-blue-200 shadow-md flex flex-wrap items-center justify-between gap-3 sticky top-14 z-30">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleExitExam}
                className="px-3.5 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-black transition flex items-center gap-1.5 cursor-pointer border border-slate-200"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Thoát</span>
              </button>

              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-lg bg-blue-600 text-white font-black text-xs">
                    Lớp {activeExam.grade}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg bg-amber-400 text-slate-950 font-black text-xs">
                    MÃ ĐỀ: {activeExam.code}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-lg font-black text-xs ${
                    playMode === 'arena' ? 'bg-rose-100 text-rose-700 border border-rose-200' : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                  }`}>
                    {playMode === 'arena' ? '🔥 Đấu Trường Sôi Động' : '⚡ Thi Thử 15 Phút'}
                  </span>
                  {playMode === 'arena' && currentStreak >= 2 && (
                    <span className="px-2.5 py-0.5 rounded-lg bg-gradient-to-r from-orange-500 to-rose-500 text-white font-black text-xs animate-pulse flex items-center gap-1 shadow-xs">
                      <Flame className="w-3.5 h-3.5" />
                      <span>Combo x{currentStreak}!</span>
                    </span>
                  )}
                </div>
                <h3 className="text-sm sm:text-base font-black text-slate-900 mt-0.5 line-clamp-1">
                  {activeExam.unitTitle} (20 Câu • 15 Phút)
                </h3>
              </div>
            </div>

            {/* Controls: View layout, Font, Sound, Timer, Submit */}
            <div className="flex flex-wrap items-center gap-2 ml-auto">
              {/* View mode toggle: Stage vs Full 20 */}
              <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setViewLayout('stage')}
                  className={`px-2.5 py-1 rounded-lg transition cursor-pointer flex items-center gap-1 ${
                    viewLayout === 'stage' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Từng câu</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewLayout('list')}
                  className={`px-2.5 py-1 rounded-lg transition cursor-pointer flex items-center gap-1 ${
                    viewLayout === 'list' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LayoutList className="w-3.5 h-3.5" />
                  <span>Cả 20 câu</span>
                </button>
              </div>

              {/* Font size */}
              <div className="hidden md:inline-flex items-center gap-0.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
                <Type className="w-3.5 h-3.5 text-slate-500 mx-1" />
                {(['normal', 'large', 'xlarge'] as FontSizeMode[]).map((m, i) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleSetFontSize(m)}
                    className={`px-2 py-1 rounded-lg text-xs font-black cursor-pointer ${
                      fontSizeMode === m ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {['A-', 'A', 'A+'][i]}
                  </button>
                ))}
              </div>

              {/* Sound toggle */}
              <button
                type="button"
                onClick={handleToggleSfx}
                className={`p-2 rounded-xl border text-xs font-bold cursor-pointer transition ${
                  sfxEnabled
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                    : 'bg-slate-100 text-slate-500 border-slate-200'
                }`}
                title={sfxEnabled ? 'Đang bật hiệu ứng âm thanh sôi động' : 'Đã tắt âm thanh'}
              >
                {sfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>

              {/* Countdown 15:00 */}
              <div
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl font-mono text-sm sm:text-base font-black border-2 border-b-4 ${
                  isSubmitted
                    ? 'bg-slate-100 text-slate-500 border-slate-300'
                    : timeLeft <= 120
                    ? 'bg-rose-50 text-rose-600 border-rose-400 animate-pulse'
                    : 'bg-blue-50 text-blue-700 border-blue-300'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>{formatTime(timeLeft)}</span>
              </div>

              {!isSubmitted ? (
                <button
                  type="button"
                  onClick={handlePromptSubmit}
                  className="px-4 py-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs sm:text-sm shadow-md cursor-pointer border-b-4 border-emerald-800 flex items-center gap-1.5"
                >
                  <FileCheck2 className="w-4 h-4" />
                  <span>Nộp bài ({Object.keys(selectedAnswers).length}/20)</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => startExam(activeExam, playMode)}
                  className="px-4 py-2 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs sm:text-sm shadow-md cursor-pointer border-b-4 border-blue-800 flex items-center gap-1.5"
                >
                  <RotateCw className="w-4 h-4" />
                  <span>Làm lại</span>
                </button>
              )}
            </div>
          </div>

          {/* PROGRESS BAR & 20-QUESTION PALETTE */}
          <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-600">
              <span>
                Tiến độ làm bài: <strong className="text-blue-600">{Object.keys(selectedAnswers).length}/20 câu</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleAccent(voiceAccent === 'US' ? 'UK' : 'US')}
                  className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 cursor-pointer"
                >
                  {voiceAccent === 'US' ? '🇺🇸 Giọng Mỹ' : '🇬🇧 Giọng Anh'}
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleRate(speechRate >= 0.8 ? 0.68 : 0.85)}
                  className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 cursor-pointer"
                >
                  {speechRate >= 0.8 ? '1.0x Chuẩn' : '🐢 0.7x Chậm'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsIpaModalOpen(true)}
                  className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 font-black cursor-pointer"
                >
                  🗣️ Bảng IPA
                </button>
              </div>
            </div>

            <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500 transition-all duration-300"
                style={{ width: `${(Object.keys(selectedAnswers).length / 20) * 100}%` }}
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {activeExam.questions.map((q, idx) => {
                const ans = selectedAnswers[q.num];
                const isAns = ans !== undefined;
                const isRev = isSubmitted || (playMode === 'arena' && Boolean(revealedQuestions[q.num]));
                const isCor = isRev && ans === q.correctAnswer;
                const isWrg = isRev && isAns && ans !== q.correctAnswer;
                const isCur = viewLayout === 'stage' && currentIdx === idx;

                let cls = 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-400';
                if (isCor) cls = 'bg-emerald-600 text-white border-emerald-700 font-black';
                else if (isWrg) cls = 'bg-rose-600 text-white border-rose-700 font-black';
                else if (isRev) cls = 'bg-amber-100 text-amber-900 border-amber-300 font-bold';
                else if (isAns) cls = 'bg-blue-600 text-white border-blue-700 font-black';

                return (
                  <button
                    key={q.num}
                    type="button"
                    onClick={() => {
                      if (viewLayout === 'stage') {
                        setCurrentIdx(idx);
                      } else {
                        questionRefs.current[q.num]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }
                    }}
                    className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl text-xs font-bold border-2 transition cursor-pointer flex items-center justify-center ${cls} ${
                      isCur ? 'ring-4 ring-amber-400 scale-110' : ''
                    }`}
                  >
                    {q.num}
                  </button>
                );
              })}
            </div>
          </div>

          {/* RESULT BANNER AFTER SUBMISSION */}
          {isSubmitted && submittedResult && (
            <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-[#1e3a8a] via-[#1d4ed8] to-[#312e81] text-white shadow-2xl border-2 border-blue-400 animate-fadeIn space-y-5">
              <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="space-y-2 text-center md:text-left">
                  <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-400/20 text-emerald-200 border border-emerald-400/35 text-xs font-black uppercase">
                    <Trophy className="w-4 h-4 text-amber-300" />
                    <span>Kết Quả Đề 15 Phút • Mã {activeExam.code}</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black">
                    {submittedResult.score >= 9.0
                      ? '🏆 XUẤT SẮC TUYỆT ĐỐI!'
                      : submittedResult.score >= 8.0
                      ? '🥇 THÀNH TÍCH RẤT GIỎI!'
                      : submittedResult.score >= 6.5
                      ? '🥈 KẾT QUẢ KHÁ TỐT!'
                      : submittedResult.score >= 5.0
                      ? '🥉 ĐẠT MỨC TRUNG BÌNH!'
                      : '💪 CỐ GẮNG HƠN Ở MÃ ĐỀ SAU NHÉ!'}
                  </h2>
                  <p className="text-sm text-blue-100 max-w-xl">
                    Các em học sinh thân mến ! Em đã hoàn thành <strong>Mã đề {activeExam.code}</strong> ({activeExam.unitTitle} - Lớp {activeExam.grade}).
                    {bestStreak >= 3 ? ` Chuỗi trả lời đúng liên tiếp tốt nhất: ${bestStreak} câu!` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-5 bg-white/10 p-5 rounded-3xl border border-white/20 backdrop-blur-md shrink-0">
                  <div className="text-center">
                    <span className="text-xs font-bold text-blue-200 uppercase block">Điểm số</span>
                    <span className="text-4xl sm:text-5xl font-black text-amber-300 font-mono">
                      {submittedResult.score}
                    </span>
                    <span className="text-xs text-blue-200 block font-bold">/ 10 điểm</span>
                  </div>
                  <div className="w-px h-14 bg-white/20" />
                  <div className="space-y-1 text-xs sm:text-sm font-bold">
                    <div className="text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Đúng: {submittedResult.correctCount}/20</span>
                    </div>
                    <div className="text-rose-300 flex items-center gap-1.5">
                      <XCircle className="w-4 h-4" />
                      <span>Sai: {20 - submittedResult.correctCount}</span>
                    </div>
                    <div className="text-cyan-200 font-mono">⏱ {formatTime(submittedResult.timeSpentSeconds)}</div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-4 border-t border-white/15">
                <button
                  type="button"
                  onClick={() => startExam(activeExam, playMode)}
                  className="px-4 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs sm:text-sm cursor-pointer flex items-center gap-1.5 border-b-4 border-blue-900"
                >
                  <RotateCw className="w-4 h-4" />
                  <span>Làm lại Mã {activeExam.code}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadSingleDocx(activeExam, true)}
                  className="px-4 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm cursor-pointer flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>Tải Word Mã {activeExam.code} (.docx)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (unitData) {
                      const nextIdx = (unitData.exams.findIndex((e) => e.c === activeExam.code) + 1) % unitData.exams.length;
                      const nextRaw = unitData.exams[nextIdx];
                      if (nextRaw) {
                        setSelectedCode(nextRaw.c);
                        startExam(hydrateQuiz15mExam(unitData, nextRaw), playMode);
                      }
                    }
                  }}
                  className="px-4 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm cursor-pointer flex items-center gap-1.5"
                >
                  <Shuffle className="w-4 h-4" />
                  <span>Thử ngay Mã tiếp theo →</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveExam(null)}
                  className="px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs sm:text-sm cursor-pointer border border-white/25"
                >
                  Về bảng 50 mã đề
                </button>
              </div>
            </div>
          )}

          {/* QUESTION AREA: STAGE VIEW vs LIST VIEW */}
          {viewLayout === 'stage' && !isSubmitted ? (
            <div className="space-y-4">
              {activeExam.questions[currentIdx] && renderQuestionCard(activeExam.questions[currentIdx], true)}

              <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-800 font-black text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Câu trước</span>
                </button>

                <span className="text-[11px] text-slate-400 font-semibold hidden sm:inline">
                  Mẹo: Nhấn phím 1 / 2 / 3 (hoặc A / B / C) để chọn nhanh • ← / → để chuyển câu
                </span>

                {currentIdx < activeExam.questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIdx((i) => Math.min(activeExam.questions.length - 1, i + 1))}
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer shadow"
                  >
                    <span>Câu tiếp theo ({currentIdx + 2}/20)</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handlePromptSubmit}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer shadow"
                  >
                    <FileCheck2 className="w-4 h-4" />
                    <span>Hoàn thành &amp; Chấm điểm</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {activeExam.questions.map((q, idx) =>
                renderQuestionCard(q, false, idx > 0 ? activeExam.questions[idx - 1].passageText : undefined)
              )}

              {!isSubmitted && (
                <div className="bg-white p-5 rounded-3xl border-2 border-slate-200 shadow-md flex flex-wrap items-center justify-between gap-4">
                  <span className="text-sm font-bold text-slate-600">
                    Đã hoàn thành <strong className="text-blue-600">{Object.keys(selectedAnswers).length}/20</strong> câu hỏi.
                  </span>
                  <button
                    type="button"
                    onClick={handlePromptSubmit}
                    className="px-7 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-sm shadow-lg cursor-pointer flex items-center gap-2 border-b-4 border-emerald-800"
                  >
                    <FileCheck2 className="w-5 h-5" />
                    <span>Nộp bài &amp; Chấm điểm ngay</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Confirm Submit Modal */}
          {showConfirmSubmit && (
            <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-amber-300 space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
                  <AlertCircle className="w-6 h-6" />
                </div>
                <div className="text-center space-y-1">
                  <h4 className="text-lg font-black text-slate-900">Còn câu hỏi chưa trả lời!</h4>
                  <p className="text-xs sm:text-sm text-slate-600">
                    Em mới làm <strong>{Object.keys(selectedAnswers).length}/20</strong> câu của Mã đề {activeExam.code}. Em có muốn nộp bài ngay không?
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowConfirmSubmit(false)}
                    className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs cursor-pointer"
                  >
                    Làm tiếp
                  </button>
                  <button
                    type="button"
                    onClick={finishSubmission}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs cursor-pointer"
                  >
                    Nộp bài luôn
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* =================================================================
           PHẦN B: CỔNG CHỌN KHỐI - UNIT - 50 MÃ ĐỀ 15 PHÚT ĐỘC LẬP
           ================================================================= */
        <div className="space-y-5 animate-fadeIn">
          {/* HERO HEADER BANNER */}
          <div className="bg-gradient-to-r from-[#0f294a] via-[#173e75] to-[#1e3a8a] rounded-3xl p-5 sm:p-6 text-white shadow-xl border border-sky-400/35 relative overflow-hidden">
            <div className="absolute -top-12 -right-12 w-56 h-56 bg-cyan-400/15 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {onBackHome && !embeddedInStudentPortal && (
                    <button
                      type="button"
                      onClick={onBackHome}
                      className="px-3 py-1 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1 cursor-pointer border border-white/25"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Trang chủ</span>
                    </button>
                  )}
                  <span className="px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wide shadow">
                    ⚡ MỖI KHỐI 50 MÃ ĐỀ ĐỘC LẬP • CHUẨN BGD&amp;ĐT
                  </span>
                  <span className="px-3 py-1 rounded-full bg-emerald-400/20 text-emerald-200 border border-emerald-300/35 text-xs font-bold">
                    48 Units × 50 Mã = 2.400 Đề
                  </span>
                </div>

                <h1 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight">
                  KHO ĐỀ KIỂM TRA 15 PHÚT TIẾNG ANH THCS (GLOBAL SUCCESS)
                </h1>
                <p className="text-xs sm:text-sm text-blue-100 max-w-3xl leading-relaxed">
                  Các em học sinh thân mến ! Mỗi Unit đều có sẵn <strong>50 mã đề 15 phút độc lập</strong> (20 câu trắc nghiệm A, B, C chuẩn mực).
                  Có thể <strong>làm bài online sôi động</strong> ngay trên web hoặc <strong>tải về file Word (.docx) chuẩn mẫu 3 trang</strong> (kèm Phiếu TLTN &amp; Bảng đáp án).
                </p>
              </div>

              {onOpenStudentPortal && !embeddedInStudentPortal && (
                <button
                  type="button"
                  onClick={onOpenStudentPortal}
                  className="shrink-0 px-4 py-2.5 rounded-2xl bg-[#ee7420] hover:bg-[#d96210] text-white font-black text-xs sm:text-sm shadow-lg flex items-center gap-2 cursor-pointer"
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>Đăng Nhập Góc Học Sinh (Lưu Điểm)</span>
                </button>
              )}
            </div>

            {/* GRADE SELECTOR TABS */}
            <div className="relative z-10 mt-5 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black text-sky-200 uppercase flex items-center gap-1.5 mr-1">
                  <GraduationCap className="w-4 h-4 text-sky-300" />
                  <span>1. Chọn Khối Lớp:</span>
                </span>
                {[6, 7, 8, 9].map((g) => {
                  const active = selectedGrade === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        setSelectedGrade(g);
                        setSelectedCode(`${g}01`);
                      }}
                      className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-black transition cursor-pointer flex items-center gap-2 ${
                        active
                          ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-lg scale-105'
                          : 'bg-white/10 hover:bg-white/20 text-white border border-white/20'
                      }`}
                    >
                      <span>Tiếng Anh {g}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono font-bold ${
                        active ? 'bg-slate-950/15 text-slate-950' : 'bg-black/25 text-sky-200'
                      }`}>
                        {g}01–{g}50
                      </span>
                    </button>
                  );
                })}
              </div>

              <span className="text-[11px] text-sky-200 font-medium italic">
                Công cụ hỗ trợ, tham khảo dành cho giáo viên &amp; học sinh • Tác giả Đinh Thành (0915.213717)
              </span>
            </div>
          </div>

          {loadError && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-300 text-rose-800 text-sm font-bold flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{loadError}</span>
            </div>
          )}

          {/* STEP 2: UNIT SELECTOR */}
          <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm sm:text-base font-black text-slate-900 uppercase flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-blue-600" />
                <span>2. Chọn Unit Bài Học — Tiếng Anh {selectedGrade} (12 Units)</span>
              </h2>
              <span className="text-xs font-bold text-blue-600">
                Mỗi Unit có 50 mã đề độc lập ({selectedGrade}01 – {selectedGrade}50)
              </span>
            </div>

            {isLoadingIndex ? (
              <div className="py-8 text-center text-sm text-slate-500 font-semibold">
                Đang tải danh mục 48 Units...
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
                {(indexData?.grades[String(selectedGrade)]?.units || []).map((u) => {
                  const isSel = selectedUnit === u.u;
                  const shortTitle = u.title.replace(/^Unit\s*\d+:\s*/i, '');
                  const doneInUnit = u.codes.filter((c) => Boolean(attemptsMap[`${selectedGrade}_${u.u}_${c}`])).length;

                  return (
                    <button
                      key={u.u}
                      type="button"
                      onClick={() => setSelectedUnit(u.u)}
                      className={`p-3 rounded-2xl border-2 text-left transition flex flex-col justify-between cursor-pointer ${
                        isSel
                          ? 'border-blue-600 bg-blue-50/90 shadow-md ring-3 ring-blue-500/20'
                          : 'border-slate-200 hover:border-blue-300 hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-md uppercase ${
                            isSel ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                          }`}>
                            Unit {u.u}
                          </span>
                          {doneInUnit > 0 && (
                            <span className="text-[10px] font-black text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded-md">
                              {doneInUnit}/50
                            </span>
                          )}
                        </div>
                        <div className="text-xs sm:text-sm font-black text-slate-900 line-clamp-1" title={u.title}>
                          {shortTitle}
                        </div>
                      </div>
                      <div className="text-[10px] text-slate-500 line-clamp-1 mt-1">
                        {u.sub.replace(/^Chủ đề:\s*/i, '')}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* STEP 3: 50 INDEPENDENT EXAM CODES GRID & ACTION DECK */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* LEFT 7 COLS: 50 CODES GRID */}
            <div className="lg:col-span-7 bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm sm:text-base font-black text-slate-900 uppercase flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>3. Chọn 1 Trong 50 Mã Đề Độc Lập (Unit {selectedUnit})</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Đã hoàn thành <strong className="text-emerald-600">{unitCompletedCount}/50</strong> mã đề trong Unit này
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <input
                    type="text"
                    value={codeSearch}
                    onChange={(e) => setCodeSearch(e.target.value.replace(/\D/g, '').slice(0, 3))}
                    placeholder={`Tìm mã (${selectedGrade}01..)`}
                    className="w-32 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={handleRollRandomCode}
                    disabled={isRollingDice || isLoadingUnit}
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs shadow-sm flex items-center gap-1.5 cursor-pointer transition active:scale-95"
                  >
                    <Shuffle className={`w-3.5 h-3.5 ${isRollingDice ? 'animate-spin' : ''}`} />
                    <span>Bốc Ngẫu Nhiên</span>
                  </button>
                </div>
              </div>

              {isLoadingUnit ? (
                <div className="py-12 text-center text-sm text-slate-500 font-bold">
                  Đang nạp 50 mã đề Lớp {selectedGrade} - Unit {selectedUnit}...
                </div>
              ) : (
                <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                  {filteredCodes.map((code) => {
                    const att = attemptsMap[`${selectedGrade}_${selectedUnit}_${code}`];
                    const isSel = selectedCode === code;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          quizSoundEffects.playSelect();
                          setSelectedCode(code);
                        }}
                        className={`relative py-2 px-1 rounded-xl border-2 font-mono text-xs sm:text-sm font-black transition cursor-pointer flex flex-col items-center justify-center ${
                          isSel
                            ? 'bg-gradient-to-b from-blue-600 to-indigo-700 text-white border-amber-400 ring-3 ring-amber-400/50 shadow-md scale-105'
                            : att
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-400 hover:bg-emerald-100'
                            : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-blue-400 hover:bg-blue-50/60'
                        }`}
                        title={att ? `Mã ${code} • Điểm cao nhất: ${att.score}/10` : `Chọn Mã đề ${code}`}
                      >
                        <span>{code}</span>
                        {att && (
                          <span className={`text-[9px] font-sans font-black leading-none mt-0.5 ${
                            isSel ? 'text-amber-300' : 'text-emerald-700'
                          }`}>
                            ★{att.score}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-3 h-3 rounded bg-blue-600 inline-block" /> Đang chọn
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-3 h-3 rounded bg-emerald-100 border border-emerald-400 inline-block" /> Đã làm
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-3 h-3 rounded bg-slate-100 border border-slate-300 inline-block" /> Chưa làm
                  </span>
                </div>
                <span>Mỗi mã đề xáo trộn câu hỏi &amp; đáp án A, B, C độc lập</span>
              </div>
            </div>

            {/* RIGHT 5 COLS: SELECTED CODE ACTION DECK (ONLINE + WORD DOWNLOAD) */}
            <div className="lg:col-span-5 space-y-4">
              {currentExamModel && (
                <div className="bg-white p-5 rounded-3xl border-2 border-blue-500/40 shadow-lg space-y-4">
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-3 py-1 rounded-xl bg-blue-600 text-white font-black text-xs font-mono">
                          MÃ ĐỀ {currentExamModel.code}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs">
                          Lớp {currentExamModel.grade} • Unit {currentExamModel.unitNumber}
                        </span>
                      </div>
                      <h4 className="text-base sm:text-lg font-black text-slate-900 mt-1.5">
                        {currentExamModel.unitTitle}
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        20 câu trắc nghiệm (A, B, C) • Thời gian: 15 phút • 0.5đ/câu
                      </p>
                    </div>

                    {attemptsMap[`${selectedGrade}_${selectedUnit}_${currentExamModel.code}`] && (
                      <div className="px-3 py-1.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-center shrink-0">
                        <div className="text-[10px] font-bold text-emerald-700 uppercase">Điểm đạt</div>
                        <div className="text-base font-black text-emerald-800 font-mono">
                          {attemptsMap[`${selectedGrade}_${selectedUnit}_${currentExamModel.code}`].score}/10
                        </div>
                      </div>
                    )}
                  </div>

                  {/* ONLINE PLAY BUTTONS */}
                  <div className="space-y-2.5">
                    <div className="text-xs font-black text-slate-700 uppercase tracking-wide flex items-center gap-1.5">
                      <Zap className="w-4 h-4 text-rose-500" />
                      <span>Làm Online Sôi Động Ngay:</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => startExam(currentExamModel, 'arena')}
                      className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-rose-600 via-orange-500 to-amber-500 hover:brightness-105 text-white font-black text-sm shadow-lg transition cursor-pointer flex items-center justify-center gap-2 border-b-4 border-rose-800 active:border-b-2 active:translate-y-0.5"
                    >
                      <Flame className="w-5 h-5 text-yellow-200" />
                      <span>🔥 Đấu Trường Sôi Động (Chấm Tức Thì + Combo)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => startExam(currentExamModel, 'timed')}
                      className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-xs sm:text-sm shadow-md transition cursor-pointer flex items-center justify-center gap-2 border-b-4 border-blue-800 active:border-b-2 active:translate-y-0.5"
                    >
                      <Clock className="w-4 h-4 text-sky-200" />
                      <span>⚡ Thi Thử Chuẩn 15 Phút (Chấm Cuối Giờ)</span>
                    </button>
                  </div>

                  {/* WORD DOWNLOAD SECTION (CHUẨN MẪU) */}
                  <div className="pt-3 border-t border-slate-100 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-slate-700 uppercase tracking-wide flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-emerald-600" />
                        <span>Tải Về Word (.docx) Chuẩn Mẫu:</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewExam(currentExamModel);
                          setPreviewFace(1);
                        }}
                        className="text-xs font-black text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Xem trước 3 trang</span>
                      </button>
                    </div>

                    {/* Editable School Name */}
                    <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200">
                      <School className="w-4 h-4 text-slate-500 shrink-0 ml-1" />
                      <input
                        type="text"
                        value={schoolName}
                        onChange={(e) => {
                          setSchoolName(e.target.value);
                          saveSchoolName(e.target.value);
                        }}
                        placeholder="Nhập tên trường in trên đầu đề..."
                        className="flex-1 bg-transparent text-xs font-bold text-slate-800 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleDownloadSingleDocx(currentExamModel, true)}
                        className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-sm transition cursor-pointer flex items-center justify-center gap-1.5"
                        title="Tải file Word .docx gồm: Trang 1 Đề 20 câu (1 mặt A4) + Trang 2 Phiếu TLTN + Trang 3 Bảng đáp án"
                      >
                        <Download className="w-4 h-4 shrink-0" />
                        <span>Tải Mã {currentExamModel.code} (Chuẩn 3 Trang)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownloadSingleDocx(currentExamModel, false)}
                        className="py-2.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-black text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
                        title="Chỉ gồm Trang 1 Đề + Trang 2 Phiếu TLTN để học sinh tự làm không lộ đáp án"
                      >
                        <FileText className="w-4 h-4 shrink-0" />
                        <span>Đề + Phiếu (Không Đáp Án)</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleDownloadAll50Docx}
                      className="w-full py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 font-black text-xs transition cursor-pointer flex items-center justify-center gap-2 shadow-xs"
                    >
                      <Package className="w-4 h-4 shrink-0" />
                      <span>Tải Trọn Bộ 50 Mã Đề Unit {selectedUnit} (.docx + Bảng Đáp Án)</span>
                    </button>

                    <div className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-200 leading-relaxed">
                      • <strong>Trang 1:</strong> Đúng 20 câu gọn trên 1 mặt A4 (Times New Roman 10.5pt).<br />
                      • <strong>Trang 2:</strong> Phiếu trả lời trắc nghiệm 20 câu chuẩn sạch (đã bỏ chữ 8C).<br />
                      • <strong>Trang 3:</strong> Bảng đáp án rút gọn chấm nhanh trong vài giây.
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================
          MODAL XEM TRƯỚC BẢN IN CHUẨN MẪU 3 TRANG A4
         ================================================================= */}
      {previewExam && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-blue-400/40 rounded-3xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Modal Header */}
            <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="text-sm sm:text-base font-black text-white">
                  👁️ XEM TRƯỚC CHUẨN MẪU A4 • MÃ ĐỀ {previewExam.code} (LỚP {previewExam.grade} - UNIT {previewExam.unitNumber})
                </h4>
                <p className="text-xs text-slate-400">
                  Bản in Word (.docx) giữ nguyên 100% quy cách 3 trang A4 chuẩn Bộ GD&amp;ĐT
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDownloadSingleDocx(previewExam, true)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Tải .docx Chuẩn 3 Trang</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewExam(null)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* 3 Page Switch Tabs */}
            <div className="px-5 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {[
                  { id: 1 as const, label: '📄 Trang 1: Đề 20 câu (1 mặt A4)' },
                  { id: 2 as const, label: '📝 Trang 2: Phiếu TLTN 20 câu' },
                  { id: 3 as const, label: '🔑 Trang 3: Bảng đáp án rút gọn' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPreviewFace(tab.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
                      previewFace === tab.id
                        ? 'bg-blue-600 text-white shadow'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>In nhanh</span>
              </button>
            </div>

            {/* A4 Canvas */}
            <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-slate-800">
              <div
                className="bg-white text-black mx-auto max-w-[780px] p-6 sm:p-8 rounded-lg shadow-2xl border border-slate-300"
                style={{ fontFamily: "'Times New Roman', Times, serif" }}
              >
                {previewFace === 1 && (
                  <div className="space-y-1.5 text-[13.5px] leading-[1.3]">
                    {/* 2x2 Header Table */}
                    <div className="grid grid-cols-2 gap-2 border-b border-slate-300 pb-1.5">
                      <div>
                        <div className="font-bold uppercase">{(schoolName || 'TRƯỜNG THCS ........').toUpperCase()}</div>
                        <div className="text-[13px]">Họ và tên: ......................................... Lớp: {previewExam.grade}.....</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold">BÀI KIỂM TRA 15 PHÚT • NĂM HỌC {previewExam.year}</div>
                        <div className="font-bold text-blue-700">MÔN: TIẾNG ANH {previewExam.grade} • MÃ ĐỀ: {previewExam.code}</div>
                      </div>
                    </div>

                    <div className="text-center font-bold uppercase text-[14.5px] text-slate-900 py-1">
                      {previewExam.unitTitle}
                    </div>

                    {/* Part I */}
                    <div className="font-bold">
                      {previewExam.part1Header.split('. ')[0]}.{' '}
                      <span className="font-normal italic">{previewExam.part1Header.split('. ').slice(1).join('. ')}</span>
                    </div>
                    <div className="space-y-1">
                      {previewExam.questions.slice(0, 10).map((q) => (
                        <div key={q.num}>
                          <div>{q.num}. {q.question}</div>
                          <div className="grid grid-cols-3 gap-2 pl-2 text-[13px]">
                            <span>A. {q.options[0]}</span>
                            <span>B. {q.options[1]}</span>
                            <span>C. {q.options[2]}</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Part II */}
                    <div className="font-bold pt-1">
                      {previewExam.part2Header.split('. ')[0]}.{' '}
                      <span className="font-normal italic">{previewExam.part2Header.split('. ').slice(1).join('. ')}</span>
                    </div>
                    <div className="space-y-1">
                      {previewExam.questions.slice(10, 20).map((q, idx, arr) => {
                        const prev = idx > 0 ? arr[idx - 1] : null;
                        const showPas = Boolean(q.passageText) && q.passageText !== prev?.passageText;
                        return (
                          <div key={q.num}>
                            {showPas && (
                              <div className="my-1.5 text-[12.5px]">
                                <div className="font-bold italic text-blue-900">
                                  Reading: Read the short passage and choose A, B, or C.
                                </div>
                                <div className="italic text-slate-900">{q.passageText}</div>
                              </div>
                            )}
                            <div>{q.num}. {q.question}</div>
                            <div className="grid grid-cols-3 gap-2 pl-2 text-[13px]">
                              <span>A. {q.options[0]}</span>
                              <span>B. {q.options[1]}</span>
                              <span>C. {q.options[2]}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="text-center font-bold italic text-slate-500 text-[12.5px] pt-2">
                      --- HẾT ---
                    </div>
                  </div>
                )}

                {previewFace === 2 && (
                  <div className="text-center space-y-2">
                    <img
                      src="/app-15p-tienganh/phieu_trac_nghiem_20_cau.png"
                      alt="Phiếu trả lời trắc nghiệm 20 câu chuẩn sạch"
                      className="mx-auto max-w-full h-auto border border-slate-200 rounded"
                    />
                  </div>
                )}

                {previewFace === 3 && (
                  <div className="space-y-3">
                    <div className="text-center font-bold text-[17px] text-red-700 uppercase">
                      BẢNG ĐÁP ÁN ĐỀ KIỂM TRA 15 PHÚT (RÚT GỌN)
                    </div>
                    <div className="text-center italic text-[14px]">
                      Môn: Tiếng Anh {previewExam.grade} • {previewExam.unitTitle} • Năm học {previewExam.year}
                      <br />
                      (Mỗi câu đúng 0.5 điểm • Thang điểm 10.0 • Dành cho Giáo viên chấm điểm)
                    </div>

                    <table className="w-full max-w-lg mx-auto border-collapse border border-black text-center text-[14px]">
                      <thead>
                        <tr className="bg-slate-100 font-bold">
                          <th className="border border-black py-1.5 px-3">Câu</th>
                          <th className="border border-black py-1.5 px-3">Mã {previewExam.code}</th>
                          <th className="border border-black py-1.5 px-3">Câu</th>
                          <th className="border border-black py-1.5 px-3">Mã {previewExam.code}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Array.from({ length: 10 }, (_, i) => (
                          <tr key={i} className={i % 2 === 1 ? 'bg-slate-50' : ''}>
                            <td className="border border-black py-1 font-bold">{i + 1}</td>
                            <td className="border border-black py-1 font-bold text-red-600">
                              {previewExam.questions[i]?.correctLetter}
                            </td>
                            <td className="border border-black py-1 font-bold">{i + 11}</td>
                            <td className="border border-black py-1 font-bold text-red-600">
                              {previewExam.questions[i + 10]?.correctLetter}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL BẢNG 44 ÂM IPA */}
      <IpaChartPronunciationModal
        isOpen={isIpaModalOpen}
        onClose={() => setIsIpaModalOpen(false)}
      />
    </div>
  );
};
