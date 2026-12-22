import React from 'react';
import { GraduationCap } from 'lucide-react';
import { BRAND } from '../config/brand';

/** Khung chung toàn web: một thanh đầu trang và một chân trang, dùng cho cả giáo viên và học sinh */
interface HeaderProps {
  area: 'teacher' | 'student' | 'admin';
  isAdmin: boolean;
  onHome: () => void;
  onStudents: () => void;
  onLogin: () => void;
  onAdmin: () => void;
}

export const SiteHeader: React.FC<HeaderProps> = ({ area, isAdmin, onHome, onStudents, onLogin, onAdmin }) => {
  const tab = (on: boolean) => `h-14 px-2 sm:px-3 border-b-2 text-[15px] cursor-pointer whitespace-nowrap ${on ? 'border-[#0f4c81] text-[#0f4c81] font-bold' : 'border-transparent text-slate-600 font-medium hover:text-slate-900'}`;
  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center gap-2 sm:gap-6">
        <button type="button" onClick={onHome} className="flex items-center gap-2 cursor-pointer shrink-0" aria-label="Trang chủ dekiemtraso.com">
          <span className="w-8 h-8 rounded-lg bg-[#0f4c81] text-white grid place-items-center"><GraduationCap className="w-5 h-5" /></span>
          <span className="hidden sm:block font-bold text-slate-900">Giáo Viên AI</span>
        </button>
        <nav className="flex items-center" aria-label="Khu vực">
          <button type="button" onClick={onHome} aria-current={area === 'teacher' ? 'page' : undefined} className={tab(area === 'teacher')}>Giáo viên</button>
          <button type="button" onClick={onStudents} aria-current={area === 'student' ? 'page' : undefined} className={tab(area === 'student')}>Học sinh</button>
          {isAdmin && <button type="button" onClick={onAdmin} aria-current={area === 'admin' ? 'page' : undefined} className={tab(area === 'admin')}>Quản trị</button>}
        </nav>
        {area !== 'student' && !isAdmin && (
          <button type="button" onClick={onLogin} className="ml-auto h-10 px-4 rounded-lg border border-slate-300 text-[15px] font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap">Đăng nhập</button>
        )}
      </div>
    </header>
  );
};

interface FooterProps {
  onStudents: () => void;
  onRegister: () => void;
  onLookup: () => void;
  onAdmin: () => void;
  student?: boolean;
}

export const SiteFooter: React.FC<FooterProps> = ({ onStudents, onRegister, onLookup, onAdmin, student }) => {
  const link = 'min-h-[36px] text-slate-600 hover:text-[#0f4c81] hover:underline underline-offset-4 cursor-pointer inline-flex items-center';
  return (
    <footer id="footer-info" className="bg-white border-t border-slate-200 text-[15px]">
      <div className="max-w-6xl mx-auto px-4 py-6 flex flex-wrap justify-between gap-x-10 gap-y-4 sm:pr-20">
        <div className="text-slate-600">
          <p className="font-semibold text-slate-900">Thầy Đinh Văn Thành</p>
          <p>Zalo <a href={BRAND.zaloUrl} target="_blank" rel="noopener noreferrer" className="text-[#0f4c81] font-semibold hover:underline">{BRAND.phone}</a>, <a href={BRAND.facebookUrl} target="_blank" rel="noopener noreferrer" className="text-[#0f4c81] font-semibold hover:underline">Facebook</a></p>
          <p className="text-sm mt-1">Công cụ hỗ trợ, tham khảo dành cho giáo viên.</p>
        </div>
        <nav aria-label="Liên kết cuối trang" className="flex flex-wrap items-start gap-x-6">
          {!student && <>
            <button type="button" onClick={onRegister} className={link}>Đăng ký, kích hoạt</button>
            <button type="button" onClick={onLookup} className={link}>Tra cứu mã máy</button>
            <button type="button" onClick={onStudents} className={link}>Góc học sinh</button>
          </>}
          <button type="button" onClick={onAdmin} className={link}>Quản trị</button>
        </nav>
      </div>
    </footer>
  );
};
