import React, { useState, useEffect, useMemo } from 'react';
import {
  Award,
  BookOpen,
  Sparkles,
  Download,
  Trash2,
  PlusCircle,
  FileText,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Lock,
  Upload,
  Filter,
  Search,
  Clock,
  PenTool,
  Zap,
  Shuffle,
  Eye,
  EyeOff
} from 'lucide-react';
import { documentStorageService, StorageFileItem } from '../services/documentStorageService';
import { systemMaintenanceService } from '../services/systemMaintenanceService';
import { studentGradebookService } from '../services/studentGradebookService';
import {
  hsgBankService,
  HsgTheoryTopic,
  HsgMcqQuestion,
  HsgWordFormQuestion,
  HsgWritingTopic,
  HsgExamPaper,
  HsgWordPack
} from '../services/hsgBankService';

export interface HsgEnglishPreparationPortalProps {
  defaultGrade?: number;
  onPracticeReward?: (title: string, points: number) => void;
  onRecordHsgSubmission?: (data: {
    testType: 'hsg_practice' | 'hsg_exam';
    testTitle: string;
    grade: number;
    correctCount: number;
    totalQuestions: number;
    score: number;
    timeSpentSeconds: number;
  }) => void;
}

const FALLBACK_TOPICS: HsgTheoryTopic[] = [
  {
    id: 'hsg-theory-inversion',
    grade: 9,
    grades: [8, 9],
    category: 'Ngữ pháp',
    topicCode: 'CHUYÊN ĐỀ 24',
    title: 'Đảo Ngữ Nâng Cao (Inversion)',
    summary: 'Quy tắc đảo trợ động từ lên trước chủ ngữ khi đứng đầu câu là trạng từ phủ định hoặc cấu trúc điều kiện.',
    theoryContent: [
      '1. Hardly / Scarcely + had + S + PII + when + S + V-ed.',
      '2. No sooner + had + S + PII + than + S + V-ed.',
      '3. Only after / Only when / Only by + V-ing + Aux + S + V.',
    ],
    keyRules: [
      'Hardly had + S + PII + WHEN + S + V-ed',
      'No sooner had + S + PII + THAN + S + V-ed',
    ],
    sampleQuestions: [
      {
        q: '______ had he entered the room than the bell rang.',
        options: ['A. Hardly', 'B. No sooner', 'C. Scarcely', 'D. Seldom'],
        answer: 'B',
        explanation: 'Cấu trúc No sooner had + S + PII + than + S + V-ed.'
      }
    ]
  }
];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const HsgEnglishPreparationPortal: React.FC<HsgEnglishPreparationPortalProps> = ({
  defaultGrade,
  onPracticeReward,
  onRecordHsgSubmission
}) => {
  type HsgSubTab = 'theory' | 'practice' | 'online_exam' | 'writing' | 'docs';
  const [subTab, setSubTab] = useState<HsgSubTab>('theory');

  // Bộ lọc đối tượng học sinh từ Lớp 6 đến Lớp 9 (0 = Tất cả THCS)
  const [gradeFilter, setGradeFilter] = useState<number>(
    defaultGrade && [6, 7, 8, 9].includes(defaultGrade) ? defaultGrade : 0
  );

  // Dữ liệu nạp từ kho /hsg-data/
  const [topics, setTopics] = useState<HsgTheoryTopic[]>(FALLBACK_TOPICS);
  const [mcqBank, setMcqBank] = useState<HsgMcqQuestion[]>([]);
  const [wordFormBank, setWordFormBank] = useState<HsgWordFormQuestion[]>([]);
  const [writingTopics, setWritingTopics] = useState<HsgWritingTopic[]>([]);
  const [examsByGrade, setExamsByGrade] = useState<Record<number, HsgExamPaper[]>>({});
  const [isLoadingBank, setIsLoadingBank] = useState<boolean>(true);

  // State Tab 1: Lý thuyết chuyên đề
  const [theoryCategoryFilter, setTheoryCategoryFilter] = useState<string>('ALL');
  const [theorySearch, setTheorySearch] = useState<string>('');
  const [selectedTopic, setSelectedTopic] = useState<HsgTheoryTopic | null>(null);
  const [sampleQuizChoices, setSampleQuizChoices] = useState<Record<string, string>>({});

  // State Tab 2: Luyện Bài Tập Trắc Nghiệm & Word Form
  const [practiceMode, setPracticeMode] = useState<'mcq' | 'wordform'>('mcq');
  const [selectedMcqTopic, setSelectedMcqTopic] = useState<string>('ALL');
  const [mcqCount, setMcqCount] = useState<number>(15);
  const [practiceQuestions, setPracticeQuestions] = useState<HsgMcqQuestion[]>([]);
  const [practiceAnswers, setPracticeAnswers] = useState<Record<string, string>>({});
  const [isPracticeSubmitted, setIsPracticeSubmitted] = useState<boolean>(false);

  // State Word Form (493 câu theo từng bộ 10 câu)
  const [wfSetNumber, setWfSetNumber] = useState<number>(1);
  const [wfInputs, setWfInputs] = useState<Record<string, string>>({});
  const [isWfSubmitted, setIsWfSubmitted] = useState<boolean>(false);

  // State Tab 3: Thi Online Đề HSG (Theo Khối 6-9) & Kiểm soát tiến độ đã làm / chưa làm
  const [examGradeTab, setExamGradeTab] = useState<number>(
    defaultGrade && [6, 7, 8, 9].includes(defaultGrade) ? defaultGrade : 6
  );
  const [examStatusFilter, setExamStatusFilter] = useState<'all' | 'todo' | 'done'>('all');
  const [completedExamsMap, setCompletedExamsMap] = useState<
    Record<string, { score10: number; correct: number; total: number; doneAt: string }>
  >({});
  const [activeExam, setActiveExam] = useState<HsgExamPaper | null>(null);
  const [examViewMode, setExamViewMode] = useState<'interactive' | 'full_paper' | 'answer_key'>('interactive');
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [isExamSubmitted, setIsExamSubmitted] = useState<boolean>(false);
  const [examScore, setExamScore] = useState<{ correct: number; total: number; scaled10: number; scaled20: number } | null>(null);
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number>(0);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);

  // State Tab 4: Viết Luận HSG
  const [selectedWriting, setSelectedWriting] = useState<HsgWritingTopic | null>(null);
  const [studentEssayText, setStudentEssayText] = useState<string>('');
  const [showSampleEssay, setShowSampleEssay] = useState<boolean>(false);

  // State Tab 5: Kho Tài Liệu Word Tải Về & Xưởng Biên Soạn Đề Tự Động
  const [docsSearch, setDocsSearch] = useState<string>('');
  const [docsTypeFilter, setDocsTypeFilter] = useState<'all' | 'exams' | 'packs' | 'theory' | 'uploaded'>('all');
  const [docsVisibleLimit, setDocsVisibleLimit] = useState<number>(24);
  const [wordPacks, setWordPacks] = useState<HsgWordPack[]>([]);
  const [isLoadingPacks, setIsLoadingPacks] = useState<boolean>(false);
  const [genGrade, setGenGrade] = useState<number>(defaultGrade && [6, 7, 8, 9].includes(defaultGrade) ? defaultGrade : 0);
  const [genMcqCount, setGenMcqCount] = useState<number>(40);
  const [genWfCount, setGenWfCount] = useState<number>(10);
  const [genIncludeWriting, setGenIncludeWriting] = useState<boolean>(true);
  const [genVariantCount, setGenVariantCount] = useState<number>(3);
  const [hsgDocList, setHsgDocList] = useState<StorageFileItem[]>([]);

  // Quyền Admin
  const [isAdmin, setIsAdmin] = useState<boolean>(() => systemMaintenanceService.isSessionAuthenticated());
  const [showAdminLogin, setShowAdminLogin] = useState<boolean>(false);
  const [adminPin, setAdminPin] = useState<string>('');
  const [adminError, setAdminError] = useState<string>('');
  const [showAddTopicModal, setShowAddTopicModal] = useState<boolean>(false);
  const [newTopicGrade, setNewTopicGrade] = useState<number>(9);
  const [newTopicTitle, setNewTopicTitle] = useState<string>('');
  const [newTopicSummary, setNewTopicSummary] = useState<string>('');
  const [newTopicTheory, setNewTopicTheory] = useState<string>('');
  const [newTopicRules, setNewTopicRules] = useState<string>('');

  const reloadHsgDocs = () => {
    try {
      const allFiles = documentStorageService.getFiles();
      const filtered = allFiles.filter(f => {
        const nm = (f.name || '').toLowerCase();
        const desc = (f.description || '').toLowerCase();
        const ext = (f.fileType || '').toLowerCase();
        // Tuyệt đối loại bỏ phần mềm .exe/.zip/.dotm và các môn khác (Tin học, GDCD, Toán...)
        if (
          f.id.startsWith('app-') ||
          f.id.startsWith('tool-') ||
          /\.(exe|zip|rar|7z|msi|dotm)$/i.test(nm) ||
          ['exe', 'zip', 'rar', 'dotm'].includes(ext) ||
          /(tin học|tin_hoc|gdcd|toán|toan_thcs|vật lí|hóa học|sinh học|lịch sử|địa lí|khtn|công nghệ|pass_123|cai_dat)/i.test(nm + ' ' + desc)
        ) {
          return false;
        }
        return (
          (nm.includes('hsg') || nm.includes('học sinh giỏi') || desc.includes('hsg')) &&
          (nm.includes('tiếng anh') || nm.includes('english') || nm.includes('anh') || /\.(doc|docx|pdf)$/i.test(nm))
        );
      });
      setHsgDocList(filtered);
    } catch (e) {
      console.warn('Lỗi tải tài liệu HSG:', e);
    }
  };

  // Nạp lazy 212+ bộ chuyên đề Ngữ pháp & Word Form khi mở Tab Kho tải Word
  useEffect(() => {
    if (subTab === 'docs' && wordPacks.length === 0 && !isLoadingPacks) {
      setIsLoadingPacks(true);
      hsgBankService.loadWordPacks().then(packs => {
        setWordPacks(packs);
        setIsLoadingPacks(false);
      });
    }
  }, [subTab, wordPacks.length, isLoadingPacks]);

  const getCompletionStorageKey = () => {
    const stu = studentGradebookService.getCurrentStudent();
    return `gvai_hsg_completed_exams_v1_${stu?.id || 'guest'}`;
  };

  const loadCompletedExamsProgress = () => {
    const map: Record<string, { score10: number; correct: number; total: number; doneAt: string }> = {};
    try {
      const saved = localStorage.getItem(getCompletionStorageKey());
      if (saved) Object.assign(map, JSON.parse(saved));
    } catch {}
    try {
      const stu = studentGradebookService.getCurrentStudent();
      const subs = studentGradebookService.getSubmissions(stu?.id);
      subs
        .filter(s => s.testType === 'hsg_exam')
        .forEach(s => {
          const codeMatch = (s.testTitle || '').match(/(HSG-L\d-\d+|hsg-l\d-\d+)/i);
          const key = codeMatch ? codeMatch[1].toLowerCase() : s.testTitle;
          if (key) {
            map[key] = {
              score10: s.score,
              correct: s.correctCount,
              total: s.totalQuestions,
              doneAt: s.submittedAt || new Date().toISOString(),
            };
          }
        });
    } catch {}
    setCompletedExamsMap(map);
  };

  // Nạp dữ liệu HSG từ JSON tĩnh và chuẩn hóa đầy đủ đề & đáp án
  useEffect(() => {
    let mounted = true;
    reloadHsgDocs();
    loadCompletedExamsProgress();
    setIsAdmin(systemMaintenanceService.isSessionAuthenticated());

    (async () => {
      setIsLoadingBank(true);
      const [loadedTheory, loadedMcq, loadedWf, loadedWriting, g6Raw, g7Raw, g8Raw, g9Raw] = await Promise.all([
        hsgBankService.loadTheoryTopics(),
        hsgBankService.loadMcqBank(),
        hsgBankService.loadWordFormBank(),
        hsgBankService.loadWritingTopics(),
        hsgBankService.loadExamsByGrade(6),
        hsgBankService.loadExamsByGrade(7),
        hsgBankService.loadExamsByGrade(8),
        hsgBankService.loadExamsByGrade(9),
      ]);
      if (!mounted) return;

      // Hợp nhất chuyên đề do Admin thêm tay (nếu có)
      let customTopics: HsgTheoryTopic[] = [];
      try {
        const saved = localStorage.getItem('gvai_hsg_custom_topics');
        if (saved) customTopics = JSON.parse(saved);
      } catch {}

      const mergedTopics = [...customTopics, ...(loadedTheory.length > 0 ? loadedTheory : FALLBACK_TOPICS)];
      setTopics(mergedTopics);
      if (mergedTopics.length > 0) setSelectedTopic(mergedTopics[0]);

      setMcqBank(loadedMcq);
      setWordFormBank(loadedWf);
      setWritingTopics(loadedWriting);
      if (loadedWriting.length > 0) setSelectedWriting(loadedWriting[0]);

      const g6 = hsgBankService.standardizeGradeExams(6, g6Raw, loadedMcq, loadedWf, loadedWriting);
      const g7 = hsgBankService.standardizeGradeExams(7, g7Raw, loadedMcq, loadedWf, loadedWriting);
      const g8 = hsgBankService.standardizeGradeExams(8, g8Raw, loadedMcq, loadedWf, loadedWriting);
      const g9 = hsgBankService.standardizeGradeExams(9, g9Raw, loadedMcq, loadedWf, loadedWriting);

      const examMap: Record<number, HsgExamPaper[]> = { 6: g6, 7: g7, 8: g8, 9: g9 };
      setExamsByGrade(examMap);

      const initialGrade = defaultGrade && [6, 7, 8, 9].includes(defaultGrade) ? defaultGrade : 6;
      const initialList = examMap[initialGrade] || g6 || [];
      if (initialList.length > 0) {
        setActiveExam(initialList[0]);
        setTimeLeftSeconds((initialList[0].timeMinutes || 90) * 60);
        setExamViewMode('interactive');
      }
      setIsLoadingBank(false);
    })();

    return () => {
      mounted = false;
    };
  }, []);

  // Tự động tạo bộ câu hỏi trắc nghiệm khi mcqBank tải xong hoặc người dùng đổi bộ lọc
  const buildPracticeSet = (bank: HsgMcqQuestion[], gFilter: number, topicName: string, count: number) => {
    let pool = bank;
    if (gFilter !== 0) {
      pool = pool.filter(q => !q.grades || q.grades.includes(gFilter));
    }
    if (topicName !== 'ALL') {
      pool = pool.filter(q => q.topic === topicName);
    }
    const chosen = shuffleArray(pool).slice(0, count);
    setPracticeQuestions(chosen);
    setPracticeAnswers({});
    setIsPracticeSubmitted(false);
  };

  useEffect(() => {
    if (mcqBank.length > 0 && practiceQuestions.length === 0) {
      buildPracticeSet(mcqBank, gradeFilter, selectedMcqTopic, mcqCount);
    }
  }, [mcqBank]);

  // Đồng hồ đếm ngược khi Thi Online
  useEffect(() => {
    if (!isTimerRunning || isExamSubmitted || subTab !== 'online_exam') return;
    if (timeLeftSeconds <= 0) {
      setIsTimerRunning(false);
      return;
    }
    const timer = setInterval(() => {
      setTimeLeftSeconds(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isTimerRunning, isExamSubmitted, subTab, timeLeftSeconds]);

  // Lọc danh sách chuyên đề lý thuyết theo Khối + Nhóm + Từ khóa
  const filteredTopics = useMemo(() => {
    return topics.filter(t => {
      const matchGrade =
        gradeFilter === 0 ||
        t.grade === gradeFilter ||
        (Array.isArray(t.grades) && t.grades.includes(gradeFilter));
      const matchCat = theoryCategoryFilter === 'ALL' || (t.category || 'Ngữ pháp') === theoryCategoryFilter;
      const q = theorySearch.trim().toLowerCase();
      const matchSearch =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.topicCode.toLowerCase().includes(q);
      return matchGrade && matchCat && matchSearch;
    });
  }, [topics, gradeFilter, theoryCategoryFilter, theorySearch]);

  const theoryCategories = useMemo(() => {
    const cats = new Set<string>(['Ngữ pháp', 'Từ vựng & Idioms', 'Cấu tạo từ', 'Ngữ âm', 'Giao tiếp']);
    topics.forEach(t => {
      if (t.category) cats.add(t.category);
    });
    return ['ALL', ...Array.from(cats)];
  }, [topics]);

  // Danh sách chuyên đề trắc nghiệm trong ngân hàng 1600+ câu
  const mcqTopicOptions = useMemo(() => {
    const counts: Record<string, number> = {};
    mcqBank.forEach(q => {
      if (gradeFilter === 0 || !q.grades || q.grades.includes(gradeFilter)) {
        counts[q.topic] = (counts[q.topic] || 0) + 1;
      }
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [mcqBank, gradeFilter]);

  // Danh sách bộ Word Form (mỗi bộ 10 câu)
  const wordFormSets = useMemo(() => {
    const setIds = Array.from(new Set(wordFormBank.map(w => w.set))).sort((a, b) => a - b);
    return setIds;
  }, [wordFormBank]);

  const currentWfQuestions = useMemo(() => {
    return wordFormBank.filter(w => w.set === wfSetNumber);
  }, [wordFormBank, wfSetNumber]);

  const currentGradeExams = useMemo(() => {
    const all = examsByGrade[examGradeTab] || [];
    if (examStatusFilter === 'done') {
      return all.filter(ex => Boolean(completedExamsMap[ex.id] || (ex.examCode && completedExamsMap[ex.examCode.toLowerCase()])));
    }
    if (examStatusFilter === 'todo') {
      return all.filter(ex => !completedExamsMap[ex.id] && !(ex.examCode && completedExamsMap[ex.examCode.toLowerCase()]));
    }
    return all;
  }, [examsByGrade, examGradeTab, examStatusFilter, completedExamsMap]);

  const currentGradeTotalCount = (examsByGrade[examGradeTab] || []).length;
  const currentGradeDoneCount = useMemo(() => {
    return (examsByGrade[examGradeTab] || []).filter(
      ex => Boolean(completedExamsMap[ex.id] || (ex.examCode && completedExamsMap[ex.examCode.toLowerCase()]))
    ).length;
  }, [examsByGrade, examGradeTab, completedExamsMap]);

  // Đổi khối đối tượng toàn cục
  const handleSelectGlobalGrade = (g: number) => {
    setGradeFilter(g);
    if (g !== 0) {
      setExamGradeTab(g);
      const list = examsByGrade[g] || [];
      if (list.length > 0) {
        selectExamPaper(list[0]);
      }
    }
    if (mcqBank.length > 0) {
      buildPracticeSet(mcqBank, g, 'ALL', mcqCount);
      setSelectedMcqTopic('ALL');
    }
  };

  const selectExamPaper = (exam: HsgExamPaper) => {
    setActiveExam(exam);
    setUserAnswers({});
    setIsExamSubmitted(false);
    setExamScore(null);
    setTimeLeftSeconds((exam.timeMinutes || 90) * 60);
    setIsTimerRunning(false);
    setExamViewMode(exam.questions && exam.questions.length > 0 ? 'interactive' : 'full_paper');
  };

  // Sinh đề thi thử HSG chuẩn 5 phần đầy đủ (50 Trắc nghiệm + 10 Word Form + 1 Bài Viết luận)
  const handleGenerateRandomHsgMock = (g: number) => {
    const targetGrade = g === 0 ? 8 : g;
    const pool = mcqBank.filter(q => !q.grades || q.grades.includes(targetGrade));
    const chosen = shuffleArray(pool.length >= 50 ? pool : mcqBank).slice(0, 50);
    if (chosen.length === 0) return;

    const wfPool = wordFormBank.filter(w => !w.grades || w.grades.includes(targetGrade));
    const chosenWf = shuffleArray(wfPool.length >= 10 ? wfPool : wordFormBank).slice(0, 10);
    const wrPool = writingTopics.filter(t => !t.grades || t.grades.includes(targetGrade));
    const chosenWr = wrPool.length > 0 ? shuffleArray(wrPool)[0] : writingTopics[0];
    const mockCode = `HSG-L${targetGrade}-00`;

    const rawSynthetic: HsgExamPaper = {
      id: mockCode.toLowerCase(),
      examCode: mockCode,
      grade: targetGrade,
      title: `Đề Thi Thử HSG Tiếng Anh Lớp ${targetGrade} — Đề Tự Luyện Chuẩn`,
      timeMinutes: targetGrade >= 8 ? 120 : 90,
      totalInteractive: chosen.length,
      hasAnswerKey: true,
      description: `Đề tự luyện chuẩn cấu trúc 5 phần (${chosen.length} Trắc nghiệm + ${chosenWf.length} Word Form${
        chosenWr ? ' + Viết luận' : ''
      }) kèm đáp án, giải thích, Ma trận & Đặc tả.`,
      questions: chosen.map((q, i) => ({
        id: `rq-${i + 1}`,
        num: i + 1,
        part: q.topic.toUpperCase(),
        q: q.q,
        options: q.options,
        answer: q.answer,
        explanation: q.explanation,
      })),
      wordFormQuestions: chosenWf,
      writingTopic: chosenWr,
      examFullText: chosen
        .map((q, i) => `${i + 1}. ${q.q}\n   ${q.options.join('   ')}`)
        .join('\n\n') +
        (chosenWf.length > 0 ? `\n\nPART IV. WORD FORMATION\n` + chosenWf.map((w, i) => `${i + 1}. ${w.q}`).join('\n') : '') +
        (chosenWr ? `\n\nPART V. WRITING\nTopic: ${chosenWr.title}\n${chosenWr.prompt}` : ''),
      answerKeyText: chosen
        .map((q, i) => `Câu ${i + 1}: ${q.answer} — ${hsgBankService.getConciseExplanation(q)}`)
        .join('\n') +
        (chosenWf.length > 0 ? `\n\nPART IV. WORD FORMATION\n` + chosenWf.map((w, i) => `Câu ${i + 1}: ${w.answer.toUpperCase()} — ${w.fullSentence}`).join('\n') : '') +
        (chosenWr ? `\n\nPART V. BÀI LUẬN MẪU\n${chosenWr.sampleEssay}` : ''),
    };

    setExamGradeTab(targetGrade);
    setActiveExam(rawSynthetic);
    setUserAnswers({});
    setIsExamSubmitted(false);
    setExamScore(null);
    setTimeLeftSeconds((rawSynthetic.timeMinutes || 90) * 60);
    setIsTimerRunning(true);
    setExamViewMode('interactive');
  };

  // Nộp bài luyện trắc nghiệm theo chuyên đề
  const handleSubmitPractice = () => {
    if (practiceQuestions.length === 0) return;
    setIsPracticeSubmitted(true);
    let correct = 0;
    practiceQuestions.forEach(q => {
      if (practiceAnswers[q.id] === q.answer) correct++;
    });
    const ratio = correct / practiceQuestions.length;
    const score10 = Number((ratio * 10).toFixed(1));
    const title = `Trắc nghiệm HSG (${selectedMcqTopic === 'ALL' ? 'Tổng hợp' : selectedMcqTopic})`;
    onRecordHsgSubmission?.({
      testType: 'hsg_practice',
      testTitle: title,
      grade: gradeFilter || defaultGrade || 8,
      correctCount: correct,
      totalQuestions: practiceQuestions.length,
      score: score10,
      timeSpentSeconds: practiceQuestions.length * 30
    });
    if (onPracticeReward && ratio >= 0.5) {
      onPracticeReward(`Luyện HSG (${selectedMcqTopic === 'ALL' ? 'Tổng hợp' : selectedMcqTopic})`, Math.max(5, Math.round(ratio * 20)));
    }
  };

  // Nộp bài thi thử HSG online & lưu vết đề đã hoàn thành
  const handleSubmitExam = () => {
    if (!activeExam || activeExam.questions.length === 0) return;
    let correct = 0;
    activeExam.questions.forEach(q => {
      if (userAnswers[q.id] === q.answer) correct++;
    });
    const total = activeExam.questions.length;
    const scaled10 = Number(((correct / total) * 10).toFixed(2));
    const scaled20 = Number(((correct / total) * 20).toFixed(2));
    setExamScore({ correct, total, scaled10, scaled20 });
    setIsExamSubmitted(true);
    setIsTimerRunning(false);

    const record = {
      score10: Number(scaled10.toFixed(1)),
      correct,
      total,
      doneAt: new Date().toISOString(),
    };
    setCompletedExamsMap(prev => {
      const next = {
        ...prev,
        [activeExam.id]: record,
        ...(activeExam.examCode ? { [activeExam.examCode.toLowerCase()]: record } : {}),
      };
      try {
        localStorage.setItem(getCompletionStorageKey(), JSON.stringify(next));
      } catch {}
      return next;
    });

    const totalBudgetSec = (activeExam.timeMinutes || 90) * 60;
    const spentSec = Math.max(30, totalBudgetSec - timeLeftSeconds);
    onRecordHsgSubmission?.({
      testType: 'hsg_exam',
      testTitle: activeExam.examCode ? `[${activeExam.examCode}] ${activeExam.title}` : activeExam.title,
      grade: activeExam.grade,
      correctCount: correct,
      totalQuestions: total,
      score: Number(scaled10.toFixed(1)),
      timeSpentSeconds: spentSec
    });
    if (onPracticeReward && scaled10 >= 5) {
      onPracticeReward(`Thi thử HSG Lớp ${activeExam.grade}`, Math.max(10, Math.round(scaled10 * 3)));
    }
  };

  // Admin handlers
  const handleAdminAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (systemMaintenanceService.verifyAdminPassword(adminPin)) {
      systemMaintenanceService.saveAdminSession();
      setIsAdmin(true);
      setShowAdminLogin(false);
      setAdminPin('');
      setAdminError('');
    } else {
      setAdminError('Mật khẩu Quản trị viên chưa chính xác!');
    }
  };

  const handleCreateTopic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicTitle.trim()) return;
    const newTopic: HsgTheoryTopic = {
      id: `hsg-custom-${Date.now()}`,
      grade: newTopicGrade,
      grades: [newTopicGrade],
      category: 'Ngữ pháp',
      topicCode: `HSG-${newTopicGrade}-${Math.floor(10 + Math.random() * 90)}`,
      title: newTopicTitle.trim(),
      summary: newTopicSummary.trim() || 'Chuyên đề bồi dưỡng học sinh giỏi Tiếng Anh THCS.',
      theoryContent: newTopicTheory.split('\n').filter(l => l.trim()),
      keyRules: newTopicRules.split('\n').filter(l => l.trim()),
      sampleQuestions: [],
    };
    const updated = [newTopic, ...topics];
    setTopics(updated);
    try {
      const prevCustom = JSON.parse(localStorage.getItem('gvai_hsg_custom_topics') || '[]');
      localStorage.setItem('gvai_hsg_custom_topics', JSON.stringify([newTopic, ...prevCustom]));
    } catch {}
    setSelectedTopic(newTopic);
    setShowAddTopicModal(false);
    setNewTopicTitle('');
    setNewTopicSummary('');
    setNewTopicTheory('');
    setNewTopicRules('');
  };

  const handleDeleteTopic = (topicId: string) => {
    if (!isAdmin) {
      setShowAdminLogin(true);
      return;
    }
    if (!window.confirm('Xác nhận xóa chuyên đề này?')) return;
    const updated = topics.filter(t => t.id !== topicId);
    setTopics(updated);
    try {
      const prevCustom: HsgTheoryTopic[] = JSON.parse(localStorage.getItem('gvai_hsg_custom_topics') || '[]');
      localStorage.setItem('gvai_hsg_custom_topics', JSON.stringify(prevCustom.filter(t => t.id !== topicId)));
    } catch {}
    if (selectedTopic?.id === topicId) setSelectedTopic(updated[0] || null);
  };

  const handleUploadHsgDoc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    if (!isAdmin) {
      setShowAdminLogin(true);
      return;
    }
    try {
      for (let i = 0; i < files.length; i++) {
        await documentStorageService.uploadFile(
          'folder-de-kiem-tra-ma-tran',
          files[i],
          'Tài liệu bồi dưỡng và đề thi HSG Tiếng Anh THCS',
          'Admin Quản Trị'
        );
      }
      reloadHsgDocs();
      e.target.value = '';
    } catch (err: any) {
      alert('Lỗi tải tệp: ' + (err?.message || 'Không thể lưu tệp'));
    }
  };

  const handleDeleteHsgDoc = (file: StorageFileItem) => {
    if (!isAdmin) {
      setShowAdminLogin(true);
      return;
    }
    if (window.confirm(`Xóa tài liệu "${file.name}"?`)) {
      documentStorageService.deleteFile(file.id);
      reloadHsgDocs();
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const totalExamsCount = useMemo(
    () => Object.values(examsByGrade).reduce((acc, arr) => acc + arr.length, 0),
    [examsByGrade]
  );

  // Danh sách kho tải Word hợp nhất (Đề thi HSG chuẩn 5 phần Lớp 6-9 + Chuyên đề có Key + Lý thuyết)
  const downloadableCatalog = useMemo(() => {
    const items: Array<{
      id: string;
      examCode?: string;
      isDone?: boolean;
      doneScore?: number;
      kind: 'exam' | 'pack' | 'theory';
      gradeLabel: string;
      gradeNum: number;
      title: string;
      desc: string;
      hasKey?: boolean;
      onDownloadExam?: () => void;
      onDownloadKey?: () => void;
      onDownloadCombined?: () => void;
      onDownloadTheory?: () => void;
    }> = [];

    [6, 7, 8, 9].forEach(g => {
      if (gradeFilter !== 0 && gradeFilter !== g) return;
      (examsByGrade[g] || []).forEach(ex => {
        const doneInfo = completedExamsMap[ex.id] || (ex.examCode ? completedExamsMap[ex.examCode.toLowerCase()] : undefined);
        items.push({
          id: ex.id,
          examCode: ex.examCode,
          isDone: Boolean(doneInfo),
          doneScore: doneInfo?.score10,
          kind: 'exam',
          gradeLabel: `Lớp ${g}`,
          gradeNum: g,
          title: ex.title,
          desc: ex.description,
          hasKey: true,
          onDownloadExam: () =>
            hsgBankService.exportStandardHsgExamWord({
              exam: ex,
              exportMode: 'exam_only',
              mcqPool: mcqBank,
              wfPool: wordFormBank,
              writingPool: writingTopics,
            }),
          onDownloadKey: () =>
            hsgBankService.exportStandardHsgExamWord({
              exam: ex,
              exportMode: 'key_only',
              mcqPool: mcqBank,
              wfPool: wordFormBank,
              writingPool: writingTopics,
            }),
          onDownloadCombined: () =>
            hsgBankService.exportStandardHsgExamWord({
              exam: ex,
              exportMode: 'combined',
              mcqPool: mcqBank,
              wfPool: wordFormBank,
              writingPool: writingTopics,
            }),
        });
      });
    });

    wordPacks.forEach((pk, pkIdx) => {
      const matchesGrade = gradeFilter === 0 || !pk.grades || pk.grades.includes(gradeFilter);
      if (!matchesGrade) return;
      const contentLines = (pk.contentText || '').split('\n');
      const answerLines = (pk.answerText || '').split('\n');
      const hasAns = Boolean(pk.answerText && pk.answerText.trim().length > 10);
      items.push({
        id: pk.id,
        examCode: `CD-${String(pkIdx + 1).padStart(2, '0')}`,
        kind: 'pack',
        gradeLabel: pk.gradeLabel || 'Lớp 6-9',
        gradeNum: pk.grades?.[0] || 9,
        title: pk.title,
        desc: pk.summary,
        hasKey: hasAns || pk.hasAnswer,
        onDownloadExam: () =>
          hsgBankService.exportWordDocument(
            hsgBankService.buildCleanPackFilename('ChuyenDe', pkIdx, pk.title),
            pk.title,
            `${pk.category} • ${pk.gradeLabel}`,
            contentLines
          ),
        onDownloadKey: hasAns
          ? () =>
              hsgBankService.exportWordDocument(
                hsgBankService.buildCleanPackFilename('DapAn', pkIdx, pk.title),
                `ĐÁP ÁN & GIẢI CHI TIẾT: ${pk.title}`,
                `${pk.category} • ${pk.gradeLabel}`,
                answerLines
              )
          : undefined,
        onDownloadCombined: hasAns
          ? () =>
              hsgBankService.exportWordDocument(
                hsgBankService.buildCleanPackFilename('TronBo', pkIdx, pk.title),
                pk.title,
                `Chuyên đề kèm Đáp án giải chi tiết • ${pk.gradeLabel}`,
                [...contentLines, '---PAGEBREAK---', 'ĐÁP ÁN & GIẢI CHI TIẾT', ...answerLines]
              )
          : undefined,
      });
    });

    topics.forEach((t, tIdx) => {
      const matchesGrade = gradeFilter === 0 || t.grade === gradeFilter || (t.grades && t.grades.includes(gradeFilter));
      if (!matchesGrade) return;
      items.push({
        id: t.id,
        examCode: `LT-${String(tIdx + 1).padStart(2, '0')}`,
        kind: 'theory',
        gradeLabel: t.grades ? `Lớp ${t.grades.join(',')}` : `Lớp ${t.grade}`,
        gradeNum: t.grade,
        title: `${t.topicCode}: ${t.title}`,
        desc: t.summary,
        onDownloadTheory: () =>
          hsgBankService.exportWordDocument(
            hsgBankService.buildCleanTheoryFilename(tIdx, t.title),
            t.title,
            `${t.topicCode} • Tài liệu ôn thi HSG Tiếng Anh THCS`,
            [
              'I. TÓM TẮT TRỌNG TÂM',
              t.summary,
              'II. QUY TẮC VÀNG CẦN NHỚ',
              ...t.keyRules.map(r => `★ ${r}`),
              'III. LÝ THUYẾT CHI TIẾT',
              ...(t.fullTheoryText ? t.fullTheoryText.split('\n') : t.theoryContent),
            ]
          ),
      });
    });

    const q = docsSearch.trim().toLowerCase();
    return items.filter(it => {
      if (docsTypeFilter === 'exams' && it.kind !== 'exam') return false;
      if (docsTypeFilter === 'packs' && it.kind !== 'pack') return false;
      if (docsTypeFilter === 'theory' && it.kind !== 'theory') return false;
      if (docsTypeFilter === 'uploaded') return false;
      if (
        q &&
        !it.title.toLowerCase().includes(q) &&
        !(it.examCode || '').toLowerCase().includes(q) &&
        !it.desc.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [examsByGrade, wordPacks, topics, gradeFilter, docsSearch, docsTypeFilter, completedExamsMap, mcqBank, wordFormBank, writingTopics]);

  return (
    <div className="space-y-4">
      {/* ==================== BANNER PHÂN HỆ BỒI DƯỠNG HSG TIẾNG ANH THCS 6 - 9 ==================== */}
      <div className="bg-gradient-to-br from-[#0F2A54] via-[#153B75] to-[#1B4A91] text-white p-5 sm:p-6 rounded-3xl border border-sky-400/40 shadow-xl relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-72 h-72 bg-sky-400/15 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-400/20 border border-sky-300/40 text-sky-200 text-xs font-black uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5 text-sky-200" />
              <span>Bồi Dưỡng Học Sinh Giỏi Tiếng Anh THCS (Lớp 6 - 9)</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2.5">
              <span>🏆 Trung Tâm Bồi Dưỡng Học Sinh Giỏi Tiếng Anh 6 - 9</span>
            </h2>
            <p className="text-xs sm:text-sm text-blue-100 mt-1 max-w-3xl leading-relaxed">
              Chào các em học sinh thân mến! Toàn bộ kho <strong>{topics.length} chuyên đề lý thuyết</strong>, <strong>{mcqBank.length.toLocaleString('vi-VN')}+ câu trắc nghiệm có giải thích chi tiết</strong>, <strong>{wordFormBank.length} câu Word Form</strong>, <strong>{writingTopics.length} chủ đề viết luận</strong> và <strong>{totalExamsCount} đề thi HSG Lớp 6-9</strong> đã sẵn sàng. Điểm và bài làm của các em được tự động lưu trữ để Admin theo dõi!
            </p>
          </div>

          {/* Nút Quyền Admin */}
          <div className="flex items-center gap-2 self-start lg:self-auto shrink-0">
            {isAdmin ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-xs font-black">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Admin</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowAddTopicModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black text-xs shadow-md transition flex items-center gap-1.5 cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Thêm Chuyên Đề</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowAdminLogin(true)}
                className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition flex items-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5 text-amber-300" />
                <span>Quản Trị</span>
              </button>
            )}
          </div>
        </div>

        {/* Bộ chọn Khối Lớp mục tiêu toàn phân hệ (Lớp 6 - 7 - 8 - 9) */}
        <div className="mt-4 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 relative z-10">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-cyan-200 flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5" />
              <span>Đối tượng ôn thi:</span>
            </span>
            {[
              { label: 'Tất cả THCS (6-9)', val: 0 },
              { label: '📘 Lớp 6 HSG', val: 6 },
              { label: '📗 Lớp 7 HSG', val: 7 },
              { label: '📙 Lớp 8 HSG', val: 8 },
              { label: '🏆 Lớp 9 HSG & Chuyên Anh', val: 9 },
            ].map(item => (
              <button
                key={item.val}
                type="button"
                onClick={() => handleSelectGlobalGrade(item.val)}
                className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
                  gradeFilter === item.val
                    ? 'bg-cyan-400 text-slate-950 shadow-md ring-2 ring-cyan-200'
                    : 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="text-[11px] text-emerald-300 font-bold flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>Tài liệu hỗ trợ, tham khảo dành cho học sinh &amp; giáo viên</span>
          </div>
        </div>

        {/* Thanh 5 phân mục chính */}
        <div className="flex items-center gap-2 mt-4 pt-3 border-t border-white/10 flex-wrap relative z-10">
          {[
            { id: 'theory', icon: <BookOpen className="w-4 h-4" />, label: `1. Lý Thuyết Chuyên Đề (${topics.length})` },
            { id: 'practice', icon: <Zap className="w-4 h-4" />, label: `2. Trắc Nghiệm & Word Form (${mcqBank.length + wordFormBank.length}+)` },
            { id: 'online_exam', icon: <Award className="w-4 h-4" />, label: `3. Thi Online Đề HSG (${totalExamsCount})` },
            { id: 'writing', icon: <PenTool className="w-4 h-4" />, label: `4. Viết Luận HSG (${writingTopics.length})` },
            { id: 'docs', icon: <Download className="w-4 h-4" />, label: `5. Kho Đề & Tạo File Word (${totalExamsCount + wordPacks.length + topics.length}+)` },
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id as HsgSubTab)}
              className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-black transition flex items-center gap-1.5 cursor-pointer ${
                subTab === tab.id
                  ? 'bg-amber-400 text-slate-950 shadow-lg'
                  : 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {isLoadingBank && (
        <div className="p-4 rounded-2xl bg-[#0B1F40] border border-blue-400/35 text-sm font-bold text-sky-200 flex items-center gap-2">
          <Sparkles className="w-4 h-4 animate-spin" />
          <span>Đang nạp kho dữ liệu chuyên đề &amp; đề thi HSG Tiếng Anh THCS (Lớp 6 - 9)...</span>
        </div>
      )}

      {/* ==================== TAB 1: LÝ THUYẾT THEO CHUYÊN ĐỀ ==================== */}
      {subTab === 'theory' && (
        <div className="space-y-4">
          <div className="bg-[#0B1F40] p-4 rounded-2xl border border-blue-400/35 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              {theoryCategories.map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setTheoryCategoryFilter(cat)}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                    theoryCategoryFilter === cat
                      ? 'bg-sky-400 text-slate-950 shadow font-black'
                      : 'bg-[#14376D] hover:bg-[#1B4990] text-white border border-blue-400/30'
                  }`}
                >
                  {cat === 'ALL' ? 'Tất cả nhóm kiến thức' : cat}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-blue-200 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={theorySearch}
                onChange={e => setTheorySearch(e.target.value)}
                placeholder="Tìm chuyên đề (VD: Đảo ngữ, Thì...)"
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-blue-400/35 bg-[#102B54] text-sm text-white placeholder:text-blue-200/70 outline-hidden focus:ring-2 focus:ring-sky-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Danh sách chuyên đề bên trái */}
            <div className="lg:col-span-5 space-y-2.5 max-h-[760px] overflow-y-auto pr-1">
              {filteredTopics.map(topic => (
                <div
                  key={topic.id}
                  onClick={() => setSelectedTopic(topic)}
                  className={`p-4 rounded-2xl border transition cursor-pointer ${
                    selectedTopic?.id === topic.id
                      ? 'bg-[#1B4A91] border-sky-300 shadow-md ring-2 ring-sky-300/50'
                      : 'bg-[#0B1F40] border-blue-400/30 hover:border-sky-300/60 hover:bg-[#102B54]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-sky-400/20 border border-sky-300/40 text-sky-200 font-mono font-bold">
                      {topic.topicCode}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {topic.category && (
                        <span className="px-2 py-0.5 rounded-full bg-blue-500/25 text-blue-100 border border-blue-400/30 font-bold text-xs">
                          {topic.category}
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black text-xs">
                        Lớp {topic.grades ? topic.grades.join(',') : topic.grade}
                      </span>
                    </div>
                  </div>
                  <h4 className="text-base font-black text-white mb-1">{topic.title}</h4>
                  <p className="text-xs sm:text-sm text-blue-100 line-clamp-2">{topic.summary}</p>
                  <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-blue-400/25 text-xs">
                    <span className="text-sky-300 font-bold">
                      {topic.theoryContent.length} mục lý thuyết • {topic.keyRules.length} quy tắc
                    </span>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          handleDeleteTopic(topic.id);
                        }}
                        className="p-1 text-rose-300 hover:bg-rose-500/20 rounded cursor-pointer"
                        title="Xóa chuyên đề"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {filteredTopics.length === 0 && (
                <div className="p-6 text-center text-sm text-blue-200 bg-[#0B1F40] rounded-2xl border border-blue-400/30">
                  Không tìm thấy chuyên đề phù hợp. Thử đổi từ khóa hoặc chọn "Tất cả nhóm kiến thức".
                </div>
              )}
            </div>

            {/* Chi tiết chuyên đề bên phải */}
            <div className="lg:col-span-7">
              {selectedTopic ? (
                <div className="bg-[#0B1F40] p-5 sm:p-6 rounded-2xl border border-blue-400/35 shadow-lg space-y-5">
                  <div className="border-b border-blue-400/25 pb-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <span className="px-3 py-0.5 rounded-full bg-sky-400 text-slate-950 font-black text-xs">
                          LỚP {selectedTopic.grades ? selectedTopic.grades.join(' - ') : selectedTopic.grade}
                        </span>
                        <span className="text-xs font-mono font-bold text-blue-200">{selectedTopic.topicCode}</span>
                      </div>
                      <h3 className="text-xl sm:text-2xl font-black text-white">{selectedTopic.title}</h3>
                      <p className="text-sm text-blue-100 mt-1">{selectedTopic.summary}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <button
                        type="button"
                        onClick={() =>
                          hsgBankService.exportWordDocument(
                            hsgBankService.buildCleanTheoryFilename(
                              Math.max(0, topics.findIndex(tp => tp.id === selectedTopic.id)),
                              selectedTopic.title
                            ),
                            selectedTopic.title,
                            `${selectedTopic.topicCode} • Tài liệu ôn thi HSG Tiếng Anh THCS`,
                            [
                              'I. TÓM TẮT MỤC TIÊU',
                              selectedTopic.summary,
                              'II. QUY TẮC VÀNG CẦN NHỚ',
                              ...selectedTopic.keyRules.map(r => `★ ${r}`),
                              'III. NỘI DUNG LÝ THUYẾT CHI TIẾT',
                              ...(selectedTopic.fullTheoryText
                                ? selectedTopic.fullTheoryText.split('\n')
                                : selectedTopic.theoryContent),
                            ]
                          )
                        }
                        className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-black shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                        <span>Tải Lý Thuyết (.doc)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSubTab('practice');
                          setPracticeMode('mcq');
                          buildPracticeSet(mcqBank, gradeFilter, 'ALL', mcqCount);
                        }}
                        className="px-3.5 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-sm font-black shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <Zap className="w-4 h-4" />
                        <span>Luyện Trắc Nghiệm</span>
                      </button>
                    </div>
                  </div>

                  {/* Quy tắc vàng */}
                  {selectedTopic.keyRules.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-base font-black text-amber-300 flex items-center gap-2">
                        <Sparkles className="w-4 h-4" />
                        <span>Quy Tắc Vàng &amp; Công Thức Trọng Tâm</span>
                      </h4>
                      <div className="space-y-2 bg-[#102B54] p-3.5 rounded-xl border border-amber-400/35 text-sm sm:text-base font-mono">
                        {selectedTopic.keyRules.map((rule, idx) => (
                          <div key={idx} className="p-2.5 rounded-lg bg-[#07152E] border border-blue-400/25 flex items-start gap-2 text-white">
                            <span className="text-amber-300 font-bold shrink-0">★</span>
                            <span>{rule}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Nội dung lý thuyết */}
                  <div className="space-y-2">
                    <h4 className="text-base font-black text-sky-300 flex items-center gap-2">
                      <BookOpen className="w-4 h-4" />
                      <span>Nội Dung Lý Thuyết Chuyên Sâu</span>
                    </h4>
                    <div className="max-h-[440px] overflow-y-auto space-y-2.5 bg-[#102B54] p-4 rounded-xl border border-blue-400/30 text-sm sm:text-base text-white leading-relaxed">
                      {selectedTopic.theoryContent.map((item, idx) => (
                        <div key={idx} className="flex items-start gap-2.5">
                          <span className="w-2 h-2 rounded-full bg-sky-400 shrink-0 mt-2.5" />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Câu hỏi vận dụng nhanh tương tác trực tiếp */}
                  {selectedTopic.sampleQuestions && selectedTopic.sampleQuestions.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-base font-black text-emerald-300 flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Bài Tập Vận Dụng Tương Tác ({selectedTopic.sampleQuestions.length} câu — Bấm chọn đáp án)</span>
                        </h4>
                        <button
                          type="button"
                          onClick={() => {
                            const prefix = `${selectedTopic.id}_`;
                            setSampleQuizChoices(prev => {
                              const next = { ...prev };
                              Object.keys(next).forEach(k => { if (k.startsWith(prefix)) delete next[k]; });
                              return next;
                            });
                          }}
                          className="text-xs font-bold text-blue-200 hover:text-sky-300 cursor-pointer"
                        >
                          Làm lại
                        </button>
                      </div>
                      <div className="space-y-3">
                        {selectedTopic.sampleQuestions.map((q, idx) => {
                          const keyId = `${selectedTopic.id}_${idx}`;
                          const chosen = sampleQuizChoices[keyId] || '';
                          const normAns = (q.answer || '').trim().toUpperCase().slice(0, 1);
                          return (
                            <div key={idx} className="p-4 rounded-xl bg-[#102B54] border border-blue-400/30 text-sm space-y-2.5">
                              <p className="font-bold text-white text-base leading-relaxed">Câu {idx + 1}: {q.q}</p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {q.options.map((opt, oi) => {
                                  const letter = String.fromCharCode(65 + oi);
                                  const isPicked = chosen === letter;
                                  const isRight = letter === normAns;
                                  let btnCls = 'bg-[#0B1F40] border-blue-400/30 text-white hover:border-sky-300';
                                  if (chosen) {
                                    if (isRight) btnCls = 'bg-emerald-600/35 border-emerald-300 text-white font-bold';
                                    else if (isPicked) btnCls = 'bg-rose-600/35 border-rose-300 text-white font-bold';
                                  }
                                  return (
                                    <button
                                      key={oi}
                                      type="button"
                                      onClick={() => setSampleQuizChoices(prev => ({ ...prev, [keyId]: letter }))}
                                      className={`p-2.5 rounded-lg border text-left text-sm sm:text-base transition cursor-pointer ${btnCls}`}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>
                              {chosen && (
                                <div className={`p-3 rounded-lg border text-sm font-semibold ${chosen === normAns ? 'bg-emerald-950/60 border-emerald-400/40 text-emerald-100' : 'bg-[#14376D] border-amber-300/40 text-amber-100'}`}>
                                  {chosen === normAns ? '✅ Chính xác!' : `❌ Chưa đúng (Đáp án: ${normAns}).`}{' '}
                                  {hsgBankService.getConciseExplanation(q)}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-8 text-center text-blue-200 bg-[#0B1F40] border border-dashed border-blue-400/40 rounded-2xl">
                  Chọn một chuyên đề bên trái để đọc lý thuyết.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: LUYỆN TRẮC NGHIỆM & WORD FORM ==================== */}
      {subTab === 'practice' && (
        <div className="space-y-4">
          {/* Chọn chế độ Trắc nghiệm vs Word Formation */}
          <div className="bg-[#0B1F40] p-4 rounded-2xl border border-blue-400/35 shadow-lg flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setPracticeMode('mcq')}
                className={`px-4 py-2.5 rounded-xl text-sm font-black transition cursor-pointer ${
                  practiceMode === 'mcq'
                    ? 'bg-sky-400 text-slate-950 shadow-md'
                    : 'bg-[#14376D] text-white border border-blue-400/30 hover:bg-[#1B4990]'
                }`}
              >
                🎯 A. Trắc Nghiệm Theo Chuyên Đề ({mcqBank.length.toLocaleString('vi-VN')} câu)
              </button>
              <button
                type="button"
                onClick={() => setPracticeMode('wordform')}
                className={`px-4 py-2.5 rounded-xl text-sm font-black transition cursor-pointer ${
                  practiceMode === 'wordform'
                    ? 'bg-sky-400 text-slate-950 shadow-md'
                    : 'bg-[#14376D] text-white border border-blue-400/30 hover:bg-[#1B4990]'
                }`}
              >
                ✍️ B. Luyện Word Formation — Điền Từ Loại ({wordFormBank.length} câu)
              </button>
            </div>
          </div>

          {practiceMode === 'mcq' ? (
            <div className="space-y-4">
              {/* Bộ điều khiển tạo đề luyện tập */}
              <div className="bg-[#0B1F40] p-4 rounded-2xl border border-blue-400/35 shadow-lg grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                <div className="md:col-span-5">
                  <label className="block text-xs sm:text-sm font-bold text-blue-100 mb-1">
                    Chọn Chuyên Đề Luyện Tập:
                  </label>
                  <select
                    value={selectedMcqTopic}
                    onChange={e => {
                      const val = e.target.value;
                      setSelectedMcqTopic(val);
                      buildPracticeSet(mcqBank, gradeFilter, val, mcqCount);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-blue-400/35 bg-[#102B54] text-sm font-bold text-white outline-hidden"
                  >
                    <option value="ALL">Tất cả chuyên đề ({mcqBank.length} câu)</option>
                    {mcqTopicOptions.map(([topicName, cnt]) => (
                      <option key={topicName} value={topicName}>
                        {topicName} ({cnt} câu)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs sm:text-sm font-bold text-blue-100 mb-1">
                    Số câu mỗi lượt:
                  </label>
                  <select
                    value={mcqCount}
                    onChange={e => {
                      const c = Number(e.target.value);
                      setMcqCount(c);
                      buildPracticeSet(mcqBank, gradeFilter, selectedMcqTopic, c);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-blue-400/35 bg-[#102B54] text-sm font-bold text-white outline-hidden"
                  >
                    <option value={10}>10 câu</option>
                    <option value={15}>15 câu</option>
                    <option value={20}>20 câu</option>
                    <option value={30}>30 câu</option>
                  </select>
                </div>

                <div className="md:col-span-5 flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => buildPracticeSet(mcqBank, gradeFilter, selectedMcqTopic, mcqCount)}
                    className="px-4 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-sm font-black shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Shuffle className="w-4 h-4" />
                    <span>Đổi Bộ Câu Hỏi Mới</span>
                  </button>

                  {practiceQuestions.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        hsgBankService.exportWordDocument(
                          `BaiTap_HSG_Anh_TracNghiem_${gradeFilter === 0 ? 'THCS' : `Lop${gradeFilter}`}.doc`,
                          `BÀI TẬP TRẮC NGHIỆM ÔN THI HSG: ${selectedMcqTopic === 'ALL' ? 'TỔNG HỢP' : selectedMcqTopic}`,
                          `Đối tượng: Học sinh THCS ${gradeFilter === 0 ? 'Lớp 6-9' : `Lớp ${gradeFilter}`} • ${practiceQuestions.length} câu có đáp án chi tiết`,
                          [
                            ...practiceQuestions.flatMap((q, i) => [
                              `Question ${i + 1}: ${q.q}`,
                              q.options.join('    '),
                            ]),
                            '',
                            'ĐÁP ÁN & LỜI GIẢI CHI TIẾT',
                            ...practiceQuestions.map(
                              (q, i) => `Câu ${i + 1}: ${q.answer} — ${hsgBankService.getConciseExplanation(q)}`
                            ),
                          ]
                        )
                      }
                      className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-black shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Tải Bộ Bài Tập (.doc)</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Kết quả sau khi nộp bài */}
              {isPracticeSubmitted && (
                <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white p-4 sm:p-5 rounded-2xl shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-lg font-black">
                      🎉 Kết quả luyện tập: {practiceQuestions.filter(q => practiceAnswers[q.id] === q.answer).length}/{practiceQuestions.length} câu đúng
                      ({((practiceQuestions.filter(q => practiceAnswers[q.id] === q.answer).length / Math.max(1, practiceQuestions.length)) * 10).toFixed(1)}/10 điểm)
                    </h4>
                    <p className="text-sm text-emerald-100 mt-0.5">
                      Các em xem giải thích chi tiết từng câu bên dưới để ghi nhớ chắc chắn kiến thức nhé!
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => buildPracticeSet(mcqBank, gradeFilter, selectedMcqTopic, mcqCount)}
                    className="px-4 py-2.5 rounded-xl bg-white text-emerald-950 font-black text-sm shadow cursor-pointer shrink-0"
                  >
                    Luyện Bộ Khác Ngay
                  </button>
                </div>
              )}

              {/* Danh sách câu hỏi trắc nghiệm */}
              <div className="space-y-3.5">
                {practiceQuestions.map((q, idx) => {
                  const chosen = practiceAnswers[q.id];
                  const isCorrect = isPracticeSubmitted && chosen === q.answer;
                  const isWrong = isPracticeSubmitted && chosen && chosen !== q.answer;

                  return (
                    <div
                      key={q.id}
                      className={`p-5 rounded-2xl border shadow-md ${
                        isPracticeSubmitted
                          ? isCorrect
                            ? 'bg-[#0C2D3E] border-emerald-400'
                            : isWrong
                            ? 'bg-[#2C152B] border-rose-400'
                            : 'bg-[#0B1F40] border-blue-400/35'
                          : 'bg-[#0B1F40] border-blue-400/35'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs sm:text-sm mb-2.5 flex-wrap gap-2">
                        <span className="px-3 py-1 rounded-full bg-sky-400/20 border border-sky-300/35 text-sky-200 font-bold">
                          Câu {idx + 1} • {q.topic}
                        </span>
                        {isPracticeSubmitted && (
                          <span className={`px-3 py-1 rounded-full font-black text-white ${isCorrect ? 'bg-emerald-600' : 'bg-rose-600'}`}>
                            {isCorrect ? '✓ Chính xác' : `✗ Đáp án đúng: ${q.answer}`}
                          </span>
                        )}
                      </div>

                      <p className="text-base sm:text-lg font-bold text-white mb-3.5 leading-relaxed">{q.q}</p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {q.options.map(opt => {
                          const letter = opt.substring(0, 1);
                          const selected = chosen === letter;
                          const rightOpt = isPracticeSubmitted && q.answer === letter;
                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={isPracticeSubmitted}
                              onClick={() => setPracticeAnswers(prev => ({ ...prev, [q.id]: letter }))}
                              className={`p-3 rounded-xl border text-left text-sm sm:text-base font-semibold transition cursor-pointer flex items-center justify-between ${
                                rightOpt
                                  ? 'bg-emerald-600/35 border-emerald-300 text-white font-black'
                                  : selected
                                  ? isPracticeSubmitted
                                    ? 'bg-rose-600/35 border-rose-300 text-white font-black'
                                    : 'bg-sky-400 border-sky-200 text-slate-950 font-black'
                                  : 'bg-[#102B54] border-blue-400/30 hover:border-sky-300 text-white hover:bg-[#163B72]'
                              }`}
                            >
                              <span>{opt}</span>
                              {rightOpt && <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />}
                              {isPracticeSubmitted && selected && !rightOpt && <XCircle className="w-5 h-5 text-rose-300 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>

                      {isPracticeSubmitted && (
                        <div
                          className={`mt-3.5 p-3.5 rounded-xl border text-sm leading-relaxed ${
                            isCorrect
                              ? 'bg-emerald-950/60 border-emerald-400/40 text-emerald-100'
                              : 'bg-[#14376D] border-amber-300/40 text-blue-50'
                          }`}
                        >
                          <strong className={isCorrect ? 'text-emerald-300' : 'text-amber-300'}>
                            💡 Lý thuyết &amp; Giải thích chi tiết:{' '}
                          </strong>
                          <span>{hsgBankService.getConciseExplanation(q)}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {!isPracticeSubmitted && practiceQuestions.length > 0 && (
                <div className="sticky bottom-4 bg-[#07152E]/95 backdrop-blur-md p-4 rounded-2xl border border-sky-400/50 shadow-2xl flex items-center justify-between gap-3">
                  <span className="text-sm font-bold text-blue-100">
                    Đã chọn <strong className="text-amber-300">{Object.keys(practiceAnswers).length}/{practiceQuestions.length}</strong> câu
                  </span>
                  <button
                    type="button"
                    onClick={handleSubmitPractice}
                    className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm sm:text-base shadow-md cursor-pointer"
                  >
                    ✓ Chấm Điểm &amp; Xem Giải Thích
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* CHẾ ĐỘ B: LUYỆN WORD FORMATION (569 CÂU ĐIỀN TỪ) */
            <div className="space-y-4">
              <div className="bg-[#0B1F40] p-4 rounded-2xl border border-blue-400/35 shadow-lg flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-black text-sky-300">
                    Chọn Bộ Word Form (10 câu/bộ):
                  </span>
                  <select
                    value={wfSetNumber}
                    onChange={e => {
                      setWfSetNumber(Number(e.target.value));
                      setWfInputs({});
                      setIsWfSubmitted(false);
                    }}
                    className="px-3 py-2 rounded-xl border border-blue-400/35 bg-[#102B54] text-sm font-bold text-white outline-hidden"
                  >
                    {wordFormSets.map(s => (
                      <option key={s} value={s}>
                        Đề Word Form Số {String(s).padStart(2, '0')} (10 câu)
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    hsgBankService.exportWordDocument(
                      `WordForm_HSG_Anh_Bo${String(wfSetNumber).padStart(2, '0')}.doc`,
                      `BÀI TẬP WORD FORMATION ÔN THI HSG - ĐỀ SỐ ${String(wfSetNumber).padStart(2, '0')}`,
                      'Dạng bài biến đổi từ loại chuẩn đề thi HSG Tiếng Anh THCS',
                      [
                        'Supply the correct form of the words in brackets:',
                        ...currentWfQuestions.map((w, i) => `${i + 1}. ${w.q}`),
                        '',
                        'ĐÁP ÁN CHI TIẾT:',
                        ...currentWfQuestions.map((w, i) => `Câu ${i + 1}: ${w.answer.toUpperCase()} — (${w.fullSentence})`),
                      ]
                    )
                  }
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-black cursor-pointer flex items-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>Tải Bộ Word Form (.doc)</span>
                </button>
              </div>

              <div className="space-y-3">
                {currentWfQuestions.map((w, idx) => {
                  const userVal = (wfInputs[w.id] || '').trim();
                  const isOk = isWfSubmitted && userVal.toLowerCase() === w.answer.toLowerCase();
                  return (
                    <div
                      key={w.id}
                      className={`p-5 rounded-2xl border shadow-md ${
                        isWfSubmitted
                          ? isOk
                            ? 'bg-[#0C2D3E] border-emerald-400'
                            : 'bg-[#2C152B] border-rose-400'
                          : 'bg-[#0B1F40] border-blue-400/35'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs sm:text-sm mb-2">
                        <span className="px-3 py-1 rounded-full bg-sky-400/20 border border-sky-300/35 text-sky-200 font-bold">
                          Câu {idx + 1} • Từ gốc: {w.root}
                        </span>
                        {isWfSubmitted && (
                          <span className={`px-3 py-1 rounded-full font-black text-white ${isOk ? 'bg-emerald-600' : 'bg-rose-600'}`}>
                            {isOk ? '✓ Đúng' : `✗ Đáp án: ${w.answer}`}
                          </span>
                        )}
                      </div>

                      <p className="text-base sm:text-lg font-bold text-white mb-3 leading-relaxed">{w.q}</p>

                      <input
                        type="text"
                        disabled={isWfSubmitted}
                        value={wfInputs[w.id] || ''}
                        onChange={e => setWfInputs(prev => ({ ...prev, [w.id]: e.target.value }))}
                        placeholder={`Gõ dạng từ đúng của "${w.root}"...`}
                        className="w-full sm:w-96 px-4 py-2.5 rounded-xl border border-blue-400/40 bg-[#102B54] text-base font-bold text-white placeholder:text-blue-200/70 outline-hidden focus:ring-2 focus:ring-sky-400"
                      />

                      {isWfSubmitted && (
                        <div className="mt-3 text-sm text-emerald-100 bg-[#14376D] p-3 rounded-xl border border-blue-400/30">
                          <strong>Câu hoàn chỉnh:</strong> {w.fullSentence}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-3">
                {!isWfSubmitted ? (
                  <button
                    type="button"
                    onClick={() => {
                      setIsWfSubmitted(true);
                      const okCount = currentWfQuestions.filter(
                        w => (wfInputs[w.id] || '').trim().toLowerCase() === w.answer.toLowerCase()
                      ).length;
                      const wfTotal = currentWfQuestions.length || 10;
                      onRecordHsgSubmission?.({
                        testType: 'hsg_practice',
                        testTitle: `Word Form HSG - Bộ ${wfSetNumber}`,
                        grade: gradeFilter || defaultGrade || 8,
                        correctCount: okCount,
                        totalQuestions: wfTotal,
                        score: Number(((okCount / wfTotal) * 10).toFixed(1)),
                        timeSpentSeconds: wfTotal * 30
                      });
                      if (onPracticeReward && okCount >= 5) {
                        onPracticeReward(`Word Form HSG Bộ ${wfSetNumber}`, okCount * 2);
                      }
                    }}
                    className="px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-black text-sm shadow-md cursor-pointer"
                  >
                    ✓ Chấm Điểm Bộ Word Form
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setWfInputs({});
                      setIsWfSubmitted(false);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-slate-800 text-white font-black text-sm cursor-pointer"
                  >
                    Làm Lại Bộ Này
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: THI ONLINE ĐỀ HSG THEO KHỐI 6 - 9 ==================== */}
      {subTab === 'online_exam' && (
        <div className="space-y-4">
          {/* Thanh chọn khối thi, theo dõi tiến độ Đã làm / Chưa làm & sinh đề nhanh */}
          <div className="bg-[#0B1F40] p-4 sm:p-5 rounded-2xl border border-blue-400/35 shadow-lg space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                {[6, 7, 8, 9].map(g => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setExamGradeTab(g);
                      const list = examsByGrade[g] || [];
                      if (list.length > 0) selectExamPaper(list[0]);
                    }}
                    className={`px-4 py-2 rounded-xl text-sm font-black transition cursor-pointer ${
                      examGradeTab === g
                        ? 'bg-sky-400 text-slate-950 shadow-md ring-2 ring-sky-200'
                        : 'bg-[#14376D] text-white border border-blue-400/30 hover:bg-[#1B4990]'
                    }`}
                  >
                    Đề HSG Lớp {g} ({(examsByGrade[g] || []).length})
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => handleGenerateRandomHsgMock(examGradeTab)}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-sm shadow cursor-pointer flex items-center gap-1.5 self-start lg:self-auto"
              >
                <Shuffle className="w-4 h-4" />
                <span>Tạo Đề Tự Luyện Chuẩn 5 Phần (Lớp {examGradeTab})</span>
              </button>
            </div>

            <div className="pt-3 border-t border-blue-400/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-blue-100">
                <span>
                  Tiến độ Lớp {examGradeTab}:{' '}
                  <strong className="text-emerald-300">{currentGradeDoneCount}</strong> /{' '}
                  <strong className="text-white">{currentGradeTotalCount}</strong> đề đã hoàn thành
                </span>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {[
                  { id: 'all', label: `Tất cả (${currentGradeTotalCount})` },
                  { id: 'todo', label: `⬜ Chưa làm (${Math.max(0, currentGradeTotalCount - currentGradeDoneCount)})` },
                  { id: 'done', label: `✅ Đã làm (${currentGradeDoneCount})` },
                ].map(st => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setExamStatusFilter(st.id as 'all' | 'todo' | 'done')}
                    className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-black transition cursor-pointer ${
                      examStatusFilter === st.id
                        ? 'bg-emerald-400 text-slate-950 shadow'
                        : 'bg-[#102B54] text-blue-100 border border-blue-400/30 hover:bg-[#173D76]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Cột trái: Danh sách đề của khối */}
            <div className="lg:col-span-4 space-y-2.5 max-h-[800px] overflow-y-auto pr-1">
              {currentGradeExams.map(ex => {
                const doneRec = completedExamsMap[ex.id] || (ex.examCode ? completedExamsMap[ex.examCode.toLowerCase()] : undefined);
                const isSelected = activeExam?.id === ex.id;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => selectExamPaper(ex)}
                    className={`w-full text-left p-4 rounded-2xl border transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#1B4A91] border-sky-300 shadow-lg ring-2 ring-sky-300/60'
                        : 'bg-[#0B1F40] border-blue-400/30 hover:border-sky-300/70 hover:bg-[#102B54]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5 gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-sky-400/20 border border-sky-300/40 text-sky-200 font-mono font-black">
                        {ex.examCode || `HSG-L${ex.grade}`} • {ex.timeMinutes}p
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-black text-xs ${
                          doneRec
                            ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                            : 'bg-blue-900/70 text-blue-200 border border-blue-400/30'
                        }`}
                      >
                        {doneRec ? `✅ Đã làm (${doneRec.score10}đ)` : '⬜ Chưa làm'}
                      </span>
                    </div>
                    <div className="text-sm sm:text-base font-black text-white leading-snug">{ex.title}</div>
                    <div className="text-xs text-blue-200 mt-1">
                      50 Trắc nghiệm • 10 Word Form • 1 Viết luận
                    </div>
                  </button>
                );
              })}
              {currentGradeExams.length === 0 && (
                <div className="p-6 text-center text-sm text-blue-200 bg-[#0B1F40] rounded-2xl border border-blue-400/30">
                  Không có đề nào ở mục lọc này. Hãy chuyển sang tab "Tất cả".
                </div>
              )}
            </div>

            {/* Cột phải: Không gian làm bài thi online / xem toàn văn / tải đề */}
            <div className="lg:col-span-8 space-y-4">
              {activeExam ? (
                <>
                  <div className="bg-[#0B1F40] p-5 rounded-2xl border border-blue-400/35 shadow-lg space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-3 py-1 rounded-full bg-sky-400 text-slate-950 font-black text-xs">
                            MÃ ĐỀ: {activeExam.examCode || `HSG-L${activeExam.grade}`}
                          </span>
                          {(completedExamsMap[activeExam.id] ||
                            (activeExam.examCode && completedExamsMap[activeExam.examCode.toLowerCase()])) && (
                            <span className="px-3 py-1 rounded-full bg-emerald-500/25 border border-emerald-300/40 text-emerald-200 font-black text-xs">
                              ✅ Đã làm (
                              {(
                                completedExamsMap[activeExam.id] ||
                                completedExamsMap[activeExam.examCode!.toLowerCase()]
                              )?.score10}
                              /10đ)
                            </span>
                          )}
                        </div>
                        <h3 className="text-lg sm:text-xl font-black text-white mt-2">
                          {activeExam.title}
                        </h3>
                        <p className="text-sm text-blue-100 mt-1">{activeExam.description}</p>
                      </div>

                      {activeExam.questions.length > 0 && (
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="px-3.5 py-2 rounded-xl bg-[#07152E] border border-blue-400/40 text-amber-300 font-mono font-black text-base flex items-center gap-1.5">
                            <Clock className="w-4 h-4" />
                            <span>{formatTimer(timeLeftSeconds)}</span>
                          </div>
                          {!isTimerRunning && !isExamSubmitted && (
                            <button
                              type="button"
                              onClick={() => setIsTimerRunning(true)}
                              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-black cursor-pointer"
                            >
                              ▶ Bấm Giờ
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Thanh chuyển chế độ xem & tải về theo 1 mẫu chung */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-blue-400/25">
                      <div className="flex items-center gap-2 flex-wrap">
                        {activeExam.questions.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setExamViewMode('interactive')}
                            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-black cursor-pointer ${
                              examViewMode === 'interactive'
                                ? 'bg-sky-400 text-slate-950 shadow'
                                : 'bg-[#14376D] text-white border border-blue-400/30 hover:bg-[#1B4990]'
                            }`}
                          >
                            ⚡ Thi Trắc Nghiệm ({activeExam.questions.length} câu)
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setExamViewMode('full_paper')}
                          className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-black cursor-pointer ${
                            examViewMode === 'full_paper'
                              ? 'bg-sky-400 text-slate-950 shadow'
                              : 'bg-[#14376D] text-white border border-blue-400/30 hover:bg-[#1B4990]'
                          }`}
                        >
                          📄 Xem Đề Đầy Đủ (5 Phần)
                        </button>
                        <button
                          type="button"
                          onClick={() => setExamViewMode('answer_key')}
                          className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-black cursor-pointer ${
                            examViewMode === 'answer_key'
                              ? 'bg-sky-400 text-slate-950 shadow'
                              : 'bg-[#14376D] text-white border border-blue-400/30 hover:bg-[#1B4990]'
                          }`}
                        >
                          ✅ Xem Đáp Án &amp; Giải Thích
                        </button>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() =>
                            hsgBankService.exportStandardHsgExamWord({
                              exam: activeExam,
                              exportMode: 'combined',
                              mcqPool: mcqBank,
                              wfPool: wordFormBank,
                              writingPool: writingTopics,
                            })
                          }
                          className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-black cursor-pointer flex items-center gap-1.5 shadow"
                          title="Tải 1 file Word chuẩn gồm Đề + Đáp án giải thích + Ma trận + Bản đặc tả"
                        >
                          <Download className="w-4 h-4" />
                          <span>Tải Trọn Bộ Chuẩn (.doc)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            hsgBankService.exportStandardHsgExamWord({
                              exam: activeExam,
                              exportMode: 'exam_only',
                              mcqPool: mcqBank,
                              wfPool: wordFormBank,
                              writingPool: writingTopics,
                            })
                          }
                          className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-black cursor-pointer flex items-center gap-1"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Đề Thi (.doc)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            hsgBankService.exportStandardHsgExamWord({
                              exam: activeExam,
                              exportMode: 'key_only',
                              mcqPool: mcqBank,
                              wfPool: wordFormBank,
                              writingPool: writingTopics,
                            })
                          }
                          className="px-3 py-2 rounded-xl bg-[#14376D] hover:bg-[#1B4990] text-white border border-blue-400/40 text-xs sm:text-sm font-black cursor-pointer flex items-center gap-1"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Đáp Án + Ma Trận (.doc)</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Kết quả thi */}
                  {examViewMode === 'interactive' && isExamSubmitted && examScore && (
                    <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white p-5 rounded-2xl shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h4 className="text-base font-black">
                          🏆 Điểm Thi HSG Online: {examScore.scaled10}/10 (Thang 20: {examScore.scaled20}/20)
                        </h4>
                        <p className="text-xs text-emerald-100 mt-1">
                          Đúng {examScore.correct}/{examScore.total} câu ({Math.round((examScore.correct / examScore.total) * 100)}%). Xem đáp án chi tiết bên dưới.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => selectExamPaper(activeExam)}
                        className="px-4 py-2 rounded-xl bg-white text-emerald-950 font-black text-xs cursor-pointer shrink-0"
                      >
                        Làm Lại Đề Này
                      </button>
                    </div>
                  )}

                  {/* Nội dung theo từng chế độ xem */}
                  {examViewMode === 'interactive' && activeExam.questions.length > 0 && (
                    <div className="space-y-3.5">
                      {activeExam.questions.map((q, idx) => {
                        const selected = userAnswers[q.id];
                        const isOk = isExamSubmitted && selected === q.answer;
                        const isBad = isExamSubmitted && selected && selected !== q.answer;
                        return (
                          <div
                            key={q.id}
                            className={`p-5 rounded-2xl border shadow-md ${
                              isExamSubmitted
                                ? isOk
                                  ? 'bg-[#0C2D3E] border-emerald-400'
                                  : isBad
                                  ? 'bg-[#2C152B] border-rose-400'
                                  : 'bg-[#0B1F40] border-blue-400/35'
                                : 'bg-[#0B1F40] border-blue-400/35'
                            }`}
                          >
                            <div className="flex items-center justify-between text-xs sm:text-sm mb-2.5 gap-2">
                              <span className="px-3 py-1 rounded-full bg-sky-400/20 border border-sky-300/35 font-mono font-bold text-sky-200">
                                CÂU {idx + 1} • {q.part}
                              </span>
                              {isExamSubmitted && (
                                <span className={`px-3 py-1 rounded-full font-black text-white ${isOk ? 'bg-emerald-600' : 'bg-rose-600'}`}>
                                  {isOk ? '✓ Đúng' : `✗ Đáp án: ${q.answer}`}
                                </span>
                              )}
                            </div>
                            <p className="text-base sm:text-lg font-bold text-white mb-3.5 leading-relaxed">{q.q}</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {q.options.map(opt => {
                                const letter = opt.substring(0, 1);
                                const isSel = selected === letter;
                                const isRight = isExamSubmitted && q.answer === letter;
                                return (
                                  <button
                                    key={opt}
                                    type="button"
                                    disabled={isExamSubmitted}
                                    onClick={() => {
                                      if (!isTimerRunning) setIsTimerRunning(true);
                                      setUserAnswers(prev => ({ ...prev, [q.id]: letter }));
                                    }}
                                    className={`p-3 rounded-xl border text-left text-sm sm:text-base font-semibold transition cursor-pointer flex items-center justify-between ${
                                      isRight
                                        ? 'bg-emerald-600/35 border-emerald-300 text-white font-black'
                                        : isSel
                                        ? isExamSubmitted
                                          ? 'bg-rose-600/35 border-rose-300 text-white font-black'
                                          : 'bg-sky-500 border-sky-200 text-slate-950 font-black'
                                        : 'bg-[#102B54] border-blue-400/30 hover:border-sky-300 text-white hover:bg-[#163B72]'
                                    }`}
                                  >
                                    <span>{opt}</span>
                                    {isRight && <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />}
                                  </button>
                                );
                              })}
                            </div>
                            {isExamSubmitted && (
                              <div
                                className={`mt-3.5 p-3.5 rounded-xl border text-sm leading-relaxed ${
                                  isOk
                                    ? 'bg-emerald-950/60 border-emerald-400/40 text-emerald-100'
                                    : 'bg-[#14376D] border-amber-300/40 text-blue-50'
                                }`}
                              >
                                <strong className={isOk ? 'text-emerald-300' : 'text-amber-300'}>
                                  💡 Lý thuyết &amp; Giải thích chi tiết:{' '}
                                </strong>
                                <span>{hsgBankService.getConciseExplanation(q)}</span>
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {!isExamSubmitted && (
                        <div className="sticky bottom-4 bg-[#07152E]/95 backdrop-blur-md p-4 rounded-2xl border border-sky-400/50 shadow-2xl flex items-center justify-between gap-3">
                          <span className="text-sm font-bold text-blue-100">
                            Đã chọn <strong className="text-amber-300">{Object.keys(userAnswers).length}/{activeExam.questions.length}</strong> câu
                          </span>
                          <button
                            type="button"
                            onClick={handleSubmitExam}
                            className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm sm:text-base shadow-lg cursor-pointer flex items-center gap-2"
                          >
                            <Award className="w-4 h-4" />
                            <span>Nộp Bài &amp; Chấm Điểm</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {examViewMode === 'full_paper' && (
                    <div className="bg-[#0B1F40] p-5 sm:p-6 rounded-2xl border border-blue-400/35 shadow-lg space-y-3 max-h-[720px] overflow-y-auto">
                      <h4 className="text-base sm:text-lg font-black text-sky-300 mb-2">
                        📄 Toàn Văn Đề Thi Chuẩn 5 Phần ({activeExam.examCode}):
                      </h4>
                      <pre className="whitespace-pre-wrap font-sans text-sm sm:text-base text-white leading-relaxed">
                        {activeExam.examFullText}
                      </pre>
                    </div>
                  )}

                  {examViewMode === 'answer_key' && (
                    <div className="bg-[#0B1F40] p-5 sm:p-6 rounded-2xl border border-emerald-400/40 shadow-lg space-y-3 max-h-[720px] overflow-y-auto">
                      <h4 className="text-base sm:text-lg font-black text-emerald-300 mb-2">
                        ✅ Đáp Án, Giải Thích Chi Tiết &amp; Hướng Dẫn Chấm ({activeExam.examCode}):
                      </h4>
                      <pre className="whitespace-pre-wrap font-sans text-sm sm:text-base text-white leading-relaxed">
                        {activeExam.answerKeyText}
                      </pre>
                    </div>
                  )}
                </>
              ) : (
                <div className="p-8 text-center text-base text-blue-200 bg-[#0B1F40] rounded-2xl border border-dashed border-blue-400/40">
                  Chọn một đề thi bên trái để bắt đầu làm bài hoặc tải về Word chuẩn.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 4: LUYỆN VIẾT LUẬN HSG (31+ CHỦ ĐỀ) ==================== */}
      {subTab === 'writing' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 space-y-2.5 max-h-[700px] overflow-y-auto pr-1">
            {writingTopics.map(wt => (
              <button
                key={wt.id}
                type="button"
                onClick={() => {
                  setSelectedWriting(wt);
                  setShowSampleEssay(false);
                  setStudentEssayText('');
                }}
                className={`w-full text-left p-4 rounded-2xl border transition cursor-pointer ${
                  selectedWriting?.id === wt.id
                    ? 'bg-[#1B4A91] border-sky-300 shadow-md ring-2 ring-sky-300/50'
                    : 'bg-[#0B1F40] border-blue-400/30 hover:border-sky-300/60 hover:bg-[#102B54]'
                }`}
              >
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="px-2.5 py-0.5 rounded-full bg-sky-400/20 text-sky-200 border border-sky-300/30 font-black">
                    Chủ đề #{String(wt.num).padStart(2, '0')}
                  </span>
                  <span className="text-blue-200 font-bold">Lớp 8 - 9 &amp; Chuyên Anh</span>
                </div>
                <div className="text-sm sm:text-base font-black text-white line-clamp-2">{wt.title}</div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-7">
            {selectedWriting ? (
              <div className="bg-[#0B1F40] p-5 sm:p-6 rounded-2xl border border-blue-400/35 shadow-lg space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-blue-400/25 pb-3">
                  <div>
                    <span className="px-3 py-1 rounded-full bg-sky-400 text-slate-950 font-black text-xs">
                      TOPIC #{String(selectedWriting.num).padStart(2, '0')}
                    </span>
                    <h3 className="text-lg sm:text-xl font-black text-white mt-2 leading-snug">
                      {selectedWriting.prompt}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      hsgBankService.exportWordDocument(
                        `LuyenViet_HSG_ChuDe_${String(selectedWriting.num).padStart(2, '0')}.doc`,
                        `CHỦ ĐỀ VIẾT LUẬN HSG #${String(selectedWriting.num).padStart(2, '0')}`,
                        'Luyện viết đoạn văn / Essay ôn thi HSG Tiếng Anh THCS & Chuyên Anh',
                        ['ĐỀ BÀI:', selectedWriting.prompt, '', 'BÀI LUẬN MẪU THAM KHẢO:', selectedWriting.sampleEssay]
                      )
                    }
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-black shrink-0 cursor-pointer flex items-center gap-1.5"
                  >
                    <Download className="w-4 h-4" />
                    <span>Tải (.doc)</span>
                  </button>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs sm:text-sm mb-1.5">
                    <span className="font-black text-blue-100">✍️ Khung tự viết bài của em:</span>
                    <span className="font-mono font-bold text-amber-300">
                      Số từ: {studentEssayText.trim() ? studentEssayText.trim().split(/\s+/).length : 0} từ
                    </span>
                  </div>
                  <textarea
                    rows={7}
                    value={studentEssayText}
                    onChange={e => setStudentEssayText(e.target.value)}
                    placeholder="Viết đoạn văn / bài luận Tiếng Anh của em vào đây (nên đạt 140 - 180 từ)..."
                    className="w-full p-4 rounded-xl border border-blue-400/35 bg-[#102B54] text-base text-white placeholder:text-blue-200/70 outline-hidden focus:ring-2 focus:ring-sky-400"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSampleEssay(!showSampleEssay)}
                    className="px-4 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-sm font-black cursor-pointer flex items-center gap-1.5"
                  >
                    {showSampleEssay ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    <span>{showSampleEssay ? 'Ẩn Bài Luận Mẫu' : 'Xem Bài Luận Mẫu Tham Khảo'}</span>
                  </button>
                </div>

                {showSampleEssay && (
                  <div className="p-4 sm:p-5 rounded-xl bg-[#102B54] border border-emerald-400/40 text-sm sm:text-base text-white leading-relaxed space-y-2">
                    <div className="font-black text-emerald-300">🌟 Bài luận mẫu tham khảo:</div>
                    <p className="whitespace-pre-wrap">{selectedWriting.sampleEssay}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-8 text-center text-blue-200 bg-[#0B1F40] rounded-2xl border border-blue-400/30">
                Chọn một chủ đề bên trái để luyện viết.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 5: KHO TẢI ĐỀ & XƯỞNG BIÊN SOẠN ĐỀ HSG WORD (.DOC) KHÔNG GIỚI HẠN ==================== */}
      {subTab === 'docs' && (
        <div className="space-y-5">
          {/* XƯỞNG BIÊN SOẠN ĐỀ THI HSG & ĐÁP ÁN FILE WORD TỰ ĐỘNG (1 MẪU CHUẨN THỐNG NHẤT) */}
          <div className="bg-gradient-to-br from-[#0B1F40] via-[#102B54] to-[#163D76] text-white p-5 sm:p-6 rounded-3xl border border-blue-400/40 shadow-xl space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-slate-950 text-xs font-black mb-2">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>BIÊN SOẠN ĐỀ HSG + ĐÁP ÁN + GIẢI THÍCH + MA TRẬN &amp; ĐẶC TẢ (.DOC)</span>
                </div>
                <h3 className="text-lg sm:text-xl font-black text-white">
                  Xưởng Tự Động Sinh Đề &amp; Đáp Án HSG Tiếng Anh (Từ {mcqBank.length.toLocaleString()}+ Câu Hỏi Gốc)
                </h3>
                <p className="text-sm text-blue-100 mt-1 leading-relaxed">
                  Giáo viên và học sinh chọn khối lớp, cấu trúc câu hỏi và số lượng mã đề (1 đến 10 mã đề trộn ngẫu nhiên khác nhau mỗi lần bấm) để tải ngay file Word A4 chuẩn Times New Roman 13pt kèm Đáp án đỏ #FF0000, Giải thích chi tiết, Ma trận &amp; Bản đặc tả.
                </p>
              </div>
              <div className="shrink-0 text-right hidden lg:block">
                <div className="text-2xl font-black text-amber-300">{totalExamsCount} Đề Chuẩn + {wordPacks.length || 212} Chuyên Đề</div>
                <div className="text-xs text-blue-200">1 mẫu chuẩn thống nhất • Chỉnh sửa trực tiếp trên Microsoft Word</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-white/10 backdrop-blur-xs p-3.5 rounded-2xl border border-white/15 text-xs">
              <div>
                <label className="block font-bold text-emerald-200 mb-1">1. Đối tượng Khối lớp:</label>
                <select
                  value={genGrade}
                  onChange={e => setGenGrade(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/20 text-white font-bold outline-hidden"
                >
                  <option value={0}>Tổng hợp THCS (Lớp 6 - 9)</option>
                  <option value={6}>HSG Tiếng Anh Lớp 6</option>
                  <option value={7}>HSG Tiếng Anh Lớp 7</option>
                  <option value={8}>HSG Tiếng Anh Lớp 8</option>
                  <option value={9}>HSG Tiếng Anh Lớp 9 (Vào 10 / Tỉnh)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-emerald-200 mb-1">2. Quy mô câu hỏi mỗi đề:</label>
                <select
                  value={`${genMcqCount}_${genWfCount}`}
                  onChange={e => {
                    const [m, w] = e.target.value.split('_').map(Number);
                    setGenMcqCount(m);
                    setGenWfCount(w);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/20 text-white font-bold outline-hidden"
                >
                  <option value="30_10">Đề Nhanh 40 câu (30 TN + 10 WF • 90p)</option>
                  <option value="40_10">Đề Chuẩn Trường 50 câu (40 TN + 10 WF • 90p)</option>
                  <option value="60_15">Đề Chuẩn Huyện 75 câu (60 TN + 15 WF • 120p)</option>
                  <option value="80_20">Đề Chuẩn Tỉnh 100 câu (80 TN + 20 WF • 150p)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-emerald-200 mb-1">3. Số lượng mã đề biên soạn:</label>
                <select
                  value={genVariantCount}
                  onChange={e => setGenVariantCount(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/20 text-white font-bold outline-hidden"
                >
                  <option value={1}>Biên soạn 1 Đề mới hoàn toàn</option>
                  <option value={3}>Biên soạn Trọn bộ 3 Mã đề khác nhau</option>
                  <option value={5}>Biên soạn Trọn bộ 5 Mã đề khác nhau</option>
                  <option value={10}>Biên soạn Đại tiệc 10 Mã đề HSG</option>
                </select>
              </div>

              <div className="flex flex-col justify-between">
                <label className="block font-bold text-emerald-200 mb-1">4. Kèm bài Viết Luận HSG:</label>
                <button
                  type="button"
                  onClick={() => setGenIncludeWriting(!genIncludeWriting)}
                  className={`w-full px-3 py-2 rounded-xl font-black border text-left transition cursor-pointer flex items-center justify-between ${
                    genIncludeWriting
                      ? 'bg-emerald-500/30 border-emerald-300 text-white'
                      : 'bg-slate-900/80 border-white/20 text-slate-300'
                  }`}
                >
                  <span>{genIncludeWriting ? '✅ Có Đề & Bài Mẫu Luận' : '⬜ Không kèm Viết luận'}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  hsgBankService.composeAndExportUnlimitedHsgExams({
                    grade: genGrade,
                    variantCount: genVariantCount,
                    mcqPerExam: genMcqCount,
                    wfPerExam: genWfCount,
                    includeWriting: genIncludeWriting,
                    exportMode: 'combined',
                    mcqPool: mcqBank,
                    wfPool: wordFormBank,
                    writingPool: writingTopics,
                  })
                }
                disabled={mcqBank.length === 0}
                className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm cursor-pointer shadow-lg flex items-center gap-2 disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>⚡ Tạo &amp; Tải Trọn Bộ {genVariantCount} Đề + Đáp Án Word (.doc)</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  hsgBankService.composeAndExportUnlimitedHsgExams({
                    grade: genGrade,
                    variantCount: genVariantCount,
                    mcqPerExam: genMcqCount,
                    wfPerExam: genWfCount,
                    includeWriting: genIncludeWriting,
                    exportMode: 'exam_only',
                    mcqPool: mcqBank,
                    wfPool: wordFormBank,
                    writingPool: writingTopics,
                  })
                }
                disabled={mcqBank.length === 0}
                className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs sm:text-sm cursor-pointer shadow-md flex items-center gap-1.5 disabled:opacity-50"
              >
                <FileText className="w-4 h-4" />
                <span>Chỉ Tải {genVariantCount} Đề Thi (.doc)</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  hsgBankService.composeAndExportUnlimitedHsgExams({
                    grade: genGrade,
                    variantCount: genVariantCount,
                    mcqPerExam: genMcqCount,
                    wfPerExam: genWfCount,
                    includeWriting: genIncludeWriting,
                    exportMode: 'key_only',
                    mcqPool: mcqBank,
                    wfPool: wordFormBank,
                    writingPool: writingTopics,
                  })
                }
                disabled={mcqBank.length === 0}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm cursor-pointer shadow-md flex items-center gap-1.5 disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Chỉ Tải File Đáp Án (.doc)</span>
              </button>
            </div>
          </div>

          {/* BỘ LỌC & TÌM KIẾM KHO TÀI LIỆU WORD GỐC (ĐỀ THI + CHUYÊN ĐỀ + LÝ THUYẾT) */}
          <div className="bg-[#0B1F40] p-4 rounded-2xl border border-blue-400/35 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              {[
                { id: 'all', label: `Tất cả kho Word (${totalExamsCount + wordPacks.length + topics.length})` },
                { id: 'exams', label: `📝 Đề thi & Đáp án HSG (${totalExamsCount})` },
                { id: 'packs', label: `📘 Chuyên đề & Bài tập có Key (${wordPacks.length || 212})` },
                { id: 'theory', label: `📚 Lý thuyết trọng tâm (${topics.length})` },
                { id: 'uploaded', label: `📂 Tệp Giáo viên tải lên (${hsgDocList.length})` },
              ].map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setDocsTypeFilter(f.id as any);
                    setDocsVisibleLimit(24);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-black cursor-pointer ${
                    docsTypeFilter === f.id
                      ? 'bg-sky-400 text-slate-950 shadow'
                      : 'bg-[#14376D] text-white border border-blue-400/30 hover:bg-[#1B4990]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-blue-200 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={docsSearch}
                  onChange={e => {
                    setDocsSearch(e.target.value);
                    setDocsVisibleLimit(24);
                  }}
                  placeholder="Tìm mã đề HSG-L6, tỉnh, chuyên đề..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-blue-400/35 bg-[#102B54] text-sm text-white placeholder:text-blue-200/70 outline-hidden focus:ring-2 focus:ring-sky-400"
                />
              </div>

              {isAdmin && (
                <label className="cursor-pointer px-3.5 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs sm:text-sm font-black flex items-center gap-1.5 shrink-0">
                  <Upload className="w-4 h-4" />
                  <span>Tải lên</span>
                  <input type="file" multiple accept=".doc,.docx,.pdf" className="hidden" onChange={handleUploadHsgDoc} />
                </label>
              )}
            </div>
          </div>

          {isLoadingPacks && (
            <div className="p-4 rounded-2xl bg-[#0B1F40] border border-blue-400/35 text-sm font-bold text-sky-200 flex items-center gap-2">
              <Sparkles className="w-4 h-4 animate-spin" />
              <span>Đang nạp thêm bộ chuyên đề ngữ pháp, trắc nghiệm &amp; Word Form có lời giải chi tiết...</span>
            </div>
          )}

          {docsTypeFilter !== 'uploaded' && (
            <>
              <div className="flex items-center justify-between text-xs sm:text-sm text-blue-100 px-1">
                <span>
                  Đang hiển thị <strong className="text-white">{Math.min(docsVisibleLimit, downloadableCatalog.length)}</strong> / <strong className="text-white">{downloadableCatalog.length}</strong> tài liệu Word (Lọc theo khối: {gradeFilter === 0 ? 'Tất cả Khối 6–9' : `Lớp ${gradeFilter}`})
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {downloadableCatalog.slice(0, docsVisibleLimit).map(item => (
                  <div
                    key={item.id}
                    className="bg-[#0B1F40] p-4 sm:p-5 rounded-2xl border border-blue-400/35 shadow-lg flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs mb-2 gap-2 flex-wrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-full font-black ${
                            item.kind === 'exam'
                              ? 'bg-sky-400 text-slate-950'
                              : item.kind === 'pack'
                              ? 'bg-emerald-400 text-slate-950'
                              : 'bg-amber-400 text-slate-950'
                          }`}
                        >
                          {item.examCode || (item.kind === 'exam' ? 'ĐỀ HSG' : item.kind === 'pack' ? 'CHUYÊN ĐỀ' : 'LÝ THUYẾT')}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {item.kind === 'exam' && (
                            <span
                              className={`px-2 py-0.5 rounded-full font-black text-xs ${
                                item.isDone
                                  ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                                  : 'bg-[#14376D] text-blue-200 border border-blue-400/30'
                              }`}
                            >
                              {item.isDone ? `✅ Đã làm (${item.doneScore}đ)` : '⬜ Chưa làm'}
                            </span>
                          )}
                          <span className="font-bold text-blue-200">{item.gradeLabel}</span>
                        </div>
                      </div>
                      <h4 className="text-base font-black text-white line-clamp-2 mb-1">{item.title}</h4>
                      <p className="text-xs sm:text-sm text-blue-100 line-clamp-2">{item.desc}</p>
                    </div>

                    <div className="flex items-center gap-1.5 pt-2.5 border-t border-blue-400/25 flex-wrap">
                      {item.kind !== 'theory' ? (
                        <>
                          {item.onDownloadCombined ? (
                            <button
                              type="button"
                              onClick={item.onDownloadCombined}
                              className="flex-1 py-2 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm cursor-pointer flex items-center justify-center gap-1"
                              title="Tải 1 file Word chuẩn gồm Đề + Đáp án + Giải thích + Ma trận + Đặc tả"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>{item.kind === 'exam' ? 'Trọn Bộ (.doc)' : 'Trọn Bộ'}</span>
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={item.onDownloadExam}
                            className="py-2 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-xs sm:text-sm cursor-pointer flex items-center justify-center gap-1"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{item.kind === 'exam' ? 'Đề' : 'Tải Chuyên Đề'}</span>
                          </button>
                          {item.onDownloadKey && (
                            <button
                              type="button"
                              onClick={item.onDownloadKey}
                              className="py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm cursor-pointer flex items-center justify-center gap-1"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Đáp Án</span>
                            </button>
                          )}
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={item.onDownloadTheory}
                          className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Download className="w-4 h-4" />
                          <span>Tải Lý Thuyết (.doc)</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {docsVisibleLimit < downloadableCatalog.length && (
                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => setDocsVisibleLimit(prev => prev + 36)}
                    className="px-6 py-2.5 rounded-2xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-black text-sm cursor-pointer shadow-md"
                  >
                    Xem thêm tài liệu Word ({downloadableCatalog.length - docsVisibleLimit} tài liệu còn lại) →
                  </button>
                </div>
              )}
            </>
          )}

          {/* Tài liệu Word/PDF tiếng Anh HSG do Admin tải lên thêm */}
          {(docsTypeFilter === 'uploaded' || docsTypeFilter === 'all') && hsgDocList.length > 0 && (
            <div className="space-y-2 pt-2">
              <div className="text-sm font-black text-blue-100">📂 Tài liệu Word bổ sung từ Admin ({hsgDocList.length})</div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {hsgDocList.map(item => (
                  <div key={item.id} className="bg-[#0B1F40] p-4 rounded-2xl border border-blue-400/35 shadow-lg flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="px-2.5 py-0.5 rounded-full bg-sky-400/20 text-sky-200 font-bold uppercase">{item.fileType || 'DOCX'}</span>
                        <span className="text-blue-200 font-mono text-xs">
                          {item.size ? `${Math.max(1, Math.round(item.size / 1024))} KB` : 'Tài liệu'}
                        </span>
                      </div>
                      <h4 className="text-base font-bold text-white line-clamp-2 mb-1">{item.name}</h4>
                      <p className="text-xs sm:text-sm text-blue-100 line-clamp-2 mb-3">{item.description || 'Tài liệu ôn thi HSG Tiếng Anh THCS.'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => documentStorageService.downloadFile(item)}
                        className="flex-1 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-black text-sm cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Download className="w-4 h-4" />
                        <span>Tải về</span>
                      </button>
                      {isAdmin && !item.id.startsWith('app-') && !item.id.startsWith('tool-') && (
                        <button
                          type="button"
                          onClick={() => handleDeleteHsgDoc(item)}
                          className="p-2 rounded-xl bg-rose-500/20 text-rose-200 border border-rose-400/40 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== MODAL ĐĂNG NHẬP ADMIN ==================== */}
      {showAdminLogin && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0B1F40] w-full max-w-md rounded-2xl border border-blue-400/40 shadow-2xl p-6 relative text-white">
            <button onClick={() => setShowAdminLogin(false)} className="absolute top-4 right-4 text-blue-200 hover:text-white cursor-pointer">
              <XCircle className="w-5 h-5" />
            </button>
            <h4 className="text-lg font-black text-white mb-3">Xác Thực Quyền Quản Trị</h4>
            <form onSubmit={handleAdminAuth} className="space-y-3">
              <input
                type="password"
                value={adminPin}
                onChange={e => setAdminPin(e.target.value)}
                placeholder="Nhập mật khẩu Admin..."
                className="w-full px-4 py-2.5 rounded-xl border border-blue-400/40 bg-[#102B54] text-sm text-white placeholder:text-blue-200/70 outline-hidden"
                autoFocus
              />
              {adminError && <p className="text-xs text-rose-300 font-bold">{adminError}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowAdminLogin(false)} className="px-4 py-2 rounded-xl text-sm font-bold text-blue-100 hover:bg-[#14376D] cursor-pointer">
                  Hủy
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-sm font-black cursor-pointer">
                  Xác Nhận
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL THÊM CHUYÊN ĐỀ MỚI (ADMIN) ==================== */}
      {showAddTopicModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0B1F40] w-full max-w-xl rounded-2xl border border-blue-400/40 shadow-2xl p-6 relative max-h-[90vh] overflow-y-auto text-white">
            <button onClick={() => setShowAddTopicModal(false)} className="absolute top-4 right-4 text-blue-200 hover:text-white cursor-pointer">
              <XCircle className="w-5 h-5" />
            </button>
            <h4 className="text-lg font-black text-white mb-3">Bổ Sung Chuyên Đề HSG Mới</h4>
            <form onSubmit={handleCreateTopic} className="space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-blue-100 mb-1">Khối Lớp:</label>
                  <select
                    value={newTopicGrade}
                    onChange={e => setNewTopicGrade(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-blue-400/40 bg-[#102B54] text-white"
                  >
                    <option value={6}>Lớp 6</option>
                    <option value={7}>Lớp 7</option>
                    <option value={8}>Lớp 8</option>
                    <option value={9}>Lớp 9</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-blue-100 mb-1">Tên Chuyên Đề (*):</label>
                  <input
                    type="text"
                    required
                    value={newTopicTitle}
                    onChange={e => setNewTopicTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-blue-400/40 bg-[#102B54] text-white"
                  />
                </div>
              </div>
              <input
                type="text"
                value={newTopicSummary}
                onChange={e => setNewTopicSummary(e.target.value)}
                placeholder="Tóm tắt mục tiêu chuyên đề..."
                className="w-full px-3 py-2 rounded-xl border border-blue-400/40 bg-[#102B54] text-white placeholder:text-blue-200/70"
              />
              <textarea
                rows={4}
                value={newTopicTheory}
                onChange={e => setNewTopicTheory(e.target.value)}
                placeholder="Nội dung lý thuyết (mỗi dòng 1 ý)..."
                className="w-full px-3 py-2 rounded-xl border border-blue-400/40 bg-[#102B54] text-white placeholder:text-blue-200/70"
              />
              <textarea
                rows={3}
                value={newTopicRules}
                onChange={e => setNewTopicRules(e.target.value)}
                placeholder="Quy tắc vàng (mỗi dòng 1 công thức)..."
                className="w-full px-3 py-2 rounded-xl border border-blue-400/40 bg-[#102B54] text-white placeholder:text-blue-200/70 font-mono"
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowAddTopicModal(false)} className="px-4 py-2 rounded-xl font-bold text-blue-100 hover:bg-[#14376D] cursor-pointer">
                  Hủy
                </button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black cursor-pointer">
                  Lưu Chuyên Đề
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
