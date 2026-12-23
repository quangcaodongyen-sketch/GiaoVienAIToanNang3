import { PhongLamBai } from './PhongLamBai';
import React, { useEffect, useState } from 'react';
import { Headphones, ChevronDown, ChevronUp } from 'lucide-react';
import { studentGradebookService } from '../services/studentGradebookService';

interface Bai {
  qs: [string, string[], number][];
  tape: [string, string][];
}

let kho: Promise<Record<string, Bai>> | null = null;
const tai = () =>
  (kho ??= fetch('/nghe15/data.json?v=20261222')
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    })
    .catch((e) => {
      kho = null;
      throw e;
    }));

/** Phần nghe 5 câu của mỗi Unit, chấm riêng, không tính vào điểm 20 câu. */
export const Nghe15: React.FC<{ grade: number; unit: number }> = ({ grade, unit }) => {
  const [mo, setMo] = useState(false);
  const [bai, setBai] = useState<Bai | null>(null);
  const [loi, setLoi] = useState(false);
  const [chon, setChon] = useState<Record<number, number>>({});
  const [nop, setNop] = useState(false);

  useEffect(() => {
    if (!mo) return;
    setLoi(false);
    tai()
      .then((d) => setBai(d[`${grade}_${unit}`] || null))
      .catch(() => setLoi(true));
  }, [mo, grade, unit]);

  const dung = bai ? bai.qs.filter((q, i) => chon[i] === q[2]).length : 0;

  // Chấm xong thì lưu điểm (thang 10) cho em đang đăng nhập để thầy theo dõi
  const cham = () => {
    setNop(true);
    const hs = studentGradebookService.getActiveStudent();
    if (!hs || !bai) return;
    try {
      studentGradebookService.recordSubmission({
        studentId: hs.id,
        studentCode: hs.studentCode,
        studentName: hs.name,
        classId: hs.classId,
        className: hs.className,
        grade,
        testType: 'online_quiz',
        unitNumber: unit,
        unitTitle: `Unit ${unit}`,
        testTitle: `Luyện nghe 15 phút - Lớp ${grade} Unit ${unit}`,
        score: Math.round((dung / bai.qs.length) * 100) / 10,
        correctCount: dung,
        totalQuestions: bai.qs.length,
        timeSpentSeconds: 60,
      });
    } catch {}
  };

  return (
    <div className="bg-white rounded-3xl border-2 border-violet-200 shadow-xs overflow-hidden">
      <button
        type="button"
        onClick={() => setMo(!mo)}
        aria-expanded={mo}
        className="w-full min-h-[56px] flex items-center justify-between gap-3 px-4 sm:px-5 py-3 text-left bg-violet-600 text-white cursor-pointer"
      >
        <span className="flex items-center gap-2 text-sm sm:text-base font-black uppercase">
          <Headphones className="w-5 h-5 shrink-0" />
          Luyện nghe Unit {unit} (5 câu)
        </span>
        {mo ? <ChevronUp className="w-5 h-5 shrink-0" /> : <ChevronDown className="w-5 h-5 shrink-0" />}
      </button>

      {mo && (
        <PhongLamBai mo ten={`Luyện nghe Unit ${unit}`} daLam={bai ? [Object.keys(chon).length, bai.qs.length] : undefined} onThoat={() => setMo(false)} dau={nop}>
        <div className="p-4 sm:p-5 space-y-4 rounded-xl bg-white">
          {loi && <p className="text-sm font-bold text-rose-700">Chưa tải được bài nghe. Em bấm đóng rồi mở lại nhé.</p>}
          {!loi && !bai && <p className="text-sm font-bold text-slate-500">Đang tải bài nghe...</p>}
          {bai && (
            <>
              <audio controls preload="none" className="w-full" src={`/nghe15/g${grade}u${unit}.mp3`} />
              <p className="text-xs text-slate-500">Giọng đọc do AI tạo. Được nghe lại nhiều lần.</p>

              {bai.qs.map((q, i) => (
                <fieldset key={i} className="space-y-2">
                  <legend className="text-sm sm:text-base font-black text-slate-900 mb-1">
                    {i + 1}. {q[0]}
                  </legend>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {q[1].map((o, k) => {
                      const daChon = chon[i] === k;
                      const mau = nop
                        ? k === q[2]
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                          : daChon
                          ? 'border-rose-500 bg-rose-50 text-rose-900'
                          : 'border-slate-200 text-slate-600'
                        : daChon
                        ? 'border-violet-600 bg-violet-50 text-violet-900'
                        : 'border-slate-200 text-slate-800 hover:border-violet-300';
                      return (
                        <button
                          key={k}
                          type="button"
                          disabled={nop}
                          aria-pressed={daChon}
                          onClick={() => setChon({ ...chon, [i]: k })}
                          className={`min-h-[44px] px-3 py-2 rounded-xl border-2 text-left text-sm font-bold cursor-pointer ${mau}`}
                        >
                          {'ABC'[k]}. {o}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ))}

              {!nop ? (
                <button
                  type="button"
                  disabled={Object.keys(chon).length < bai.qs.length}
                  onClick={cham}
                  className="w-full min-h-[48px] rounded-2xl bg-violet-600 text-white font-black text-sm disabled:opacity-50 cursor-pointer"
                >
                  Chấm điểm ({Object.keys(chon).length}/{bai.qs.length})
                </button>
              ) : (
                <div className="space-y-3">
                  <p className="text-base font-black text-slate-900">
                    Đúng {dung}/{bai.qs.length} câu
                  </p>
                  <details className="rounded-2xl border border-slate-200 p-3">
                    <summary className="text-sm font-black text-violet-800 cursor-pointer">Xem lời nghe</summary>
                    <div className="mt-2 space-y-1 text-sm text-slate-800">
                      {bai.tape.map(([ai, loiThoai], i) => (
                        <p key={i}>
                          <b>{ai}:</b> {loiThoai}
                        </p>
                      ))}
                    </div>
                  </details>
                  <button
                    type="button"
                    onClick={() => {
                      setChon({});
                      setNop(false);
                    }}
                    className="w-full min-h-[44px] rounded-2xl border-2 border-violet-300 text-violet-800 font-black text-sm cursor-pointer"
                  >
                    Làm lại
                  </button>
                </div>
              )}
            </>
          )}
        </div>
        </PhongLamBai>
      )}
    </div>
  );
};
