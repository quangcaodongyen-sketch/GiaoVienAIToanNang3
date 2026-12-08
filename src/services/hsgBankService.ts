// ============================================================================
// Dịch vụ Kho Ngân Hàng Ôn Thi HSG Tiếng Anh THCS (Lớp 6, 7, 8, 9)
// Dữ liệu trích xuất & chuẩn hóa từ kho tài liệu bồi dưỡng HSG Tiếng Anh THCS
// ============================================================================

export interface HsgTheorySampleQuestion {
  q: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface HsgTheoryTopic {
  id: string;
  num?: number;
  grade: number;
  grades?: number[];
  category?: string;
  topicCode: string;
  title: string;
  badge?: string;
  summary: string;
  theoryContent: string[];
  fullTheoryText?: string;
  keyRules: string[];
  sampleQuestions: HsgTheorySampleQuestion[];
}

export interface HsgMcqQuestion {
  id: string;
  topic: string;
  skill: string;
  grades: number[];
  q: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface HsgWordFormQuestion {
  id: string;
  set: number;
  grades: number[];
  root: string;
  q: string;
  answer: string;
  fullSentence: string;
}

export interface HsgWritingTopic {
  id: string;
  num: number;
  grades: number[];
  title: string;
  prompt: string;
  sampleEssay: string;
}

export interface HsgExamQuestion {
  id: string;
  num?: number;
  part: string;
  q: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface HsgExamPaper {
  id: string;
  grade: number;
  title: string;
  sourcePath?: string;
  timeMinutes: number;
  totalInteractive: number;
  hasAnswerKey?: boolean;
  description: string;
  questions: HsgExamQuestion[];
  examFullText?: string;
  answerKeyText?: string;
}

export interface HsgWordPack {
  id: string;
  category: string;
  sourceFolder: string;
  grades: number[];
  gradeLabel: string;
  title: string;
  summary: string;
  contentText: string;
  answerText?: string;
  hasAnswer?: boolean;
  charCount?: number;
}

const cache: {
  theory?: HsgTheoryTopic[];
  mcq?: HsgMcqQuestion[];
  wordform?: HsgWordFormQuestion[];
  writing?: HsgWritingTopic[];
  wordPacks?: HsgWordPack[];
  exams: Record<number, HsgExamPaper[]>;
} = {
  exams: {},
};

async function fetchJsonSafe<T>(url: string, fallback: T): Promise<T> {
  try {
    const resp = await fetch(url);
    if (!resp.ok) return fallback;
    return (await resp.json()) as T;
  } catch {
    return fallback;
  }
}

export const hsgBankService = {
  async loadTheoryTopics(): Promise<HsgTheoryTopic[]> {
    if (cache.theory) return cache.theory;
    const data = await fetchJsonSafe<HsgTheoryTopic[]>('/hsg-data/hsg_theory.json', []);
    cache.theory = Array.isArray(data) ? data : [];
    return cache.theory;
  },

  async loadMcqBank(): Promise<HsgMcqQuestion[]> {
    if (cache.mcq) return cache.mcq;
    const data = await fetchJsonSafe<HsgMcqQuestion[]>('/hsg-data/hsg_mcq_bank.json', []);
    cache.mcq = Array.isArray(data) ? data : [];
    return cache.mcq;
  },

  async loadWordFormBank(): Promise<HsgWordFormQuestion[]> {
    if (cache.wordform) return cache.wordform;
    const data = await fetchJsonSafe<HsgWordFormQuestion[]>('/hsg-data/hsg_wordform_bank.json', []);
    cache.wordform = Array.isArray(data) ? data : [];
    return cache.wordform;
  },

  async loadWritingTopics(): Promise<HsgWritingTopic[]> {
    if (cache.writing) return cache.writing;
    const data = await fetchJsonSafe<HsgWritingTopic[]>('/hsg-data/hsg_writing_topics.json', []);
    cache.writing = Array.isArray(data) ? data : [];
    return cache.writing;
  },

  async loadExamsByGrade(grade: number): Promise<HsgExamPaper[]> {
    if (cache.exams[grade]) return cache.exams[grade];
    const validGrade = [6, 7, 8, 9].includes(grade) ? grade : 9;
    const data = await fetchJsonSafe<HsgExamPaper[]>(`/hsg-data/hsg_exams_g${validGrade}.json`, []);
    cache.exams[validGrade] = Array.isArray(data) ? data : [];
    return cache.exams[validGrade];
  },

  async loadWordPacks(): Promise<HsgWordPack[]> {
    if (cache.wordPacks) return cache.wordPacks;
    const data = await fetchJsonSafe<HsgWordPack[]>('/hsg-data/hsg_word_packs.json', []);
    cache.wordPacks = Array.isArray(data) ? data : [];
    return cache.wordPacks;
  },

  async loadAllExams(): Promise<HsgExamPaper[]> {
    const [g6, g7, g8, g9] = await Promise.all([
      this.loadExamsByGrade(6),
      this.loadExamsByGrade(7),
      this.loadExamsByGrade(8),
      this.loadExamsByGrade(9),
    ]);
    return [...g6, ...g7, ...g8, ...g9];
  },

  getConciseExplanation(q: {
    q?: string;
    options?: string[];
    answer?: string;
    explanation?: string;
    part?: string;
    topic?: string;
  }): string {
    const raw = (q.explanation || '').trim();
    const clean = raw
      .replace(/<[^>]+>|br>/gi, ' • ')
      .replace(/^(?:Giải thích|Lời giải)\s*[:.]\s*/i, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (clean.length >= 12 && !clean.toLowerCase().includes('theo tài liệu gốc')) {
      if (clean.length <= 220) return clean;
      const cut = clean.slice(0, 220);
      const sep = Math.max(cut.lastIndexOf('•'), cut.lastIndexOf('. '), cut.lastIndexOf(';'));
      return sep > 80 ? cut.slice(0, sep).trim() + '.' : cut + '...';
    }

    const ansLetter = (q.answer || '').trim().toUpperCase().slice(0, 1);
    const matchedOpt = (q.options || []).find(o =>
      o.trim().toUpperCase().startsWith(ansLetter + '.') || o.trim().toUpperCase().startsWith(ansLetter + ')')
    );
    const ansWord = matchedOpt ? matchedOpt.replace(/^[A-D][.)]\s*/i, '').trim() : '';
    const combined = `${q.q || ''} ${ansWord}`.toLowerCase();

    if (/\beven though\b|\balthough\b/.test(combined)) {
      return `Chọn ${ansLetter} (${ansWord}). "Even though / Although + S + V": mặc dù (chỉ sự tương phản). "Despite / In spite of" đi với Cụm N/V-ing.`;
    }
    if (/\bin case\b/.test(combined)) {
      return `Chọn ${ansLetter} (${ansWord}). "in case + S + V": phòng khi, đề phòng.`;
    }
    if (/\bunless\b/.test(combined)) {
      return `Chọn ${ansLetter} (${ansWord}). "Unless + S + V" = "If ... not" (trừ khi / nếu không).`;
    }
    if (/\bthe first\b|\bthe second\b|\bthe last\b|\bthe only\b/.test(combined)) {
      return `Chọn ${ansLetter} (${ansWord}). Rút gọn MĐQH sau số thứ tự (the first/second/last/only + N) dùng "to-V" (chủ động) hoặc "to be PII" (bị động).`;
    }
    if (/\bunique\b/.test(combined)) {
      return `Chọn ${ansLetter} (${ansWord}). "unique" (/juːˈniːk/) bắt đầu bằng âm /j/ nên dùng mạo từ "a".`;
    }
    if (/\bwould rather\b/.test(combined)) {
      return `Chọn ${ansLetter} (${ansWord}). Cấu trúc "would rather + V-inf + than + V-inf": thích làm gì hơn.`;
    }
    if (/\bon earth\b/.test(combined)) {
      return `Chọn ${ansLetter} (${ansWord}). Cụm cố định "on earth" (trên thế gian / nhấn mạnh không dùng "the").`;
    }
    const tp = q.topic || q.part || '';
    return ansWord
      ? `Đáp án đúng là ${ansLetter} ("${ansWord}") — đúng cấu trúc ngữ pháp và ngữ nghĩa câu${tp ? ` (${tp})` : ''}.`
      : `Đáp án đúng là ${ansLetter} theo quy tắc ngữ pháp chuẩn${tp ? ` (${tp})` : ''}.`;
  },

  exportWordDocument(filename: string, title: string, subtitle: string, bodyLines: string[]) {
    const esc = (s: string) =>
      s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const paragraphsHtml = bodyLines
      .map(line => {
        const trimmed = line.trim();
        if (!trimmed) return '';
        if (trimmed === '---PAGEBREAK---') {
          return '<br clear="all" style="page-break-before:always" />';
        }
        const isHeading =
          /^(?:PART|SECTION|CHUYÊN ĐỀ|TOPIC|MÃ ĐỀ|ĐỀ SỐ|I+\.|[A-E]\.|ĐÁP ÁN|HƯỚNG DẪN|QUY TẮC|ANSWER KEY)/i.test(trimmed) &&
          trimmed.length < 150;
        if (isHeading) {
          return `<p style="margin:10pt 0 4pt 0;font-weight:bold;color:#123A63;font-size:13pt;">${esc(trimmed)}</p>`;
        }
        return `<p style="margin:3pt 0;line-height:1.35;font-size:13pt;">${esc(trimmed)}</p>`;
      })
      .join('\n');

    const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8"/>
<title>${esc(title)}</title>
<style>
  @page { size: A4; margin: 0.6in 0.6in 0.6in 0.6in; }
  body { font-family: "Times New Roman", serif; font-size: 13pt; color: #111827; }
  .header-title { text-align:center; font-size:15pt; font-weight:bold; color:#0f172a; margin-bottom:4pt; text-transform:uppercase; }
  .header-sub { text-align:center; font-size:11.5pt; color:#475569; margin-bottom:14pt; border-bottom:1.5pt solid #1e3a8a; padding-bottom:8pt; }
  .footer-note { margin-top:18pt; padding-top:8pt; border-top:1pt dashed #94a3b8; font-size:10.5pt; color:#64748b; text-align:center; }
</style>
</head>
<body>
  <div class="header-title">${esc(title)}</div>
  <div class="header-sub">${esc(subtitle)}</div>
  ${paragraphsHtml}
  <div class="footer-note">Công cụ hỗ trợ, tham khảo dành cho giáo viên &amp; học sinh • Hệ sinh thái dekiemtraso.com</div>
</body>
</html>`;

    const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.endsWith('.doc') ? filename : `${filename}.doc`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  composeAndExportUnlimitedHsgExams(params: {
    grade: number; // 0 = THCS Tổng hợp, hoặc 6/7/8/9
    variantCount: number; // 1, 3, 5, 10...
    mcqPerExam: number;
    wfPerExam: number;
    includeWriting: boolean;
    exportMode: 'combined' | 'exam_only' | 'key_only';
    mcqPool: HsgMcqQuestion[];
    wfPool: HsgWordFormQuestion[];
    writingPool: HsgWritingTopic[];
  }) {
    const {
      grade,
      variantCount,
      mcqPerExam,
      wfPerExam,
      includeWriting,
      exportMode,
      mcqPool,
      wfPool,
      writingPool,
    } = params;

    const pickShuffled = <T,>(arr: T[], n: number): T[] => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy.slice(0, Math.min(n, copy.length));
    };

    const gradeMcq = grade === 0 ? mcqPool : mcqPool.filter(q => !q.grades || q.grades.includes(grade));
    const usableMcq = gradeMcq.length >= mcqPerExam ? gradeMcq : mcqPool;

    const gradeWf = grade === 0 ? wfPool : wfPool.filter(w => !w.grades || w.grades.includes(grade));
    const usableWf = gradeWf.length >= wfPerExam ? gradeWf : wfPool;

    const gradeWr = grade === 0 ? writingPool : writingPool.filter(t => !t.grades || t.grades.includes(grade));
    const usableWr = gradeWr.length > 0 ? gradeWr : writingPool;

    const gradeLabel = grade === 0 ? 'THCS (Lớp 6 - 9)' : `Lớp ${grade}`;
    const totalPerExam = mcqPerExam + wfPerExam;
    const examTime = totalPerExam >= 70 ? 150 : totalPerExam >= 50 ? 120 : 90;
    const baseCode = Math.floor(100 + Math.random() * 800);

    const allLines: string[] = [];
    const allAnswerLines: string[] = [];

    for (let v = 0; v < variantCount; v++) {
      const code = baseCode + v;
      const pickedMcq = pickShuffled(usableMcq, mcqPerExam);
      const pickedWf = pickShuffled(usableWf, wfPerExam);
      const pickedWr = includeWriting && usableWr.length > 0 ? pickShuffled(usableWr, 1)[0] : null;

      if (v > 0) {
        allLines.push('---PAGEBREAK---');
        allAnswerLines.push('---PAGEBREAK---');
      }

      const headerBlock = [
        `ĐỀ ÔN THI HỌC SINH GIỎI TIẾNG ANH ${gradeLabel.toUpperCase()} — MÃ ĐỀ ${code}`,
        `Thời gian làm bài: ${examTime} phút (không kể thời gian giao đề) • Tổng số câu tương tác: ${pickedMcq.length + pickedWf.length}${pickedWr ? ' + Bài viết luận' : ''}`,
        `Họ và tên thí sinh / Bí danh: ......................................................   Khối/Lớp: ..................`,
        '',
        `PART I. PHONETICS, GRAMMAR & VOCABULARY (${pickedMcq.length} câu — Chọn đáp án đúng A, B, C hoặc D)`,
      ];
      allLines.push(...headerBlock);

      const ansBlock: string[] = [
        `HƯỚNG DẪN CHẤM & ĐÁP ÁN CHI TIẾT — MÃ ĐỀ ${code} (${gradeLabel.toUpperCase()})`,
        `PART I. ĐÁP ÁN & GIẢI THÍCH TRẮC NGHIỆM (${pickedMcq.length} câu)`,
      ];

      pickedMcq.forEach((q, idx) => {
        const num = idx + 1;
        allLines.push(`Câu ${num}. ${q.q}`);
        if (q.options && q.options.length > 0) {
          allLines.push(`   ${q.options.join('     ')}`);
        }
        ansBlock.push(`Câu ${num}: ${q.answer}${q.explanation ? ` — (${q.explanation})` : ''}`);
      });

      if (pickedWf.length > 0) {
        allLines.push('');
        allLines.push(`PART II. WORD FORMATION (${pickedWf.length} câu — Cho dạng đúng của từ trong ngoặc)`);
        ansBlock.push('');
        ansBlock.push(`PART II. ĐÁP ÁN WORD FORMATION (${pickedWf.length} câu)`);
        pickedWf.forEach((w, idx) => {
          const num = idx + 1;
          allLines.push(`${num}. ${w.q}${w.q.includes(w.root) ? '' : ` (${w.root})`}`);
          ansBlock.push(`${num}. ${w.answer.toUpperCase()}  (Từ gốc: ${w.root})`);
        });
      }

      if (pickedWr) {
        allLines.push('');
        allLines.push(`PART III. WRITING (Viết đoạn văn / bài luận khoảng 150 - 180 từ)`);
        allLines.push(`Topic: ${pickedWr.title}`);
        allLines.push(pickedWr.prompt);

        ansBlock.push('');
        ansBlock.push(`PART III. BÀI LUẬN MẪU THAM KHẢO (${pickedWr.title})`);
        ansBlock.push(pickedWr.sampleEssay);
      }

      allLines.push('');
      allLines.push('--- HẾT ĐỀ THI ---');
      allAnswerLines.push(...ansBlock);
    }

    const stamp = new Date().toISOString().slice(0, 10);
    if (exportMode === 'exam_only') {
      this.exportWordDocument(
        `Bo_${variantCount}_De_HSG_Anh_${grade === 0 ? 'THCS' : grade}_${stamp}.doc`,
        `BỘ ${variantCount} ĐỀ ÔN THI HSG TIẾNG ANH ${gradeLabel.toUpperCase()}`,
        `Biên soạn từ Ngân hàng ${mcqPool.length}+ câu hỏi HSG • Dành cho Giáo viên & Học sinh tự luyện`,
        allLines
      );
    } else if (exportMode === 'key_only') {
      this.exportWordDocument(
        `Bo_${variantCount}_Dap_An_HSG_Anh_${grade === 0 ? 'THCS' : grade}_${stamp}.doc`,
        `BỘ ĐÁP ÁN & GIẢI THÍCH CHI TIẾT (${variantCount} MÃ ĐỀ HSG ${gradeLabel.toUpperCase()})`,
        `Hướng dẫn chấm & lời giải chi tiết • Tài liệu tham khảo ôn thi HSG`,
        allAnswerLines
      );
    } else {
      const combined = [
        ...allLines,
        '---PAGEBREAK---',
        '========================================================================',
        'PHẦN II: ĐÁP ÁN & HƯỚNG DẪN CHẤM CHI TIẾT CHO TẤT CẢ CÁC MÃ ĐỀ',
        '========================================================================',
        ...allAnswerLines,
      ];
      this.exportWordDocument(
        `Tron_Bo_${variantCount}_De_Va_Dap_An_HSG_Anh_${grade === 0 ? 'THCS' : grade}_${stamp}.doc`,
        `TRỌN BỘ ${variantCount} ĐỀ THI & ĐÁP ÁN HSG TIẾNG ANH ${gradeLabel.toUpperCase()}`,
        `Gồm Đề thi chuẩn cấu trúc + Đáp án giải thích chi tiết (Khổ A4 • Times New Roman)`,
        combined
      );
    }
  },
};
