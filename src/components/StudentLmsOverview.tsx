import React, { useMemo } from 'react';
import {
  BookOpen,
  Award,
  Trophy,
  Clock,
  ArrowRight,
  Calendar as CalendarIcon,
  FileText,
  Sparkles,
} from 'lucide-react';
import { StudentProfile, StudentSubmission } from '../services/studentGradebookService';

export interface StudentLmsOverviewProps {
  student: StudentProfile | null;
  submissions: StudentSubmission[];
  hsgStatus?: 'PENDING' | 'APPROVED' | 'REJECTED' | null;
  isAdmin?: boolean;
  isMobileLayout?: boolean;
  onGoVocab: () => void;
  onGoDecuong: () => void;
  onGoExam: () => void;
  onGoHsg: () => void;
  onGoResults: () => void;
  onGoDownloads: () => void;
}

export const StudentLmsOverview: React.FC<StudentLmsOverviewProps> = ({
  student,
  submissions,
  hsgStatus,
  isAdmin,
  isMobileLayout = false,
  onGoVocab,
  onGoDecuong,
  onGoExam,
  onGoHsg,
  onGoResults,
  onGoDownloads,
}) => {
  const grade = student?.grade || 8;
  const totalPoints = student?.totalMeritPoints || 0;
  const studyMinutes = student?.studyTimeMinutes || 0;
  const vocabUnitsDone = student?.vocabUnitsCompletedCount || 0;

  const stats = useMemo(() => {
    const vocabPct = Math.min(100, Math.round((vocabUnitsDone / 6) * 100));
    const practiceSubs = submissions.filter(s => ['practice', 'vocab', 'hsg_practice'].includes(s.testType)).length;
    const examSubs = submissions.filter(s => ['exam', 'quiz', '5p', 'hsg_exam'].includes(s.testType)).length;
    const hsgSubs = submissions.filter(s => ['hsg_practice', 'hsg_exam'].includes(s.testType)).length;

    const practicePct = Math.min(100, practiceSubs * 20 + ((student?.practicePoints || 0) > 0 ? 15 : 0));
    const examPct = Math.min(100, examSubs * 25 + ((student?.examBonusPoints || 0) > 0 ? 10 : 0));
    const hsgPct = Math.min(100, hsgSubs * 25 + (hsgStatus === 'APPROVED' ? 20 : 0));
    const overallPct = Math.min(
      100,
      Math.max(
        student?.studyProgressPercent || 0,
        Math.round((vocabPct + practicePct + examPct + hsgPct) / 4)
      )
    );

    return {
      vocabPct,
      practicePct,
      examPct,
      hsgPct,
      overallPct,
      practiceSubs,
      examSubs,
      hsgSubs,
    };
  }, [student, submissions, vocabUnitsDone, hsgStatus]);

  // Lịch tháng hiện tại thực tế
  const calendarData = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const today = now.getDate();
    const firstDay = new Date(year, month, 1).getDay(); // 0 = CN
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const cells: Array<number | null> = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);

    return {
      monthLabel: `Tháng ${month + 1}, ${year}`,
      today,
      cells,
    };
  }, []);

  // SVG Donut Ring calculations
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const donePct = stats.overallPct;
  const activePct = Math.min(100 - donePct, Math.max(12, Math.min(35, Math.round(studyMinutes / 2))));
  const doneOffset = circumference * (1 - donePct / 100);
  const activeOffset = circumference * (1 - (donePct + activePct) / 100);

  const progressRows = [
    {
      label: 'Từ vựng SGK',
      pct: stats.vocabPct,
      color: 'bg-sky-400',
      badge: `${vocabUnitsDone} bài`,
      onClick: onGoVocab,
    },
    {
      label: 'Đề cương & Luyện tập',
      pct: stats.practicePct,
      color: 'bg-amber-400',
      badge: `${stats.practiceSubs} lượt`,
      onClick: onGoDecuong,
    },
    {
      label: 'Kiểm tra & Đề thi',
      pct: stats.examPct,
      color: 'bg-emerald-400',
      badge: `${stats.examSubs} bài`,
      onClick: onGoExam,
    },
    {
      label: 'Ôn thi HSG (6–9)',
      pct: stats.hsgPct,
      color: 'bg-indigo-400',
      badge: isAdmin || hsgStatus === 'APPROVED' ? 'Đã mở' : `${stats.hsgSubs} bài`,
      onClick: onGoHsg,
    },
  ];

  return (
    <div className={`grid gap-4 text-white ${isMobileLayout ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-12'}`}>
      {/* ==================== CỘT CHÍNH TRUNG TÂM (8 CỘT) ==================== */}
      <div className={`${isMobileLayout ? '' : 'lg:col-span-8'} space-y-4`}>
        {/* 0. SPOTLIGHT NỔI BẬT: TRỌNG TÂM ÔN TẬP CUỐI KỲ 1 (CK1) — DỊU MẮT & 1-CLICK */}
        <div className="rounded-3xl bg-gradient-to-br from-[#F7FAF7] via-[#FFFCF5] to-[#EDF5EF] border-2 border-emerald-400 p-4 sm:p-5 shadow-md text-slate-900 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-700 text-white text-xs font-black uppercase tracking-wider">
                🎯 Trọng Tâm Ôn Tập Cuối Kỳ 1 (CK1)
              </span>
              <h2 className="text-lg sm:text-xl font-black text-emerald-950 mt-1.5">
                Vào Nhanh Bộ Đề &amp; Đề Cương Cuối Kỳ 1 Tiếng Anh {grade}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 font-medium">
                Làm đề thi thử trực tuyến (có đáp án &amp; lời giải chi tiết ngay, tự lưu điểm) hoặc tải bản Word (.docx).
              </p>
            </div>
            <button
              type="button"
              onClick={onGoExam}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs sm:text-sm shadow-sm transition cursor-pointer shrink-0 flex items-center justify-center gap-1.5"
            >
              <span>📝 Làm Đề CK1 Ngay</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={onGoExam}
              className="p-3 rounded-2xl bg-white hover:bg-amber-50 border border-amber-300 text-left transition cursor-pointer shadow-2xs"
            >
              <div className="text-xs font-black text-amber-900">📝 Đề Thi Thử CK1</div>
              <div className="text-[11px] text-slate-600 mt-0.5">Chấm điểm &amp; lời giải ngay</div>
            </button>
            <button
              type="button"
              onClick={onGoDecuong}
              className="p-3 rounded-2xl bg-white hover:bg-emerald-50 border border-emerald-300 text-left transition cursor-pointer shadow-2xs"
            >
              <div className="text-xs font-black text-emerald-900">📖 Đề Cương CK1</div>
              <div className="text-[11px] text-slate-600 mt-0.5">Trọng tâm Units 1–6</div>
            </button>
            <button
              type="button"
              onClick={onGoVocab}
              className="p-3 rounded-2xl bg-white hover:bg-teal-50 border border-teal-300 text-left transition cursor-pointer shadow-2xs"
            >
              <div className="text-xs font-black text-teal-900">🧠 Từ Vựng U4–U6</div>
              <div className="text-[11px] text-slate-600 mt-0.5">Phát âm &amp; thẻ ghi nhớ</div>
            </button>
            <button
              type="button"
              onClick={onGoDownloads}
              className="p-3 rounded-2xl bg-white hover:bg-slate-50 border border-slate-300 text-left transition cursor-pointer shadow-2xs"
            >
              <div className="text-xs font-black text-slate-900">📥 Tải Đề Word</div>
              <div className="text-[11px] text-slate-600 mt-0.5">File .docx &amp; Tranh Nói</div>
            </button>
          </div>
        </div>

        {/* 1. WELCOME BANNER CARD */}
        <div className={`rounded-3xl bg-gradient-to-r from-[#1F5673] via-[#276B8C] to-[#2F7E9C] border border-teal-300/40 p-5 sm:p-6 shadow-md flex gap-4 relative overflow-hidden ${isMobileLayout ? 'flex-col items-stretch' : 'flex-col sm:flex-row sm:items-center justify-between'}`}>
          <div className="absolute -right-8 -top-8 w-44 h-44 bg-sky-300/15 rounded-full blur-2xl pointer-events-none" />
          <div className="space-y-1.5 relative z-10">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-sky-200 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Bảng Điều Khiển Học Tập • Lớp {student?.className || `Khối ${grade}`}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              Chào mừng trở lại, {student?.name || 'Quản trị viên'}!
            </h2>
            <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
              Em đã hoàn thành <strong className="text-amber-300">{stats.overallPct}%</strong> tiến độ mục tiêu và tích lũy{' '}
              <strong className="text-sky-300">{totalPoints} điểm</strong>. Hãy chọn bài học bên dưới để tiếp tục nhé!
            </p>
          </div>

          <div className="shrink-0 relative z-10 flex items-center gap-3 bg-[#0B1F40]/75 border border-sky-300/30 px-4 py-3 rounded-2xl">
            <div className="text-3xl">🎓</div>
            <div>
              <div className="text-[11px] text-blue-200 font-bold uppercase">Điểm tích lũy</div>
              <div className="text-2xl font-black text-amber-300 leading-tight">{totalPoints}đ</div>
            </div>
          </div>
        </div>

        {/* 2. PROGRESS BARS & DONUT RING (2 CARDS SONG SONG) */}
        <div className={`grid gap-4 ${isMobileLayout ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-12'}`}>
          {/* Card Trái: Tiến Độ Học Tập (7 cột) */}
          <div className={`${isMobileLayout ? '' : 'md:col-span-7'} bg-[#123A72] border border-sky-300/35 rounded-3xl p-5 shadow-lg space-y-4`}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white">Tiến Độ Học Tập</h3>
              <button
                type="button"
                onClick={onGoResults}
                className="text-xs font-bold text-sky-300 hover:underline cursor-pointer"
              >
                Chi tiết →
              </button>
            </div>

            <div className="space-y-3.5">
              {progressRows.map(row => (
                <button
                  key={row.label}
                  type="button"
                  onClick={row.onClick}
                  className="w-full text-left group cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <span className="font-bold text-white group-hover:text-sky-300 transition-colors">
                      {row.label}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-blue-200">{row.badge}</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#14376D] text-sky-200 font-black text-xs min-w-[44px] text-center">
                        {row.pct}%
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#133262] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.color} transition-all duration-500`}
                      style={{ width: `${Math.max(4, row.pct)}%` }}
                    />
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Card Phải: Biểu Đồ Tròn Hoàn Thành (5 cột) */}
          <div className={`${isMobileLayout ? '' : 'md:col-span-5'} bg-[#123A72] border border-sky-300/35 rounded-3xl p-5 shadow-lg flex flex-col justify-between`}>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-base font-black text-white">Tổng Quan</h3>
              <span className="px-2.5 py-0.5 rounded-lg bg-[#14376D] text-sky-200 text-[11px] font-bold flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <span>{studyMinutes}p</span>
              </span>
            </div>

            <div className="flex items-center justify-center py-2">
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140">
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="#14376D"
                    strokeWidth="12"
                  />
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={activeOffset}
                  />
                  <circle
                    cx="70"
                    cy="70"
                    r={radius}
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={doneOffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-black text-white">{donePct}%</span>
                  <span className="text-[11px] text-blue-200 font-bold">Hoàn thành</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-4 text-xs pt-2 border-t border-blue-400/20">
              <span className="flex items-center gap-1.5 text-blue-100">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
                <span>Hoàn thành</span>
              </span>
              <span className="flex items-center gap-1.5 text-blue-100">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span>Đang học</span>
              </span>
            </div>
          </div>
        </div>

        {/* 3. 2 THẺ HÀNH ĐỘNG NHANH (CAM ẤM & XANH DƯƠNG ĐẬM NHƯ ẢNH MẪU) */}
        <div className={`grid gap-4 ${isMobileLayout ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
          <div
            onClick={onGoVocab}
            className="rounded-3xl bg-gradient-to-br from-[#D9531E] via-[#EA580C] to-[#F59E0B] p-5 shadow-lg cursor-pointer hover:brightness-105 transition flex flex-col justify-between min-h-[148px] text-white"
          >
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-black uppercase">
                Chương Trình Phổ Thông
              </span>
              <h4 className="text-lg font-black mt-2">Học Từ Vựng &amp; Đề Cương</h4>
              <p className="text-xs text-white/90 mt-1">
                Luyện phát âm chuẩn, bài tập SGK &amp; đề cương Lớp {grade}.
              </p>
            </div>
            <div className="pt-3 flex items-center gap-1.5 text-sm font-black">
              <span>Vào học ngay</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>

          <div
            onClick={onGoHsg}
            className="rounded-3xl bg-gradient-to-br from-[#1D4ED8] via-[#2563EB] to-[#0284C7] p-5 shadow-lg cursor-pointer hover:brightness-105 transition flex flex-col justify-between min-h-[148px] text-white border border-sky-300/35"
          >
            <div>
              <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[11px] font-black uppercase">
                Bồi Dưỡng Chuyên Sâu
              </span>
              <h4 className="text-lg font-black mt-2">Ôn Thi HSG Tiếng Anh (6–9)</h4>
              <p className="text-xs text-blue-100 mt-1">
                Kho đề HSG chuẩn 5 phần kèm đáp án chi tiết, Ma trận &amp; Đặc tả.
              </p>
            </div>
            <div className="pt-3 flex items-center gap-1.5 text-sm font-black">
              <span>Mở phân hệ HSG</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>
        </div>
      </div>

      {/* ==================== CỘT PHẢI: LỊCH HỌC & BÀI HỌC TRỌNG TÂM (4 CỘT) ==================== */}
      <div className={`${isMobileLayout ? '' : 'lg:col-span-4'} space-y-4`}>
        {/* Lịch Tháng Hiện Tại */}
        <div className="bg-[#123A72] border border-sky-300/35 rounded-3xl p-5 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
              <CalendarIcon className="w-4 h-4 text-sky-300" />
              <span>{calendarData.monthLabel}</span>
            </h3>
            <span className="text-[11px] font-bold text-sky-300">Lịch học tập</span>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-blue-200 pb-1">
            {['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'].map(d => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {calendarData.cells.map((day, idx) => {
              if (!day) return <div key={`empty-${idx}`} className="h-7" />;
              const isToday = day === calendarData.today;
              return (
                <div
                  key={day}
                  className={`h-7 flex items-center justify-center rounded-lg font-bold ${
                    isToday
                      ? 'bg-sky-400 text-slate-950 font-black shadow'
                      : 'text-blue-100 hover:bg-[#14376D]'
                  }`}
                >
                  {day}
                </div>
              );
            })}
          </div>
        </div>

        {/* Bài Học & Nhiệm Vụ Trọng Tâm */}
        <div className="bg-[#123A72] border border-sky-300/35 rounded-3xl p-5 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm sm:text-base font-black text-white">Bài Học Trọng Tâm</h3>
            <button
              type="button"
              onClick={onGoDownloads}
              className="text-xs font-bold text-sky-300 hover:underline cursor-pointer"
            >
              Tài liệu →
            </button>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onGoVocab}
              className="w-full p-3 rounded-2xl bg-[#102B54] hover:bg-[#163B72] border border-blue-400/25 flex items-center justify-between gap-2.5 text-left transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-sky-400/20 text-sky-300 flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-black text-white truncate">Từ Vựng SGK Lớp {grade}</div>
                  <div className="text-[11px] text-blue-200 truncate">Nghe phát âm &amp; ghi nhớ</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-sky-300 shrink-0" />
            </button>

            <button
              type="button"
              onClick={onGoExam}
              className="w-full p-3 rounded-2xl bg-[#102B54] hover:bg-[#163B72] border border-blue-400/25 flex items-center justify-between gap-2.5 text-left transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
                  <Award className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-black text-white truncate">Đề Kiểm Tra 15 Phút (50 Mã)</div>
                  <div className="text-[11px] text-blue-200 truncate">Làm online &amp; tải Word chuẩn mẫu</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-amber-300 shrink-0" />
            </button>

            <button
              type="button"
              onClick={onGoHsg}
              className="w-full p-3 rounded-2xl bg-[#102B54] hover:bg-[#163B72] border border-blue-400/25 flex items-center justify-between gap-2.5 text-left transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-400/20 text-emerald-300 flex items-center justify-center shrink-0">
                  <Trophy className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-black text-white truncate">Đề Ôn Thi HSG (6–9)</div>
                  <div className="text-[11px] text-blue-200 truncate">Đủ 5 phần + Đáp án + Ma trận</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-emerald-300 shrink-0" />
            </button>

            <button
              type="button"
              onClick={onGoDecuong}
              className="w-full p-3 rounded-2xl bg-[#102B54] hover:bg-[#163B72] border border-blue-400/25 flex items-center justify-between gap-2.5 text-left transition cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-blue-400/20 text-blue-200 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-black text-white truncate">Đề Cương Ôn Tập Lớp {grade}</div>
                  <div className="text-[11px] text-blue-200 truncate">Ngữ pháp &amp; bài tập trọng tâm</div>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-blue-200 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
