import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import type { StudentProfile, StudentSubmission } from '../services/studentGradebookService';
import { KY, MUC_TIEU, PHUT_MOI_NGAY, SO_DE, SO_NGAY, HSG_DIEM_DAT, kyHienTai, loTrinhHsg, tinhLoTrinh, type KyId } from '../services/loTrinh';
import { HsgProgress, loadJson, type HsgIndex } from './hsg/hsgCore';

const vn = (n: number) => n.toLocaleString('vi-VN');
const thuong = (s: string) => s.charAt(0).toLowerCase() + s.slice(1); // giữ số La Mã viết hoa
const Thanh: React.FC<{ v: number; mau: string; ten: string }> = ({ v, mau, ten }) => (
  <div role="progressbar" aria-label={ten} aria-valuemin={0} aria-valuemax={100} aria-valuenow={v} className="h-4 rounded-full bg-slate-200 overflow-hidden">
    <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${v}%`, background: v === 100 ? '#047857' : mau }} />
  </div>
);

interface Props {
  student: StudentProfile;
  submissions: StudentSubmission[];
  onTest: (unit: number) => void;
  onVocab: () => void;
  onExam: () => void;
  onHsg: () => void;
}

/** Lộ trình giữa kì, cuối kì cho học sinh: mục tiêu, việc cần làm, phần trăm đã đạt */
export const LoTrinh: React.FC<Props> = ({ student, submissions, onTest, onVocab, onExam, onHsg }) => {
  const khoaMucTieu = `gvai_muc_tieu_${student.id}`;
  const [ky, setKy] = useState<KyId>(kyHienTai());
  const [mucTieu, setMucTieu] = useState(() => { try { return Number(localStorage.getItem(khoaMucTieu)) || 6.5; } catch { return 6.5; } });
  const chonMucTieu = (d: number) => { setMucTieu(d); try { localStorage.setItem(khoaMucTieu, String(d)); } catch { /* không nhớ được cũng không sao */ } };
  // Số đề yêu cầu không được nhiều hơn số đề đang có trên web cho đúng kì, đúng khối
  const [coDe, setCoDe] = useState<{ ky: KyId; so: number } | null>(null);
  useEffect(() => {
    let con = true;
    fetch(`/data/officialExams_${ky}.json`).then(r => (r.ok ? r.json() : Promise.reject())).then(d => { if (con) setCoDe({ ky, so: Object.keys(d?.[String(student.grade)] || {}).length }); }).catch(() => { /* mất mạng: giữ nguyên yêu cầu */ });
    return () => { con = false; };
  }, [ky, student.grade]);
  const lt = tinhLoTrinh(ky, student, submissions, mucTieu, coDe?.ky === ky ? Math.min(SO_DE, coDe.so) : SO_DE);

  const chuaBai = lt.units.find(u => !u.bai.xong), chuaNghe = lt.units.find(u => !u.nghe.xong);
  const tiep = chuaBai && (!chuaNghe || chuaBai.unit <= chuaNghe.unit)
    ? { chu: `Ôn từ vựng rồi làm bài 15 phút Unit ${chuaBai.unit}, đạt từ ${vn(lt.nguong.diem)} điểm`, go: () => onTest(chuaBai.unit) }
    : chuaNghe ? { chu: `Luyện nghe Unit ${chuaNghe.unit}, đạt từ ${vn(lt.nguong.nghe)} điểm`, go: () => onTest(chuaNghe.unit) }
    : lt.deDat < lt.soDe ? { chu: `Làm đề ${thuong(lt.ky.ten)}, đạt từ ${vn(lt.nguong.diem)} điểm`, go: onExam }
    : null;

  const nut = 'min-h-[44px] rounded-xl border-2 px-3 py-1.5 text-left font-bold text-[15px] cursor-pointer';
  const oMuc = (xong: boolean, diem: number | null) => (xong ? 'border-emerald-700 bg-emerald-50 text-emerald-900' : diem !== null ? 'border-amber-600 bg-amber-50 text-amber-900' : 'border-slate-300 bg-white text-slate-800');

  return (
    <section className="rounded-2xl bg-white border-2 border-[#1d4ed8] p-4 sm:p-5 space-y-4" aria-label="Lộ trình học tập">
      <div>
        <h3 className="text-xl font-extrabold text-[#10245c]">Lộ trình của em</h3>
        <p className="text-base text-slate-700">Mỗi Unit: ôn từ vựng, làm bài 15 phút, luyện nghe. {lt.soDe > 0 && `Sau đó làm đề ${thuong(lt.ky.ten)}. `}Chỉ bài đạt mục tiêu mới được tính.</p>
      </div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn kì">
        {KY.map(k => <button key={k.id} type="button" aria-pressed={ky === k.id} onClick={() => setKy(k.id)} className={`${nut} ${ky === k.id ? 'border-[#1d4ed8] bg-[#1d4ed8] text-white' : 'border-slate-300 bg-white'}`}>{k.ten}</button>)}
      </div>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Mục tiêu điểm">
        <span className="font-bold">Mục tiêu của em:</span>
        {MUC_TIEU.map(m => <button key={m.diem} type="button" aria-pressed={mucTieu === m.diem} onClick={() => chonMucTieu(m.diem)} className={`${nut} ${mucTieu === m.diem ? 'border-[#c2410c] bg-[#c2410c] text-white' : 'border-slate-300 bg-white'}`}>{m.ten} ({vn(m.diem)})</button>)}
      </div>
      <div>
        <p className="flex items-baseline justify-between gap-3"><b className="text-lg">{lt.phanTram === 100 ? 'Đã đạt chỉ tiêu' : 'Đang thực hiện'}</b><b className="text-3xl font-black tabular-nums text-[#10245c]">{lt.phanTram}%</b></p>
        <Thanh v={lt.phanTram} mau="#1d4ed8" ten={`Tiến độ ${lt.ky.ten}`} />
      </div>
      {tiep && <button type="button" onClick={tiep.go} className="w-full min-h-[52px] rounded-xl bg-[#047857] text-white font-extrabold text-lg px-4 py-2 cursor-pointer">Làm tiếp: {tiep.chu}</button>}
      <ul className="divide-y divide-slate-200">
        {lt.units.map(u => (
          <li key={u.unit} className="py-2.5 grid grid-cols-[auto_1fr_1fr] sm:grid-cols-[90px_auto_auto_auto] items-center gap-2 sm:justify-start">
            <b className="text-base whitespace-nowrap">Unit {u.unit}</b>
            <button type="button" onClick={() => onTest(u.unit)} className={`${nut} ${oMuc(u.bai.xong, u.bai.diem)}`}>{u.bai.xong && <Check className="inline w-4 h-4 mr-1" />}Bài 15 phút{u.bai.diem !== null ? `: ${vn(u.bai.diem)}` : ''}</button>
            <button type="button" onClick={() => onTest(u.unit)} className={`${nut} ${oMuc(u.nghe.xong, u.nghe.diem)}`}>{u.nghe.xong && <Check className="inline w-4 h-4 mr-1" />}Nghe{u.nghe.diem !== null ? `: ${vn(u.nghe.diem)}` : ''}</button>
            <button type="button" onClick={onVocab} className="col-start-2 sm:col-start-auto min-h-[40px] text-left sm:px-2 text-[15px] font-semibold text-[#1d4ed8] underline cursor-pointer">Từ vựng</button>
          </li>
        ))}
      </ul>
      <div className="grid sm:grid-cols-2 gap-2">
        {lt.soDe > 0
          ? <button type="button" onClick={onExam} className={`${nut} ${oMuc(lt.deDat >= lt.soDe, lt.deCao)}`}>Đề {thuong(lt.ky.ten)} đạt mục tiêu: {lt.deDat}/{lt.soDe}{lt.deCao !== null ? ` (cao nhất ${vn(lt.deCao)})` : ''}</button>
          : <p className={`${nut} !cursor-default border-slate-300 bg-slate-50 text-slate-700`}>Chưa có đề {thuong(lt.ky.ten)} lớp {student.grade} trên web, nên chưa tính phần này.</p>}
        <p className={`${nut} !cursor-default ${oMuc(lt.ngay >= SO_NGAY, lt.ngay || null)}`}>Chuyên cần: {lt.ngay}/{SO_NGAY} ngày học từ {PHUT_MOI_NGAY} phút</p>
      </div>
      {(student.grade === 8 || student.grade === 9) && <TheHsg student={student} submissions={submissions} onHsg={onHsg} />}
    </section>
  );
};

const TheHsg: React.FC<{ student: StudentProfile; submissions: StudentSubmission[]; onHsg: () => void }> = ({ student, submissions, onHsg }) => {
  const [index, setIndex] = useState<HsgIndex | null>(null);
  useEffect(() => { loadJson<HsgIndex>('index.json').then(setIndex).catch(() => setIndex(null)); }, []);
  if (!index) return null;
  const h = loTrinhHsg(index, new HsgProgress(student.id), submissions);
  return (
    <button type="button" onClick={onHsg} className="w-full text-left rounded-xl border-2 border-[#b91c1c] p-3 cursor-pointer">
      <span className="flex items-baseline justify-between gap-3"><b className="text-lg text-[#10245c]">Lộ trình ôn thi HSG, {index.plan.length} tuần</b><b className="text-2xl font-black tabular-nums">{h.phanTram}%</b></span>
      <Thanh v={h.phanTram} mau="#b91c1c" ten="Tiến độ ôn thi HSG" />
      <span className="block mt-1 text-[15px] text-slate-700">{h.tiep ? `Học tiếp tuần ${h.tiep.w.w}: ${h.tiep.w.t}. Đề cần đạt từ ${HSG_DIEM_DAT} điểm.` : 'Em đã hoàn thành cả lộ trình.'}</span>
    </button>
  );
};
