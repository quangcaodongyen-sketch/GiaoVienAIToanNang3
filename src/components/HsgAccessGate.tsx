import React, { useEffect, useState } from 'react';
import { Crown, LockKeyhole, UserPlus } from 'lucide-react';
import { BRAND } from '../config/brand';
import { StudentProfile } from '../services/studentGradebookService';
import { hsgRegistrationService, HsgRegistrationRecord } from '../services/hsgRegistrationService';
import { systemMaintenanceService } from '../services/systemMaintenanceService';

/**
 * CỔNG VÀO KHU ÔN THI HSG (22/12/2026)
 * Học sinh có tài khoản là vào học ngay, không cần chờ duyệt. Lần đầu vào, hệ thống tự ghi tên em vào
 * danh sách HSG để Admin theo dõi. Chỉ em bị Admin khóa (REJECTED) mới không vào được.
 */
export interface HsgAccessGateProps {
  currentStudent: StudentProfile | null;
  onStudentAuthenticated?: (student: StudentProfile) => void;
  isAdminUnlocked?: boolean;
  onAdminUnlocked?: () => void;
  onOpenAdminPortal?: () => void;
  children: React.ReactNode;
}

export const HsgAccessGate: React.FC<HsgAccessGateProps> = ({ currentStudent, isAdminUnlocked, onOpenAdminPortal, children }) => {
  const [reg, setReg] = useState<HsgRegistrationRecord | null>(() => hsgRegistrationService.getMyRegistration(currentStudent));
  const isAdmin = Boolean(isAdminUnlocked) || systemMaintenanceService.isSessionAuthenticated();

  useEffect(() => {
    if (!currentStudent) { setReg(null); return; }
    let alive = true;
    (async () => {
      const found = await hsgRegistrationService.refreshMyStatusFromCloud(currentStudent).catch(() => null);
      const mine = found && found.studentId === currentStudent.id ? found : hsgRegistrationService.getMyRegistration(currentStudent);
      if (mine && (mine.studentId === currentStudent.id || mine.studentCode === currentStudent.studentCode)) {
        if (alive) setReg(mine);
        return;
      }
      if (isAdmin) return;
      const res = await hsgRegistrationService.submitRegistration({
        student: currentStudent,
        fullName: currentStudent.name,
        className: currentStudent.className,
        grade: currentStudent.grade,
        phone: currentStudent.parentPhone,
        goalNote: 'Tự ghi danh khi vào khu Ôn thi HSG'
      }).catch(() => null);
      if (alive && res) setReg(res.registration);
    })();
    return () => { alive = false; };
  }, [currentStudent?.id, currentStudent?.studentCode, isAdmin]);

  if (isAdmin) {
    return (
      <div className="space-y-3">
        <div className="px-4 py-3 rounded-2xl bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2 font-semibold"><Crown className="w-4 h-4 text-amber-400" /> Thầy đang xem với quyền Admin.</span>
          {onOpenAdminPortal && (
            <button type="button" onClick={onOpenAdminPortal} className="px-4 min-h-[42px] rounded-xl bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer">Mở trang quản trị</button>
          )}
        </div>
        {children}
      </div>
    );
  }

  if (!currentStudent) {
    return (
      <div className="max-w-xl mx-auto rounded-2xl bg-white text-slate-900 p-6 sm:p-8">
        <UserPlus className="w-9 h-9 text-blue-700" />
        <h2 className="text-xl font-extrabold mt-3">Đăng ký một lần là vào học ngay</h2>
        <p className="mt-2">Em tạo tài khoản hoặc đăng nhập ở phía trên. Có tài khoản, điểm và bài làm của em được lưu lại, thầy cũng xem được em học đến đâu.</p>
        <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="mt-5 px-6 min-h-[48px] rounded-xl bg-blue-700 text-white font-extrabold cursor-pointer">Đăng ký hoặc đăng nhập</button>
      </div>
    );
  }

  if (reg?.status === 'REJECTED') {
    return (
      <div className="max-w-xl mx-auto rounded-2xl bg-white text-slate-900 p-6 sm:p-8">
        <LockKeyhole className="w-9 h-9 text-rose-700" />
        <h2 className="text-xl font-extrabold mt-3">Khu ôn thi HSG của em đang tạm khóa</h2>
        <p className="mt-2">{reg.reviewNote || 'Em nhắn thầy Thành để được mở lại.'}</p>
        <a href={BRAND.zaloUrl} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center px-6 min-h-[48px] rounded-xl bg-blue-700 text-white font-extrabold">Nhắn Zalo cho thầy</a>
      </div>
    );
  }

  return <>{children}</>;
};
