/**
 * DỊCH VỤ DỮ LIỆU ĐỀ KIỂM TRA 15 PHÚT TIẾNG ANH THCS (GLOBAL SUCCESS 6 - 9)
 * 48 Units × 10 mã đề = 480 mã đề (601-610, 701-710, 801-810, 901-910), rút gọn từ 50 mã ngày 25/12/2026
 * Trích xuất chính xác 100% từ kho đề De_Kiem_Tra_15Phut_TiengAnh_THCS
 * Tác giả: Thầy giáo Đinh Văn Thành (Hotline/Zalo: 0915.213717)
 */

export interface Quiz15mPassage {
  t: string; // passage title
  x: string; // passage text
}

// Tuple compact trong JSON: [num, part, question, [optA, optB, optC], ansIdx, lvl, expIdx, passageIdx]
export type RawQuiz15mQuestionTuple = [
  number,
  1 | 2,
  string,
  [string, string, string],
  0 | 1 | 2,
  'NB' | 'TH' | 'VD' | 'VDC',
  number,
  number
];

export interface RawQuiz15mExam {
  c: string;  // code: "601".."610"
  p1: string; // Part I full header line
  p2: string; // Part II full header line
  qs: RawQuiz15mQuestionTuple[];
}

export interface RawQuiz15mUnitFile {
  g: number;
  u: number;
  title: string;
  sub: string;
  y: string;
  exps: string[];
  passages: Quiz15mPassage[];
  exams: RawQuiz15mExam[];
}

export interface Quiz15mQuestion {
  num: number;
  part: 1 | 2;
  question: string;
  options: [string, string, string];
  correctAnswer: 0 | 1 | 2;
  correctLetter: 'A' | 'B' | 'C';
  level: 'NB' | 'TH' | 'VD' | 'VDC';
  explanation: string;
  passageTitle?: string;
  passageText?: string;
}

export interface Quiz15mExamModel {
  grade: number;
  unitNumber: number;
  unitTitle: string;
  unitSub: string;
  year: string;
  code: string;
  part1Header: string;
  part2Header: string;
  questions: Quiz15mQuestion[];
}

export interface Quiz15mUnitIndexEntry {
  u: number;
  title: string;
  sub: string;
  codes: string[];
  file: string;
}

export interface Quiz15mGradeIndexEntry {
  grade: number;
  label: string;
  codeRange: string;
  units: Quiz15mUnitIndexEntry[];
}

export interface Quiz15mIndex {
  version: string;
  grades: Record<string, Quiz15mGradeIndexEntry>;
}

export interface Quiz15mAttemptRecord {
  grade: number;
  unitNumber: number;
  code: string;
  score: number;
  correctCount: number;
  totalQuestions: number;
  timeSpentSeconds: number;
  mode: 'timed' | 'arena';
  bestStreak: number;
  completedAt: string;
}

const LETTERS: ['A', 'B', 'C'] = ['A', 'B', 'C'];
const ATTEMPTS_STORAGE_KEY = 'gvai_quiz15m_attempts_v1';
const SCHOOL_NAME_STORAGE_KEY = 'gvai_quiz15m_school_name_v1';

let cachedIndex: Quiz15mIndex | null = null;
const cachedUnitFiles: Record<string, RawQuiz15mUnitFile> = {};

export async function loadQuiz15mIndex(): Promise<Quiz15mIndex> {
  if (cachedIndex) return cachedIndex;
  const res = await fetch('/data/quiz15m/index.json?v=10ma');
  if (!res.ok) {
    throw new Error(`Không thể tải danh mục đề 15 phút (HTTP ${res.status})`);
  }
  cachedIndex = await res.json();
  return cachedIndex!;
}

export async function loadQuiz15mUnit(grade: number, unitNumber: number): Promise<RawQuiz15mUnitFile> {
  const key = `g${grade}_u${unitNumber}`;
  if (cachedUnitFiles[key]) return cachedUnitFiles[key];
  const res = await fetch(`/data/quiz15m/${key}.json?v=10ma`);
  if (!res.ok) {
    throw new Error(`Không thể tải dữ liệu Đề 15 phút Lớp ${grade} Unit ${unitNumber} (HTTP ${res.status})`);
  }
  const data: RawQuiz15mUnitFile = await res.json();
  cachedUnitFiles[key] = data;
  return data;
}

export function hydrateQuiz15mExam(unitData: RawQuiz15mUnitFile, rawExam: RawQuiz15mExam): Quiz15mExamModel {
  const questions: Quiz15mQuestion[] = rawExam.qs.map((t) => {
    const [num, part, question, options, correctAnswer, level, expIdx, passageIdx] = t;
    const passage = passageIdx >= 0 ? unitData.passages[passageIdx] : undefined;
    return {
      num,
      part,
      question,
      options,
      correctAnswer,
      correctLetter: LETTERS[correctAnswer] || 'A',
      level,
      explanation: unitData.exps[expIdx] || '',
      passageTitle: passage?.t,
      passageText: passage?.x,
    };
  });

  return {
    grade: unitData.g,
    unitNumber: unitData.u,
    unitTitle: unitData.title,
    unitSub: unitData.sub,
    year: unitData.y || '2026 - 2027',
    code: rawExam.c,
    part1Header: rawExam.p1,
    part2Header: rawExam.p2,
    questions,
  };
}

export function getAllSavedQuiz15mAttempts(): Record<string, Quiz15mAttemptRecord> {
  try {
    const raw = localStorage.getItem(ATTEMPTS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getQuiz15mAttempt(grade: number, unitNumber: number, code: string): Quiz15mAttemptRecord | null {
  const all = getAllSavedQuiz15mAttempts();
  return all[`${grade}_${unitNumber}_${code}`] || null;
}

export function saveQuiz15mAttempt(record: Quiz15mAttemptRecord): void {
  try {
    const all = getAllSavedQuiz15mAttempts();
    const key = `${record.grade}_${record.unitNumber}_${record.code}`;
    const existing = all[key];
    if (!existing || record.score >= existing.score) {
      all[key] = record;
    }
    localStorage.setItem(ATTEMPTS_STORAGE_KEY, JSON.stringify(all));
  } catch {}
}

export function getSavedSchoolName(): string {
  try {
    return localStorage.getItem(SCHOOL_NAME_STORAGE_KEY) || 'TRƯỜNG THCS ........';
  } catch {
    return 'TRƯỜNG THCS ........';
  }
}

export function saveSchoolName(name: string): void {
  try {
    localStorage.setItem(SCHOOL_NAME_STORAGE_KEY, name);
  } catch {}
}
