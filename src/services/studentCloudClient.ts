/**
 * Client đồng bộ dữ liệu học sinh xuyên thiết bị (PC <-> Laptop <-> Điện thoại).
 * Tự động thử Vercel Serverless API trước; nếu tên miền đang chạy trên Static Host
 * (GitHub Pages / dekiemtraso.com trả về 404 cho /api/students) sẽ tự động thử
 * địa chỉ API dự phòng trên Vercel. Không còn truy cập trực tiếp Cloud Bin từ trình duyệt.
 */

const VERCEL_STUDENTS_API = 'https://giao-vien-ai-toan-nang3.vercel.app/api/students';
const REQUEST_TIMEOUT_MS = 6500;

function normalizeVi(s?: string): string {
  if (!s) return '';
  return String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeCls(c?: string): string {
  if (!c) return '';
  return String(c).toUpperCase().replace(/LỚP\s*/gi, '').replace(/\s+/g, '');
}

export function normalizePhoneDigitsShared(p?: string): string {
  if (!p) return '';
  let digits = String(p).replace(/\D+/g, '');
  if (digits.startsWith('84') && digits.length >= 10) {
    digits = '0' + digits.slice(2);
  }
  return digits;
}

export function isSelfRegisteredRecord(s: any): boolean {
  if (!s || typeof s !== 'object') return false;
  if (s.isSelfRegistered === true) return true;
  const id = String(s.id || '');
  if (id.startsWith('stu-anon-')) return true;
  if (
    id &&
    !/^stu-[6789]a\d+-/i.test(id) &&
    id !== 'HS_GUEST' &&
    Boolean(s.username || s.password || s.recoverablePassword || s.parentPhone || s.phone)
  ) {
    return true;
  }
  return false;
}

function isStaticHostEnv(): boolean {
  if (typeof window === 'undefined') return false;
  const host = (window.location.hostname || '').toLowerCase();
  return host.includes('github.io') || host === 'dekiemtraso.com' || host.endsWith('.dekiemtraso.com');
}

function getApiEndpoints(): string[] {
  if (isStaticHostEnv()) {
    return [VERCEL_STUDENTS_API];
  }
  return ['/api/students', VERCEL_STUDENTS_API];
}

async function fetchJsonWithTimeout(url: string, init: RequestInit): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const resp = await fetch(url, { ...init, signal: controller.signal, cache: 'no-store' });
    const ct = resp.headers.get('content-type') || '';
    if (!resp.ok || !ct.includes('application/json')) return null;
    return await resp.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function tryApiGet(params: Record<string, string>, headers: Record<string, string> = {}): Promise<any | null> {
  const qs = new URLSearchParams({ ...params, _t: String(Date.now()) }).toString();
  for (const base of getApiEndpoints()) {
    const data = await fetchJsonWithTimeout(`${base}?${qs}`, {
      method: 'GET',
      headers: { 'Cache-Control': 'no-cache', ...headers }
    });
    if (data && typeof data === 'object') return data;
  }
  return null;
}

async function tryApiPost(body: any, headers: Record<string, string> = {}): Promise<any | null> {
  const payload = JSON.stringify(body);
  for (const base of getApiEndpoints()) {
    const data = await fetchJsonWithTimeout(`${base}?_t=${Date.now()}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-cache',
        ...headers
      },
      body: payload
    });
    if (data && typeof data === 'object') return data;
  }
  return null;
}

function safeParseJsonText(rawText: string): any | null {
  try {
    if (!rawText) return null;
    const clean = rawText.trim();
    const first = clean.indexOf('{');
    const last = clean.lastIndexOf('}');
    if (first !== -1 && last !== -1 && last > first) {
      return JSON.parse(clean.substring(first, last + 1));
    }
    return JSON.parse(clean);
  } catch {
    return null;
  }
}

// [BẢO MẬT 14/12/2026] Trình duyệt KHÔNG còn truy cập trực tiếp kho dữ liệu (khóa bí mật chỉ nằm trên máy chủ Vercel).
// Mọi đọc/ghi đi qua /api/students. Hai hàm dưới giữ nguyên chữ ký để các luồng dự phòng cũ tự bỏ qua an toàn.
async function fetchCloudBinRaw(): Promise<any | null> {
  return null;
}

async function writeCloudBinRaw(_payloadObj: any): Promise<boolean> {
  return false;
}

function getStudentMergeKey(s: any): string {
  if (s && s.id && (String(s.id).startsWith('stu-anon-') || String(s.id).startsWith('stu-mv'))) {
    return String(s.id);
  }
  const n = normalizeVi(s?.name || s?.fullName || s?.username || '');
  const c = normalizeCls(s?.className || '');
  if (n && c) return `${n}__${c}`;
  return s?.studentCode || s?.id || `${n}__${c}`;
}

function mergeStudentRecords(existing: any, incoming: any): any {
  if (!existing) return { ...incoming };
  const merged = { ...existing };

  const hasActivity = Boolean(
    (incoming.vocabPoints || 0) > 0 ||
    (incoming.practicePoints || 0) > 0 ||
    (incoming.examBonusPoints || 0) > 0 ||
    (incoming.vocabUnitsCompletedCount || 0) > 0 ||
    (existing.vocabPoints || 0) > 0 ||
    (existing.practicePoints || 0) > 0 ||
    (existing.examBonusPoints || 0) > 0 ||
    (existing.vocabUnitsCompletedCount || 0) > 0
  );

  if ((incoming.forceZeroReset || incoming.totalMeritPoints === 0) && !hasActivity) {
    merged.totalMeritPoints = 0;
    merged.attendancePoints = 0;
    merged.vocabPoints = 0;
    merged.practicePoints = 0;
    merged.examBonusPoints = 0;
    merged.timePoints = 0;
    merged.studyTimeMinutes = 0;
    merged.encouragementBonus = 0;
    merged.teacherBonus = 0;
    merged.vocabUnitsCompletedCount = 0;
    merged.studyProgressPercent = 0;
  } else {
    merged.attendancePoints = Math.max(existing.attendancePoints || 0, incoming.attendancePoints || 0);
    merged.vocabPoints = Math.max(existing.vocabPoints || 0, incoming.vocabPoints || 0);
    merged.examBonusPoints = Math.max(existing.examBonusPoints || 0, incoming.examBonusPoints || 0);
    merged.practicePoints = Math.max(existing.practicePoints || 0, incoming.practicePoints || 0);
    merged.timePoints = Math.max(existing.timePoints || 0, incoming.timePoints || 0);
    merged.studyTimeMinutes = Math.max(existing.studyTimeMinutes || 0, incoming.studyTimeMinutes || 0);
    merged.teacherBonus = Math.max(existing.teacherBonus || 0, incoming.teacherBonus || 0);
    merged.encouragementBonus = Math.max(existing.encouragementBonus ?? 0, incoming.encouragementBonus ?? 0);
    merged.vocabUnitsCompletedCount = Math.max(existing.vocabUnitsCompletedCount || 0, incoming.vocabUnitsCompletedCount || 0);
    merged.studyProgressPercent = Math.max(existing.studyProgressPercent || 0, incoming.studyProgressPercent || 0);

    const calcSum =
      (merged.attendancePoints || 0) +
      (merged.vocabPoints || 0) +
      (merged.examBonusPoints || 0) +
      (merged.practicePoints || 0) +
      (merged.timePoints || 0) +
      (merged.encouragementBonus || 0) +
      (merged.teacherBonus || 0);

    merged.totalMeritPoints = hasActivity
      ? Math.max(existing.totalMeritPoints || 0, incoming.totalMeritPoints || 0, calcSum)
      : incoming.totalMeritPoints !== undefined
        ? incoming.totalMeritPoints
        : (existing.totalMeritPoints || 0);
  }

  const incomingUpdated = Number(incoming.profileUpdatedAt || 0);
  const existingUpdated = Number(existing.profileUpdatedAt || 0);
  if (incomingUpdated > existingUpdated) {
    if (incoming.name) merged.name = incoming.name;
    if (incoming.className) merged.className = incoming.className;
    if (incoming.grade) merged.grade = incoming.grade;
    if (incoming.username) merged.username = incoming.username;
    if (incoming.dob !== undefined) merged.dob = incoming.dob;
    if (incoming.avatar !== undefined) merged.avatar = incoming.avatar;
    if (incoming.parentPhone !== undefined) merged.parentPhone = incoming.parentPhone;
    if (incoming.password !== undefined) merged.password = incoming.password;
    if (incoming.recoverablePassword !== undefined) merged.recoverablePassword = incoming.recoverablePassword;
    merged.profileUpdatedAt = incomingUpdated;
  } else {
    if (incoming.password && !existing.password) merged.password = incoming.password;
    if (incoming.recoverablePassword && !existing.recoverablePassword) merged.recoverablePassword = incoming.recoverablePassword;
    if (incoming.username && !existing.username) merged.username = incoming.username;
    if (incoming.parentPhone && !existing.parentPhone) merged.parentPhone = incoming.parentPhone;
    if (incoming.dob && !existing.dob) merged.dob = incoming.dob;
    if (incoming.avatar && !existing.avatar) merged.avatar = incoming.avatar;
  }

  if (incoming.studentCode && !existing.studentCode) merged.studentCode = incoming.studentCode;
  if (incoming.studyTrack && Number(incoming.targetAt || 0) >= Number(existing.targetAt || 0)) {
    merged.studyTrack = incoming.studyTrack;
    if (incoming.targetLevel) { merged.targetLevel = incoming.targetLevel; merged.targetAt = incoming.targetAt; }
  }
  if (incoming.isSelfRegistered) merged.isSelfRegistered = true;
  if (incoming.rosterVerified !== undefined) merged.rosterVerified = incoming.rosterVerified;
  if (incoming.studyDaily && typeof incoming.studyDaily === 'object') {
    const days: Record<string, number> = { ...(existing.studyDaily || {}) };
    Object.entries(incoming.studyDaily).forEach(([d, m]) => { days[d] = Math.max(days[d] || 0, Number(m) || 0); });
    merged.studyDaily = Object.fromEntries(Object.entries(days).sort((x, y) => (x[0] < y[0] ? 1 : -1)).slice(0, 60));
  }
  if (incoming.lastLoginDate && (!existing.lastLoginDate || incoming.lastLoginDate > existing.lastLoginDate)) {
    merged.lastLoginDate = incoming.lastLoginDate;
  }
  if (incoming.lastEnteredAt && (!existing.lastEnteredAt || incoming.lastEnteredAt > existing.lastEnteredAt)) {
    merged.lastEnteredAt = incoming.lastEnteredAt;
  }

  if (incoming.hsgTopicProgress && typeof incoming.hsgTopicProgress === 'object') {
    const curTopics: Record<string, any> =
      existing.hsgTopicProgress && typeof existing.hsgTopicProgress === 'object'
        ? { ...existing.hsgTopicProgress }
        : {};
    Object.entries(incoming.hsgTopicProgress).forEach(([tk, tv]: [string, any]) => {
      if (!tv) return;
      const prev = curTopics[tk];
      curTopics[tk] = !prev
        ? tv
        : {
            ...prev,
            ...tv,
            studied: Boolean(prev.studied || tv.studied),
            secondsSpent: Math.max(Number(prev.secondsSpent || 0), Number(tv.secondsSpent || 0)),
            exerciseScore10:
              prev.exerciseScore10 !== undefined || tv.exerciseScore10 !== undefined
                ? Math.max(Number(prev.exerciseScore10 || 0), Number(tv.exerciseScore10 || 0))
                : undefined
          };
    });
    merged.hsgTopicProgress = curTopics;
  }

  if (incoming.hsgExamAttempts && typeof incoming.hsgExamAttempts === 'object') {
    const curExams: Record<string, any> =
      existing.hsgExamAttempts && typeof existing.hsgExamAttempts === 'object'
        ? { ...existing.hsgExamAttempts }
        : {};
    Object.entries(incoming.hsgExamAttempts).forEach(([ek, ev]: [string, any]) => {
      if (!ev) return;
      const prev = curExams[ek];
      if (!prev) {
        curExams[ek] = ev;
      } else {
        const seen = new Set((prev.attempts || []).map((a: any) => a?.submittedAt));
        const mergedAttempts = [...(prev.attempts || [])];
        (ev.attempts || []).forEach((a: any) => {
          if (a && !seen.has(a.submittedAt)) {
            mergedAttempts.push(a);
            seen.add(a.submittedAt);
          }
        });
        mergedAttempts.sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : -1));
        curExams[ek] = {
          ...prev,
          ...ev,
          attemptCount: Math.max(Number(prev.attemptCount || 0), Number(ev.attemptCount || 0), mergedAttempts.length),
          bestScore10: Math.max(Number(prev.bestScore10 || 0), Number(ev.bestScore10 || 0)),
          attempts: mergedAttempts.slice(0, 30)
        };
      }
    });
    merged.hsgExamAttempts = curExams;
  }

  if (Array.isArray(incoming.activityTimeline) && incoming.activityTimeline.length > 0) {
    const sMap = new Map<string, any>();
    (existing.activityTimeline || []).forEach((it: any) => { if (it?.id) sMap.set(it.id, it); });
    incoming.activityTimeline.forEach((it: any) => {
      if (!it?.id) return;
      const prev = sMap.get(it.id);
      if (!prev || (it.durationSeconds || 0) >= (prev.durationSeconds || 0)) {
        sMap.set(it.id, it);
      }
    });
    merged.activityTimeline = Array.from(sMap.values())
      .sort((a, b) => (a.enteredAt < b.enteredAt ? 1 : -1))
      .slice(0, 60);
  }

  return merged;
}

function lookupInData(data: any, identifier: string, pinHash: string, plainPin: string) {
  const rawId = (identifier || '').trim().toLowerCase();
  if (!rawId) return { ok: false, student: null };

  const allRaw = Array.isArray(data?.students) ? data.students : [];
  const selfStus = allRaw.filter(isSelfRegisteredRecord);
  const pool = selfStus.length > 0 ? [...selfStus, ...allRaw.filter((s: any) => !isSelfRegisteredRecord(s))] : allRaw;
  const normTarget = normalizeVi(rawId);
  const phoneTarget = normalizePhoneDigitsShared(rawId);

  const scoreMatch = (s: any): number => {
    if (!s) return 0;
    if (String(s.username || '').trim().toLowerCase() === rawId) return 4;
    if (String(s.studentCode || '').trim().toLowerCase() === rawId) return 3;
    if (
      phoneTarget.length >= 8 &&
      (normalizePhoneDigitsShared(s.parentPhone) === phoneTarget ||
        normalizePhoneDigitsShared(s.phone) === phoneTarget)
    ) {
      return 2;
    }
    if (normTarget && normalizeVi(s.name || '') === normTarget) return 1;
    return 0;
  };

  const candidates = pool
    .map((s: any) => ({ s, priority: scoreMatch(s) }))
    .filter((item: any) => item.priority > 0)
    .sort((a: any, b: any) => b.priority - a.priority);

  if (candidates.length === 0) return { ok: false, student: null };

  const checkPass = (stu: any): boolean => {
    const hasPass = Boolean(stu.recoverablePassword || stu.password);
    if (!hasPass) return true;
    return Boolean(
      (plainPin && stu.recoverablePassword && stu.recoverablePassword === plainPin) ||
      (pinHash && stu.password && stu.password === pinHash) ||
      (plainPin && stu.password && stu.password === plainPin)
    );
  };

  const matched = candidates.find((item: any) => checkPass(item.s))?.s;
  if (!matched) return { ok: false, wrongPin: true, student: null };

  const submissions = Array.isArray(data?.submissions)
    ? data.submissions.filter((sub: any) => sub && sub.studentId === matched.id)
    : [];
  return { ok: true, student: matched, submissions };
}

export const studentCloudClient = {
  async lookupStudent(identifier: string, pinHash: string, plainPin: string): Promise<any | null> {
    const apiRes = await tryApiGet({
      action: 'student_lookup',
      identifier,
      pinHash,
      plainPin
    });
    if (apiRes && !apiRes.isCloudOffline) return apiRes;

    const bin = await fetchCloudBinRaw();
    if (!bin) return null;
    return lookupInData(bin, identifier, pinHash, plainPin);
  },

  async findAccountForRegistration(fullName: string, className: string, username?: string): Promise<any | null> {
    const bin = await fetchCloudBinRaw();
    const apiAdmin = bin || (await tryApiGet({ action: 'public_stats' }));
    if (!bin && !apiAdmin) return null;

    if (bin && Array.isArray(bin.students)) {
      const normName = normalizeVi(fullName);
      const normCls = normalizeCls(className);
      const cleanUser = (username || '').trim().toLowerCase();
      const byUsername = cleanUser
        ? bin.students.find((s: any) => String(s?.username || '').trim().toLowerCase() === cleanUser)
        : undefined;
      const byPerson = bin.students.find(
        (s: any) =>
          s &&
          isSelfRegisteredRecord(s) &&
          normalizeVi(s.name) === normName &&
          normalizeCls(s.className) === normCls
      );
      return { byUsername, byPerson, allStudents: bin.students.filter(isSelfRegisteredRecord) };
    }
    return null;
  },

  async recoverByPhone(phoneDigits: string): Promise<any | null> {
    const apiRes = await tryApiGet({ action: 'recover_by_phone', phone: phoneDigits });
    if (apiRes && !apiRes.isCloudOffline) return apiRes;

    const bin = await fetchCloudBinRaw();
    if (!bin) return null;
    const allStus = Array.isArray(bin.students) ? bin.students.filter(isSelfRegisteredRecord) : [];
    const matches = allStus.filter((s: any) => {
      const p1 = normalizePhoneDigitsShared(s.parentPhone || '');
      const p2 = normalizePhoneDigitsShared(s.phone || '');
      return p1 === phoneDigits || p2 === phoneDigits;
    });
    return {
      ok: matches.length > 0,
      accounts: matches.map((m: any) => ({
        id: m.id,
        name: m.name,
        className: m.className,
        grade: m.grade || 8,
        username: m.username || m.studentCode || '',
        password: m.recoverablePassword || (m.password && !String(m.password).startsWith('pin_') ? m.password : ''),
        hasHashedOnly: Boolean(!m.recoverablePassword && m.password && String(m.password).startsWith('pin_')),
        avatar: m.avatar || '',
        dob: m.dob || ''
      }))
    };
  },

  async fetchAdminStudents(adminToken: string): Promise<any | null> {
    const apiRes = await tryApiGet({}, adminToken ? { 'X-Admin-Auth': adminToken } : {});
    if (apiRes && !apiRes.isCloudOffline && !apiRes.restricted) {
      this.storage = apiRes.storage || null;
      return apiRes;
    }

    if (!adminToken) return apiRes;
    const bin = await fetchCloudBinRaw();
    if (!bin) return null;
    const selfStudents = Array.isArray(bin.students) ? bin.students.filter(isSelfRegisteredRecord) : [];
    const selfIds = new Set(selfStudents.map((s: any) => s.id));
    const selfSubmissions = Array.isArray(bin.submissions)
      ? bin.submissions.filter((sub: any) => sub && selfIds.has(sub.studentId))
      : [];
    return {
      ok: true,
      school: 'HocSinhTuDangKy',
      updatedAt: bin.updatedAt || Date.now(),
      students: selfStudents,
      submissions: selfSubmissions,
      hsgRegistrations: Array.isArray(bin.hsgRegistrations) ? bin.hsgRegistrations : []
    };
  },

  /** Hỏi máy chủ: họ tên này có đúng lớp này không. null = không hỏi được. Không bao giờ nhận về danh sách lớp. */
  async checkRoster(name: string, className: string): Promise<{ configured: boolean; match: boolean; name?: string; className?: string } | null> {
    const res = await tryApiPost({ action: 'roster_check', name, className });
    return res && res.ok && typeof res.match === 'boolean' ? res : null;
  },

  /** Danh sách lớp: chỉ Admin (máy chủ kiểm tra token). Mỗi dòng: [họ tên, lớp, mã]. */
  async adminGetRoster(token: string): Promise<{ configured: boolean; unreadable?: boolean; rows: string[][] } | null> {
    const res = await tryApiGet({ action: 'roster_list' }, token ? { 'X-Admin-Auth': token } : {});
    return res && res.ok && Array.isArray(res.rows) ? res : null;
  },
  async adminSaveRoster(token: string, rows: string[][]): Promise<any | null> {
    return tryApiPost({ action: 'roster_save', rows, clear: rows.length === 0 }, { 'X-Admin-Auth': token });
  },
  async adminSetClass(token: string, studentId: string, className: string): Promise<any | null> {
    return tryApiPost({ action: 'admin_set_class', studentId, className }, { 'X-Admin-Auth': token });
  },

  /** Lớp do Admin chuyển, máy chủ báo về cho đúng máy của học sinh sau mỗi lần đồng bộ */
  classFixes: [] as { id: string; className: string; grade: number; profileUpdatedAt: number }[],
  /** Mức đầy của kho dữ liệu, cập nhật mỗi lần Admin tải */
  storage: null as { bytes: number; limit: number } | null,

  async pushStudentsAndSubmissions(students: any[], submissions: any[]): Promise<boolean> {
    const apiRes = await tryApiPost({
      school: 'HocSinhTuDangKy',
      updatedAt: Date.now(),
      students,
      submissions
    });
    if (apiRes && apiRes.ok) {
      this.classFixes = Array.isArray(apiRes.classFixes) ? apiRes.classFixes : [];
      return true;
    }

    const current = (await fetchCloudBinRaw()) || {};
    const existingStudents = Array.isArray(current.students) ? current.students.filter(Boolean) : [];
    const existingSubmissions = Array.isArray(current.submissions) ? current.submissions.filter(Boolean) : [];
    const existingHsg = Array.isArray(current.hsgRegistrations) ? current.hsgRegistrations : [];

    const studentMap = new Map<string, any>();
    existingStudents.forEach((s: any) => {
      if (!s) return;
      studentMap.set(getStudentMergeKey(s) || s.id, { ...s });
    });
    students.filter(isSelfRegisteredRecord).forEach((incoming: any) => {
      const k = getStudentMergeKey(incoming) || incoming.id;
      const existing = studentMap.get(k);
      studentMap.set(k, mergeStudentRecords(existing, incoming));
    });

    const subMap = new Map<string, any>();
    existingSubmissions.forEach((sub: any) => { if (sub?.id) subMap.set(sub.id, sub); });
    submissions.forEach((sub: any) => { if (sub?.id && !subMap.has(sub.id)) subMap.set(sub.id, sub); });

    return writeCloudBinRaw({
      school: 'HocSinhTuDangKy',
      updatedAt: Date.now(),
      students: Array.from(studentMap.values()),
      submissions: Array.from(subMap.values()),
      hsgRegistrations: existingHsg,
      studyInvitations: []
    });
  },

  async fetchPublicStats(): Promise<any | null> {
    const apiRes = await tryApiGet({ action: 'public_stats' });
    if (apiRes && apiRes.ok) return apiRes;

    const bin = await fetchCloudBinRaw();
    if (!bin) return null;
    const allStudents = Array.isArray(bin.students) ? bin.students.filter(isSelfRegisteredRecord) : [];
    const allSubmissions = Array.isArray(bin.submissions) ? bin.submissions : [];
    const subByStudent = new Map<string, any[]>();
    allSubmissions.forEach((sub: any) => {
      if (!sub?.studentId) return;
      const list = subByStudent.get(sub.studentId) || [];
      list.push(sub);
      subByStudent.set(sub.studentId, list);
    });

    let totalTopicsStudied = 0;
    let totalHsgExamsCompleted = 0;
    const entries = allStudents.map((s: any) => {
      const subs = subByStudent.get(s.id) || [];
      const topicMap = s.hsgTopicProgress && typeof s.hsgTopicProgress === 'object' ? Object.values(s.hsgTopicProgress) : [];
      const studiedTopicsCount = topicMap.filter((t: any) => t && t.studied).length;
      const examMap = s.hsgExamAttempts && typeof s.hsgExamAttempts === 'object' ? Object.values(s.hsgExamAttempts) : [];
      const examAttemptsTotal = examMap.reduce((acc: number, e: any) => acc + Number(e?.attemptCount || 0), 0);
      totalTopicsStudied += studiedTopicsCount;
      totalHsgExamsCompleted += examAttemptsTotal;
      const bestScore = subs.length > 0 ? Math.max(...subs.map((sub: any) => Number(sub.score || 0))) : 0;
      const avgScore = subs.length > 0
        ? Math.round((subs.reduce((a: number, b: any) => a + Number(b.score || 0), 0) / subs.length) * 10) / 10
        : 0;
      const sessionsCount = Array.isArray(s.activityTimeline) ? s.activityTimeline.length : 0;
      const codeDigits = String(s.studentCode || '').replace(/\D/g, '').slice(-4) || '0000';
      return {
        studentId: s.id,
        studentCode: s.studentCode || '',
        displayName: `Học viên K${s.grade || 8} #${codeDigits}`,
        className: normalizeCls(s.className || '') || `K${s.grade || 8}`,
        grade: Number(s.grade) || 8,
        totalMeritPoints: Number(s.totalMeritPoints || 0),
        studyTimeMinutes: Number(s.studyTimeMinutes || 0),
        submissionsCount: subs.length,
        bestScore,
        avgScore,
        studiedTopicsCount,
        examAttemptsTotal,
        participationsCount: Math.max(1, subs.length + examAttemptsTotal + sessionsCount),
        lastEnteredAt: s.lastEnteredAt || s.lastLoginDate || '',
        studyTrack: s.studyTrack || 'standard'
      };
    });

    const byGrade = [8, 9, 7, 6].map(g => {
      const gItems = entries
        .filter((e: any) => e.grade === g)
        .sort((a: any, b: any) => b.totalMeritPoints - a.totalMeritPoints || b.bestScore - a.bestScore);
      return {
        grade: g,
        studentsCount: gItems.length,
        participationsCount: gItems.reduce((acc: number, e: any) => acc + e.participationsCount, 0),
        topLearners: gItems.slice(0, 8)
      };
    });

    const classGroups = new Map<string, any[]>();
    entries.forEach((e: any) => {
      const cls = e.className || `K${e.grade}`;
      const cur = classGroups.get(cls) || [];
      cur.push(e);
      classGroups.set(cls, cur);
    });
    const byClass = Array.from(classGroups.entries())
      .map(([className, list]) => {
        const sorted = [...list].sort((a, b) => b.totalMeritPoints - a.totalMeritPoints || b.bestScore - a.bestScore);
        return {
          className,
          grade: sorted[0]?.grade || 8,
          studentsCount: sorted.length,
          participationsCount: sorted.reduce((acc: number, e: any) => acc + e.participationsCount, 0),
          totalMeritPoints: sorted.reduce((acc: number, e: any) => acc + e.totalMeritPoints, 0),
          topLearners: sorted.slice(0, 6)
        };
      })
      .sort((a, b) => b.totalMeritPoints - a.totalMeritPoints || b.studentsCount - a.studentsCount);

    return {
      ok: true,
      totalParticipations: entries.reduce((acc: number, e: any) => acc + e.participationsCount, 0) + allSubmissions.length,
      totalStudentsActive: entries.length,
      totalSubmissionsCount: allSubmissions.length,
      totalTopicsStudied,
      totalHsgExamsCompleted,
      byGrade,
      byClass,
      updatedAt: bin.updatedAt || Date.now()
    };
  },

  async purgeAll(adminToken: string): Promise<boolean> {
    const apiRes = await tryApiPost({ action: 'purge_all' }, adminToken ? { 'X-Admin-Auth': adminToken } : {});
    if (apiRes && apiRes.ok) return true;
    const current = (await fetchCloudBinRaw()) || {};
    return writeCloudBinRaw({
      school: 'HocSinhTuDangKy',
      updatedAt: Date.now(),
      students: [],
      submissions: [],
      hsgRegistrations: Array.isArray(current.hsgRegistrations) ? current.hsgRegistrations : [],
      studyInvitations: []
    });
  },

  async overrideStudentScore(adminToken: string, student: any): Promise<boolean> {
    const apiRes = await tryApiPost(
      { action: 'admin_student_score_override', adminAuth: adminToken, student },
      adminToken ? { 'X-Admin-Auth': adminToken } : {}
    );
    if (apiRes && apiRes.ok) return true;

    const current = (await fetchCloudBinRaw()) || {};
    const existingStudents = Array.isArray(current.students) ? current.students : [];
    const idx = existingStudents.findIndex(
      (s: any) => s && (s.id === student.id || (s.studentCode && student.studentCode && s.studentCode === student.studentCode))
    );
    if (idx !== -1) existingStudents[idx] = { ...existingStudents[idx], ...student, isSelfRegistered: true };
    else existingStudents.push({ ...student, isSelfRegistered: true });

    return writeCloudBinRaw({
      school: 'HocSinhTuDangKy',
      updatedAt: Date.now(),
      students: existingStudents,
      submissions: Array.isArray(current.submissions) ? current.submissions : [],
      hsgRegistrations: Array.isArray(current.hsgRegistrations) ? current.hsgRegistrations : [],
      studyInvitations: []
    });
  },

  async postHsgRegister(registration: any): Promise<any | null> {
    const apiRes = await tryApiPost({ action: 'hsg_register', registration });
    if (apiRes && apiRes.ok) return apiRes;

    const current = (await fetchCloudBinRaw()) || {};
    const existingRegs = Array.isArray(current.hsgRegistrations) ? [...current.hsgRegistrations] : [];
    const idx = existingRegs.findIndex(
      (r: any) =>
        r.id === registration.id ||
        (registration.studentId && r.studentId === registration.studentId) ||
        (registration.studentCode && r.studentCode && r.studentCode.toLowerCase() === registration.studentCode.toLowerCase())
    );
    let saved = { ...registration, status: 'PENDING', updatedAt: new Date().toISOString() };
    if (idx !== -1) {
      const prev = existingRegs[idx];
      saved = prev.status === 'APPROVED'
        ? { ...prev, ...registration, status: 'APPROVED', id: prev.id, updatedAt: new Date().toISOString() }
        : { ...prev, ...registration, status: 'PENDING', id: prev.id, updatedAt: new Date().toISOString() };
      existingRegs[idx] = saved;
    } else {
      existingRegs.unshift(saved);
    }
    const ok = await writeCloudBinRaw({
      school: 'HocSinhTuDangKy',
      updatedAt: Date.now(),
      students: Array.isArray(current.students) ? current.students : [],
      submissions: Array.isArray(current.submissions) ? current.submissions : [],
      hsgRegistrations: existingRegs,
      studyInvitations: []
    });
    return ok ? { ok: true, registration: saved } : null;
  },

  async getHsgStatus(params: Record<string, string>): Promise<any | null> {
    const apiRes = await tryApiGet({ action: 'hsg_status', ...params });
    if (apiRes && apiRes.ok) return apiRes;

    const bin = await fetchCloudBinRaw();
    if (!bin) return null;
    const regs = Array.isArray(bin.hsgRegistrations) ? bin.hsgRegistrations : [];
    const found = regs.find(
      (r: any) =>
        (params.registrationId && r.id === params.registrationId) ||
        (params.studentId && r.studentId === params.studentId) ||
        (params.studentCode && r.studentCode && String(r.studentCode).toLowerCase() === params.studentCode.toLowerCase())
    );
    return { ok: true, registration: found || null };
  },

  async listHsgRegistrations(adminToken: string): Promise<any | null> {
    const apiRes = await tryApiGet({ action: 'hsg_list' }, adminToken ? { 'X-Admin-Auth': adminToken } : {});
    if (apiRes && apiRes.ok && Array.isArray(apiRes.registrations)) return apiRes;

    if (!adminToken) return null;
    const bin = await fetchCloudBinRaw();
    if (!bin) return null;
    return {
      ok: true,
      registrations: Array.isArray(bin.hsgRegistrations) ? bin.hsgRegistrations : []
    };
  },

  async reviewHsgRegistration(adminToken: string, payload: any): Promise<any | null> {
    const apiRes = await tryApiPost(
      { action: 'hsg_review', adminAuth: adminToken, ...payload },
      adminToken ? { 'X-Admin-Auth': adminToken } : {}
    );
    if (apiRes && apiRes.ok) return apiRes;

    const current = (await fetchCloudBinRaw()) || {};
    let existingRegs = Array.isArray(current.hsgRegistrations) ? [...current.hsgRegistrations] : [];
    let updatedReg: any = null;
    const decision = String(payload.decision || '').toUpperCase();
    const nowIso = new Date().toISOString();

    if (decision === 'DELETE') {
      existingRegs = existingRegs.filter((r: any) => r.id !== payload.registrationId);
    } else if (['APPROVED', 'REJECTED', 'PENDING'].includes(decision)) {
      const idx = existingRegs.findIndex((r: any) => r.id === payload.registrationId);
      if (idx !== -1) {
        existingRegs[idx] = {
          ...existingRegs[idx],
          status: decision,
          reviewedBy: payload.reviewerName || 'Admin Thầy Đinh Thành',
          reviewedAt: nowIso,
          reviewNote: payload.reviewNote !== undefined ? payload.reviewNote : existingRegs[idx].reviewNote,
          updatedAt: nowIso
        };
        updatedReg = existingRegs[idx];
      } else if (payload.registration) {
        updatedReg = {
          ...payload.registration,
          status: decision,
          reviewedBy: payload.reviewerName || 'Admin Thầy Đinh Thành',
          reviewedAt: nowIso,
          reviewNote: payload.reviewNote,
          updatedAt: nowIso
        };
        existingRegs.unshift(updatedReg);
      }
    }

    const ok = await writeCloudBinRaw({
      school: 'HocSinhTuDangKy',
      updatedAt: Date.now(),
      students: Array.isArray(current.students) ? current.students : [],
      submissions: Array.isArray(current.submissions) ? current.submissions : [],
      hsgRegistrations: existingRegs,
      studyInvitations: []
    });
    return ok ? { ok: true, registration: updatedReg, registrations: existingRegs } : null;
  }
};
