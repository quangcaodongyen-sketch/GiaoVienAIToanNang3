import React, { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import { StudentProfile, StudentSubmission } from '../services/studentGradebookService';
import { LoTrinh } from './LoTrinh';

export interface StudentLmsOverviewProps {
  student: StudentProfile | null;
  submissions: StudentSubmission[];
  onGoVocab: () => void;
  onGoDecuong: () => void;
  onGoExam: () => void;
  onGoGames: () => void;
  onGoHsg: () => void;
  onGoResults: () => void;
  onGoUnitTest: (unit: number) => void;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Trang chủ của học sinh: chào, vào học, kết quả gần đây. Mỗi việc chỉ xuất hiện một lần. */
export const StudentLmsOverview: React.FC<StudentLmsOverviewProps> = ({ student, submissions, onGoVocab, onGoDecuong, onGoExam, onGoGames, onGoHsg, onGoResults, onGoUnitTest }) => {
  const grade = student?.grade || 8;
  const recent = useMemo(() => [...submissions].sort((a, b) => (a.submittedAt < b.submittedAt ? 1 : -1)), [submissions]);
  const now = new Date();
  const today = student?.studyDaily?.[`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`] || 0;
  const count = (t: string[]) => submissions.filter(s => t.includes(s.testType)).length;
  const done = (n: number, unit: string) => (n ? `Đã làm ${n} ${unit}` : 'Chưa làm');

  const work = [
    { name: 'Từ vựng', mau: '#0f766e', note: 'Thẻ nhớ, nghe, gõ từ theo từng Unit', stat: student?.vocabUnitsCompletedCount ? `Đã xong ${student.vocabUnitsCompletedCount} Unit` : 'Chưa bắt đầu', go: onGoVocab },
    { name: `Đề cương Tiếng Anh ${grade}`, mau: '#6d28d9', note: 'Lý thuyết, nghe, trắc nghiệm, viết', stat: '', go: onGoDecuong },
    { name: 'Làm đề kiểm tra', mau: '#c2410c', note: 'Chấm điểm ngay, có giải thích', stat: done(count(['gk_ck_exam', 'online_quiz']), 'bài'), go: onGoExam },
    { name: 'Trò chơi luyện tập', mau: '#be185d', note: 'Thử thách mỗi ngày, đua 60 giây, leo núi, ghép cặp', stat: '', go: onGoGames },
    { name: 'Ôn thi học sinh giỏi', mau: '#b91c1c', note: 'Lộ trình 20 tuần, chuyên đề và 94 đề', stat: done(count(['hsg_exam', 'hsg_practice']), 'bài'), go: onGoHsg },
  ];
  const first = student?.studyTrack === 'hsg' ? 4 : 0;
  const list = [work[first], ...work.filter((_, i) => i !== first)];

  return (
    <div className="space-y-8 text-slate-900">
      <div>
        <h2 className="text-2xl sm:text-3xl font-black text-[#10245c]">Chào {student?.name || 'thầy'}</h2>
        <p className="text-lg text-[#334155]">{student ? (today ? `Hôm nay em đã học ${today} phút.` : 'Hôm nay em chưa học. Chọn một mục để bắt đầu.') : 'Đang xem với quyền quản trị.'}</p>
      </div>

      {student && <LoTrinh student={student} submissions={submissions} onTest={onGoUnitTest} onVocab={onGoVocab} onExam={onGoExam} onHsg={onGoHsg} />}

      <ul className="space-y-3">
        {list.map((w, i) => (
          <li key={w.name}>
            <button type="button" onClick={w.go} style={{ borderColor: w.mau }} className="w-full flex items-center gap-3 sm:gap-4 rounded-2xl bg-white border-2 border-l-[10px] px-3 sm:px-5 py-4 text-left hover:shadow-lg cursor-pointer">
              <span className="so-to !text-[30px]" style={{ '--c': w.mau } as React.CSSProperties} aria-hidden="true">{pad(i + 1)}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-extrabold text-xl leading-snug text-[#10245c]">{w.name}</span>
                <span className="block text-base text-[#334155]">{w.note}</span>
                {w.stat && <span className="block sm:hidden text-base font-bold mt-0.5" style={{ color: w.mau }}>{w.stat}</span>}
              </span>
              {w.stat && <span className="hidden sm:block text-base font-bold whitespace-nowrap" style={{ color: w.mau }}>{w.stat}</span>}
              {i === 0 && <span style={{ background: w.mau }} className="hidden sm:inline-flex h-12 px-4 rounded-xl text-white font-extrabold text-lg items-center whitespace-nowrap">Vào học</span>}
              <ChevronRight className={`w-7 h-7 shrink-0 ${i === 0 ? 'sm:hidden' : ''}`} style={{ color: w.mau }} />
            </button>
          </li>
        ))}
      </ul>

      {recent.length > 0 && (
        <section>
          <div className="flex items-baseline justify-between gap-3 mb-2">
            <h3 className="text-xl font-extrabold text-[#10245c]">Bài làm gần đây</h3>
            <button type="button" onClick={onGoResults} className="min-h-[36px] text-[15px] font-semibold text-[#1d4ed8] hover:underline cursor-pointer">Xem tất cả</button>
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
    </div>
  );
};
