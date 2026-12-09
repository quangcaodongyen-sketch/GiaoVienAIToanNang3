// ============================================================================
// Dịch vụ Kho Ngân Hàng Ôn Thi HSG Tiếng Anh THCS (Lớp 6, 7, 8, 9)
// Chuẩn hóa đề thi đầy đủ 5 phần, mã đề ngắn gọn, tên file dễ hiểu,
// và xuất Word 1 mẫu chung chuẩn định dạng A4 (Đáp án + Giải thích + Ma trận + Đặc tả)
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
  examCode?: string;
  grade: number;
  title: string;
  sourcePath?: string;
  timeMinutes: number;
  totalInteractive: number;
  hasAnswerKey?: boolean;
  description: string;
  questions: HsgExamQuestion[];
  wordFormQuestions?: HsgWordFormQuestion[];
  writingTopic?: HsgWritingTopic;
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

export interface HsgStructuredTheorySection {
  heading: string;
  formulas: string[];
  rules: string[];
  examples: string[];
  notes: string[];
}

export interface HsgExamBlueprintSpec {
  id: 'standard_60' | 'district_75' | 'province_95' | 'quick_40';
  label: string;
  shortDesc: string;
  timeMinutes: number;
  phoneticsCount: number;
  lexicoCount: number;
  skillsCount: number;
  wfCount: number;
  includeWriting: boolean;
  recommendedGrades: number[];
}

export const HSG_EXAM_BLUEPRINTS: HsgExamBlueprintSpec[] = [
  {
    id: 'standard_60',
    label: 'Đề Chuẩn HSG 60 Câu + Luận (120p)',
    shortDesc: '5 Ngữ âm + 30 Ngữ pháp-Từ vựng + 15 Kỹ năng câu & đọc + 10 Word Form + 1 Viết luận',
    timeMinutes: 120,
    phoneticsCount: 5,
    lexicoCount: 30,
    skillsCount: 15,
    wfCount: 10,
    includeWriting: true,
    recommendedGrades: [8, 9],
  },
  {
    id: 'district_75',
    label: 'Đề HSG Cấp Huyện 75 Câu + Luận (120p)',
    shortDesc: '5 Ngữ âm + 35 Ngữ pháp-Từ vựng + 20 Kỹ năng câu & đọc + 15 Word Form + 1 Viết luận',
    timeMinutes: 120,
    phoneticsCount: 5,
    lexicoCount: 35,
    skillsCount: 20,
    wfCount: 15,
    includeWriting: true,
    recommendedGrades: [8, 9],
  },
  {
    id: 'province_95',
    label: 'Đề HSG Cấp Tỉnh / Chuyên 100 Câu + Luận (150p)',
    shortDesc: '10 Ngữ âm + 45 Ngữ pháp-Từ vựng + 25 Kỹ năng câu & đọc + 20 Word Form + 1 Viết luận',
    timeMinutes: 150,
    phoneticsCount: 10,
    lexicoCount: 45,
    skillsCount: 25,
    wfCount: 20,
    includeWriting: true,
    recommendedGrades: [8, 9],
  },
  {
    id: 'quick_40',
    label: 'Đề Luyện Nhanh 40 Câu + Luận (90p)',
    shortDesc: '5 Ngữ âm + 20 Ngữ pháp-Từ vựng + 5 Kỹ năng + 10 Word Form + 1 Viết luận',
    timeMinutes: 90,
    phoneticsCount: 5,
    lexicoCount: 20,
    skillsCount: 5,
    wfCount: 10,
    includeWriting: true,
    recommendedGrades: [6, 7, 8, 9],
  },
];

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

function escapeHtml(s: string): string {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function toCleanAsciiSlug(input: string, maxLen = 42): string {
  const noAccent = String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    // Bỏ mã hex dài hoặc chuỗi ID nội bộ
    .replace(/\b(?:exam|pack|hsg)-[a-f0-9]{6,}\b/gi, '')
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!noAccent) return 'Tai_Lieu_HSG';
  if (noAccent.length <= maxLen) return noAccent;
  const cut = noAccent.slice(0, maxLen);
  const lastSep = cut.lastIndexOf('_');
  return (lastSep > 12 ? cut.slice(0, lastSep) : cut).replace(/_+$/g, '') || 'Tai_Lieu_HSG';
}

function pad2(n: number): string {
  return String(Math.max(1, n)).padStart(2, '0');
}

function extractCleanSourceTag(rawTitle: string): string {
  const t = String(rawTitle || '').toLowerCase();
  if (t.includes('bắc ninh') || t.includes('bac ninh')) return 'Tỉnh Bắc Ninh';
  if (t.includes('hà nội') || t.includes('ha noi')) return 'TP Hà Nội';
  if (t.includes('nghệ an') || t.includes('nghe an')) return 'Tỉnh Nghệ An';
  if (t.includes('thanh hóa') || t.includes('thanh hoa')) return 'Tỉnh Thanh Hóa';
  if (t.includes('hải dương') || t.includes('hai duong')) return 'Tỉnh Hải Dương';
  if (t.includes('vĩnh phúc') || t.includes('vinh phuc')) return 'Tỉnh Vĩnh Phúc';
  if (t.includes('nam định') || t.includes('nam dinh')) return 'Tỉnh Nam Định';
  if (t.includes('quảng ninh') || t.includes('quang ninh')) return 'Tỉnh Quảng Ninh';
  if (t.includes('global success')) return 'Global Success';
  if (t.includes('cấp tỉnh') || t.includes('cap tinh')) return 'Cấp Tỉnh';
  if (t.includes('cấp huyện') || t.includes('cap huyen')) return 'Cấp Huyện';
  return '';
}

function isWrongGradeOrFragmentExam(raw: HsgExamPaper, targetGrade: number): boolean {
  const titleLower = (raw.title || '').toLowerCase();
  const hasQuestions = Array.isArray(raw.questions) && raw.questions.length > 0;
  const fullLen = (raw.examFullText || '').trim().length;

  // Loại bỏ file chỉ là đáp án lẻ, tapescript, đề thi giữa kỳ không phải HSG
  if (
    /^\s*(?:dap[\s_-]*an|đáp án|answer key|tapescript|phiếu trả lời|phieu lam bai)/i.test(raw.title || '') ||
    titleLower.includes('tapescript') ||
    titleLower.includes('de_cuong_on_tap') ||
    titleLower.includes('đề cương')
  ) {
    return true;
  }
  if (!hasQuestions && fullLen < 1200) return true;

  // Kiểm tra đề ghi nhầm khối lớp khác trong cùng tệp
  const explicitGrades: number[] = [];
  if (/^\s*anh\s*([6-9])\b/i.test(titleLower)) {
    const firstG = Number(titleLower.match(/^\s*anh\s*([6-9])\b/i)?.[1]);
    if (firstG && firstG !== targetGrade) return true;
  }
  for (const g of [6, 7, 8, 9]) {
    const regex = new RegExp(`(?:anh|lớp|lop|tiếng anh|tieng anh|ta|hsg|k)\\s*[-_]?\\s*${g}(?!\\d)`, 'i');
    if (regex.test(titleLower)) explicitGrades.push(g);
  }
  if (explicitGrades.length > 0 && !explicitGrades.includes(targetGrade)) {
    return true;
  }
  return false;
}

function classifyMcqPart(topic: string, partHint?: string): 'PHONETICS' | 'LEXICO' | 'SKILLS' {
  const combined = `${topic || ''} ${partHint || ''}`.toLowerCase();
  if (combined.includes('ngữ âm') || combined.includes('phonetic') || combined.includes('stress')) {
    return 'PHONETICS';
  }
  if (
    combined.includes('đọc') ||
    combined.includes('reading') ||
    combined.includes('phân từ') ||
    combined.includes('mệnh đề') ||
    combined.includes('liên từ') ||
    combined.includes('đảo ngữ') ||
    combined.includes('giao tiếp')
  ) {
    return 'SKILLS';
  }
  return 'LEXICO';
}

function normalizeQuestionAnswer(ans: string): string {
  const clean = String(ans || '').trim().toUpperCase().slice(0, 1);
  return ['A', 'B', 'C', 'D'].includes(clean) ? clean : 'A';
}

function deterministicPick<T>(pool: T[], count: number, seed: number, isDuplicate?: (item: T) => boolean): T[] {
  if (pool.length === 0 || count <= 0) return [];
  const picked: T[] = [];
  const usedIdx = new Set<number>();
  const len = pool.length;
  const step = len > 7 ? (len % 7 === 0 ? 5 : 7) : 1;
  let cursor = Math.abs(seed * 13 + 7) % len;
  let attempts = 0;

  while (picked.length < count && attempts < len * 2) {
    if (!usedIdx.has(cursor)) {
      usedIdx.add(cursor);
      const item = pool[cursor];
      if (!isDuplicate || !isDuplicate(item)) {
        picked.push(item);
      }
    }
    cursor = (cursor + step) % len;
    attempts++;
  }
  return picked;
}

function buildUnifiedMatrixAndSpecHtml(params: {
  grade: number;
  examCode: string;
  mcqCount: number;
  wfCount: number;
  hasWriting: boolean;
}): string {
  const { grade, examCode, mcqCount, wfCount, hasWriting } = params;

  const part1Count = Math.min(5, Math.max(0, mcqCount));
  const part3Count = Math.min(15, Math.max(0, Math.floor((mcqCount - part1Count) * 0.34)));
  const part2Count = Math.max(0, mcqCount - part1Count - part3Count);

  const mcqTotalPoints = 10.0;
  const wfPoints = wfCount > 0 ? (hasWriting ? 5.0 : 10.0) : 0;
  const writingPoints = hasWriting ? 5.0 : 0;
  const totalPoints = Number((mcqTotalPoints + wfPoints + writingPoints).toFixed(1));

  const pt1 = Number(((part1Count / Math.max(1, mcqCount)) * mcqTotalPoints).toFixed(1));
  const pt2 = Number(((part2Count / Math.max(1, mcqCount)) * mcqTotalPoints).toFixed(1));
  const pt3 = Number((mcqTotalPoints - pt1 - pt2).toFixed(1));

  // Phân bố 4 mức độ nhận thức theo chuẩn CV 7991 / Đề HSG (NB - TH - VD - VDC)
  const p1NB = Math.ceil(part1Count * 0.6);
  const p1TH = Math.max(0, part1Count - p1NB);

  const p2NB = Math.round(part2Count * 0.35);
  const p2TH = Math.round(part2Count * 0.4);
  const p2VD = Math.max(0, part2Count - p2NB - p2TH);

  const p3TH = Math.round(part3Count * 0.4);
  const p3VD = Math.max(0, part3Count - p3TH);

  const wfVD = Math.ceil(wfCount * 0.6);
  const wfVDC = Math.max(0, wfCount - wfVD);

  const wrVDC = hasWriting ? 1 : 0;

  const totalNB = p1NB + p2NB;
  const totalTH = p1TH + p2TH + p3TH;
  const totalVD = p2VD + p3VD + wfVD;
  const totalVDC = wfVDC + wrVDC;
  const grandTotalTasks = totalNB + totalTH + totalVD + totalVDC;

  const pct = (cnt: number) => `${Math.round((cnt / Math.max(1, grandTotalTasks)) * 100)}%`;

  const thStyle =
    'border:1px solid #000;padding:4pt 5pt;text-align:center;font-weight:bold;background-color:#EEF4FA;font-size:11.5pt;';
  const tdStyle = 'border:1px solid #000;padding:4pt 5pt;font-size:11.5pt;vertical-align:top;';
  const tdCenter = `${tdStyle}text-align:center;`;

  return `
    <br clear="all" style="page-break-before:always" />
    <p style="margin:6pt 0 6pt 0;font-weight:bold;font-size:13pt;text-align:center;text-transform:uppercase;">
      MA TRẬN ĐỀ ÔN THI HỌC SINH GIỎI TIẾNG ANH LỚP ${grade} (${escapeHtml(examCode)})
    </p>
    <p style="margin:0 0 8pt 0;text-align:center;font-size:11.5pt;font-style:italic;">
      Thang điểm ${totalPoints.toFixed(0)} điểm (Quy đổi thang 10) • Phân hóa 4 mức độ theo Công văn 7991/BGDĐT
    </p>
    <table style="width:100%;border-collapse:collapse;margin-bottom:14pt;">
      <thead>
        <tr>
          <th rowspan="2" style="${thStyle}width:6%;">TT</th>
          <th rowspan="2" style="${thStyle}width:28%;">Phần / Kỹ năng kiến thức</th>
          <th colspan="4" style="${thStyle}">Mức độ nhận thức (Số câu)</th>
          <th rowspan="2" style="${thStyle}width:11%;">Tổng câu</th>
          <th rowspan="2" style="${thStyle}width:11%;">Điểm</th>
          <th rowspan="2" style="${thStyle}width:10%;">Tỉ lệ</th>
        </tr>
        <tr>
          <th style="${thStyle}">Nhận biết</th>
          <th style="${thStyle}">Thông hiểu</th>
          <th style="${thStyle}">Vận dụng</th>
          <th style="${thStyle}">VD Cao</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td style="${tdCenter}">1</td>
          <td style="${tdStyle}"><b>Part I. Phonetics</b> (Ngữ âm &amp; Trọng âm)</td>
          <td style="${tdCenter}">${p1NB}</td>
          <td style="${tdCenter}">${p1TH}</td>
          <td style="${tdCenter}">0</td>
          <td style="${tdCenter}">0</td>
          <td style="${tdCenter}"><b>${part1Count}</b></td>
          <td style="${tdCenter}">${pt1.toFixed(1)}</td>
          <td style="${tdCenter}">${Math.round((pt1 / totalPoints) * 100)}%</td>
        </tr>
        <tr>
          <td style="${tdCenter}">2</td>
          <td style="${tdStyle}"><b>Part II. Lexico - Grammar</b> (Ngữ pháp, Từ vựng, Tìm lỗi)</td>
          <td style="${tdCenter}">${p2NB}</td>
          <td style="${tdCenter}">${p2TH}</td>
          <td style="${tdCenter}">${p2VD}</td>
          <td style="${tdCenter}">0</td>
          <td style="${tdCenter}"><b>${part2Count}</b></td>
          <td style="${tdCenter}">${pt2.toFixed(1)}</td>
          <td style="${tdCenter}">${Math.round((pt2 / totalPoints) * 100)}%</td>
        </tr>
        <tr>
          <td style="${tdCenter}">3</td>
          <td style="${tdStyle}"><b>Part III. Sentence Skills &amp; Clauses</b> (Cấu trúc câu, MĐQH, Đảo ngữ)</td>
          <td style="${tdCenter}">0</td>
          <td style="${tdCenter}">${p3TH}</td>
          <td style="${tdCenter}">${p3VD}</td>
          <td style="${tdCenter}">0</td>
          <td style="${tdCenter}"><b>${part3Count}</b></td>
          <td style="${tdCenter}">${pt3.toFixed(1)}</td>
          <td style="${tdCenter}">${Math.round((pt3 / totalPoints) * 100)}%</td>
        </tr>
        ${
          wfCount > 0
            ? `<tr>
          <td style="${tdCenter}">4</td>
          <td style="${tdStyle}"><b>Part IV. Word Formation</b> (Biến đổi từ loại nâng cao)</td>
          <td style="${tdCenter}">0</td>
          <td style="${tdCenter}">0</td>
          <td style="${tdCenter}">${wfVD}</td>
          <td style="${tdCenter}">${wfVDC}</td>
          <td style="${tdCenter}"><b>${wfCount}</b></td>
          <td style="${tdCenter}">${wfPoints.toFixed(1)}</td>
          <td style="${tdCenter}">${Math.round((wfPoints / totalPoints) * 100)}%</td>
        </tr>`
            : ''
        }
        ${
          hasWriting
            ? `<tr>
          <td style="${tdCenter}">${wfCount > 0 ? 5 : 4}</td>
          <td style="${tdStyle}"><b>Part V. Writing Essay</b> (Viết đoạn văn/bài luận HSG)</td>
          <td style="${tdCenter}">0</td>
          <td style="${tdCenter}">0</td>
          <td style="${tdCenter}">0</td>
          <td style="${tdCenter}">1</td>
          <td style="${tdCenter}"><b>1 bài</b></td>
          <td style="${tdCenter}">${writingPoints.toFixed(1)}</td>
          <td style="${tdCenter}">${Math.round((writingPoints / totalPoints) * 100)}%</td>
        </tr>`
            : ''
        }
        <tr style="font-weight:bold;background-color:#F8FAFC;">
          <td colspan="2" style="${tdCenter}"><b>TỔNG CỘNG TOÀN BÀI THI</b></td>
          <td style="${tdCenter}">${totalNB}<br/>(${pct(totalNB)})</td>
          <td style="${tdCenter}">${totalTH}<br/>(${pct(totalTH)})</td>
          <td style="${tdCenter}">${totalVD}<br/>(${pct(totalVD)})</td>
          <td style="${tdCenter}">${totalVDC}<br/>(${pct(totalVDC)})</td>
          <td style="${tdCenter}">${grandTotalTasks}</td>
          <td style="${tdCenter}">${totalPoints.toFixed(1)} đ</td>
          <td style="${tdCenter}">100%</td>
        </tr>
      </tbody>
    </table>

    <p style="margin:10pt 0 6pt 0;font-weight:bold;font-size:13pt;text-align:center;text-transform:uppercase;">
      BẢN ĐẶC TẢ ĐỀ ÔN THI HỌC SINH GIỎI TIẾNG ANH LỚP ${grade} (${escapeHtml(examCode)})
    </p>
    <table style="width:100%;border-collapse:collapse;">
      <thead>
        <tr>
          <th style="${thStyle}width:6%;">TT</th>
          <th style="${thStyle}width:22%;">Chủ đề / Kỹ năng</th>
          <th style="${thStyle}width:15%;">Mức độ</th>
          <th style="${thStyle}width:42%;">Yêu cầu cần đạt theo chuẩn HSG Tiếng Anh Lớp ${grade}</th>
          <th style="${thStyle}width:15%;">Câu hỏi</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td style="${tdCenter}">1</td>
          <td style="${tdStyle}"><b>Phonetics &amp; Stress</b></td>
          <td style="${tdCenter}">Nhận biết / Thông hiểu</td>
          <td style="${tdStyle}">Phân biệt quy tắc phát âm nguyên âm, phụ âm, đuôi -ed/-s và trọng âm từ 2-4 âm tiết.</td>
          <td style="${tdCenter}">Câu 1 – ${part1Count}</td>
        </tr>
        <tr>
          <td style="${tdCenter}">2</td>
          <td style="${tdStyle}"><b>Lexico - Grammar</b></td>
          <td style="${tdCenter}">NB / Thông hiểu / Vận dụng</td>
          <td style="${tdStyle}">Vận dụng chính xác thì động từ, hòa hợp C-V, câu điều kiện, mạo từ, giới từ, cụm động từ, thành ngữ học thuật.</td>
          <td style="${tdCenter}">Câu ${part1Count + 1} – ${part1Count + part2Count}</td>
        </tr>
        <tr>
          <td style="${tdCenter}">3</td>
          <td style="${tdStyle}"><b>Sentence Skills &amp; Clauses</b></td>
          <td style="${tdCenter}">Thông hiểu / Vận dụng</td>
          <td style="${tdStyle}">Sử dụng thành thạo mệnh đề quan hệ, rút gọn phân từ, liên từ, câu đảo ngữ, cấu trúc đồng nghĩa nâng cao.</td>
          <td style="${tdCenter}">Câu ${part1Count + part2Count + 1} – ${mcqCount}</td>
        </tr>
        ${
          wfCount > 0
            ? `<tr>
          <td style="${tdCenter}">4</td>
          <td style="${tdStyle}"><b>Word Formation</b></td>
          <td style="${tdCenter}">Vận dụng / Vận dụng cao</td>
          <td style="${tdStyle}">Phân tích ngữ cảnh câu để biến đổi đúng từ loại (N/V/Adj/Adv), tiền tố phủ định và hậu tố học thuật.</td>
          <td style="${tdCenter}">Phần IV (1 – ${wfCount})</td>
        </tr>`
            : ''
        }
        ${
          hasWriting
            ? `<tr>
          <td style="${tdCenter}">${wfCount > 0 ? 5 : 4}</td>
          <td style="${tdStyle}"><b>Writing Essay</b></td>
          <td style="${tdCenter}">Vận dụng cao</td>
          <td style="${tdStyle}">Viết bài luận 150-180 từ mạch lạc, giàu từ vựng học thuật và cấu trúc ngữ pháp đa dạng theo chủ đề HSG.</td>
          <td style="${tdCenter}">Phần V (1 bài)</td>
        </tr>`
            : ''
        }
        <tr style="font-weight:bold;background-color:#F8FAFC;">
          <td colspan="3" style="${tdCenter}">TỔNG HỢP TOÀN ĐỀ (${escapeHtml(examCode)})</td>
          <td style="${tdStyle}">Đảm bảo đủ các kỹ năng trọng tâm kỳ thi HSG Tiếng Anh Lớp ${grade}, thang ${totalPoints.toFixed(0)}đ (quy đổi thang 10).</td>
          <td style="${tdCenter}">${mcqCount + wfCount}${hasWriting ? ' câu + 1 bài luận' : ' câu'}</td>
        </tr>
      </tbody>
    </table>
  `;
}

function buildSingleExamInnerHtml(params: {
  exam: HsgExamPaper;
  mcqPool?: HsgMcqQuestion[];
  wfPool?: HsgWordFormQuestion[];
  writingPool?: HsgWritingTopic[];
  exportMode: 'combined' | 'exam_only' | 'key_only';
  includePageBreakBefore?: boolean;
}): string {
  const { exam, exportMode, includePageBreakBefore } = params;
  const grade = exam.grade || 8;
  const examCode = exam.examCode || `HSG-L${grade}-01`;
  const timeMinutes = exam.timeMinutes || (grade >= 8 ? 120 : 90);
  const mcqs = exam.questions || [];
  const wfs = exam.wordFormQuestions || [];
  const wr = exam.writingTopic || null;

  const part1End = Math.min(5, mcqs.length);
  const part3Count = Math.min(15, Math.max(0, Math.floor((mcqs.length - part1End) * 0.34)));
  const part2End = mcqs.length - part3Count;

  const part1 = mcqs.slice(0, part1End);
  const part2 = mcqs.slice(part1End, part2End);
  const part3 = mcqs.slice(part2End);

  const renderMcqQuestion = (q: HsgExamQuestion, num: number) => {
    const opts = q.options || [];
    const totalLen = opts.join(' ').length;
    let optsHtml = '';
    if (totalLen <= 68 && opts.length === 4) {
      optsHtml = `<p style="margin:2pt 0 5pt 16pt;font-size:13pt;">${opts
        .map(o => `<span style="display:inline-block;margin-right:18pt;">${escapeHtml(o)}</span>`)
        .join('')}</p>`;
    } else if (opts.length === 4) {
      optsHtml = `
        <table style="width:96%;margin:2pt 0 5pt 16pt;border-collapse:collapse;">
          <tr>
            <td style="width:50%;padding:1pt 6pt 1pt 0;font-size:13pt;vertical-align:top;">${escapeHtml(opts[0] || '')}</td>
            <td style="width:50%;padding:1pt 0;font-size:13pt;vertical-align:top;">${escapeHtml(opts[1] || '')}</td>
          </tr>
          <tr>
            <td style="width:50%;padding:1pt 6pt 1pt 0;font-size:13pt;vertical-align:top;">${escapeHtml(opts[2] || '')}</td>
            <td style="width:50%;padding:1pt 0;font-size:13pt;vertical-align:top;">${escapeHtml(opts[3] || '')}</td>
          </tr>
        </table>`;
    } else {
      optsHtml = opts.map(o => `<p style="margin:1pt 0 1pt 16pt;font-size:13pt;">${escapeHtml(o)}</p>`).join('');
    }
    return `
      <p style="margin:5pt 0 2pt 0;font-size:13pt;line-height:1.35;">
        <b>Question ${num}:</b> ${escapeHtml(q.q)}
      </p>
      ${optsHtml}
    `;
  };

  let examHtml = '';
  if (exportMode !== 'key_only') {
    examHtml = `
      ${includePageBreakBefore ? '<br clear="all" style="page-break-before:always" />' : ''}
      <table style="width:100%;border-collapse:collapse;margin-bottom:8pt;">
        <tr>
          <td style="width:45%;text-align:center;vertical-align:top;font-size:12pt;">
            <div style="text-transform:uppercase;">UBND XÃ .....................................</div>
            <div style="font-weight:bold;text-transform:uppercase;text-decoration:underline;">TRƯỜNG THCS ...............................</div>
            <div style="margin-top:4pt;font-weight:bold;">Mã đề: ${escapeHtml(examCode)}</div>
          </td>
          <td style="width:55%;text-align:center;vertical-align:top;font-size:12pt;">
            <div style="font-weight:bold;text-transform:uppercase;">ĐỀ ÔN THI HỌC SINH GIỎI CẤP THCS</div>
            <div style="font-weight:bold;">NĂM HỌC 2026 - 2027</div>
            <div style="font-weight:bold;">Môn thi: TIẾNG ANH — LỚP ${grade}</div>
            <div style="font-style:italic;">Thời gian làm bài: ${timeMinutes} phút (không kể thời gian phát đề)</div>
          </td>
        </tr>
      </table>

      <table style="width:100%;border-collapse:collapse;margin-bottom:12pt;">
        <tr>
          <td style="border:1px solid #000;padding:5pt 8pt;width:52%;font-size:12pt;">Họ và tên học sinh: ....................................................</td>
          <td style="border:1px solid #000;padding:5pt 8pt;width:24%;font-size:12pt;">Lớp: ....................</td>
          <td style="border:1px solid #000;padding:5pt 8pt;width:24%;font-size:12pt;">SBD: ...................</td>
        </tr>
        <tr>
          <td style="border:1px solid #000;padding:5pt 8pt;font-size:12pt;"><b>Điểm (thang 20):</b> ................ / 20</td>
          <td colspan="2" style="border:1px solid #000;padding:5pt 8pt;font-size:12pt;"><b>Điểm quy đổi thang 10:</b> ................ / 10 &nbsp;|&nbsp; Giám khảo: ......................</td>
        </tr>
      </table>

      <p style="margin:0 0 8pt 0;font-weight:bold;text-align:center;font-size:13pt;text-transform:uppercase;">
        ${escapeHtml(exam.title)}
      </p>

      ${
        part1.length > 0
          ? `<p style="margin:10pt 0 4pt 0;font-weight:bold;font-size:13pt;">PART I. PHONETICS &amp; STRESS (${part1.length} câu × 0,2 điểm = ${(
              (part1.length / Math.max(1, mcqs.length)) *
              10
            ).toFixed(1)} điểm)</p>
             <p style="margin:0 0 4pt 0;font-style:italic;font-size:12.5pt;">Choose the word (A, B, C or D) whose underlined part or stress pattern differs from the others.</p>
             ${part1.map((q, idx) => renderMcqQuestion(q, idx + 1)).join('')}`
          : ''
      }

      ${
        part2.length > 0
          ? `<p style="margin:12pt 0 4pt 0;font-weight:bold;font-size:13pt;">PART II. LEXICO - GRAMMAR (${part2.length} câu × 0,2 điểm = ${(
              (part2.length / Math.max(1, mcqs.length)) *
              10
            ).toFixed(1)} điểm)</p>
             <p style="margin:0 0 4pt 0;font-style:italic;font-size:12.5pt;">Choose the best option (A, B, C or D) to complete each of the following sentences.</p>
             ${part2.map((q, idx) => renderMcqQuestion(q, part1.length + idx + 1)).join('')}`
          : ''
      }

      ${
        part3.length > 0
          ? `<p style="margin:12pt 0 4pt 0;font-weight:bold;font-size:13pt;">PART III. SENTENCE SKILLS, CLAUSES &amp; STRUCTURES (${part3.length} câu × 0,2 điểm = ${(
              10 -
              Number(((part1.length / Math.max(1, mcqs.length)) * 10).toFixed(1)) -
              Number(((part2.length / Math.max(1, mcqs.length)) * 10).toFixed(1))
            ).toFixed(1)} điểm)</p>
             <p style="margin:0 0 4pt 0;font-style:italic;font-size:12.5pt;">Choose the best answer A, B, C or D to complete or transform the sentence accurately.</p>
             ${part3.map((q, idx) => renderMcqQuestion(q, part1.length + part2.length + idx + 1)).join('')}`
          : ''
      }

      ${
        wfs.length > 0
          ? `<p style="margin:12pt 0 4pt 0;font-weight:bold;font-size:13pt;">PART IV. WORD FORMATION (${wfs.length} câu × 0,5 điểm = ${
              wr ? '5,0' : '10,0'
            } điểm)</p>
             <p style="margin:0 0 4pt 0;font-style:italic;font-size:12.5pt;">Give the correct form of the word in brackets to complete each sentence.</p>
             ${wfs
               .map(
                 (w, idx) =>
                   `<p style="margin:4pt 0;font-size:13pt;"><b>Question ${idx + 1}:</b> ${escapeHtml(w.q)}${
                     w.q.includes(w.root) ? '' : ` <b>(${escapeHtml(w.root)})</b>`
                   }</p>`
               )
               .join('')}`
          : ''
      }

      ${
        wr
          ? `<p style="margin:12pt 0 4pt 0;font-weight:bold;font-size:13pt;">PART V. WRITING ESSAY (5,0 điểm)</p>
             <p style="margin:0 0 4pt 0;font-style:italic;font-size:12.5pt;">Write a paragraph / essay of about 150 – 180 words on the following topic:</p>
             <p style="margin:4pt 0 8pt 0;font-weight:bold;font-size:13pt;">Topic: ${escapeHtml(wr.title)}</p>
             <p style="margin:0 0 10pt 0;font-size:13pt;">${escapeHtml(wr.prompt)}</p>
             <p style="margin:6pt 0;color:#64748b;">...........................................................................................................................................</p>
             <p style="margin:6pt 0;color:#64748b;">...........................................................................................................................................</p>
             <p style="margin:6pt 0;color:#64748b;">...........................................................................................................................................</p>`
          : ''
      }

      <p style="margin:14pt 0 6pt 0;text-align:center;font-weight:bold;font-size:13pt;">--- HẾT ĐỀ THI (${escapeHtml(examCode)}) ---</p>
    `;
  }

  let keyAndMatrixHtml = '';
  if (exportMode !== 'exam_only') {
    const needBreak = exportMode === 'combined' || includePageBreakBefore;
    // Bảng đáp án nhanh 5 cột
    const cols = 5;
    const rows = Math.ceil(mcqs.length / cols);
    let quickGridRows = '';
    for (let r = 0; r < rows; r++) {
      let cells = '';
      for (let c = 0; c < cols; c++) {
        const idx = r + c * rows;
        if (idx < mcqs.length) {
          cells += `<td style="border:1px solid #000;padding:3pt 5pt;text-align:center;font-size:12pt;">Câu ${idx + 1}: <span style="color:#FF0000;">${escapeHtml(
            mcqs[idx].answer
          )}</span></td>`;
        } else {
          cells += `<td style="border:1px solid #000;padding:3pt 5pt;"></td>`;
        }
      }
      quickGridRows += `<tr>${cells}</tr>`;
    }

    const detailedMcqExplanations = mcqs
      .map((q, idx) => {
        const exp = hsgBankService.getConciseExplanation(q);
        return `<p style="margin:3pt 0;font-size:12.5pt;line-height:1.35;"><b>Câu ${idx + 1}:</b> Đáp án <span style="color:#FF0000;">${escapeHtml(
          q.answer
        )}</span> — ${escapeHtml(exp)}</p>`;
      })
      .join('');

    const wfKeyHtml =
      wfs.length > 0
        ? `<p style="margin:12pt 0 4pt 0;font-weight:bold;font-size:13pt;">PART IV. ĐÁP ÁN WORD FORMATION (${wfs.length} câu × 0,5đ = ${
            wr ? '5,0' : '10,0'
          } điểm)</p>
           ${wfs
             .map(
               (w, idx) =>
                 `<p style="margin:3pt 0;font-size:12.5pt;"><b>Câu ${idx + 1}:</b> <span style="color:#FF0000;">${escapeHtml(
                   w.answer.toUpperCase()
                 )}</span> (Từ gốc: ${escapeHtml(w.root)}) — <i>${escapeHtml(w.fullSentence)}</i></p>`
             )
             .join('')}`
        : '';

    const wrKeyHtml = wr
      ? `<p style="margin:12pt 0 4pt 0;font-weight:bold;font-size:13pt;">PART V. HƯỚNG DẪN CHẤM VIẾT LUẬN &amp; BÀI MẪU THAM KHẢO (5,0 điểm)</p>
         <p style="margin:3pt 0;font-size:12.5pt;">• <b>Tiêu chí chấm:</b> Bố cục &amp; Trả lời đúng trọng tâm (1,5đ); Từ vựng học thuật &amp; Ngữ pháp chính xác (2,5đ); Mạch lạc &amp; Liên kết ý (1,0đ).</p>
         <p style="margin:6pt 0 4pt 0;font-weight:bold;font-size:12.5pt;color:#0f172a;">Bài luận mẫu tham khảo (${escapeHtml(wr.title)}):</p>
         <p style="margin:3pt 0 8pt 0;font-size:12.5pt;line-height:1.4;background:#F8FAFC;border-left:3pt solid #1e3a8a;padding:6pt 10pt;">${escapeHtml(
           wr.sampleEssay
         )}</p>`
      : '';

    const matrixHtml = buildUnifiedMatrixAndSpecHtml({
      grade,
      examCode,
      mcqCount: mcqs.length,
      wfCount: wfs.length,
      hasWriting: Boolean(wr),
    });

    keyAndMatrixHtml = `
      ${needBreak ? '<br clear="all" style="page-break-before:always" />' : ''}
      <p style="margin:4pt 0 4pt 0;font-weight:bold;font-size:14pt;text-align:center;text-transform:uppercase;">
        ĐÁP ÁN, HƯỚNG DẪN CHẤM &amp; GIẢI THÍCH CHI TIẾT
      </p>
      <p style="margin:0 0 10pt 0;text-align:center;font-weight:bold;font-size:12.5pt;">
        ${escapeHtml(exam.title)} (Mã đề: ${escapeHtml(examCode)} • Môn Tiếng Anh Lớp ${grade})
      </p>

      <p style="margin:6pt 0 4pt 0;font-weight:bold;font-size:13pt;">1. BẢNG ĐÁP ÁN NHANH TRẮC NGHIỆM (PART I – III: ${mcqs.length} câu)</p>
      <table style="width:100%;border-collapse:collapse;margin-bottom:10pt;">
        ${quickGridRows}
      </table>

      <p style="margin:10pt 0 4pt 0;font-weight:bold;font-size:13pt;">2. GIẢI THÍCH CHI TIẾT TỪNG CÂU (PART I – III)</p>
      ${detailedMcqExplanations}
      ${wfKeyHtml}
      ${wrKeyHtml}
      ${matrixHtml}
    `;
  }

  return examHtml + keyAndMatrixHtml;
}

function wrapInUnifiedWordA4Document(docTitle: string, innerHtml: string): string {
  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8"/>
<title>${escapeHtml(docTitle)}</title>
<style>
  @page { size: A4; margin: 0.55in 0.6in 0.55in 0.6in; }
  body { font-family: "Times New Roman", serif; font-size: 13pt; color: #000000; line-height: 1.35; }
  p { font-family: "Times New Roman", serif; }
  table { font-family: "Times New Roman", serif; }
  .footer-note { margin-top: 16pt; padding-top: 8pt; border-top: 1pt dashed #64748b; font-size: 11pt; color: #334155; text-align: center; font-style: italic; }
</style>
</head>
<body>
  ${innerHtml}
  <div class="footer-note">(* Lưu ý: Tài liệu hỗ trợ, tham khảo dành cho giáo viên &amp; học sinh trong quá trình giảng dạy và ôn luyện HSG • dekiemtraso.com)</div>
</body>
</html>`;
}

function triggerWordDownload(filename: string, htmlContent: string) {
  const safeName = filename.endsWith('.doc') ? filename : `${filename}.doc`;
  const blob = new Blob(['\ufeff', htmlContent], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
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

  // Tạo tên file Word gọn, rõ ràng, tuyệt đối không chứa mã số ngẫu nhiên
  buildCleanExamFilename(kind: 'TronBo' | 'DeThi' | 'DapAn', grade: number, examCode?: string, seq?: number): string {
    const numStr = seq ? pad2(seq) : (examCode?.match(/(\d+)$/)?.[1] || '01').padStart(2, '0');
    return `${kind}_HSG_Anh_Lop${grade}_De${numStr}.doc`;
  },

  buildCleanPackFilename(kind: 'TronBo' | 'ChuyenDe' | 'DapAn', index: number, title: string): string {
    const slug = toCleanAsciiSlug(title, 36);
    return `${kind}_ChuyenDe_${pad2(index + 1)}_${slug}.doc`;
  },

  buildCleanTheoryFilename(index: number, title: string): string {
    const slug = toCleanAsciiSlug(title, 36);
    return `LyThuyet_CD${pad2(index + 1)}_${slug}_HSG.doc`;
  },

  // Chuẩn hóa danh sách đề HSG theo khối:
  // - Lọc sạch đề nhầm khối / đáp án rời / đề rỗng
  // - Đặt mã đề ngắn gọn (HSG-L6-01, HSG-L8-03...) và tiêu đề thống nhất
  // - Bổ sung đầy đủ 5 phần chuẩn HSG (50 câu Trắc nghiệm + 10 câu Word Form + 1 bài Viết luận)
  standardizeGradeExams(
    grade: number,
    rawExams: HsgExamPaper[],
    mcqPool: HsgMcqQuestion[],
    wfPool: HsgWordFormQuestion[],
    writingPool: HsgWritingTopic[]
  ): HsgExamPaper[] {
    const cleaned = (rawExams || []).filter(ex => !isWrongGradeOrFragmentExam(ex, grade));
    const sourceList = cleaned.length > 0 ? cleaned : rawExams || [];

    const gradeMcq = mcqPool.filter(q => !q.grades || q.grades.includes(grade));
    const usableMcq = gradeMcq.length >= 50 ? gradeMcq : mcqPool;

    const phoneticsPool = usableMcq.filter(q => classifyMcqPart(q.topic) === 'PHONETICS');
    const lexicoPool = usableMcq.filter(q => classifyMcqPart(q.topic) === 'LEXICO');
    const skillsPool = usableMcq.filter(q => classifyMcqPart(q.topic) === 'SKILLS');

    const gradeWf = wfPool.filter(w => !w.grades || w.grades.includes(grade));
    const usableWf = gradeWf.length >= 10 ? gradeWf : wfPool;

    const gradeWr = writingPool.filter(t => !t.grades || t.grades.includes(grade));
    const usableWr = gradeWr.length > 0 ? gradeWr : writingPool;

    return sourceList.map((raw, idx) => {
      const seq = idx + 1;
      const numCode = pad2(seq);
      const examCode = `HSG-L${grade}-${numCode}`;
      const tag = extractCleanSourceTag(raw.title);
      const shortTitle = tag
        ? `Đề Ôn Thi HSG Tiếng Anh Lớp ${grade} — Đề ${numCode} (${tag})`
        : `Đề Ôn Thi HSG Tiếng Anh Lớp ${grade} — Đề ${numCode}`;
      const timeMinutes = raw.timeMinutes && raw.timeMinutes >= 60 ? raw.timeMinutes : grade >= 8 ? 120 : 90;

      // 1. Giữ câu hỏi gốc hợp lệ (có ít nhất 4 lựa chọn)
      const seenQ = new Set<string>();
      const validRawQs: HsgExamQuestion[] = [];
      (raw.questions || []).forEach((q, qi) => {
        const qNorm = (q.q || '').trim().toLowerCase();
        if (qNorm && q.options && q.options.length >= 4 && !seenQ.has(qNorm)) {
          seenQ.add(qNorm);
          validRawQs.push({
            id: `${examCode}-q${qi + 1}`,
            part: q.part || 'LEXICO - GRAMMAR',
            q: q.q.trim(),
            options: q.options,
            answer: normalizeQuestionAnswer(q.answer),
            explanation: q.explanation || '',
          });
        }
      });

      // 2. Bổ sung đủ đúng 50 câu MCQ chuẩn phân bổ 3 phần (5 Phonetics + 30 Lexico + 15 Skills)
      const seed = grade * 100 + seq;
      const fillFrom = (pool: HsgMcqQuestion[], need: number, partLabel: string): HsgExamQuestion[] => {
        const picked = deterministicPick(
          pool,
          need,
          seed + partLabel.length * 17,
          item => seenQ.has((item.q || '').trim().toLowerCase())
        );
        return picked.map((item, pi) => {
          seenQ.add((item.q || '').trim().toLowerCase());
          return {
            id: `${examCode}-${partLabel}-${pi + 1}`,
            part: partLabel,
            q: item.q,
            options: item.options,
            answer: normalizeQuestionAnswer(item.answer),
            explanation: item.explanation || '',
          };
        });
      };

      const targetTotalMcq = 50;
      let mergedMcqs: HsgExamQuestion[] = [...validRawQs];
      if (mergedMcqs.length < targetTotalMcq) {
        const p1Need = Math.max(0, Math.min(5, targetTotalMcq - mergedMcqs.length) - mergedMcqs.filter(q => classifyMcqPart(q.part) === 'PHONETICS').length);
        const p1Extra = fillFrom(phoneticsPool.length >= p1Need ? phoneticsPool : usableMcq, p1Need, 'PART I. PHONETICS');
        mergedMcqs = [...p1Extra, ...mergedMcqs];

        const rem = Math.max(0, targetTotalMcq - mergedMcqs.length);
        const p3Need = Math.min(15, Math.floor(rem * 0.35));
        const p2Need = Math.max(0, rem - p3Need);

        const p2Extra = fillFrom(lexicoPool.length >= p2Need ? lexicoPool : usableMcq, p2Need, 'PART II. LEXICO - GRAMMAR');
        const p3Extra = fillFrom(skillsPool.length >= p3Need ? skillsPool : usableMcq, p3Need, 'PART III. SENTENCE SKILLS');
        mergedMcqs = [...mergedMcqs, ...p2Extra, ...p3Extra];

        if (mergedMcqs.length < targetTotalMcq) {
          const finalExtra = fillFrom(usableMcq, targetTotalMcq - mergedMcqs.length, 'PART II. LEXICO - GRAMMAR');
          mergedMcqs = [...mergedMcqs, ...finalExtra];
        }
      }
      mergedMcqs = mergedMcqs.slice(0, targetTotalMcq).map((q, qi) => ({ ...q, num: qi + 1 }));

      // 3. Bổ sung 10 câu Word Form + 1 bài Writing Topic
      const pickedWf = deterministicPick(usableWf, 10, seed + 31);
      const pickedWr = usableWr.length > 0 ? usableWr[(seq - 1 + grade) % usableWr.length] : undefined;

      // 4. Tạo nội dung Đề đầy đủ & Đáp án giải thích thống nhất chuẩn
      const examLines: string[] = [
        `${examCode} — ${shortTitle}`,
        `Thời gian: ${timeMinutes} phút • Tổng số phần: 5 phần (${mergedMcqs.length} Trắc nghiệm + ${pickedWf.length} Word Form${
          pickedWr ? ' + 1 Bài Viết luận' : ''
        })`,
        '',
        `PART I. PHONETICS & STRESS (Câu 1 – 5)`,
        ...mergedMcqs.slice(0, 5).map((q, i) => `${i + 1}. ${q.q}\n   ${q.options.join('   ')}`),
        '',
        `PART II. LEXICO - GRAMMAR (Câu 6 – 35)`,
        ...mergedMcqs.slice(5, 35).map((q, i) => `${i + 6}. ${q.q}\n   ${q.options.join('   ')}`),
        '',
        `PART III. SENTENCE SKILLS & CLAUSES (Câu 36 – 50)`,
        ...mergedMcqs.slice(35, 50).map((q, i) => `${i + 36}. ${q.q}\n   ${q.options.join('   ')}`),
      ];
      if (pickedWf.length > 0) {
        examLines.push('', `PART IV. WORD FORMATION (10 câu — Cho dạng đúng của từ trong ngoặc)`);
        pickedWf.forEach((w, wi) => {
          examLines.push(`${wi + 1}. ${w.q}${w.q.includes(w.root) ? '' : ` (${w.root})`}`);
        });
      }
      if (pickedWr) {
        examLines.push(
          '',
          `PART V. WRITING ESSAY (Viết đoạn văn / bài luận 150 - 180 từ)`,
          `Topic: ${pickedWr.title}`,
          pickedWr.prompt
        );
      }

      const keyLines: string[] = [
        `ĐÁP ÁN & GIẢI THÍCH CHI TIẾT — ${examCode}`,
        '',
        `1. TRẮC NGHIỆM (PART I – III: 50 câu • 10,0 điểm):`,
        ...mergedMcqs.map((q, i) => `Câu ${i + 1}: ${q.answer} — ${this.getConciseExplanation(q)}`),
      ];
      if (pickedWf.length > 0) {
        keyLines.push('', `2. WORD FORMATION (PART IV: 10 câu • 5,0 điểm):`);
        pickedWf.forEach((w, wi) => {
          keyLines.push(`Câu ${wi + 1}: ${w.answer.toUpperCase()} (Từ gốc: ${w.root}) — ${w.fullSentence}`);
        });
      }
      if (pickedWr) {
        keyLines.push(
          '',
          `3. BÀI LUẬN MẪU THAM KHẢO (PART V • 5,0 điểm — ${pickedWr.title}):`,
          pickedWr.sampleEssay
        );
      }

      return {
        ...raw,
        id: examCode.toLowerCase(),
        examCode,
        grade,
        title: shortTitle,
        timeMinutes,
        totalInteractive: mergedMcqs.length,
        hasAnswerKey: true,
        description: `Đề HSG chuẩn 5 phần (${mergedMcqs.length} TN + ${pickedWf.length} Word Form${
          pickedWr ? ' + Viết luận' : ''
        }) • Đáp án, giải thích, Ma trận & Đặc tả.`,
        questions: mergedMcqs,
        wordFormQuestions: pickedWf,
        writingTopic: pickedWr,
        examFullText: examLines.join('\n'),
        answerKeyText: keyLines.join('\n'),
      };
    });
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

  // Xuất 1 đề thi HSG theo ĐÚNG 1 MẪU CHUNG CHUẨN ĐỊNH DẠNG (có đủ Đề, Đáp án #FF0000, Giải thích, Ma trận, Đặc tả)
  exportStandardHsgExamWord(params: {
    exam: HsgExamPaper;
    exportMode?: 'combined' | 'exam_only' | 'key_only';
    mcqPool?: HsgMcqQuestion[];
    wfPool?: HsgWordFormQuestion[];
    writingPool?: HsgWritingTopic[];
  }) {
    const { exam, exportMode = 'combined', mcqPool, wfPool, writingPool } = params;
    const kindPrefix = exportMode === 'exam_only' ? 'DeThi' : exportMode === 'key_only' ? 'DapAn' : 'TronBo';
    const filename = this.buildCleanExamFilename(kindPrefix, exam.grade || 8, exam.examCode);

    const innerHtml = buildSingleExamInnerHtml({
      exam,
      mcqPool,
      wfPool,
      writingPool,
      exportMode,
      includePageBreakBefore: false,
    });
    const fullHtml = wrapInUnifiedWordA4Document(exam.title, innerHtml);
    triggerWordDownload(filename, fullHtml);
  },

  // Xuất tài liệu chuyên đề / lý thuyết / bài tập Word theo 1 mẫu chung A4 Times New Roman 13pt
  exportWordDocument(filename: string, title: string, subtitle: string, bodyLines: string[]) {
    let inAnswerSection = false;

    const paragraphsHtml = bodyLines
      .map(line => {
        const trimmed = line.trim();
        if (!trimmed) return '';
        if (trimmed === '---PAGEBREAK---') {
          return '<br clear="all" style="page-break-before:always" />';
        }
        if (/^(?:ĐÁP ÁN|HƯỚNG DẪN CHẤM|ANSWER KEY|PHẦN ĐÁP ÁN|PHẦN II)/i.test(trimmed)) {
          inAnswerSection = true;
        }
        const isHeading =
          /^(?:PART|SECTION|CHUYÊN ĐỀ|TOPIC|MÃ ĐỀ|ĐỀ SỐ|I+\.|[A-E]\.|ĐÁP ÁN|HƯỚNG DẪN|QUY TẮC|ANSWER KEY|PHẦN )/i.test(trimmed) &&
          trimmed.length < 150;
        if (isHeading) {
          return `<p style="margin:10pt 0 4pt 0;font-weight:bold;color:#0f172a;font-size:13pt;">${escapeHtml(trimmed)}</p>`;
        }

        if (inAnswerSection) {
          // Highlight chữ cái đáp án bằng màu đỏ #FF0000 không in đậm theo quy chuẩn
          const highlighted = escapeHtml(trimmed).replace(
            /(Đáp án(?:\s+đúng(?:\s+là)?)?:\s*|\bCâu\s+\d+:\s*)([A-D]\b)/i,
            '$1<span style="color:#FF0000;">$2</span>'
          );
          return `<p style="margin:3pt 0;line-height:1.35;font-size:13pt;">${highlighted}</p>`;
        }

        return `<p style="margin:3pt 0;line-height:1.35;font-size:13pt;">${escapeHtml(trimmed)}</p>`;
      })
      .join('\n');

    const headerHtml = `
      <table style="width:100%;border-collapse:collapse;margin-bottom:10pt;">
        <tr>
          <td style="width:45%;text-align:center;vertical-align:top;font-size:11.5pt;">
            <div style="text-transform:uppercase;">UBND XÃ .....................................</div>
            <div style="font-weight:bold;text-transform:uppercase;text-decoration:underline;">TRƯỜNG THCS ...............................</div>
          </td>
          <td style="width:55%;text-align:center;vertical-align:top;font-size:11.5pt;">
            <div style="font-weight:bold;text-transform:uppercase;">TÀI LIỆU BỒI DƯỠNG HỌC SINH GIỎI</div>
            <div style="font-weight:bold;">NĂM HỌC 2026 - 2027 • MÔN TIẾNG ANH THCS</div>
          </td>
        </tr>
      </table>
      <p style="text-align:center;font-size:14.5pt;font-weight:bold;color:#0f172a;margin:4pt 0;text-transform:uppercase;">${escapeHtml(title)}</p>
      <p style="text-align:center;font-size:11.5pt;color:#334155;margin:0 0 12pt 0;border-bottom:1.5pt solid #1e3a8a;padding-bottom:6pt;">${escapeHtml(
        subtitle
      )}</p>
      ${paragraphsHtml}
    `;

    const fullHtml = wrapInUnifiedWordA4Document(title, headerHtml);
    triggerWordDownload(filename, fullHtml);
  },

  // Xưởng biên soạn hàng loạt đề thi HSG chuẩn 1 mẫu (Mã đề ngắn gọn, Tên file sạch đẹp, đủ Đáp án + Giải thích + Ma trận + Đặc tả)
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

    const targetGrade = grade === 0 ? 8 : grade;
    const gradeMcq = grade === 0 ? mcqPool : mcqPool.filter(q => !q.grades || q.grades.includes(grade));
    const usableMcq = gradeMcq.length >= mcqPerExam ? gradeMcq : mcqPool;

    const gradeWf = grade === 0 ? wfPool : wfPool.filter(w => !w.grades || w.grades.includes(grade));
    const usableWf = gradeWf.length >= wfPerExam ? gradeWf : wfPool;

    const gradeWr = grade === 0 ? writingPool : writingPool.filter(t => !t.grades || t.grades.includes(grade));
    const usableWr = gradeWr.length > 0 ? gradeWr : writingPool;

    const totalPerExam = mcqPerExam + wfPerExam;
    const examTime = totalPerExam >= 70 ? 150 : totalPerExam >= 50 ? 120 : 90;

    const variantHtmlBlocks: string[] = [];

    for (let v = 0; v < variantCount; v++) {
      const numCode = pad2(v + 1);
      const examCode = grade === 0 ? `HSG-THCS-M${numCode}` : `HSG-L${grade}-M${numCode}`;
      const pickedMcq = pickShuffled(usableMcq, mcqPerExam).map((q, qi) => ({
        id: `${examCode}-q${qi + 1}`,
        num: qi + 1,
        part: q.topic,
        q: q.q,
        options: q.options,
        answer: normalizeQuestionAnswer(q.answer),
        explanation: q.explanation,
      }));
      const pickedWf = pickShuffled(usableWf, wfPerExam);
      const pickedWr = includeWriting && usableWr.length > 0 ? pickShuffled(usableWr, 1)[0] : undefined;

      const syntheticPaper: HsgExamPaper = {
        id: examCode.toLowerCase(),
        examCode,
        grade: targetGrade,
        title:
          grade === 0
            ? `Đề Ôn Thi HSG Tiếng Anh THCS (Lớp 6 - 9) — Mã đề ${numCode}`
            : `Đề Ôn Thi HSG Tiếng Anh Lớp ${grade} — Mã đề ${numCode}`,
        timeMinutes: examTime,
        totalInteractive: pickedMcq.length,
        hasAnswerKey: true,
        description: `Đề HSG chuẩn ${pickedMcq.length} Trắc nghiệm + ${pickedWf.length} Word Form${pickedWr ? ' + Viết luận' : ''}`,
        questions: pickedMcq,
        wordFormQuestions: pickedWf,
        writingTopic: pickedWr,
      };

      variantHtmlBlocks.push(
        buildSingleExamInnerHtml({
          exam: syntheticPaper,
          exportMode,
          includePageBreakBefore: v > 0,
        })
      );
    }

    const scopeSlug = grade === 0 ? 'THCS' : `Lop${grade}`;
    const countPart = variantCount === 1 ? '1De' : `${variantCount}De`;
    const filename =
      exportMode === 'exam_only'
        ? `Bo_${countPart}_DeThi_HSG_Anh_${scopeSlug}.doc`
        : exportMode === 'key_only'
        ? `Bo_${countPart}_DapAn_HSG_Anh_${scopeSlug}.doc`
        : `TronBo_${countPart}_HSG_Anh_${scopeSlug}.doc`;

    const fullHtml = wrapInUnifiedWordA4Document(
      `Bộ ${variantCount} Đề Ôn Thi HSG Tiếng Anh ${grade === 0 ? 'THCS' : `Lớp ${grade}`}`,
      variantHtmlBlocks.join('\n')
    );
    triggerWordDownload(filename, fullHtml);
  },

  // Sinh đề thi HSG chuẩn mẫu với Mã đề tuần tự duy nhất (không giới hạn số lượng đề)
  createUniqueHsgExamPaper(params: {
    grade: number;
    seqNumber: number;
    blueprintId?: HsgExamBlueprintSpec['id'];
    mcqPool: HsgMcqQuestion[];
    wfPool: HsgWordFormQuestion[];
    writingPool: HsgWritingTopic[];
    customSeed?: number;
  }): HsgExamPaper {
    const {
      grade,
      seqNumber,
      blueprintId = 'standard_60',
      mcqPool,
      wfPool,
      writingPool,
      customSeed,
    } = params;
    const bp = HSG_EXAM_BLUEPRINTS.find(b => b.id === blueprintId) || HSG_EXAM_BLUEPRINTS[0];
    const targetGrade = [6, 7, 8, 9].includes(grade) ? grade : 8;
    const seqStr = pad2(seqNumber);
    const examCode = `HSG-L${targetGrade}-TU${seqStr}`;
    const seed = customSeed ?? (targetGrade * 1009 + seqNumber * 97 + Date.now() % 997);

    const gradeMcq = mcqPool.filter(q => !q.grades || q.grades.includes(targetGrade));
    const usableMcq = gradeMcq.length >= bp.phoneticsCount + bp.lexicoCount + bp.skillsCount ? gradeMcq : mcqPool;

    const phoneticsPool = usableMcq.filter(q => classifyMcqPart(q.topic) === 'PHONETICS');
    const lexicoPool = usableMcq.filter(q => classifyMcqPart(q.topic) === 'LEXICO');
    const skillsPool = usableMcq.filter(q => classifyMcqPart(q.topic) === 'SKILLS');

    const gradeWf = wfPool.filter(w => !w.grades || w.grades.includes(targetGrade));
    const usableWf = gradeWf.length >= bp.wfCount ? gradeWf : wfPool;
    const gradeWr = writingPool.filter(t => !t.grades || t.grades.includes(targetGrade));
    const usableWr = gradeWr.length > 0 ? gradeWr : writingPool;

    const seenQ = new Set<string>();
    const pickPart = (pool: HsgMcqQuestion[], need: number, partLabel: string, offset: number): HsgExamQuestion[] => {
      const source = pool.length >= need ? pool : usableMcq;
      const picked = deterministicPick(source, need, seed + offset, it => seenQ.has((it.q || '').trim().toLowerCase()));
      return picked.map((it, pi) => {
        seenQ.add((it.q || '').trim().toLowerCase());
        return {
          id: `${examCode}-${offset}-${pi + 1}`,
          part: partLabel,
          q: it.q,
          options: it.options,
          answer: normalizeQuestionAnswer(it.answer),
          explanation: it.explanation || '',
        };
      });
    };

    const p1 = pickPart(phoneticsPool, bp.phoneticsCount, 'PART I. PHONETICS & STRESS', 11);
    const p2 = pickPart(lexicoPool, bp.lexicoCount, 'PART II. LEXICO - GRAMMAR', 37);
    const p3 = pickPart(skillsPool, bp.skillsCount, 'PART III. SENTENCE SKILLS & CLAUSES', 73);
    const mergedMcqs = [...p1, ...p2, ...p3].map((q, qi) => ({ ...q, num: qi + 1 }));

    const pickedWf = deterministicPick(usableWf, bp.wfCount, seed + 131);
    const pickedWr =
      bp.includeWriting && usableWr.length > 0
        ? usableWr[(Math.abs(seed) + seqNumber) % usableWr.length]
        : undefined;

    const examLines: string[] = [
      `${examCode} — Đề Thi HSG Tiếng Anh Lớp ${targetGrade} Tự Sinh #${seqStr}`,
      `Thời gian: ${bp.timeMinutes} phút • Cấu trúc: ${bp.shortDesc}`,
      '',
      `PART I. PHONETICS & STRESS (Câu 1 – ${p1.length})`,
      ...p1.map((q, i) => `${i + 1}. ${q.q}\n   ${q.options.join('   ')}`),
      '',
      `PART II. LEXICO - GRAMMAR (Câu ${p1.length + 1} – ${p1.length + p2.length})`,
      ...p2.map((q, i) => `${p1.length + i + 1}. ${q.q}\n   ${q.options.join('   ')}`),
      '',
      `PART III. SENTENCE SKILLS & CLAUSES (Câu ${p1.length + p2.length + 1} – ${mergedMcqs.length})`,
      ...p3.map((q, i) => `${p1.length + p2.length + i + 1}. ${q.q}\n   ${q.options.join('   ')}`),
    ];
    if (pickedWf.length > 0) {
      examLines.push('', `PART IV. WORD FORMATION (${pickedWf.length} câu — Cho dạng đúng của từ trong ngoặc)`);
      pickedWf.forEach((w, wi) => {
        examLines.push(`${wi + 1}. ${w.q}${w.q.includes(w.root) ? '' : ` (${w.root})`}`);
      });
    }
    if (pickedWr) {
      examLines.push(
        '',
        `PART V. WRITING ESSAY (Viết đoạn văn / bài luận 140 - 180 từ)`,
        `Topic: ${pickedWr.title}`,
        pickedWr.prompt
      );
    }

    const keyLines: string[] = [
      `ĐÁP ÁN & GIẢI THÍCH CHI TIẾT — ${examCode}`,
      '',
      `1. TRẮC NGHIỆM (PART I – III: ${mergedMcqs.length} câu):`,
      ...mergedMcqs.map((q, i) => `Câu ${i + 1}: ${q.answer} — ${this.getConciseExplanation(q)}`),
    ];
    if (pickedWf.length > 0) {
      keyLines.push('', `2. WORD FORMATION (PART IV: ${pickedWf.length} câu):`);
      pickedWf.forEach((w, wi) => {
        keyLines.push(`Câu ${wi + 1}: ${w.answer.toUpperCase()} (Từ gốc: ${w.root}) — ${w.fullSentence}`);
      });
    }
    if (pickedWr) {
      keyLines.push('', `3. BÀI LUẬN MẪU THAM KHẢO (PART V — ${pickedWr.title}):`, pickedWr.sampleEssay);
    }

    return {
      id: examCode.toLowerCase(),
      examCode,
      grade: targetGrade,
      title: `Đề Tự Sinh HSG Tiếng Anh Lớp ${targetGrade} — Đề #${seqStr}`,
      timeMinutes: bp.timeMinutes,
      totalInteractive: mergedMcqs.length + pickedWf.length,
      hasAnswerKey: true,
      description: `${mergedMcqs.length} Trắc nghiệm + ${pickedWf.length} Word Form${pickedWr ? ' + 1 Viết luận' : ''} • ${bp.label}`,
      questions: mergedMcqs,
      wordFormQuestions: pickedWf,
      writingTopic: pickedWr,
      examFullText: examLines.join('\n'),
      answerKeyText: keyLines.join('\n'),
    };
  },

  // Phân tách nội dung lý thuyết thô thành các khối khoa học: Công thức đóng khung, Giải thích, Ví dụ, Bẫy HSG
  parseStructuredTheoryTopic(topic: HsgTheoryTopic): HsgStructuredTheorySection[] {
    const rawSegments: string[] = [];
    const pushUniqueLine = (line: string) => {
      const cleaned = line.replace(/\s+/g, ' ').trim();
      if (!cleaned || cleaned.length < 3) return;
      if (rawSegments.length > 0 && rawSegments[rawSegments.length - 1] === cleaned) return;
      if (!rawSegments.includes(cleaned)) {
        rawSegments.push(cleaned);
      }
    };

    const rawText = (topic.fullTheoryText || '').trim();
    if (rawText) {
      rawText.split(/\r?\n/).forEach(l => pushUniqueLine(l));
    }
    (topic.theoryContent || []).forEach(line => pushUniqueLine(line));

    const sections: HsgStructuredTheorySection[] = [];
    let current: HsgStructuredTheorySection = {
      heading: topic.title || 'Kiến thức trọng tâm',
      formulas: [...(topic.keyRules || [])],
      rules: [],
      examples: [],
      notes: [],
    };

    const isHeadingLine = (line: string) =>
      line.length < 110 &&
      !line.includes('|') &&
      /^(?:[IVX]+\.\s|[A-E]\.\s|\d+\.\s+[A-ZÀ-Ỹ]|[❶❷❸❹❺✌★🔹]|CHUYÊN ĐỀ|QUY TẮC|CÁC TRƯỜNG HỢP|POSITIONS|FORMULAS|DEFINITION|TYPES|USES|CÁCH DÙNG|CẤU TRÚC|PHÂN BIỆT)/i.test(
        line
      );

    const isFormulaChunk = (text: string) =>
      /(?:\(\+\)|\(\-\)|\(\?\)|\bS\s*\+\s*|\bV\s*\(|\bV-?ing\b|\bV2\/?ed\b|\bPII\b|\bAux\s*\+|=>|⇨|\bhad\s*\+\s*S|\b(?:am|is|are|was|were|will|would|should|could|have|has|had)\s*\+)/i.test(
        text
      ) && text.length <= 260;

    const isExampleChunk = (text: string) =>
      /^(?:examples?:|ex:|vd:|ví dụ:|- [A-Z][a-z])/i.test(text) ||
      (/^[A-Z][a-z]+(?:\s+[a-zA-Z'’,-]+){2,}[.?!]$/.test(text) && !isFormulaChunk(text));

    const isNoteChunk = (text: string) =>
      /(?:lưu ý|chú ý|ngoại lệ|exception|note:|cẩn thận|tránh nhầm|bẫy|always|usually|often|seldom|never|yesterday|since|for)/i.test(
        text
      );

    rawSegments.forEach(line => {
      if (isHeadingLine(line)) {
        if (
          current.formulas.length > 0 ||
          current.rules.length > 0 ||
          current.examples.length > 0 ||
          current.notes.length > 0
        ) {
          sections.push(current);
          current = { heading: line.replace(/^[✌🔹★]+\s*/, ''), formulas: [], rules: [], examples: [], notes: [] };
        } else {
          current.heading = line.replace(/^[✌🔹★]+\s*/, '');
        }
        return;
      }

      const parts = line.includes('|')
        ? line
            .split('|')
            .map(p => p.trim())
            .filter(Boolean)
        : [line];

      parts.forEach(part => {
        if (part.startsWith('(') && part.endsWith(')') && part.length < 60 && sections.length === 0) return;
        if (isFormulaChunk(part)) {
          if (!current.formulas.includes(part)) current.formulas.push(part);
        } else if (isExampleChunk(part)) {
          const cleanEx = part.replace(/^(?:examples?:|ex:|vd:|ví dụ:)\s*/i, '').trim();
          if (cleanEx && !current.examples.includes(cleanEx)) current.examples.push(cleanEx);
        } else if (isNoteChunk(part)) {
          if (!current.notes.includes(part)) current.notes.push(part);
        } else {
          if (!current.rules.includes(part)) current.rules.push(part);
        }
      });
    });

    if (
      current.formulas.length > 0 ||
      current.rules.length > 0 ||
      current.examples.length > 0 ||
      current.notes.length > 0 ||
      sections.length === 0
    ) {
      sections.push(current);
    }

    return sections;
  },

  // Lấy bộ bài tập bổ sung ngay cuối chuyên đề lý thuyết từ ngân hàng MCQ & Word Form
  getTopicSupplementalPractice(
    topic: HsgTheoryTopic,
    mcqPool: HsgMcqQuestion[],
    wfPool: HsgWordFormQuestion[],
    targetGrade: number = 8
  ): { mcqs: HsgTheorySampleQuestion[]; wordForms: HsgWordFormQuestion[] } {
    const titleWords = (topic.title || '')
      .toLowerCase()
      .replace(/[()&:,-]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length >= 3 && !['trong', 'tiếng', 'anh', 'các', 'vấn', 'đề', 'của', 'và'].includes(w));

    const gradeMcq = [6, 7, 8, 9].includes(targetGrade)
      ? mcqPool.filter(q => !q.grades || q.grades.includes(targetGrade))
      : mcqPool;
    const pool = gradeMcq.length >= 20 ? gradeMcq : mcqPool;

    const scored = pool
      .map(q => {
        const hay = `${q.topic || ''} ${q.q || ''} ${q.explanation || ''}`.toLowerCase();
        let score = 0;
        titleWords.forEach(w => {
          if (hay.includes(w)) score += 3;
        });
        if (topic.category && (q.topic || '').toLowerCase().includes(topic.category.toLowerCase())) {
          score += 1;
        }
        return { q, score };
      })
      .sort((a, b) => b.score - a.score);

    const existingSampleSet = new Set((topic.sampleQuestions || []).map(s => s.q.trim().toLowerCase()));
    const matchedMcqs: HsgTheorySampleQuestion[] = [...(topic.sampleQuestions || [])];

    const seed = (topic.num || topic.title.length || 1) * 31 + targetGrade;
    const bestMatched = scored.filter(x => x.score > 0).map(x => x.q);
    const candidateList = bestMatched.length >= 8 ? bestMatched : [...bestMatched, ...deterministicPick(pool, 12, seed)];

    for (const item of candidateList) {
      if (matchedMcqs.length >= 8) break;
      const qKey = (item.q || '').trim().toLowerCase();
      if (!qKey || existingSampleSet.has(qKey)) continue;
      existingSampleSet.add(qKey);
      matchedMcqs.push({
        q: item.q,
        options: item.options,
        answer: normalizeQuestionAnswer(item.answer),
        explanation: item.explanation || this.getConciseExplanation(item),
      });
    }

    const gradeWf = [6, 7, 8, 9].includes(targetGrade)
      ? wfPool.filter(w => !w.grades || w.grades.includes(targetGrade))
      : wfPool;
    const usableWf = gradeWf.length >= 3 ? gradeWf : wfPool;
    const matchedWf = deterministicPick(usableWf, 3, seed + 17);

    return {
      mcqs: matchedMcqs,
      wordForms: matchedWf,
    };
  },
};
