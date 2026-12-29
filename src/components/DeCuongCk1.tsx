import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, Download, Volume2 } from 'lucide-react';
import { PhongLamBai } from './PhongLamBai';
import { Ck1StudyGuidePanel } from './Ck1StudyGuidePanel';
import audioPronunciationService from '../services/audioPronunciationService';
import { studentGradebookService, type StudentProfile } from '../services/studentGradebookService';
import { hashQuestionContent, recordSeenQuestions, selectNonRepeatingQuestions } from '../services/questionHistoryService';

/** o, a: câu chọn; d: câu gõ, các đáp án cách nhau bằng | */
interface Cau { n: number; s: string; o?: string[]; a?: number; d?: string; e?: string }
interface Thi { ten: string; unit: string; dung: string[]; bang: [string, string, string][]; dau: string }
interface BaiTap { id: string; ten: string; hd: string; loai: 'abc' | 'khung' | 'dien' | 'viet'; khung?: string[]; cau: Cau[] }
interface NguPhap { ten: string; thi?: number; dung: string[]; bang: [string, string][]; vd: [string, string][]; loi: [string, string][] }
interface Unit { u: number; ten: string; tu: [string, string, string, string][]; cum: [string, string][]; am: string[]; np: NguPhap[]; cau: [string, string, string][]; gt: [string, string, string][]; bt: BaiTap[] }
interface DuLieu {
  cauTruc: [string, string, string][]; thi: Thi[]; soSanh: [string, string][]; khongTiep: string; luyenThi: Cau[]; units: Unit[];
  nghe: { u: number; mp3: string; cau: Cau[]; tf: Cau[]; loi: [string, string][] }[];
  dang: { so: number; id: string; ten: string; hd: string; doan?: string; cau: Cau[] }[];
  viet: { de: string; y: string[]; mau: string }[];
}
interface Nhom { ten?: string; hd: string; doan?: string; khung?: string[]; viet?: boolean; cau: Cau[] }
interface Phan { id: string; ten: string; nho: string; mp3?: string; loi?: [string, string][]; nhom: Nhom[] }
interface Props { student: StudentProfile | null; grade: number; onNoi: () => void; onExam: () => void; onSaved: () => void }

const DAU = '[Đề cương cuối kì 1]';
const vn = (n: number) => n.toLocaleString('vi-VN');
const nut = 'min-h-[46px] px-4 rounded-xl font-bold cursor-pointer inline-flex items-center justify-center gap-2';
export const coDeCuongCk1 = (g: number) => g === 6 || g === 8;

/** Bỏ qua chữ hoa, dấu câu, khoảng trắng thừa; don't = do not. Giữ dấu ' của sở hữu cách */
const gon = (s: string) => s.toLowerCase().replace(/[’‘`´]/g, "'").replace(/\bcan't\b/g, 'can not').replace(/\bcannot\b/g, 'can not').replace(/\bwon't\b/g, 'will not').replace(/n't\b/g, ' not').replace(/'ll\b/g, ' will').replace(/'re\b/g, ' are').replace(/\bi'm\b/g, 'i am').replace(/[.,!?;:"“”…→()]/g, ' ').replace(/\s+/g, ' ').trim();
const dungCau = (c: Cau, v: number | string | undefined) => (c.d !== undefined ? typeof v === 'string' && !!v.trim() && c.d.split('|').some(x => gon(x) === gon(v)) : v === c.a);
/** [x] trong chữ là phần gạch chân */
const Gach: React.FC<{ s: string }> = ({ s }) => <>{s.split(/(\[[^\]]+\])/).map((x, i) => (x[0] === '[' ? <u key={i} className="decoration-2 underline-offset-4">{x.slice(1, -1)}</u> : x))}</>;

const Muc: React.FC<{ ten: string; phu?: string; children: React.ReactNode }> = ({ ten, phu, children }) => (
  <details className="group/muc rounded-xl border border-[#cddcf6]"><summary className="min-h-[46px] px-3 flex items-center justify-between gap-3 font-bold cursor-pointer list-none"><span>{ten}{phu && <span className="font-normal text-slate-600"> ({phu})</span>}</span><ChevronDown className="w-5 h-5 shrink-0 text-[#1d4ed8] group-open/muc:rotate-180" /></summary><div className="px-3 pb-3 space-y-3">{children}</div></details>
);
const BangThi: React.FC<{ x: Thi }> = ({ x }) => (
  <div className="space-y-2">
    <ul className="list-disc pl-5">{x.dung.map(y => <li key={y}>{y}</li>)}</ul>
    {x.bang.map(([a, b, c]) => <div key={a} className="rounded-lg bg-[#eef4ff] px-3 py-1.5"><span className="block text-slate-700">{a}</span><b className="block text-[#10245c]">{b}</b><span lang="en">{c}</span></div>)}
    <p><b>Dấu hiệu:</b> <span lang="en">{x.dau}</span></p>
  </div>
);

/** Đề cương ôn cuối học kì 1: lý thuyết và bài tập theo Unit, luyện theo dạng đề, viết, nói; tải Word, PDF về làm giấy */
export const DeCuongCk1: React.FC<Props> = ({ student, grade, onNoi, onExam, onSaved }) => {
  const [d, setD] = useState<DuLieu | null>(null);
  const [loi, setLoi] = useState(false);
  const [mo, setMo] = useState<string | null>(null);
  const [tl, setTl] = useState<Record<string, number | string>>({});
  const [nop, setNop] = useState(false);
  const [viet, setViet] = useState<Record<number, string>>({});
  const [xemMau, setXemMau] = useState<Record<number, boolean>>({});
  const [tam, setTam] = useState<Record<string, number>>({});
  const [retakeNonce, setRetakeNonce] = useState(0);
  const khoaViet = `gvai_viet_ck1_${grade}_${student?.id || 'khach'}`;
  const tai = () => { setLoi(false); fetch(`/de-cuong/ck1-${grade}.json?v=4`).then(r => (r.ok ? r.json() : Promise.reject())).then(setD).catch(() => setLoi(true)); };
  useEffect(tai, [grade]);
  useEffect(() => { try { setViet(JSON.parse(localStorage.getItem(khoaViet) || '{}')); } catch { setViet({}); } }, [khoaViet]);

  // Sắp xếp Trọng tâm Unit 4-6 trước (75%), Ôn lại Unit 1-3 sau (25%)
  const orderedUnits = useMemo(() => {
    if (!d) return [];
    const u46 = d.units.filter(u => u.u >= 4);
    const u13 = d.units.filter(u => u.u <= 3);
    return [...u46, ...u13];
  }, [d]);

  const theoUnit = useMemo<Phan[][]>(() => orderedUnits.map(u => {
    const n = d!.nghe.find(x => x.u === u.u) || d!.nghe[u.u - 1], nh = (ids: string[]): Nhom[] => u.bt.filter(b => ids.includes(b.id)).map(b => ({ ten: b.khung ? 'Điền từ vào câu' : b.ten, hd: b.khung ? 'Choose the correct word to complete each sentence.' : b.loai === 'viet' ? `${b.hd} Máy so với đáp án mẫu.` : b.hd, khung: b.khung, viet: b.loai === 'viet', cau: b.cau }));
    const tag = u.u >= 4 ? 'Trọng tâm CK1' : 'Ôn lại';
    return [
      { id: `u${u.u}tv`, ten: `Unit ${u.u} (${tag}): Từ vựng, ngữ pháp`, nho: 'Phát âm, điền từ, trắc nghiệm', nhom: nh(['pa', 'kc', 'tn']) },
      { id: `u${u.u}vc`, ten: `Unit ${u.u} (${tag}): Dạng từ, viết lại câu`, nho: 'Em tự gõ câu trả lời', nhom: nh(['dt', 'vl']) },
      { id: `nghe${u.u}`, ten: `Nghe Unit ${u.u} (${tag})`, nho: 'Chọn A, B, C và True, False', mp3: n.mp3, loi: n.loi, nhom: [{ hd: 'Listen and choose A, B or C.', cau: n.cau }, { hd: 'Listen again. Choose True or False.', cau: n.tf }] },
    ];
  }), [d, orderedUnits]);
  const theoDang = useMemo<Phan[]>(() => !d ? [] : d.dang.map(b => ({ id: b.id, ten: `Dạng ${b.so}: ${b.ten}`, nho: '', nhom: [{ hd: b.hd, doan: b.doan, cau: b.cau }] })), [d]);
  const luyenThi = useMemo<Phan | null>(() => d && { id: 'thi', ten: 'Bài tập trộn các thì', nho: 'Em tự gõ câu trả lời', nhom: [{ hd: 'Write the correct form of the verbs in brackets.', cau: d.luyenThi }] }, [d]);
  const phan = useMemo(() => [...theoUnit.flat(), ...(luyenThi ? [luyenThi] : []), ...theoDang], [theoUnit, theoDang, luyenThi]);
  const soCau = (x: Phan) => x.nhom.reduce((a, b) => a + b.cau.length, 0);

  const bai = student ? studentGradebookService.getSubmissions({ studentId: student.id }).filter(s => s.testTitle?.startsWith(DAU)) : [];
  const cao = (p: Phan) => { const l = bai.filter(b => b.testTitle === `${DAU} ${p.ten}`).map(b => Number(b.score)); const t = tam[p.id]; if (t !== undefined) l.push(t); return l.length ? Math.max(...l) : null; };
  const dat = (l: Phan[]) => l.filter(x => (cao(x) ?? 0) >= 7).length;
  const rawP = phan.find(x => x.id === mo);
  const p = useMemo(() => {
    if (!rawP) return undefined;
    if (retakeNonce === 0 || rawP.mp3 || rawP.nhom.some(g => !!g.doan)) return rawP;
    const scopeKey = `decuong_ck1_g${grade}_${rawP.id}`;
    return {
      ...rawP,
      nhom: rawP.nhom.map(g => ({
        ...g,
        cau: selectNonRepeatingQuestions(
          student?.id,
          scopeKey,
          g.cau,
          g.cau.length,
          c => hashQuestionContent(c.s, c.o)
        ).items,
      })),
    };
  }, [rawP, retakeNonce, grade, student?.id]);
  const tong = p ? soCau(p) : 0;
  const dung = p ? p.nhom.reduce((a, b, i) => a + b.cau.filter(c => dungCau(c, tl[`${i}-${c.n}`])).length, 0) : 0;
  const daLam = Object.values(tl).filter(v => typeof v === 'number' || v.trim()).length;

  const vao = (id: string, isRetake = false) => {
    setMo(id);
    setTl({});
    setNop(false);
    if (isRetake) setRetakeNonce(n => n + 1);
  };
  const nopBai = () => {
    if (!p) return;
    const diem = Math.round((dung / tong) * 100) / 10; setNop(true); setTam(t => ({ ...t, [p.id]: Math.max(t[p.id] ?? 0, diem) }));
    const keys = p.nhom.flatMap(g => g.cau.map(c => hashQuestionContent(c.s, c.o)));
    recordSeenQuestions(student?.id, `decuong_ck1_g${grade}_${p.id}`, keys);
    if (!student) return;
    studentGradebookService.recordSubmission({ studentId: student.id, studentCode: student.studentCode, studentName: student.name, classId: student.classId, className: student.className, grade, testType: 'online_quiz', unitNumber: 0, unitTitle: 'Ôn cuối kì 1', testTitle: `${DAU} ${p.ten}`, score: diem, correctCount: dung, totalQuestions: tong, timeSpentSeconds: 300 });
    onSaved();
  };
  const ghiViet = (k: number, s: string) => setViet(v => { const n = { ...v, [k]: s }; try { localStorage.setItem(khoaViet, JSON.stringify(n)); } catch { /* bỏ qua */ } return n; });

  if (loi) return <p className="rounded-xl bg-white border border-red-700 p-4 font-semibold">Chưa tải được đề cương. <button type="button" onClick={tai} className={`${nut} ml-2 bg-[#1d4ed8] text-white`}>Tải lại</button></p>;
  if (!d) return <p className="py-10 text-center">Đang mở đề cương…</p>;
  const tep = (dau: string, duoi: string) => `/de-cuong/${dau}-CK1-Tieng-Anh-${grade}.${duoi}?v=4`;
  const hang = (x: Phan) => { const c = cao(x); return (
    <li key={x.id} className="flex items-center gap-3 py-2">
      <span className={`w-6 h-6 shrink-0 rounded grid place-items-center border-2 ${(c ?? 0) >= 7 ? 'bg-emerald-700 border-emerald-700 text-white' : 'border-slate-400'}`}>{(c ?? 0) >= 7 && <Check className="w-4 h-4" />}</span>
      <span className="flex-1 min-w-0"><b className="block">{x.ten}</b><span className="text-slate-600">{x.nho && `${x.nho}. `}{soCau(x)} câu{c !== null && `, điểm cao nhất ${vn(c)}`}</span></span>
      <button type="button" onClick={() => vao(x.id)} className={`${nut} whitespace-nowrap ${c === null ? 'bg-[#1d4ed8] text-white' : c < 7 ? 'bg-[#c2410c] text-white' : 'border-2 border-slate-300 bg-white'}`}>{c === null ? 'Làm bài' : 'Làm lại'}</button>
    </li>
  ); };
  const the = 'rounded-2xl bg-white border border-[#cddcf6] p-4 sm:p-5';

  const cauHoi = (c: Cau, i: number, khoa: string, nh: Nhom) => {
    const v = tl[khoa], ok = dungCau(c, v), trong = v === undefined || (typeof v === 'string' && !v.trim());
    return (
      <fieldset key={khoa} className="rounded-xl bg-white border border-[#cddcf6] p-3">
        <legend className="sr-only">Câu {i}</legend>
        <p className="text-base font-bold" lang="en">{i}. {c.s}</p>
        {c.d !== undefined ? (
          <>
            <input type="text" value={(v as string) || ''} disabled={nop} onChange={e => setTl({ ...tl, [khoa]: e.target.value })} aria-label={`Câu trả lời ${i}`} placeholder={nh.viet ? 'Viết cả câu' : 'Gõ câu trả lời'} lang="en" autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
              className={`mt-2 w-full ${nh.viet ? '' : 'sm:max-w-sm'} min-h-[46px] rounded-lg border-2 px-3 text-base ${nop ? (ok ? 'border-emerald-700 bg-emerald-50 text-emerald-950' : 'border-red-700 bg-red-50 text-red-900') : 'border-slate-300 bg-white'}`} />
            {nop && <p className="mt-2 text-base"><b>{ok ? 'Đúng.' : trong ? 'Em bỏ trống.' : 'Chưa đúng.'}</b> {!ok && <>Đáp án: <span className="font-semibold text-emerald-800" lang="en">{c.d.split('|').join(' / ')}</span></>}</p>}
          </>
        ) : (
          <>
            <div className={`mt-2 grid gap-2 ${c.o!.length === 2 ? 'grid-cols-2 sm:max-w-sm' : c.o!.length > 3 ? 'grid-cols-2 sm:grid-cols-3' : Math.max(...c.o!.map(x => x.length)) <= 22 ? 'sm:grid-cols-3' : ''}`}>{c.o!.map((o, k) => {
              const on = v === k, mau = nop ? (k === c.a ? 'border-emerald-700 bg-emerald-50 text-emerald-950' : on ? 'border-red-700 bg-red-50 text-red-900' : 'border-slate-200') : on ? 'border-[#1d4ed8] bg-[#e3ebfb]' : 'border-slate-300';
              return <button key={k} type="button" disabled={nop} aria-pressed={on} onClick={() => setTl({ ...tl, [khoa]: k })} className={`text-base min-h-[44px] px-3 py-1.5 rounded-lg border-2 text-left cursor-pointer disabled:cursor-default ${mau}`} lang="en">{c.o!.length === 3 && <b>{'ABC'[k]}. </b>}<Gach s={o} />{nop && k === c.a && ' ✓'}{nop && on && k !== c.a && ' ✗'}</button>;
            })}</div>
            {nop && (c.e || !ok) && <p className="mt-2 text-base"><b>{ok ? 'Đúng.' : trong ? 'Em bỏ trống.' : 'Chưa đúng.'}</b> {c.e}</p>}
          </>
        )}
      </fieldset>
    );
  };
  let so = 0;

  return (
    <article className="space-y-5 text-slate-900">
      <header className={`${the} space-y-3`}>
        <h2 className="text-2xl font-black text-[#10245c]">Đề cương ôn cuối học kì 1, Tiếng Anh {grade}</h2>
        <p>Tỉ trọng chuẩn: <b>75% Trọng tâm Unit 4–6</b> • <b>25% Ôn lại Unit 1–3</b>. Em đã đạt <b>{dat(phan)}/{phan.length}</b> bài (từ 7 điểm trở lên).</p>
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

      <section className={the}>
        <h3 className="text-xl font-black text-[#10245c]">1. Học và làm bài theo Unit (Trọng tâm Unit 4–6 trước, Ôn lại Unit 1–3)</h3>
        <div className="divide-y divide-[#e2eaf8]">{orderedUnits.map((u, k) => (
          <details key={u.u} className="group"><summary className="min-h-[52px] flex items-center justify-between gap-3 cursor-pointer list-none"><span><b>Unit {u.u}: {u.ten}</b> <span className={`inline-block ml-1 px-2 py-0.5 rounded-full text-xs font-extrabold ${u.u >= 4 ? 'bg-[#dbeafe] text-[#10245c]' : 'bg-slate-100 text-slate-700'}`}>{u.u >= 4 ? 'Trọng tâm 75%' : 'Ôn lại 25%'}</span><span className="block text-slate-600">Đạt {dat(theoUnit[k])}/{theoUnit[k].length} bài</span></span><ChevronDown className="w-5 h-5 shrink-0 text-[#1d4ed8] group-open:rotate-180" /></summary>
            <div className="pb-4 space-y-2">
              <Muc ten="Từ vựng" phu={`${u.tu.length} từ`}>
                <ul className="grid sm:grid-cols-2 gap-x-6">{u.tu.map(w => <li key={w[0]} className="flex items-center gap-2 py-1"><button type="button" onClick={() => audioPronunciationService.speak(w[0].replace(/\s*\(.*\)/, ''))} aria-label={`Nghe ${w[0]}`} className="w-11 h-11 shrink-0 grid place-items-center rounded-lg bg-[#eef4ff] text-[#1d4ed8] cursor-pointer"><Volume2 className="w-5 h-5" /></button><span><b lang="en">{w[0]}</b> <span className="text-slate-600">{w[1]}</span> {w[3]}</span></li>)}</ul>
                <div><b>Cụm từ hay gặp</b><ul className="mt-1 grid sm:grid-cols-2 gap-x-6">{u.cum.map(([a, b]) => <li key={a} className="py-0.5"><b lang="en">{a}</b>: {b}</li>)}</ul></div>
              </Muc>
              <Muc ten="Phát âm"><ul className="list-disc pl-5 space-y-1">{u.am.map(x => <li key={x}>{x}</li>)}</ul></Muc>
              <Muc ten="Ngữ pháp" phu={u.np.map(c => c.ten).join(', ')}>{u.np.map(c => (
                <div key={c.ten} className="space-y-2"><h4 className="font-black text-[#10245c]">{c.ten}</h4>
                  {c.thi !== undefined && <BangThi x={d.thi[c.thi]} />}
                  {c.dung.length > 0 && <ul className="list-disc pl-5">{c.dung.map(x => <li key={x}>{x}</li>)}</ul>}
                  {c.bang.length > 0 && <table className="w-full border-collapse"><thead><tr>{c.bang[0].map(x => <th key={x} className="border border-[#cddcf6] bg-[#eef4ff] px-2 py-1 text-left">{x}</th>)}</tr></thead><tbody>{c.bang.slice(1).map(r => <tr key={r[0] + r[1]}>{r.map((x, j) => <td key={j} className="border border-[#cddcf6] px-2 py-1 align-top">{x}</td>)}</tr>)}</tbody></table>}
                  {c.vd.map(([a, b]) => <p key={a}><span lang="en">{a}</span> <span className="text-slate-600">{b}</span></p>)}
                  {c.loi.map(([a, b]) => <p key={a} lang="en"><span className="text-red-800">✗ {a}</span><br /><span className="text-emerald-800 font-semibold">✓ {b}</span></p>)}
                </div>))}
              </Muc>
              <Muc ten="Cấu trúc câu" phu={`${u.cau.length} cấu trúc`}><ul className="space-y-2">{u.cau.map(([a, b, c]) => <li key={a} className="rounded-lg bg-[#eef4ff] px-3 py-1.5"><b className="text-[#10245c]">{a}</b><span className="block">{b}</span><span className="block text-slate-700" lang="en">{c}</span></li>)}</ul></Muc>
              <Muc ten="Mẫu câu giao tiếp"><ul className="space-y-2">{u.gt.map(([t, a, b]) => <li key={t}><b>{t}</b><span className="block" lang="en">A: {a}</span><span className="block" lang="en">B: {b}</span></li>)}</ul></Muc>
              <ul className="divide-y divide-[#e2eaf8]">{theoUnit[k].map(hang)}
                <li className="flex items-center gap-3 py-2"><span className="flex-1 min-w-0"><b className="block">Nói theo chủ điểm: {u.ten}</b><span className="text-slate-600">Máy hỏi, em trả lời, chấm trên thang 20 điểm</span></span><button type="button" onClick={onNoi} className={`${nut} whitespace-nowrap bg-[#be185d] text-white`}>Luyện nói</button></li>
              </ul>
            </div>
          </details>
        ))}</div>
      </section>

      <section className={`${the} space-y-2`}>
        <h3 className="text-xl font-black text-[#10245c]">2. Tổng hợp các thì</h3>
        {d.thi.map(x => <Muc key={x.ten} ten={x.ten}><BangThi x={x} /></Muc>)}
        <Muc ten="So sánh các thì"><ul className="space-y-2">{d.soSanh.map(([a, b]) => <li key={a} className="rounded-lg bg-[#eef4ff] px-3 py-1.5" lang="en">{a}<br />{b}</li>)}</ul><p><b>Lưu ý:</b> {d.khongTiep}</p></Muc>
        {luyenThi && <ul>{hang(luyenThi)}</ul>}
      </section>

      <section className={the}>
        <h3 className="text-xl font-black text-[#10245c]">3. Luyện theo dạng đề kiểm tra</h3>
        <p className="text-slate-600">Dạng 1 và 2 là nghe hiểu, em làm trong từng Unit ở trên.</p>
        <ul className="divide-y divide-[#e2eaf8] lg:grid lg:grid-cols-2 lg:gap-x-8 lg:divide-y-0">{theoDang.map(hang)}</ul>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => setMo('viet')} className={`${nut} bg-[#1d4ed8] text-white`}>Dạng 8: Viết đoạn văn ({d.viet.length} đề)</button>
          <button type="button" onClick={onExam} className={`${nut} bg-[#047857] text-white`}>Làm đề cuối kì đầy đủ</button>
        </div>
      </section>
      <Ck1StudyGuidePanel grade={grade} compact />

      {p && (
        <PhongLamBai mo ten={p.ten} daLam={[daLam, tong]} dau={`${p.id}-${nop}`} onThoat={() => setMo(null)}
          nut={nop ? { chu: 'Làm lại', bam: () => vao(p.id, true) } : { chu: 'Nộp bài', bam: nopBai }}
          hoi={!nop && daLam > 0 ? 'Em đang làm dở. Thoát thì bài này không được tính điểm.' : null}
          hoiNop={!nop && daLam < tong ? `Em còn ${tong - daLam} câu chưa làm. Nộp bài luôn?` : null}>
          <div className="space-y-3">
            {nop && <div className="rounded-xl bg-white border-2 border-[#1d4ed8] p-4" role="status"><p className="giu-co font-black text-[#1d4ed8] text-3xl">{vn(Math.round((dung / tong) * 100) / 10)}/10</p><p className="text-base">Đúng {dung}/{tong} câu. {dung / tong >= 0.7 ? 'Em đã đạt bài này.' : 'Em xem đáp án bên dưới rồi làm lại để đạt 7 điểm.'}</p></div>}
            {p.mp3 && <div className="giu-dinh sticky top-[52px] z-20 rounded-xl bg-[#e3ebfb] p-2"><audio controls preload="none" src={p.mp3} className="w-full h-11" /></div>}
            {p.nhom.map((b, i) => (
              <section key={i} className="space-y-3">
                <div>{b.ten && <h3 className="text-base font-black text-[#10245c]">{b.ten}</h3>}<p className="text-base text-slate-700">{b.hd}</p></div>
                {b.doan && <p className="rounded-xl bg-white border border-[#cddcf6] p-4 text-base" lang="en">{b.doan}</p>}
                {b.cau.map(c => cauHoi(c, ++so, `${i}-${c.n}`, b))}
              </section>
            ))}
            {nop && p.loi && <details className="rounded-xl bg-white border border-[#cddcf6] p-3"><summary className="font-bold cursor-pointer text-base">Xem lời bài nghe</summary>{p.loi.map(([ai, s], k) => <p key={k} className="mt-1 text-base" lang="en"><b>{ai}:</b> {s}</p>)}</details>}
          </div>
        </PhongLamBai>
      )}
      {mo === 'viet' && (
        <PhongLamBai mo ten="Viết đoạn văn" onThoat={() => setMo(null)}>
          <div className="space-y-3">
            <p className="text-base">Mỗi đề viết {grade === 6 ? '40–60' : '80–100'} từ. Bài viết được lưu trên máy này. Phần viết do thầy cô chấm, em so với bài mẫu để tự sửa.</p>
            {d.viet.map((v, k) => { const st = (viet[k] || '').trim().split(/\s+/).filter(Boolean).length; return (
              <section key={k} className="rounded-xl bg-white border border-[#cddcf6] p-3 space-y-2">
                <p className="text-base font-bold" lang="en">{k + 1}. {v.de}</p>
                <ul className="list-disc pl-5 text-base" lang="en">{v.y.map(x => <li key={x}>{x}</li>)}</ul>
                <textarea value={viet[k] || ''} onChange={e => ghiViet(k, e.target.value)} rows={5} aria-label={`Bài viết ${k + 1}`} className="w-full rounded-lg border-2 border-slate-300 p-3 text-base" lang="en" spellCheck={false} />
                <div className="flex items-center justify-between gap-3"><span className="text-base tabular-nums">{st} từ</span><button type="button" onClick={() => setXemMau({ ...xemMau, [k]: !xemMau[k] })} className={`${nut} text-base border-2 border-slate-300`}>{xemMau[k] ? 'Ẩn bài mẫu' : 'Xem bài mẫu'}</button></div>
                {xemMau[k] && <p className="rounded-lg bg-emerald-50 border border-emerald-700 p-3 text-base" lang="en">{v.mau}</p>}
              </section>
            ); })}
          </div>
        </PhongLamBai>
      )}
    </article>
  );
};
