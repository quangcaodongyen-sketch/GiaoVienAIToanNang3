// Quản lý mã băm câu hỏi duy nhất và lịch sử 30 lần làm gần nhất theo tài khoản học sinh.
// Giúp sinh đề / làm lại không lặp câu đã gặp trong 30 lần gần nhất; nếu ngân hàng không đủ thì ưu tiên câu ít gặp nhất.

const MAX_HISTORY_ATTEMPTS = 30;
const STORAGE_PREFIX = 'gvai_q_hist_v1';

export interface QuestionHistoryState {
  attempts: string[][];
}

export function normalizeQuestionText(raw: string): string {
  return String(raw || '')
    .replace(/\[([^\]]+)\]/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/^\s*(?:Câu|Question)?\s*\d+\s*[.):]\s*/i, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Tạo mã định danh duy nhất từ nội dung câu hỏi (và các phương án nếu thân câu ngắn) */
export function hashQuestionContent(text: string, options?: string[]): string {
  let key = normalizeQuestionText(text);
  if ((!key || key.length < 16) && options && options.length > 0) {
    const cleanOpts = options
      .map(o => normalizeQuestionText(String(o).replace(/^[A-E]\.\s*/i, '')))
      .filter(Boolean)
      .sort();
    key = `${key}||${cleanOpts.join('|')}`;
  }
  // Dual FNV-1a 32-bit hashes for compact collision-resistant ID
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < key.length; i++) {
    const c = key.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `q_${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(4, '0').slice(0, 4)}`;
}

function buildStorageKey(studentId: string | null | undefined, scopeKey: string): string {
  const sid = (studentId || 'guest').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${STORAGE_PREFIX}_${sid}_${scopeKey}`;
}

export function getRecentQuestionHistory(
  studentId: string | null | undefined,
  scopeKey: string,
  maxAttempts = MAX_HISTORY_ATTEMPTS
): string[][] {
  try {
    const raw = localStorage.getItem(buildStorageKey(studentId, scopeKey));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Partial<QuestionHistoryState>;
    if (!Array.isArray(parsed.attempts)) return [];
    return parsed.attempts.slice(0, maxAttempts).filter(Array.isArray);
  } catch {
    return [];
  }
}

export function recordSeenQuestions(
  studentId: string | null | undefined,
  scopeKey: string,
  questionKeys: string[],
  maxAttempts = MAX_HISTORY_ATTEMPTS
): void {
  const uniqueKeys = Array.from(new Set(questionKeys.filter(Boolean)));
  if (uniqueKeys.length === 0) return;
  try {
    const prev = getRecentQuestionHistory(studentId, scopeKey, maxAttempts);
    const next: QuestionHistoryState = {
      attempts: [uniqueKeys, ...prev].slice(0, maxAttempts),
    };
    localStorage.setItem(buildStorageKey(studentId, scopeKey), JSON.stringify(next));
  } catch {
    /* bỏ qua khi đầy bộ nhớ */
  }
}

function shuffleArr<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Chọn câu hỏi không lặp trong `maxAttempts` (mặc định 30) lần gần nhất.
 * Nếu số câu chưa gặp < count thì phần thiếu sẽ ưu tiên câu ít gặp nhất (và gặp lâu nhất).
 */
export function selectNonRepeatingQuestions<T>(
  studentId: string | null | undefined,
  scopeKey: string,
  pool: T[],
  count: number,
  getKey: (item: T) => string,
  maxAttempts = MAX_HISTORY_ATTEMPTS
): { items: T[]; freshCount: number; reusedCount: number } {
  if (pool.length === 0 || count <= 0) {
    return { items: [], freshCount: 0, reusedCount: 0 };
  }

  const history = getRecentQuestionHistory(studentId, scopeKey, maxAttempts);
  const freq = new Map<string, number>();
  const mostRecentIdx = new Map<string, number>();

  history.forEach((attemptKeys, attemptIdx) => {
    for (const k of attemptKeys) {
      freq.set(k, (freq.get(k) || 0) + 1);
      if (!mostRecentIdx.has(k)) {
        mostRecentIdx.set(k, attemptIdx); // nhỏ hơn = mới gặp gần đây hơn
      }
    }
  });

  // Deduplicate input pool by key while preserving first occurrence
  const uniquePool: { item: T; key: string; freq: number; lastIdx: number }[] = [];
  const seenInPool = new Set<string>();
  for (const item of pool) {
    const k = getKey(item);
    if (seenInPool.has(k)) continue;
    seenInPool.add(k);
    uniquePool.push({
      item,
      key: k,
      freq: freq.get(k) || 0,
      lastIdx: mostRecentIdx.get(k) ?? maxAttempts + 1,
    });
  }

  const unseen = shuffleArr(uniquePool.filter(x => x.freq === 0));
  const seen = shuffleArr(uniquePool.filter(x => x.freq > 0)).sort((a, b) => {
    if (a.freq !== b.freq) return a.freq - b.freq; // ít gặp nhất trước
    return b.lastIdx - a.lastIdx; // gặp lâu nhất trước
  });

  const ordered = [...unseen, ...seen].slice(0, Math.min(count, uniquePool.length));
  const freshCount = ordered.filter(x => x.freq === 0).length;
  return {
    items: ordered.map(x => x.item),
    freshCount,
    reusedCount: ordered.length - freshCount,
  };
}

/** Chọn mã đề có ít câu trùng nhất với 30 lần làm gần đây của học sinh */
export function pickLeastSeenCode<T>(
  studentId: string | null | undefined,
  scopeKey: string,
  candidates: { code: string; keys: string[]; data: T }[],
  maxAttempts = MAX_HISTORY_ATTEMPTS
): { code: string; overlapCount: number; data: T } | null {
  if (candidates.length === 0) return null;
  const history = getRecentQuestionHistory(studentId, scopeKey, maxAttempts);
  const freq = new Map<string, number>();
  history.forEach(attemptKeys => {
    for (const k of attemptKeys) freq.set(k, (freq.get(k) || 0) + 1);
  });

  const scored = shuffleArr(candidates).map(c => ({
    ...c,
    overlapCount: c.keys.reduce((acc, k) => acc + (freq.get(k) ? 1 : 0), 0),
    totalHits: c.keys.reduce((acc, k) => acc + (freq.get(k) || 0), 0),
  }));
  scored.sort((a, b) => a.overlapCount - b.overlapCount || a.totalHits - b.totalHits);
  return { code: scored[0].code, overlapCount: scored[0].overlapCount, data: scored[0].data };
}
