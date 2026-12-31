import { PhongLamBai } from './PhongLamBai';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Mic, Play, Square, Turtle, Volume2 } from 'lucide-react';
import vocabularyService from '../services/vocabularyService';
import audioPronunciationService from '../services/audioPronunciationService';
import { docMau, dungDoc, napGiong } from '../services/giongMau';
import { lyThuyetCua } from '../data/lyThuyet';
import { DAU_NOI, mucCua } from '../services/loTrinh';
import { studentGradebookService, type StudentProfile } from '../services/studentGradebookService';
import { norm } from './hsg/hsgCore';

interface Cau { en: string; vi: string; ipa?: string }
type Mau = 'dung' | 'gan' | 'sai';
interface Kq { tu: { chu: string; mau: Mau }[]; phan: number; nghe: string }
const tron = <T,>(a: T[]): T[] => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/** 6 từ mới và 4 câu của Unit; câu lấy từ ví dụ và bài tập ngữ pháp đã điền sẵn đáp án đúng */
function soanBai(khoi: number, unit: number): Cau[] {
  const tu = tron(vocabularyService.getVocabulary(khoi, unit).filter(w => w.word && w.word.split(' ').length <= 4)).slice(0, 6).map(w => ({ en: w.word, vi: w.meaning, ipa: w.phonetic }));
  const cau = lyThuyetCua(khoi, unit).flatMap(c => [
    ...c.vd.map(([en, vi]) => ({ en, vi })),
    ...c.cau.filter(([q]) => q.split('_______').length === 2).map(([q, o]) => ({ en: q.replace('_______', o[0]), vi: '' })),
  ]).filter(c => !/[→“”/(…]|Ø|–/.test(c.en) && !/[à-ỹ]/i.test(c.en) && c.en.split(' ').length >= 4 && c.en.split(' ').length <= 12);
  return [...tu, ...tron(cau).slice(0, 10 - tu.length)];
}

const lech = (a: string, b: string) => { const d = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } } return d[b.length]; };
const gan = (a: string, b: string) => a[0] === b[0] && Math.max(a.length, b.length) >= 4 && lech(a, b) <= Math.max(1, Math.floor(Math.max(a.length, b.length) / 3));

/** So từng từ của câu mẫu với lời máy nghe được, đúng thứ tự trong câu */
export function chamPhatAm(mau: string, nghe: string): Kq {
  const chu = mau.split(/\s+/).filter(Boolean), M = chu.flatMap((c, i) => norm(c).split(' ').filter(Boolean).map(t => ({ t, i }))), N = norm(nghe).split(' ').filter(Boolean);
  const diem = (a: string, b: string) => (a === b ? 1 : gan(a, b) ? 0.5 : 0);
  const B = Array.from({ length: M.length + 1 }, () => new Array<number>(N.length + 1).fill(0));
  for (let i = 1; i <= M.length; i++) for (let j = 1; j <= N.length; j++) { const d = diem(M[i - 1].t, N[j - 1]); B[i][j] = Math.max(B[i - 1][j], B[i][j - 1], d ? B[i - 1][j - 1] + d : 0); }
  const dat = new Array<number>(M.length).fill(0);
  for (let i = M.length, j = N.length; i > 0 && j > 0;) { const d = diem(M[i - 1].t, N[j - 1]); if (d && B[i][j] === B[i - 1][j - 1] + d) { dat[--i] = d; j--; } else if (B[i][j] === B[i - 1][j]) i--; else j--; }
  const tu = chu.map((c, i) => { const p = M.map((m, k) => (m.i === i ? dat[k] : -1)).filter(x => x >= 0); const v = p.length ? Math.min(...p) : 1; return { chu: c, mau: (v === 1 ? 'dung' : v === 0.5 ? 'gan' : 'sai') as Mau }; });
  return { tu, phan: M.length ? Math.round((dat.reduce((a, b) => a + b, 0) / M.length) * 100) : 0, nghe };
}

const MAU: Record<Mau, string> = { dung: 'text-emerald-700', gan: 'text-amber-600 underline decoration-dotted underline-offset-8', sai: 'text-red-700 underline decoration-wavy underline-offset-8' };
const boNghe = () => { const w = window as any; return (w.SpeechRecognition || w.webkitSpeechRecognition) as (new () => any) | undefined; };
const diDong = /Android|iPhone|iPad/i.test(typeof navigator === 'undefined' ? '' : navigator.userAgent);

interface Props { student: StudentProfile | null; grade: number; unit: number; onUnit: (u: number) => void; onHome: () => void; onSaved: () => void }
export const LuyenNoi: React.FC<Props> = p => <Trang key={`${p.grade}_${p.unit}`} {...p} />;

const Trang: React.FC<Props> = ({ student, grade, unit, onUnit, onHome, onSaved }) => {
  const [luot, setLuot] = useState(0);
  const ds = useMemo(() => soanBai(grade, unit), [grade, unit, luot]);
  const can = mucCua(student?.targetLevel).noi;
  const [i, setI] = useState(0);
  const [kq, setKq] = useState<Record<number, Kq>>({});
  const [dangNghe, setDangNghe] = useState(false);
  const [tam, setTam] = useState('');
  const [loi, setLoi] = useState('');
  const [ghiAm, setGhiAm] = useState<string | null>(null);
  const [xong, setXong] = useState(false);
  const [vao, setVao] = useState(false);
  const rec = useRef<any>(null), thu = useRef<MediaRecorder | null>(null), url = useRef<string | null>(null), song = useRef(true);
  const SR = boNghe();
  const c = ds[i], k = kq[i];
  // iPhone (Safari, Cốc Cốc, Chrome iOS đều là WebKit) đôi khi bấm dừng mà không báo onend → nút treo.
  // Bấm dừng: gọi stop(), sau 1,2 giây chưa kết thúc thì abort() và tự chốt kết quả.
  const chot = useRef<(() => void) | null>(null);
  const dung = () => {
    const r = rec.current;
    try { r?.stop(); } catch { /* đã dừng */ }
    window.setTimeout(() => { if (rec.current === r && chot.current) { try { r?.abort?.(); } catch { /* bỏ qua */ } chot.current?.(); } }, 1200);
  };
  const boGhi = () => { if (url.current) URL.revokeObjectURL(url.current); url.current = null; setGhiAm(null); };
  useEffect(() => { song.current = true; void napGiong(`${grade}-${unit}`); return () => { song.current = false; try { rec.current?.abort?.(); thu.current?.stop(); } catch { /* bỏ qua */ } dungDoc(); if (url.current) URL.revokeObjectURL(url.current); }; }, []);

  const mau = (cham: boolean) => {
    setLoi(''); const cua = i;
    void docMau(c.en, cham).then(ok => { if (!ok && song.current && cua === i) setLoi('Câu này chưa đọc mẫu được trên máy của em. Em xem phiên âm hoặc mở web bằng Chrome, Edge nhé.'); });
  };

  const noi = async () => {
    if (!SR) return;
    dungDoc(); setLoi(''); setTam(''); boGhi();
    // Vừa chấm vừa ghi âm để nghe lại: chỉ làm trên máy tính, điện thoại không cho hai việc dùng micro cùng lúc
    if (!diDong && navigator.mediaDevices && window.MediaRecorder) {
      try {
        const luong = await navigator.mediaDevices.getUserMedia({ audio: true }), m = new MediaRecorder(luong), mieng: Blob[] = [];
        m.ondataavailable = e => mieng.push(e.data);
        m.onstop = () => { luong.getTracks().forEach(t => t.stop()); if (song.current && mieng.length) { url.current = URL.createObjectURL(new Blob(mieng, { type: m.mimeType })); setGhiAm(url.current); } };
        m.start(); thu.current = m;
      } catch { /* không ghi được thì vẫn chấm */ }
    }
    const r = new SR(); rec.current = r;
    r.lang = audioPronunciationService.getAccent() === 'UK' ? 'en-GB' : 'en-US'; r.interimResults = true; r.maxAlternatives = 5; r.continuous = false;
    let hay: Kq | null = null, coLoi = false, xong = false, tamCuoi = '';
    r.onresult = (e: any) => {
      const ket = Array.from(e.results as ArrayLike<any>);
      tamCuoi = ket.map(x => x[0].transcript).join(' ');
      setTam(tamCuoi);
      if (!ket.every(x => x.isFinal)) return;
      const n = Math.max(...ket.map(x => x.length));
      for (let a = 0; a < n; a++) { const t = chamPhatAm(c.en, ket.map(x => (x[a] || x[0]).transcript).join(' ')); if (!hay || t.phan > hay.phan) hay = t; }
    };
    r.onerror = (e: any) => { coLoi = true; if (song.current) setLoi(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Em bấm cho phép dùng micro ở thanh địa chỉ rồi thử lại.' : e.error === 'network' ? 'Trình duyệt này không chấm được giọng nói. Em mở web bằng Chrome, Edge hoặc Safari nhé.' : 'Máy chưa nghe rõ. Em đọc to hơn, gần micro hơn nhé.'); };
    const ketThuc = () => {
      if (xong) return; xong = true; chot.current = null; if (rec.current === r) rec.current = null;
      // iPhone hay không trả kết quả "chốt" (isFinal): chấm luôn theo phần đã nghe được
      if (!hay && tamCuoi.trim()) hay = chamPhatAm(c.en, tamCuoi);
      try { if (thu.current?.state === 'recording') thu.current.stop(); } catch { /* bỏ qua */ } if (!song.current) return; setDangNghe(false); if (hay) setKq(x => ({ ...x, [i]: !x[i] || hay!.phan >= x[i].phan ? hay! : { ...hay!, phan: x[i].phan } })); else if (!coLoi) setLoi('Máy chưa nghe thấy gì. Em bấm micro rồi đọc ngay nhé.'); };
    r.onend = ketThuc; chot.current = ketThuc;
    try { r.start(); setDangNghe(true); window.setTimeout(() => { if (rec.current === r) dung(); }, 12000); } catch { xong = true; chot.current = null; rec.current = null; setDangNghe(false); setLoi('Chưa bật được micro, em thử lại nhé.'); }
  };

  const tb = Math.round(ds.reduce((a, _, j) => a + (kq[j]?.phan || 0), 0) / (ds.length || 1));
  const nop = () => {
    setXong(true); if (!student) return;
    studentGradebookService.recordSubmission({
      studentId: student.id, studentCode: student.studentCode, studentName: student.name, classId: student.classId, className: student.className,
      grade, testType: 'sgk_exercise', unitNumber: unit, unitTitle: `Unit ${unit}`, testTitle: `${DAU_NOI}${unit}`, score: Math.round(tb) / 10,
      correctCount: ds.filter((_, j) => (kq[j]?.phan || 0) >= 80).length, totalQuestions: ds.length, timeSpentSeconds: 240,
    });
    onSaved();
  };
  const sang = (n: number) => { try { rec.current?.abort?.(); } catch { /* bỏ qua */ } dungDoc(); setI(n); setTam(''); setLoi(''); boGhi(); };
  const nut = 'min-h-[50px] px-4 rounded-xl font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer';

  return (
    <section className="space-y-4 text-slate-900">
      <button type="button" onClick={onHome} className="inline-flex items-center gap-1.5 min-h-[44px] font-bold text-[#1d4ed8] cursor-pointer"><ArrowLeft className="w-5 h-5" /> Lộ trình của em</button>
      <div className="flex flex-wrap items-center justify-between gap-3 !mt-1">
        <h2 className="text-2xl font-black text-[#10245c]">Luyện nói Unit {unit}, lớp {grade}</h2>
        <select aria-label="Chọn Unit" value={unit} onChange={e => onUnit(+e.target.value)} className="min-h-[46px] rounded-xl border-2 border-[#cddcf6] bg-white px-3 font-bold">{Array.from({ length: 12 }, (_, u) => <option key={u} value={u + 1}>Unit {u + 1}</option>)}</select>
      </div>
      {!SR && <p className="rounded-xl border-2 border-amber-500 bg-amber-50 px-4 py-3 text-amber-950"><b>Trình duyệt này chưa chấm được giọng nói.</b> Em vẫn nghe mẫu được. Muốn chấm điểm, em mở dekiemtraso.com bằng Chrome, Edge hoặc Safari.</p>}
      {!c ? <p>Unit này chưa có bài luyện nói.</p> : xong ? (
        <div className="rounded-2xl border-2 border-[#be185d] bg-white p-5 space-y-4" role="status">
          <p className="text-4xl font-black text-[#be185d]">{tb}%</p>
          <p className="text-lg font-bold">{tb >= can * 10 ? 'Em đã đạt phần luyện nói của Unit này.' : `Cần ${can * 10}%. Em nghe mẫu chậm các câu bên dưới rồi luyện lại nhé.`}</p>
          <ul className="space-y-2">{ds.map((x, j) => ({ x, p: kq[j]?.phan || 0 })).filter(y => y.p < 80).map(y => <li key={y.x.en} className="flex justify-between gap-3 border-b border-slate-200 pb-1"><span lang="en">{y.x.en}</span><b>{y.p}%</b></li>)}</ul>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => { setKq({}); setXong(false); sang(0); setLuot(l => l + 1); }} className={`${nut} flex-1 border-2 border-[#be185d] text-[#be185d]`}>Luyện bài khác</button>
            <button type="button" onClick={onHome} className={`${nut} flex-1 bg-[#047857] text-white`}>Về lộ trình</button>
          </div>
        </div>
      ) : !vao ? (
        <button type="button" onClick={() => setVao(true)} className={`${nut} w-full bg-[#be185d] text-white text-lg`}>Bắt đầu luyện {ds.length} câu</button>
      ) : (
        <PhongLamBai mo phongTo ten={`Luyện nói Unit ${unit}`} daLam={[Object.keys(kq).length, ds.length]} hoi={Object.keys(kq).length ? 'Em chưa luyện xong. Thoát thì phần đã đọc không được lưu.' : null} onThoat={() => { setVao(false); setKq({}); sang(0); }} dau={i}>
        <div className="rounded-2xl border-2 border-[#be185d] bg-white p-4 sm:p-6 space-y-4 text-center">
          <div className="flex gap-1" aria-label={`Bài ${i + 1} trên ${ds.length}`}>{ds.map((_, j) => <span key={j} className="h-2 flex-1 rounded-full" style={{ background: kq[j] ? (kq[j].phan >= 80 ? '#047857' : '#d97706') : j === i ? '#be185d' : '#e2e8f0' }} />)}</div>
          <p className="text-3xl sm:text-4xl font-black leading-snug" lang="en">{k ? k.tu.map((t, j) => <span key={j} className={MAU[t.mau]}>{t.chu} </span>) : c.en}</p>
          <p className="text-slate-700">{[c.ipa, c.vi].filter(Boolean).join('  ')}</p>
          <div className="flex justify-center gap-2">
            <button type="button" onClick={() => mau(false)} className={`${nut} border-2 border-[#1d4ed8] text-[#1d4ed8]`}><Volume2 className="w-5 h-5" /> Nghe mẫu</button>
            <button type="button" onClick={() => mau(true)} className={`${nut} border-2 border-[#1d4ed8] text-[#1d4ed8]`}><Turtle className="w-5 h-5" /> Chậm hơn</button>
          </div>
          {SR && (
            <div>
              <button type="button" onClick={dangNghe ? dung : noi} aria-label={dangNghe ? 'Dừng ghi âm' : 'Bật micro và đọc'} className={`w-24 h-24 rounded-full text-white grid place-items-center mx-auto cursor-pointer ${dangNghe ? 'bg-red-600 ring-8 ring-red-200' : 'bg-[#be185d]'}`}>{dangNghe ? <Square className="w-9 h-9 fill-current" /> : <Mic className="w-11 h-11" />}</button>
              <p className="mt-2 font-bold" role="status">{dangNghe ? (tam || 'Em đọc đi, máy đang nghe…') : k ? 'Bấm micro để đọc lại' : 'Bấm micro rồi đọc theo'}</p>
            </div>
          )}
          {loi && <p className="font-semibold text-red-700" role="alert">{loi}</p>}
          {k && !dangNghe && (
            <div className="rounded-xl bg-[#f5f8ff] p-3" role="status">
              <p className="text-2xl font-black" style={{ color: k.phan >= 80 ? '#047857' : '#b45309' }}>{k.phan}% {k.phan >= 95 ? 'Rất chuẩn!' : k.phan >= 80 ? 'Tốt lắm!' : 'Em đọc lại các từ màu đỏ nhé.'}</p>
              <p className="text-slate-700">Máy nghe được: <span lang="en">{k.nghe}</span></p>
              <p className="text-[15px]"><b className="text-emerald-700">Xanh</b>: đúng, <b className="text-amber-600">vàng</b>: gần đúng, <b className="text-red-700">đỏ</b>: sai hoặc thiếu</p>
              {ghiAm && <button type="button" onClick={() => new Audio(ghiAm).play().catch(() => { /* bỏ qua */ })} className={`${nut} mt-2 border-2 border-slate-400`}><Play className="w-5 h-5" /> Nghe lại giọng em</button>}
            </div>
          )}
          <div className="flex gap-2">
            {i > 0 && <button type="button" onClick={() => sang(i - 1)} className={`${nut} border-2 border-slate-300`}>Câu trước</button>}
            {i < ds.length - 1
              ? <button type="button" onClick={() => sang(i + 1)} className={`${nut} flex-1 ${k ? 'bg-[#047857] text-white' : 'border-2 border-slate-300'}`}>{k ? 'Câu tiếp theo' : 'Bỏ qua câu này'}</button>
              : <button type="button" disabled={!Object.keys(kq).length} onClick={nop} className={`${nut} flex-1 bg-[#047857] text-white disabled:opacity-45`}>Xem kết quả</button>}
          </div>
          <p className="text-[15px] text-slate-600">Máy chấm theo từ nghe nhận ra được. Giọng đọc được trình duyệt gửi đi để nhận dạng, web không lưu bản ghi âm.</p>
        </div>
        </PhongLamBai>
      )}
    </section>
  );
};
