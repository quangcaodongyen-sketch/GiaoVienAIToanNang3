import audioPronunciationService, { VoiceAccent } from '../services/audioPronunciationService';
import { IpaChartPronunciationModal } from './IpaChartPronunciationModal';
import React, { useState, useEffect, useRef } from 'react';
import { 
  BookOpen, 
  CheckCircle2, 
  XCircle, 
  RotateCw, 
  ArrowRight,
  HelpCircle, 
  Sparkles, 
  Trophy, 
  GraduationCap,
  Layers,
  FileCheck2,
  Check,
  FolderOpen,
  Compass,
  Volume2,
  BookMarked,
  MessageSquare,
  Type,
  Lightbulb
} from 'lucide-react';
import { studentGradebookService, StudentProfile } from '../services/studentGradebookService';
import { 
  TEXTBOOK_UNITS_DATA, 
  SGKUnit, 
  SGKSection, 
  SGKExerciseQuestion, 
  getSGKUnitsByGrade 
} from '../data/textbookExercisesData';

export type FontSizeMode = 'normal' | 'large' | 'xlarge';

// Bốn phương án cùng một kiểu, chỉ đổi màu khi chọn và khi chấm đúng/sai
const OPTION_THEMES = ['A', 'B', 'C', 'D'].map(label => ({
  label,
  badge: 'bg-slate-100 text-slate-700',
  badgeActive: 'bg-[#0f4c81] text-white',
  unselected: 'border border-slate-300 bg-white hover:border-[#0f4c81] text-slate-900',
  selected: 'border border-[#0f4c81] bg-[#e3edf6] text-slate-900',
  accentText: 'text-slate-900'
}));


// Phân loại dạng bài tập bám sát SGK Global Success
const getQuestionTypeMeta = (q: SGKExerciseQuestion) => {
  const text = (q.question || '').toLowerCase();
  const exp = (q.explanation || '').toLowerCase();
  if (text.includes('pronounced') || text.includes('underlined') || exp.includes('phát âm') || exp.includes('ngữ âm')) {
    return { label: 'Phát Âm & Ngữ Âm', color: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30', icon: '🎵' };
  }
  if (text.includes('stress') || exp.includes('trọng âm')) {
    return { label: 'Trọng Âm Từ Vựng', color: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30', icon: '⚡' };
  }
  if (text.includes('read') || text.includes('passage') || exp.includes('đọc hiểu') || exp.includes('đoạn văn')) {
    return { label: 'Đọc Hiểu Đoạn Văn', color: 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30', icon: '📑' };
  }
  if (text.includes('mistake') || text.includes('error') || text.includes('needs correction') || exp.includes('lỗi sai')) {
    return { label: 'Tìm Lỗi Sai', color: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30', icon: '🔍' };
  }
  if (text.includes('closest') || text.includes('opposite') || text.includes('means') || exp.includes('từ đồng nghĩa') || exp.includes('trái nghĩa')) {
    return { label: 'Từ Đồng Nghĩa / Trái Nghĩa', color: 'bg-teal-500/15 text-teal-800 dark:text-teal-300 border-teal-500/30', icon: '📚' };
  }
  if (text.includes('lan:') || text.includes('nam:') || text.includes('mai:') || text.includes('peter:') || text.includes(' - ')) {
    return { label: 'Giao Tiếp Everyday English', color: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30', icon: '💬' };
  }
  if (exp.includes('thì ') || exp.includes('hiện tại') || exp.includes('quá khứ') || exp.includes('câu điều kiện') || exp.includes('bị động') || exp.includes('ngữ pháp')) {
    return { label: 'Ngữ Pháp & Cấu Trúc', color: 'bg-cyan-500/15 text-cyan-800 dark:text-cyan-300 border-cyan-500/30', icon: '📐' };
  }
  return { label: 'Từ Vựng Chuyên Đề SGK', color: 'bg-indigo-500/15 text-indigo-800 dark:text-indigo-300 border-indigo-500/30', icon: '📖' };
};

export interface TextbookExercisePortalProps {
  studentGrade?: number;
  initialUnitNumber?: number;
}

export const TextbookExercisePortal: React.FC<TextbookExercisePortalProps> = ({ studentGrade, initialUnitNumber }) => {
  // Navigation State
  const [selectedGrade, setSelectedGrade] = useState<number>(() => {
    return studentGrade || 8;
  });

  useEffect(() => {
    if (studentGrade) {
      setSelectedGrade(studentGrade);
    }
  }, [studentGrade]);

  const [selectedUnitNum, setSelectedUnitNum] = useState<number>(initialUnitNumber || 4);

  useEffect(() => {
    if (initialUnitNumber) {
      setSelectedUnitNum(initialUnitNumber);
    }
  }, [initialUnitNumber]);
  const [activeSectionId, setActiveSectionId] = useState<string>('getting_started');
  // Lấy thông tin học sinh đang làm bài
  const [activeStudent, setActiveStudent] = useState<StudentProfile | null>(() => studentGradebookService.getActiveStudent());
  const [shuffleSeed, setShuffleSeed] = useState<number>(0);
  const [toastNotify, setToastNotify] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastNotify(msg);
    setTimeout(() => setToastNotify(null), 3000);
  };

  const handleShuffleNewQuestions = () => {
    setShuffleSeed(prev => prev + 1);
    setSelectedAnswers({});
    setIsSubmitted(false);
    setScoreResult(null);
    showToast('Đã xáo trộn đề thành công! Bạn có bộ câu hỏi và đáp án tươi mới.');
  };

  const [isFullUnitMode, setIsFullUnitMode] = useState<boolean>(false);

  // Font size setting (defaults to 'large' for large, clear readability)
  const [fontSizeMode, setFontSizeMode] = useState<FontSizeMode>(() => {
    try {
      const saved = localStorage.getItem('sgk_font_size_mode');
      return (saved as FontSizeMode) || 'large';
    } catch {
      return 'large';
    }
  });

  // Exercise Session State
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [scoreResult, setScoreResult] = useState<{
    score: number;
    correctCount: number;
    totalQuestions: number;
  } | null>(null);

  // Section completion memory (stored in localStorage)
  const [completedSections, setCompletedSections] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem('sgk_completed_sections');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const questionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Get units for current grade
  const gradeUnits = getSGKUnitsByGrade(selectedGrade);
  const currentUnit: SGKUnit = 
    gradeUnits.find(u => u.unitNumber === selectedUnitNum) || gradeUnits[0] || TEXTBOOK_UNITS_DATA[0];

  // Auto reset unit to 1 when changing grade if unit out of bounds
  useEffect(() => {
    if (!gradeUnits.some(u => u.unitNumber === selectedUnitNum)) {
      setSelectedUnitNum(1);
    }
  }, [selectedGrade]);

  const handleSetFontSize = (mode: FontSizeMode) => {
    setFontSizeMode(mode);
    try {
      localStorage.setItem('sgk_font_size_mode', mode);
    } catch {}
  };

  // Audio Pronunciation Service State & Controls chuẩn tuyệt đối
  const [isIpaModalOpen, setIsIpaModalOpen] = useState(false);
  const [voiceAccent, setVoiceAccent] = useState<VoiceAccent>(() => audioPronunciationService.getAccent());
  const [speechRate, setSpeechRate] = useState<number>(() => audioPronunciationService.getRate());

  const handleToggleAccent = (newAccent: VoiceAccent) => {
    setVoiceAccent(newAccent);
    audioPronunciationService.setAccent(newAccent);
  };

  const handleToggleRate = (newRate: number) => {
    setSpeechRate(newRate);
    audioPronunciationService.setRate(newRate);
  };

  // Text to speech for authentic English pronunciation chuẩn tuyệt đối
  const speakSentence = (text: string, customRate?: number) => {
    const clean = text.replace(/_{2,}/g, 'blank').replace(/\[.*?\]/g, '');
    audioPronunciationService.speak(clean, {
      accent: voiceAccent,
      rate: customRate || speechRate
    });
  };

  const speakOption = (optText: string, customRate?: number) => {
    audioPronunciationService.speak(optText, {
      accent: voiceAccent,
      rate: customRate || speechRate
    });
  };

  // Current active questions
  const activeQuestions: SGKExerciseQuestion[] = React.useMemo(() => {
    if (!currentUnit || !currentUnit.sections) return [];
    if (isFullUnitMode) {
      return currentUnit.sections.flatMap(s => s.questions);
    }
    const sec = currentUnit.sections.find(s => s.sectionId === activeSectionId);
    return sec ? sec.questions : currentUnit.sections[0]?.questions || [];
  }, [currentUnit, activeSectionId, isFullUnitMode]);

  // Reset exercise when changing section or unit
  const handleSelectSection = (sectionId: string) => {
    setIsFullUnitMode(false);
    setActiveSectionId(sectionId);
    setSelectedAnswers({});
    setIsSubmitted(false);
    setScoreResult(null);
  };

  const handleSelectFullUnit = () => {
    setIsFullUnitMode(true);
    setSelectedAnswers({});
    setIsSubmitted(false);
    setScoreResult(null);
  };

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    if (isSubmitted) return;
    setSelectedAnswers(prev => ({
      ...prev,
      [questionId]: optionIndex
    }));
  };

  // Submit and grade instantly
  const handleSubmitExercises = () => {
    if (activeQuestions.length === 0) return;
    let correct = 0;
    activeQuestions.forEach(q => {
      if (selectedAnswers[q.id] === q.correctAnswer) {
        correct++;
      }
    });

    const score = Number(((correct / activeQuestions.length) * 10).toFixed(1));
    const result = {
      score,
      correctCount: correct,
      totalQuestions: activeQuestions.length
    };

    setIsSubmitted(true);
    setScoreResult(result);

    // Save section completion
    const key = `g${selectedGrade}_u${selectedUnitNum}_${isFullUnitMode ? 'full' : activeSectionId}`;
    const updated = { ...completedSections, [key]: score };
    setCompletedSections(updated);
    try {
      localStorage.setItem('sgk_completed_sections', JSON.stringify(updated));
    } catch {}

        // Lưu vào Sổ Điểm Trực Tuyến Toàn Diện
    const curStudent = studentGradebookService.getActiveStudent();
    if (curStudent) {
      const sectionName = isFullUnitMode 
        ? 'Toàn bộ 7 phần SGK' 
        : (currentUnit.sections.find(s => s.sectionId === activeSectionId)?.sectionName || 'Bài tập SGK');

      studentGradebookService.recordSubmission({
        studentId: curStudent.id,
        studentCode: curStudent.studentCode,
        studentName: curStudent.name,
        classId: curStudent.classId,
        className: curStudent.className,
        grade: selectedGrade,
        testType: 'sgk_exercise',
        unitNumber: selectedUnitNum,
        unitTitle: currentUnit.title,
        testTitle: `${currentUnit.title}: ${sectionName}`,
        score: score,
        correctCount: correct,
        totalQuestions: activeQuestions.length,
        timeSpentSeconds: 300,
      });
      showToast(`Đã tự động ghi nhận điểm ${score} vào Sổ Điểm Lớp ${curStudent.className}!`);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRetake = () => {
    setSelectedAnswers({});
    setIsSubmitted(false);
    setScoreResult(null);
  };

  const handleNextSection = () => {
    if (!currentUnit || !currentUnit.sections) return;
    const currentIdx = currentUnit.sections.findIndex(s => s.sectionId === activeSectionId);
    if (currentIdx !== -1 && currentIdx < currentUnit.sections.length - 1) {
      const nextSec = currentUnit.sections[currentIdx + 1];
      handleSelectSection(nextSec.sectionId);
    } else {
      if (selectedUnitNum < gradeUnits.length) {
        setSelectedUnitNum(selectedUnitNum + 1);
        handleSelectSection('getting_started');
      }
    }
  };

  const scrollToQuestion = (id: string) => {
    const el = questionRefs.current[id];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const currentSectionObj = currentUnit?.sections.find(s => s.sectionId === activeSectionId);

  // Typography helpers based on user preference
  const getQuestionSizeClass = () => {
    switch (fontSizeMode) {
      case 'normal': return 'text-base sm:text-lg lg:text-xl font-bold';
      case 'xlarge': return 'text-xl sm:text-2xl lg:text-3xl font-black';
      case 'large':
      default: return 'text-lg sm:text-xl lg:text-2xl font-bold';
    }
  };

  const getOptionSizeClass = () => {
    switch (fontSizeMode) {
      case 'normal': return 'text-sm sm:text-base font-semibold';
      case 'xlarge': return 'text-lg sm:text-xl font-bold';
      case 'large':
      default: return 'text-base sm:text-lg font-bold';
    }
  };

  const getExplanationSizeClass = () => {
    switch (fontSizeMode) {
      case 'normal': return 'text-xs sm:text-sm font-medium';
      case 'xlarge': return 'text-base sm:text-lg font-medium';
      case 'large':
      default: return 'text-sm sm:text-base font-medium';
    }
  };

  const SECTION_ICONS = [
    Sparkles,       // 1. Getting Started
    BookOpen,       // 2. Closer Look 1
    Layers,         // 3. Closer Look 2
    MessageSquare,  // 4. Communication
    Compass,        // 5. Skills 1
    FileCheck2,     // 6. Skills 2
    Trophy          // 7. Looking Back
  ];

  const answeredCount = Object.keys(selectedAnswers).length;

  return (
    <div className="space-y-6">
      {toastNotify && (
        <div className="fixed top-20 right-6 z-50 bg-emerald-600 text-white px-5 py-3 rounded-xl shadow-2xl flex items-center gap-2 border border-emerald-400/50 animate-bounce">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span className="font-bold text-sm">{toastNotify}</span>
        </div>
      )}
      {/* HEADER BANNER - SLIM & COMPACT */}
      <div className="text-slate-900">
        <div className="mb-3"><h2 className="text-2xl font-bold">Bài tập SGK Tiếng Anh {studentGrade || selectedGrade}</h2><p className="text-slate-600">Bảy phần theo sách Global Success, có nghe phát âm.</p></div>

        {/* BỘ LỌC CHỌN KHỐI LỚP HOẶC KHÓA THEO LỚP HỌC SINH */}
        {!studentGrade && (
          <div className="relative z-10 pt-2.5 border-t border-blue-500/30 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-600 flex items-center gap-1">
              <GraduationCap className="w-3.5 h-3.5 text-emerald-400" />
              <span>Khối lớp:</span>
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {[6, 7, 8, 9, 10, 11, 12].map(g => (
                <button
                  key={g}
                  type="button"
                  onClick={() => {
                    setSelectedGrade(g);
                    setSelectedUnitNum(1);
                    handleSelectSection('getting_started');
                  }}
                  className={`px-3 py-1 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                    selectedGrade === g
                      ? 'bg-gradient-to-r from-emerald-400 to-teal-300 text-slate-950 shadow-md font-black scale-105'
                      : 'bg-white border border-slate-300 text-slate-800'
                  }`}
                >
                  <span>Lớp {g}</span>
                  {g <= 9 ? (
                    <span className="text-[10px] px-1 py-0.2 rounded bg-white text-emerald-700 font-bold">THCS</span>
                  ) : (
                    <span className="text-[10px] px-1 py-0.2 rounded bg-white text-slate-600 font-bold">THPT</span>
                  )}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* CHỌN UNIT THEO LỚP */}
      <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            
            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white uppercase tracking-wider">
              Chọn Unit
            </h3>
          </div>
          
        </div>

        {/* Thanh cuộn ngang các Unit */}
        <div className="flex items-center gap-2.5 overflow-x-auto pb-2 scrollbar-thin">
          {gradeUnits.map(unit => {
            const isSelected = unit.unitNumber === selectedUnitNum;
            return (
              <button
                key={unit.unitNumber}
                type="button"
                onClick={() => {
                  setSelectedUnitNum(unit.unitNumber);
                  handleSelectSection('getting_started');
                }}
                className={`shrink-0 px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer text-left flex flex-col gap-1 border ${
                  isSelected
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-[#0f4c81]'
                    : 'bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700/80 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                }`}
              >
                <span className={`text-[11px] font-black uppercase ${isSelected ? 'text-white' : 'text-slate-600'}`}>
                  Unit {unit.unitNumber}
                </span>
                <span className="truncate max-w-[200px] font-bold">
                  {unit.title.replace(/^Unit\s*\d+:\s*/i, '')}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* THÔNG TIN UNIT & ĐIỀU HƯỚNG 7 PHẦN SGK */}
      {currentUnit && (
        <div className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          {/* Thông tin bài học */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-1">
                {currentUnit.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1 font-medium">
                {currentUnit.theme}. <span className="font-bold text-slate-800 dark:text-slate-100">{currentUnit.grammarSummary}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={handleSelectFullUnit}
              className={`px-5 py-3 rounded-2xl text-xs sm:text-sm font-black transition-all cursor-pointer flex items-center gap-2 shadow-sm ${
                isFullUnitMode
                  ? 'bg-amber-500 text-slate-950 font-black ring-4 ring-amber-400/30'
                  : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white shadow-md'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>Làm toàn bộ Unit (35 câu)</span>
            </button>
          </div>

          {/* 7 PHẦN CỦA SGK */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs sm:text-sm font-black text-slate-800 dark:text-slate-200 flex items-center gap-2">
                
                <span>Chọn phần</span>
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
              {currentUnit.sections.map((sec, idx) => {
                const isCurrent = !isFullUnitMode && activeSectionId === sec.sectionId;
                const completedScore = completedSections[`g${selectedGrade}_u${selectedUnitNum}_${sec.sectionId}`];
                const IconComponent = SECTION_ICONS[idx % SECTION_ICONS.length];
                
                return (
                  <button
                    key={sec.sectionId}
                    type="button"
                    onClick={() => handleSelectSection(sec.sectionId)}
                    className={`px-4 py-3 rounded-2xl border text-left transition-all flex flex-col justify-between cursor-pointer gap-2.5 ${
                      isCurrent
                        ? 'border-[#0f4c81] bg-[#e3edf6]'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900 shadow-xs'
                    }`}
                  >
                    <div>
                      
                      <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-snug">
                        {sec.sectionName.replace(/^\d+\.\s*/, '').replace(/\s*\(.*?\)/, '')}
                      </h4>
                    </div>

                    <div className="text-sm">
                      {completedScore !== undefined ? (
                        <span className="font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5 bg-emerald-100 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded">
                          <Check className="w-3 h-3" /> {completedScore}đ
                        </span>
                      ) : (
                        <span className="text-slate-600 font-medium">Chưa làm</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* KHU VỰC BÀI TẬP (EXERCISE ARENA) */}
      <div className="bg-white dark:bg-slate-900 p-5 sm:p-7 rounded-3xl border border-slate-200 shadow-md space-y-6">
        {/* THANH ĐIỀU HƯỚNG VÀ BỘ CHỈNH CỠ CHỮ */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              
              <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                {isFullUnitMode ? `Toàn bộ bài tập Unit ${selectedUnitNum}: ${currentUnit?.title}` : currentSectionObj?.sectionName}
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-600 mt-1 font-medium">
              {isFullUnitMode 
                ? 'Tổng hợp toàn diện 7 phần bài học chuẩn SGK (Tổng cộng 35 câu)'
                : currentSectionObj?.lessonFocus}
            </p>
          </div>

          {/* CỠ CHỮ + NỘP BÀI */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Bộ điều khiển cỡ chữ - Trực quan, dễ dùng cho học sinh & thầy cô */}
            <div className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl border border-slate-200 dark:border-slate-700">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-600 px-2 flex items-center gap-1">
                <Type className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Cỡ chữ:</span>
              </span>
              <button
                type="button"
                onClick={() => handleSetFontSize('normal')}
                className={`px-2.5 py-1 rounded-xl text-xs font-black transition cursor-pointer ${
                  fontSizeMode === 'normal'
                    ? 'bg-[#0f4c81] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
                title="Cỡ chữ Nhỏ (16px)"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => handleSetFontSize('large')}
                className={`px-2.5 py-1 rounded-xl text-xs font-black transition cursor-pointer ${
                  fontSizeMode === 'large'
                    ? 'bg-[#0f4c81] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
                title="Cỡ chữ Chuẩn To Rõ (19px - Khuyên dùng)"
              >
                A (chuẩn)
              </button>
              <button
                type="button"
                onClick={() => handleSetFontSize('xlarge')}
                className={`px-2.5 py-1 rounded-xl text-xs font-black transition cursor-pointer ${
                  fontSizeMode === 'xlarge'
                    ? 'bg-[#0f4c81] text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
                title="Cỡ chữ Cực To (23px)"
              >
                A+
              </button>
            </div>

            {!isSubmitted ? (
              <button
                type="button"
                onClick={handleSubmitExercises}
                className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs sm:text-sm shadow-md transition cursor-pointer flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Nộp bài & Chấm điểm ({answeredCount}/{activeQuestions.length})</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRetake}
                  className="px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-slate-200 font-bold text-xs transition cursor-pointer flex items-center gap-1.5"
                >
                  <RotateCw className="w-4 h-4" />
                  <span>Làm lại phần này</span>
                </button>
                <button
                  type="button"
                  onClick={handleNextSection}
                  className="px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs sm:text-sm transition cursor-pointer flex items-center gap-1.5 shadow-md"
                >
                  <span>Phần tiếp theo</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* BẢNG KẾT QUẢ KHI ĐÃ NỘP BÀI */}
        {isSubmitted && scoreResult && (
          <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-white via-sky-50 to-sky-100 text-slate-900 shadow-2xl flex flex-wrap items-center justify-between gap-4 border-2 border-emerald-500/50 animate-fadeIn">
            <div className="space-y-1.5">
              <span className="text-xs font-black uppercase text-emerald-700 tracking-wider">
                Kết quả chấm điểm tự động • chuẩn SGK 100%
              </span>
              <h4 className="text-3xl sm:text-4xl font-black">
                Điểm số: <span className="text-amber-800 font-mono">{scoreResult.score}</span> / 10 điểm
              </h4>
              <p className="text-xs sm:text-sm text-slate-600 font-medium">
                Em đã trả lời đúng <strong className="text-slate-900 font-black text-base">{scoreResult.correctCount}</strong> / {scoreResult.totalQuestions} câu hỏi. Xem lời giải thích chi tiết và phát âm câu hỏi bên dưới!
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-center px-5 py-3 rounded-2xl bg-sky-100 backdrop-blur-md border border-sky-200">
                <span className="text-[11px] text-slate-300 uppercase block font-bold">Đánh giá</span>
                <span className="text-base sm:text-lg font-black text-emerald-700">
                  {scoreResult.score >= 9 ? 'Xuất sắc' : scoreResult.score >= 8 ? 'Giỏi' : scoreResult.score >= 6.5 ? 'Khá' : 'Cần cố gắng'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* BẢNG ĐIỀU HƯỚNG CÂU HỎI (PALETTE) */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
          <span className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 mr-2 flex items-center gap-1">
            <span>Danh sách câu hỏi:</span>
            <span className="font-mono text-emerald-600 dark:text-emerald-400">({answeredCount}/{activeQuestions.length} đã chọn)</span>
          </span>
          <div className="flex flex-wrap gap-1.5">
            {activeQuestions.map((q, idx) => {
              const hasAnswer = selectedAnswers[q.id] !== undefined;
              const isCorrect = isSubmitted && selectedAnswers[q.id] === q.correctAnswer;
              const isWrong = isSubmitted && hasAnswer && selectedAnswers[q.id] !== q.correctAnswer;
              
              let btnBg = 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400';
              if (isSubmitted) {
                if (isCorrect) {
                  btnBg = 'bg-emerald-600 text-white border-emerald-600 font-black shadow-xs';
                } else if (isWrong) {
                  btnBg = 'bg-red-600 text-white border-red-600 font-black shadow-xs';
                } else {
                  btnBg = 'bg-amber-100 text-amber-900 border-amber-300 font-bold';
                }
              } else if (hasAnswer) {
                btnBg = 'bg-emerald-600 text-white border-emerald-600 font-black shadow-xs scale-105';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => scrollToQuestion(q.id)}
                  className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl text-xs sm:text-sm font-bold border-2 transition-all cursor-pointer flex items-center justify-center ${btnBg}`}
                  title={`Câu ${idx + 1}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* THANH ĐIỀU KHIỂN PHÁT ÂM CHUẨN TUYỆT ĐỐI */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-blue-50 via-indigo-50 to-blue-50 dark:from-slate-800 dark:via-blue-950/40 dark:to-slate-800 border-2 border-blue-200 dark:border-blue-800 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-sm">
              <Volume2 className="w-4 h-4 animate-pulse" />
            </div>
            <div>
              <span className="font-black text-blue-950 dark:text-blue-100 flex items-center gap-1.5">
                <span>Phát âm chuẩn bản xứ:</span>
                
              </span>
              <p className="text-[11px] text-slate-500 dark:text-slate-600">
                Bấm vào biểu tượng bên cạnh mỗi từ hoặc phương án để nghe
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* TOGGLE US / UK */}
            <div className="inline-flex rounded-xl p-1 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-xs font-bold shadow-xs">
              <button
                type="button"
                onClick={() => handleToggleAccent('US')}
                className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                  voiceAccent === 'US' ? 'bg-blue-600 text-white font-black shadow-sm' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                US (Mỹ)
              </button>
              <button
                type="button"
                onClick={() => handleToggleAccent('UK')}
                className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                  voiceAccent === 'UK' ? 'bg-blue-600 text-white font-black shadow-sm' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                UK (Anh)
              </button>
            </div>

            {/* TOGGLE SPEED */}
            <div className="inline-flex rounded-xl p-1 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-xs font-bold shadow-xs">
              <button
                type="button"
                onClick={() => handleToggleRate(0.85)}
                className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                  speechRate >= 0.8 ? 'bg-indigo-600 text-white font-black shadow-sm' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                1.0x Chuẩn
              </button>
              <button
                type="button"
                onClick={() => handleToggleRate(0.68)}
                className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                  speechRate < 0.8 ? 'bg-indigo-600 text-white font-black shadow-sm' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                0.7x Chậm rõ âm
              </button>
            </div>

            {/* NÚT MỞ BẢNG 44 ÂM IPA */}
            <button
              type="button"
              onClick={() => setIsIpaModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs shadow-sm border border-amber-300 flex items-center gap-1.5 transition cursor-pointer hover:scale-105"
            >
              <Sparkles className="w-3.5 h-3.5 text-slate-950" />
              <span>Tra bảng 44 âm IPA</span>
            </button>
          </div>
        </div>

        {/* DANH SÁCH CÂU HỎI */}
        <div className="space-y-7">
          {activeQuestions.map((q, idx) => {
            const selectedOpt = selectedAnswers[q.id];
            const isCorrect = isSubmitted && selectedOpt === q.correctAnswer;
            const isWrong = isSubmitted && selectedOpt !== undefined && selectedOpt !== q.correctAnswer;

            return (
              <div
                key={q.id}
                ref={el => { questionRefs.current[q.id] = el; }}
                className={`p-5 sm:p-7 rounded-3xl border-2 transition-all duration-200 shadow-sm hover:shadow-md space-y-4 ${
                  isSubmitted
                    ? isCorrect
                      ? 'border-emerald-500 bg-emerald-50/20 dark:bg-emerald-950/20'
                      : isWrong
                        ? 'border-red-500 bg-red-50/20 dark:bg-red-950/20'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                }`}
              >
                {/* ========================================================
                    THANH 3D CÂU HỎI MÀU SẮC ĐẸP (3D PODIUM BANNER)
                   ======================================================== */}
                <div className="space-y-2">
                  {/* Hiệu ứng ánh sáng 3D bóng bẩy phía trên */}
                  <div className="absolute -bottom-10 -right-10 w-44 h-44 bg-blue-500/15 rounded-full blur-2xl pointer-events-none" />

                  {/* Header trong thanh 3D: Số câu, Chuyên mục, Phát âm & Đánh giá */}
                  <div className="flex items-center justify-between gap-3 mb-3 relative z-10 flex-wrap">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-[#0f4c81]">
                        Câu {idx + 1}
                      </span>
                      {q.section && (
                        <span className="text-sm text-slate-600">
                          {q.section}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Nút phát âm âm thanh bản xứ */}
                      <button
                        type="button"
                        onClick={() => speakSentence(q.question)}
                        title="Nghe phát âm chuẩn bản ngữ câu hỏi này"
                        className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-[#0f4c81] border-slate-300 font-bold text-xs sm:text-sm transition cursor-pointer flex items-center gap-1.5 border border-slate-300 shadow-xs"
                      >
                        <Volume2 className="w-4 h-4 text-[#0f4c81]" />
                        <span className="hidden sm:inline">Nghe đọc</span>
                      </button>

                      {/* Trạng thái đúng sai sau khi nộp */}
                      {isSubmitted && (
                        <span className="shrink-0">
                          {isCorrect ? (
                            <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500 text-white font-black text-xs sm:text-sm shadow-md border-b-2 border-emerald-700">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Đúng, +1 điểm</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-500 text-white font-black text-xs sm:text-sm shadow-md border-b-2 border-rose-700">
                              <XCircle className="w-4 h-4" />
                              <span>Chưa đúng</span>
                            </div>
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Nội dung câu hỏi - Chữ to, nổi bật trên nền Thanh 3D */}
                  <div className="relative z-10 pt-1">
                    <h3 className={`${getQuestionSizeClass()} text-slate-900 font-bold leading-relaxed drop-shadow-sm`}>
                      {q.question}
                    </h3>
                  </div>
                </div>

                {/* ========================================================
                    4 LỰA CHỌN A, B, C, D - MỖI ĐÁP ÁN 1 MÀU 3D NỔI BẬT
                   ======================================================== */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
                  {q.options.map((opt, optIdx) => {
                    const theme = OPTION_THEMES[optIdx % OPTION_THEMES.length];
                    const isOptionSelected = selectedOpt === optIdx;
                    const isOptionCorrect = q.correctAnswer === optIdx;

                    let btnContainerStyle = theme.unselected;
                    let badgeStyle = theme.badge;

                    if (!isSubmitted) {
                      if (isOptionSelected) {
                        btnContainerStyle = theme.selected;
                        badgeStyle = theme.badgeActive;
                      }
                    } else {
                      // Đã nộp bài
                      if (isOptionCorrect) {
                        btnContainerStyle = 'border border-emerald-600 bg-emerald-100/90 dark:bg-emerald-950 text-emerald-950 dark:text-emerald-100 shadow-md translate-y-0.5';
                        badgeStyle = 'bg-emerald-700 text-white shadow-md scale-105';
                      } else if (isOptionSelected && !isOptionCorrect) {
                        btnContainerStyle = 'border border-rose-500 bg-rose-100/90 dark:bg-rose-950 text-rose-950 dark:text-rose-100 line-through opacity-85';
                        badgeStyle = 'bg-rose-700 text-white shadow-md';
                      } else {
                        btnContainerStyle = 'opacity-50 border border-slate-200 dark:border-slate-800 text-slate-500 bg-slate-50/50 dark:bg-slate-800/20';
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={isSubmitted}
                        onClick={() => handleSelectOption(q.id, optIdx)}
                        className={`w-full text-left p-4 sm:p-5 rounded-2xl sm:rounded-3xl transition-all duration-150 cursor-pointer flex items-center justify-between gap-3.5 group active:border-b-2 active:translate-y-1 ${btnContainerStyle}`}
                      >
                        <div className="flex items-center gap-3.5 flex-1 min-w-0">
                          {/* Badge chữ cái A, B, C, D 3D nổi khối */}
                          <div className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center font-black text-base sm:text-lg shrink-0 transition-transform ${badgeStyle}`}>
                            {theme.label}
                          </div>
                          {/* Nội dung phương án - Chữ to, đậm, rõ nét & Hỗ trợ gạch chân thẻ <u> */}
                          <span
                            className={`flex-1 text-left ${getOptionSizeClass()} leading-snug break-words`}
                            dangerouslySetInnerHTML={{ __html: opt }}
                          />
                          {/* Nút phát âm trực tiếp từng từ / phương án */}
                          <span
                            role="button"
                            tabIndex={0}
                            onClick={(e) => {
                              e.stopPropagation();
                              speakOption(opt);
                            }}
                            title="Bấm để nghe phát âm chuẩn bản xứ"
                            className="p-1.5 sm:p-2 rounded-xl bg-white/80 dark:bg-slate-800/80 hover:bg-white text-blue-600 dark:text-blue-400 hover:text-blue-700 shadow-sm border border-blue-200 dark:border-blue-800 shrink-0 transition hover:scale-110 active:scale-95 cursor-pointer flex items-center gap-1"
                          >
                            <Volume2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                            <span className="text-[11px] font-bold hidden sm:inline">Phát âm</span>
                          </span>
                        </div>

                        {/* Nhãn đáp án khi đã nộp bài */}
                        {isSubmitted && isOptionCorrect && (
                          <span className="text-xs font-black uppercase text-white bg-emerald-600 px-2.5 py-1 rounded-xl shrink-0 flex items-center gap-1 shadow-md border-b-2 border-emerald-800">
                            <Check className="w-3.5 h-3.5" />
                            <span>ĐÚNG</span>
                          </span>
                        )}
                        {isSubmitted && isOptionSelected && !isOptionCorrect && (
                          <span className="text-xs font-black uppercase text-white bg-rose-600 px-2.5 py-1 rounded-xl shrink-0 flex items-center gap-1 shadow-md border-b-2 border-rose-800">
                            <XCircle className="w-3.5 h-3.5" />
                            <span>SAI</span>
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* LỜI GIẢI THÍCH CHI TIẾT SƯ PHẠM */}
                {isSubmitted && (
                  <div className="mt-4 p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-amber-50/90 dark:bg-amber-950/30 border-2 border-b-[5px] border-amber-300 dark:border-amber-800 text-slate-800 dark:text-slate-200 space-y-1.5 animate-fadeIn">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <p className="font-black text-amber-800 dark:text-amber-300 flex items-center gap-2 text-xs sm:text-sm uppercase tracking-wide">
                        <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        <span>Lời giải thích sư phạm chi tiết:</span>
                      </p>
                      <button
                        type="button"
                        onClick={() => speakOption(q.options[q.correctAnswer])}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
                        title="Nghe phát âm chuẩn từ đáp án đúng"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Nghe đáp án đúng ({voiceAccent})</span>
                      </button>
                    </div>
                    <p className={`${getExplanationSizeClass()} leading-relaxed text-slate-800 dark:text-slate-200 font-medium pl-6`}>
                      {q.explanation}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* NÚT NỘP BÀI CUỐI TRANG */}
        {!isSubmitted && (
          <div className="pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-bold text-slate-500">
              Đã hoàn thành <strong className="text-emerald-600">{answeredCount}</strong> / {activeQuestions.length} câu hỏi
            </span>
            <button
              type="button"
              onClick={handleSubmitExercises}
              className="px-7 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-sm sm:text-base shadow-lg transition cursor-pointer flex items-center gap-2 scale-102 border-b-4 border-emerald-800 "
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>Nộp bài & Chấm điểm ngay</span>
            </button>
          </div>
        )}
      </div>
      {/* MODAL BẢNG 44 ÂM IPA CHUẨN TUYỆT ĐỐI */}
      <IpaChartPronunciationModal
        isOpen={isIpaModalOpen}
        onClose={() => setIsIpaModalOpen(false)}
      />
    </div>
  );
};
