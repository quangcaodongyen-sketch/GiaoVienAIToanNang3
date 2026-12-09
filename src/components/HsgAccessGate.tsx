import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Lock,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  XCircle,
  Crown
} from 'lucide-react';
import { BRAND } from '../config/brand';
import { studentGradebookService, StudentProfile } from '../services/studentGradebookService';
import { hsgRegistrationService, HsgRegistrationRecord } from '../services/hsgRegistrationService';
import { systemMaintenanceService } from '../services/systemMaintenanceService';

export interface HsgAccessGateProps {
  currentStudent: StudentProfile | null;
  onStudentAuthenticated?: (student: StudentProfile) => void;
  isAdminUnlocked: boolean;
  onAdminUnlocked?: () => void;
  onOpenAdminPortal?: () => void;
  children: React.ReactNode;
}

const FORBIDDEN_PATTERN =
  /\b(dit|lon|buoi|cac|cc|dcm|cl|vcl|vl|dm|dkm|sex|porn|xxx|fuck|bitch|shit|ngu|loz)\b/i;

export const HsgAccessGate: React.FC<HsgAccessGateProps> = ({
  currentStudent,
  onStudentAuthenticated,
  isAdminUnlocked,
  onAdminUnlocked,
  onOpenAdminPortal,
  children
}) => {
  const [registration, setRegistration] = useState<HsgRegistrationRecord | null>(() =>
    hsgRegistrationService.getMyRegistration(currentStudent)
  );
  const [pendingAdminCount, setPendingAdminCount] = useState<number>(() =>
    hsgRegistrationService.getPendingCount()
  );
  const [isCheckingCloud, setIsCheckingCloud] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isEditingRejected, setIsEditingRejected] = useState<boolean>(false);

  // Form đăng ký ôn thi HSG
  const [fullName, setFullName] = useState<string>(currentStudent?.name || '');
  const [grade, setGrade] = useState<number>(
    currentStudent?.grade && [6, 7, 8, 9].includes(currentStudent.grade) ? currentStudent.grade : 8
  );
  const [className, setClassName] = useState<string>(currentStudent?.className || '8A1');
  const [schoolName, setSchoolName] = useState<string>('THCS Đồng Yên');
  const [phone, setPhone] = useState<string>(currentStudent?.parentPhone || '');
  const [goalNote, setGoalNote] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [submitFeedback, setSubmitFeedback] = useState<string>('');

  // Modal Admin xác nhận nhanh (nếu Admin đăng nhập trực tiếp tại cổng HSG)
  const [showQuickAdminModal, setShowQuickAdminModal] = useState<boolean>(false);
  const [adminUser, setAdminUser] = useState<string>('Admin');
  const [adminPass, setAdminPass] = useState<string>('');
  const [adminErr, setAdminErr] = useState<string>('');

  const syncStatus = async (silent: boolean = false) => {
    if (!silent) setIsCheckingCloud(true);
    try {
      const updated = await hsgRegistrationService.refreshMyStatusFromCloud(currentStudent);
      setRegistration(updated);
      if (isAdminUnlocked || systemMaintenanceService.isSessionAuthenticated()) {
        const all = await hsgRegistrationService.fetchAllForAdmin();
        setPendingAdminCount(all.filter(r => r.status === 'PENDING').length);
      }
    } finally {
      if (!silent) setIsCheckingCloud(false);
    }
  };

  useEffect(() => {
    setRegistration(hsgRegistrationService.getMyRegistration(currentStudent));
    if (currentStudent?.name && !fullName) setFullName(currentStudent.name);
    if (currentStudent?.grade && [6, 7, 8, 9].includes(currentStudent.grade)) {
      setGrade(currentStudent.grade);
    }
    if (currentStudent?.className) setClassName(currentStudent.className);
    syncStatus(true);
  }, [currentStudent?.id, currentStudent?.studentCode, isAdminUnlocked]);

  useEffect(() => {
    const handleUpdate = () => {
      setRegistration(hsgRegistrationService.getMyRegistration(currentStudent));
      setPendingAdminCount(hsgRegistrationService.getPendingCount());
    };
    window.addEventListener('gvai_hsg_registrations_updated', handleUpdate);
    return () => window.removeEventListener('gvai_hsg_registrations_updated', handleUpdate);
  }, [currentStudent?.id, currentStudent?.studentCode]);

  // Tự động kiểm tra trạng thái duyệt từ Cloud mỗi 15 giây khi đang ở trạng thái PENDING
  useEffect(() => {
    if (registration?.status !== 'PENDING') return;
    const timer = setInterval(() => {
      syncStatus(true);
    }, 15000);
    return () => clearInterval(timer);
  }, [registration?.status, currentStudent?.id]);

  const adminActive = isAdminUnlocked || systemMaintenanceService.isSessionAuthenticated();

  const handleSubmitRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setSubmitFeedback('');

    const cleanName = fullName.trim().replace(/\s+/g, ' ');
    if (cleanName.length < 2) {
      setFormError('Vui lòng nhập đầy đủ Họ và tên học sinh từ 2 ký tự trở lên!');
      return;
    }
    if (FORBIDDEN_PATTERN.test(cleanName) || FORBIDDEN_PATTERN.test(goalNote)) {
      setFormError('Nội dung chứa từ ngữ chưa phù hợp môi trường học đường. Vui lòng nhập nghiêm túc!');
      return;
    }

    const cleanCls = className.trim();
    if (!cleanCls) {
      setFormError('Vui lòng nhập đúng tên Lớp học (VD: 8A1)!');
      return;
    }
    setIsSubmitting(true);
    try {
      // Nếu học sinh chưa đăng nhập tài khoản học tập, bắt buộc kiểm tra đúng Họ và tên + Lớp trong danh sách trường
      let activeStu = currentStudent;
      if (!activeStu) {
        const regRes = await studentGradebookService.registerVerifiedStudent(
          cleanName,
          grade,
          '',
          cleanCls,
          'hsg',
          phone
        );
        if (!regRes.ok || !regRes.student) {
          setFormError(regRes.msg || 'Không có họ và tên học sinh trong lớp đó.');
          return;
        }
        activeStu = regRes.student;
        onStudentAuthenticated?.(regRes.student);
      }

      const res = await hsgRegistrationService.submitRegistration({
        student: activeStu,
        fullName: activeStu.name || cleanName,
        className: activeStu.className || cleanCls,
        grade: activeStu.grade || grade,
        schoolName,
        phone,
        goalNote
      });

      setRegistration(res.registration);
      setIsEditingRejected(false);
      setSubmitFeedback(
        res.cloudSynced
          ? '🎉 Đã gửi đơn đăng ký ôn thi HSG lên hệ thống! Vui lòng chờ Admin Thầy Thành xác nhận duyệt.'
          : '✅ Đã lưu đơn đăng ký ôn thi HSG! Vui lòng chờ Admin xác nhận và duyệt để vào ôn luyện.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setAdminErr('');
    if (
      systemMaintenanceService.verifyAdminCredentials(adminUser, adminPass) ||
      systemMaintenanceService.verifyAdminPassword(adminPass)
    ) {
      setShowQuickAdminModal(false);
      setAdminPass('');
      onAdminUnlocked?.();
    } else {
      setAdminErr('Tên đăng nhập hoặc mật khẩu Admin chưa đúng!');
    }
  };

  const handleAdminInstantApproveCurrent = async () => {
    if (!registration) return;
    await hsgRegistrationService.reviewRegistration(
      registration.id,
      'APPROVED',
      'Admin Thầy Đinh Thành',
      'Admin xác nhận duyệt trực tiếp'
    );
    const refreshed = hsgRegistrationService.getMyRegistration(currentStudent);
    setRegistration(refreshed);
  };

  // 1. NẾU LÀ ADMIN HOẶC ĐÃ ĐƯỢC ADMIN DUYỆT -> MỞ KHÓA TOÀN BỘ PHÂN HỆ HSG
  if (adminActive || (registration?.status === 'APPROVED' && Boolean(currentStudent || registration.studentId))) {
    return (
      <div className="space-y-3">
        {adminActive ? (
          <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-amber-400/50 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-md">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
              <Crown className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                <strong>Chế độ Admin:</strong> Đang mở toàn quyền xem &amp; quản trị Kho Ôn Thi HSG.
                {pendingAdminCount > 0 ? (
                  <span className="ml-2 px-2 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-black animate-pulse">
                    {pendingAdminCount} đơn đang chờ duyệt
                  </span>
                ) : (
                  <span className="ml-2 text-emerald-300 text-xs">(Chưa có đơn chờ duyệt)</span>
                )}
              </span>
            </div>
            {onOpenAdminPortal && (
              <button
                type="button"
                onClick={onOpenAdminPortal}
                className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs cursor-pointer shrink-0"
              >
                🏆 Vào Trang Duyệt Đơn HSG
              </button>
            )}
          </div>
        ) : (
          <div className="p-3 sm:p-3.5 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/60 dark:to-teal-950/60 border border-emerald-300 dark:border-emerald-700 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900 dark:text-emerald-200">
            <div className="flex items-center gap-2 font-bold">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                ✅ Đã được Admin xác nhận duyệt vào Đội tuyển Ôn thi HSG (Khối {registration?.grade}) •{' '}
                <strong>{registration?.fullName}</strong>
                {registration?.studentCode ? ` (${registration.studentCode})` : ''}
              </span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-black text-[11px]">
              ĐÃ KÍCH HOẠT HSG
            </span>
          </div>
        )}

        {children}
      </div>
    );
  }

  // 2. CHƯA ĐƯỢC DUYỆT -> HIỂN THỊ CỔNG ĐĂNG KÝ & CHỜ ADMIN XÁC NHẬN DUYỆT
  const showPendingCard = registration?.status === 'PENDING' && !isEditingRejected;
  const showRejectedCard = registration?.status === 'REJECTED' && !isEditingRejected;

  return (
    <div className="max-w-4xl mx-auto space-y-5 animate-in fade-in duration-200">
      {/* BANNER GIỚI THIỆU & QUY TRÌNH 3 BƯỚC */}
      <div className="rounded-3xl p-5 sm:p-7 bg-gradient-to-br from-[#0F2A54] via-[#153B75] to-[#1B4A91] text-white border border-sky-400/40 shadow-2xl relative overflow-hidden">
        <div className="absolute -top-12 -right-12 w-60 h-60 bg-sky-400/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-400/20 border border-sky-300/40 text-sky-200 text-xs font-black uppercase">
              <Lock className="w-3.5 h-3.5" />
              <span>Lộ Trình Bồi Dưỡng Học Sinh Giỏi (Lớp 6 - 9)</span>
            </span>
            <button
              type="button"
              onClick={() => setShowQuickAdminModal(true)}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/25 flex items-center gap-1.5 cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5 text-amber-300" />
              <span>Admin Xác Nhận / Mở Khóa</span>
            </button>
          </div>

          <div>
            <h2 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
              <span>🏆 Đăng Ký Tham Gia Bồi Dưỡng HSG Tiếng Anh</span>
            </h2>
            <p className="text-xs sm:text-sm text-blue-100 mt-1.5 leading-relaxed">
              <strong>Các em học sinh thân mến!</strong> Để đảm bảo chất lượng bồi dưỡng chuyên sâu (gồm{' '}
              <strong>30+ chuyên đề ngữ pháp nâng cao</strong>, <strong>2.000+ câu trắc nghiệm</strong>,{' '}
              <strong>493 câu Word Form</strong> và <strong>bộ đề thi HSG các cấp</strong>), các em vui lòng{' '}
              <strong className="text-sky-200">gửi đơn đăng ký</strong> và chờ{' '}
              <strong className="text-white">Admin Thầy Đinh Thành xác nhận &amp; duyệt</strong> trước khi vào học.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-xs">
            <div className={`p-3 rounded-2xl border ${!registration ? 'bg-blue-500/30 border-sky-300 text-white' : 'bg-sky-500/25 border-sky-300/50 text-white'}`}>
              <div className="font-black flex items-center gap-1.5">
                <span>1️⃣ Bước 1: Đăng Ký</span>
                {registration && <CheckCircle2 className="w-3.5 h-3.5 text-sky-200" />}
              </div>
              <div className="text-[11px] text-blue-100 mt-0.5">Điền thông tin khối lớp &amp; gửi đơn tham gia</div>
            </div>
            <div className={`p-3 rounded-2xl border ${registration?.status === 'PENDING' ? 'bg-blue-500/30 border-sky-300 text-white' : 'bg-white/10 border-white/20 text-blue-100'}`}>
              <div className="font-black flex items-center gap-1.5">
                <span>2️⃣ Bước 2: Admin Duyệt</span>
                {registration?.status === 'PENDING' && <Clock className="w-3.5 h-3.5 text-sky-200 animate-pulse" />}
              </div>
              <div className="text-[11px] opacity-95 mt-0.5">Admin kiểm tra, xác nhận &amp; kích hoạt quyền học</div>
            </div>
            <div className="p-3 rounded-2xl border bg-white/10 border-white/20 text-blue-100">
              <div className="font-black flex items-center gap-1.5">
                <span>3️⃣ Bước 3: Vào Ôn Luyện</span>
              </div>
              <div className="text-[11px] opacity-95 mt-0.5">Mở khóa toàn bộ đề thi, lý thuyết &amp; kho Word</div>
            </div>
          </div>
        </div>
      </div>

      {submitFeedback && (
        <div className="p-4 rounded-2xl bg-[#13386E] border-2 border-sky-400 text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm">
          <CheckCircle2 className="w-5 h-5 text-sky-300 shrink-0" />
          <span>{submitFeedback}</span>
        </div>
      )}

      {/* TRẠNG THÁI CHỜ DUYỆT */}
      {showPendingCard && registration && (
        <div className="bg-[#102C56] rounded-3xl border-2 border-sky-400/60 p-5 sm:p-6 shadow-xl space-y-4 text-white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-blue-400/30">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/30 border border-sky-400/40 text-sky-200 flex items-center justify-center shrink-0">
                <Clock className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <span className="px-2.5 py-0.5 rounded-full bg-sky-400 text-slate-950 font-black text-[11px] uppercase">
                  ⏳ ĐANG CHỜ ADMIN XÁC NHẬN &amp; DUYỆT
                </span>
                <h3 className="text-lg font-black text-white mt-1">
                  Đơn đăng ký bồi dưỡng HSG của em đã được ghi nhận!
                </h3>
              </div>
            </div>
            <span className="text-xs font-mono font-bold px-3 py-1 rounded-xl bg-[#0B1F40] border border-blue-400/35 text-sky-200 self-start">
              Mã đơn: {registration.id}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[#0B1F40] p-4 rounded-2xl border border-blue-400/30 text-blue-100">
            <div>
              <span className="text-blue-200/80">Học sinh:</span>{' '}
              <strong className="text-white">{registration.fullName}</strong>
            </div>
            <div>
              <span className="text-blue-200/80">Khối / Lớp:</span>{' '}
              <strong className="text-sky-300">Khối {registration.grade} ({registration.className})</strong>
            </div>
            {registration.studentCode && (
              <div>
                <span className="text-blue-200/80">Mã học viên:</span>{' '}
                <strong className="font-mono text-sky-200">{registration.studentCode}</strong>
              </div>
            )}
            <div>
              <span className="text-blue-200/80">Thời gian gửi:</span>{' '}
              <strong className="text-white">
                {new Date(registration.createdAt).toLocaleString('vi-VN')}
              </strong>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#15386B] border border-sky-400/40 text-xs text-blue-50 leading-relaxed">
            💡 <strong>Hướng dẫn:</strong> Ngay sau khi Admin Thầy Thành bấm <strong>Xác Nhận &amp; Duyệt</strong> trên trang quản trị, hệ thống sẽ tự động mở khóa khu vực bồi dưỡng HSG cho em (hoặc em bấm nút <strong>Kiểm Tra Trạng Thái Duyệt</strong> bên dưới). Em cũng có thể nhắn Zalo trực tiếp cho Thầy để được duyệt nhanh nhé!
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isCheckingCloud}
              onClick={() => syncStatus(false)}
              className="px-4 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-black text-xs sm:text-sm shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${isCheckingCloud ? 'animate-spin' : ''}`} />
              <span>{isCheckingCloud ? 'Đang kiểm tra...' : '🔄 Kiểm Tra Trạng Thái Duyệt Ngay'}</span>
            </button>

            <a
              href={BRAND.zaloUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-[#18427F] hover:bg-[#1E5099] text-white border border-sky-400/40 font-black text-xs sm:text-sm shadow-md flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>💬 Nhắn Zalo Thầy Thành ({BRAND.phone})</span>
            </a>

            <button
              type="button"
              onClick={() => setIsEditingRejected(true)}
              className="px-3.5 py-2.5 rounded-xl bg-[#0B1F40] hover:bg-[#143568] text-blue-100 border border-blue-400/30 font-bold text-xs cursor-pointer"
            >
              ✏️ Sửa thông tin đơn
            </button>
          </div>
        </div>
      )}

      {/* TRẠNG THÁI BỊ TỪ CHỐI */}
      {showRejectedCard && registration && (
        <div className="bg-[#102C56] rounded-3xl border-2 border-rose-400/70 p-5 sm:p-6 shadow-xl space-y-4 text-white">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-500/20 text-rose-300 border border-rose-400/40 flex items-center justify-center shrink-0">
              <XCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-rose-200">
                Đơn đăng ký bồi dưỡng HSG chưa được duyệt
              </h3>
              <p className="text-xs text-blue-100">
                {registration.reviewNote || 'Vui lòng kiểm tra lại thông tin lớp/họ tên hoặc liên hệ Thầy Đinh Thành (Zalo: 0915.213717) để được hỗ trợ.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsEditingRejected(true)}
              className="px-4 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-black text-xs sm:text-sm cursor-pointer"
            >
              📝 Đăng Ký Lại Để Admin Duyệt
            </button>
            <a
              href={BRAND.zaloUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-[#18427F] hover:bg-[#1E5099] text-white border border-sky-400/40 font-black text-xs sm:text-sm flex items-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Liên hệ Zalo: {BRAND.phone}</span>
            </a>
          </div>
        </div>
      )}

      {/* FORM ĐĂNG KÝ MỚI HOẶC SỬA ĐƠN */}
      {(!registration || isEditingRejected) && (
        <form
          onSubmit={handleSubmitRegistration}
          className="bg-[#102C56] rounded-3xl border border-blue-400/45 p-5 sm:p-6 shadow-xl space-y-4 text-white"
        >
          <div className="flex items-center justify-between border-b border-blue-400/25 pb-3">
            <div>
              <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-sky-300" />
                <span>Phiếu Đăng Ký Bồi Dưỡng Học Sinh Giỏi (6 - 9)</span>
              </h3>
              <p className="text-xs text-blue-100 mt-0.5">
                Hoàn toàn miễn phí dành cho học sinh • Sau khi gửi đơn, Admin sẽ xác nhận và duyệt cho em vào học.
              </p>
            </div>
            {isEditingRejected && (
              <button
                type="button"
                onClick={() => setIsEditingRejected(false)}
                className="text-xs font-bold text-blue-200 hover:text-white cursor-pointer"
              >
                Hủy sửa
              </button>
            )}
          </div>

          {formError && (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-400 text-rose-100 text-xs font-bold">
              ⚠️ {formError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-black text-white mb-1.5">
                1. Chọn Khối Lớp Bồi Dưỡng HSG (*):
              </label>
              <div className="grid grid-cols-4 gap-2">
                {[6, 7, 8, 9].map(g => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setGrade(g);
                      if (!currentStudent?.className || /^Khối\s*\d$/i.test(className) || /^\d[A-Z]\d$/i.test(className)) {
                        setClassName(`${g}A1`);
                      }
                    }}
                    className={`py-2.5 rounded-xl text-xs font-black border transition cursor-pointer ${
                      grade === g
                        ? 'bg-blue-500 text-white border-sky-300 shadow-sm'
                        : 'bg-[#0B1F40] text-blue-100 border-blue-400/35 hover:bg-[#15386B]'
                    }`}
                  >
                    Lớp {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-black text-white mb-1.5">
                2. Họ và Tên Học Sinh (Đúng theo danh sách lớp) (*):
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                placeholder="VD: Nguyễn Minh Anh"
                className="w-full px-3.5 py-2.5 rounded-xl border border-blue-400/40 bg-[#0B1F40] text-white placeholder:text-blue-200/60 text-xs sm:text-sm font-bold outline-hidden focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div>
              <label className="block text-xs font-black text-white mb-1.5">
                3. Lớp Học (*):
              </label>
              <input
                type="text"
                required
                value={className}
                onChange={e => setClassName(e.target.value)}
                placeholder="VD: 8A1, 9A2..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-blue-400/40 bg-[#0B1F40] text-white placeholder:text-blue-200/60 text-xs sm:text-sm font-bold outline-hidden focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div>
              <label className="block text-xs font-black text-white mb-1.5">
                4. Trường THCS:
              </label>
              <input
                type="text"
                value={schoolName}
                onChange={e => setSchoolName(e.target.value)}
                placeholder="VD: THCS Đồng Yên"
                className="w-full px-3.5 py-2.5 rounded-xl border border-blue-400/40 bg-[#0B1F40] text-white placeholder:text-blue-200/60 text-xs sm:text-sm font-semibold outline-hidden focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div>
              <label className="block text-xs font-black text-white mb-1.5">
                5. SĐT / Zalo Phụ Huynh hoặc HS (để Admin xác nhận):
              </label>
              <input
                type="text"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="VD: 0912xxxxxx (khuyến khích để duyệt nhanh)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-blue-400/40 bg-[#0B1F40] text-white placeholder:text-blue-200/60 text-xs sm:text-sm font-mono outline-hidden focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div>
              <label className="block text-xs font-black text-white mb-1.5">
                6. Mục tiêu / Lời nhắn gửi Thầy Thành:
              </label>
              <input
                type="text"
                value={goalNote}
                onChange={e => setGoalNote(e.target.value)}
                placeholder="VD: Em xin đăng ký bồi dưỡng HSG Tiếng Anh cấp trường/huyện"
                className="w-full px-3.5 py-2.5 rounded-xl border border-blue-400/40 bg-[#0B1F40] text-white placeholder:text-blue-200/60 text-xs sm:text-sm outline-hidden focus:ring-2 focus:ring-sky-400"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <div className="text-[11px] text-blue-100">
              Cần hỗ trợ duyệt nhanh? Liên hệ Admin Thầy Thành qua Zalo: <strong className="text-white">{BRAND.phone}</strong>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-blue-500 via-blue-600 to-sky-500 hover:from-blue-400 hover:to-sky-400 text-white font-black text-xs sm:text-sm shadow-lg border border-sky-300/40 transition cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isSubmitting ? 'Đang gửi đơn...' : '📝 Gửi Đơn Đăng Ký & Chờ Admin Duyệt'}</span>
            </button>
          </div>
        </form>
      )}

      {/* MODAL ADMIN XÁC NHẬN NHANH */}
      {showQuickAdminModal && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-500" />
                <span>Admin Xác Nhận &amp; Mở Khóa HSG</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowQuickAdminModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {registration && registration.status === 'PENDING' && adminActive ? (
              <button
                type="button"
                onClick={handleAdminInstantApproveCurrent}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs cursor-pointer"
              >
                ✅ Duyệt Đơn Hiện Tại Ngay
              </button>
            ) : (
              <form onSubmit={handleQuickAdminLogin} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Tên đăng nhập Admin:
                  </label>
                  <input
                    type="text"
                    required
                    value={adminUser}
                    onChange={e => setAdminUser(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Mật khẩu Admin:
                  </label>
                  <input
                    type="password"
                    required
                    value={adminPass}
                    onChange={e => {
                      setAdminPass(e.target.value);
                      setAdminErr('');
                    }}
                    placeholder="Nhập mật khẩu Admin..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                    autoFocus
                  />
                </div>
                {adminErr && <p className="text-rose-600 font-bold">{adminErr}</p>}
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black cursor-pointer"
                >
                  Đăng Nhập Admin &amp; Mở Khóa
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
