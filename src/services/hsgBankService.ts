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
  timeMinutes: number;
  totalInteractive: number;
  description: string;
  questions: HsgExamQuestion[];
  examFullText?: string;
  answerKeyText?: string;
}

const cache: {
  theory?: HsgTheoryTopic[];
  mcq?: HsgMcqQuestion[];
  wordform?: HsgWordFormQuestion[];
  writing?: HsgWritingTopic[];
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

  async loadAllExams(): Promise<HsgExamPaper[]> {
    const [g6, g7, g8, g9] = await Promise.all([
      this.loadExamsByGrade(6),
      this.loadExamsByGrade(7),
      this.loadExamsByGrade(8),
      this.loadExamsByGrade(9),
    ]);
    return [...g6, ...g7, ...g8, ...g9];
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
        const isHeading =
          /^(?:PART|SECTION|CHUYÊN ĐỀ|TOPIC|I+\.|[A-E]\.|ĐÁP ÁN|HƯỚNG DẪN|QUY TẮC)/i.test(trimmed) &&
          trimmed.length < 140;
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
  <div class="footer-note">Tài liệu hỗ trợ ôn thi HSG Tiếng Anh THCS (mang tính chất tham khảo) • dekiemtraso.com</div>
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
};
