import React, { useEffect, useMemo, useState } from 'react';
import { DeCuongKy } from './DeCuongKy';
import { Check, ChevronDown, ChevronRight, Flame } from 'lucide-react';
import type { StudentProfile, StudentSubmission } from '../services/studentGradebookService';
import {
  BUOC, KY, MUC_TIEU, canHocLai, chuaHoc, NEN_LAM_DE, PHUT_MOI_NGAY, chuoiNgay, kyHienTai, loTrinhHsg, loiDongVien, mucCua, tinhLoTrinh, viecTiep,
  type BuocId, type KyId, type Muc,
} from '../services/loTrinh';
import { CK1_FOCUS_BY_GRADE, getCk1TaskMeta, goiYLichOnCk1 } from '../data/ck1LoTrinhMeta';
import { HsgProgress, loadJson, type HsgIndex } from './hsg/hsgCore';

const vn = (n: number) => n.toLocaleString('vi-VN');
const thuong = (s: string) => s.charAt(0).toLowerCase() + s.slice(1); // giữ số La Mã viết hoa
const Thanh: React.FC<{ v: number; mau: string; ten: string; nho?: boolean }> = ({ v, mau, ten, nho }) => (
  <div role="progressbar" aria-label={ten} aria-valuemin={0} aria-valuemax={100} aria-valuenow={v} className={`${nho ? 'h-2' : 'h-4'} rounded-full bg-slate-200 overflow-hidden`}>
    <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${v}%`, background: v >= 100 ? '#047857' : mau }} />
  </div>
);

/** Phần đầu chung của hai chương trình: chỉ tiêu, phần trăm, lời động viên */
const Dau: React.FC<{ student: StudentProfile; ten: string; muc: Muc; p: number; mau: string; onDoi: () => void; onNang: (m: number) => void }> = ({ student, ten, muc, p, mau, onDoi, onNang }) => {
  const chuoi = chuoiNgay(student.studyDaily);
  const tren = MUC_TIEU[MUC_TIEU.findIndex(m => m.id === muc.id) + 1];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div>
          <p className="font-semibold text-slate-600">{ten}</p>
          <h3 className="text-2xl font-black text-[#10245c]">Chỉ tiêu: {muc.ten}</h3>
        </div>
        <button type="button" onClick={onDoi} className="min-h-[44px] font-bold text-[#1d4ed8] underline underline-offset-4 cursor-pointer">Đổi chỉ tiêu</button>
      </div>
      <div>
        <p className="flex items-baseline justify-between gap-3"><b>{p >= 100 ? 'Đã đạt chỉ tiêu' : 'Em đã hoàn thành'}</b><b className="text-4xl font-black tabular-nums" style={{ color: p >= 100 ? '#047857' : mau }}>{p}%</b></p>
        <Thanh v={p} mau={mau} ten="Tiến độ chỉ tiêu" />
      </div>
      <p className="text-slate-800">{loiDongVien(p, muc.ten)}</p>
      {chuoi >= 2 && <p className="inline-flex items-center gap-1.5 font-bold text-[#c2410c]"><Flame className="w-5 h-5" /> Em đã học {chuoi} ngày liền, từ {PHUT_MOI_NGAY} phút mỗi ngày.</p>}
      {p >= 100 && tren && <button type="button" onClick={() => onNang(tren.id)} className="w-full min-h-[52px] rounded-xl bg-[#c2410c] text-white font-extrabold text-lg px-4 cursor-pointer">Nâng chỉ tiêu lên {tren.ten}</button>}
    </div>
  );
};

const MAU_BUOC: Record<BuocId | 'de' | 'noiCk1', string> = { lyThuyet: '#0f766e', tuVung: '#1d4ed8', noi: '#be185d', baiTap: '#6d28d9', nghe: '#0e7490', bai15: '#c2410c', de: '#b91c1c', noiCk1: '#be185d' };

export interface LoTrinhProps {
  student: StudentProfile;
  submissions: StudentSubmission[];
  onBuoc: (b: BuocId, unit: number) => void;
  onExam: () => void;
  onNoi: () => void;
  /** mở mục Ôn luyện Nói cuối HK1 (lớp 6, lớp 8) */
  onNoiCk1?: () => void;
  /** mở đề cương cuối kì 1 có bài làm và tệp tải về (lớp đã có) */
  onDeCuong?: () => void;
  onDoi: () => void;
  onNang: (m: number) => void;
}

/** Lộ trình Học Phổ thông: việc hôm nay, từng Unit đủ 5 bước, rồi đề thi */
export const LoTrinhPhoThong: React.FC<LoTrinhProps> = ({ student, submissions, onBuoc, onExam, onNoi, onNoiCk1, onDeCuong, onDoi, onNang }) => {
  const [ky, setKy] = useState<KyId>(kyHienTai());
  // Số đề yêu cầu không được nhiều hơn số đề đang có trên web cho đúng kì, đúng khối
  const [coDe, setCoDe] = useState<{ ky: KyId; so: number } | null>(null);
  useEffect(() => {
    let con = true;
    fetch(`/data/officialExams_${ky}.json`).then(r => (r.ok ? r.json() : Promise.reject())).then(d => { if (con) setCoDe({ ky, so: Object.keys(d?.[String(student.grade)] || {}).length }); }).catch(() => { /* mất mạng: giữ nguyên yêu cầu */ });
    return () => { con = false; };
  }, [ky, student.grade]);
  const lt = tinhLoTrinh(ky, student, submissions, student.targetLevel, coDe?.ky === ky ? coDe.so : undefined);
  const viec = viecTiep(lt);
  const baiNoi = submissions.filter(s => s.testTitle?.startsWith('[Kiểm tra nói]')), diemNoi = baiNoi.length ? Math.max(...baiNoi.map(s => Number(s.score) * 2)) : null;
  const lai = canHocLai(lt), chua = chuaHoc(lt);
  const [mo, setMo] = useState<number | null>(null);
  const [moDeCuong, setMoDeCuong] = useState(false);
  const [moLichOn, setMoLichOn] = useState(false);
  const dangMo = mo ?? viec.find(v => v.unit)?.unit ?? 0;
  const m = lt.muc;
  const isCk1 = ky === 'ck1';
  const ck1Focus = CK1_FOCUS_BY_GRADE[student.grade];
  const ck1Schedule = useMemo(() => (isCk1 ? goiYLichOnCk1(m.soNgay, student.grade) : []), [isCk1, m.soNgay, student.grade]);
  const yeuCau: Record<BuocId, string> = {
    lyThuyet: `đúng ${m.lyThuyet}/5 câu`, tuVung: `đúng ${m.tuVung * 10}%`, noi: `đọc đúng ${m.noi * 10}% số từ`, baiTap: `${m.baiTap} phần đạt ${vn(m.diem)} điểm`, nghe: `${m.nghe} điểm`, bai15: `${vn(m.diem)} điểm`,
  };
  const chu = (v: { unit: number; buoc: BuocId | 'de' | 'noiCk1' }) => v.buoc === 'de'
    ? { a: `Làm đề ${thuong(lt.ky.ten)}`, b: `Cần ${vn(m.diem)} điểm trở lên` }
    : v.buoc === 'noiCk1'
      ? { a: 'Ôn luyện Nói cuối HK1', b: `Đã đạt ${lt.noiCk1?.completed || 0}/${lt.noiCk1?.total || 8} bước (2 đề nói lớp ${student.grade})` }
      : { a: `${BUOC.find(b => b.id === v.buoc)!.ten} Unit ${v.unit}${isCk1 ? (v.unit >= 4 ? ' (Trọng tâm)' : ' (Ôn lại)') : ''}`, b: `Cần ${yeuCau[v.buoc]}` };

  const tenBuoc = (b: BuocId) => BUOC.find(x => x.id === b)!.ten;
  if (moDeCuong) return <DeCuongKy lt={lt} khoi={student.grade} yeuCau={yeuCau} onBuoc={onBuoc} onExam={onExam} onDong={() => { setMoDeCuong(false); window.scrollTo({ top: 0 }); }} />;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-white border-2 border-[#1d4ed8] p-4 sm:p-5 space-y-4" aria-label="Chỉ tiêu của em">
        <Dau student={student} ten={`Học Phổ thông, lớp ${student.grade}`} muc={m} p={lt.phanTram} mau="#1d4ed8" onDoi={onDoi} onNang={onNang} />
        <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Chọn kì">
          {KY.map(k => <button key={k.id} type="button" aria-pressed={ky === k.id} onClick={() => { setKy(k.id); setMo(null); }} className={`min-h-[46px] rounded-xl border-2 px-1 font-bold text-[15px] leading-tight cursor-pointer ${ky === k.id ? 'border-[#1d4ed8] bg-[#1d4ed8] text-white' : 'border-slate-300 bg-white text-slate-800'}`}>{k.ten}</button>)}
        </div>
      </section>

      {isCk1 && ck1Focus && (
        <section aria-label="Trọng tâm cuối kỳ 1" className="rounded-2xl bg-white border-2 border-[#10245c] p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xl font-black text-[#10245c]">Trọng tâm cuối kỳ 1 (Tiếng Anh {student.grade})</h3>
            {lt.ck1Stats && (
              <span className="px-3 py-1 rounded-full bg-[#dbeafe] text-[#10245c] text-xs sm:text-sm font-black">
                {vn(lt.ck1Stats.u46WeightPct)}% Unit 4–6 • {vn(lt.ck1Stats.u13WeightPct)}% Unit 1–3
              </span>
            )}
          </div>

          {lt.ck1Stats && (
            <div className="space-y-1.5">
              <div className="h-3 rounded-full bg-slate-200 overflow-hidden flex" aria-label="Tỉ trọng 75% Unit 4-6 và 25% Unit 1-3">
                <div className="h-full bg-[#1d4ed8]" style={{ width: `${lt.ck1Stats.u46WeightPct}%` }} />
                <div className="h-full bg-[#0f766e]" style={{ width: `${lt.ck1Stats.u13WeightPct}%` }} />
              </div>
              <p className="text-xs sm:text-sm text-slate-700 font-semibold">
                <span className="text-[#1d4ed8] font-bold">Trọng tâm Unit 4–6:</span> {lt.ck1Stats.u46Tasks} nhiệm vụ ({vn(lt.ck1Stats.u46TaskPct)}%) •{' '}
                <span className="text-[#0f766e] font-bold">Ôn lại Unit 1–3:</span> {lt.ck1Stats.u13Tasks} nhiệm vụ ({vn(lt.ck1Stats.u13TaskPct)}%)
              </p>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-[#f5f8ff] border border-[#bfd4f8] p-3 space-y-1">
              <p className="font-black text-[#10245c]">1. Trọng tâm Unit 4–6 (75% đề thi)</p>
              <p className="text-xs font-bold text-[#1d4ed8]">{ck1Focus.trongTamU46.units}</p>
              <p><b>Từ vựng:</b> {ck1Focus.trongTamU46.tuVung}</p>
              <p><b>Ngữ pháp:</b> {ck1Focus.trongTamU46.nguPhap}</p>
              <p><b>Phát âm:</b> {ck1Focus.trongTamU46.phatAm}</p>
            </div>
            <div className="rounded-xl bg-teal-50/70 border border-teal-200 p-3 space-y-1">
              <p className="font-black text-[#0f766e]">2. Ôn lại Unit 1–3 (25% đề thi)</p>
              <p className="text-xs font-bold text-[#0f766e]">{ck1Focus.onLaiU13.units}</p>
              <p><b>Từ vựng:</b> {ck1Focus.onLaiU13.tuVung}</p>
              <p><b>Ngữ pháp:</b> {ck1Focus.onLaiU13.nguPhap}</p>
              <p><b>Phát âm:</b> {ck1Focus.onLaiU13.phatAm}</p>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-2">
            <button
              type="button"
              aria-expanded={moLichOn}
              onClick={() => setMoLichOn(v => !v)}
              className="w-full min-h-[42px] flex items-center justify-between gap-2 text-left font-bold text-[#1d4ed8] cursor-pointer"
            >
              <span>Gợi ý lịch ôn theo ngày đến hết đợt thi ({m.soNgay} ngày, chỉ tiêu {m.ten})</span>
              <ChevronDown className={`w-5 h-5 shrink-0 transition-transform ${moLichOn ? 'rotate-180' : ''}`} />
            </button>
            {moLichOn && (
              <ul className="mt-2 space-y-1.5 text-sm">
                {ck1Schedule.map(item => (
                  <li key={item.ngay} className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                    <b className={`whitespace-nowrap ${item.loai === 'trongTam' ? 'text-[#1d4ed8]' : item.loai === 'onLai' ? 'text-[#0f766e]' : 'text-[#b91c1c]'}`}>
                      {item.ngay}:
                    </b>
                    <span className="text-slate-800">{item.noiDung}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {viec.length > 0 && (
        <section aria-label="Việc hôm nay">
          <h3 className="text-xl font-extrabold text-[#10245c] mb-2">Hôm nay em làm</h3>
          <ol className="space-y-2">
            {viec.map((v, i) => {
              const c = chu(v), mau = MAU_BUOC[v.buoc];
              const meta = isCk1 ? getCk1TaskMeta(student.grade, v.unit, v.buoc, m) : null;
              return (
              <li key={`${v.unit}${v.buoc}`}>
                <button type="button" onClick={() => (v.buoc === 'de' ? onExam() : v.buoc === 'noiCk1' ? (onNoiCk1 || onNoi)() : onBuoc(v.buoc, v.unit))} style={i === 0 ? { background: mau, borderColor: mau } : { borderColor: mau }} className={`w-full min-h-[64px] flex items-start gap-3 rounded-xl border-2 px-4 py-3 text-left cursor-pointer ${i === 0 ? 'text-white' : 'bg-white text-slate-900'}`}>
                  <span className="text-2xl font-black tabular-nums leading-none pt-0.5" style={i === 0 ? undefined : { color: mau }}>{i + 1}</span>
                  <span className="min-w-0 flex-1 space-y-1">
                    <b className="block text-lg leading-snug">{c.a}</b>
                    {meta ? (
                      <span className={`block text-[14px] leading-snug space-y-0.5 ${i === 0 ? 'text-white/95' : 'text-slate-700'}`}>
                        <span className="block"><b>Mục tiêu:</b> {meta.mucTieu}</span>
                        <span className="block"><b>Cần làm:</b> {meta.canLam}</span>
                        <span className="block"><b>Gợi ý:</b> {meta.goiY}</span>
                        <span className="block"><b>Đạt khi:</b> {meta.datKhi}</span>
                      </span>
                    ) : (
                      <span className="block">{c.b}</span>
                    )}
                  </span>
                  <ChevronRight className="w-6 h-6 shrink-0 mt-1" />
                </button>
              </li>
            ); })}
          </ol>
        </section>
      )}

      {lai.length > 0 && (
        <section aria-label="Bài nên học lại">
          <h3 className="text-xl font-extrabold text-[#9a3412]">Nên học lại cho chắc</h3>
          <p className="text-slate-700 mb-2">Các bài em đã làm nhưng điểm chưa cao. Web lấy lần điểm cao nhất.</p>
          <ul className="space-y-2">
            {lai.slice(0, 6).map(v => (
              <li key={`${v.unit}${v.buoc}`}><button type="button" onClick={() => onBuoc(v.buoc, v.unit)} className={`w-full min-h-[58px] flex items-center gap-3 rounded-xl border-2 bg-white px-4 py-2 text-left cursor-pointer ${v.chuaDat ? 'border-[#c2410c]' : 'border-amber-400'}`}>
                <span className="min-w-0 flex-1"><b className="block">{tenBuoc(v.buoc)} Unit {v.unit}: {v.ghi}</b><span className="block text-[15px] text-slate-700">{v.chuaDat ? `Chưa đạt, cần ${yeuCau[v.buoc]}. Đạt thì được thêm ${vn(v.chiem)}%.` : 'Đã đạt nhưng còn sát mức, ôn thêm cho chắc.'}</span></span>
                <b className="text-[#c2410c] whitespace-nowrap">Học lại</b>
              </button></li>
            ))}
          </ul>
        </section>
      )}

      {chua.length > 0 && (
        <section aria-label="Bài chưa học">
          <h3 className="text-xl font-extrabold text-[#10245c] mb-2">Bài em chưa học</h3>
          <ul className="rounded-xl bg-white border border-[#cddcf6] divide-y divide-[#e2eaf8]">
            {chua.map(c => (
              <li key={c.unit} className="px-4 py-2.5">
                <p className="flex justify-between gap-3"><b>Unit {c.unit}{isCk1 ? (c.unit >= 4 ? ' (Trọng tâm 75%)' : ' (Ôn lại 25%)') : ''}</b><span className="text-slate-600 whitespace-nowrap">còn {vn(Math.round(c.chiem * 10) / 10)}%</span></p>
                <p className="flex flex-wrap gap-x-4">{c.buoc.map(b => <button key={b} type="button" onClick={() => onBuoc(b, c.unit)} className="min-h-[40px] font-semibold text-[#1d4ed8] underline underline-offset-4 cursor-pointer">{tenBuoc(b)}</button>)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label="Đề cương ôn thi">
        <h3 className="text-xl font-extrabold text-[#10245c]">Đề cương ôn {thuong(lt.ky.ten)}</h3>
        <p className="text-slate-700">{isCk1 ? 'Thứ tự: trọng tâm Unit 4–6 (75%) trước, ôn lại Unit 1–3 (25%) xen kẽ, cuối cùng là Ôn luyện Nói và Đề tổng hợp.' : 'Phần trăm chia theo khối lượng kiến thức: Unit nhiều từ vựng và ngữ pháp thì chiếm nhiều hơn.'}</p>
        <button type="button" onClick={() => { setMoDeCuong(true); window.scrollTo({ top: 0 }); }} className="my-3 w-full min-h-[52px] rounded-xl bg-[#10245c] text-white font-extrabold text-lg px-4 cursor-pointer">Mở đề cương đầy đủ để ôn</button>
        <ul className="space-y-2">
          {lt.units.map(u => {
            const on = dangMo === u.unit;
            return (
              <li key={u.unit} className={`rounded-xl bg-white border-2 ${u.phanTram === 100 ? 'border-emerald-700' : on ? 'border-[#1d4ed8]' : 'border-[#cddcf6]'}`}>
                <button type="button" aria-expanded={on} onClick={() => setMo(on ? -1 : u.unit)} className="w-full min-h-[56px] px-4 py-2 flex items-center gap-3 text-left cursor-pointer">
                  <b className="text-lg whitespace-nowrap text-[#10245c]">
                    Unit {u.unit}
                    {isCk1 && (
                      <span className={`ml-1.5 inline-block px-2 py-0.5 rounded-full text-[11px] font-extrabold align-middle ${u.unit >= 4 ? 'bg-[#dbeafe] text-[#1d4ed8]' : 'bg-teal-50 text-[#0f766e]'}`}>
                        {u.unit >= 4 ? 'Trọng tâm' : 'Ôn lại'}
                      </span>
                    )}
                    <span className="block text-[14px] font-semibold text-slate-600">chiếm {vn(u.chiem)}%</span>
                  </b>
                  <span className="flex-1"><Thanh v={u.phanTram} mau={isCk1 && u.unit <= 3 ? '#0f766e' : '#1d4ed8'} ten={`Unit ${u.unit}`} nho /></span>
                  <b className="tabular-nums w-14 text-right">{u.phanTram}%</b>
                  <ChevronDown className={`w-5 h-5 shrink-0 ${on ? 'rotate-180' : ''}`} />
                </button>
                {on && (
                  <ul className="border-t border-[#cddcf6] divide-y divide-[#e2eaf8]">
                    <li className="px-4 py-2.5 bg-[#f5f8ff]"><b>{u.ten}</b><span className="block text-slate-700">{u.soTu} từ vựng. Ngữ pháp: {u.chuDiem.map(c => thuong(c)).join('; ') || 'ôn chung'}.</span></li>
                    {BUOC.filter(b => u.buoc[b.id].active !== false).map(b => {
                      const o = u.buoc[b.id];
                      const meta = isCk1 ? getCk1TaskMeta(student.grade, u.unit, b.id, m) : null;
                      return (
                      <li key={b.id}>
                        <button type="button" onClick={() => onBuoc(b.id, u.unit)} className="w-full min-h-[56px] px-4 py-2.5 flex items-start gap-3 text-left cursor-pointer hover:bg-[#eef4ff]">
                          <span className={`w-7 h-7 mt-0.5 shrink-0 rounded-full grid place-items-center border-2 ${o.xong ? 'bg-emerald-700 border-emerald-700 text-white' : 'border-slate-400'}`}>{o.xong && <Check className="w-4 h-4" />}</span>
                          <span className="min-w-0 flex-1 space-y-0.5">
                            <b className="block">{b.ten} <span className="text-xs font-semibold text-slate-500">({vn(o.chiem)}%)</span></b>
                            {meta ? (
                              <span className="block text-[14px] text-slate-700 leading-snug space-y-0.5">
                                <span className="block"><b>Mục tiêu:</b> {meta.mucTieu}</span>
                                <span className="block"><b>Cần làm:</b> {meta.canLam}</span>
                                <span className="block"><b>Gợi ý:</b> {meta.goiY}</span>
                                <span className="block"><b>Đạt khi:</b> {meta.datKhi}</span>
                              </span>
                            ) : (
                              <span className="block text-[15px] text-slate-600">Cần {yeuCau[b.id]}, được {vn(o.chiem)}%</span>
                            )}
                          </span>
                          <b className={`whitespace-nowrap pt-0.5 ${o.xong ? 'text-emerald-800' : o.ghi ? 'text-amber-800' : 'text-slate-500'}`}>{o.ghi || 'Chưa làm'}</b>
                        </button>
                      </li>
                    ); })}
                  </ul>
                )}
              </li>
            );
          })}
          {lt.noiCk1 && onNoiCk1 && (() => {
            const noiMeta = isCk1 ? getCk1TaskMeta(student.grade, 0, 'noiCk1', m) : null;
            return (
            <li>
              <button type="button" onClick={onNoiCk1} className={`w-full rounded-xl bg-white border-2 px-4 py-3 flex items-start gap-3 text-left cursor-pointer ${lt.noiCk1.ratio >= 1 ? 'border-emerald-700' : 'border-[#be185d]'}`}>
                <span className="min-w-0 flex-1 space-y-1">
                  <b className="block text-lg text-[#10245c]">Ôn luyện Nói cuối HK1 (lớp {student.grade}) <span className="text-sm font-semibold text-slate-600">• {vn(lt.noiCk1.chiem)}%</span></b>
                  {noiMeta ? (
                    <span className="block text-[14px] text-slate-700 leading-snug space-y-0.5">
                      <span className="block"><b>Mục tiêu:</b> {noiMeta.mucTieu}</span>
                      <span className="block"><b>Cần làm:</b> {noiMeta.canLam}</span>
                      <span className="block"><b>Gợi ý:</b> {noiMeta.goiY}</span>
                      <span className="block"><b>Đạt khi:</b> {noiMeta.datKhi}</span>
                    </span>
                  ) : (
                    <span className="block text-slate-700">2 đề ôn từng bước (Nghe – đọc theo, Gợi ý, Khung câu, Thi thử) + tải đề Word. Chiếm {vn(lt.noiCk1.chiem)}%.</span>
                  )}
                  <span className="block mt-1.5"><Thanh v={Math.round(lt.noiCk1.ratio * 100)} mau="#be185d" ten="Tiến độ Ôn luyện Nói cuối HK1" nho /></span>
                </span>
                <b className="whitespace-nowrap text-right text-[#be185d]">{lt.noiCk1.completed}/{lt.noiCk1.total} bước<span className="block text-[15px] font-semibold text-slate-600">{Math.round(lt.noiCk1.ratio * 100)}%</span></b>
              </button>
            </li>
            );
          })()}
          {lt.soDe > 0 && (() => {
            const deMeta = isCk1 ? getCk1TaskMeta(student.grade, 0, 'de', m) : null;
            return (
            <li>
              <button type="button" onClick={onExam} className={`w-full rounded-xl bg-white border-2 px-4 py-3 flex items-start gap-3 text-left cursor-pointer ${lt.deDat >= lt.soDe ? 'border-emerald-700' : 'border-[#b91c1c]'}`}>
                <span className="min-w-0 flex-1 space-y-1"><b className="block text-lg text-[#10245c]">Đề {thuong(lt.ky.ten)}</b>
                  {deMeta ? (
                    <span className="block text-[14px] text-slate-700 leading-snug space-y-0.5">
                      <span className="block"><b>Mục tiêu:</b> {deMeta.mucTieu}</span>
                      <span className="block"><b>Cần làm:</b> {deMeta.canLam}</span>
                      <span className="block"><b>Gợi ý:</b> {deMeta.goiY}</span>
                      <span className="block"><b>Đạt khi:</b> {deMeta.datKhi}</span>
                    </span>
                  ) : (
                    <span className="block text-slate-700">Cần {lt.soDe} đề khác nhau đạt {vn(m.diem)} điểm.{lt.on < NEN_LAM_DE ? ` Em nên ôn các Unit đạt ${NEN_LAM_DE}% trước (đang ${lt.on}%).` : ''}</span>
                  )}
                </span>
                <b className="whitespace-nowrap text-right">{lt.deDat}/{lt.soDe} đề{lt.deCao !== null && <span className="block text-[15px] font-semibold text-slate-600">cao nhất {vn(lt.deCao)}</span>}</b>
              </button>
            </li>
            );
          })()}
        </ul>
        {lt.soDe === 0 && <p className="mt-2 text-slate-700">Chưa có đề {thuong(lt.ky.ten)} lớp {student.grade} trên web nên chưa tính phần này.</p>}
      </section>

      {onDeCuong && ky === 'ck1' && (
        <button type="button" onClick={onDeCuong} className="w-full min-h-[64px] rounded-xl bg-white border-2 border-[#1d4ed8] px-4 py-3 flex items-center gap-3 text-left cursor-pointer">
          <span className="min-w-0 flex-1"><b className="block text-lg text-[#10245c]">Đề cương ôn cuối học kì 1</b><span className="block text-slate-700">Tỉ trọng 75% Unit 4–6 / 25% Unit 1–3, bài tập không trùng, tải được Word &amp; PDF.</span></span>
        </button>
      )}
      <button type="button" onClick={onNoi} className="w-full min-h-[64px] rounded-xl bg-white border-2 border-[#be185d] px-4 py-3 flex items-center gap-3 text-left cursor-pointer">
        <span className="min-w-0 flex-1"><b className="block text-lg text-[#10245c]">Kiểm tra nói, thang 20 điểm</b><span className="block text-slate-700">Chấm riêng, không tính vào {lt.phanTram}% ở trên, để em biết khả năng nói thật.</span></span>
        <b className="whitespace-nowrap text-[#be185d]">{diemNoi === null ? 'Chưa thi' : `${vn(diemNoi)}/20`}</b>
      </button>

      <section aria-label="Em mạnh yếu phần nào" className="rounded-2xl bg-white border border-[#cddcf6] p-4 sm:p-5">
        <h3 className="text-xl font-extrabold text-[#10245c] mb-2">Phần nào còn thiếu</h3>
        <ul className="space-y-2.5">
          {lt.phan.map(p => { const v = p.v >= 1 ? 100 : Math.min(99, Math.round(p.v * 100)); return (
            <li key={p.id} className="grid grid-cols-[120px_1fr_48px] items-center gap-3"><span>{p.ten}<span className="block text-[14px] text-slate-600">chiếm {vn(p.chiem)}%</span></span><Thanh v={v} mau="#1d4ed8" ten={p.ten} nho /><b className="text-right tabular-nums">{v}%</b></li>
          ); })}
        </ul>
        <p className="mt-3 text-slate-700">Chuyên cần: {lt.ngay}/{m.soNgay} ngày học từ {PHUT_MOI_NGAY} phút.</p>
      </section>
    </div>
  );
};

/** Lộ trình Ôn thi HSG: tuần đang học và phần trăm cả lộ trình */
export const LoTrinhHsg: React.FC<{ student: StudentProfile; submissions: StudentSubmission[]; onMo: (bai: string) => void; onDoi: () => void; onNang: (m: number) => void }> = ({ student, submissions, onMo, onDoi, onNang }) => {
  const [index, setIndex] = useState<HsgIndex | null>(null);
  const [loi, setLoi] = useState(false);
  const progress = useMemo(() => new HsgProgress(student.id), [student.id]);
  const tai = () => { setLoi(false); loadJson<HsgIndex>('index.json').then(setIndex).catch(() => setLoi(true)); };
  useEffect(tai, []);
  if (loi) return <p className="rounded-xl bg-white border border-red-700 p-4 font-semibold">Chưa tải được lộ trình. <button type="button" onClick={tai} className="ml-2 min-h-[44px] px-4 rounded-xl bg-[#1d4ed8] text-white font-bold cursor-pointer">Tải lại</button></p>;
  if (!index) return <p className="py-10 text-center">Đang mở lộ trình…</p>;
  const muc = mucCua(student.targetLevel);
  const h = loTrinhHsg(index, progress, submissions, student.targetLevel, student.grade);
  const nho = student.grade === 6 || student.grade === 7;
  const tenBai = (id: string) => { const k = id.slice(0, 2) as 'cd' | 'np' | 'wf', u = index[k].find(x => x.id === id.slice(3)); return k === 'cd' ? `Chuyên đề: ${u?.t}` : k === 'np' ? `Trắc nghiệm: ${u?.t}` : `Word form: ${u?.t}`; };
  const bt = new Map(h.tiep?.bt.map(b => [b.id, b] as const));
  const viec = h.tiep ? [
    ...h.tiep.w.bt.map(b => ({ id: b, a: tenBai(b), b: `Đọc lý thuyết, làm từ ${bt.get(b)?.kl || 0} câu (đã được ${Math.round((bt.get(b)?.phan || 0) * 100)}%)`, xong: (bt.get(b)?.phan || 0) >= 1 })),
    ...h.tiep.de.map(d => ({ id: `de-${d.ma}`, a: `Đề HSG ${d.ma[0]}, đề ${+d.ma.slice(2)}`, b: d.diem === null ? `Cần ${vn(h.dat)} điểm trở lên` : `Điểm cao nhất ${vn(d.diem)}, cần ${vn(h.dat)}`, xong: d.phan === 1 })),
  ] : [];
  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-white border-2 border-[#b91c1c] p-4 sm:p-5" aria-label="Chỉ tiêu của em">
        <Dau student={student} ten={`Ôn thi HSG, lớp ${student.grade}`} muc={muc} p={h.phanTram} mau="#b91c1c" onDoi={onDoi} onNang={onNang} />
        {nho && <p className="mt-3 text-slate-700">Lộ trình lớp {student.grade} gồm các chuyên đề và bài tập nâng cao. Bộ đề trên web là đề HSG lớp 8 và 9 nên chưa tính vào chỉ tiêu của em.</p>}
      </section>
      {h.tiep && (
        <section aria-label="Tuần này">
          <h3 className="text-xl font-extrabold text-[#10245c]">Tuần {h.tiep.w.w}: {nho ? h.tiep.w.t.replace(/CĐ [\d–]+ /g, '') : h.tiep.w.t}</h3>
          <div className="my-2"><Thanh v={h.tiep.phanTram} mau="#b91c1c" ten={`Tuần ${h.tiep.w.w}`} nho /></div>
          <ol className="space-y-2">
            {viec.map(v => (
              <li key={v.id}><button type="button" onClick={() => onMo(v.id)} className={`w-full min-h-[60px] flex items-center gap-3 rounded-xl border-2 bg-white px-4 py-2 text-left cursor-pointer ${v.xong ? 'border-emerald-700' : 'border-[#b91c1c]'}`}>
                {v.xong && <Check className="w-6 h-6 text-emerald-700 shrink-0" />}
                <span className="min-w-0 flex-1"><b className="block text-lg leading-snug">{v.a}</b><span className="block text-slate-700">{v.b}</span></span><ChevronRight className="w-6 h-6 shrink-0" />
              </button></li>
            ))}
          </ol>
        </section>
      )}
      {h.lamLai.length > 0 && (
        <section aria-label="Đề nên làm lại">
          <h3 className="text-xl font-extrabold text-[#9a3412] mb-2">Nên làm lại cho chắc</h3>
          <ul className="space-y-2">{h.lamLai.slice(0, 5).map(d => <li key={d.ma}><button type="button" onClick={() => onMo(`de-${d.ma}`)} className="w-full min-h-[56px] flex items-center gap-3 rounded-xl border-2 border-[#c2410c] bg-white px-4 py-2 text-left cursor-pointer"><span className="flex-1"><b className="block">Đề HSG {d.ma[0]}, đề {+d.ma.slice(2)}: {vn(d.diem!)} điểm</b><span className="block text-[15px] text-slate-700">Tuần {d.tuan}, cần {vn(h.dat)} điểm. Em xem lại lời giải rồi làm lại.</span></span><b className="text-[#c2410c]">Làm lại</b></button></li>)}</ul>
        </section>
      )}
      <button type="button" onClick={() => onMo('lo-trinh')} className="w-full min-h-[52px] rounded-xl border-2 border-[#10245c] bg-white font-extrabold text-lg text-[#10245c] cursor-pointer">Xem cả {h.tuan.length} tuần (đã đạt {h.xong})</button>
    </div>
  );
};
