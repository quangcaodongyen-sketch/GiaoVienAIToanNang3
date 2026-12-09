import React, { useState, useEffect } from 'react';
import {
  X,
  UserCheck,
  GraduationCap,
  Search,
  Crown,
  Copy,
  Check,
  Send,
  MessageCircle,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Laptop,
  Phone,
  Building2,
  User,
  Key,
  ArrowRight,
  Lock,
  Sparkles,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { BRAND } from '../config/brand';
import { REGISTERABLE_APPS } from './TrialRegisterModal';
import { activityTrackingService, RegistrationRequest } from '../services/activityTrackingService';
import { cloudSyncService } from '../services/cloudSyncService';
import { licenseService, LicenseRecord } from '../services/licenseService';
import { systemMaintenanceService } from '../services/systemMaintenanceService';

export type AuthHubTab = 'teacher' | 'student' | 'lookup' | 'admin';

interface AuthHubModalProps {
  isOpen: boolean;
  initialTab?: AuthHubTab;
  onClose: () => void;
  onOpenStudentPortal: (tab?: 'vocab' | 'hsg') => void;
  onAdminLoginSuccess: () => void;
}

export const AuthHubModal: React.FC<AuthHubModalProps> = ({
  isOpen,
  initialTab = 'teacher',
  onClose,
  onOpenStudentPortal,
  onAdminLoginSuccess
}) => {
  const [activeTab, setActiveTab] = useState<AuthHubTab>(initialTab);

  // Teacher registration state
  const [machineId, setMachineId] = useState('');
  const [fullName, setFullName] = useState('');
  const [schoolUnit, setSchoolUnit] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [selectedAppId, setSelectedAppId] = useState(REGISTERABLE_APPS[0].id);
  const [selectedPackage, setSelectedPackage] = useState<'1YEAR' | '2YEAR' | '3YEAR'>('2YEAR');
  const [isCopied, setIsCopied] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [teacherError, setTeacherError] = useState('');
  const [submittedReg, setSubmittedReg] = useState<RegistrationRequest | null>(null);

  // License lookup state
  const [lookupQuery, setLookupQuery] = useState('');
  const [isSearchingLookup, setIsSearchingLookup] = useState(false);
  const [lookupSearched, setLookupSearched] = useState(false);
  const [matchedRegs, setMatchedRegs] = useState<RegistrationRequest[]>([]);
  const [matchedLicenses, setMatchedLicenses] = useState<LicenseRecord[]>([]);

  // Admin login state
  const [adminUser, setAdminUser] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [adminError, setAdminError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      const mid = activityTrackingService.getOrCreateMachineId();
      setMachineId(mid);
      setLookupQuery(mid);
      const profile = activityTrackingService.getCurrentProfile();
      if (profile.fullName) setFullName(profile.fullName);
      if (profile.schoolUnit) setSchoolUnit(profile.schoolUnit);
      if (profile.phoneNumber) setPhoneNumber(profile.phoneNumber);
      setTeacherError('');
      setSubmittedReg(null);
      setAdminError('');
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const selectedAppName =
    REGISTERABLE_APPS.find((a) => a.id === selectedAppId)?.name || REGISTERABLE_APPS[0].name;

  const getPackageLabel = (pkg: '1YEAR' | '2YEAR' | '3YEAR' | string) => {
    if (pkg === '3YEAR') return 'Gói VIP Trọn Đời / 3 Năm (Khuyên Dùng)';
    if (pkg === '2YEAR') return 'Gói Bản Quyền 2 Năm';
    if (pkg === '1YEAR') return 'Gói Bản Quyền 1 Năm';
    return 'Dùng Thử (5 Lượt)';
  };

  const handleCopyMachineId = () => {
    navigator.clipboard.writeText(machineId);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleTeacherSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setTeacherError('Vui lòng nhập Họ và tên Thầy/Cô.');
      return;
    }
    if (!phoneNumber.trim() || phoneNumber.replace(/[^0-9]/g, '').length < 9) {
      setTeacherError('Vui lòng nhập Số điện thoại / Zalo hợp lệ (tối thiểu 9 số).');
      return;
    }

    setTeacherError('');
    setIsSubmitting(true);
    try {
      activityTrackingService.registerTrial({
        fullName: fullName.trim(),
        schoolUnit: schoolUnit.trim() || 'Trường học',
        phoneNumber: phoneNumber.trim(),
        appId: selectedAppId,
        appName: selectedAppName
      });

      const reg = activityTrackingService.submitRegistration({
        machineId,
        fullName: fullName.trim(),
        schoolUnit: schoolUnit.trim() || 'Trường học',
        phoneNumber: phoneNumber.trim(),
        appId: selectedAppId,
        appName: selectedAppName,
        packageType: selectedPackage
      });

      await cloudSyncService.submitRegistrationToCloud({
        machineId,
        fullName: fullName.trim(),
        schoolUnit: schoolUnit.trim() || 'Trường học',
        phoneNumber: phoneNumber.trim(),
        appId: selectedAppId,
        appName: selectedAppName,
        packageType: selectedPackage
      });

      setSubmittedReg(reg);
    } catch {
      setTeacherError('Có lỗi khi gửi yêu cầu. Thầy/Cô vui lòng thử lại hoặc nhắn Zalo trực tiếp.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLookupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = lookupQuery.trim().toUpperCase();
    if (!q) return;
    const digitsOnly = q.replace(/[^0-9]/g, '');

    setIsSearchingLookup(true);
    setLookupSearched(false);
    try {
      const localRegs = activityTrackingService.getAllRegistrations();
      let cloudRegs: RegistrationRequest[] = [];
      try {
        cloudRegs = await cloudSyncService.fetchRegistrationsFromCloud();
      } catch {
        // Fallback to local regs
      }
      const allRegsMap = new Map<string, RegistrationRequest>();
      [...localRegs, ...cloudRegs].forEach((r) => {
        const key = `${r.machineId}_${r.appId}_${r.createdAt}`;
        if (!allRegsMap.has(key)) allRegsMap.set(key, r);
      });

      const matchedR = Array.from(allRegsMap.values()).filter((r) => {
        const midMatch = r.machineId?.toUpperCase().includes(q);
        const phoneClean = (r.phoneNumber || '').replace(/[^0-9]/g, '');
        const phoneMatch = digitsOnly.length >= 6 && phoneClean.includes(digitsOnly);
        return midMatch || phoneMatch;
      });

      const allLicenses = await licenseService.getLicenses();
      const matchedL = allLicenses.filter((l) => {
        const midMatch = l.machine_id?.toUpperCase().includes(q);
        const phoneClean = (l.phone_zalo || l.phone_number || '').replace(/[^0-9]/g, '');
        const phoneMatch = digitsOnly.length >= 6 && phoneClean.includes(digitsOnly);
        return midMatch || phoneMatch;
      });

      setMatchedRegs(matchedR);
      setMatchedLicenses(matchedL);
      setLookupSearched(true);
    } finally {
      setIsSearchingLookup(false);
    }
  };

  const handleAdminSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      systemMaintenanceService.verifyAdminCredentials(adminUser, adminPass) ||
      systemMaintenanceService.verifyAdminPassword(adminPass)
    ) {
      sessionStorage.setItem('gvai_admin_logged_in', 'true');
      systemMaintenanceService.saveAdminSession();
      setAdminError('');
      onAdminLoginSuccess();
      onClose();
    } else {
      setAdminError('Tên đăng nhập hoặc mật khẩu Quản trị chưa chính xác!');
    }
  };

  const zaloHref = `${BRAND.zaloUrl}?text=${encodeURIComponent(
    `Kính gửi Admin Thầy Thành,\n` +
      `Tôi đăng ký bản quyền phần mềm:\n` +
      `• Giáo viên: ${fullName || 'Chưa nhập'}\n` +
      `• Đơn vị: ${schoolUnit || 'Chưa nhập'}\n` +
      `• SĐT/Zalo: ${phoneNumber || 'Chưa nhập'}\n` +
      `• Mã máy: ${machineId}\n` +
      `• Ứng dụng: ${selectedAppName}\n` +
      `• Gói: ${getPackageLabel(selectedPackage)}\n` +
      `Kính nhờ Thầy tư vấn báo giá ưu đãi sư phạm & kích hoạt giúp!`
  )}`;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-emerald-200 overflow-hidden flex flex-col max-h-[92vh] text-slate-900">
        {/* Header Xanh Rừng Thương Hiệu */}
        <div className="bg-gradient-to-r from-[#166534] via-[#15803d] to-[#16a34a] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/20 border border-white/35 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-black text-base sm:text-lg leading-tight">
                Tài Khoản &amp; Tra Cứu Bản Quyền
              </h3>
              <p className="text-[11px] sm:text-xs text-emerald-50 font-medium">
                Đăng ký Giáo viên • Đăng nhập Học sinh • Tra cứu trạng thái kích hoạt
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs Chọn Nhanh Khoa Học */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-2.5 bg-slate-50 border-b border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('teacher')}
            className={`px-3 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'teacher'
                ? 'bg-[#15803d] text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-emerald-50 border border-slate-200'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Giáo Viên</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('student')}
            className={`px-3 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'student'
                ? 'bg-[#15803d] text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-emerald-50 border border-slate-200'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Học Sinh</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('lookup')}
            className={`px-3 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'lookup'
                ? 'bg-[#15803d] text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-emerald-50 border border-slate-200'
            }`}
          >
            <Search className="w-3.5 h-3.5" />
            <span>Tra Cứu Key</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('admin')}
            className={`px-3 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === 'admin'
                ? 'bg-[#ee7420] text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-orange-50 border border-slate-200'
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            <span>Admin</span>
          </button>
        </div>

        {/* Nội dung từng tab */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* TAB 1: GIÁO VIÊN ĐĂNG KÝ / KÍCH HOẠT */}
          {activeTab === 'teacher' && (
            <>
              {submittedReg ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-[#15803d] shrink-0 mt-0.5" />
                    <div className="space-y-1 text-xs sm:text-sm">
                      <p className="font-black text-emerald-900 text-base">
                        Đã ghi nhận đăng ký thành công!
                      </p>
                      <p className="text-slate-700 leading-relaxed">
                        Hồ sơ của Thầy/Cô <strong>{submittedReg.fullName}</strong> đã được đồng bộ lên hệ thống Cloud. Liên hệ Admin Thầy Thành để kích hoạt bản quyền Pro &amp; nhận báo giá ưu đãi sư phạm qua Zalo: <strong>{BRAND.phone}</strong>.
                      </p>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Mã máy tính:</span>
                      <code className="font-mono font-bold text-[#166534]">{submittedReg.machineId}</code>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Ứng dụng chọn:</span>
                      <span className="font-bold text-slate-900 text-right">{submittedReg.appName}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Gói đề xuất:</span>
                      <span className="font-bold text-[#ee7420]">{getPackageLabel(submittedReg.packageType)}</span>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <a
                      href={zaloHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 py-3 px-4 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Nhắn Zalo Kích Hoạt Ngay ({BRAND.phone})</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setSubmittedReg(null)}
                      className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs sm:text-sm cursor-pointer"
                    >
                      Đăng ký app khác
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleTeacherSubmit} className="space-y-3.5">
                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Laptop className="w-4 h-4 text-[#15803d] shrink-0" />
                      <div className="text-xs truncate">
                        <span className="text-slate-600 font-medium">Mã máy của Thầy/Cô: </span>
                        <code className="font-mono font-black text-[#166534]">{machineId}</code>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyMachineId}
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? 'Đã chép' : 'Sao chép'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Họ và tên Giáo viên <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Ví dụ: Nguyễn Văn An"
                          className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#15803d]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Số điện thoại / Zalo <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="tel"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          placeholder="09xx.xxx.xxx"
                          className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#15803d]"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Trường / Đơn vị công tác
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={schoolUnit}
                        onChange={(e) => setSchoolUnit(e.target.value)}
                        placeholder="Ví dụ: Trường THCS Đồng Yên..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#15803d]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Chọn Phần mềm / Ứng dụng đăng ký độc lập
                    </label>
                    <select
                      value={selectedAppId}
                      onChange={(e) => setSelectedAppId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#15803d]"
                    >
                      {REGISTERABLE_APPS.map((app) => (
                        <option key={app.id} value={app.id}>
                          [{app.category}] {app.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Chọn Gói Bản Quyền (Báo giá ưu đãi sư phạm qua Zalo)
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {[
                        { id: '1YEAR' as const, label: 'Gói Bản Quyền 1 Năm', sub: '12 tháng sử dụng' },
                        { id: '2YEAR' as const, label: 'Gói Bản Quyền 2 Năm', sub: '24 tháng đồng hành' },
                        { id: '3YEAR' as const, label: 'Gói VIP Trọn Đời', sub: 'Khuyên dùng • Cập nhật mới' }
                      ].map((pkg) => (
                        <button
                          key={pkg.id}
                          type="button"
                          onClick={() => setSelectedPackage(pkg.id)}
                          className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                            selectedPackage === pkg.id
                              ? 'border-[#15803d] bg-emerald-50 ring-2 ring-[#15803d]/30'
                              : 'border-slate-200 bg-white hover:border-emerald-300'
                          }`}
                        >
                          <div className="text-xs font-black text-slate-900">{pkg.label}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{pkg.sub}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {teacherError && (
                    <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{teacherError}</span>
                    </div>
                  )}

                  <div className="pt-1 flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 py-3 px-4 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:opacity-60"
                    >
                      <Send className="w-4 h-4" />
                      <span>{isSubmitting ? 'Đang gửi thông tin...' : 'Gửi Đăng Ký Dùng Thử / Bản Quyền'}</span>
                    </button>
                    <a
                      href={zaloHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-3 px-4 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#ee7420] border border-orange-200 font-black text-xs sm:text-sm flex items-center justify-center gap-1.5"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Zalo: {BRAND.phone}</span>
                    </a>
                  </div>

                  <p className="text-[11px] text-slate-500 text-center">
                    Liên hệ Admin Thầy Thành để kích hoạt bản quyền Pro &amp; nhận báo giá ưu đãi sư phạm qua Zalo: <strong>{BRAND.phone}</strong>. Công cụ hỗ trợ, tham khảo dành cho giáo viên.
                  </p>
                </form>
              )}
            </>
          )}

          {/* TAB 2: HỌC SINH ĐĂNG NHẬP / ĐĂNG KÝ */}
          {activeTab === 'student' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                <div className="flex items-center gap-2 text-[#166534] font-black text-sm mb-1">
                  <Sparkles className="w-4 h-4" />
                  <span>Các em học sinh thân mến !</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  Góc Học Tập trên <strong>dekiemtraso.com</strong> hoàn toàn <strong>Miễn Phí 100%</strong>. Các em có thể đăng nhập hoặc tạo tài khoản học sinh để lưu điểm thưởng, luyện từ vựng 3D, làm đề kiểm tra online và tham gia bảng vàng thi đua.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-[#15803d] transition flex flex-col justify-between gap-3">
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-[#166534] mb-2">
                      MIỄN PHÍ 100%
                    </span>
                    <h4 className="font-black text-slate-900 text-sm sm:text-base">
                      Ôn Luyện Phổ Thông (Lớp 6–9)
                    </h4>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      Flashcard 3D phát âm chuẩn, bài tập SGK, đề cương ôn tập &amp; thi thử trắc nghiệm trực tuyến.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenStudentPortal('vocab');
                      onClose();
                    }}
                    className="w-full py-2.5 px-3 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <GraduationCap className="w-4 h-4" />
                    <span>Vào Đăng Nhập / Học Ngay</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="p-4 rounded-2xl border border-orange-200 bg-orange-50/40 hover:border-[#ee7420] transition flex flex-col justify-between gap-3">
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black bg-orange-100 text-[#ee7420] mb-2">
                      ĐỘI TUYỂN CHUYÊN SÂU
                    </span>
                    <h4 className="font-black text-slate-900 text-sm sm:text-base">
                      Ôn Thi Học Sinh Giỏi (HSG 6–9)
                    </h4>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      Chuyên đề nâng cao, đề luyện HSG các cấp và bảng theo dõi tiến độ do Thầy Thành trực tiếp duyệt.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenStudentPortal('hsg');
                      onClose();
                    }}
                    className="w-full py-2.5 px-3 rounded-xl bg-[#ee7420] hover:bg-[#d96210] text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>🏆 Đăng Ký / Vào Ôn Thi HSG</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: TRA CỨU BẢN QUYỀN & TRẠNG THÁI KÍCH HOẠT */}
          {activeTab === 'lookup' && (
            <div className="space-y-4">
              <form onSubmit={handleLookupSubmit} className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={lookupQuery}
                    onChange={(e) => setLookupQuery(e.target.value)}
                    placeholder="Nhập Mã máy (DVT-...) hoặc Số điện thoại đăng ký..."
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#15803d]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSearchingLookup}
                  className="px-5 py-2.5 rounded-xl bg-[#15803d] hover:bg-[#166534] text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
                >
                  {isSearchingLookup ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Key className="w-4 h-4" />
                  )}
                  <span>{isSearchingLookup ? 'Đang tra cứu...' : 'Tra Cứu Ngay'}</span>
                </button>
              </form>

              <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-2">
                <span>Mã máy hiện tại của trình duyệt:</span>
                <button
                  type="button"
                  onClick={() => setLookupQuery(machineId)}
                  className="font-mono font-bold text-[#166534] hover:underline cursor-pointer"
                >
                  {machineId}
                </button>
              </div>

              {lookupSearched && (
                <div className="space-y-3">
                  {matchedLicenses.length === 0 && matchedRegs.length === 0 ? (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
                      <Clock className="w-8 h-8 text-slate-400 mx-auto" />
                      <p className="text-xs sm:text-sm font-bold text-slate-800">
                        Chưa tìm thấy hồ sơ kích hoạt khớp với "{lookupQuery}".
                      </p>
                      <p className="text-xs text-slate-500">
                        Nếu Thầy/Cô vừa cài phần mềm Desktop (.exe) và có mã máy dạng <code>DVT-XXXX-...</code>, hãy gửi qua Zalo <strong>{BRAND.phone}</strong> hoặc đăng ký ở tab Giáo Viên.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                      {matchedLicenses.map((lic, idx) => (
                        <div
                          key={`lic-${idx}`}
                          className="p-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/60 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-black text-slate-900">
                              {lic.teacher_name || 'Giáo viên'} • {lic.school_unit || ''}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                lic.status === 'ACTIVE'
                                  ? 'bg-[#15803d] text-white'
                                  : lic.status === 'PENDING'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-red-100 text-red-700'
                              }`}
                            >
                              {lic.status === 'ACTIVE'
                                ? 'ĐÃ KÍCH HOẠT PRO'
                                : lic.status === 'PENDING'
                                ? 'CHỜ DUYỆT'
                                : lic.status}
                            </span>
                          </div>
                          <div className="text-slate-600">
                            Mã máy: <code className="font-mono font-bold text-[#166534]">{lic.machine_id}</code> • Gói: <strong>{lic.package_type}</strong>
                          </div>
                        </div>
                      ))}

                      {matchedRegs.map((reg, idx) => (
                        <div
                          key={`reg-${idx}`}
                          className="p-3.5 rounded-2xl border border-slate-200 bg-white text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-black text-slate-900">{reg.appName}</span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                reg.status === 'APPROVED'
                                  ? 'bg-[#15803d] text-white'
                                  : reg.status === 'PENDING'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-red-100 text-red-700'
                              }`}
                            >
                              {reg.status === 'APPROVED'
                                ? 'ĐÃ DUYỆT'
                                : reg.status === 'PENDING'
                                ? 'ĐANG CHỜ DUYỆT'
                                : 'TỪ CHỐI'}
                            </span>
                          </div>
                          <div className="text-slate-600">
                            {reg.fullName} ({reg.schoolUnit}) • Mã máy: <code className="font-mono font-bold">{reg.machineId}</code>
                          </div>
                          {reg.licenseKey && (
                            <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 font-mono text-[11px] text-[#166534] break-all">
                              Key kích hoạt: <strong>{reg.licenseKey}</strong>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: ĐĂNG NHẬP QUẢN TRỊ ADMIN */}
          {activeTab === 'admin' && (
            <form onSubmit={handleAdminSubmit} autoComplete="off" className="space-y-3.5 max-w-md mx-auto py-2">
              <div className="text-center space-y-1">
                <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-200 text-[#ee7420] mx-auto flex items-center justify-center">
                  <Crown className="w-6 h-6" />
                </div>
                <h4 className="font-black text-slate-900 text-base">
                  Đăng Nhập Quản Trị Hệ Thống
                </h4>
                <p className="text-xs text-slate-500">
                  Dành riêng cho Tác giả Đinh Thành duyệt đơn bản quyền, cấp key và quản lý bảng điểm học sinh.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Tên đăng nhập (tuỳ chọn)
                </label>
                <input
                  type="text"
                  name="gvai_adm_alias"
                  autoComplete="off"
                  value={adminUser}
                  onChange={(e) => setAdminUser(e.target.value)}
                  placeholder="admin"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#ee7420]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mật khẩu Quản trị <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    name="gvai_adm_key"
                    autoComplete="new-password"
                    value={adminPass}
                    onChange={(e) => setAdminPass(e.target.value)}
                    placeholder="Nhập mật khẩu Admin..."
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#ee7420]"
                  />
                </div>
              </div>

              {adminError && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                  {adminError}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl bg-[#ee7420] hover:bg-[#d96210] text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                <Crown className="w-4 h-4" />
                <span>Đăng Nhập Bảng Quản Trị</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
