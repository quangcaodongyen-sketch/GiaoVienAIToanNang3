import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Clock,
  Flame,
  GraduationCap,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { studentGradebookService } from '../services/studentGradebookService';
import { visitorStatsService } from '../services/visitorStatsService';

export interface PublicPraiseLearner {
  studentId: string;
  studentCode: string;
  displayName: string;
  className: string;
  grade: number;
  totalMeritPoints: number;
  studyTimeMinutes: number;
  submissionsCount: number;
  bestScore: number;
  avgScore: number;
  studiedTopicsCount: number;
  examAttemptsTotal: number;
  participationsCount: number;
  lastEnteredAt: string;
  studyTrack: string;
}

export interface PublicPraiseReport {
  ok: boolean;
  totalParticipations: number;
  totalStudentsActive: number;
  totalSubmissionsCount: number;
  totalTopicsStudied: number;
  totalHsgExamsCompleted: number;
  byGrade: Array<{
    grade: number;
    studentsCount: number;
    participationsCount: number;
    topLearners: PublicPraiseLearner[];
  }>;
  byClass: Array<{
    className: string;
    grade: number;
    studentsCount: number;
    participationsCount: number;
    totalMeritPoints: number;
    topLearners: PublicPraiseLearner[];
  }>;
  updatedAt?: number;
}

export interface PublicStudentPraiseBoardProps {
  onOpenStudentPortal?: (tab?: string) => void;
  defaultGrade?: number;
  variant?: 'homepage' | 'portal';
}

export const PublicStudentPraiseBoard: React.FC<PublicStudentPraiseBoardProps> = ({
  onOpenStudentPortal,
  defaultGrade = 8,
  variant = 'homepage',
}) => {
  const [report, setReport] = useState<PublicPraiseReport>(() =>
    studentGradebookService.getLocalPublicPraiseReport()
  );
  const [viewMode, setViewMode] = useState<'grade' | 'class'>('grade');
  const [selectedGrade, setSelectedGrade] = useState<number>(
    [6, 7, 8, 9].includes(defaultGrade) ? defaultGrade : 8
  );
  const [selectedClass, setSelectedClass] = useState<string>('ALL');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [webTraffic, setWebTraffic] = useState(() => visitorStatsService.getStats());

  const loadStats = async () => {
    setIsRefreshing(true);
    try {
      setWebTraffic(visitorStatsService.getStats());
      const next = await studentGradebookService.fetchCloudPublicPraiseStats();
      if (next && next.ok) {
        setReport(next);
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadStats();
    const onUpdated = () => {
      setReport(studentGradebookService.getLocalPublicPraiseReport());
    };
    window.addEventListener('gvai_gradebook_updated', onUpdated);
    window.addEventListener('gvai_hsg_progress_updated', onUpdated);
    return () => {
      window.removeEventListener('gvai_gradebook_updated', onUpdated);
      window.removeEventListener('gvai_hsg_progress_updated', onUpdated);
    };
  }, []);

  const currentGradeGroup = useMemo(() => {
    if (selectedGrade === 0) {
      const allTop = report.byGrade
        .flatMap(g => g.topLearners || [])
        .sort((a, b) => b.totalMeritPoints - a.totalMeritPoints || b.bestScore - a.bestScore);
      return {
        grade: 0,
        studentsCount: report.totalStudentsActive,
        participationsCount: report.totalParticipations,
        topLearners: allTop.slice(0, 12),
      };
    }
    return (
      report.byGrade.find(g => g.grade === selectedGrade) || {
        grade: selectedGrade,
        studentsCount: 0,
        participationsCount: 0,
        topLearners: [],
      }
    );
  }, [report, selectedGrade]);

  const filteredClasses = useMemo(() => {
    const list =
      selectedGrade === 0
        ? report.byClass
        : report.byClass.filter(c => c.grade === selectedGrade);
    if (selectedClass === 'ALL') return list;
    return list.filter(c => c.className === selectedClass);
  }, [report.byClass, selectedGrade, selectedClass]);

  const classOptions = useMemo(() => {
    const list =
      selectedGrade === 0
        ? report.byClass
        : report.byClass.filter(c => c.grade === selectedGrade);
    return list.map(c => c.className);
  }, [report.byClass, selectedGrade]);

  const isPortal = false; // giao diện sáng dùng chung cho cả hai nơi

  return (
    <section
      id="tuyen-duong-hoc-sinh-section"
      className={
        isPortal
          ? 'rounded-3xl border border-emerald-400/35 bg-[#0F2A54] text-white p-5 sm:p-6 shadow-xl space-y-5'
          : 'max-w-[1320px] mx-auto px-3 sm:px-5 lg:px-6 py-6'
      }
    >
      <div
        className={
          isPortal
            ? 'space-y-5'
            : 'rounded-3xl border-2 border-[#16a34a]/30 bg-white shadow-lg overflow-hidden'
        }
      >
        {/* Header Xanh Lá Sư Phạm + Số lượt học sinh tham gia toàn Web */}
        <div
          className={
            isPortal
              ? 'flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-blue-400/25 pb-4'
              : 'bg-gradient-to-r from-[#14532d] via-[#15803d] to-[#166534] text-white p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4'
          }
        >
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-black uppercase tracking-wide mb-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Thống Kê Học Tập &amp; Tuyên Dương Công Khai Theo Khối • Lớp</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black flex items-center gap-2">
              <Trophy className="w-6 h-6 text-amber-300 shrink-0" />
              <span>Bảng Vàng Tuyên Dương Học Sinh Tiêu Biểu (Khối 6 – 9)</span>
            </h2>
            <p className={`text-xs sm:text-sm mt-1 ${isPortal ? 'text-blue-100' : 'text-emerald-100'}`}>
              Các em học sinh thân mến! Thống kê lượt tham gia học tập thực tế trên hệ thống và tuyên dương công khai các em chăm chỉ theo từng Khối và từng Lớp (bảo mật thông tin cá nhân an toàn mạng).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={loadStats}
              disabled={isRefreshing}
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white text-xs font-black cursor-pointer flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Cập Nhật Số Liệu</span>
            </button>
            {onOpenStudentPortal && (
              <button
                type="button"
                onClick={() => onOpenStudentPortal('hsg')}
                className="px-4 py-2 rounded-xl bg-[#fde047] hover:bg-yellow-300 text-slate-950 text-xs font-black shadow cursor-pointer flex items-center gap-1.5"
              >
                <GraduationCap className="w-4 h-4" />
                <span>Vào Ôn Thi HSG Ngay</span>
              </button>
            )}
          </div>
        </div>

        <div className={isPortal ? 'space-y-5' : 'p-5 sm:p-6 space-y-5 bg-emerald-50/40'}>
          {/* 4 Ô Thống Kê Lượt Tham Gia Học Trên Web */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                icon: <Users className="w-5 h-5 text-emerald-600" />,
                label: 'Tổng lượt học sinh tham gia học',
                value: `${Math.max(report.totalParticipations, webTraffic.totalVisits).toLocaleString('vi-VN')} lượt`,
                sub: `Hôm nay: ${webTraffic.todayVisits.toLocaleString('vi-VN')} lượt • Đang online: ${webTraffic.onlineCount} bạn`,
                tone: isPortal ? 'bg-[#0B1F40] border-emerald-400/40 text-white' : 'bg-white border-emerald-200 text-slate-900',
              },
              {
                icon: <Award className="w-5 h-5 text-amber-500" />,
                label: 'Bài thi & luyện tập đã chấm',
                value: `${report.totalSubmissionsCount.toLocaleString('vi-VN')} bài`,
                sub: `${report.totalHsgExamsCompleted} lượt thi đề HSG • ${report.totalStudentsActive} học viên`,
                tone: isPortal ? 'bg-[#0B1F40] border-amber-400/40 text-white' : 'bg-white border-amber-200 text-slate-900',
              },
              {
                icon: <BookOpen className="w-5 h-5 text-sky-500" />,
                label: 'Chuyên đề lý thuyết đã ôn',
                value: `${report.totalTopicsStudied.toLocaleString('vi-VN')} chuyên đề`,
                sub: 'Theo dõi thời gian từng chuyên đề',
                tone: isPortal ? 'bg-[#0B1F40] border-sky-400/40 text-white' : 'bg-white border-sky-200 text-slate-900',
              },
              {
                icon: <Flame className="w-5 h-5 text-rose-500" />,
                label: 'Số lớp đang thi đua sôi nổi',
                value: `${report.byClass.length} lớp`,
                sub: 'Trọng tâm Khối 8 & Khối 9 HSG',
                tone: isPortal ? 'bg-[#0B1F40] border-rose-400/40 text-white' : 'bg-white border-rose-200 text-slate-900',
              },
            ].map((kpi, idx) => (
              <div key={idx} className={`p-4 rounded-2xl border shadow-xs ${kpi.tone}`}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className={`text-xs font-bold ${isPortal ? 'text-blue-200' : 'text-slate-600'}`}>{kpi.label}</span>
                  {kpi.icon}
                </div>
                <div className="text-lg sm:text-2xl font-black">{kpi.value}</div>
                <div className={`text-[11px] mt-0.5 font-semibold ${isPortal ? 'text-blue-200/80' : 'text-slate-500'}`}>
                  {kpi.sub}
                </div>
              </div>
            ))}
          </div>

          {/* Bộ điều khiển xem Tuyên Dương Theo Khối vs Theo Lớp */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => setViewMode('grade')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition cursor-pointer ${
                  viewMode === 'grade'
                    ? 'bg-[#15803d] text-white shadow'
                    : isPortal
                    ? 'bg-[#14376D] text-blue-100 border border-blue-400/30'
                    : 'bg-white text-slate-700 border border-slate-300'
                }`}
              >
                🏅 Tuyên Dương Theo Khối
              </button>
              <button
                type="button"
                onClick={() => setViewMode('class')}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition cursor-pointer ${
                  viewMode === 'class'
                    ? 'bg-[#15803d] text-white shadow'
                    : isPortal
                    ? 'bg-[#14376D] text-blue-100 border border-blue-400/30'
                    : 'bg-white text-slate-700 border border-slate-300'
                }`}
              >
                🏫 Tuyên Dương Theo Lớp
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {[
                { val: 8, label: '⭐ Khối 8' },
                { val: 9, label: '🏆 Khối 9' },
                { val: 7, label: 'Khối 7' },
                { val: 6, label: 'Khối 6' },
                { val: 0, label: 'Tất cả Khối' },
              ].map(g => (
                <button
                  key={g.val}
                  type="button"
                  onClick={() => {
                    setSelectedGrade(g.val);
                    setSelectedClass('ALL');
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
                    selectedGrade === g.val
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : isPortal
                      ? 'bg-[#14376D] text-white border border-blue-400/30'
                      : 'bg-white text-slate-700 border border-slate-300 hover:bg-emerald-50'
                  }`}
                >
                  {g.label}
                </button>
              ))}

              {viewMode === 'class' && classOptions.length > 0 && (
                <select
                  value={selectedClass}
                  onChange={e => setSelectedClass(e.target.value)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black border outline-hidden ${
                    isPortal
                      ? 'bg-[#0B1F40] border-blue-400/40 text-white'
                      : 'bg-white border-slate-300 text-slate-800'
                  }`}
                >
                  <option value="ALL">Tất cả các lớp</option>
                  {classOptions.map(c => (
                    <option key={c} value={c}>
                      Lớp {c}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* CHẾ ĐỘ 1: TUYÊN DƯƠNG CÔNG KHAI THEO KHỐI */}
          {viewMode === 'grade' && (
            <div
              className={`rounded-2xl border p-4 sm:p-5 space-y-3 ${
                isPortal ? 'bg-[#0B1F40] border-blue-400/35' : 'bg-white border-emerald-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5 border-slate-200/30">
                <h3 className={`text-base font-black ${isPortal ? 'text-amber-300' : 'text-[#15803d]'}`}>
                  🌟 Gương Mặt Tiêu Biểu {selectedGrade === 0 ? 'Toàn Trường (Khối 6–9)' : `Khối ${selectedGrade}`}
                </h3>
                <span className={`text-xs font-bold ${isPortal ? 'text-blue-200' : 'text-slate-600'}`}>
                  {currentGradeGroup.studentsCount} học viên • {currentGradeGroup.participationsCount} lượt học &amp; thi
                </span>
              </div>

              {currentGradeGroup.topLearners.length === 0 ? (
                <div className={`p-6 text-center text-sm ${isPortal ? 'text-blue-200' : 'text-slate-500'}`}>
                  {selectedGrade === 0 ? 'Toàn trường (Khối 6–9)' : `Khối ${selectedGrade}`} đang chờ những học viên tiếp theo ghi danh lên Bảng Vàng Tuyên Dương!
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  {currentGradeGroup.topLearners.map((stu, idx) => {
                    const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                    return (
                      <div
                        key={stu.studentId}
                        className={`p-3.5 rounded-2xl border space-y-1.5 ${
                          idx < 3
                            ? isPortal
                              ? 'bg-gradient-to-br from-[#14376D] to-[#0D254D] border-amber-400/55'
                              : 'bg-gradient-to-br from-amber-50 to-emerald-50 border-amber-300'
                            : isPortal
                            ? 'bg-[#102B54] border-blue-400/30'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-lg font-black">{medal}</span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] font-black">
                            Lớp {stu.className}
                          </span>
                        </div>
                        <div className={`text-sm font-black truncate ${isPortal ? 'text-white' : 'text-slate-900'}`}>
                          {stu.displayName}
                        </div>
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className={isPortal ? 'text-amber-300' : 'text-[#15803d]'}>
                            ⭐ {stu.totalMeritPoints} điểm thi đua
                          </span>
                          {stu.bestScore > 0 && (
                            <span className={isPortal ? 'text-sky-300' : 'text-blue-700'}>
                              Cao nhất: {stu.bestScore}/10đ
                            </span>
                          )}
                        </div>
                        <div className={`text-[11px] flex items-center gap-2 ${isPortal ? 'text-blue-200' : 'text-slate-600'}`}>
                          <span>📘 {stu.studiedTopicsCount} chuyên đề</span>
                          <span>•</span>
                          <span>📝 {stu.submissionsCount} bài</span>
                          <span>•</span>
                          <span><Clock className="w-3 h-3 inline" /> {stu.studyTimeMinutes}p</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* CHẾ ĐỘ 2: TUYÊN DƯƠNG CÔNG KHAI THEO TỪNG LỚP */}
          {viewMode === 'class' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredClasses.length === 0 ? (
                <div
                  className={`md:col-span-2 p-6 text-center rounded-2xl border text-sm ${
                    isPortal ? 'bg-[#0B1F40] border-blue-400/30 text-blue-200' : 'bg-white border-slate-200 text-slate-500'
                  }`}
                >
                  Chưa có dữ liệu học tập theo lớp ở khối đã chọn.
                </div>
              ) : (
                filteredClasses.map(cls => (
                  <div
                    key={cls.className}
                    className={`rounded-2xl border p-4 space-y-3 ${
                      isPortal ? 'bg-[#0B1F40] border-blue-400/35' : 'bg-white border-emerald-200 shadow-xs'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 border-b pb-2 border-slate-200/25">
                      <div>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-xs font-black">
                          LỚP {cls.className}
                        </span>
                        <span className={`ml-2 text-xs font-bold ${isPortal ? 'text-blue-200' : 'text-slate-600'}`}>
                          Khối {cls.grade} • {cls.studentsCount} học sinh tham gia
                        </span>
                      </div>
                      <span className={`text-xs font-black ${isPortal ? 'text-amber-300' : 'text-[#15803d]'}`}>
                        {cls.participationsCount} lượt học
                      </span>
                    </div>

                    <div className="space-y-2">
                      {cls.topLearners.map((stu, idx) => (
                        <div
                          key={stu.studentId}
                          className={`flex items-center justify-between gap-2 p-2.5 rounded-xl text-xs ${
                            isPortal ? 'bg-[#102B54] text-white' : 'bg-emerald-50/70 text-slate-900'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-black text-sm shrink-0">
                              {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                            </span>
                            <div className="min-w-0">
                              <div className="font-black truncate">{stu.displayName}</div>
                              <div className={`text-[11px] ${isPortal ? 'text-blue-200' : 'text-slate-600'}`}>
                                {stu.studiedTopicsCount} chuyên đề • {stu.submissionsCount} bài • {stu.studyTimeMinutes}p
                              </div>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className={`font-black ${isPortal ? 'text-amber-300' : 'text-[#15803d]'}`}>
                              {stu.totalMeritPoints}đ
                            </div>
                            {stu.bestScore > 0 && (
                              <div className={`text-[11px] ${isPortal ? 'text-sky-300' : 'text-blue-700'}`}>
                                Max: {stu.bestScore}/10
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          <div className={`flex items-center justify-between gap-2 text-[11px] pt-1 ${isPortal ? 'text-blue-200/80' : 'text-slate-500'}`}>
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Công cụ hỗ trợ, tham khảo dành cho giáo viên &amp; học sinh. Dữ liệu công khai tuân thủ An toàn mạng.</span>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
