// Lộ trình học tập: phần trăm tính từ bài học sinh đã làm thật, chỉ bài ĐẠT chỉ tiêu mới được tính.
import type { StudentProfile, StudentSubmission } from './studentGradebookService';
import type { HsgIndex, HsgWeek, HsgProgress } from '../components/hsg/hsgCore';
import { lyThuyetCua } from '../data/lyThuyet';
import vocabularyService from './vocabularyService';

export type KyId = 'gk1' | 'ck1' | 'gk2' | 'ck2';
export const KY: { id: KyId; ten: string; units: number[]; loai: 'giua' | 'cuoi'; hk: 1 | 2 }[] = [
  { id: 'gk1', ten: 'Giữa kì I', units: [1, 2, 3], loai: 'giua', hk: 1 },
  { id: 'ck1', ten: 'Cuối kì I', units: [1, 2, 3, 4, 5, 6], loai: 'cuoi', hk: 1 },
  { id: 'gk2', ten: 'Giữa kì II', units: [7, 8, 9], loai: 'giua', hk: 2 },
  { id: 'ck2', ten: 'Cuối kì II', units: [7, 8, 9, 10, 11, 12], loai: 'cuoi', hk: 2 },
];

/* ================= CHỈ TIÊU ĐIỂM (thầy chốt 23/12/2026): 5 điểm, 6–7, 8, 9–10 ================= */
export type MucId = 5 | 6 | 8 | 9;
export interface Muc {
  id: MucId; ten: string; mo: string;
  /** điểm tối thiểu của bài tập, bài 15 phút, đề thi */ diem: number;
  /** điểm tối thiểu phần nghe (5 câu nên điểm là 0, 2, 4, 6, 8, 10) */ nghe: number;
  /** tỉ lệ từ vựng đúng, tính theo thang 10 */ tuVung: number;
  /** số câu đúng trên 5 câu kiểm tra lý thuyết */ lyThuyet: number;
  /** điểm luyện nói, thang 10 */ noi: number;
  /** số phần bài tập SGK phải đạt ở mỗi Unit (mỗi Unit có 7 phần) */ baiTap: number;
  soDe: number; soNgay: number;
}
export const MUC_TIEU: Muc[] = [
  { id: 5, ten: '5 điểm', mo: 'Nắm chắc kiến thức cơ bản', diem: 5, nghe: 4, tuVung: 5, lyThuyet: 3, noi: 5, baiTap: 1, soDe: 1, soNgay: 8 },
  { id: 6, ten: '6–7 điểm', mo: 'Vững bài trong sách', diem: 6.5, nghe: 6, tuVung: 7, lyThuyet: 4, noi: 6, baiTap: 2, soDe: 2, soNgay: 10 },
  { id: 8, ten: '8 điểm', mo: 'Làm tốt cả câu vận dụng', diem: 8, nghe: 8, tuVung: 8, lyThuyet: 4, noi: 7, baiTap: 3, soDe: 2, soNgay: 12 },
  { id: 9, ten: '9–10 điểm', mo: 'Làm được cả câu khó', diem: 9, nghe: 10, tuVung: 9, lyThuyet: 5, noi: 8, baiTap: 4, soDe: 3, soNgay: 15 },
];
export const mucCua = (m?: number | null): Muc => MUC_TIEU.find(x => x.id === m) || MUC_TIEU[0];
export const PHUT_MOI_NGAY = 10;
/** Ôn đạt từng này phần trăm thì nên bắt đầu làm đề thi */
export const NEN_LAM_DE = 80;

// Tên bài ghi vào sổ điểm, lộ trình đọc lại theo các đầu tên này
export const DAU_TU_VUNG = 'Từ vựng Unit ';
export const DAU_LY_THUYET = 'Lý thuyết Unit ';
export const DAU_NOI = 'Luyện nói Unit ';
export const DAU_NOI_CK1 = '[Ôn nói CK1]';

/** Đọc các bước Ôn luyện Nói cuối HK1 đã đạt (tối đa 2 đề × 4 bước = 8 bước) từ danh sách bài nộp */
export function tienDoNoiCk1(submissions: StudentSubmission[], khoi: number) {
  const done = new Set<string>();
  const deDone: Record<1 | 2, Set<number>> = { 1: new Set(), 2: new Set() };
  if (khoi !== 6 && khoi !== 8) return { done, deDone, completed: 0, total: 0, ratio: 1 };
  for (const s of submissions) {
    const t = s.testTitle || '';
    if (!t.startsWith(DAU_NOI_CK1)) continue;
    if (s.grade && s.grade !== khoi) continue;
    const m = /Đề\s*([12])\s*-\s*Bước\s*([1-4])/.exec(t);
    if (m) {
      const d = Number(m[1]) as 1 | 2, b = Number(m[2]);
      done.add(`${d}-${b}`);
      deDone[d].add(b);
    }
  }
  return { done, deDone, completed: done.size, total: 8, ratio: done.size / 8 };
}

export const kyHienTai = (d = new Date()): KyId => {
  const m = d.getMonth() + 1;
  return m >= 8 && m <= 10 ? 'gk1' : m >= 11 || m === 1 ? 'ck1' : m <= 3 ? 'gk2' : 'ck2';
};
const dauNamHoc = (d = new Date()) => new Date(d.getMonth() + 1 >= 8 ? d.getFullYear() : d.getFullYear() - 1, 7, 1).getTime();
const khongDau = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const cao = (l: StudentSubmission[]) => (l.length ? Math.max(...l.map(x => Number(x.score) || 0)) : null);

/** Đề thi có đúng kì này không, đọc từ tên đề, ví dụ "ĐỀ KIỂM TRA CUỐI HỌC KÌ I - TIẾNG ANH 8" */
const dungKy = (title: string, loai: string, hk: number) => {
  const m = /(giua|cuoi)[^()\-]*?(?:ki|ky)\s*(ii|i|2|1)\b/.exec(khongDau(title));
  return !!m && m[1] === loai && (m[2] === 'ii' || m[2] === '2' ? 2 : 1) === hk;
};

export type BuocId = 'lyThuyet' | 'tuVung' | 'noi' | 'baiTap' | 'bai15' | 'nghe';
export const BUOC: { id: BuocId; ten: string; ngan: string }[] = [
  { id: 'lyThuyet', ten: 'Lý thuyết', ngan: 'Lý thuyết' },
  { id: 'tuVung', ten: 'Từ vựng', ngan: 'Từ vựng' },
  { id: 'noi', ten: 'Luyện nói', ngan: 'Nói' },
  { id: 'baiTap', ten: 'Bài tập SGK', ngan: 'Bài tập' },
  { id: 'nghe', ten: 'Luyện nghe', ngan: 'Nghe' },
  { id: 'bai15', ten: 'Bài 15 phút', ngan: '15 phút' },
];
/** kl = khối lượng kiến thức (số câu, số từ phải nắm); chiem = phần trăm của cả chỉ tiêu mà bước này đóng góp; active = bước có nằm trong lộ trình kì này không */
export interface O { diem: number | null; phan: number; xong: boolean; ghi: string; kl: number; chiem: number; active?: boolean }
export type UnitLt = { unit: number; ten: string; soTu: number; chuDiem: string[]; phanTram: number; chiem: number; trongTam?: boolean; buoc: Record<BuocId, O> };
const vn = (n: number) => n.toLocaleString('vi-VN');

/* Tỉ trọng CK1 chuẩn: 75% Unit 4–6 (trọng tâm), 25% Unit 1–3 (ôn lại) theo cả số nhiệm vụ lẫn khối lượng %. */
export const CK1_UNIT_ORDER = [4, 5, 1, 6, 2, 3];
export const CK1_ACTIVE_STEPS: Record<MucId, Record<number, BuocId[]>> = {
  5: {
    4: ['lyThuyet', 'tuVung', 'bai15'],
    5: ['lyThuyet', 'tuVung', 'bai15'],
    6: ['lyThuyet', 'tuVung', 'bai15'],
    1: ['lyThuyet'],
    2: ['lyThuyet'],
    3: ['lyThuyet'],
  },
  6: {
    4: ['lyThuyet', 'tuVung', 'baiTap', 'bai15'],
    5: ['lyThuyet', 'tuVung', 'baiTap', 'bai15'],
    6: ['lyThuyet', 'tuVung', 'baiTap', 'bai15'],
    1: ['lyThuyet'],
    2: ['lyThuyet'],
    3: ['lyThuyet', 'bai15'],
  },
  8: {
    4: ['lyThuyet', 'tuVung', 'baiTap', 'nghe', 'bai15'],
    5: ['lyThuyet', 'tuVung', 'baiTap', 'nghe', 'bai15'],
    6: ['lyThuyet', 'tuVung', 'baiTap', 'nghe', 'bai15'],
    1: ['lyThuyet', 'tuVung'],
    2: ['lyThuyet'],
    3: ['lyThuyet', 'bai15'],
  },
  9: {
    4: ['lyThuyet', 'tuVung', 'noi', 'baiTap', 'nghe', 'bai15'],
    5: ['lyThuyet', 'tuVung', 'noi', 'baiTap', 'nghe', 'bai15'],
    6: ['lyThuyet', 'tuVung', 'noi', 'baiTap', 'nghe', 'bai15'],
    1: ['lyThuyet', 'bai15'],
    2: ['lyThuyet', 'bai15'],
    3: ['lyThuyet', 'bai15'],
  },
};

/* Phần trăm chia theo khối lượng kiến thức thật của từng bài: Unit nhiều từ, nhiều chủ điểm ngữ pháp thì chiếm nhiều hơn.
   Lý thuyết 10 cho mỗi chủ điểm, từ vựng tính theo số từ của Unit, còn lại tính theo số câu phải làm. */
const KL = { chuDiem: 10, noi: 10, cauMoiPhan: 5, nghe: 5, bai15: 20, de: 40, ngay: 1 };
const unitTuVung = (khoi: number, u: number) => vocabularyService.getUnitsByGrade(khoi).find(x => x.unitNumber === u);

export function tinhLoTrinh(kyId: KyId, student: Pick<StudentProfile, 'grade' | 'studyDaily'>, submissions: StudentSubmission[], mucId?: number | null, deCo = 99) {
  const ky = KY.find(k => k.id === kyId)!;
  const muc = mucCua(mucId);
  const soDe = Math.min(muc.soDe, deCo);
  const tu = dauNamHoc();
  const subs = submissions.filter(s => new Date(s.submittedAt).getTime() >= tu && (!s.grade || !student.grade || s.grade === student.grade));
  const ten = (s: StudentSubmission) => s.testTitle || '';
  const khoi = student.grade || 0;
  const oDiem = (l: StudentSubmission[], nguong: number, kl: number, chu: (d: number) => string): O => {
    const d = cao(l), xong = d !== null && d >= nguong;
    return { diem: d, xong, phan: xong ? 1 : 0, ghi: d === null ? '' : chu(d), kl, chiem: 0 };
  };
  const unitOrder = kyId === 'ck1' ? CK1_UNIT_ORDER : ky.units;
  const units: UnitLt[] = unitOrder.map(u => {
    const sgk = subs.filter(s => s.testType === 'sgk_exercise' && s.unitNumber === u);
    const quiz = subs.filter(s => s.testType === 'online_quiz' && s.unitNumber === u && !ten(s).startsWith('['));
    const dau = (d: string) => sgk.filter(s => ten(s).startsWith(d));
    const baiTap = sgk.filter(s => ![DAU_TU_VUNG, DAU_LY_THUYET, DAU_NOI].some(d => ten(s).startsWith(d)));
    // Mỗi phần SGK chỉ tính một lần; làm "Toàn bộ 7 phần" đạt điểm thì coi như đủ
    const phanDat = new Set(baiTap.filter(s => Number(s.score) >= muc.diem).map(ten));
    const soPhan = [...phanDat].some(t => t.includes('Toàn bộ')) ? muc.baiTap : Math.min(muc.baiTap, phanDat.size);
    const chuDiem = lyThuyetCua(khoi, u).map(c => c.ten), tv = unitTuVung(khoi, u), soTu = tv?.wordCount || 0;
    const activeSet = kyId === 'ck1' ? new Set(CK1_ACTIVE_STEPS[muc.id][u] || []) : null;
    const buoc: Record<BuocId, O> = {
      lyThuyet: chuDiem.length ? oDiem(dau(DAU_LY_THUYET), muc.lyThuyet * 2, chuDiem.length * KL.chuDiem, d => `${Math.round(d / 2)}/5`) : { diem: null, phan: 1, xong: true, ghi: '', kl: 0, chiem: 0 },
      tuVung: oDiem(dau(DAU_TU_VUNG), muc.tuVung, soTu || 15, d => `${Math.round(d * 10)}%`),
      noi: oDiem(dau(DAU_NOI), muc.noi, KL.noi, d => `${Math.round(d * 10)}%`),
      baiTap: { diem: cao(baiTap), phan: soPhan / muc.baiTap, xong: soPhan >= muc.baiTap, ghi: baiTap.length ? `${soPhan}/${muc.baiTap}` : '', kl: muc.baiTap * KL.cauMoiPhan, chiem: 0 },
      nghe: oDiem(quiz.filter(s => ten(s).startsWith('Luyện nghe')), muc.nghe, KL.nghe, vn),
      bai15: oDiem(quiz.filter(s => !ten(s).startsWith('Luyện nghe')), muc.diem, KL.bai15, vn),
    };
    if (activeSet) {
      for (const b of BUOC) {
        const isActive = activeSet.has(b.id);
        buoc[b.id].active = isActive;
        if (!isActive) {
          buoc[b.id].kl = 0;
          buoc[b.id].xong = true;
          buoc[b.id].phan = 1;
        }
      }
    } else {
      for (const b of BUOC) buoc[b.id].active = true;
    }
    const kl = BUOC.reduce((a, b) => a + buoc[b.id].kl, 0);
    return {
      unit: u,
      ten: (tv?.title || '').replace(/^Unit \d+:\s*/, ''),
      soTu,
      chuDiem,
      trongTam: kyId === 'ck1' ? u >= 4 : undefined,
      buoc,
      chiem: kl,
      phanTram: kl ? Math.round((BUOC.reduce((a, b) => a + buoc[b.id].phan * buoc[b.id].kl, 0) / kl) * 100) : 100,
    };
  });
  // Chuẩn hóa tỉ trọng khối lượng CK1: đúng 75% Unit 4-6 và 25% Unit 1-3
  if (kyId === 'ck1') {
    const sum46 = units.filter(u => u.unit >= 4).reduce((a, u) => a + u.chiem, 0) || 1;
    const sum13 = units.filter(u => u.unit <= 3).reduce((a, u) => a + u.chiem, 0) || 1;
    for (const u of units) {
      const targetGroupKl = u.unit >= 4 ? 225 : 75;
      const baseGroupKl = u.unit >= 4 ? sum46 : sum13;
      const scale = targetGroupKl / baseGroupKl;
      for (const b of BUOC) {
        if (u.buoc[b.id].active !== false) {
          u.buoc[b.id].kl = u.buoc[b.id].kl * scale;
        }
      }
      u.chiem = BUOC.reduce((a, b) => a + u.buoc[b.id].kl, 0);
      u.phanTram = u.chiem ? Math.round((BUOC.reduce((a, b) => a + u.buoc[b.id].phan * u.buoc[b.id].kl, 0) / u.chiem) * 100) : 100;
    }
  }
  const deThi = subs.filter(s => s.testType === 'gk_ck_exam' && dungKy(ten(s), ky.loai, ky.hk));
  // Làm lại cùng một mã đề chỉ tính một lần
  const deDat = Math.min(soDe, new Set(deThi.filter(s => Number(s.score) >= muc.diem).map(ten)).size);
  const ngay = Math.min(muc.soNgay, Object.entries(student.studyDaily || {}).filter(([d, m]) => m >= PHUT_MOI_NGAY && new Date(d + 'T00:00:00').getTime() >= tu).length);
  const klDe = soDe * KL.de, klNgay = muc.soNgay * KL.ngay;
  const coNoiCk1 = kyId === 'ck1' && (khoi === 6 || khoi === 8);
  const noiCk1Info = coNoiCk1 ? tienDoNoiCk1(subs, khoi) : null;
  const klNoiCk1 = coNoiCk1 ? 40 : 0;
  const klTong = units.reduce((a, u) => a + u.chiem, 0) + klDe + klNgay + klNoiCk1;
  const pt = (x: number) => Math.round((x / klTong) * 1000) / 10;
  // Từng phần tính riêng để học sinh thấy mình thiếu phần nào
  const phan: { id: BuocId | 'de' | 'ngay' | 'noiCk1'; ten: string; chiem: number; v: number }[] = BUOC.map(b => { const kl = units.reduce((a, u) => a + u.buoc[b.id].kl, 0); return { id: b.id, ten: b.ten, chiem: pt(kl), v: kl ? units.reduce((a, u) => a + u.buoc[b.id].phan * u.buoc[b.id].kl, 0) / kl : 1 }; });
  if (noiCk1Info) phan.push({ id: 'noiCk1', ten: 'Ôn Nói cuối HK1', chiem: pt(klNoiCk1), v: noiCk1Info.ratio });
  if (soDe > 0) phan.push({ id: 'de', ten: `Đề ${ky.ten.charAt(0).toLowerCase()}${ky.ten.slice(1)}`, chiem: pt(klDe), v: deDat / soDe });
  phan.push({ id: 'ngay', ten: 'Chuyên cần', chiem: pt(klNgay), v: ngay / muc.soNgay });
  const tong = phan.reduce((a, p) => a + p.v * p.chiem, 0) / phan.reduce((a, p) => a + p.chiem, 0);
  const phanTram = phan.every(p => p.v >= 1) ? 100 : Math.min(99, Math.round(tong * 100));
  const klUnit = units.reduce((a, u) => a + u.chiem, 0);
  const on = Math.round(units.reduce((a, u) => a + u.phanTram * u.chiem, 0) / klUnit);
  for (const u of units) { for (const b of BUOC) u.buoc[b.id].chiem = pt(u.buoc[b.id].kl); u.chiem = pt(u.chiem); }
  const noiCk1 = noiCk1Info ? { completed: noiCk1Info.completed, total: noiCk1Info.total, ratio: noiCk1Info.ratio, chiem: pt(klNoiCk1) } : null;
  const u46Tasks = units.filter(u => u.unit >= 4).reduce((a, u) => a + BUOC.filter(b => u.buoc[b.id].active !== false).length, 0);
  const u13Tasks = units.filter(u => u.unit <= 3).reduce((a, u) => a + BUOC.filter(b => u.buoc[b.id].active !== false).length, 0);
  const u46W = units.filter(u => u.unit >= 4).reduce((a, u) => a + u.chiem, 0);
  const u13W = units.filter(u => u.unit <= 3).reduce((a, u) => a + u.chiem, 0);
  const totW = u46W + u13W || 1;
  const ck1Stats = kyId === 'ck1' ? {
    u46Tasks,
    u13Tasks,
    u46TaskPct: Math.round((u46Tasks / ((u46Tasks + u13Tasks) || 1)) * 1000) / 10,
    u13TaskPct: Math.round((u13Tasks / ((u46Tasks + u13Tasks) || 1)) * 1000) / 10,
    u46WeightPct: Math.round((u46W / totW) * 1000) / 10,
    u13WeightPct: Math.round((u13W / totW) * 1000) / 10,
  } : null;
  return { ky, muc, units, soDe, deDat, deCao: cao(deThi), ngay, phan, phanTram, on, noiCk1, ck1Stats };
}
export type LoTrinhKq = ReturnType<typeof tinhLoTrinh>;

/** Việc nên làm tiếp: đi lần lượt từng Unit (CK1 ưu tiên Unit 4–6 trước, xen kẽ Unit 1–3), rồi ôn nói CK1, cuối cùng là đề thi */
export function viecTiep(lt: LoTrinhKq, soViec = 3): { unit: number; buoc: BuocId | 'de' | 'noiCk1' }[] {
  const ra: { unit: number; buoc: BuocId | 'de' | 'noiCk1' }[] = [];
  for (const u of lt.units) for (const b of BUOC) if (u.buoc[b.id].active !== false && !u.buoc[b.id].xong) ra.push({ unit: u.unit, buoc: b.id });
  if (lt.noiCk1 && lt.noiCk1.ratio < 1) ra.push({ unit: 0, buoc: 'noiCk1' });
  if (lt.deDat < lt.soDe) {
    if (lt.on >= NEN_LAM_DE) ra.unshift({ unit: 0, buoc: 'de' }); else ra.push({ unit: 0, buoc: 'de' });
  }
  return ra.slice(0, soViec);
}

/** Bài đã làm nhưng điểm còn thấp: chưa đạt chỉ tiêu thì phải học lại, đạt sát mức (dưới 8) thì nên ôn thêm cho chắc */
export function canHocLai(lt: LoTrinhKq): { unit: number; buoc: BuocId; ghi: string; chuaDat: boolean; chiem: number }[] {
  const ra = lt.units.flatMap(u => BUOC.filter(b => u.buoc[b.id].active !== false && u.buoc[b.id].diem !== null && (!u.buoc[b.id].xong || u.buoc[b.id].diem! < 8)).map(b => ({ unit: u.unit, buoc: b.id, ghi: b.id === 'baiTap' ? `cao nhất ${vn(u.buoc.baiTap.diem!)} điểm` : u.buoc[b.id].ghi, chuaDat: !u.buoc[b.id].xong, chiem: u.buoc[b.id].chiem })));
  return ra.sort((a, b) => Number(b.chuaDat) - Number(a.chuaDat) || b.chiem - a.chiem);
}
/** Bài chưa học lần nào, gom theo Unit */
export const chuaHoc = (lt: LoTrinhKq) => lt.units.map(u => ({ unit: u.unit, buoc: BUOC.filter(b => u.buoc[b.id].active !== false && u.buoc[b.id].diem === null && !u.buoc[b.id].xong).map(b => b.id), chiem: BUOC.reduce((a, b) => a + (u.buoc[b.id].active !== false && u.buoc[b.id].diem === null && !u.buoc[b.id].xong ? u.buoc[b.id].chiem : 0), 0) })).filter(x => x.buoc.length);

/** Lời động viên theo phần trăm, không khen khi chưa làm gì */
export function loiDongVien(p: number, tenMuc: string): string {
  if (p >= 100) return `Em đã hoàn thành chỉ tiêu ${tenMuc}. Thầy Thành khen em! Em thử nâng lên mức cao hơn nhé.`;
  if (p >= 75) return 'Em sắp về đích rồi, chỉ còn vài bài nữa. Cố lên!';
  if (p >= 50) return 'Em đã đi quá nửa đường. Cứ đều mỗi ngày một ít là đạt.';
  if (p >= 25) return 'Em đang học rất đều. Bài nào chưa đạt thì làm lại, điểm cao nhất được tính.';
  if (p > 0) return 'Khởi đầu tốt. Mỗi ngày em làm 2–3 việc là phần trăm sẽ tăng đều.';
  return 'Em bắt đầu từ việc đầu tiên bên dưới, chỉ khoảng 5 phút.';
}

/** Số ngày học liên tiếp tính đến hôm nay (hoặc hôm qua nếu hôm nay chưa học) */
export function chuoiNgay(daily: Record<string, number> | undefined, now = new Date()): number {
  const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const co = (d: Date) => (daily?.[key(d)] || 0) >= PHUT_MOI_NGAY;
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!co(d)) d.setDate(d.getDate() - 1);
  let n = 0;
  while (co(d)) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/* ================= HSG ================= */
const diemDe = (ma: string, progress: HsgProgress, submissions: StudentSubmission[]) => {
  const [g, n] = ma.split('-');
  const tren = cao(submissions.filter(s => s.testType === 'hsg_exam' && s.testTitle?.startsWith(`[Đề HSG ${g}] Đề ${+n} `)));
  const may = progress.data.exams[ma]?.best;
  return may === undefined && tren === null ? null : Math.max(may ?? 0, tren ?? 0);
};
/** Phần trăm một tuần: đề phải nộp và đạt chỉ tiêu điểm, bài tập phải làm từ 80% số câu */
export function tuanHsg(w: HsgWeek, index: HsgIndex, progress: HsgProgress, submissions: StudentSubmission[], dat = 5) {
  const de = w.de.map(ma => { const d = diemDe(ma, progress, submissions); return { ma, diem: d, phan: d === null ? 0 : d >= dat ? 1 : 0.5 }; });
  const bt = w.bt.map(id => {
    const kind = id.slice(0, 2) as 'cd' | 'np' | 'wf';
    const u = index[kind].find(x => x.id === id.slice(3));
    let lam = 0, tong = 0;
    u?.s.forEach((s, i) => { tong += s[1]; lam += progress.setScore(`${kind}-${u.id}-${i}`).done; });
    return { id, phan: tong ? Math.min(1, lam / (tong * 0.8)) : 0, kl: Math.round(tong * 0.8) };
  });
  // Khối lượng tính theo số câu phải làm
  const klDe = de.map(d => index.exams.find(e => e.id === d.ma)?.q || 80);
  const all = [...de.map((d, i) => ({ phan: d.phan, kl: klDe[i] })), ...bt];
  const kl = all.reduce((a, x) => a + x.kl, 0), dat100 = all.length > 0 && all.every(x => x.phan >= 1);
  const phanTram = dat100 ? 100 : kl ? Math.min(99, Math.round((all.reduce((a, x) => a + x.phan * x.kl, 0) / kl) * 100)) : 0;
  return { phanTram, de, bt, kl };
}
/** Lớp 6–7 chưa có đề trong bộ 20 tuần (đề là HSG 8–9) nên chỉ đi theo chuyên đề và bài tập */
export const keHoachHsg = (index: HsgIndex, khoi?: number): HsgWeek[] =>
  khoi === 6 || khoi === 7 ? index.plan.filter(w => w.bt.length).map((w, i) => ({ ...w, w: i + 1, de: [] })) : index.plan;
export function loTrinhHsg(index: HsgIndex, progress: HsgProgress, submissions: StudentSubmission[], mucId?: number | null, khoi?: number) {
  const dat = mucCua(mucId).diem;
  const tuan = keHoachHsg(index, khoi).map(w => ({ w, ...tuanHsg(w, index, progress, submissions, dat) }));
  const xong = tuan.filter(t => t.phanTram === 100).length, klTong = tuan.reduce((a, t) => a + t.kl, 0);
  const phanTram = xong === tuan.length ? 100 : Math.min(99, Math.round(tuan.reduce((a, t) => a + t.phanTram * t.kl, 0) / (klTong || 1)));
  const lamLai = tuan.flatMap(t => t.de.filter(d => d.diem !== null && d.diem < dat).map(d => ({ ...d, tuan: t.w.w })));
  return { tuan, xong, phanTram, dat, klTong, lamLai, tiep: tuan.find(t => t.phanTram < 100) };
}
