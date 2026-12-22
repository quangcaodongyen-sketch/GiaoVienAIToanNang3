// Lộ trình học tập: phần trăm được tính từ bài học sinh đã làm thật, chỉ bài ĐẠT mục tiêu mới được tính.
import type { StudentProfile, StudentSubmission } from './studentGradebookService';
import type { HsgIndex, HsgWeek, HsgProgress } from '../components/hsg/hsgCore';

export type KyId = 'gk1' | 'ck1' | 'gk2' | 'ck2';
export const KY: { id: KyId; ten: string; units: number[]; loai: 'giua' | 'cuoi'; hk: 1 | 2 }[] = [
  { id: 'gk1', ten: 'Giữa kì I', units: [1, 2, 3], loai: 'giua', hk: 1 },
  { id: 'ck1', ten: 'Cuối kì I', units: [1, 2, 3, 4, 5, 6], loai: 'cuoi', hk: 1 },
  { id: 'gk2', ten: 'Giữa kì II', units: [7, 8, 9], loai: 'giua', hk: 2 },
  { id: 'ck2', ten: 'Cuối kì II', units: [7, 8, 9, 10, 11, 12], loai: 'cuoi', hk: 2 },
];
export const MUC_TIEU = [
  { diem: 6.5, ten: 'Khá', nghe: 6 },
  { diem: 8, ten: 'Giỏi', nghe: 8 },
  { diem: 9, ten: 'Xuất sắc', nghe: 10 },
];
export const SO_DE = 2;
export const SO_NGAY = 10;
export const PHUT_MOI_NGAY = 10;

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

export interface Muc { diem: number | null; xong: boolean }
export function tinhLoTrinh(kyId: KyId, student: Pick<StudentProfile, 'grade' | 'studyDaily'>, submissions: StudentSubmission[], mucTieu = 6.5, soDe = SO_DE) {
  const ky = KY.find(k => k.id === kyId)!;
  const nguong = MUC_TIEU.find(m => m.diem === mucTieu) || MUC_TIEU[0];
  const tu = dauNamHoc();
  const subs = submissions.filter(s => new Date(s.submittedAt).getTime() >= tu && (!s.grade || !student.grade || s.grade === student.grade));
  const units = ky.units.map(u => {
    const cua = subs.filter(s => s.testType === 'online_quiz' && s.unitNumber === u && !s.testTitle?.startsWith('['));
    const b = cao(cua.filter(s => !s.testTitle?.startsWith('Luyện nghe')));
    const n = cao(cua.filter(s => s.testTitle?.startsWith('Luyện nghe')));
    return { unit: u, bai: { diem: b, xong: b !== null && b >= nguong.diem } as Muc, nghe: { diem: n, xong: n !== null && n >= nguong.nghe } as Muc };
  });
  const deThi = subs.filter(s => s.testType === 'gk_ck_exam' && dungKy(s.testTitle || '', ky.loai, ky.hk));
  // Làm lại cùng một mã đề chỉ tính một lần
  const deDat = Math.min(soDe, new Set(deThi.filter(s => Number(s.score) >= nguong.diem).map(s => s.testTitle)).size);
  const ngay = Math.min(SO_NGAY, Object.entries(student.studyDaily || {}).filter(([d, m]) => m >= PHUT_MOI_NGAY && new Date(d + 'T00:00:00').getTime() >= tu).length);
  const tong = units.length * 2 + soDe + 1;
  const diem = units.reduce((a, u) => a + (u.bai.xong ? 1 : 0) + (u.nghe.xong ? 1 : 0), 0) + deDat + ngay / SO_NGAY;
  const phanTram = diem >= tong ? 100 : Math.min(99, Math.round((diem / tong) * 100));
  return { ky, nguong, units, soDe, deDat, deCao: cao(deThi), ngay, phanTram };
}

/* ================= HSG ================= */
export const HSG_DIEM_DAT = 5;

const diemDe = (ma: string, progress: HsgProgress, submissions: StudentSubmission[]) => {
  const [g, n] = ma.split('-');
  const tren = cao(submissions.filter(s => s.testType === 'hsg_exam' && s.testTitle?.startsWith(`[Đề HSG ${g}] Đề ${+n} `)));
  const may = progress.data.exams[ma]?.best;
  return may === undefined && tren === null ? null : Math.max(may ?? 0, tren ?? 0);
};
/** Phần trăm một tuần: đề phải nộp và đạt từ 5 điểm, bài tập phải làm từ 80% số câu */
export function tuanHsg(w: HsgWeek, index: HsgIndex, progress: HsgProgress, submissions: StudentSubmission[]) {
  const de = w.de.map(ma => { const d = diemDe(ma, progress, submissions); return { ma, diem: d, phan: d === null ? 0 : d >= HSG_DIEM_DAT ? 1 : 0.5 }; });
  const bt = w.bt.map(id => {
    const kind = id.slice(0, 2) as 'cd' | 'np' | 'wf';
    const u = index[kind].find(x => x.id === id.slice(3));
    let lam = 0, tong = 0;
    u?.s.forEach((s, i) => { tong += s[1]; lam += progress.setScore(`${kind}-${u.id}-${i}`).done; });
    return { id, phan: tong ? Math.min(1, lam / (tong * 0.8)) : 0 };
  });
  const all = [...de, ...bt];
  const tong = all.reduce((a, x) => a + x.phan, 0);
  const phanTram = all.length && tong >= all.length ? 100 : all.length ? Math.min(99, Math.round((tong / all.length) * 100)) : 0;
  return { phanTram, de };
}
export function loTrinhHsg(index: HsgIndex, progress: HsgProgress, submissions: StudentSubmission[]) {
  const tuan = index.plan.map(w => ({ w, ...tuanHsg(w, index, progress, submissions) }));
  const xong = tuan.filter(t => t.phanTram === 100).length;
  const phanTram = xong === tuan.length ? 100 : Math.min(99, Math.round(tuan.reduce((a, t) => a + t.phanTram, 0) / (tuan.length || 1)));
  return { tuan, xong, phanTram, tiep: tuan.find(t => t.phanTram < 100) };
}
