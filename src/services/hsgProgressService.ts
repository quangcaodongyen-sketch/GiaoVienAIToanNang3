// =========================================================================
// DỊCH VỤ THEO DÕI TIẾN ĐỘ ÔN THI HSG TIẾNG ANH THCS (LỚP 6 - 9)
// Lưu trữ vĩnh viễn + đồng bộ Cloud qua studentGradebookService:
//  - Trạng thái Đã ôn / Chưa ôn từng chuyên đề lý thuyết
//  - Thời gian học tích lũy (giây) của từng chuyên đề cụ thể
//  - Kết quả bài tập bổ sung theo chuyên đề
//  - Số lần làm đề thi + điểm từng lần theo từng Mã Đề cụ thể
//  - Nhật ký thời điểm vào học ("vào học lúc nào") & phiên học
// =========================================================================

export interface HsgTopicProgressRecord {
  topicId: string;
  topicTitle: string;
  category?: string;
  grade: number;
  studied: boolean;
  secondsSpent: number;
  firstStudiedAt: string;
  lastStudiedAt: string;
  exerciseCorrect?: number;
  exerciseTotal?: number;
  exerciseScore10?: number;
  completedAt?: string;
}

export interface HsgExamAttemptDetail {
  score10: number;
  score20: number;
  correct: number;
  total: number;
  timeSpentSeconds: number;
  submittedAt: string;
}

export interface HsgExamProgressRecord {
  examId: string;
  examCode: string;
  title: string;
  grade: number;
  attemptCount: number;
  bestScore10: number;
  lastScore10: number;
  lastCorrect: number;
  total: number;
  lastDoneAt: string;
  attempts: HsgExamAttemptDetail[];
}

export interface StudentActivitySession {
  id: string;
  enteredAt: string;
  lastActiveAt: string;
  durationSeconds: number;
  module: 'hsg_theory' | 'hsg_exam' | 'hsg_practice' | 'hsg_writing' | 'vocab' | 'exam' | 'portal';
  detail: string;
}

export interface HsgStudentSnapshot {
  studentId: string;
  lastEnteredAt: string;
  topics: Record<string, HsgTopicProgressRecord>;
  exams: Record<string, HsgExamProgressRecord>;
  sessions: StudentActivitySession[];
  updatedAt: number;
}

const STORAGE_PREFIX = 'gvai_hsg_progress_v2_';

function normalizeCodeKey(codeOrId: string): string {
  return (codeOrId || '').trim().toLowerCase();
}

export function formatDurationCompact(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds || 0));
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  if (mins < 60) return rem > 0 ? `${mins}p ${rem}s` : `${mins} phút`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hrs}g ${remMins}p` : `${hrs} giờ`;
}

export function formatTimerClock(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds || 0));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const hsgProgressService = {
  getStorageKey(studentId?: string | null): string {
    return `${STORAGE_PREFIX}${studentId || 'guest'}`;
  },

  loadSnapshot(studentId?: string | null): HsgStudentSnapshot {
    const id = studentId || 'guest';
    const fallback: HsgStudentSnapshot = {
      studentId: id,
      lastEnteredAt: new Date().toISOString(),
      topics: {},
      exams: {},
      sessions: [],
      updatedAt: Date.now(),
    };
    try {
      const raw = localStorage.getItem(this.getStorageKey(id));
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        studentId: id,
        lastEnteredAt: parsed.lastEnteredAt || fallback.lastEnteredAt,
        topics: parsed.topics && typeof parsed.topics === 'object' ? parsed.topics : {},
        exams: parsed.exams && typeof parsed.exams === 'object' ? parsed.exams : {},
        sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
        updatedAt: Number(parsed.updatedAt || Date.now()),
      };
    } catch {
      return fallback;
    }
  },

  saveSnapshot(snapshot: HsgStudentSnapshot): void {
    try {
      snapshot.updatedAt = Date.now();
      localStorage.setItem(this.getStorageKey(snapshot.studentId), JSON.stringify(snapshot));
      window.dispatchEvent(new CustomEvent('gvai_hsg_progress_updated', { detail: { studentId: snapshot.studentId } }));
    } catch {}
  },

  mergeSnapshots(base: HsgStudentSnapshot, incoming?: Partial<HsgStudentSnapshot> | null): HsgStudentSnapshot {
    if (!incoming) return base;
    const mergedTopics: Record<string, HsgTopicProgressRecord> = { ...base.topics };
    if (incoming.topics) {
      Object.entries(incoming.topics).forEach(([k, v]) => {
        if (!v) return;
        const cur = mergedTopics[k];
        if (!cur) {
          mergedTopics[k] = { ...v };
        } else {
          mergedTopics[k] = {
            ...cur,
            ...v,
            studied: Boolean(cur.studied || v.studied),
            secondsSpent: Math.max(cur.secondsSpent || 0, v.secondsSpent || 0),
            firstStudiedAt:
              cur.firstStudiedAt && v.firstStudiedAt
                ? cur.firstStudiedAt < v.firstStudiedAt
                  ? cur.firstStudiedAt
                  : v.firstStudiedAt
                : cur.firstStudiedAt || v.firstStudiedAt,
            lastStudiedAt:
              cur.lastStudiedAt && v.lastStudiedAt
                ? cur.lastStudiedAt > v.lastStudiedAt
                  ? cur.lastStudiedAt
                  : v.lastStudiedAt
                : cur.lastStudiedAt || v.lastStudiedAt,
            exerciseScore10:
              cur.exerciseScore10 !== undefined || v.exerciseScore10 !== undefined
                ? Math.max(cur.exerciseScore10 || 0, v.exerciseScore10 || 0)
                : undefined,
          };
        }
      });
    }

    const mergedExams: Record<string, HsgExamProgressRecord> = { ...base.exams };
    if (incoming.exams) {
      Object.entries(incoming.exams).forEach(([k, v]) => {
        if (!v) return;
        const cur = mergedExams[k];
        if (!cur) {
          mergedExams[k] = { ...v };
        } else {
          const seenAt = new Set((cur.attempts || []).map(a => a.submittedAt));
          const combinedAttempts = [...(cur.attempts || [])];
          (v.attempts || []).forEach(a => {
            if (a && !seenAt.has(a.submittedAt)) {
              combinedAttempts.push(a);
              seenAt.add(a.submittedAt);
            }
          });
          combinedAttempts.sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : -1));
          const attemptCount = Math.max(cur.attemptCount || 0, v.attemptCount || 0, combinedAttempts.length);
          mergedExams[k] = {
            ...cur,
            ...v,
            attemptCount,
            bestScore10: Math.max(cur.bestScore10 || 0, v.bestScore10 || 0),
            attempts: combinedAttempts.slice(0, 30),
          };
        }
      });
    }

    const sessionMap = new Map<string, StudentActivitySession>();
    [...(base.sessions || []), ...(incoming.sessions || [])].forEach(sess => {
      if (!sess?.id) return;
      const prev = sessionMap.get(sess.id);
      if (!prev || (sess.durationSeconds || 0) >= (prev.durationSeconds || 0)) {
        sessionMap.set(sess.id, sess);
      }
    });
    const mergedSessions = Array.from(sessionMap.values())
      .sort((a, b) => (a.enteredAt < b.enteredAt ? 1 : -1))
      .slice(0, 80);

    const lastEnteredAt =
      base.lastEnteredAt && incoming.lastEnteredAt
        ? base.lastEnteredAt > incoming.lastEnteredAt
          ? base.lastEnteredAt
          : incoming.lastEnteredAt
        : base.lastEnteredAt || incoming.lastEnteredAt || new Date().toISOString();

    return {
      studentId: base.studentId,
      lastEnteredAt,
      topics: mergedTopics,
      exams: mergedExams,
      sessions: mergedSessions,
      updatedAt: Date.now(),
    };
  },

  recordEntrySession(params: {
    studentId?: string | null;
    module: StudentActivitySession['module'];
    detail: string;
    sessionId?: string;
    durationDeltaSeconds?: number;
  }): HsgStudentSnapshot {
    const snap = this.loadSnapshot(params.studentId);
    const nowIso = new Date().toISOString();
    snap.lastEnteredAt = nowIso;
    const sid = params.sessionId || `sess-${params.module}-${Date.now().toString(36)}`;
    const idx = snap.sessions.findIndex(s => s.id === sid);
    if (idx >= 0) {
      snap.sessions[idx] = {
        ...snap.sessions[idx],
        lastActiveAt: nowIso,
        durationSeconds: (snap.sessions[idx].durationSeconds || 0) + Math.max(0, params.durationDeltaSeconds || 0),
        detail: params.detail || snap.sessions[idx].detail,
      };
    } else {
      snap.sessions.unshift({
        id: sid,
        enteredAt: nowIso,
        lastActiveAt: nowIso,
        durationSeconds: Math.max(0, params.durationDeltaSeconds || 0),
        module: params.module,
        detail: params.detail,
      });
      snap.sessions = snap.sessions.slice(0, 80);
    }
    this.saveSnapshot(snap);
    return snap;
  },

  addTopicStudyTime(params: {
    studentId?: string | null;
    topicId: string;
    topicTitle: string;
    category?: string;
    grade: number;
    deltaSeconds: number;
    markStudiedIfAboveSeconds?: number;
  }): HsgStudentSnapshot {
    const snap = this.loadSnapshot(params.studentId);
    const nowIso = new Date().toISOString();
    const existing = snap.topics[params.topicId];
    const nextSeconds = (existing?.secondsSpent || 0) + Math.max(0, Math.round(params.deltaSeconds));
    const threshold = params.markStudiedIfAboveSeconds ?? 20;
    const shouldMarkStudied = Boolean(existing?.studied) || nextSeconds >= threshold;

    snap.lastEnteredAt = nowIso;
    snap.topics[params.topicId] = {
      topicId: params.topicId,
      topicTitle: params.topicTitle,
      category: params.category || existing?.category,
      grade: params.grade || existing?.grade || 8,
      studied: shouldMarkStudied,
      secondsSpent: nextSeconds,
      firstStudiedAt: existing?.firstStudiedAt || nowIso,
      lastStudiedAt: nowIso,
      exerciseCorrect: existing?.exerciseCorrect,
      exerciseTotal: existing?.exerciseTotal,
      exerciseScore10: existing?.exerciseScore10,
      completedAt: existing?.completedAt || (shouldMarkStudied ? nowIso : undefined),
    };
    this.saveSnapshot(snap);
    return snap;
  },

  markTopicCompleted(params: {
    studentId?: string | null;
    topicId: string;
    topicTitle: string;
    category?: string;
    grade: number;
    studied: boolean;
    exerciseCorrect?: number;
    exerciseTotal?: number;
    exerciseScore10?: number;
  }): HsgStudentSnapshot {
    const snap = this.loadSnapshot(params.studentId);
    const nowIso = new Date().toISOString();
    const existing = snap.topics[params.topicId];
    snap.lastEnteredAt = nowIso;
    snap.topics[params.topicId] = {
      topicId: params.topicId,
      topicTitle: params.topicTitle,
      category: params.category || existing?.category,
      grade: params.grade || existing?.grade || 8,
      studied: params.studied,
      secondsSpent: existing?.secondsSpent || 0,
      firstStudiedAt: existing?.firstStudiedAt || nowIso,
      lastStudiedAt: nowIso,
      exerciseCorrect: params.exerciseCorrect ?? existing?.exerciseCorrect,
      exerciseTotal: params.exerciseTotal ?? existing?.exerciseTotal,
      exerciseScore10:
        params.exerciseScore10 !== undefined
          ? Math.max(existing?.exerciseScore10 || 0, params.exerciseScore10)
          : existing?.exerciseScore10,
      completedAt: params.studied ? existing?.completedAt || nowIso : undefined,
    };
    this.saveSnapshot(snap);
    return snap;
  },

  recordExamAttempt(params: {
    studentId?: string | null;
    examId: string;
    examCode: string;
    title: string;
    grade: number;
    score10: number;
    score20: number;
    correct: number;
    total: number;
    timeSpentSeconds: number;
  }): { snapshot: HsgStudentSnapshot; record: HsgExamProgressRecord } {
    const snap = this.loadSnapshot(params.studentId);
    const nowIso = new Date().toISOString();
    const key = normalizeCodeKey(params.examCode || params.examId);
    const existing = snap.exams[key];
    const attempt: HsgExamAttemptDetail = {
      score10: params.score10,
      score20: params.score20,
      correct: params.correct,
      total: params.total,
      timeSpentSeconds: params.timeSpentSeconds,
      submittedAt: nowIso,
    };
    const nextAttempts = [attempt, ...(existing?.attempts || [])].slice(0, 30);
    const nextCount = (existing?.attemptCount || 0) + 1;
    const record: HsgExamProgressRecord = {
      examId: params.examId,
      examCode: params.examCode || params.examId.toUpperCase(),
      title: params.title,
      grade: params.grade,
      attemptCount: nextCount,
      bestScore10: Math.max(existing?.bestScore10 || 0, params.score10),
      lastScore10: params.score10,
      lastCorrect: params.correct,
      total: params.total,
      lastDoneAt: nowIso,
      attempts: nextAttempts,
    };
    snap.lastEnteredAt = nowIso;
    snap.exams[key] = record;
    snap.sessions.unshift({
      id: `exam-${key}-${Date.now().toString(36)}`,
      enteredAt: nowIso,
      lastActiveAt: nowIso,
      durationSeconds: params.timeSpentSeconds,
      module: 'hsg_exam',
      detail: `Nộp đề ${record.examCode} (Lần ${nextCount}): ${params.score10}/10 (${params.correct}/${params.total})`,
    });
    snap.sessions = snap.sessions.slice(0, 80);
    this.saveSnapshot(snap);
    return { snapshot: snap, record };
  },
};
