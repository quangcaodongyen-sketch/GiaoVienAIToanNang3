import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  XCircle,
  Lock,
  Phone,
  GraduationCap
} from 'lucide-react';
import { hsgRegistrationService, HsgRegistrationRecord, HsgRegistrationStatus } from '../services/hsgRegistrationService';

export interface AdminHsgApprovalPanelProps {
  reviewerName?: string;
  onCountsChanged?: (pendingCount: number) => void;
}

export const AdminHsgApprovalPanel: React.FC<AdminHsgApprovalPanelProps> = ({
  reviewerName = 'Admin Thầy Đinh Thành',
  onCountsChanged
}) => {
  const [registrations, setRegistrations] = useState<HsgRegistrationRecord[]>(() =>
    hsgRegistrationService.getLocalRegistrations()
  );
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<'ALL' | HsgRegistrationStatus>('ALL');
  const [gradeFilter, setGradeFilter] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const syncFromCloud = async () => {
    setIsLoading(true);
    try {
      const list = await hsgRegistrationService.fetchAllForAdmin();
      setRegistrations(list);
      onCountsChanged?.(list.filter(r => r.status === 'PENDING').length);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    syncFromCloud();
    const onUpdated = () => {
      const local = hsgRegistrationService.getLocalRegistrations();
      setRegistrations(local);
      onCountsChanged?.(local.filter(r => r.status === 'PENDING').length);
    };
    window.addEventListener('gvai_hsg_registrations_updated', onUpdated);
    return () => window.removeEventListener('gvai_hsg_registrations_updated', onUpdated);
  }, []);

  const counts = useMemo(() => {
    const pending = registrations.filter(r => r.status === 'PENDING').length;
    const approved = registrations.filter(r => r.status === 'APPROVED').length;
    const rejected = registrations.filter(r => r.status === 'REJECTED').length;
    return { total: registrations.length, pending, approved, rejected };
  }, [registrations]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registrations.filter(r => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (gradeFilter !== 0 && r.grade !== gradeFilter) return false;
      if (q) {
        const hay = `${r.fullName} ${r.className} ${r.studentCode || ''} ${r.phone || ''} ${r.schoolName || ''} ${r.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [registrations, statusFilter, gradeFilter, searchQuery]);

  const handleReview = async (
    reg: HsgRegistrationRecord,
    decision: 'APPROVED' | 'REJECTED' | 'PENDING' | 'DELETE'
  ) => {
    let note: string | undefined;
    if (decision === 'REJECTED') {
      const reason = window.prompt(
        `Nhập lý do từ chối đơn của em "${reg.fullName}" (có thể để trống):`,
        'Vui lòng liên hệ Thầy Đinh Thành (Zalo: 0915.213717) để xác nhận thông tin lớp.'
      );
      if (reason === null) return;
      note = reason;
    } else if (decision === 'DELETE') {
      if (!window.confirm(`Xóa vĩnh viễn đơn đăng ký ôn thi HSG của em "${reg.fullName}" (${reg.className})?`)) {
        return;
      }
    }

    setActionBusyId(reg.id);
    try {
      const res = await hsgRegistrationService.reviewRegistration(reg.id, decision, reviewerName, note);
      setRegistrations(res.registrations);
      onCountsChanged?.(res.registrations.filter(r => r.status === 'PENDING').length);
      showToast(res.message);
    } finally {
      setActionBusyId(null);
    }
  };

  const formatTime = (iso?: string) => {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleString('vi-VN');
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-4">
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-2xl shadow-2xl border border-emerald-400/50 text-xs font-bold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* HEADER DUYỆT ĐƠN ÔN THI HSG */}
      <div className="rounded-2xl p-4 sm:p-5 bg-gradient-to-r from-[#0F2A54] via-[#14376C] to-[#1B498E] text-white border border-sky-400/40 shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-400/20 border border-sky-300/40 text-sky-200 text-[11px] font-black uppercase">
            <Award className="w-3.5 h-3.5" />
            <span>Quản Lý Bồi Dưỡng HSG Tiếng Anh (6-9)</span>
          </div>
          <h3 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
            <span>🏆 Xác Nhận &amp; Duyệt Học Sinh Đăng Ký Bồi Dưỡng HSG</span>
          </h3>
          <p className="text-xs sm:text-sm text-blue-100 font-semibold">
            Học sinh bắt buộc phải đăng ký và được Admin xác nhận duyệt mới có thể mở khóa khu vực Bồi dưỡng HSG.
          </p>
        </div>

        <button
          type="button"
          onClick={syncFromCloud}
          disabled={isLoading}
          className="px-4 py-2.5 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-black text-xs shadow-md border border-sky-300/40 flex items-center gap-2 cursor-pointer shrink-0 disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          <span>{isLoading ? 'Đang tải Cloud...' : 'Đồng Bộ Đơn Từ Cloud'}</span>
        </button>
      </div>

      {/* 4 THẺ THỐNG KÊ NHANH */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => setStatusFilter('PENDING')}
          className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
            statusFilter === 'PENDING'
              ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-400/50'
              : 'bg-white border-slate-200 hover:border-amber-300'
          }`}
        >
          <div className="text-[11px] font-bold text-amber-700 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            <span>Chờ Xác Nhận Duyệt</span>
          </div>
          <div className="text-2xl font-black text-amber-600 mt-1">{counts.pending}</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('APPROVED')}
          className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
            statusFilter === 'APPROVED'
              ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-400/50'
              : 'bg-white border-slate-200 hover:border-emerald-300'
          }`}
        >
          <div className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
            <UserCheck className="w-3.5 h-3.5" />
            <span>Đã Duyệt Vào Ôn HSG</span>
          </div>
          <div className="text-2xl font-black text-emerald-600 mt-1">{counts.approved}</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('REJECTED')}
          className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
            statusFilter === 'REJECTED'
              ? 'bg-rose-50 border-rose-500 ring-2 ring-rose-400/50'
              : 'bg-white border-slate-200 hover:border-rose-300'
          }`}
        >
          <div className="text-[11px] font-bold text-rose-700 flex items-center gap-1">
            <XCircle className="w-3.5 h-3.5" />
            <span>Từ Chối / Chưa Đạt</span>
          </div>
          <div className="text-2xl font-black text-rose-600 mt-1">{counts.rejected}</div>
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter('ALL')}
          className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
            statusFilter === 'ALL'
              ? 'bg-blue-50 border-blue-500 ring-2 ring-blue-400/50'
              : 'bg-white border-slate-200 hover:border-blue-300'
          }`}
        >
          <div className="text-[11px] font-bold text-blue-700 flex items-center gap-1">
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Tổng Đơn Đăng Ký</span>
          </div>
          <div className="text-2xl font-black text-blue-700 mt-1">{counts.total}</div>
        </button>
      </div>

      {/* BỘ LỌC TÌM KIẾM */}
      <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên học sinh, lớp, mã HS, SĐT..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-900 outline-hidden focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {[0, 6, 7, 8, 9].map(g => (
            <button
              key={g}
              type="button"
              onClick={() => setGradeFilter(g)}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
                gradeFilter === g
                  ? 'bg-blue-700 text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              {g === 0 ? 'Tất cả khối' : `Khối ${g}`}
            </button>
          ))}
        </div>
      </div>

      {/* DANH SÁCH ĐƠN ĐĂNG KÝ */}
      {filteredList.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white border border-slate-200 text-center space-y-2">
          <Award className="w-10 h-10 text-amber-400 mx-auto" />
          <div className="text-sm font-black text-slate-800">
            Chưa có đơn đăng ký ôn thi HSG nào khớp bộ lọc
          </div>
          <p className="text-xs text-slate-500">
            Khi học sinh nhấn vào Tab Ôn Thi HSG và gửi đơn đăng ký, đơn sẽ hiển thị tại đây để Admin xác nhận và duyệt.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredList.map(reg => (
            <div
              key={reg.id}
              className={`p-4 rounded-2xl bg-white border-2 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition ${
                reg.status === 'PENDING'
                  ? 'border-amber-400 bg-amber-50/40'
                  : reg.status === 'APPROVED'
                  ? 'border-emerald-300'
                  : 'border-rose-200 bg-rose-50/30'
              }`}
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  {reg.status === 'PENDING' && (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black text-[11px] flex items-center gap-1 animate-pulse">
                      <Clock className="w-3 h-3" /> CHỜ ADMIN DUYỆT
                    </span>
                  )}
                  {reg.status === 'APPROVED' && (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-black text-[11px] flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3" /> ĐÃ XÁC NHẬN &amp; DUYỆT
                    </span>
                  )}
                  {reg.status === 'REJECTED' && (
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white font-black text-[11px] flex items-center gap-1">
                      <XCircle className="w-3 h-3" /> ĐÃ TỪ CHỐI
                    </span>
                  )}

                  <span className="px-2 py-0.5 rounded-lg bg-blue-100 text-blue-800 font-black text-xs">
                    Khối {reg.grade} • Lớp {reg.className}
                  </span>
                  {reg.studentCode && (
                    <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 font-mono font-bold text-[11px]">
                      {reg.studentCode}
                    </span>
                  )}
                  <span className="text-[11px] font-mono text-slate-400">{reg.id}</span>
                </div>

                <div className="text-base font-black text-slate-900">
                  {reg.fullName}
                  {reg.schoolName ? <span className="text-xs font-bold text-slate-500 ml-2">({reg.schoolName})</span> : null}
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                  {reg.phone && (
                    <span className="flex items-center gap-1 font-bold text-emerald-700">
                      <Phone className="w-3.5 h-3.5" />
                      <span>Zalo/SĐT: {reg.phone}</span>
                    </span>
                  )}
                  <span>Gửi lúc: <strong>{formatTime(reg.createdAt)}</strong></span>
                  {reg.reviewedAt && (
                    <span className="text-slate-500">
                      Xử lý bởi <strong>{reg.reviewedBy || 'Admin'}</strong> ({formatTime(reg.reviewedAt)})
                    </span>
                  )}
                </div>

                {reg.goalNote && (
                  <div className="text-xs text-slate-700 bg-slate-100/90 px-3 py-1.5 rounded-xl border border-slate-200">
                    📝 <strong>Lời nhắn HS:</strong> {reg.goalNote}
                  </div>
                )}
                {reg.reviewNote && (
                  <div className="text-xs text-rose-700 bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-200">
                    💬 <strong>Ghi chú Admin:</strong> {reg.reviewNote}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 flex-wrap shrink-0">
                {reg.status !== 'APPROVED' && (
                  <button
                    type="button"
                    disabled={actionBusyId === reg.id}
                    onClick={() => handleReview(reg, 'APPROVED')}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Xác Nhận &amp; Duyệt</span>
                  </button>
                )}

                {reg.status === 'APPROVED' && (
                  <button
                    type="button"
                    disabled={actionBusyId === reg.id}
                    onClick={() => handleReview(reg, 'PENDING')}
                    className="px-3.5 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-black text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    title="Tạm khóa quyền ôn thi HSG của học sinh này"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Thu Hồi Duyệt</span>
                  </button>
                )}

                {reg.status !== 'REJECTED' && (
                  <button
                    type="button"
                    disabled={actionBusyId === reg.id}
                    onClick={() => handleReview(reg, 'REJECTED')}
                    className="px-3.5 py-2 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Từ Chối</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={actionBusyId === reg.id}
                  onClick={() => handleReview(reg, 'DELETE')}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-700 cursor-pointer disabled:opacity-50"
                  title="Xóa đơn đăng ký"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
