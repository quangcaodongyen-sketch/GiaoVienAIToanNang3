import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, Download, Volume2 } from 'lucide-react';
import { PhongLamBai } from './PhongLamBai';
import { Ck1StudyGuidePanel } from './Ck1StudyGuidePanel';
import audioPronunciationService from '../services/audioPronunciationService';
import { studentGradebookService, type StudentProfile } from '../services/studentGradebookService';

interface Cau { n: number; s: string; o: string[]; a: number; e?: string; u?: number }
interface Bai { id: string; ten: string; hd: string; doan?: string; cau: Cau[] }
interface DuLieu {
  khoi: number; ten: string; cauTruc: [string, string, string][];
  units: { u: number; ten: string; am: string; tu: [string, string, string, string][]; np: { ten: string; dung: string[]; cong: string[]; vd: [string, string][]; luu?: string }[] }[];
  nghe: { u: number; mp3: string; cau: Cau[]; loi: [string, string][] }[];
  bai: Bai[]; viet: { de: string; y: string[]; mau: string }[];
}
interface Phan { id: string; ten: string; hd: string; doan?: string; mp3?: string; loi?: [string, string][]; cau: Cau[] }
interface Props { student: StudentProfile | null; grade: number; onNoi: () => void; onExam: () => void; onSaved: () => void }

const DAU = '[Đề cương cuối kì 1]';
const vn = (n: number) => n.toLocaleString('vi-VN');
const nut = 'min-h-[46px] px-4 rounded-xl font-bold cursor-pointer inline-flex items-center justify-center gap-2';
export const coDeCuongCk1 = (g: number) => g === 6 || g === 8;

/** Đề cương ôn cuối học kì 1: học kiến thức, làm bài máy chấm, hoặc tải Word, PDF về làm giấy */
export const DeCuongCk1: React.FC<Props> = ({ student, grade, onNoi, onExam, onSaved }) => {
  const [d, setD] = useState<DuLieu | null>(null);
  const [loi, setLoi] = useState(false);
  const [mo, setMo] = useState<string | null>(null);
  const [chon, setChon] = useState<Record<number, number>>({});
  const [nop, setNop] = useState(false);
  const [viet, setViet] = useState<Record<number, string>>({});
  const [xemMau, setXemMau] = useState<Record<number, boolean>>({});
  const [tam, setTam] = useState<Record<string, number>>({});
  const khoaViet = `gvai_viet_ck1_${grade}_${student?.id || 'khach'}`;
  const tai = () => { setLoi(false); fetch(`/de-cuong/ck1-${grade}.json?v=1`).then(r => (r.ok ? r.json() : Promise.reject())).then(setD).catch(() => setLoi(true)); };
  useEffect(tai, [grade]);
  useEffect(() => { try { setViet(JSON.parse(localStorage.getItem(khoaViet) || '{}')); } catch { setViet({}); } }, [khoaViet]);

  const phan = useMemo<Phan[]>(() => !d ? [] : [
    ...d.nghe.map(n => ({ id: `nghe${n.u}`, ten: `Nghe Unit ${n.u}`, hd: 'Nghe rồi chọn A, B hoặc C. Em được nghe lại.', mp3: n.mp3, loi: n.loi, cau: n.cau })),
    ...d.bai.map(b => ({ ...b })),
  ], [d]);
  const bai = student ? studentGradebookService.getSubmissions({ studentId: student.id }).filter(s => s.testTitle?.startsWith(DAU)) : [];
  const cao = (p: Phan) => { const l = bai.filter(b => b.testTitle === `${DAU} ${p.ten}`).map(b => Number(b.score)); const t = tam[p.id]; if (t !== undefined) l.push(t); return l.length ? Math.max(...l) : null; };
  const p = phan.find(x => x.id === mo), dung = p ? p.cau.filter(c => chon[c.n] === c.a).length : 0, daLam = Object.keys(chon).length;
  const xong = phan.filter(x => (cao(x) ?? 0) >= 7).length;

  const vao = (id: string) => { setMo(id); setChon({}); setNop(false); };
  const nopBai = () => {
    if (!p) return;
    const diem = Math.round((dung / p.cau.length) * 100) / 10; setNop(true); setTam(t => ({ ...t, [p.id]: Math.max(t[p.id] ?? 0, diem) }));
    if (!student) return;
    studentGradebookService.recordSubmission({ studentId: student.id, studentCode: student.studentCode, studentName: student.name, classId: student.classId, className: student.className, grade, testType: 'online_quiz', unitNumber: 0, unitTitle: 'Ôn cuối kì 1', testTitle: `${DAU} ${p.ten}`, score: diem, correctCount: dung, totalQuestions: p.cau.length, timeSpentSeconds: 300 });
    onSaved();
  };
  const ghiViet = (k: number, s: string) => setViet(v => { const n = { ...v, [k]: s }; try { localStorage.setItem(khoaViet, JSON.stringify(n)); } catch { /* bỏ qua */ } return n; });

  if (loi) return <p className="rounded-xl bg-white border border-red-700 p-4 font-semibold">Chưa tải được đề cương. <button type="button" onClick={tai} className={`${nut} ml-2 bg-[#1d4ed8] text-white`}>Tải lại</button></p>;
  if (!d) return <p className="py-10 text-center">Đang mở đề cương…</p>;
  const tep = (dau: string, duoi: string) => `/de-cuong/${dau}-CK1-Tieng-Anh-${grade}.${duoi}`;
  const hang = (x: Phan) => { const c = cao(x); return (
    <li key={x.id} className="flex items-center gap-3 py-2">
      <span className={`w-6 h-6 shrink-0 rounded grid place-items-center border-2 ${(c ?? 0) >= 7 ? 'bg-emerald-700 border-emerald-700 text-white' : 'border-slate-400'}`}>{(c ?? 0) >= 7 && <Check className="w-4 h-4" />}</span>
      <span className="flex-1 min-w-0"><b className="block">{x.ten}</b><span className="text-slate-600">{x.cau.length} câu{c !== null && `, điểm cao nhất ${vn(c)}`}</span></span>
      <button type="button" onClick={() => vao(x.id)} className={`${nut} ${c === null ? 'bg-[#1d4ed8] text-white' : c < 7 ? 'bg-[#c2410c] text-white' : 'border-2 border-slate-300 bg-white'}`}>{c === null ? 'Làm bài' : 'Làm lại'}</button>
    </li>
  ); };

  return (
    <article className="space-y-5 text-slate-900">
      <header className="rounded-2xl bg-white border border-[#cddcf6] p-4 sm:p-5 space-y-3">
        <h2 className="text-2xl font-black text-[#10245c]">Đề cương ôn cuối học kì 1, Tiếng Anh {grade}</h2>
        <p>Unit 1 đến Unit 6. Em đã đạt <b>{xong}/{phan.length}</b> phần (từ 7 điểm trở lên).</p>
        <div className="flex flex-wrap gap-2">
          <a href={tep('De-cuong', 'docx')} download className="nut-word"><Download className="w-5 h-5" /> Đề cương (Word)</a>
          <a href={tep('De-cuong', 'pdf')} download className="nut-pdf"><Download className="w-5 h-5" /> Đề cương (PDF)</a>
          <a href={tep('Dap-an-de-cuong', 'pdf')} download className="nut-pdf"><Download className="w-5 h-5" /> Đáp án, bài mẫu (PDF)</a>
          <a href={tep('Dap-an-de-cuong', 'docx')} download className="nut-word"><Download className="w-5 h-5" /> Đáp án (Word)</a>
        </div>
        <p className="text-slate-600">Tải về in ra làm trên giấy, hoặc làm ngay bên dưới để máy chấm.</p>
        <details className="group"><summary className="min-h-[44px] flex items-center gap-2 font-bold text-[#1d4ed8] cursor-pointer">Bài kiểm tra cuối kì gồm những gì?<ChevronDown className="w-5 h-5 shrink-0 group-open:rotate-180" /></summary>
          <table className="w-full tabular-nums"><tbody className="divide-y divide-[#e2eaf8]">{d.cauTruc.map(r => <tr key={r[0]}><td className="py-1.5 pr-2">{r[0]}</td><td className="px-2 whitespace-nowrap">{r[1]}</td><td className="text-right font-bold whitespace-nowrap">{r[2]} điểm</td></tr>)}</tbody></table>
        </details>
      </header>

      <section className="rounded-2xl bg-white border border-[#cddcf6] p-4 sm:p-5">
        <h3 className="text-xl font-black text-[#10245c]">1. Học kiến thức</h3>
        <div className="divide-y divide-[#e2eaf8]">{d.units.map(u => (
          <details key={u.u} className="group"><summary className="min-h-[48px] flex items-center justify-between gap-3 font-bold cursor-pointer">Unit {u.u}: {u.ten}<ChevronDown className="w-5 h-5 shrink-0 text-[#1d4ed8] group-open:rotate-180" /></summary>
            <div className="pb-4 space-y-3">
              {u.np.map(c => <div key={c.ten}><b>{c.ten}</b><ul className="mt-1 list-disc pl-5">{c.dung.map(x => <li key={x}>{x}</li>)}</ul><ul className="mt-1 space-y-1">{c.cong.map(x => <li key={x} className="rounded-lg bg-[#eef4ff] px-3 py-1.5 font-semibold text-[#10245c]">{x}</li>)}</ul>{c.vd.map(([a, b]) => <p key={a} className="mt-1"><span lang="en">{a}</span> <span className="text-slate-600">{b}</span></p>)}{c.luu && <p className="mt-1"><b>Lưu ý:</b> {c.luu}</p>}</div>)}
              <p><b>Phát âm:</b> {u.am}</p>
              <ul className="grid sm:grid-cols-2 gap-x-6">{u.tu.map(w => <li key={w[0]} className="flex items-center gap-2 py-1"><button type="button" onClick={() => audioPronunciationService.speak(w[0].replace(/\s*\(.*\)/, ''))} aria-label={`Nghe ${w[0]}`} className="w-10 h-10 shrink-0 grid place-items-center rounded-lg bg-[#eef4ff] text-[#1d4ed8] cursor-pointer"><Volume2 className="w-5 h-5" /></button><span><b lang="en">{w[0]}</b> <span className="text-slate-600">{w[1]}</span> {w[3]}</span></li>)}</ul>
            </div>
          </details>
        ))}</div>
      </section>

      <section className="rounded-2xl bg-white border border-[#cddcf6] p-4 sm:p-5">
        <h3 className="text-xl font-black text-[#10245c]">2. Làm bài, máy chấm</h3>
        <div className="grid lg:grid-cols-2 gap-x-8">
          <ul className="divide-y divide-[#e2eaf8]">{phan.filter(x => !x.mp3).map(hang)}</ul>
          <ul className="divide-y divide-[#e2eaf8] border-t lg:border-t-0 border-[#e2eaf8]">{phan.filter(x => x.mp3).map(hang)}</ul>
        </div>
      </section>

      <section className="rounded-2xl bg-white border border-[#cddcf6] p-4 sm:p-5 space-y-3">
        <h3 className="text-xl font-black text-[#10245c]">3. Viết và nói</h3>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setMo('viet')} className={`${nut} bg-[#1d4ed8] text-white`}>Viết đoạn văn ({d.viet.length} đề)</button>
          <button type="button" onClick={onNoi} className={`${nut} bg-[#be185d] text-white`}>Luyện nói theo 6 chủ đề</button>
          <button type="button" onClick={onExam} className={`${nut} bg-[#047857] text-white`}>Làm đề cuối kì</button>
        </div>
      </section>
      <Ck1StudyGuidePanel grade={grade} compact />

      {p && (
        <PhongLamBai mo ten={p.ten} daLam={[daLam, p.cau.length]} dau={`${p.id}-${nop}`} onThoat={() => setMo(null)}
          nut={nop ? { chu: 'Làm lại', bam: () => vao(p.id) } : { chu: 'Nộp bài', bam: nopBai }}
          hoi={!nop && daLam > 0 ? 'Em đang làm dở. Thoát thì bài này không được tính điểm.' : null}
          hoiNop={!nop && daLam < p.cau.length ? `Em còn ${p.cau.length - daLam} câu chưa làm. Nộp bài luôn?` : null}>
          <div className="space-y-3">
            {nop && <div className="rounded-xl bg-white border-2 border-[#1d4ed8] p-4" role="status"><p className="giu-co font-black text-[#1d4ed8] text-3xl">{vn(Math.round((dung / p.cau.length) * 100) / 10)}/10</p><p className="text-base">Đúng {dung}/{p.cau.length} câu. {dung / p.cau.length >= 0.7 ? 'Em đã đạt phần này.' : 'Em xem giải thích bên dưới rồi làm lại để đạt 7 điểm.'}</p></div>}
            {p.mp3 && <div className="giu-dinh sticky top-[52px] z-20 rounded-xl bg-[#e3ebfb] p-2"><audio controls preload="none" src={p.mp3} className="w-full h-11" /></div>}
            <p className="text-base text-slate-700">{p.hd}</p>
            {p.doan && <p className="rounded-xl bg-white border border-[#cddcf6] p-4 text-base" lang="en">{p.doan}</p>}
            {p.cau.map((c, i) => (
              <fieldset key={c.n} className="rounded-xl bg-white border border-[#cddcf6] p-3">
                <legend className="sr-only">Câu {i + 1}</legend>
                <p className="text-base font-bold" lang="en">{i + 1}. {c.s}</p>
                <div className={`mt-2 grid gap-2 ${Math.max(...c.o.map(x => x.length)) <= 22 ? 'sm:grid-cols-3' : ''}`}>{c.o.map((o, k) => {
                  const on = chon[c.n] === k, mau = nop ? (k === c.a ? 'border-emerald-700 bg-emerald-50 text-emerald-950' : on ? 'border-red-700 bg-red-50 text-red-900' : 'border-slate-200') : on ? 'border-[#1d4ed8] bg-[#e3ebfb]' : 'border-slate-300';
                  return <button key={k} type="button" disabled={nop} aria-pressed={on} onClick={() => setChon({ ...chon, [c.n]: k })} className={`text-base min-h-[44px] px-3 py-1.5 rounded-lg border-2 text-left cursor-pointer disabled:cursor-default ${mau}`} lang="en"><b>{'ABC'[k]}.</b> {o}{nop && k === c.a && ' ✓'}{nop && on && k !== c.a && ' ✗'}</button>;
                })}</div>
                {nop && c.e && <p className="mt-2 text-base"><b>{chon[c.n] === c.a ? 'Đúng.' : chon[c.n] === undefined ? 'Em bỏ trống.' : 'Chưa đúng.'}</b> {c.e}</p>}
              </fieldset>
            ))}
            {nop && p.loi && <details className="rounded-xl bg-white border border-[#cddcf6] p-3"><summary className="font-bold cursor-pointer text-base">Xem lời bài nghe</summary>{p.loi.map(([ai, s], k) => <p key={k} className="mt-1 text-base" lang="en"><b>{ai}:</b> {s}</p>)}</details>}
          </div>
        </PhongLamBai>
      )}
      {mo === 'viet' && (
        <PhongLamBai mo ten="Viết đoạn văn" onThoat={() => setMo(null)}>
          <div className="space-y-3">
            <p className="text-base">Mỗi đề viết {grade === 6 ? '40–60' : '80–100'} từ. Bài viết được lưu trên máy này. Phần viết do thầy cô chấm, em so với bài mẫu để tự sửa.</p>
            {d.viet.map((v, k) => { const so = (viet[k] || '').trim().split(/\s+/).filter(Boolean).length; return (
              <section key={k} className="rounded-xl bg-white border border-[#cddcf6] p-3 space-y-2">
                <p className="text-base font-bold" lang="en">{k + 1}. {v.de}</p>
                <ul className="list-disc pl-5 text-base" lang="en">{v.y.map(x => <li key={x}>{x}</li>)}</ul>
                <textarea value={viet[k] || ''} onChange={e => ghiViet(k, e.target.value)} rows={5} aria-label={`Bài viết ${k + 1}`} className="w-full rounded-lg border-2 border-slate-300 p-3 text-base" lang="en" spellCheck={false} />
                <div className="flex items-center justify-between gap-3"><span className="text-base tabular-nums">{so} từ</span><button type="button" onClick={() => setXemMau({ ...xemMau, [k]: !xemMau[k] })} className={`${nut} text-base border-2 border-slate-300`}>{xemMau[k] ? 'Ẩn bài mẫu' : 'Xem bài mẫu'}</button></div>
                {xemMau[k] && <p className="rounded-lg bg-emerald-50 border border-emerald-700 p-3 text-base" lang="en">{v.mau}</p>}
              </section>
            ); })}
          </div>
        </PhongLamBai>
      )}
    </article>
  );
};
