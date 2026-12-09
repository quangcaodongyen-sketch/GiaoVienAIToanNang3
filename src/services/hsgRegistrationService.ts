import { systemMaintenanceService } from './systemMaintenanceService';
import { StudentProfile } from './studentGradebookService';

export type HsgRegistrationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface HsgRegistrationRecord {
  id: string;
  studentId?: string;
  studentCode?: string;
  fullName: string;
  className: string;
  grade: number;
  schoolName?: string;
  phone?: string;
  goalNote?: string;
  status: HsgRegistrationStatus;
  createdAt: string;
  updatedAt?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
}

const STORAGE_KEY = 'gvai_hsg_registrations_v1';
const MY_REG_ID_KEY = 'gvai_my_hsg_reg_id_v1';
const CLOUD_ENDPOINT = '/api/students';

function emitRegistrationsUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gvai_hsg_registrations_updated', { detail: { timestamp: Date.now() } }));
  }
}

function readLocalRegistrations(): HsgRegistrationRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalRegistrations(list: HsgRegistrationRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {}
}

function sortRegistrations(list: HsgRegistrationRecord[]): HsgRegistrationRecord[] {
  const rank: Record<HsgRegistrationStatus, number> = {
    PENDING: 0,
    APPROVED: 1,
    REJECTED: 2
  };
  return [...list].sort((a, b) => {
    const rDiff = (rank[a.status] ?? 9) - (rank[b.status] ?? 9);
    if (rDiff !== 0) return rDiff;
    const tA = new Date(a.updatedAt || a.createdAt).getTime() || 0;
    const tB = new Date(b.updatedAt || b.createdAt).getTime() || 0;
    return tB - tA;
  });
}

function mergeRegistrationLists(
  localList: HsgRegistrationRecord[],
  cloudList: HsgRegistrationRecord[]
): HsgRegistrationRecord[] {
  const map = new Map<string, HsgRegistrationRecord>();
  const getKey = (r: HsgRegistrationRecord) => r.id || `${r.studentCode || r.studentId || r.fullName}__${r.grade}`;

  for (const item of localList) {
    if (item && item.id) map.set(getKey(item), item);
  }
  for (const cItem of cloudList) {
    if (!cItem || !cItem.id) continue;
    const key = getKey(cItem);
    const prev = map.get(key);
    if (!prev) {
      map.set(key, cItem);
    } else {
      const prevTime = new Date(prev.updatedAt || prev.createdAt).getTime() || 0;
      const cloudTime = new Date(cItem.updatedAt || cItem.createdAt).getTime() || 0;
      map.set(key, cloudTime >= prevTime ? { ...prev, ...cItem } : { ...cItem, ...prev });
    }
  }
  return sortRegistrations(Array.from(map.values()));
}

class HsgRegistrationService {
  public getLocalRegistrations(): HsgRegistrationRecord[] {
    return sortRegistrations(readLocalRegistrations());
  }

  public getPendingCount(): number {
    return readLocalRegistrations().filter(r => r.status === 'PENDING').length;
  }

  public getMyRegistrationId(): string | null {
    if (typeof window === 'undefined') return null;
    try {
      return localStorage.getItem(MY_REG_ID_KEY);
    } catch {
      return null;
    }
  }

  public setMyRegistrationId(id: string | null): void {
    if (typeof window === 'undefined') return;
    try {
      if (id) localStorage.setItem(MY_REG_ID_KEY, id);
      else localStorage.removeItem(MY_REG_ID_KEY);
    } catch {}
  }

  /**
   * Tìm đơn đăng ký ôn thi HSG của học sinh đang đăng nhập (hoặc đã lưu trên thiết bị)
   */
  public getMyRegistration(student: StudentProfile | null): HsgRegistrationRecord | null {
    const list = readLocalRegistrations();
    if (student) {
      const byStu = list.find(
        r =>
          (r.studentId && r.studentId === student.id) ||
          (r.studentCode && student.studentCode && r.studentCode.toLowerCase() === student.studentCode.toLowerCase())
      );
      if (byStu) return byStu;
    }
    const savedId = this.getMyRegistrationId();
    if (savedId) {
      const byId = list.find(r => r.id === savedId);
      if (byId) return byId;
    }
    return null;
  }

  /**
   * Học sinh gửi đơn đăng ký ôn thi HSG (trạng thái PENDING, chờ Admin xác nhận & duyệt)
   */
  public async submitRegistration(params: {
    student?: StudentProfile | null;
    fullName: string;
    className: string;
    grade: number;
    schoolName?: string;
    phone?: string;
    goalNote?: string;
  }): Promise<{ ok: boolean; registration: HsgRegistrationRecord; cloudSynced: boolean }> {
    const cleanName = params.fullName.trim();
    const g = [6, 7, 8, 9].includes(Number(params.grade)) ? Number(params.grade) : 8;
    const cleanCls = params.className.trim() || `Khối ${g}`;
    const nowIso = new Date().toISOString();

    const list = readLocalRegistrations();
    const existing = this.getMyRegistration(params.student || null);

    let record: HsgRegistrationRecord;
    if (existing) {
      record = {
        ...existing,
        studentId: params.student?.id || existing.studentId,
        studentCode: params.student?.studentCode || existing.studentCode,
        fullName: cleanName,
        className: cleanCls,
        grade: g,
        schoolName: params.schoolName?.trim() || existing.schoolName,
        phone: params.phone?.trim() || existing.phone,
        goalNote: params.goalNote?.trim() || existing.goalNote,
        status: existing.status === 'APPROVED' ? 'APPROVED' : 'PENDING',
        reviewedBy: existing.status === 'APPROVED' ? existing.reviewedBy : undefined,
        reviewedAt: existing.status === 'APPROVED' ? existing.reviewedAt : undefined,
        reviewNote: existing.status === 'APPROVED' ? existing.reviewNote : undefined,
        updatedAt: nowIso
      };
      const idx = list.findIndex(r => r.id === existing.id);
      if (idx !== -1) list[idx] = record;
      else list.unshift(record);
    } else {
      record = {
        id: `HSG-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
        studentId: params.student?.id,
        studentCode: params.student?.studentCode,
        fullName: cleanName,
        className: cleanCls,
        grade: g,
        schoolName: params.schoolName?.trim(),
        phone: params.phone?.trim(),
        goalNote: params.goalNote?.trim(),
        status: 'PENDING',
        createdAt: nowIso,
        updatedAt: nowIso
      };
      list.unshift(record);
    }

    writeLocalRegistrations(list);
    this.setMyRegistrationId(record.id);
    emitRegistrationsUpdated();

    let cloudSynced = false;
    try {
      const resp = await fetch(`${CLOUD_ENDPOINT}?_t=${Date.now()}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' },
        body: JSON.stringify({
          action: 'hsg_register',
          registration: record
        })
      });
      if (resp.ok) {
        const json = await resp.json();
        if (json?.ok && json.registration) {
          cloudSynced = true;
          const merged = mergeRegistrationLists(readLocalRegistrations(), [json.registration]);
          writeLocalRegistrations(merged);
          record = json.registration;
          this.setMyRegistrationId(record.id);
          emitRegistrationsUpdated();
        }
      }
    } catch {
      // Offline / dev fallback: keep local registration
    }

    return { ok: true, registration: record, cloudSynced };
  }

  /**
   * Kiểm tra trạng thái duyệt HSG mới nhất từ Cloud cho học sinh hiện tại
   */
  public async refreshMyStatusFromCloud(student: StudentProfile | null): Promise<HsgRegistrationRecord | null> {
    const localReg = this.getMyRegistration(student);
    const regId = localReg?.id || this.getMyRegistrationId() || '';
    const stuId = student?.id || localReg?.studentId || '';
    const stuCode = student?.studentCode || localReg?.studentCode || '';

    if (!regId && !stuId && !stuCode) return null;

    try {
      const qs = new URLSearchParams({
        action: 'hsg_status',
        registrationId: regId,
        studentId: stuId,
        studentCode: stuCode,
        _t: String(Date.now())
      });
      const resp = await fetch(`${CLOUD_ENDPOINT}?${qs.toString()}`, { cache: 'no-store' });
      if (resp.ok) {
        const json = await resp.json();
        if (json?.ok && json.registration) {
          const cloudReg: HsgRegistrationRecord = json.registration;
          const merged = mergeRegistrationLists(readLocalRegistrations(), [cloudReg]);
          writeLocalRegistrations(merged);
          this.setMyRegistrationId(cloudReg.id);
          emitRegistrationsUpdated();
          return cloudReg;
        }
      }
    } catch {
      // fallback to local
    }

    return localReg;
  }

  /**
   * Admin tải toàn bộ danh sách đơn đăng ký HSG từ Cloud + Local
   */
  public async fetchAllForAdmin(): Promise<HsgRegistrationRecord[]> {
    const localList = readLocalRegistrations();
    if (!systemMaintenanceService.isSessionAuthenticated()) {
      return sortRegistrations(localList);
    }

    try {
      const resp = await fetch(`${CLOUD_ENDPOINT}?action=hsg_list&_t=${Date.now()}`, {
        cache: 'no-store',
        headers: {
          'Cache-Control': 'no-cache',
          'X-Admin-Auth': systemMaintenanceService.getAdminAuthToken()
        }
      });
      if (resp.ok) {
        const json = await resp.json();
        if (json?.ok && Array.isArray(json.registrations)) {
          const merged = mergeRegistrationLists(localList, json.registrations);
          writeLocalRegistrations(merged);
          emitRegistrationsUpdated();
          return merged;
        }
      }
    } catch {
      // fallback to local
    }
    return sortRegistrations(localList);
  }

  /**
   * Admin xác nhận duyệt, từ chối, thu hồi hoặc xóa đơn đăng ký HSG
   */
  public async reviewRegistration(
    registrationId: string,
    decision: 'APPROVED' | 'REJECTED' | 'PENDING' | 'DELETE',
    reviewerName: string = 'Admin Thầy Đinh Thành',
    reviewNote?: string
  ): Promise<{ ok: boolean; registrations: HsgRegistrationRecord[]; message: string }> {
    if (!systemMaintenanceService.isSessionAuthenticated()) {
      return {
        ok: false,
        registrations: this.getLocalRegistrations(),
        message: 'Chỉ Quản trị viên Admin mới được phép xác nhận và duyệt đơn HSG!'
      };
    }

    let list = readLocalRegistrations();
    const targetReg = list.find(r => r.id === registrationId);
    const nowIso = new Date().toISOString();

    if (decision === 'DELETE') {
      list = list.filter(r => r.id !== registrationId);
    } else {
      const idx = list.findIndex(r => r.id === registrationId);
      if (idx !== -1) {
        list[idx] = {
          ...list[idx],
          status: decision,
          reviewedBy: reviewerName,
          reviewedAt: nowIso,
          reviewNote: reviewNote !== undefined ? reviewNote : list[idx].reviewNote,
          updatedAt: nowIso
        };
      }
    }

    writeLocalRegistrations(list);
    emitRegistrationsUpdated();

    try {
      const resp = await fetch(`${CLOUD_ENDPOINT}?_t=${Date.now()}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-cache',
          'X-Admin-Auth': systemMaintenanceService.getAdminAuthToken()
        },
        body: JSON.stringify({
          action: 'hsg_review',
          adminAuth: systemMaintenanceService.getAdminAuthToken(),
          registrationId,
          decision,
          reviewerName,
          reviewNote,
          registration: targetReg
        })
      });
      if (resp.ok) {
        const json = await resp.json();
        if (json?.ok && Array.isArray(json.registrations)) {
          const finalMerged = decision === 'DELETE'
            ? sortRegistrations(json.registrations)
            : mergeRegistrationLists(list, json.registrations);
          writeLocalRegistrations(finalMerged);
          emitRegistrationsUpdated();
          list = finalMerged;
        }
      }
    } catch {
      // Offline / local dev fallback already persisted in localStorage
    }

    const msgMap: Record<string, string> = {
      APPROVED: '✅ Đã xác nhận & duyệt học sinh vào ôn thi HSG!',
      REJECTED: '❌ Đã từ chối đơn đăng ký ôn thi HSG.',
      PENDING: '🔄 Đã chuyển đơn về trạng thái chờ duyệt.',
      DELETE: '🗑️ Đã xóa đơn đăng ký ôn thi HSG.'
    };

    return {
      ok: true,
      registrations: sortRegistrations(list),
      message: msgMap[decision] || 'Đã cập nhật trạng thái!'
    };
  }
}

export const hsgRegistrationService = new HsgRegistrationService();
