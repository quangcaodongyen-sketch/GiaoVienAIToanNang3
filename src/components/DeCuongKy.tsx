import React from 'react';
import { ArrowLeft, Check, Volume2 } from 'lucide-react';
import vocabularyService from '../services/vocabularyService';
import audioPronunciationService from '../services/audioPronunciationService';
import { lyThuyetCua } from '../data/lyThuyet';
import { BUOC, NEN_LAM_DE, type BuocId, type LoTrinhKq } from '../services/loTrinh';

const vn = (n: number) => n.toLocaleString('vi-VN');
interface Props { lt: LoTrinhKq; khoi: number; yeuCau: Record<BuocId, string>; onBuoc: (b: BuocId, unit: number) => void; onExam: () => void; onDong: () => void }

/** Đề cương ôn thi giữa kì, cuối kì: kiến thức phải nắm của từng Unit, mỗi phần chiếm bao nhiêu phần trăm và em đã đạt chưa */
export const DeCuongKy: React.FC<Props> = ({ lt, khoi, yeuCau, onBuoc, onExam, onDong }) => {
  const ten = `${lt.ky.ten.charAt(0).toLowerCase()}${lt.ky.ten.slice(1)}`;
  const toi = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <article className="space-y-6">
      <div>
        <button type="button" onClick={onDong} className="inline-flex items-center gap-1.5 min-h-[44px] font-bold text-[#1d4ed8] cursor-pointer"><ArrowLeft className="w-5 h-5" /> Lộ trình của em</button>
        <h2 className="text-2xl font-black text-[#10245c]">Đề cương ôn {ten}, Tiếng Anh {khoi}</h2>
        <p className="text-slate-700">Chỉ tiêu {lt.muc.ten}. Em đã đạt <b>{lt.phanTram}%</b>.</p>
      </div>
      <section className="rounded-2xl bg-white border border-[#cddcf6] overflow-hidden">
        <table className="w-full text-left tabular-nums">
          <thead className="bg-[#10245c] text-white"><tr><th className="px-3 py-2">Nội dung</th><th className="px-2 py-2 text-right">Khối lượng</th><th className="px-3 py-2 text-right">Đã đạt</th></tr></thead>
          <tbody className="divide-y divide-[#e2eaf8]">
            {lt.units.map(u => <tr key={u.unit}><td className="px-3 py-1"><button type="button" onClick={() => toi(`dc-${u.unit}`)} className="min-h-[44px] text-left font-bold text-[#1d4ed8] underline underline-offset-4 cursor-pointer">Unit {u.unit}: {u.ten}{lt.ky.id === 'ck1' ? (u.unit >= 4 ? ' (Trọng tâm)' : ' (Ôn lại)') : ''}</button></td><td className="px-2 text-right">{vn(u.chiem)}%</td><td className="px-3 text-right font-bold">{u.phanTram}%</td></tr>)}
            {lt.phan.filter(p => p.id === 'de' || p.id === 'ngay').map(p => <tr key={p.id}><td className="px-3 py-2.5 font-bold">{p.ten}</td><td className="px-2 text-right">{vn(p.chiem)}%</td><td className="px-3 text-right font-bold">{Math.round(p.v * 100)}%</td></tr>)}
          </tbody>
        </table>
      </section>
      {lt.units.map(u => (
        <section key={u.unit} id={`dc-${u.unit}`} className="scroll-mt-16 rounded-2xl bg-white border-2 border-[#cddcf6] p-4 sm:p-5 space-y-4">
          <header><h3 className="text-xl font-black text-[#10245c]">Unit {u.unit}: {u.ten}</h3><p className="text-slate-700">Chiếm {vn(u.chiem)}% chỉ tiêu, em đã đạt {u.phanTram}% của Unit.</p></header>
          <div>
            <h4 className="text-lg font-extrabold text-[#0f766e]">Ngữ pháp</h4>
            {lyThuyetCua(khoi, u.unit).map(c => <div key={c.ten} className="mt-2"><b>{c.ten}</b><ul className="mt-1 space-y-1">{c.cong.map(x => <li key={x} className="rounded-lg bg-[#eef4ff] px-3 py-1.5 font-semibold text-[#10245c]">{x}</li>)}</ul><p className="mt-1" lang="en">{c.vd[0]?.[0]}</p></div>)}
          </div>
          <details>
            <summary className="min-h-[44px] flex items-center text-lg font-extrabold text-[#1d4ed8] cursor-pointer">Từ vựng ({u.soTu} từ), bấm để xem</summary>
            <ul className="grid sm:grid-cols-2 gap-x-6 divide-y divide-[#e2eaf8] sm:divide-y-0">
              {vocabularyService.getVocabulary(khoi, u.unit).map(w => <li key={w.id} className="flex items-center gap-2 py-1"><button type="button" onClick={() => audioPronunciationService.speak(w.word)} aria-label={`Nghe ${w.word}`} className="w-11 h-11 shrink-0 grid place-items-center text-[#1d4ed8] cursor-pointer"><Volume2 className="w-5 h-5" /></button><span><b lang="en">{w.word}</b> <span className="text-slate-600">{w.phonetic}</span><span className="block">{w.meaning}</span></span></li>)}
            </ul>
          </details>
          <div>
            <h4 className="text-lg font-extrabold">Việc cần làm</h4>
            <ul className="mt-1 divide-y divide-[#e2eaf8]">
              {BUOC.filter(b => u.buoc[b.id].active !== false).map(b => { const o = u.buoc[b.id]; return (
                <li key={b.id} className="py-1.5 flex items-center gap-3">
                  <span className={`w-6 h-6 shrink-0 rounded grid place-items-center border-2 ${o.xong ? 'bg-emerald-700 border-emerald-700 text-white' : 'border-slate-400'}`}>{o.xong && <Check className="w-4 h-4" />}</span>
                  <span className="flex-1 min-w-0"><b>{b.ten}</b> <span className="text-slate-600">{vn(o.chiem)}%</span><span className="block text-[15px] text-slate-600">{o.xong ? `Đã đạt${o.ghi ? ` (${o.ghi})` : ''}` : o.ghi ? `Mới được ${o.ghi}, cần ${yeuCau[b.id]}` : `Chưa học, cần ${yeuCau[b.id]}`}</span></span>
                  <button type="button" onClick={() => onBuoc(b.id, u.unit)} className={`min-h-[44px] px-3 rounded-xl font-bold cursor-pointer whitespace-nowrap ${o.xong ? 'border-2 border-slate-300' : o.ghi ? 'bg-[#c2410c] text-white' : 'bg-[#1d4ed8] text-white'}`}>{o.xong ? 'Ôn thêm' : o.ghi ? 'Học lại' : 'Học'}</button>
                </li>
              ); })}
            </ul>
          </div>
        </section>
      ))}
      {lt.soDe > 0 && <section className="rounded-2xl bg-white border-2 border-[#b91c1c] p-4 sm:p-5 space-y-2"><h3 className="text-xl font-black text-[#10245c]">Luyện đề {ten}</h3><p>Làm {lt.soDe} đề khác nhau, mỗi đề đạt từ {vn(lt.muc.diem)} điểm. Em đã đạt {lt.deDat}/{lt.soDe} đề.{lt.on < NEN_LAM_DE ? ` Nên ôn các Unit đạt ${NEN_LAM_DE}% trước, hiện em đạt ${lt.on}%.` : ''}</p><button type="button" onClick={onExam} className="w-full min-h-[50px] rounded-xl bg-[#b91c1c] text-white font-extrabold cursor-pointer">Vào làm đề</button></section>}
    </article>
  );
};
