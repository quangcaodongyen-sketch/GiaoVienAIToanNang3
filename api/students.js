// Vercel Serverless Function: Dong bo tai khoan hoc sinh xuyen thiet bi (PC <-> Smartphone)
// Ho tro day du khong luu cache, an toan cao, MERGE DU LIEU THONG MINH CHONG GHI DE MAT HOC SINH
// NGUYEN TAC THAY DINH THANH: Bao toan diem so don dieu bat bien, khong ha diem, khong lam mat tai khoan!
// [BAO MAT 14/12/2026] Khoa kho du lieu KHONG con ghi trong ma nguon.
// Dat trong Vercel > Project > Settings > Environment Variables:
//   CLOUD_SECURITY_KEY = (Security key MOI cua bin tren extendsclass)
//   ADMIN_API_SECRET   = (ma bam SHA-256 tao bang scripts/tao-ma-bam-mat-khau.html, muc "Token API Admin")
//   CLOUD_STORAGE_URL  = (tuy chon) dia chi bin, mac dinh nhu duoi
import crypto from 'node:crypto';
import zlib from 'node:zlib';

const CLOUD_STORAGE_URL = process.env.CLOUD_STORAGE_URL ? String(process.env.CLOUD_STORAGE_URL).trim() : 'https://json.extendsclass.com/bin/bbfdeba';
const CLOUD_SECURITY_KEY = process.env.CLOUD_SECURITY_KEY ? String(process.env.CLOUD_SECURITY_KEY).trim() : '';

// ===== DANH SACH LOP (chi Admin xem) =====
// Admin nap danh sach trong trang quan tri. May chu nen + ma hoa AES-256-GCM roi moi luu (truong rosterEnc),
// khoa sinh tu ADMIN_API_SECRET + CLOUD_SECURITY_KEY nen chi may chu nay doc duoc.
// Hoc sinh chi hoi duoc "ten nay co dung lop nay khong", khong bao gio nhan ve danh sach.
const STORAGE_LIMIT_BYTES = 100 * 1024;
let rosterCache = { enc: null, rows: [] };

function rosterKey() {
  const secret = process.env.ADMIN_API_SECRET ? String(process.env.ADMIN_API_SECRET).trim() : '';
  if (!secret) return null;
  return crypto.createHash('sha256').update(`dkt-roster-v1|${secret}|${CLOUD_SECURITY_KEY}`).digest();
}

function encryptRoster(rows) {
  const k = rosterKey();
  if (!k) return null;
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', k, iv);
  const body = Buffer.concat([c.update(zlib.gzipSync(rows.map(r => r.join('|')).join('\n'), { level: 9 })), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString('base64');
}

// Tra ve null khi chua nap danh sach hoac khong giai ma duoc (vi du da doi ma quan tri)
function readRoster(data) {
  const enc = data && typeof data.rosterEnc === 'string' ? data.rosterEnc : '';
  if (!enc) return null;
  if (rosterCache.enc === enc) return rosterCache.rows;
  try {
    const b = Buffer.from(enc, 'base64');
    const d = crypto.createDecipheriv('aes-256-gcm', rosterKey(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    const rows = zlib.gunzipSync(Buffer.concat([d.update(b.subarray(28)), d.final()])).toString('utf8').split('\n').map(l => l.split('|'));
    rosterCache = { enc, rows };
    return rows;
  } catch (e) {
    return null;
  }
}

function findInRoster(rows, name, className) {
  const cls = normalizeClass(className);
  const exact = String(name || '').normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
  const plain = normalizeVietnamese(name);
  if (!plain || !cls) return null;
  const inClass = rows.filter(r => r[1] === cls && normalizeVietnamese(r[0]) === plain);
  return inClass.find(r => r[0].toLowerCase() === exact) || inClass[0] || null;
}

function normalizeVietnamese(s) {
  if (!s) return '';
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeClass(c) {
  if (!c) return '';
  return c.toUpperCase().replace(/LỚP\s*/gi, '').replace(/\s+/g, '');
}

function normalizePhoneDigits(p) {
  if (!p) return '';
  let digits = String(p).replace(/\D+/g, '');
  if (digits.startsWith('84') && digits.length >= 10) {
    digits = '0' + digits.slice(2);
  }
  return digits;
}

function getStudentKey(s) {
  if (s && s.id && String(s.id).startsWith('stu-anon-')) {
    return String(s.id);
  }
  const n = normalizeVietnamese(s?.name || s?.fullName || s?.username || '');
  const c = normalizeClass(s?.className || '');
  if (n && c) return `${n}__${c}`;
  return s?.studentCode || s?.id || `${n}__${c}`;
}

function safeParseJson(rawText) {
  try {
    if (!rawText) return null;
    const clean = rawText.trim();
    const firstBrace = clean.indexOf('{');
    const lastBrace = clean.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(clean.substring(firstBrace, lastBrace + 1));
    }
    return JSON.parse(clean);
  } catch (e) {
    return null;
  }
}

function isLikelyRealFullName(raw) {
  if (!raw) return false;
  const s = String(raw).trim();
  if (!s || s.startsWith('Học viên') || s.startsWith('HS')) return false;
  if (/[0-9#@_\-]/.test(s)) return false;
  const words = s.split(/\s+/).filter(Boolean);
  return words.length >= 2 && words.length <= 5;
}

function isSelfRegisteredStudent(s) {
  if (!s || typeof s !== 'object') return false;
  if (s.isSelfRegistered === true) return true;
  const id = String(s.id || '');
  if (id.startsWith('stu-anon-')) return true;
  if (id && !/^stu-[6789]a\d+-/i.test(id) && id !== 'HS_GUEST' && (s.username || s.password || s.recoverablePassword || s.parentPhone || s.phone)) {
    return true;
  }
  return false;
}

function isAdminRequest(req, body) {
  const headerVal = req.headers['x-admin-auth'] || req.headers['X-Admin-Auth'] || '';
  const bodyVal = body && typeof body === 'object' ? (body.adminAuth || '') : '';
  const candidate = String(headerVal || bodyVal || '').trim();
  const envSecret = process.env.ADMIN_API_SECRET ? String(process.env.ADMIN_API_SECRET).trim() : '';
  // [BAO MAT] Chi chap nhan token khop bien moi truong ADMIN_API_SECRET (khong con mat khau/ma bam co dinh trong ma)
  if (!envSecret || !candidate || candidate.length !== envSecret.length) return false;
  let diff = 0;
  for (let i = 0; i < envSecret.length; i++) diff |= candidate.charCodeAt(i) ^ envSecret.charCodeAt(i);
  return diff === 0;
}

// [BAO MAT] Khong bao gio tra mat khau (dang chu ro) ve trinh duyet
function stripStudentSecrets(s) {
  if (!s || typeof s !== 'object') return s;
  const copy = { ...s };
  delete copy.recoverablePassword;
  if (copy.password && !String(copy.password).startsWith('pin_')) delete copy.password;
  return copy;
}

// Ham bam PIN giong het hashStudentPin() o src/utils/privacyUtils.ts (de dang nhap tuong thich)
function hashPinCompat(pin) {
  const clean = String(pin || '').trim();
  if (!clean) return '';
  let h = 2166136261;
  for (let i = 0; i < clean.length; i++) {
    h ^= clean.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 'pin_' + (h >>> 0).toString(16);
}

// [BAO MAT] Luu tru: khong giu mat khau chu ro; chuyen sang ma bam pin_
function hardenStoredPassword(rec) {
  if (!rec || typeof rec !== 'object') return rec;
  const plain = rec.recoverablePassword ? String(rec.recoverablePassword).trim() : '';
  if (rec.password && !String(rec.password).startsWith('pin_')) {
    rec.password = hashPinCompat(rec.password);
  } else if (!rec.password && plain) {
    rec.password = hashPinCompat(plain);
  }
  delete rec.recoverablePassword;
  delete rec.passwordPrev;
  return rec;
}

// [BAO MAT] Chi chu tai khoan (biet mat khau hien tai) moi duoc doi thong tin nhay cam
function provesOwnership(existing, incoming) {
  if (!existing) return true;
  const current = existing.password ? String(existing.password) : '';
  const currentHash = current ? (current.startsWith('pin_') ? current : hashPinCompat(current)) : '';
  const recoverHash = existing.recoverablePassword ? hashPinCompat(existing.recoverablePassword) : '';
  if (!currentHash && !recoverHash) return true;
  const proofs = [incoming.password, incoming.passwordPrev].filter(Boolean).map(String);
  return proofs.some(p => p === currentHash || p === recoverHash || hashPinCompat(p) === currentHash);
}

function sanitizeStudentAdminRecord(s) {
  if (!s) return s;
  const copy = { ...s };
  delete copy.dob;
  delete copy.parentPhone;
  delete copy.phone;
  delete copy.password;
  delete copy.recoverablePassword;
  return copy;
}

// So phut hoc theo ngay: moi ngay lay so lon hon, giu 60 ngay gan nhat
function mergeStudyDaily(a, b) {
  const out = {};
  [a, b].forEach(src => {
    if (!src || typeof src !== 'object') return;
    Object.entries(src).forEach(([d, m]) => {
      const n = Math.min(1440, Math.round(Number(m) || 0));
      if (/^\d{4}-\d{2}-\d{2}$/.test(d) && n > 0) out[d] = Math.max(out[d] || 0, n);
    });
  });
  return Object.fromEntries(Object.entries(out).sort((x, y) => (x[0] < y[0] ? 1 : -1)).slice(0, 60));
}

function sanitizeHsgReg(reg) {
  if (!reg || typeof reg !== 'object') return null;
  const gradeNum = [6, 7, 8, 9].includes(Number(reg.grade)) ? Number(reg.grade) : 8;
  return {
    id: String(reg.id || '').trim() || `HSG-${Date.now()}`,
    studentId: reg.studentId ? String(reg.studentId).trim() : '',
    studentCode: reg.studentCode ? String(reg.studentCode).trim() : '',
    fullName: String(reg.fullName || '').trim().slice(0, 80),
    className: String(reg.className || `Khối ${gradeNum}`).trim().slice(0, 40),
    grade: gradeNum,
    schoolName: String(reg.schoolName || '').trim().slice(0, 80),
    phone: String(reg.phone || '').trim().slice(0, 24),
    goalNote: String(reg.goalNote || '').trim().slice(0, 240),
    // [22/12/2026] Dang ky la vao hoc ngay. Chi Admin khoa (REJECTED) moi khong vao duoc.
    status: reg.status === 'REJECTED' ? 'REJECTED' : 'APPROVED',
    createdAt: String(reg.createdAt || new Date().toISOString()),
    updatedAt: String(reg.updatedAt || new Date().toISOString()),
    reviewedBy: reg.reviewedBy ? String(reg.reviewedBy).trim().slice(0, 60) : undefined,
    reviewedAt: reg.reviewedAt ? String(reg.reviewedAt).trim() : undefined,
    reviewNote: reg.reviewNote ? String(reg.reviewNote).trim().slice(0, 240) : undefined
  };
}

async function fetchCloudBinData() {
  const freshUrl = CLOUD_STORAGE_URL + '?_t=' + Date.now();
  const resp = await fetch(freshUrl, {
    cache: 'no-store',
    headers: {
      'User-Agent': 'Mozilla/5.0 (Vercel Serverless)',
      'Cache-Control': 'no-cache',
      'Security-key': CLOUD_SECURITY_KEY,
      'api-key': CLOUD_SECURITY_KEY
    }
  });
  if (!resp.ok) return null;
  const rawText = await resp.text();
  const data = safeParseJson(rawText);
  if (!data || typeof data.z !== 'string') return data;
  return JSON.parse(zlib.gunzipSync(Buffer.from(data.z, 'base64')).toString('utf8'));
}

// Kho chi chua 100 KB. Du lieu lon hon 60 KB thi nen lai (nho di khoang 5 lan); van chat thi rut nhat ky cu.
function packForBin(payloadObj) {
  const raw = JSON.stringify(payloadObj);
  if (Buffer.byteLength(raw) <= 60 * 1024) return raw;
  const zip = text => JSON.stringify({ v: 2, z: zlib.gzipSync(text, { level: 9 }).toString('base64') });
  let out = zip(raw);
  for (const keep of [20, 5]) {
    if (out.length <= STORAGE_LIMIT_BYTES - 4096) break;
    (payloadObj.students || []).forEach(s => {
      if (s && Array.isArray(s.activityTimeline)) s.activityTimeline = s.activityTimeline.slice(0, keep);
    });
    out = zip(JSON.stringify(payloadObj));
  }
  return out;
}

// [22/12/2026] Doc truoc khi ghi: kho khong tra loi thi DUNG, tuyet doi khong ghi de bang du lieu rong
async function fetchForWrite() {
  const data = await fetchCloudBinData();
  if (!data || typeof data !== 'object') throw new Error('Kho du lieu khong phan hoi, da huy ghi de bao toan du lieu');
  return data;
}

async function writeCloudBinData(payloadObj, current) {
  if (payloadObj.rosterEnc === undefined && current && current.rosterEnc) payloadObj.rosterEnc = current.rosterEnc;
  return fetch(CLOUD_STORAGE_URL, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0 (Vercel Serverless)',
      'Security-key': CLOUD_SECURITY_KEY,
      'api-key': CLOUD_SECURITY_KEY
    },
    body: packForBin(payloadObj)
  });
}

export default async function handler(req, res) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, X-Admin-Auth'
  );
  // Chong cache 100% tren Vercel Edge va trinh duyet
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    if (req.method === 'GET') {
      const action = String(req.query?.action || '').trim();

      // Kiem tra trang thai dang ky HSG cua rieng 1 hoc sinh (khong lo danh sach cong khai)
      if (action === 'hsg_status') {
        const regId = String(req.query?.registrationId || '').trim();
        const stuId = String(req.query?.studentId || '').trim();
        const stuCode = String(req.query?.studentCode || '').trim().toLowerCase();
        if (!regId && !stuId && !stuCode) {
          return res.status(200).json({ ok: true, registration: null });
        }
        try {
          const data = await fetchCloudBinData();
          const regs = Array.isArray(data?.hsgRegistrations) ? data.hsgRegistrations : [];
          const found = regs.find(r =>
            (regId && r.id === regId) ||
            (stuId && r.studentId && r.studentId === stuId) ||
            (stuCode && r.studentCode && String(r.studentCode).toLowerCase() === stuCode)
          );
          return res.status(200).json({ ok: true, registration: found || null });
        } catch (err) {
          return res.status(200).json({ ok: false, registration: null, isCloudOffline: true });
        }
      }

      // Quen mat khau: Chi can nhap so dien thoai -> hien thi Ten dang nhap va Mat khau tuong ung
      if (action === 'recover_by_phone') {
        const targetPhone = normalizePhoneDigits(req.query?.phone || '');
        if (targetPhone.length < 8) {
          return res.status(200).json({ ok: false, accounts: [], msg: 'Số điện thoại không hợp lệ (cần ít nhất 8 chữ số).' });
        }
        try {
          const data = await fetchCloudBinData();
          const allStus = Array.isArray(data?.students) ? data.students.filter(isSelfRegisteredStudent) : [];
          const matches = allStus.filter(s => {
            const p1 = normalizePhoneDigits(s.parentPhone || '');
            const p2 = normalizePhoneDigits(s.phone || '');
            return p1 === targetPhone || p2 === targetPhone;
          });
          return res.status(200).json({
            ok: matches.length > 0,
            accounts: matches.map(m => ({
              id: m.id,
              name: m.name,
              className: m.className,
              grade: m.grade || 8,
              username: m.username || m.studentCode || '',
              // [BAO MAT] Khong tra mat khau va ngay sinh cho nguoi chi biet so dien thoai
              password: '',
              hasHashedOnly: true,
              avatar: m.avatar || '',
              dob: ''
            }))
          });
        } catch (err) {
          return res.status(200).json({ ok: false, accounts: [], isCloudOffline: true });
        }
      }

      // Ho tro hoc sinh tim lai tai khoan da dang ky khi doi thiet bi (khop Ten dang nhap / Ma / Ho ten + Mat khau)
      if (action === 'student_lookup') {
        const rawId = String(req.query?.identifier || '').trim().toLowerCase();
        const pinHash = String(req.query?.pinHash || '').trim();
        const plainPin = String(req.query?.plainPin || '').trim();
        if (!rawId) {
          return res.status(200).json({ ok: false, student: null });
        }
        try {
          const data = await fetchCloudBinData();
          const allRaw = Array.isArray(data?.students) ? data.students : [];
          const selfStus = allRaw.filter(isSelfRegisteredStudent);
          const pool = selfStus.length > 0 ? [...selfStus, ...allRaw.filter(s => !isSelfRegisteredStudent(s))] : allRaw;
          const normTarget = normalizeVietnamese(rawId);
          const phoneTarget = normalizePhoneDigits(rawId);

          const scoreMatch = (s) => {
            if (!s) return 0;
            if (String(s.username || '').trim().toLowerCase() === rawId) return 4;
            if (String(s.studentCode || '').trim().toLowerCase() === rawId) return 3;
            if (phoneTarget.length >= 8 && (normalizePhoneDigits(s.parentPhone) === phoneTarget || normalizePhoneDigits(s.phone) === phoneTarget)) return 2;
            if (normTarget && normalizeVietnamese(s.name || '') === normTarget) return 1;
            return 0;
          };

          const candidates = pool
            .map(s => ({ s, priority: scoreMatch(s) }))
            .filter(item => item.priority > 0)
            .sort((a, b) => b.priority - a.priority);

          if (candidates.length === 0) {
            return res.status(200).json({ ok: false, student: null });
          }

          const checkPass = (stu) => {
            const hasPass = Boolean(stu.recoverablePassword || stu.password);
            if (!hasPass) return true;
            return Boolean(
              (plainPin && stu.recoverablePassword && stu.recoverablePassword === plainPin) ||
              (pinHash && stu.password && stu.password === pinHash) ||
              (plainPin && stu.password && stu.password === plainPin)
            );
          };

          const matched = candidates.find(item => checkPass(item.s))?.s;
          if (!matched) {
            return res.status(200).json({ ok: false, wrongPin: true, student: null });
          }
          // [BAO MAT] Tai khoan chua dat mat khau: khong tra SDT / ngay sinh cho nguoi chi biet ten
          if (!matched.password && !matched.recoverablePassword) {
            const safe = stripStudentSecrets(matched);
            delete safe.parentPhone;
            delete safe.phone;
            delete safe.dob;
            const mySubsNoPass = Array.isArray(data?.submissions)
              ? data.submissions.filter(sub => sub && sub.studentId === matched.id)
              : [];
            return res.status(200).json({ ok: true, student: safe, submissions: mySubsNoPass });
          }
          const mySubs = Array.isArray(data?.submissions)
            ? data.submissions.filter(sub => sub && sub.studentId === matched.id)
            : [];
          return res.status(200).json({ ok: true, student: stripStudentSecrets(matched), submissions: mySubs });
        } catch (err) {
          return res.status(200).json({ ok: false, student: null, isCloudOffline: true });
        }
      }

      // Thong ke cong khai luot hoc & Bang tuyen duong cong khai theo Khoi, theo Lop (An toan mang: an PII)
      if (action === 'public_stats') {
        try {
          const data = await fetchCloudBinData();
          const allStudents = Array.isArray(data?.students) ? data.students : [];
          const allSubmissions = Array.isArray(data?.submissions) ? data.submissions : [];
          const webParticipations = Number(data?.publicWebParticipations || 0);

          const subByStudent = new Map();
          allSubmissions.forEach(sub => {
            if (!sub?.studentId) return;
            const list = subByStudent.get(sub.studentId) || [];
            list.push(sub);
            subByStudent.set(sub.studentId, list);
          });

          const maskSafeName = (stu) => {
            const code = String(stu.studentCode || '').trim();
            const rawName = String(stu.name || '').trim();
            if (!rawName || isLikelyRealFullName(rawName)) {
              const digits = code.replace(/\D/g, '').slice(-4) || String(Math.abs((stu.id || '').length * 137 + 1000)).slice(-4);
              return `Học viên K${stu.grade || 8} #${digits}`;
            }
            return rawName;
          };

          let totalTopicsStudied = 0;
          let totalHsgExamsCompleted = 0;
          const entries = allStudents.map(s => {
            const subs = subByStudent.get(s.id) || [];
            const topicMap = s.hsgTopicProgress && typeof s.hsgTopicProgress === 'object' ? Object.values(s.hsgTopicProgress) : [];
            const studiedTopicsCount = topicMap.filter(t => t && t.studied).length;
            const examMap = s.hsgExamAttempts && typeof s.hsgExamAttempts === 'object' ? Object.values(s.hsgExamAttempts) : [];
            const examAttemptsTotal = examMap.reduce((acc, e) => acc + Number(e?.attemptCount || 0), 0);
            totalTopicsStudied += studiedTopicsCount;
            totalHsgExamsCompleted += examAttemptsTotal;

            const bestScore = subs.length > 0 ? Math.max(...subs.map(sub => Number(sub.score || 0))) : 0;
            const avgScore = subs.length > 0
              ? Math.round((subs.reduce((a, b) => a + Number(b.score || 0), 0) / subs.length) * 10) / 10
              : 0;
            const sessionsCount = Array.isArray(s.activityTimeline) ? s.activityTimeline.length : 0;
            return {
              studentId: s.id,
              studentCode: s.studentCode || '',
              displayName: maskSafeName(s),
              className: normalizeClass(s.className || '') || `K${s.grade || 8}`,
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
              studyTrack: s.studyTrack || 'standard',
            };
          });

          const byGrade = [8, 9, 7, 6].map(g => {
            const gItems = entries
              .filter(e => e.grade === g)
              .sort((a, b) => b.totalMeritPoints - a.totalMeritPoints || b.bestScore - a.bestScore);
            return {
              grade: g,
              studentsCount: gItems.length,
              participationsCount: gItems.reduce((acc, e) => acc + e.participationsCount, 0),
              topLearners: gItems.slice(0, 8),
            };
          });

          const classGroups = new Map();
          entries.forEach(e => {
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
                participationsCount: sorted.reduce((acc, e) => acc + e.participationsCount, 0),
                totalMeritPoints: sorted.reduce((acc, e) => acc + e.totalMeritPoints, 0),
                topLearners: sorted.slice(0, 6),
              };
            })
            .sort((a, b) => b.totalMeritPoints - a.totalMeritPoints || b.studentsCount - a.studentsCount);

          const totalParticipations = Math.max(
            webParticipations,
            entries.reduce((acc, e) => acc + e.participationsCount, 0) + allSubmissions.length
          );

          return res.status(200).json({
            ok: true,
            totalParticipations,
            totalStudentsActive: entries.length,
            totalSubmissionsCount: allSubmissions.length,
            totalTopicsStudied,
            totalHsgExamsCompleted,
            byGrade,
            byClass,
            updatedAt: data?.updatedAt || Date.now(),
          });
        } catch (err) {
          return res.status(200).json({ ok: false, isCloudOffline: true });
        }
      }

      // CHI ADMIN MOI DUOC PHEP XEM DANH SACH HOC SINH, DIEM SO VA DON DANG KY HSG
      if (!isAdminRequest(req, null)) {
        return res.status(200).json({
          ok: true,
          restricted: true,
          students: [],
          submissions: [],
          hsgRegistrations: [],
          studyInvitations: []
        });
      }
      try {
        const data = await fetchCloudBinData();
        if (data) {
          const hsgRegistrations = Array.isArray(data.hsgRegistrations)
            ? data.hsgRegistrations.map(sanitizeHsgReg).filter(Boolean)
            : [];
          if (action === 'roster_list') {
            const roster = readRoster(data);
            return res.status(200).json({ ok: true, configured: Boolean(roster), unreadable: Boolean(data.rosterEnc) && !roster, rows: roster || [] });
          }
          if (action === 'hsg_list') {
            return res.status(200).json({
              ok: true,
              registrations: hsgRegistrations
            });
          }
          const selfStudents = Array.isArray(data.students)
            ? data.students.filter(isSelfRegisteredStudent).map(sanitizeStudentAdminRecord)
            : [];
          const selfIds = new Set(selfStudents.map(s => s.id));
          const selfSubmissions = Array.isArray(data.submissions)
            ? data.submissions.filter(sub => sub && selfIds.has(sub.studentId))
            : [];
          return res.status(200).json({
            ok: true,
            school: 'HocSinhTuDangKy',
            updatedAt: data.updatedAt || Date.now(),
            students: selfStudents,
            submissions: selfSubmissions,
            hsgRegistrations,
            storage: { bytes: Buffer.byteLength(packForBin(data)), limit: STORAGE_LIMIT_BYTES },
            studyInvitations: []
          });
        }
      } catch (cloudErr) {
        console.warn('Primary cloud fetch failed:', cloudErr.message);
      }
      return res.status(200).json({ ok: false, isCloudOffline: true, students: [], submissions: [], hsgRegistrations: [] });
    }

    if (req.method === 'POST' || req.method === 'PUT') {
      try {
        const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;

        // Hoc sinh gui don dang ky on thi HSG (dong bo len Cloud cho Admin xac nhan & duyet)
        if (body?.action === 'hsg_register') {
          const incomingReg = sanitizeHsgReg(body.registration);
          if (!incomingReg || incomingReg.fullName.length < 2) {
            return res.status(400).json({ ok: false, error: 'Vui lòng nhập đầy đủ họ tên / biệt danh học sinh!' });
          }
          const currentData = await fetchForWrite();
          const existingRegs = Array.isArray(currentData.hsgRegistrations)
            ? currentData.hsgRegistrations.map(sanitizeHsgReg).filter(Boolean)
            : [];

          const idx = existingRegs.findIndex(r =>
            r.id === incomingReg.id ||
            (incomingReg.studentId && r.studentId && r.studentId === incomingReg.studentId) ||
            (incomingReg.studentCode && r.studentCode && r.studentCode.toLowerCase() === incomingReg.studentCode.toLowerCase())
          );

          let savedReg = { ...incomingReg, status: 'APPROVED', updatedAt: new Date().toISOString() };
          if (idx !== -1) {
            const prev = existingRegs[idx];
            if (prev.status === 'APPROVED') {
              savedReg = {
                ...prev,
                fullName: incomingReg.fullName || prev.fullName,
                className: incomingReg.className || prev.className,
                grade: incomingReg.grade || prev.grade,
                phone: incomingReg.phone || prev.phone,
                goalNote: incomingReg.goalNote || prev.goalNote,
                updatedAt: new Date().toISOString()
              };
            } else {
              savedReg = {
                ...prev,
                ...incomingReg,
                id: prev.id,
                // Hoc sinh bi Admin khoa khong tu mo lai duoc bang cach dang ky lai
                status: prev.status,
                reviewedBy: prev.reviewedBy,
                reviewedAt: prev.reviewedAt,
                reviewNote: prev.reviewNote,
                updatedAt: new Date().toISOString()
              };
            }
            existingRegs[idx] = savedReg;
          } else {
            existingRegs.unshift(savedReg);
          }

          const writeResp = await writeCloudBinData({
            school: 'HocSinhTuDangKy',
            updatedAt: Date.now(),
            students: Array.isArray(currentData.students) ? currentData.students : [],
            submissions: Array.isArray(currentData.submissions) ? currentData.submissions : [],
            hsgRegistrations: existingRegs,
            studyInvitations: []
          }, currentData);
          return res.status(200).json({ ok: writeResp.ok, registration: savedReg });
        }

        // Admin xac nhan, duyet, tu choi hoac xoa don dang ky HSG
        if (body?.action === 'hsg_review') {
          if (!isAdminRequest(req, body)) {
            return res.status(403).json({ ok: false, error: 'Unauthorized' });
          }
          const regId = String(body.registrationId || '').trim();
          const decision = String(body.decision || '').trim().toUpperCase();
          const reviewerName = String(body.reviewerName || 'Admin Thầy Đinh Thành').trim();
          const reviewNote = body.reviewNote ? String(body.reviewNote).trim() : undefined;

          const currentData = await fetchForWrite();
          let existingRegs = Array.isArray(currentData.hsgRegistrations)
            ? currentData.hsgRegistrations.map(sanitizeHsgReg).filter(Boolean)
            : [];

          let updatedReg = null;
          if (decision === 'DELETE') {
            existingRegs = existingRegs.filter(r => r.id !== regId);
          } else if (['APPROVED', 'REJECTED', 'PENDING'].includes(decision)) {
            const idx = existingRegs.findIndex(r => r.id === regId);
            const nowIso = new Date().toISOString();
            if (idx !== -1) {
              existingRegs[idx] = {
                ...existingRegs[idx],
                status: decision,
                reviewedBy: reviewerName,
                reviewedAt: nowIso,
                reviewNote: reviewNote !== undefined ? reviewNote : existingRegs[idx].reviewNote,
                updatedAt: nowIso
              };
              updatedReg = existingRegs[idx];
            } else if (body.registration) {
              const fallback = sanitizeHsgReg(body.registration);
              if (fallback) {
                fallback.status = decision;
                fallback.reviewedBy = reviewerName;
                fallback.reviewedAt = nowIso;
                fallback.reviewNote = reviewNote;
                fallback.updatedAt = nowIso;
                existingRegs.unshift(fallback);
                updatedReg = fallback;
              }
            }
          }

          const writeResp = await writeCloudBinData({
            school: 'HocSinhTuDangKy',
            updatedAt: Date.now(),
            students: Array.isArray(currentData.students) ? currentData.students : [],
            submissions: Array.isArray(currentData.submissions) ? currentData.submissions : [],
            hsgRegistrations: existingRegs,
            studyInvitations: []
          }, currentData);
          return res.status(200).json({ ok: writeResp.ok, registration: updatedReg, registrations: existingRegs });
        }

        // Admin cap nhat / tinh lai diem tu dau (hoac reset ve 0) cho hoc sinh va luu len Cloud
        if (body?.action === 'admin_student_score_override') {
          if (!isAdminRequest(req, body)) {
            return res.status(403).json({ ok: false, error: 'Unauthorized' });
          }
          const incomingStu = body.student;
          if (!incomingStu || !incomingStu.id) {
            return res.status(400).json({ ok: false, error: 'Thiếu thông tin học sinh' });
          }
          const currentData = await fetchForWrite();
          const existingStudents = Array.isArray(currentData.students) ? currentData.students : [];
          const existingSubmissions = Array.isArray(currentData.submissions) ? currentData.submissions : [];
          const existingRegs = Array.isArray(currentData.hsgRegistrations) ? currentData.hsgRegistrations : [];

          const idx = existingStudents.findIndex(s => s && (s.id === incomingStu.id || (s.studentCode && incomingStu.studentCode && s.studentCode === incomingStu.studentCode)));
          if (idx !== -1) {
            existingStudents[idx] = { ...existingStudents[idx], ...incomingStu, isSelfRegistered: true };
          } else {
            existingStudents.push({ ...incomingStu, isSelfRegistered: true });
          }

          const writeResp = await writeCloudBinData({
            school: 'HocSinhTuDangKy',
            updatedAt: Date.now(),
            students: existingStudents,
            submissions: existingSubmissions,
            hsgRegistrations: existingRegs,
            studyInvitations: []
          }, currentData);
          return res.status(200).json({ ok: writeResp.ok, student: incomingStu });
        }

        // Hoc sinh dang ky: hoi "ten nay co dung lop nay khong". Khong noi em o lop nao, khong tra danh sach.
        if (body?.action === 'roster_check') {
          const roster = readRoster(await fetchCloudBinData());
          if (!roster) return res.status(200).json({ ok: true, configured: false, match: false });
          const hit = findInRoster(roster, body.name, body.className);
          return res.status(200).json(hit
            ? { ok: true, configured: true, match: true, name: hit[0], className: hit[1] }
            : { ok: true, configured: true, match: false });
        }

        // Admin nap / thay danh sach lop. Moi dong: [ho ten, lop, ma hoc sinh]
        if (body?.action === 'roster_save') {
          if (!isAdminRequest(req, body)) return res.status(403).json({ ok: false, error: 'Unauthorized' });
          const clean = v => String(v || '').normalize('NFC').replace(/[|\r\n\t]/g, ' ').replace(/\s+/g, ' ').trim();
          const seen = new Set();
          const rows = (Array.isArray(body.rows) ? body.rows : []).slice(0, 3000)
            .map(r => [clean(r?.[0]).slice(0, 60), normalizeClass(clean(r?.[1])).slice(0, 12), clean(r?.[2]).slice(0, 24)])
            .filter(r => {
              const k = r[0].toLowerCase() + '|' + r[1];
              if (r[0].length < 2 || !r[1] || seen.has(k)) return false;
              seen.add(k);
              return true;
            });
          if (!rows.length && body.clear !== true) return res.status(400).json({ ok: false, error: 'Danh sách trống' });
          const currentData = await fetchForWrite();
          const rosterEnc = rows.length ? encryptRoster(rows) : '';
          if (rosterEnc === null) return res.status(200).json({ ok: false, error: 'Máy chủ chưa đặt ADMIN_API_SECRET' });
          const writeResp = await writeCloudBinData({ ...currentData, updatedAt: Date.now(), rosterEnc });
          return res.status(200).json({ ok: writeResp.ok, count: rows.length });
        }

        // Admin chuyen hoc sinh ve dung lop
        if (body?.action === 'admin_set_class') {
          if (!isAdminRequest(req, body)) return res.status(403).json({ ok: false, error: 'Unauthorized' });
          const cls = normalizeClass(String(body.className || '')).slice(0, 12);
          const currentData = await fetchForWrite();
          const stu = (Array.isArray(currentData.students) ? currentData.students : []).find(s => s && s.id === body.studentId);
          if (!stu || !cls) return res.status(200).json({ ok: false, error: 'Không tìm thấy học sinh hoặc thiếu lớp' });
          const g = Number(cls.charAt(0));
          stu.className = cls;
          if ([6, 7, 8, 9].includes(g)) stu.grade = g;
          stu.profileUpdatedAt = Date.now();
          const roster = readRoster(currentData);
          if (roster) stu.rosterVerified = Boolean(findInRoster(roster, stu.name, cls));
          (Array.isArray(currentData.hsgRegistrations) ? currentData.hsgRegistrations : []).forEach(r => {
            if (r && r.studentId === stu.id) { r.className = cls; r.grade = stu.grade; }
          });
          const writeResp = await writeCloudBinData({ ...currentData, updatedAt: Date.now() });
          return res.status(200).json({ ok: writeResp.ok, className: cls, grade: stu.grade, rosterVerified: stu.rosterVerified });
        }

        // Lenh Admin: xoa sach du lieu Cloud ngay lap tuc
        if (body?.action === 'purge_all') {
          if (!isAdminRequest(req, body)) {
            return res.status(403).json({ ok: false, error: 'Unauthorized' });
          }
          const currentData = await fetchForWrite();
          const purgeResp = await writeCloudBinData({
            school: 'HocSinhTuDangKy',
            updatedAt: Date.now(),
            students: [],
            submissions: [],
            hsgRegistrations: Array.isArray(currentData.hsgRegistrations) ? currentData.hsgRegistrations : [],
            studyInvitations: []
          }, currentData);
          return res.status(200).json({ ok: purgeResp.ok, purged: true });
        }

        const incomingStudents = (Array.isArray(body?.students) ? body.students : []).filter(isSelfRegisteredStudent);
        const incomingSubmissions = Array.isArray(body?.submissions) ? body.submissions : [];

        // 1. Lay du lieu hien tai tren Cloud (bao toan tat ca du lieu hien co, khong lam mat ho so cu)
        let existingStudents = [];
        let existingSubmissions = [];
        let existingHsgRegistrations = [];
        const currentCloudData = await fetchForWrite();
        if (Array.isArray(currentCloudData.students)) existingStudents = currentCloudData.students.filter(Boolean);
        if (Array.isArray(currentCloudData.submissions)) existingSubmissions = currentCloudData.submissions.filter(Boolean);
        if (Array.isArray(currentCloudData.hsgRegistrations)) {
          existingHsgRegistrations = currentCloudData.hsgRegistrations.map(sanitizeHsgReg).filter(Boolean);
        }
        const roster = readRoster(currentCloudData);

        // Map quan ly tat ca hoc sinh theo key chuan hoa
        const studentMap = new Map();

        // Nap hoc sinh hien co tren Cloud
        existingStudents.forEach(s => {
          if (!s) return;
          const k = getStudentKey(s) || s.id;
          studentMap.set(k, { ...s });
        });

        // Merge tung hoc sinh incoming: BAO TOAN DIEM CAO NHAT (MATH.MAX), TUYET DOI KHONG HA DIEM HOC SINH HOC THAT
        // VOI HOC SINH CHUA VAO HOC: CHO VE 0 DIEM THEO CHI DAO CUA THAY DINH THANH
        incomingStudents.forEach(incoming => {
          if (!incoming) return;
          const k = getStudentKey(incoming) || incoming.id;
          const existing = studentMap.get(k);

          if (!existing) {
            studentMap.set(k, { ...incoming });
          } else {
            const hasActivity = Boolean(
              (incoming.vocabPoints || 0) > 0 ||
              (incoming.practicePoints || 0) > 0 ||
              (incoming.examBonusPoints || 0) > 0 ||
              (incoming.vocabUnitsCompletedCount || 0) > 0 ||
              (existing.vocabPoints || 0) > 0 ||
              (existing.practicePoints || 0) > 0 ||
              (existing.examBonusPoints || 0) > 0 ||
              (existing.vocabUnitsCompletedCount || 0) > 0 ||
              (incoming.studyTimeMinutes || 0) > 0 ||
              (existing.studyTimeMinutes || 0) > 0
            );

            if ((incoming.forceZeroReset || incoming.totalMeritPoints === 0) && !hasActivity) {
              existing.totalMeritPoints = 0;
              existing.attendancePoints = 0;
              existing.vocabPoints = 0;
              existing.practicePoints = 0;
              existing.examBonusPoints = 0;
              existing.timePoints = 0;
              existing.studyTimeMinutes = 0;
              existing.encouragementBonus = 0;
              existing.teacherBonus = 0;
              existing.vocabUnitsCompletedCount = 0;
              existing.studyProgressPercent = 0;
            } else {
              // Bao toan diem cao nhat cho hoc sinh hoc that
              existing.attendancePoints = Math.max(existing.attendancePoints || 0, incoming.attendancePoints || 0);
              existing.vocabPoints = Math.max(existing.vocabPoints || 0, incoming.vocabPoints || 0);
              existing.examBonusPoints = Math.max(existing.examBonusPoints || 0, incoming.examBonusPoints || 0);
              existing.practicePoints = Math.max(existing.practicePoints || 0, incoming.practicePoints || 0);
              existing.timePoints = Math.max(existing.timePoints || 0, incoming.timePoints || 0);
              existing.studyTimeMinutes = Math.max(existing.studyTimeMinutes || 0, incoming.studyTimeMinutes || 0);
              existing.teacherBonus = Math.max(existing.teacherBonus || 0, incoming.teacherBonus || 0);
              existing.encouragementBonus = Math.max(existing.encouragementBonus ?? 0, incoming.encouragementBonus ?? 0);
              existing.vocabUnitsCompletedCount = Math.max(existing.vocabUnitsCompletedCount || 0, incoming.vocabUnitsCompletedCount || 0);
              existing.studyProgressPercent = Math.max(existing.studyProgressPercent || 0, incoming.studyProgressPercent || 0);

              const calcSum = (
                (existing.attendancePoints || 0) +
                (existing.vocabPoints || 0) +
                (existing.examBonusPoints || 0) +
                (existing.practicePoints || 0) +
                (existing.timePoints || 0) +
                (existing.encouragementBonus || 0) +
                (existing.teacherBonus || 0)
              );

              if (hasActivity) {
                existing.totalMeritPoints = Math.max(
                  existing.totalMeritPoints || 0,
                  incoming.totalMeritPoints || 0,
                  calcSum
                );
              } else {
                existing.totalMeritPoints = incoming.totalMeritPoints !== undefined ? incoming.totalMeritPoints : (existing.totalMeritPoints || 0);
              }
            }

            const incomingUpdated = Number(incoming.profileUpdatedAt || 0);
            const existingUpdated = Number(existing.profileUpdatedAt || 0);
            const isOwner = provesOwnership(existing, incoming);
            if (incomingUpdated > existingUpdated && isOwner) {
              if (incoming.name) existing.name = incoming.name;
              if (incoming.className) existing.className = incoming.className;
              if (incoming.grade) existing.grade = incoming.grade;
              if (incoming.username) existing.username = incoming.username;
              if (incoming.dob !== undefined) existing.dob = incoming.dob;
              if (incoming.avatar !== undefined) existing.avatar = incoming.avatar;
              if (incoming.parentPhone !== undefined) existing.parentPhone = incoming.parentPhone;
              if (incoming.password) existing.password = incoming.password;
              if (incoming.recoverablePassword !== undefined) existing.recoverablePassword = incoming.recoverablePassword;
              existing.profileUpdatedAt = incomingUpdated;
            } else if (isOwner) {
              if (incoming.password && !existing.password) existing.password = incoming.password;
              if (incoming.recoverablePassword && !existing.recoverablePassword) existing.recoverablePassword = incoming.recoverablePassword;
              if (incoming.username && !existing.username) existing.username = incoming.username;
              if (incoming.parentPhone && !existing.parentPhone) existing.parentPhone = incoming.parentPhone;
              if (incoming.dob && !existing.dob) existing.dob = incoming.dob;
              if (incoming.avatar && !existing.avatar) existing.avatar = incoming.avatar;
            }
            if (incoming.studentCode && !existing.studentCode) existing.studentCode = incoming.studentCode;
            // Chuong trinh va chi tieu diem: ban em chon sau cung duoc giu, may cu khong ghi de
            if (incoming.studyTrack && Number(incoming.targetAt || 0) >= Number(existing.targetAt || 0)) {
              existing.studyTrack = incoming.studyTrack;
              if ([5, 6, 8, 9].includes(Number(incoming.targetLevel))) {
                existing.targetLevel = Number(incoming.targetLevel);
                existing.targetAt = Math.min(Number(incoming.targetAt || 0), Date.now());
              }
            }
            if (incoming.rosterVerified !== undefined) existing.rosterVerified = Boolean(incoming.rosterVerified);
            if (incoming.studyDaily) existing.studyDaily = mergeStudyDaily(existing.studyDaily, incoming.studyDaily);
            if (incoming.lastLoginDate && (!existing.lastLoginDate || incoming.lastLoginDate > existing.lastLoginDate)) {
              existing.lastLoginDate = incoming.lastLoginDate;
            }
            if (incoming.lastEnteredAt && (!existing.lastEnteredAt || incoming.lastEnteredAt > existing.lastEnteredAt)) {
              existing.lastEnteredAt = incoming.lastEnteredAt;
            }
            if (incoming.hsgTopicProgress && typeof incoming.hsgTopicProgress === 'object') {
              const curTopics = existing.hsgTopicProgress && typeof existing.hsgTopicProgress === 'object'
                ? { ...existing.hsgTopicProgress }
                : {};
              Object.entries(incoming.hsgTopicProgress).forEach(([tk, tv]) => {
                if (!tv) return;
                const prev = curTopics[tk];
                if (!prev) {
                  curTopics[tk] = tv;
                } else {
                  curTopics[tk] = {
                    ...prev,
                    ...tv,
                    studied: Boolean(prev.studied || tv.studied),
                    secondsSpent: Math.max(Number(prev.secondsSpent || 0), Number(tv.secondsSpent || 0)),
                    exerciseScore10: prev.exerciseScore10 !== undefined || tv.exerciseScore10 !== undefined
                      ? Math.max(Number(prev.exerciseScore10 || 0), Number(tv.exerciseScore10 || 0))
                      : undefined,
                  };
                }
              });
              existing.hsgTopicProgress = curTopics;
            }
            if (incoming.hsgExamAttempts && typeof incoming.hsgExamAttempts === 'object') {
              const curExams = existing.hsgExamAttempts && typeof existing.hsgExamAttempts === 'object'
                ? { ...existing.hsgExamAttempts }
                : {};
              Object.entries(incoming.hsgExamAttempts).forEach(([ek, ev]) => {
                if (!ev) return;
                const prev = curExams[ek];
                if (!prev) {
                  curExams[ek] = ev;
                } else {
                  const seen = new Set((prev.attempts || []).map(a => a?.submittedAt));
                  const mergedAttempts = [...(prev.attempts || [])];
                  (ev.attempts || []).forEach(a => {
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
                    attempts: mergedAttempts.slice(0, 30),
                  };
                }
              });
              existing.hsgExamAttempts = curExams;
            }
            if (Array.isArray(incoming.activityTimeline) && incoming.activityTimeline.length > 0) {
              const sMap = new Map();
              (existing.activityTimeline || []).forEach(it => { if (it?.id) sMap.set(it.id, it); });
              incoming.activityTimeline.forEach(it => {
                if (!it?.id) return;
                const prev = sMap.get(it.id);
                if (!prev || (it.durationSeconds || 0) >= (prev.durationSeconds || 0)) {
                  sMap.set(it.id, it);
                }
              });
              existing.activityTimeline = Array.from(sMap.values())
                .sort((a, b) => (a.enteredAt < b.enteredAt ? 1 : -1))
                .slice(0, 60);
            }
          }
        });

        // Merge submissions: khong lam mat bai kiem tra
        const subMap = new Map();
        existingSubmissions.forEach(sub => { if (sub?.id) subMap.set(sub.id, sub); });
        incomingSubmissions.forEach(sub => { if (sub?.id && !subMap.has(sub.id)) subMap.set(sub.id, sub); });

        // Dinh dang toi uu gon nhe cho hoc sinh tu dang ky, giu nguyen ho so danh sach cu
        const mergedStudents = Array.from(studentMap.values()).map(s => {
          if (!isSelfRegisteredStudent(s)) {
            return hardenStoredPassword({ ...s });
          }
          const hasActivity = Boolean(
            (s.vocabPoints || 0) > 0 ||
            (s.practicePoints || 0) > 0 ||
            (s.examBonusPoints || 0) > 0 ||
            (s.vocabUnitsCompletedCount || 0) > 0
          );
          const pts = hasActivity ? Math.max(s.totalMeritPoints || 0, 0) : (s.totalMeritPoints || 0);
          const c = {
            id: s.id,
            studentCode: s.studentCode,
            name: s.name,
            className: s.className,
            grade: s.grade || 8,
            studyTrack: s.studyTrack || 'standard',
            totalMeritPoints: pts,
            isSelfRegistered: true
          };
          if ([5, 6, 8, 9].includes(Number(s.targetLevel))) { c.targetLevel = Number(s.targetLevel); c.targetAt = Number(s.targetAt || 0); }
          if (s.username) c.username = s.username;
          if (s.password) c.password = s.password;
          if (s.recoverablePassword) c.recoverablePassword = s.recoverablePassword;
          hardenStoredPassword(c);
          if (s.parentPhone || s.phone) c.parentPhone = s.parentPhone || s.phone;
          if (s.dob) c.dob = s.dob;
          if (s.avatar) c.avatar = s.avatar;
          if (s.profileUpdatedAt) c.profileUpdatedAt = s.profileUpdatedAt;
          if (s.vocabPoints) c.vocabPoints = s.vocabPoints;
          if (s.practicePoints) c.practicePoints = s.practicePoints;
          if (s.examBonusPoints) c.examBonusPoints = s.examBonusPoints;
          if (s.attendancePoints) c.attendancePoints = s.attendancePoints;
          if (s.studyTimeMinutes) c.studyTimeMinutes = s.studyTimeMinutes;
          if (s.timePoints) c.timePoints = s.timePoints;
          if (s.teacherBonus) c.teacherBonus = s.teacherBonus;
          if (s.encouragementBonus) c.encouragementBonus = s.encouragementBonus;
          if (s.vocabUnitsCompletedCount) c.vocabUnitsCompletedCount = s.vocabUnitsCompletedCount;
          if (s.studyProgressPercent) c.studyProgressPercent = s.studyProgressPercent;
          if (s.lastLoginDate) c.lastLoginDate = s.lastLoginDate;
          if (s.lastEnteredAt) c.lastEnteredAt = s.lastEnteredAt;
          // Da nap danh sach lop: may chu tu doi chieu, khong tin co do trinh duyet gui
          if (roster) c.rosterVerified = Boolean(findInRoster(roster, s.name, s.className));
          else if (s.rosterVerified !== undefined) c.rosterVerified = s.rosterVerified;
          if (s.studyDaily) c.studyDaily = mergeStudyDaily(s.studyDaily, null);
          if (s.hsgTopicProgress) c.hsgTopicProgress = s.hsgTopicProgress;
          if (s.hsgExamAttempts) c.hsgExamAttempts = s.hsgExamAttempts;
          if (Array.isArray(s.activityTimeline) && s.activityTimeline.length > 0) {
            c.activityTimeline = s.activityTimeline.slice(0, 60);
          }
          return c;
        });

        // Admin da chuyen lop: bao lai cho dung may cua hoc sinh do (co mat khau khop) de cap nhat
        const classFixes = [];
        incomingStudents.forEach(inc => {
          const cur = studentMap.get(getStudentKey(inc) || inc.id);
          if (cur && inc.className && normalizeClass(cur.className) !== normalizeClass(inc.className) &&
              Number(cur.profileUpdatedAt || 0) > Number(inc.profileUpdatedAt || 0) && cur.password && provesOwnership(cur, inc)) {
            classFixes.push({ id: cur.id, className: cur.className, grade: cur.grade, profileUpdatedAt: cur.profileUpdatedAt });
          }
        });

        const validStudentIds = new Set(mergedStudents.map(s => s.id));
        const mergedSubmissions = Array.from(subMap.values()).filter(sub => sub && validStudentIds.has(sub.studentId));

        const resp = await writeCloudBinData({
          school: 'HocSinhTuDangKy',
          updatedAt: Date.now(),
          students: mergedStudents,
          submissions: mergedSubmissions,
          hsgRegistrations: existingHsgRegistrations,
          studyInvitations: []
        }, currentCloudData);

        if (resp.ok) {
          const result = await resp.json();
          return res.status(200).json({
            ok: true,
            mergedStudentsCount: mergedStudents.length,
            classFixes,
            result
          });
        }
      } catch (cloudErr) {
        console.warn('Merged cloud save failed:', cloudErr.message);
      }
      return res.status(200).json({ ok: true, note: 'Saved locally in client permanent vault' });
    }

    return res.status(405).json({ error: 'Method Not Allowed' });
  } catch (err) {
    console.error('Loi sync students API:', err);
    return res.status(200).json({ ok: false, error: err.message, students: [] });
  }
}
