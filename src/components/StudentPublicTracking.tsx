import React, { useState, useEffect, useMemo } from 'react';
import {
  Clock,
  ShieldCheck,
  RotateCw,
  BookOpen,
  Award,
  Sparkles,
  Lock
} from 'lucide-react';
import {
  studentGradebookService,
  StudentCheckinLog
} from '../services/studentGradebookService';
import { maskStudentPublicName } from '../utils/privacyUtils';

interface StudentPublicTrackingProps {
  onStartExam?: () => void;
  onStartVocab?: () => void;
  defaultClass?: string;
}

export const StudentPublicTracking: React.FC<StudentPublicTrackingProps> = ({
  onStartExam,
  onStartVocab,
  defaultClass
}) => {
  const [selectedGrade, setSelectedGrade] = useState<number>(() => {
    if (defaultClass) {
      const m = defaultClass.match(/\d/);
      if (m) return Number(m[0]);
    }
    return 0;
  });
  const [logs, setLogs] = useState<StudentCheckinLog[]>([]);
  const [summary, setSummary] = useState(() => studentGradebookService.getPublicStudySummary());
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const loadData = () => {
    setIsRefreshing(true);
    try {
      const checkinList = studentGradebookService.getCheckinLogs(100, 'ALL');
      setLogs(checkinList);
      setSummary(studentGradebookService.getPublicStudySummary());
    } finally {
      setTimeout(() => setIsRefreshing(false), 250);
    }
  };

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 30000);
    return () => clearInterval(timer);
  }, []);

  const filteredLogs = useMemo(() => {
    if (selectedGrade === 0) return logs;
    return logs.filter(l => l.grade === selectedGrade);
  }, [logs, selectedGrade]);

  const formatTimeAgo = (isoString: string): string => {
    try {
      const date = new Date(isoString);
      const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
      if (diffSec < 60) return 'Vừa xong';
      const diffMin = Math.floor(diffSec / 60);
      if (diffMin < 60) return `${diffMin} phút trước`;
      const diffHour = Math.floor(diffMin / 60);
      if (diffHour < 24) return `${diffHour} giờ trước`;
      return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
    } catch {
      return 'Vừa xong';
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-gradient-to-r from-emerald-700 via-teal-700 to-blue-800 rounded-3xl p-6 text-white shadow-lg relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-bold mb-2">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
              <span>Bảo Mật An Toàn Mạng • Ẩn Công Khai Họ Tên Học Sinh</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black mb-1">
              NHẬT KÝ ÔN TẬP TRỰC TUYẾN (CHẾ ĐỘ ẨN DANH)
            </h3>
            <p className="text-emerald-100 text-xs sm:text-sm max-w-2xl">
              Vì an toàn mạng đối với học sinh, họ và tên thật, mã học sinh và thông tin cá nhân được bảo mật, ẩn hoàn toàn trên trang công khai. Chỉ hiển thị biệt danh/mã ẩn danh và tiến độ luyện tập chung.
            </p>
          </div>

          <button
            type="button"
            onClick={loadData}
            disabled={isRefreshing}
            className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-black transition cursor-pointer flex items-center gap-2 self-start md:self-auto"
          >
            <RotateCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {/* Bộ lọc theo khối 6-9 */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {[
            { label: 'Tất cả Khối (6 - 9)', val: 0 },
            { label: 'Khối 6', val: 6 },
            { label: 'Khối 7', val: 7 },
            { label: 'Khối 8', val: 8 },
            { label: 'Khối 9', val: 9 },
          ].map(g => (
            <button
              key={g.val}
              type="button"
              onClick={() => setSelectedGrade(g.val)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-black cursor-pointer ${
                selectedGrade === g.val
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div className="text-xs font-bold text-slate-500 flex items-center gap-2">
          <Lock className="w-3.5 h-3.5 text-emerald-600" />
          <span>Hôm nay: <strong className="text-slate-900 dark:text-white">{summary.todayCheckinsCount}</strong> lượt luyện tập ẩn danh</span>
        </div>
      </div>

      {/* Nhật ký ẩn danh */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-2.5">
        {filteredLogs.length > 0 ? (
          filteredLogs.slice(0, 25).map(log => {
            const safeLabel = maskStudentPublicName(log.studentName, log.studentCode, log.grade);
            return (
              <div
                key={log.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 font-black flex items-center justify-center shrink-0">
                    🎓
                  </span>
                  <div className="min-w-0">
                    <div className="font-black text-slate-900 dark:text-white truncate">
                      {safeLabel} <span className="text-emerald-600">• Khối {log.grade || 8}</span>
                    </div>
                    <div className="text-slate-500 truncate">{log.action}</div>
                  </div>
                </div>
                <span className="text-[11px] text-slate-400 font-semibold shrink-0 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {formatTimeAgo(log.timestamp)}
                </span>
              </div>
            );
          })
        ) : (
          <div className="p-8 text-center text-xs text-slate-500 space-y-3">
            <Sparkles className="w-8 h-8 mx-auto text-emerald-500 opacity-70" />
            <p>Chưa có nhật ký hoạt động mới. Các em hãy vào học từ vựng hoặc làm bài tập ngay nhé!</p>
            <div className="flex items-center justify-center gap-2">
              {onStartVocab && (
                <button
                  type="button"
                  onClick={onStartVocab}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-black text-xs cursor-pointer flex items-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Học Từ Vựng</span>
                </button>
              )}
              {onStartExam && (
                <button
                  type="button"
                  onClick={onStartExam}
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white font-black text-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>Làm Bài Kiểm Tra</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
