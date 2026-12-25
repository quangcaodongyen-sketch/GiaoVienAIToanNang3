import React from 'react';
import { GraduationCap } from 'lucide-react';
import { BRAND } from '../config/brand';

/** Khung chung toàn web: một thanh đầu trang và một chân trang, dùng cho cả giáo viên và học sinh */
interface HeaderProps {
  area: 'teacher' | 'student' | 'admin';
  isAdmin: boolean;
  onHome: () => void;
  onStudents: () => void;
  onTeachers: () => void;
  onLogin: () => void;
  onAdmin: () => void;
}

/** Các web soạn bài chạy ở địa chỉ riêng: bấm tab là mở web đó */
const WEB_SOAN = [
  { ten: 'Soạn Giáo Án', url: 'https://giaoan.dekiemtraso.com/' },
  { ten: 'Soạn KHBD', url: 'https://khbd.dekiemtraso.com/' },
  { ten: 'Tạo file nghe', url: 'https://nghe.dekiemtraso.com/' },
  { ten: 'Trộn đề', url: '/tron-de/' },
];

export const SiteHeader: React.FC<HeaderProps> = ({ area, isAdmin, onHome, onStudents, onTeachers, onLogin, onAdmin }) => {
  return (
    <header className="dai-navy lg:sticky top-0 z-40">
      <div className="dau-trang max-w-6xl mx-auto px-3 sm:px-4 flex flex-wrap items-center gap-x-3 xl:gap-x-6">
        <button type="button" onClick={onHome} className="flex items-center gap-2 cursor-pointer shrink-0" aria-label="Trang chủ dekiemtraso.com">
          <span className="w-9 h-9 rounded-lg bg-white text-[#14327f] grid place-items-center"><GraduationCap className="w-6 h-6" /></span>
          <span className="hidden xl:block font-extrabold text-lg text-white">Giáo Viên AI</span>
        </button>
        <nav className="flex flex-wrap items-center gap-x-0.5 sm:gap-x-1" aria-label="Các mục">
          <button type="button" onClick={onStudents} aria-current={area === 'student' ? 'page' : undefined} className="tab-dau">Học sinh</button>
          {WEB_SOAN.map(w => <a key={w.url} href={w.url} target="_blank" rel="noopener" className="tab-dau">{w.ten}</a>)}
          <button type="button" onClick={onTeachers} aria-current={area === 'teacher' ? 'page' : undefined} className="tab-dau">Các Tiện ích</button>
          {isAdmin && <button type="button" onClick={onAdmin} aria-current={area === 'admin' ? 'page' : undefined} className="tab-dau">Quản trị</button>}
        </nav>
        {area !== 'student' && !isAdmin && (
          <button type="button" onClick={onLogin} className="ml-auto h-10 px-3 sm:px-4 rounded-full bg-white text-[15px] sm:text-[16px] font-bold text-[#10245c] hover:bg-[#eef4ff] cursor-pointer whitespace-nowrap">Đăng nhập</button>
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
  const link = 'min-h-[40px] text-white font-semibold hover:underline underline-offset-4 cursor-pointer inline-flex items-center';
  return (
    <footer id="footer-info" className="bg-[#0d1d4f] text-white text-base mt-8">
      <div className="max-w-6xl mx-auto px-4 py-6 flex flex-wrap justify-between gap-x-10 gap-y-4 sm:pr-20">
        <div className="text-[#d6e2ff]">
          <p className="font-extrabold text-lg text-white">Thầy Đinh Văn Thành</p>
          <p>Zalo <a href={BRAND.zaloUrl} target="_blank" rel="noopener noreferrer" className="text-[#ffd43b] font-bold hover:underline">{BRAND.phone}</a>, <a href={BRAND.facebookUrl} target="_blank" rel="noopener noreferrer" className="text-[#ffd43b] font-bold hover:underline">Facebook</a></p>
          <p className="mt-1">Công cụ hỗ trợ, tham khảo dành cho giáo viên.</p>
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
