import React, { useEffect, useState } from 'react';
import { studentCloudClient } from '../services/studentCloudClient';

const vn = (n: number) => n.toLocaleString('vi-VN');
const MOC = [10, 20, 50, 100, 200, 300, 500, 1000, 2000, 5000, 10000, 20000, 50000];
interface So { ban: number; bai: number; khoi: number }
let nho: So | null = null;

const Muc: React.FC<{ so: number; chu: string; dv: string }> = ({ so, chu, dv }) => {
  const moc = MOC.find(m => m > so) || so + 1;
  return (
    <div>
      <p><b className="text-3xl font-black text-[#10245c] tabular-nums">{vn(so)}</b> <span className="font-bold">{chu}</span></p>
      <span className="block h-2.5 my-1.5 rounded-full bg-[#dbe8ff] overflow-hidden"><span className="block h-full rounded-full bg-[#1d4ed8]" style={{ width: `${Math.max(3, (so / moc) * 100)}%` }} /></span>
      <p className="text-slate-700">Thêm {vn(moc - so)} {dv} nữa là tới mốc {vn(moc)}.</p>
    </div>
  );
};

/** Số thành viên và số bài đã nộp, lấy thật từ kho dữ liệu học sinh. Danh sách và số liệu từng em chỉ quản trị xem được. */
export const ThongKe: React.FC<{ loai: 'hs' | 'gv' | 'gon'; className?: string }> = ({ loai, className = '' }) => {
  const [s, setS] = useState<So | null>(nho);
  useEffect(() => {
    let song = true;
    studentCloudClient.fetchPublicStats().then(d => {
      if (!song || !d) return;
      const k = [...(d.byGrade || [])].sort((a: any, b: any) => (b.participationsCount || 0) - (a.participationsCount || 0))[0];
      nho = { ban: Number(d.totalStudentsActive) || 0, bai: Number(d.totalSubmissionsCount) || 0, khoi: k?.participationsCount ? Number(k.grade) : 0 };
      setS(nho);
    }).catch(() => { /* chưa lấy được số thì không hiện */ });
    return () => { song = false; };
  }, []);
  if (!s || !s.ban) return null;
  if (loai === 'gon') return <p className={`text-[15px] font-semibold text-[#be185d] ${className}`}>{vn(s.ban)} bạn đã tham gia, {vn(s.bai)} bài đã nộp. Em vào học cùng các bạn nhé!</p>;
  return (
    <section className={`rounded-2xl bg-white border border-[#cddcf6] p-4 sm:p-5 text-slate-900 ${className}`} aria-label="Thống kê thành viên">
      <h3 className="text-xl font-extrabold text-[#10245c] mb-2">{loai === 'hs' ? 'Cả trường cùng học' : 'Học sinh đang học trên web'}</h3>
      <div className="grid sm:grid-cols-2 gap-x-8 gap-y-3">
        <Muc so={s.ban} chu="bạn đã tham gia" dv="bạn" />
        <Muc so={s.bai} chu="bài đã nộp" dv="bài" />
      </div>
      {loai === 'hs' ? (s.khoi > 0 && <p className="mt-3 font-bold text-[#be185d]">Khối {s.khoi} đang học nhiều nhất. Khối của em cố lên nhé!</p>)
        : <p className="mt-3">Trên web có sẵn <b>480 mã đề 15 phút</b> và <b>2.592 câu luyện theo Unit</b> cho lớp 6 đến 9, thầy cô giao cho học sinh làm miễn phí.</p>}
    </section>
  );
};
