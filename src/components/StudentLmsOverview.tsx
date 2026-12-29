import React, { useMemo } from 'react';
import { ChevronRight, Mic } from 'lucide-react';
import { StudentProfile, StudentSubmission } from '../services/studentGradebookService';
import type { BuocId } from '../services/loTrinh';
import { LoTrinhHsg, LoTrinhPhoThong } from './LoTrinh';
import { ThongKe } from './ThongKe';

export interface StudentLmsOverviewProps {
  student: StudentProfile | null;
  submissions: StudentSubmission[];
  onBuoc: (b: BuocId, unit: number) => void;
  onGoExam: () => void;
  onNoi: () => void;
  onNoiCk1?: () => void;
  onDeCuong?: () => void;
  onGoHsg: (bai: string) => void;
  onGoResults: () => void;
  onDoiLoTrinh: () => void;
  onNang: (muc: number) => void;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Trang chủ của học sinh: chỉ hiện lộ trình của chương trình em đã đăng ký */
export const StudentLmsOverview: React.FC<StudentLmsOverviewProps> = ({ student, submissions, onBuoc, onGoExam, onNoi, onNoiCk1, onDeCuong, onGoHsg, onGoResults, onDoiLoTrinh, onNang }) => {
  const recent = useMemo(() => [...submissions].sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : -1)), [submissions]);
  const now = new Date();
  const today = student?.studyDaily?.[`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`] || 0;
  if (!student) return <p className="rounded-2xl bg-white border border-[#cddcf6] p-5 text-lg">Thầy đang xem với quyền quản trị. Thầy mở các mục ở thanh bên để xem nội dung của cả hai chương trình.</p>;

  return (
    <div className="space-y-6 text-slate-900">
      <div>
        <h2 className="text-2xl sm:text-3xl font-black text-[#10245c]">Chào {student.name}</h2>
        <p className="text-lg text-[#334155]">{today ? `Hôm nay em đã học ${today} phút.` : 'Hôm nay em chưa học.'}</p>
      </div>
      {onNoiCk1 && (
        <button
          type="button"
          onClick={onNoiCk1}
          className="w-full rounded-2xl border-2 border-[#ea580c] bg-[#fef3c7] hover:bg-[#fde68a] p-4 sm:p-5 flex items-center gap-3.5 text-left transition cursor-pointer"
        >
          <span className="w-12 h-12 rounded-2xl bg-[#ea580c] text-white grid place-items-center shrink-0">
            <Mic className="w-6 h-6" />
          </span>
          <span className="min-w-0 flex-1">
            <b className="block text-base sm:text-xl font-black text-[#9a3412] leading-snug">
              🎤 Ôn luyện Nói cuối HK1 –{' '}
              <span className="nhan-moi inline-block px-2 py-0.5 rounded-full bg-[#ea580c] text-white text-xs sm:text-sm font-black align-middle">
                MỚI
              </span>
            </b>
            <span className="block text-xs sm:text-sm font-semibold text-[#7c2d12] mt-1">
              Đọc theo gợi ý • Tự kiểm tra nói • Tải đề Word
            </span>
          </span>
          <ChevronRight className="w-6 h-6 text-[#c2410c] shrink-0" />
        </button>
      )}
      {student.studyTrack === 'hsg'
        ? <LoTrinhHsg student={student} submissions={submissions} onMo={onGoHsg} onDoi={onDoiLoTrinh} onNang={onNang} />
        : <LoTrinhPhoThong student={student} submissions={submissions} onBuoc={onBuoc} onExam={onGoExam} onNoi={onNoi} onNoiCk1={onNoiCk1} onDeCuong={onDeCuong} onDoi={onDoiLoTrinh} onNang={onNang} />}
      {recent.length > 0 && (
        <section>
          <div className="flex items-baseline justify-between gap-3 mb-2">
            <h3 className="text-xl font-extrabold text-[#10245c]">Bài làm gần đây</h3>
            <button type="button" onClick={onGoResults} className="min-h-[40px] font-semibold text-[#1d4ed8] hover:underline cursor-pointer">Xem tất cả</button>
          </div>
          <ul className="rounded-xl bg-white border border-slate-200 divide-y divide-slate-200">
            {recent.slice(0, 3).map(s => (
              <li key={s.id} className="flex items-center justify-between gap-4 px-4 sm:px-5 py-3">
                <span className="min-w-0"><span className="block truncate">{s.testTitle}</span><span className="block text-sm text-slate-600">{new Date(s.submittedAt).toLocaleDateString('vi-VN')}</span></span>
                <b className="tabular-nums whitespace-nowrap">{Number(s.score).toLocaleString('vi-VN')} điểm</b>
              </li>
            ))}
          </ul>
        </section>
      )}
      <ThongKe loai="hs" />
    </div>
  );
};
