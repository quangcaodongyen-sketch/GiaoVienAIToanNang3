import React, { useEffect, useMemo, useState } from 'react';
import { Copy, RefreshCw, Search, Upload } from 'lucide-react';
import { normalizeClassName, normalizeVietnameseName, studentGradebookService, type StudentProfile } from '../services/studentGradebookService';
import { studentCloudClient } from '../services/studentCloudClient';
import { systemMaintenanceService } from '../services/systemMaintenanceService';

/** DANH SÁCH LỚP (chỉ Admin): nạp danh sách, xem em nào đã đăng ký, chuyển em đăng ký nhầm về đúng lớp */
type R = string[]; // [họ tên, lớp, mã]
const CLASS = /^(?:lớp\s*|lop\s*)?([6-9]\s*[a-zđ]\s*\d{0,2})$/i;
const vi = (a: string, b: string) => a.localeCompare(b, 'vi', { numeric: true });
const byName = (a: string, b: string) => vi(a.split(' ').pop()!, b.split(' ').pop()!) || vi(a, b);

/** Đọc JSON của file cũ, hoặc bảng chép từ Excel (cột nào cũng được, họ đệm và tên tách cột cũng được) */
function parse(text: string, fallbackClass: string): R[] {
  const t = text.trim();
  if (/^[[{]/.test(t)) {
    try {
      const flat = Object.values(JSON.parse(t)).flat() as any[];
      return flat.filter(x => x?.name && x?.className).map(x => [String(x.name).trim(), normalizeClassName(String(x.className)), String(x.studentCode || '')]);
    } catch { return []; }
  }
  return t.split(/\r?\n/).flatMap(line => {
    const cells = line.split(/\t|;|,/).map(c => c.replace(/^"|"$/g, '').trim()).filter(Boolean);
    const cls = cells.map(c => c.match(CLASS)?.[1]).find(Boolean) || fallbackClass;
    const words = cells.filter(c => !CLASS.test(c) && /^[\p{L}\s.'-]+$/u.test(c) && !/^(nam|nữ|x)$/i.test(c));
    if (!words.length || /họ\s*(và|tên|đệm)|^stt/i.test(line)) return [];
    const name = !words[0].includes(' ') || (words[1] && !words[1].includes(' ')) ? words.slice(0, 2).join(' ') : words[0];
    const code = cells.find(c => /\d{4,}/.test(c) && !/[/]/.test(c)) || '';
    return name.includes(' ') && cls ? [[name, normalizeClassName(cls), code]] : [];
  });
}

export const AdminRosterPanel: React.FC<{ students: StudentProfile[] }> = ({ students }) => {
  const token = systemMaintenanceService.getAdminAuthToken();
  const [rows, setRows] = useState<R[] | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'empty' | 'unreadable' | 'error'>('loading');
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState('');
  const [oneClass, setOneClass] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState('');
  const [cls, setCls] = useState('');
  const [q, setQ] = useState('');
  const [only, setOnly] = useState('');
  const [pick, setPick] = useState<Record<string, string>>({});

  const load = async () => {
    setState('loading');
    const r = await studentCloudClient.adminGetRoster(token);
    setRows(r?.rows || null);
    setState(!r ? 'error' : r.configured ? 'ready' : r.unreadable ? 'unreadable' : 'empty');
  };
  useEffect(() => { load(); }, []);

  const people = useMemo(() => students.filter(s => s.isSelfRegistered), [students]);
  const parsed = useMemo(() => (text ? parse(text, oneClass) : []), [text, oneClass]);
  const k = (n: string, c: string) => `${normalizeVietnameseName(n)}|${normalizeClassName(c)}`;
  const reg = useMemo(() => new Map(people.map(s => [k(s.name, s.className), s])), [people]);
  const classes = useMemo(() => [...new Set((rows || []).map(r => r[1]))].sort(vi), [rows]);
  const wrong = useMemo(() => {
    if (!rows?.length) return [];
    const has = new Set(rows.map(r => k(r[0], r[1])));
    return people.filter(s => !has.has(k(s.name, s.className))).map(s => ({ s, at: rows.filter(r => normalizeVietnameseName(r[0]) === normalizeVietnameseName(s.name)).map(r => r[1]) }));
  }, [rows, people]);
  const shown = useMemo(() => (rows || []).filter(r => (!cls || r[1] === cls) && (!q || normalizeVietnameseName(`${r[0]} ${r[2]}`).includes(normalizeVietnameseName(q)))
    && (!only || (only === 'yes') === reg.has(k(r[0], r[1])))).sort((a, b) => vi(a[1], b[1]) || byName(a[0], b[0])), [rows, cls, q, only, reg]);
  const count = (c: string) => { const l = (rows || []).filter(r => !c || r[1] === c); return `${l.filter(r => reg.has(k(r[0], r[1]))).length}/${l.length}`; };

  const save = async () => {
    setBusy('save'); setMsg('');
    const r = await studentCloudClient.adminSaveRoster(token, parsed);
    setBusy('');
    if (!r?.ok) { setMsg(r?.error || 'Chưa lưu được. Thầy đăng xuất Admin, đăng nhập lại rồi thử lần nữa.'); return; }
    setMsg(`Đã lưu ${r.count} học sinh.`); setText(''); setEditing(false); load();
  };
  const move = async (s: StudentProfile, to: string) => {
    setBusy(s.id); setMsg('');
    const r = await studentGradebookService.adminMoveClass(s.id, to);
    setBusy(''); setMsg(r.ok ? `Đã chuyển ${s.name} sang lớp ${to}.` : r.msg || 'Chưa chuyển được, thầy thử lại.');
  };

  const field = 'min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900';
  const btn = 'inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl font-bold text-sm cursor-pointer disabled:opacity-50';
  const showForm = editing || state === 'empty' || state === 'unreadable';

  return (
    <div className="space-y-5 rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 text-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h3 className="text-xl font-extrabold">Danh sách lớp</h3><p className="text-sm text-slate-600 max-w-[70ch]">Chỉ Admin xem được. Khi học sinh đăng ký, máy chủ tự đối chiếu họ tên với lớp, học sinh không nhìn thấy danh sách này.</p></div>
        {state === 'ready' && <div className="flex gap-2">
          <button type="button" onClick={load} className={btn + ' border border-slate-300'}><RefreshCw className="w-4 h-4" /> Tải lại</button>
          <button type="button" onClick={() => setEditing(v => !v)} className={btn + ' border border-slate-300'}><Upload className="w-4 h-4" /> {editing ? 'Đóng' : 'Thay danh sách'}</button>
        </div>}
      </div>
      {msg && <p role="status" className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 font-semibold">{msg}</p>}
      {state === 'loading' && <p className="py-8 text-center text-slate-600">Đang tải danh sách…</p>}
      {state === 'error' && <div className="py-8 text-center"><p className="mb-3">Không tải được. Thầy kiểm tra mạng, hoặc đăng xuất Admin rồi đăng nhập lại.</p><button type="button" onClick={load} className={btn + ' bg-blue-700 text-white'}>Thử lại</button></div>}

      {showForm && (
        <div className="space-y-3 rounded-xl border border-slate-300 p-4">
          <h4 className="font-extrabold">{state === 'unreadable' ? 'Mã quản trị đã đổi nên danh sách cũ không đọc được, thầy nạp lại giúp' : state === 'empty' ? 'Chưa có danh sách, thầy nạp một lần là dùng được' : 'Nạp danh sách mới thay danh sách đang có'}</h4>
          <p className="text-sm text-slate-600">Chọn file danh sách cũ của web (officialStudentRoster.json), hoặc mở Excel, bôi đen các cột họ tên và lớp, chép rồi dán vào ô dưới.</p>
          <div className="flex flex-wrap gap-2 items-center">
            <label className={btn + ' bg-blue-700 text-white focus-within:ring-2 ring-offset-2 ring-blue-700'}><Upload className="w-4 h-4" /> Chọn file<input type="file" accept=".json,.csv,.txt,.tsv" className="sr-only" onChange={async e => { const f = e.target.files?.[0]; if (f) setText(await f.text()); e.target.value = ''; }} /></label>
            <label className="text-sm font-semibold inline-flex items-center gap-2">Nếu bảng không có cột lớp, đây là lớp<input value={oneClass} onChange={e => setOneClass(e.target.value.toUpperCase())} placeholder="8A1" className={field + ' w-20'} /></label>
          </div>
          <textarea aria-label="Dán danh sách từ Excel" value={text.length > 20000 ? '' : text} onChange={e => setText(e.target.value)} rows={5} placeholder={text.length > 20000 ? 'Đã đọc file.' : 'Nguyễn Văn A    8A1'} className="w-full rounded-xl border border-slate-300 p-3 text-sm" />
          {text && <p className="text-sm font-semibold">{parsed.length ? `Đọc được ${parsed.length} học sinh: ${[...new Set(parsed.map(r => r[1]))].sort(vi).map(c => `${c} (${parsed.filter(r => r[1] === c).length})`).join(', ')}` : 'Chưa đọc được dòng nào. Mỗi dòng cần có họ tên và lớp.'}</p>}
          <button type="button" disabled={!parsed.length || !!busy} onClick={save} className={btn + ' bg-emerald-700 text-white'}>{busy === 'save' ? 'Đang lưu…' : `Lưu ${parsed.length || ''} học sinh`}</button>
        </div>
      )}

      {state === 'ready' && rows && <>
        {wrong.length > 0 && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4">
            <h4 className="font-extrabold mb-2">{wrong.length} em chưa khớp lớp</h4>
            <ul className="divide-y divide-amber-200">{wrong.map(({ s, at }) => {
              const to = pick[s.id] || at[0] || '';
              return (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span><b>{s.name}</b>, đăng ký lớp {s.className}. {at.length ? `Trong danh sách: ${at.join(', ')}.` : 'Không có tên này trong danh sách.'}</span>
                  <span className="flex gap-2">
                    <select aria-label={`Lớp đúng của ${s.name}`} value={to} onChange={e => setPick(p => ({ ...p, [s.id]: e.target.value }))} className={field}><option value="">Chọn lớp</option>{classes.map(c => <option key={c}>{c}</option>)}</select>
                    <button type="button" disabled={!to || !!busy} onClick={() => move(s, to)} className={btn + ' bg-amber-800 text-white'}>{busy === s.id ? 'Đang chuyển…' : 'Chuyển lớp'}</button>
                  </span>
                </li>
              );
            })}</ul>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <select aria-label="Lớp" value={cls} onChange={e => setCls(e.target.value)} className={field}><option value="">Mọi lớp ({count('')} đã đăng ký)</option>{classes.map(c => <option key={c} value={c}>{c} ({count(c)})</option>)}</select>
          <select aria-label="Trạng thái" value={only} onChange={e => setOnly(e.target.value)} className={field}><option value="">Tất cả</option><option value="yes">Đã đăng ký</option><option value="no">Chưa đăng ký</option></select>
          <label className="relative flex-1 min-w-[180px]"><span className="sr-only">Tìm học sinh</span><Search className="absolute left-3 top-3 w-4 h-4 text-slate-500" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm tên hoặc mã học sinh" className={field + ' w-full pl-9'} /></label>
          <button type="button" onClick={() => navigator.clipboard?.writeText(shown.map((r, i) => `${i + 1}\t${r[0]}\t${r[1]}`).join('\n')).then(() => setMsg(`Đã chép ${shown.length} tên, thầy dán vào Excel hoặc Zalo.`)).catch(() => setMsg('Trình duyệt không cho chép.'))} className={btn + ' border border-slate-300'}><Copy className="w-4 h-4" /> Chép {shown.length} tên</button>
        </div>
        <div className="overflow-auto max-h-[70vh] rounded-xl border border-slate-200">
          <table className="w-full text-sm tabular-nums">
            <thead className="bg-slate-100 text-slate-700 text-left sticky top-0"><tr>{['STT', 'Họ và tên', 'Lớp', 'Mã', 'Tài khoản'].map(h => <th key={h} scope="col" className="px-3 py-3 whitespace-nowrap">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-200">{shown.map((r, i) => {
              const s = reg.get(k(r[0], r[1]));
              return <tr key={r[0] + r[1] + r[2]}><td className="px-3 py-2">{i + 1}</td><td className="px-3 font-bold min-w-[170px]">{r[0]}</td><td className="px-3">{r[1]}</td><td className="px-3 text-slate-600">{r[2]}</td><td className="px-3 whitespace-nowrap">{s ? <span className="font-bold text-emerald-800">Đã đăng ký, học {s.studyTimeMinutes || 0} phút</span> : <span className="text-slate-600">Chưa đăng ký</span>}</td></tr>;
            })}</tbody>
          </table>
          {!shown.length && <p className="p-8 text-center text-slate-600">Không có học sinh nào khớp bộ lọc.</p>}
        </div>
      </>}
    </div>
  );
};
