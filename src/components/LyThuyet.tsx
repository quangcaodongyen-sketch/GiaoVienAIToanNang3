import React, { useMemo, useState } from 'react';
import { ArrowLeft, Check, X } from 'lucide-react';
import { lyThuyetCua } from '../data/lyThuyet';
import { DAU_LY_THUYET, mucCua } from '../services/loTrinh';
import { studentGradebookService, type StudentProfile } from '../services/studentGradebookService';

const tron = <T,>(a: T[]): T[] => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

interface Props { student: StudentProfile | null; grade: number; unit: number; onUnit: (u: number) => void; onHome: () => void; onSaved: () => void }

/** Lý thuyết ngữ pháp từng Unit: đọc, xem ví dụ, rồi làm 5 câu kiểm tra nhanh */
export const LyThuyet: React.FC<Props> = props => <Trang key={`${props.grade}_${props.unit}`} {...props} />;

const Trang: React.FC<Props> = ({ student, grade, unit, onUnit, onHome, onSaved }) => {
  const cd = lyThuyetCua(grade, unit);
  const can = mucCua(student?.targetLevel).lyThuyet;
  const [luot, setLuot] = useState(0);
  // 5 câu rút đều từ các chủ điểm của Unit, vị trí đáp án xáo trộn mỗi lần làm
  const de = useMemo(() => {
    const kho = cd.map(c => tron(c.cau));
    const ra: { q: string; o: string[]; dung: string; cd: string }[] = [];
    for (let i = 0; ra.length < 5 && i < 25; i++) { const k = i % (kho.length || 1), c = kho[k]?.shift(); if (c) ra.push({ q: c[0], o: tron([...c[1]]), dung: c[1][0], cd: cd[k].ten }); }
    return ra;
  }, [grade, unit, luot]);
  const [chon, setChon] = useState<Record<number, string>>({});
  const [nop, setNop] = useState(false);
  const dung = de.filter((c, i) => chon[i] === c.dung).length;

  const cham = () => {
    setNop(true);
    if (!student) return;
    studentGradebookService.recordSubmission({
      studentId: student.id, studentCode: student.studentCode, studentName: student.name, classId: student.classId, className: student.className,
      grade, testType: 'sgk_exercise', unitNumber: unit, unitTitle: `Unit ${unit}`, testTitle: `${DAU_LY_THUYET}${unit}: ${cd.map(c => c.ten.replace(/ \(.*\)$/, '')).join('; ')}`,
      score: dung * 2, correctCount: dung, totalQuestions: de.length, timeSpentSeconds: 120,
    });
    onSaved();
  };
  const lamLai = () => { setChon({}); setNop(false); setLuot(x => x + 1); };

  return (
    <section className="space-y-5 text-slate-900">
      <button type="button" onClick={onHome} className="inline-flex items-center gap-1.5 min-h-[44px] font-bold text-[#1d4ed8] cursor-pointer"><ArrowLeft className="w-5 h-5" /> Lộ trình của em</button>
      <div className="flex flex-wrap items-center justify-between gap-3 !mt-1">
        <h2 className="text-2xl font-black text-[#10245c]">Lý thuyết Unit {unit}, lớp {grade}</h2>
        <select aria-label="Chọn Unit" value={unit} onChange={e => onUnit(+e.target.value)} className="min-h-[46px] rounded-xl border-2 border-[#cddcf6] bg-white px-3 font-bold">
          {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>Unit {i + 1}</option>)}
        </select>
      </div>
      {!cd.length && <p>Unit này chưa có phần lý thuyết.</p>}
      {cd.map(c => (
        <article key={c.ten} className="rounded-2xl border border-[#cddcf6] bg-white p-4 sm:p-5 space-y-3">
          <h3 className="text-xl font-extrabold text-[#0f766e]">{c.ten}</h3>
          <div><h4 className="font-bold">Khi nào dùng</h4><ul className="list-disc pl-5">{c.dung.map(x => <li key={x}>{x}</li>)}</ul></div>
          <div><h4 className="font-bold">Cấu trúc</h4><ul className="mt-1 space-y-1">{c.cong.map(x => <li key={x} className="rounded-lg bg-[#eef4ff] px-3 py-1.5 font-semibold text-[#10245c]">{x}</li>)}</ul></div>
          <div><h4 className="font-bold">Ví dụ</h4><ul className="space-y-1">{c.vd.map(([en, vi]) => <li key={en}><b lang="en">{en}</b><span className="block text-slate-600">{vi}</span></li>)}</ul></div>
          {c.luu && <p className="rounded-lg border border-amber-500 bg-amber-50 px-3 py-2 text-amber-950"><b>Lưu ý:</b> {c.luu}</p>}
        </article>
      ))}
      {de.length > 0 && (
        <div className="rounded-2xl border-2 border-[#1d4ed8] bg-white p-4 sm:p-5">
          <h3 className="text-xl font-extrabold text-[#10245c]">Kiểm tra nhanh {de.length} câu</h3>
          <p className="text-slate-700">Đúng từ {can} câu là đạt phần lý thuyết của Unit này.</p>
          <ol className="mt-3 space-y-4">
            {de.map((c, i) => (
              <li key={i}>
                <p className="font-bold" lang="en">{i + 1}. {c.q}</p>
                <div className="mt-1.5 grid sm:grid-cols-2 gap-2">
                  {c.o.map((o, k) => {
                    const on = chon[i] === o, d = nop && o === c.dung, s = nop && on && o !== c.dung;
                    return (
                      <button key={o} type="button" disabled={nop} aria-pressed={on} onClick={() => setChon(x => ({ ...x, [i]: o }))}
                        className={`min-h-[48px] rounded-xl border-2 px-3 py-2 text-left font-semibold ${d ? 'border-emerald-700 bg-emerald-50 text-emerald-900' : s ? 'border-red-700 bg-red-50 text-red-900' : on ? 'border-[#1d4ed8] bg-[#e0eaff]' : 'border-slate-300 bg-white'} ${nop ? '' : 'cursor-pointer'}`}>
                        {d && <Check className="inline w-5 h-5 mr-1" />}{s && <X className="inline w-5 h-5 mr-1" />}{'ABCD'[k]}. {o}
                      </button>
                    );
                  })}
                </div>
                {nop && chon[i] !== c.dung && <p className="mt-1 text-slate-700">Xem lại phần: {c.cd}.</p>}
              </li>
            ))}
          </ol>
          {!nop
            ? <button type="button" disabled={Object.keys(chon).length < de.length} onClick={cham} className="mt-5 w-full min-h-[52px] rounded-xl bg-[#047857] text-white text-lg font-extrabold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed">{Object.keys(chon).length < de.length ? `Còn ${de.length - Object.keys(chon).length} câu chưa chọn` : 'Nộp bài'}</button>
            : <div className="mt-5 space-y-3" role="status">
                <p className="text-lg font-extrabold">{dung >= can ? `Đúng ${dung}/${de.length}. Em đã đạt phần lý thuyết.` : `Đúng ${dung}/${de.length}, cần từ ${can} câu. Em đọc lại phần trên rồi làm lại nhé.`}</p>
                <div className="flex flex-wrap gap-2">
                  {dung >= can && <button type="button" onClick={onHome} className="flex-1 min-h-[50px] rounded-xl bg-[#047857] text-white font-extrabold px-4 cursor-pointer">Học bước tiếp theo</button>}
                  <button type="button" onClick={lamLai} className="flex-1 min-h-[50px] rounded-xl border-2 border-[#1d4ed8] text-[#1d4ed8] font-extrabold px-4 cursor-pointer">Làm bộ câu khác</button>
                </div>
              </div>}
        </div>
      )}
    </section>
  );
};
