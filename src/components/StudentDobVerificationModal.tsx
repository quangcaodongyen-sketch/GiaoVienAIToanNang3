import React from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { StudentProfile } from '../services/studentGradebookService';

export interface StudentDobVerificationModalProps {
  isOpen: boolean;
  student: StudentProfile | null;
  actionTitle?: string;
  onClose: () => void;
  onVerified: () => void;
}

/**
 * Modal xác nhận an toàn mạng (không thu thập ngày sinh hay thông tin cá nhân của học sinh).
 */
export const StudentDobVerificationModal: React.FC<StudentDobVerificationModalProps> = ({
  isOpen,
  student,
  actionTitle = 'tham gia học tập',
  onClose,
  onVerified
}) => {
  if (!isOpen || !student) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl border-2 border-emerald-500/40 shadow-2xl p-6 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-600 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900 dark:text-white">
              Xác Nhận Phiên Học An Toàn Mạng
            </h3>
            <p className="text-xs text-slate-500">Bảo vệ quyền riêng tư &amp; thông tin học sinh</p>
          </div>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
          Hệ thống không yêu cầu nhập ngày sinh hay thông tin cá nhân nhạy cảm. Em xác nhận tiếp tục <strong>{actionTitle}</strong> bằng biệt danh ẩn danh <strong>{student.name}</strong> (Khối {student.grade}) nhé!
        </p>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onVerified}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black cursor-pointer"
          >
            Xác Nhận &amp; Tiếp Tục
          </button>
        </div>
      </div>
    </div>
  );
};
