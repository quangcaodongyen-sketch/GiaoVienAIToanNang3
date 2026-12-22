import React from 'react';
import { 
  GraduationCap, 
  Layers, 
  Crown, 
  ArrowRight,
  Sparkles,
  ShieldCheck,
  MessageCircle
} from 'lucide-react';
import { BRAND } from '../config/brand';

interface WelcomeRoleGatewayProps {
  onSelectTeachers: () => void;
  onSelectStudents: () => void;
  onSelectHsg?: () => void;
  onOpenAdmin: () => void;
}

export const WelcomeRoleGateway: React.FC<WelcomeRoleGatewayProps> = ({
  onSelectTeachers,
  onSelectStudents,
  onSelectHsg,
  onOpenAdmin
}) => {
  return (
    <div className="min-h-[75vh] flex flex-col justify-center py-6 sm:py-10 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto space-y-6 animate-in fade-in duration-300">
      
      {/* 1. THÔNG BÁO CHUNG 3D TRONG SUỐT: LIÊN TỤC UPDATE 2026 & GHI NHẬN Ý KIẾN THẦY CÔ */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0C2340]/90 via-[#123660]/85 to-[#0A1A2E]/90 text-white p-4 sm:p-5 border border-cyan-400/40 shadow-[0_12px_32px_rgba(12,35,64,0.35),inset_0_1px_0_rgba(255,255,255,0.25)] backdrop-blur-xl">
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-cyan-400/15 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-blue-500/15 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500 text-slate-950 shadow-[0_3px_10px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.7)] animate-pulse">
                <Sparkles className="w-3.5 h-3.5 fill-current" />
                <span>LIÊN TỤC UPDATE 2026</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-cyan-400/20 text-cyan-200 border border-cyan-400/40 shadow-xs">
                <ShieldCheck className="w-3.5 h-3.5 text-cyan-300" />
                <span>Chuẩn BGD&ĐT • Phi Thương Mại</span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-medium">
              Ghi nhận và trân trọng mọi ý kiến, yêu cầu nâng cấp, bổ sung tính năng &amp; sửa app từ Quý Thầy/Cô trên toàn quốc để hoàn thiện phần mềm ngày càng hoàn hảo, chuẩn mực hơn.
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-2">
            <a
              href={BRAND.zaloUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-400 hover:to-teal-500 text-white font-black text-xs shadow-[0_4px_14px_rgba(16,185,129,0.4),inset_0_1px_0_rgba(255,255,255,0.4)] border border-emerald-400/50 flex items-center gap-1.5 transition-all hover:-translate-y-0.5 active:scale-95 cursor-pointer"
              title="Gửi tin nhắn Zalo góp ý trực tiếp tới Thầy Đinh Thành"
            >
              <MessageCircle className="w-4 h-4 text-white" />
              <span>Góp Ý &amp; Nhận Trợ Giúp</span>
            </a>
          </div>
        </div>
      </div>

      {/* 2. TIÊU ĐỀ CHÍNH TINH GỌN */}
      <div className="text-center space-y-1.5 max-w-2xl mx-auto">
        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight">
          Hệ Thống Khảo Thí &amp; Tiện Ích Giáo Dục Số
        </h1>
        <p className="text-xs sm:text-sm text-blue-100 font-medium">
          Tác giả: <strong className="text-sky-300 font-bold">{BRAND.author}</strong> • Miễn phí 100% cho học sinh
        </p>
      </div>

      {/* 3. 2 PHÂN HỆ: GIÁO VIÊN & HỌC SINH - XANH DƯƠNG DỊU MẮT, CHỮ TRẮNG TƯƠNG PHẢN */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
        
        {/* PHÂN HỆ GIÁO VIÊN */}
        <div 
          onClick={onSelectTeachers}
          className="group relative rounded-3xl p-6 bg-gradient-to-br from-[#0F2A54] to-[#163D76] border border-blue-400/35 hover:border-sky-300 shadow-xl transition-all duration-200 flex flex-col justify-between cursor-pointer hover:-translate-y-0.5 text-white"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-sky-400/20 text-white flex items-center justify-center text-2xl border border-sky-300/40">
                👨‍🏫
              </div>
              <span className="text-xs font-black px-2.5 py-1 rounded-full bg-blue-500/30 text-sky-200 border border-sky-400/35">
                v3.0 PRO
              </span>
            </div>

            <div>
              <h2 className="text-xl sm:text-2xl font-black text-white group-hover:text-sky-300 transition-colors">
                Dành Cho Giáo Viên
              </h2>
              <p className="text-xs sm:text-sm text-blue-100 mt-1.5 leading-relaxed">
                Kho phần mềm tạo đề chuẩn Bộ GD&amp;ĐT (CV 7991 THCS, QĐ 764 THPT), Add-in Word và công cụ AI.
              </p>
            </div>
          </div>

          <div className="pt-5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectTeachers();
              }}
              className="w-full py-3 px-4 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-black text-sm shadow transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Layers className="w-4 h-4" />
              <span>Vào Kho Giáo Viên</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* PHÂN HỆ HỌC SINH */}
        <div 
          onClick={onSelectStudents}
          className="group relative rounded-3xl p-6 bg-gradient-to-br from-[#0F2A54] to-[#163D76] border border-blue-400/35 hover:border-sky-300 shadow-xl transition-all duration-200 flex flex-col justify-between cursor-pointer hover:-translate-y-0.5 text-white"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-sky-400/20 text-white flex items-center justify-center text-2xl border border-sky-300/40">
                🎓
              </div>
              <span className="text-xs font-black text-sky-200 px-2.5 py-1 rounded-full bg-blue-500/30 border border-sky-400/35">
                Miễn Phí 100%
              </span>
            </div>

            <div>
              <h2 className="text-xl sm:text-2xl font-black text-white group-hover:text-sky-300 transition-colors">
                Dành Cho Học Sinh
              </h2>
              <p className="text-xs sm:text-sm text-blue-100 mt-1.5 leading-relaxed">
                Gồm 2 chương trình: <strong>Ôn luyện Phổ thông</strong> và <strong>Ôn thi Học sinh giỏi (HSG 6–9)</strong>.
              </p>
            </div>
          </div>

          <div className="pt-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectStudents();
              }}
              className="py-3 px-3 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-black text-xs sm:text-sm shadow transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span>Ôn Luyện Phổ Thông</span>
            </button>

            {onSelectHsg && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectHsg();
                }}
                className="py-3 px-3 rounded-xl bg-[#0B1F40] hover:bg-[#1A427E] text-white font-black text-xs sm:text-sm border border-sky-300/45 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>🏆</span>
                <span>Ôn Thi HSG (6–9)</span>
              </button>
            )}
          </div>
        </div>

      </div>

      {/* 3B. BANNER NỔI BẬT: KHO ĐỀ CƯƠNG, BÀI TẬP & 94 ĐỀ HSG TIẾNG ANH 8–9 */}
      {onSelectHsg && (
        <div
          onClick={onSelectHsg}
          className="group cursor-pointer rounded-3xl p-5 sm:p-6 bg-gradient-to-r from-amber-400 via-amber-300 to-yellow-300 text-slate-950 border-2 border-amber-200 shadow-xl hover:shadow-2xl transition-all hover:-translate-y-0.5 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-slate-950 text-amber-300 text-[11px] font-black uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Kho Học Liệu Mới • Tải Đúng Mẫu Word &amp; Làm Online</span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-slate-950">
              📚 Đề Cương 20 Tuần, 2.940 Bài Tập &amp; 94 Đề Thi HSG Tiếng Anh 8–9
            </h3>
            <p className="text-xs sm:text-sm text-slate-800 font-semibold leading-relaxed">
              Xem đề cương, làm trắc nghiệm &amp; Word Form trực tiếp có giải thích chi tiết, hoặc tải nguyên bộ file Word (.docx) / PDF chuẩn.
            </p>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectHsg();
            }}
            className="px-5 py-3 rounded-2xl bg-[#0f4c81] hover:bg-[#0b3a63] text-white font-black text-xs sm:text-sm shadow-md transition flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            <span>Mở Kho HSG Ngay</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 4. LỐI VÀO QUẢN TRỊ ADMIN */}
      <div className="p-3.5 rounded-2xl bg-[#0B1F40] border border-blue-400/35 flex items-center justify-between gap-3 max-w-xl mx-auto w-full shadow-lg text-white">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-400/20 text-amber-300 border border-amber-400/40 flex items-center justify-center shrink-0">
            <Crown className="w-4 h-4 text-amber-300" />
          </div>
          <div className="text-xs text-blue-100">
            <span className="font-bold text-amber-300">Quản trị viên:</span> Duyệt học sinh &amp; quản lý bảng điểm
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAdmin}
          className="px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition-all flex items-center gap-1.5 cursor-pointer shrink-0 shadow"
        >
          <Crown className="w-3.5 h-3.5" />
          <span>Admin</span>
        </button>
      </div>

      {/* 5. CHÂN TRANG GỌN NHẸ */}
      <div className="text-center text-xs text-blue-200 pt-1 font-medium">
        dekiemtraso.com • Tác giả: <strong className="text-white">{BRAND.author}</strong> • Zalo: <strong className="text-sky-300 font-bold">{BRAND.phone}</strong>
      </div>

    </div>
  );
};
