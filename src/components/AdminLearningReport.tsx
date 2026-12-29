import { kyHienTai, mucCua, tinhLoTrinh } from '../services/loTrinh';
import React, { useMemo, useState } from 'react';
import { ArrowLeft, Download, RefreshCw, Search } from 'lucide-react';
import type { StudentProfile, StudentSubmission } from '../services/studentGradebookService';
import { studentCloudClient } from '../services/studentCloudClient';

/** BÁO CÁO HỌC TẬP (Admin): thời gian học theo ngày, số bài, điểm, em nào cần nhắc */
interface Props {
  students: StudentProfile[];
  submissions: StudentSubmission[];
  loading?: boolean;
  onRefresh: () => void;
}
type SortKey = 'name' | 'cls' | 'last' | 'today' | 'mins' | 'days' | 'subs' | 'avg' | 'best';
interface Row {
  s: StudentProfile; name: string; cls: string; last: number; today: number; mins: number; days: number; total: number;
  subs: number; avg: number | null; best: number | null; trend: number | null; list: StudentSubmission[]; flag: string;
}

const DAY = 86400000;
const key = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const vn = (n: number) => n.toLocaleString('vi-VN');
const hm = (m: number) => (m < 60 ? `${m} phút` : `${Math.floor(m / 60)} giờ${m % 60 ? ` ${m % 60} phút` : ''}`);
const avgOf = (l: StudentSubmission[]) => (l.length ? Math.round((l.reduce((a, x) => a + (Number(x.score) || 0), 0) / l.length) * 10) / 10 : null);
const time = (v?: string) => { const t = v ? new Date(v.length === 10 ? v + 'T00:00:00' : v).getTime() : 0; return Number.isFinite(t) ? t : 0; };
const ago = (t: number) => {
  if (!t) return 'Chưa vào';
  const d = Math.round((time(key(Date.now())) - time(key(t))) / DAY);
  return d <= 0 ? 'Hôm nay' : d === 1 ? 'Hôm qua' : `${d} ngày trước`;
};
const TYPE: Record<string, string> = {
  online_quiz: 'Trắc nghiệm theo bài', gk_ck_exam: 'Kiểm tra giữa kì, cuối kì', hsg_exam: 'Đề HSG', hsg_practice: 'Luyện HSG', sgk_exercise: 'Bài tập SGK',
};
const typeOf = (x: StudentSubmission) => (x.testTitle?.startsWith('[Đấu trường]') ? 'Đấu trường' : x.testTitle?.startsWith('[Ôn nói CK1]') ? 'Ôn nói cuối HK1' : TYPE[x.testType] || 'Bài khác');

const Bars: React.FC<{ data: { d: string; v: number }[]; unit: string }> = ({ data, unit }) => {
  const max = Math.max(1, ...data.map(x => x.v));
  return (
    <div role="img" aria-label={data.filter(x => x.v).map(x => `${x.d.slice(8)}/${x.d.slice(5, 7)}: ${x.v} ${unit}`).join(', ') || 'Chưa có dữ liệu'}>
      <div className="flex items-end gap-1 h-32">
        {data.map(x => (
          <div key={x.d} className="flex-1 min-w-0 h-full flex flex-col justify-end items-center" title={`${x.d.slice(8)}/${x.d.slice(5, 7)}: ${vn(x.v)} ${unit}`}>
            {x.v > 0 && data.length <= 15 && <span className="text-[11px] font-bold text-slate-700 tabular-nums">{vn(x.v)}</span>}
            <span className="w-full max-w-[34px] rounded-t bg-blue-600" style={{ height: `${(x.v / max) * 82}%`, minHeight: x.v ? 3 : 0 }} />
          </div>
        ))}
      </div>
      <div className="flex gap-1 border-t border-slate-300 pt-1">
        {data.map((x, i) => <span key={x.d} className="flex-1 min-w-0 text-center text-[11px] text-slate-600 tabular-nums">{data.length <= 15 || i % 5 === 0 ? `${+x.d.slice(8)}/${+x.d.slice(5, 7)}` : ''}</span>)}
      </div>
    </div>
  );
};

/** Chỉ tiêu em đăng ký và phần trăm đã đạt ở kì hiện tại. HSG tính trên máy của em nên ở đây chỉ hiện chỉ tiêu. */
const chiTieu = (s: StudentProfile, subs: StudentSubmission[]) => {
  if (!s.targetLevel) return 'chưa chọn chỉ tiêu';
  const ten = `chỉ tiêu ${mucCua(s.targetLevel).ten}`;
  return s.studyTrack === 'hsg' ? ten : `${ten}, đạt ${tinhLoTrinh(kyHienTai(), s, subs.filter(x => x.studentId === s.id), s.targetLevel).phanTram}%`;
};

export const AdminLearningReport: React.FC<Props> = ({ students, submissions, loading, onRefresh }) => {
  const [range, setRange] = useState(7);
  const [grade, setGrade] = useState(0);
  const [cls, setCls] = useState('');
  const [track, setTrack] = useState('');
  const [q, setQ] = useState('');
  const [onlyFlag, setOnlyFlag] = useState(false);
  const [sort, setSort] = useState<{ k: SortKey; up: boolean }>({ k: 'mins', up: false });
  const [openId, setOpenId] = useState<string | null>(null);

  const days = useMemo(() => Array.from({ length: range || 30 }, (_, i) => key(Date.now() - ((range || 30) - 1 - i) * DAY)), [range]);
  const people = useMemo(() => students.filter(s => s.isSelfRegistered || s.lastEnteredAt || (s.studyTimeMinutes || 0) > 0), [students]);
  const classes = useMemo(() => [...new Set(people.filter(s => !grade || s.grade === grade).map(s => s.className))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'vi', { numeric: true })), [people, grade]);

  const rows = useMemo<Row[]>(() => {
    const from = range ? time(days[0]) : 0;
    const by = new Map<string, StudentSubmission[]>();
    submissions.forEach(x => { const l = by.get(x.studentId); if (l) l.push(x); else by.set(x.studentId, [x]); });
    return people.map(s => {
      const all = (by.get(s.id) || []).sort((a, b) => time(b.submittedAt) - time(a.submittedAt));
      const list = all.filter(x => time(x.submittedAt) >= from);
      const daily = s.studyDaily || {};
      const mins = range ? days.reduce((a, d) => a + (daily[d] || 0), 0) : s.studyTimeMinutes || 0;
      const last = Math.max(time(s.lastEnteredAt), time(s.lastLoginDate), time(all[0]?.submittedAt));
      const avg = avgOf(list);
      const half = Math.floor(list.length / 2);
      const trend = list.length >= 4 ? Math.round((avgOf(list.slice(0, half))! - avgOf(list.slice(-half))!) * 10) / 10 : null;
      const idle = last ? Math.round((time(key(Date.now())) - time(key(last))) / DAY) : 999;
      const flag = idle >= 999 ? 'Chưa vào học' : idle >= 3 ? `Nghỉ ${idle} ngày` : avg !== null && list.length >= 2 && avg < 5 ? `Điểm thấp (${vn(avg)})` : '';
      return {
        s, name: s.name, cls: s.className, last, today: daily[key(Date.now())] || 0, mins, days: days.filter(d => daily[d]).length, total: s.studyTimeMinutes || 0,
        subs: list.length, avg, best: list.length ? Math.max(...list.map(x => Number(x.score) || 0)) : null, trend, list, flag,
      };
    });
  }, [people, submissions, range, days]);

  const plain = (v: string) => v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const shown = useMemo(() => rows.filter(r => (!grade || r.s.grade === grade) && (!cls || r.cls === cls) && (!track || (r.s.studyTrack || 'standard') === track)
    && (!q || plain(`${r.name} ${r.s.studentCode} ${r.s.username || ''}`).includes(plain(q.trim())))), [rows, grade, cls, track, q]);
  const flagged = shown.filter(r => r.flag);
  const table = useMemo(() => {
    const v = (r: Row) => r[sort.k] ?? -1;
    return [...(onlyFlag ? shown.filter(r => r.flag) : shown)].sort((a, b) => {
      const x = v(a), y = v(b);
      const c = typeof x === 'string' ? (sort.k === 'name' ? x.split(' ').pop()!.localeCompare(String(y).split(' ').pop()!, 'vi') || x.localeCompare(String(y), 'vi') : x.localeCompare(String(y), 'vi', { numeric: true })) : Number(x) - Number(y);
      return sort.up ? c : -c;
    });
  }, [shown, sort, onlyFlag]);

  const allSubs = shown.flatMap(r => r.list);
  const active = shown.filter(r => (range ? r.mins > 0 || r.subs > 0 || r.last >= time(days[0]) : r.last > 0)).length;
  const chart = days.slice(-14).map(d => ({ d, v: shown.reduce((a, r) => a + (r.s.studyDaily?.[d] || 0), 0) }));
  const label = range ? `${range} ngày` : 'từ đầu';

  const exportCsv = () => {
    const c = (v: unknown) => { let t = String(v ?? ''); if (/^[=+\-@]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
    const head = ['STT', 'Họ và tên', 'Lớp', 'Mã HS', 'Lộ trình', 'Chỉ tiêu và tiến độ', 'Vào học gần nhất', 'Phút học hôm nay', `Phút học ${label}`, `Số ngày học ${label}`, 'Tổng phút học', `Số bài ${label}`, 'Điểm trung bình', 'Điểm cao nhất', 'Ghi chú'];
    const body = table.map((r, i) => [i + 1, r.name, r.cls, r.s.studentCode, r.s.studyTrack === 'hsg' ? 'HSG' : 'Phổ thông', chiTieu(r.s, submissions), r.last ? new Date(r.last).toLocaleString('vi-VN') : '', r.today, r.mins, r.days, r.total, r.subs, r.avg === null ? '' : vn(r.avg), r.best === null ? '' : vn(r.best), r.flag]);
    const url = URL.createObjectURL(new Blob(['\ufeffsep=;\r\n' + [head, ...body].map(l => l.map(c).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `Bao cao hoc tap ${key(Date.now())}.csv`; a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const open = openId ? rows.find(r => r.s.id === openId) : undefined;
  if (open) return <Detail r={open} label={label} onBack={() => setOpenId(null)} />;

  const Th: React.FC<{ k: SortKey; children: React.ReactNode; left?: boolean }> = ({ k, children, left }) => (
    <th scope="col" aria-sort={sort.k === k ? (sort.up ? 'ascending' : 'descending') : 'none'} className={`p-0 ${left ? 'text-left' : 'text-right'}`}>
      <button type="button" onClick={() => setSort({ k, up: sort.k === k ? !sort.up : k === 'name' || k === 'cls' })} className={`w-full px-3 py-3 font-bold whitespace-nowrap hover:bg-slate-200 cursor-pointer ${left ? 'text-left' : 'text-right'}`}>{children}{sort.k === k ? (sort.up ? ' ▲' : ' ▼') : ''}</button>
    </th>
  );
  const field = 'min-h-[42px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900';

  return (
    <div className="space-y-5 rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 text-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h3 className="text-xl font-extrabold">Báo cáo học tập</h3><p className="text-sm text-slate-600">Thời gian chỉ tính khi học sinh đang mở trang và có thao tác hoặc đang nghe bài. Bấm tên để xem từng em.</p></div>
        <div className="flex gap-2">
          <button type="button" onClick={onRefresh} disabled={loading} className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl border border-slate-300 font-bold text-sm cursor-pointer disabled:opacity-60"><RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> {loading ? 'Đang tải…' : 'Cập nhật'}</button>
          <button type="button" onClick={exportCsv} disabled={!table.length} className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-emerald-700 text-white font-bold text-sm cursor-pointer disabled:opacity-50"><Download className="w-4 h-4" /> Xuất Excel</button>
        </div>
      </div>

      {studentCloudClient.storage && studentCloudClient.storage.bytes > studentCloudClient.storage.limit * 0.7 && (
        <p className="rounded-xl bg-red-50 border border-red-300 px-4 py-3"><b>Kho dữ liệu đã dùng {Math.round((studentCloudClient.storage.bytes / studentCloudClient.storage.limit) * 100)}%.</b> Kho đầy thì kết quả mới của học sinh sẽ không lưu được. Thầy xuất Excel để giữ một bản và cần chuyển sang kho lớn hơn.</p>
      )}

      <div className="flex flex-wrap gap-2">
        <select aria-label="Khoảng thời gian" value={range} onChange={e => setRange(+e.target.value)} className={field}><option value={1}>Hôm nay</option><option value={7}>7 ngày qua</option><option value={30}>30 ngày qua</option><option value={0}>Từ đầu</option></select>
        <select aria-label="Khối" value={grade} onChange={e => { setGrade(+e.target.value); setCls(''); }} className={field}><option value={0}>Mọi khối</option>{[6, 7, 8, 9].map(g => <option key={g} value={g}>Khối {g}</option>)}</select>
        <select aria-label="Lớp" value={cls} onChange={e => setCls(e.target.value)} className={field}><option value="">Mọi lớp</option>{classes.map(c => <option key={c}>{c}</option>)}</select>
        <select aria-label="Lộ trình" value={track} onChange={e => setTrack(e.target.value)} className={field}><option value="">Mọi lộ trình</option><option value="standard">Phổ thông</option><option value="hsg">Ôn thi HSG</option></select>
        <label className="relative flex-1 min-w-[180px]"><span className="sr-only">Tìm học sinh</span><Search className="absolute left-3 top-3 w-4 h-4 text-slate-500" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm tên hoặc mã học sinh" className={field + ' w-full pl-9'} /></label>
      </div>

      <dl className="grid grid-cols-2 lg:grid-cols-5 gap-x-6 gap-y-4 border-y border-slate-200 py-4">
        {([['Học sinh', vn(shown.length), 'đã có tài khoản'], ['Có học', vn(active), label], ['Thời gian học', hm(shown.reduce((a, r) => a + r.mins, 0)), label], ['Bài đã nộp', vn(allSubs.length), label], ['Điểm trung bình', avgOf(allSubs) === null ? 'Chưa có' : vn(avgOf(allSubs)!), 'thang 10']] as const).map(([a, b, c]) => (
          <div key={a}><dt className="text-sm text-slate-600">{a}</dt><dd className="text-2xl font-extrabold tabular-nums">{b}</dd><dd className="text-sm text-slate-600">{c}</dd></div>
        ))}
      </dl>

      {range !== 1 && <div><h4 className="font-extrabold mb-2">Số phút học mỗi ngày</h4><Bars data={chart} unit="phút" /></div>}

      {flagged.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 border border-amber-300 px-4 py-3">
          <p><b>{flagged.length} em cần nhắc:</b> {flagged.slice(0, 4).map(r => `${r.name} (${r.flag.toLowerCase()})`).join(', ')}{flagged.length > 4 ? '…' : ''}</p>
          <button type="button" onClick={() => setOnlyFlag(v => !v)} aria-pressed={onlyFlag} className="min-h-[40px] px-4 rounded-xl bg-amber-800 text-white font-bold text-sm cursor-pointer">{onlyFlag ? 'Xem tất cả' : 'Chỉ xem các em này'}</button>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-slate-700"><tr><Th k="name" left>Học sinh</Th><Th k="cls" left>Lớp</Th><Th k="last" left>Vào gần nhất</Th><Th k="today">Hôm nay</Th><Th k="mins">Phút học</Th><Th k="days">Ngày học</Th><Th k="subs">Bài nộp</Th><Th k="avg">Điểm TB</Th><Th k="best">Cao nhất</Th></tr></thead>
          <tbody className="divide-y divide-slate-200 tabular-nums">
            {table.map(r => (
              <tr key={r.s.id} className="hover:bg-blue-50">
                <td className="px-3 py-2.5 min-w-[190px]">
                  <button type="button" onClick={() => setOpenId(r.s.id)} className="text-left font-extrabold text-blue-800 underline underline-offset-2 cursor-pointer min-h-[32px]">{r.name}</button>
                  <span className="block text-[13px] text-slate-600">{r.s.studyTrack === 'hsg' ? 'Ôn thi HSG' : 'Phổ thông'}, {chiTieu(r.s, submissions)}{r.s.rosterVerified === false ? ', chưa khớp danh sách lớp' : ''}</span>
                  {r.flag && <span className="block text-[13px] font-bold text-amber-800">{r.flag}</span>}
                </td>
                <td className="px-3 whitespace-nowrap">{r.cls}</td>
                <td className="px-3 whitespace-nowrap" title={r.last ? new Date(r.last).toLocaleString('vi-VN') : ''}>{ago(r.last)}</td>
                <td className="px-3 text-right">{r.today || '–'}</td><td className="px-3 text-right font-bold">{r.mins || '–'}</td><td className="px-3 text-right">{range ? r.days || '–' : Object.keys(r.s.studyDaily || {}).length || '–'}</td>
                <td className="px-3 text-right">{r.subs || '–'}</td>
                <td className={`px-3 text-right font-bold ${r.avg !== null && r.avg < 5 ? 'text-red-700' : ''}`}>{r.avg === null ? '–' : vn(r.avg)}{r.trend !== null && Math.abs(r.trend) >= 0.5 && <span className={r.trend > 0 ? 'text-emerald-700' : 'text-red-700'} title={`Nửa sau ${r.trend > 0 ? 'tăng' : 'giảm'} ${vn(Math.abs(r.trend))} điểm so với nửa đầu`}> {r.trend > 0 ? '▲' : '▼'}</span>}</td>
                <td className="px-3 text-right">{r.best === null ? '–' : vn(r.best)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!table.length && <p className="p-8 text-center text-slate-600">{people.length ? 'Không có học sinh nào khớp bộ lọc.' : 'Chưa có dữ liệu. Bấm Cập nhật để tải từ máy chủ, cần đăng nhập Admin.'}</p>}
      </div>
    </div>
  );
};

const Detail: React.FC<{ r: Row; label: string; onBack: () => void }> = ({ r, label, onBack }) => {
  const d30 = Array.from({ length: 30 }, (_, i) => key(Date.now() - (29 - i) * DAY)).map(d => ({ d, v: r.s.studyDaily?.[d] || 0 }));
  const groups = new Map<string, StudentSubmission[]>();
  r.list.forEach(x => { const t = typeOf(x); groups.set(t, [...(groups.get(t) || []), x]); });
  const low = r.list.filter(x => Number(x.score) < 5).slice(0, 6);
  const topics = Object.values(r.s.hsgTopicProgress || {}).sort((a, b) => b.secondsSpent - a.secondsSpent).slice(0, 8);
  return (
    <div className="space-y-6 rounded-2xl bg-white border border-slate-200 p-4 sm:p-6 text-slate-900">
      <div>
        <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 min-h-[42px] font-bold text-blue-800 cursor-pointer"><ArrowLeft className="w-4 h-4" /> Tất cả học sinh</button>
        <h3 className="text-2xl font-extrabold">{r.name}, lớp {r.cls}</h3>
        <p className="text-slate-600">{r.s.studyTrack === 'hsg' ? 'Ôn thi HSG' : 'Phổ thông'}{r.s.targetLevel ? `, chỉ tiêu ${mucCua(r.s.targetLevel).ten}` : ''}, mã {r.s.studentCode}. Vào học gần nhất: {r.last ? new Date(r.last).toLocaleString('vi-VN') : 'chưa có'}.{r.flag && <b className="text-amber-800"> {r.flag}.</b>}</p>
      </div>
      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-y border-slate-200 py-4">
        {[['Tổng thời gian học', hm(r.total)], [`Thời gian học ${label}`, hm(r.mins)], [`Bài nộp ${label}`, vn(r.subs)], ['Điểm trung bình', r.avg === null ? 'Chưa có' : vn(r.avg)]].map(([a, b]) => <div key={a}><dt className="text-sm text-slate-600">{a}</dt><dd className="text-2xl font-extrabold tabular-nums">{b}</dd></div>)}
      </dl>
      <div><h4 className="font-extrabold mb-2">Số phút học 30 ngày qua</h4><Bars data={d30} unit="phút" /></div>
      <div className="grid lg:grid-cols-2 gap-8">
        <div><h4 className="font-extrabold mb-2">Kết quả theo dạng bài</h4>
          {groups.size ? <table className="w-full text-sm tabular-nums"><thead><tr className="text-left text-slate-600 border-b border-slate-300"><th className="py-2">Dạng bài</th><th className="text-right">Số bài</th><th className="text-right">Điểm TB</th></tr></thead>
            <tbody>{[...groups].map(([t, l]) => <tr key={t} className="border-b border-slate-200"><td className="py-2">{t}</td><td className="text-right">{l.length}</td><td className="text-right font-bold">{vn(avgOf(l)!)}</td></tr>)}</tbody></table> : <p className="text-slate-600">Chưa nộp bài nào trong thời gian này.</p>}
        </div>
        <div>
          {low.length > 0 && <><h4 className="font-extrabold mb-2">Bài dưới 5 điểm, nên ôn lại</h4><ul className="text-sm">{low.map(x => <li key={x.id} className="flex justify-between gap-3 border-b border-slate-200 py-2"><span>{x.testTitle}</span><b className="text-red-700 tabular-nums">{vn(x.score)}</b></li>)}</ul></>}
          {topics.length > 0 && <><h4 className="font-extrabold mb-2 mt-5">Chuyên đề HSG đã học</h4><ul className="text-sm">{topics.map(t => <li key={t.topicId} className="flex justify-between gap-3 border-b border-slate-200 py-2"><span>{t.topicTitle}</span><span className="tabular-nums whitespace-nowrap">{hm(Math.max(1, Math.round(t.secondsSpent / 60)))}</span></li>)}</ul></>}
        </div>
      </div>
      <div><h4 className="font-extrabold mb-2">Bài đã làm {label}</h4>
        <div className="overflow-x-auto"><table className="w-full text-sm tabular-nums"><tbody>{r.list.slice(0, 40).map(x => (
          <tr key={x.id} className="border-b border-slate-200"><td className="py-2 pr-3 whitespace-nowrap text-slate-600">{new Date(x.submittedAt).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td><td className="pr-3 min-w-[200px]">{x.testTitle}</td><td className="pr-3 text-right whitespace-nowrap">{x.correctCount}/{x.totalQuestions} câu</td><td className="pr-3 text-right whitespace-nowrap">{x.timeSpentSeconds ? hm(Math.max(1, Math.round(x.timeSpentSeconds / 60))) : ''}</td><td className={`text-right font-extrabold ${Number(x.score) < 5 ? 'text-red-700' : ''}`}>{vn(x.score)}</td></tr>
        ))}</tbody></table></div>
        {!r.list.length && <p className="text-slate-600">Chưa có bài nào.</p>}
      </div>
    </div>
  );
};
