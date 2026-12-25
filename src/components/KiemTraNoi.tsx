import { PhongLamBai } from './PhongLamBai';
import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Mic, Square, Volume2 } from 'lucide-react';
import { docMau as docGiong, dungDoc, napGiong } from '../services/giongMau';
import { studentGradebookService, type StudentProfile } from '../services/studentGradebookService';
import { chamBaiNoi, datYeuCau, diemPhuLuc, type DeNoi, type KetQuaNoi, type TraLoi } from '../services/chamNoi';

const vn = (n: number) => n.toLocaleString('vi-VN');
const SRC = () => { const w = window as any; return (w.SpeechRecognition || w.webkitSpeechRecognition) as (new () => any) | undefined; };
const DAU = '[Kiểm tra nói]';
type ChuDeNoi = DeNoi & { u: number; khung: string[] };
export const tenBaiNoi = (khoi: number, hk: 1 | 2, so: number) => `${DAU} Lớp ${khoi} học kì ${hk}, đề ${so}`;
const loiMic = (h: string) => (h === 'network' ? 'Trình duyệt này không nhận được giọng nói. Em mở web bằng Chrome, Edge hoặc Safari.' : h === 'khong-bat' ? 'Micro chưa bật được. Em bấm nút bên dưới để tiếp tục.' : 'Em cho phép web dùng micro rồi bấm tiếp tục.');
/** Câu mẫu có nhiều cách trả lời thì chỉ đọc cách đầu tiên */
const docMau = (m: string) => m.split(' / ')[0].replace(/([A-Za-z]+)(?:\/[A-Za-z]+)+/g, '$1').replace(/\s*\(or [^)]*\)/g, '');
/** Dạng bài và yêu cầu từng khối, theo Phụ lục 2: Định dạng đề kiểm tra kỹ năng Nói, năm học 2026-2027 */
const KHOI: Record<number, [p1: string, p2: string, can: string]> = {
  6: ['Picture Talk: nhìn tranh, trả lời câu hỏi', 'About You: nói về bản thân', 'Trả lời mỗi câu 1–2 câu, thêm được 1 chi tiết. Nối ý bằng and, because.'],
  7: ['Describe a Picture: tả tranh theo 3 gợi ý', 'Personal Topic: nói về một chủ đề của em', 'Nói 3–4 câu có liên quan, thêm thông tin và một lý do đơn giản.'],
  8: ['Short Topic Talk: có 30 giây chuẩn bị, nói 4–5 câu', 'Choose & Say Why: chọn một trong ba và nói lý do', 'Nói có thứ tự, nêu lựa chọn của em và ít nhất 1 lý do.'],
  9: ['Photo Talk: tả ảnh và nêu ý kiến', 'Compare & Choose: so sánh rồi chọn', 'Nói về ít nhất hai lựa chọn, so sánh đơn giản, chọn một và giải thích.'],
};
type Pha = 'chon' | 'mo' | 'chuanBi' | 'hoi' | 'nghe' | 'cho' | 'ket';

interface Props { student: StudentProfile | null; grade: number; onSaved: () => void }

/** Bài kiểm tra nói trên 20 điểm, theo kịch bản giám khảo trong bộ tạo đề Tiếng Anh THCS. Chấm riêng, không tính vào phần trăm chỉ tiêu. */
export const KiemTraNoi: React.FC<Props> = ({ student, grade, onSaved }) => {
  const [kho, setKho] = useState<Record<string, DeNoi[]> | null>(null);
  const [loiTai, setLoiTai] = useState(false);
  const [chuDe, setChuDe] = useState<ChuDeNoi[]>([]);
  const [kieu, setKieu] = useState<'chuDe' | 'de'>('chuDe');
  const [hk, setHk] = useState<1 | 2>(() => { const m = new Date().getMonth() + 1; return m >= 8 || m === 1 ? 1 : 2; });
  const [so, setSo] = useState(0);
  const [luyen, setLuyen] = useState(false);
  const [pha, setPha] = useState<Pha>('chon');
  const [i, setI] = useState(0);
  const [tam, setTam] = useState('');
  const [dem, setDem] = useState(0);
  const [loi, setLoi] = useState('');
  const [goi, setGoi] = useState('');
  const [chao, setChao] = useState(false);
  const [kq, setKq] = useState<KetQuaNoi | null>(null);
  const [tl, setTl] = useState<TraLoi[]>([]);
  const phien = useRef(0), may = useRef<any>(null), dungNghe = useRef<(() => void) | null>(null);
  const tai = () => { setLoiTai(false); fetch('/kiem-tra-noi/de.json?v=20261223b').then(r => (r.ok ? r.json() : Promise.reject())).then(setKho).catch(() => setLoiTai(true)); fetch('/kiem-tra-noi/chu-de.json?v=1').then(r => (r.ok ? r.json() : {})).then((x: Record<string, ChuDeNoi[]>) => setChuDe(x[String(grade)] || [])).catch(() => { /* chưa có chủ đề thì chỉ hiện đề thi */ }); };
  const ngung = () => { phien.current++; try { may.current?.abort?.(); } catch { /* bỏ qua */ } dungDoc(); };
  useEffect(() => { tai(); void napGiong('chung'); return ngung; }, []);

  const theoChuDe = kieu === 'chuDe' && chuDe.length > 0, ds: DeNoi[] = theoChuDe ? chuDe : kho?.[`${grade}_CK${hk}`] || [];
  const ten = (k: number) => (theoChuDe ? `${DAU} Lớp ${grade}, chủ đề Unit ${chuDe[k].u}` : tenBaiNoi(grade, hk, k + 1));
  const de = ds[so], c = de?.q[i], coMay = !!SRC();
  // Tải trước giọng giám khảo của đề đang chọn
  useEffect(() => { if (de) void napGiong(theoChuDe ? `cd-${grade}-${so}` : `kt-${grade}_CK${hk}-${so}`); }, [de, theoChuDe, grade, hk, so]);
  const bai = student ? studentGradebookService.getSubmissions({ studentId: student.id }).filter(s => s.testTitle?.startsWith(DAU)) : [];

  /** Giám khảo đọc câu hỏi; chờ đọc xong mới bật micro */
  const doc = (s: string, p: number) => new Promise<void>(xong => {
    let roi = false; const ra = () => { if (!roi) { roi = true; xong(); } };
    const cau = s.replace(/\s*\/\s*/g, ' or ');
    void docGiong(cau).then(ra);
    // Phòng khi máy không báo đọc xong: chờ theo độ dài câu, dư khoảng gấp rưỡi thời gian đọc
    window.setTimeout(ra, 7000 + s.length * 130);
    const t = window.setInterval(() => { if (phien.current !== p) { window.clearInterval(t); ra(); } if (roi) window.clearInterval(t); }, 200);
  });

  /** Nghe một câu trả lời. Câu dài cho nói đến 60 giây, câu ngắn 25 giây; im lặng một lúc thì tự dừng */
  const nghe = (dai: boolean, p: number) => new Promise<{ chu: string; ro: number | null; cho: number; hong?: string }>(xong => {
    const SR = SRC()!, bd = Date.now(), han = dai ? 60 : 25; let chu = '', xongDoan = '', gom = '', diem: [number, number][] = [], dau = 0, cuoi = Date.now(), het = false, hong = '';
    const ket = () => { if (het) return; het = true; window.clearInterval(t); dungNghe.current = null; try { may.current?.stop(); } catch { /* đã dừng */ } const n = diem.reduce((a, d) => a + d[1], 0); xong({ chu: `${chu} ${xongDoan} ${gom}`.replace(/\s+/g, ' ').trim(), ro: n ? diem.reduce((a, d) => a + d[0] * d[1], 0) / n : null, cho: dau ? (dau - bd) / 1000 : 99, hong }); };
    dungNghe.current = () => { try { may.current?.stop(); } catch { /* bỏ qua */ } window.setTimeout(ket, 700); };
    const chay = () => {
      if (het || phien.current !== p) return ket();
      const r = new SR(); may.current = r; r.lang = 'en-US'; r.interimResults = true; r.continuous = true; r.maxAlternatives = 1; xongDoan = '';
      r.onresult = (e: any) => { let a = '', b = ''; diem = diem.filter(d => d.length === 2); for (const x of Array.from(e.results as ArrayLike<any>)) { if (x.isFinal) a += ' ' + x[0].transcript; else b += ' ' + x[0].transcript; } const moi = e.results[e.resultIndex]; if (moi?.isFinal && moi[0].confidence > 0) diem.push([moi[0].confidence, moi[0].transcript.trim().split(/\s+/).length]); xongDoan = a; gom = b; if (!dau) dau = Date.now(); cuoi = Date.now(); if (phien.current === p) setTam(`${chu} ${a} ${b}`.trim()); };
      r.onerror = (e: any) => { if (['not-allowed', 'service-not-allowed', 'network', 'audio-capture'].includes(e.error)) hong = e.error; };
      r.onend = () => { chu = `${chu} ${xongDoan} ${gom}`.replace(/\s+/g, ' ').trim(); xongDoan = gom = ''; if (hong || het) return ket(); window.setTimeout(chay, 120); };
      try { r.start(); } catch { hong = 'khong-bat'; ket(); }
    };
    const t = window.setInterval(() => { const s = (Date.now() - bd) / 1000; if (phien.current !== p) return ket(); setDem(Math.max(0, Math.ceil(han - s))); if (s >= han || (dau && Date.now() - cuoi > (dai ? 6000 : 3000)) || (!dau && s > 11)) ket(); }, 250);
    chay();
  });

  const chay = async (tu = 0, cu: TraLoi[] = []) => {
    const p = ++phien.current, song = () => phien.current === p; setLoi(''); setKq(null); let ds2 = [...cu]; setTl(ds2);
    // Opening: chào hỏi cho em quen, không tính điểm, không tính là một phase
    if (tu === 0) {
      setI(0); setTam(''); setChao(true);
      for (const cau of luyen ? [] : ["Hello. I'm your examiner today. What's your name?", 'Nice to meet you. How are you today?']) {
        setGoi(cau); setTam(''); setPha('mo'); await doc(cau, p); if (!song()) return;
        setPha('nghe'); const a = await nghe(false, p); if (!song()) return;
        if (a.hong) { setPha('cho'); setLoi(loiMic(a.hong)); return; }
      }
      const vao = "Good. Let's start now."; setGoi(vao); setPha('mo'); await doc(vao, p); if (!song()) return; setChao(false);
    }
    for (let j = tu; j < de.q.length; j++) {
      if (!song()) return; const q = de.q[j]; setI(j); setTam(''); setGoi('');
      if (q.d) { setPha('hoi'); await doc(q.d, p); if (!song()) return; }
      if (grade === 8 && j === 0) { setPha('chuanBi'); for (let g = 30; g > 0; g--) { if (!song()) return; setDem(g); await new Promise(r => setTimeout(r, 1000)); } }
      setPha('hoi'); await doc(q.s, p); if (!song()) return;
      setPha('nghe'); let a = await nghe(!!q.dai, p); if (!song()) return;
      if (a.hong) { setPha('cho'); setTl(ds2); setLoi(loiMic(a.hong)); return; }
      let goiY = false, chu = a.chu;
      // Giống giám khảo thật: im lặng hoặc trả lời chưa tới ý thì hỏi gợi ý một lần
      if (q.b.length && datYeuCau(de, q, chu, grade) < 0.35) { goiY = true; const b = q.b[0]; setGoi(b); setPha('hoi'); await doc(b, p); if (!song()) return; setPha('nghe'); const a2 = await nghe(!!q.dai, p); if (!song()) return; chu = `${chu} ${a2.chu}`.trim(); a = { ...a2, ro: a2.ro ?? a.ro }; }
      ds2 = [...ds2]; ds2[j] = { nghe: chu, ro: a.ro, cho: a.cho, goiY }; setTl(ds2);
      if (luyen) { setPha('cho'); return; }
    }
    if (!song()) return; await doc("OK. That's the end of the test. Thank you. Goodbye.", p); if (!song()) return; xongBai(ds2);
  };
  const xongBai = (d: TraLoi[]) => {
    const k = chamBaiNoi(de, d, grade); setKq(k); setPha('ket');
    if (!student || luyen) return;
    studentGradebookService.recordSubmission({ studentId: student.id, studentCode: student.studentCode, studentName: student.name, classId: student.classId, className: student.className, grade, testType: 'online_quiz', unitNumber: 0, unitTitle: 'Kiểm tra nói', testTitle: `${ten(so)}: ${vn(k.tong)}/20`, score: k.tong / 2, correctCount: Math.round(k.tong), totalQuestions: 20, timeSpentSeconds: 420 });
    onSaved();
  };
  const chayRef = useRef<() => void>(() => {}); chayRef.current = () => { void chay(); };
  const thoat = () => { ngung(); setChao(false); setPha('chon'); };

  const nut = 'min-h-[52px] px-5 rounded-xl font-extrabold text-lg cursor-pointer';
  if (loiTai) return <p className="rounded-xl bg-white border border-red-700 p-4 font-semibold">Chưa tải được đề nói. <button type="button" onClick={tai} className="ml-2 min-h-[44px] px-4 rounded-xl bg-[#1d4ed8] text-white cursor-pointer">Tải lại</button></p>;
  if (!kho) return <p className="py-10 text-center">Đang mở bộ đề nói…</p>;

  if (pha === 'chon') return (
    <section className="space-y-5 text-slate-900">
      <div><h2 className="text-2xl font-black text-[#10245c]">Kiểm tra nói, thang 20 điểm</h2><p className="text-slate-700">Giám khảo hỏi bằng tiếng Anh, em trả lời vào micro. Bài này chấm riêng, không cộng vào phần trăm chỉ tiêu, để em biết khả năng nói thật của mình.</p></div>
      {KHOI[grade] && <div className="rounded-xl bg-white border border-[#cddcf6] p-4"><p><b>Phase 1.</b> {KHOI[grade][0]}</p><p><b>Phase 2.</b> {KHOI[grade][1]}</p><p className="mt-1"><b>Yêu cầu lớp {grade}:</b> {KHOI[grade][2]}</p></div>}
      {!coMay && <p className="rounded-xl border-2 border-amber-500 bg-amber-50 px-4 py-3 text-amber-950"><b>Trình duyệt này không nhận được giọng nói.</b> Em mở dekiemtraso.com bằng Chrome, Edge hoặc Safari để làm bài.</p>}
      {chuDe.length > 0 && <div className="flex gap-2" role="group" aria-label="Kiểu luyện">{([['chuDe', 'Ôn theo chủ đề'], ['de', 'Đề thi thử']] as const).map(([k, t]) => <button key={k} type="button" aria-pressed={kieu === k} onClick={() => { setKieu(k); setSo(0); }} className={`min-h-[48px] flex-1 rounded-xl border-2 font-bold cursor-pointer ${kieu === k ? 'bg-[#be185d] border-[#be185d] text-white' : 'bg-white border-slate-300'}`}>{t}</button>)}</div>}
      {theoChuDe ? <p>Học kì 1 có {chuDe.length} chủ đề, mỗi Unit một chủ đề. Em xem mẫu câu, luyện trước rồi vào thi.</p> : <div className="flex gap-2" role="group" aria-label="Học kì">{([1, 2] as const).map(h => <button key={h} type="button" aria-pressed={hk === h} onClick={() => { setHk(h); setSo(0); }} className={`min-h-[46px] flex-1 rounded-xl border-2 font-bold cursor-pointer ${hk === h ? 'bg-[#1d4ed8] border-[#1d4ed8] text-white' : 'bg-white border-slate-300'}`}>Học kì {h === 1 ? 'I' : 'II'}</button>)}</div>}
      <ul className="space-y-2" aria-label="Chọn đề">{ds.map((d, k) => { const l = bai.filter(b => b.testTitle.startsWith(ten(k) + ':')), cao = l.length ? Math.max(...l.map(b => Number(b.score) * 2)) : null; return (
        <li key={k}><button type="button" aria-pressed={so === k} onClick={() => setSo(k)} className={`w-full min-h-[60px] rounded-xl border-2 bg-white px-4 py-2 flex items-center gap-3 text-left cursor-pointer ${so === k ? 'border-[#be185d] ring-2 ring-[#be185d]' : 'border-[#cddcf6]'}`}><span className="flex-1 min-w-0"><b className="block">{theoChuDe ? `Unit ${chuDe[k].u}` : `Đề ${k + 1}`}</b><span className="block text-slate-700" lang="en">{d.ten}</span></span>{cao !== null && <span className="text-right whitespace-nowrap"><b className="text-xl text-[#be185d]">{vn(cao)}/20</b><span className="block text-[14px]">{l.length} lần thi</span></span>}</button></li>); })}</ul>
      {theoChuDe && chuDe[so] && <div className="rounded-xl bg-white border border-[#cddcf6] p-4"><p className="font-bold">Mẫu câu cho Unit {chuDe[so].u}</p><ul className="mt-1 list-disc pl-5" lang="en">{chuDe[so].khung.map(x => <li key={x}>{x}</li>)}</ul></div>}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!coMay} onClick={() => { setLuyen(false); window.setTimeout(() => chayRef.current(), 0); }} className={`${nut} flex-1 bg-[#be185d] text-white disabled:opacity-45`}>Vào thi</button>
        <button type="button" disabled={!coMay} onClick={() => { setLuyen(true); window.setTimeout(() => chayRef.current(), 0); }} className={`${nut} flex-1 border-2 border-[#be185d] text-[#be185d] bg-white disabled:opacity-45`}>Luyện trước, có câu mẫu</button>
      </div>
      <p className="text-[15px] text-slate-600">Máy chấm theo bốn tiêu chí: hoàn thành nhiệm vụ, ngôn ngữ, phát âm, tương tác. Điểm để em tự biết mức của mình, điểm chính thức do thầy cô chấm. Giọng nói được trình duyệt gửi đi để nhận dạng, web không lưu bản ghi âm.</p>
    </section>
  );

  if (pha === 'ket' && kq) return (
    <section className="space-y-5 text-slate-900" role="status">
      <div className="rounded-2xl border-2 border-[#be185d] bg-white p-5 text-center"><p className="font-bold">{luyen ? 'Kết quả luyện, không lưu điểm' : ten(so).replace(DAU + ' ', '')}</p><p className="text-6xl font-black text-[#be185d] tabular-nums">{vn(kq.tong)}<span className="text-3xl">/20</span></p><p className="text-xl font-extrabold">{kq.muc}</p><p className="mt-2">Tính theo thang 2 điểm của bài cuối kì: <b className="tabular-nums">{vn(kq.tieuChi.reduce((a, t) => a + diemPhuLuc(t.diem), 0))}/2 điểm</b></p></div>
      <ul className="grid sm:grid-cols-2 gap-2">{kq.tieuChi.map(t => <li key={t.ten} className="rounded-xl bg-white border border-[#cddcf6] p-3"><p className="flex justify-between"><b>{t.ten}</b><b className="tabular-nums">{vn(t.diem)}/5 <span className="font-normal text-slate-600">({vn(diemPhuLuc(t.diem))})</span></b></p><span className="block h-2 my-1.5 rounded-full bg-slate-200 overflow-hidden"><span className="block h-full" style={{ width: `${t.diem * 20}%`, background: t.diem >= 4 ? '#047857' : t.diem >= 2 ? '#d97706' : '#b91c1c' }} /></span><p className="text-slate-700">{t.nhanXet}</p></li>)}</ul>
      <div><h3 className="text-xl font-extrabold text-[#10245c] mb-2">Xem lại từng câu</h3><ol className="space-y-2">{de.q.map((q, j) => <li key={j} className={`rounded-xl bg-white border-l-8 border p-3 ${kq.cau[j].dat >= 0.7 ? 'border-l-emerald-700' : kq.cau[j].dat >= 0.35 ? 'border-l-amber-500' : 'border-l-red-700'}`}><p className="font-bold" lang="en">{q.s}</p><p><span className="text-slate-600">Em nói: </span><span lang="en">{tl[j]?.nghe || '(chưa trả lời)'}</span></p>{tl[j]?.goiY && <p className="text-amber-800">Câu này em cần gợi ý.</p>}{kq.cau[j].loi.map(l => <p key={l} className="text-red-800">{l}.</p>)}<p><span className="text-slate-600">Tham khảo: </span><span lang="en">{q.m}</span> <button type="button" onClick={() => { const p = ++phien.current; doc(docMau(q.m), p); }} aria-label="Nghe câu tham khảo" className="align-middle w-11 h-11 inline-grid place-items-center text-[#1d4ed8] cursor-pointer"><Volume2 className="w-5 h-5" /></button></p></li>)}</ol></div>
      <div className="flex gap-2"><button type="button" onClick={thoat} className={`${nut} flex-1 bg-[#1d4ed8] text-white`}>Chọn đề khác</button><button type="button" onClick={() => chay()} className={`${nut} flex-1 border-2 border-[#be185d] text-[#be185d] bg-white`}>Làm lại đề này</button></div>
    </section>
  );

  const p1 = !c || c.p === 1, anh = p1 ? de.a1 : de.a2 || de.a1, the = p1 ? de.g1 : de.g2;
  return (
    <PhongLamBai mo phongTo ten={luyen ? 'Luyện nói' : 'Kiểm tra nói'} daLam={[Object.keys(tl).length, de.q.length]} hoi={luyen ? null : 'Em đang thi nói. Thoát thì bài này không được tính điểm.'} onThoat={thoat} dau={i}>
    <section className="space-y-4 text-slate-900">
      <div className="flex items-center justify-between gap-3"><button type="button" onClick={thoat} className="an-lam-bai inline-flex items-center gap-1.5 min-h-[44px] font-bold text-[#1d4ed8] cursor-pointer"><ArrowLeft className="w-5 h-5" /> Dừng bài</button><b>{chao ? 'Opening: chào hỏi, không tính điểm' : `${luyen ? 'Luyện' : 'Thi'}: câu ${i + 1}/${de.q.length}`}</b></div>
      <div className="flex gap-1">{de.q.map((_, j) => <span key={j} className="h-2 flex-1 rounded-full" style={{ background: tl[j] ? '#be185d' : j === i ? '#f9a8d4' : '#dbe4ee' }} />)}</div>
      <div className={chao ? 'max-w-[520px] mx-auto' : 'grid lg:grid-cols-2 gap-4 items-start'}>
        {!chao && <div className="rounded-2xl bg-white border border-[#cddcf6] overflow-hidden">
          <p className="bg-[#10245c] text-white font-bold px-4 py-2" lang="en">{p1 ? 'Phase 1' : 'Phase 2'}: {p1 ? de.t1 : de.t2}</p>
          {anh && <img src={`/kiem-tra-noi/${anh}`} alt="Tranh của đề nói" className="w-full max-h-[46vh] object-contain bg-slate-50" />}
          {(the.length > 0 || (p1 && de.c1)) && <div className="px-4 py-3" lang="en">{p1 && de.c1 && <p className="font-bold">{de.c1.replace(/^Topic Card:\s*/, '')}</p>}<ul className="list-disc pl-5">{the.map(x => <li key={x}>{x}</li>)}</ul></div>}
        </div>}
        <div className="rounded-2xl bg-white border-2 border-[#be185d] p-4 text-center space-y-3">
          <p className="text-xl font-extrabold leading-snug" lang="en">{goi || c.s}</p>
          <div className={`w-24 h-24 rounded-full mx-auto grid place-items-center text-white ${pha === 'nghe' ? 'bg-red-600 ring-8 ring-red-200' : 'bg-slate-400'}`}>{pha === 'nghe' ? <Mic className="w-11 h-11" /> : <Volume2 className="w-11 h-11" />}</div>
          <p className="font-bold" role="status">{pha === 'nghe' ? `Em trả lời đi, còn ${dem} giây` : pha === 'chuanBi' ? `Em chuẩn bị trong ${dem} giây` : pha === 'cho' ? 'Đang tạm dừng' : 'Giám khảo đang hỏi, em lắng nghe'}</p>
          {(pha === 'nghe' || pha === 'cho') && <p className="min-h-[3em] rounded-xl bg-[#f5f8ff] p-3" lang="en">{tam || '…'}</p>}
          {pha === 'nghe' && <button type="button" onClick={() => dungNghe.current?.()} className={`${nut} w-full bg-[#10245c] text-white inline-flex items-center justify-center gap-2`}><Square className="w-5 h-5 fill-current" /> Em nói xong</button>}
          {loi && <p className="font-semibold text-red-700" role="alert">{loi}</p>}
          {pha === 'cho' && (loi
            ? <button type="button" onClick={() => chay(i, tl)} className={`${nut} w-full bg-[#be185d] text-white`}>Tiếp tục câu này</button>
            : <div className="space-y-3">
                <p className="font-bold" style={{ color: datYeuCau(de, c, tl[i]?.nghe || '', grade) >= 0.7 ? '#047857' : '#b45309' }}>{datYeuCau(de, c, tl[i]?.nghe || '', grade) >= 0.7 ? 'Em trả lời đúng ý rồi.' : 'Em nói thêm cho đủ ý nhé.'}</p>
                <p className="text-left rounded-xl border border-emerald-700 bg-emerald-50 p-3"><b>Câu mẫu: </b><span lang="en">{c.m}</span></p>
                <div className="flex flex-wrap gap-2"><button type="button" onClick={() => { const p = ++phien.current; doc(docMau(c.m), p); }} className={`${nut} flex-1 border-2 border-[#1d4ed8] text-[#1d4ed8]`}>Nghe mẫu</button><button type="button" onClick={() => chay(i, tl.slice(0, i))} className={`${nut} flex-1 border-2 border-[#be185d] text-[#be185d]`}>Nói lại</button><button type="button" onClick={() => (i < de.q.length - 1 ? chay(i + 1, tl) : (ngung(), xongBai(tl)))} className={`${nut} w-full bg-[#047857] text-white`}>{i < de.q.length - 1 ? 'Câu tiếp theo' : 'Xem kết quả'}</button></div>
              </div>)}
        </div>
      </div>
    </section>
    </PhongLamBai>
  );
};
