import React, { useState, useEffect } from 'react';

import { 

  GraduationCap, 

  Users, 

  BookOpen, 

  Award, 

  CheckCircle2, 

  Search, 

  Filter, 

  Plus, 

  Edit3, 

  Trash2, 

  Download, 

  Upload, 

  Printer, 

  Sparkles, 

  TrendingUp, 

  Star, 

  Clock, 

  MessageSquare, 

  FileSpreadsheet, 

  X, 

  Check, 

  AlertCircle,

  ChevronDown,

  Layers,

  BarChart3,

  RefreshCw,

  FolderPlus,

  UserPlus

} from 'lucide-react';

import { 

  studentGradebookService, 

  ClassRoom, 

  StudentProfile, 

  StudentSubmission, 

  AcademicRank,

  ClassLeaderboardItem 

} from '../services/studentGradebookService';
import { AdminHsgApprovalPanel } from './AdminHsgApprovalPanel';
import { AdminLearningReport } from './AdminLearningReport';
import { AdminRosterPanel } from './AdminRosterPanel';
import { hsgRegistrationService } from '../services/hsgRegistrationService';
import { formatDurationCompact } from '../services/hsgProgressService';



export const AdminStudentGradebook: React.FC = () => {

  // Sub-tabs: 'gradebook' (Sổ điểm) | 'monitoring' (Theo dõi học tập & Tính điểm) | 'classes' (Lớp & HS) | 'leaderboard' (Bảng thi đua & Báo cáo) | 'hsg_approval'

  const [subTab, setSubTab] = useState<'learning' | 'roster' | 'gradebook' | 'monitoring' | 'classes' | 'leaderboard' | 'hsg_approval'>('learning');
  const [hsgPendingCount, setHsgPendingCount] = useState<number>(() => hsgRegistrationService.getPendingCount());
  const [inspectedStudent, setInspectedStudent] = useState<StudentProfile | null>(null);
  const [monitoringTrackFilter, setMonitoringTrackFilter] = useState<'ALL' | 'standard' | 'hsg'>('ALL');
  const [monitoringSearch, setMonitoringSearch] = useState<string>('');
  const [isReportLoading, setIsReportLoading] = useState<boolean>(false);
  const [isRecalcBusy, setIsRecalcBusy] = useState<string | null>(null);



  // Dữ liệu

  const [classes, setClasses] = useState<ClassRoom[]>([]);

  const [selectedClassId, setSelectedClassId] = useState<string>('cls-7a1');

  const [students, setStudents] = useState<StudentProfile[]>([]);

  const [submissions, setSubmissions] = useState<StudentSubmission[]>([]);



  // Bộ lọc sổ điểm

  const [filterGrade, setFilterGrade] = useState<number | 0>(0);

  const [filterClassId, setFilterClassId] = useState<string>('all');

  const [filterTestType, setFilterTestType] = useState<string>('all');

  const [filterRank, setFilterRank] = useState<string>('all');

  const [searchQuery, setSearchQuery] = useState<string>('');



  // Modal State

  const [showAddClassModal, setShowAddClassModal] = useState<boolean>(false);

  const [newClassName, setNewClassName] = useState<string>('');

  const [newClassGrade, setNewClassGrade] = useState<number>(7);

  const [newClassTeacher, setNewClassTeacher] = useState<string>('Thầy Đinh Văn Thành');



  const [showAddStudentModal, setShowAddStudentModal] = useState<boolean>(false);

  const [studentFormName, setStudentFormName] = useState<string>('');

  const [studentFormGender, setStudentFormGender] = useState<'Nam' | 'Nữ'>('Nam');

  const [studentFormDob, setStudentFormDob] = useState<string>('');

  const [studentFormPhone, setStudentFormPhone] = useState<string>('');

  const [studentFormNote, setStudentFormNote] = useState<string>('');



  const [showBulkImportModal, setShowBulkImportModal] = useState<boolean>(false);

  const [bulkImportText, setBulkImportText] = useState<string>('');



  const [feedbackModalSub, setFeedbackModalSub] = useState<StudentSubmission | null>(null);

  const [feedbackText, setFeedbackText] = useState<string>('');



  const [toastMessage, setToastMessage] = useState<string | null>(null);



  const showToast = (msg: string) => {

    setToastMessage(msg);

    setTimeout(() => setToastMessage(null), 3000);

  };



  // Nạp dữ liệu & tự động đồng bộ từ Cloud về Sổ điểm

  const refreshData = async () => {

    try {

      await studentGradebookService.syncFromCloud(true);

    } catch (e) {

      console.warn('Lỗi syncFromCloud trong AdminStudentGradebook:', e);

    }

    const cls = studentGradebookService.getClasses();

    setClasses(cls);

    if (cls.length > 0 && (!selectedClassId || !cls.some(c => c.id === selectedClassId))) {

      setSelectedClassId(cls[0].id);

    }

    setStudents(studentGradebookService.getStudents());

    setSubmissions(studentGradebookService.getSubmissions());

  };



  // Dữ liệu từ máy chủ về sau khi trang đã vẽ: cập nhật ngay, và tự tải lại mỗi 2 phút khi đang mở
  useEffect(() => {
    const pull = () => {
      setStudents(studentGradebookService.getStudents());
      setSubmissions(studentGradebookService.getSubmissions());
    };
    window.addEventListener('gvai_gradebook_updated', pull);
    const timer = window.setInterval(() => {
      if (!document.hidden) studentGradebookService.syncFromCloud(true).then(pull).catch(() => {});
    }, 120000);
    return () => { window.removeEventListener('gvai_gradebook_updated', pull); window.clearInterval(timer); };
  }, []);

  useEffect(() => {

    refreshData();
    hsgRegistrationService.fetchAllForAdmin().then(list => {
      setHsgPendingCount(list.filter(r => r.status === 'PENDING').length);
    }).catch(() => {});

  }, []);



  // Lọc bài làm theo điều kiện

  const filteredSubmissions = submissions.filter(sub => {

    if (filterGrade !== 0 && sub.grade !== filterGrade) return false;

    if (filterClassId !== 'all' && sub.classId !== filterClassId) return false;

    if (filterTestType !== 'all' && sub.testType !== filterTestType) return false;

    if (filterRank !== 'all' && sub.rankLevel !== filterRank) return false;

    if (searchQuery.trim()) {

      const q = searchQuery.toLowerCase().trim();

      const match = sub.studentName.toLowerCase().includes(q) || 

                    sub.studentCode.toLowerCase().includes(q) || 

                    sub.testTitle.toLowerCase().includes(q) ||

                    sub.className.toLowerCase().includes(q);

      if (!match) return false;

    }

    return true;

  });



  // Học sinh của lớp đang chọn trong tab Quản lý Lớp & HS

  const currentClassStudents = students.filter(s => s.classId === selectedClassId);

  const currentClassObj = classes.find(c => c.id === selectedClassId);



  // Bảng xếp hạng của lớp đang chọn

  const classLeaderboard: ClassLeaderboardItem[] = selectedClassId 

    ? studentGradebookService.getClassLeaderboard(selectedClassId) 

    : [];



  const classStats = selectedClassId 

    ? studentGradebookService.getClassComparisonStats(selectedClassId) 

    : null;



  // Thêm lớp mới

  const handleCreateClass = (e: React.FormEvent) => {

    e.preventDefault();

    if (!newClassName.trim()) return;

    const created = studentGradebookService.addClass({

      name: newClassName.trim().toUpperCase(),

      grade: Number(newClassGrade),

      schoolYear: '2025 - 2026',

      homeroomTeacher: newClassTeacher.trim() || 'Thầy Đinh Văn Thành',

      description: `Lớp ${newClassName.trim().toUpperCase()} - Khối ${newClassGrade}`

    });

    setNewClassName('');

    setShowAddClassModal(false);

    refreshData();

    setSelectedClassId(created.id);

    showToast(`Đã thêm lớp ${created.name} thành công!`);

  };



  // Thêm 1 học sinh

  const handleCreateStudent = (e: React.FormEvent) => {

    e.preventDefault();

    if (!studentFormName.trim() || !selectedClassId || !currentClassObj) return;



    const count = currentClassStudents.length + 1;

    const code = `HS${currentClassObj.name}-${count < 10 ? '0' + count : count}`;



    studentGradebookService.addStudent({

      studentCode: code,

      name: studentFormName.trim(),

      classId: currentClassObj.id,

      className: currentClassObj.name,

      grade: currentClassObj.grade,

      gender: studentFormGender,

      dob: studentFormDob || undefined,

      parentPhone: studentFormPhone || undefined,

      note: studentFormNote || undefined

    });



    setStudentFormName('');

    setStudentFormPhone('');

    setStudentFormNote('');

    setShowAddStudentModal(false);

    refreshData();

    showToast(`Đã thêm học sinh ${studentFormName.trim()} vào lớp ${currentClassObj.name}!`);

  };



  // Nhập nhanh cả lớp từ Excel

  const handleBulkImport = () => {

    if (!bulkImportText.trim() || !selectedClassId) return;

    const res = studentGradebookService.bulkImportStudents(selectedClassId, bulkImportText);

    setShowBulkImportModal(false);

    setBulkImportText('');

    refreshData();

    showToast(`Đã nhập thành công ${res.importedCount} học sinh vào lớp!`);

  };



  // Xóa học sinh (Có quyền Admin xác thực)

  const handleDeleteStudent = (studentId: string, name: string) => {

    if (window.confirm(`Thầy/Cô có chắc chắn muốn xóa học sinh "${name}" khỏi danh sách?`)) {

      const ok = studentGradebookService.deleteStudent(studentId, true);

      if (ok) {

        refreshData();

        showToast(`Đã xóa học sinh ${name}!`);

      } else {

        showToast(`Không thể xóa học sinh! Cần quyền xác thực Admin.`);

      }

    }

  };



  // Xóa sạch toàn bộ dữ liệu học sinh cũ trên Cloud (Chỉ Admin được phép thực hiện)
  const handlePurgeDemoAndSyncRoster = async () => {
    if (!window.confirm(
      'XÁC NHẬN XÓA TOÀN BỘ DỮ LIỆU HỌC SINH TRÊN CLOUD VÀ MÁY CHỦ?\n\n' +
      'Toàn bộ tài khoản học sinh tự đăng ký & lịch sử bài làm sẽ được đưa về 0.\n' +
      'Thầy/Cô có chắc chắn muốn thực hiện không?'
    )) return;

    const res = await studentGradebookService.purgeAllCloudStudentData();
    await refreshData();
    showToast(res.message);
  };



  // Giữ alias tương thích

  const handleDeduplicateStudents = handlePurgeDemoAndSyncRoster;



  // Xóa lớp

  const handleDeleteClass = (classId: string, name: string) => {

    if (window.confirm(`CẢNH BÁO: Xóa lớp "${name}" sẽ xóa toàn bộ danh sách học sinh và kết quả bài làm của lớp này. Thầy/Cô có chắc chắn không?`)) {

      studentGradebookService.deleteClass(classId);

      refreshData();

      showToast(`Đã xóa lớp ${name}!`);

    }

  };



  // Lưu lời phê

  const handleSaveFeedback = () => {

    if (!feedbackModalSub) return;

    studentGradebookService.updateTeacherFeedback(feedbackModalSub.id, feedbackText);

    setFeedbackModalSub(null);

    refreshData();

    showToast('Đã lưu lời phê của Thầy/Cô thành công!');

  };



  // Xóa bài làm

  const handleDeleteSubmission = (subId: string, studentName: string) => {

    if (window.confirm(`Thầy/Cô có muốn xóa kết quả bài làm của học sinh "${studentName}" để học sinh làm lại không?`)) {

      studentGradebookService.deleteSubmission(subId);

      refreshData();

      showToast('Đã xóa kết quả bài làm!');

    }

  };



  // Xuất file CSV

  const handleExportCSV = () => {

    const csvContent = studentGradebookService.exportGradebookToCSV(filterClassId);

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;

    const targetClass = filterClassId !== 'all' ? classes.find(c => c.id === filterClassId) : null;

    link.setAttribute('download', `So_Diem_Online_${targetClass ? targetClass.name : 'Toan_Truong'}_${new Date().toISOString().slice(0, 10)}.csv`);

    document.body.appendChild(link);

    link.click();

    document.body.removeChild(link);

    showToast('Đã xuất file Excel Sổ điểm thành công!');

  };



  // In sổ điểm

  const handlePrint = () => {

    window.print();

  };



  // Render badge điểm số & học lực (chuẩn màu sắc sư phạm tươi sáng)

  const renderRankBadge = (rank: AcademicRank) => {

    switch (rank) {

      case 'XUAT_SAC':

        return (

          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black bg-amber-50 text-amber-700 border border-amber-300 shadow-xs">

            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" /> Xuất sắc

          </span>

        );

      case 'GIOI':

        return (

          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-300 shadow-xs">

            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Giỏi

          </span>

        );

      case 'KHA':

        return (

          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-300 shadow-xs">

            Khá

          </span>

        );

      case 'DAT':

        return (

          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-300">

            Đạt

          </span>

        );

      default:

        return (

          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-300">

            Chưa đạt

          </span>

        );

    }

  };



  // Thống kê toàn trường

  const totalStudentsCount = students.length;

  const totalClassesCount = classes.length;

  const totalSubmissionsCount = submissions.length;

  const globalAvg = submissions.length > 0 

    ? Math.round((submissions.reduce((acc, s) => acc + s.score, 0) / submissions.length) * 10) / 10 

    : 0;

  const highAchieversCount = submissions.filter(s => s.score >= 8.0).length;

  const highAchieversRate = submissions.length > 0 

    ? Math.round((highAchieversCount / submissions.length) * 100) 

    : 0;



  return (

    <div className="space-y-6">

      {/* TOAST THÔNG BÁO */}

      {toastMessage && (

        <div className="fixed top-20 right-6 z-50 bg-blue-600 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border-2 border-white/40 animate-bounce">

          <CheckCircle2 className="w-5 h-5 shrink-0 text-white" />

          <span className="font-bold text-sm text-white">{toastMessage}</span>

        </div>

      )}



      {/* HEADER BANNER QUẢN LÝ HỌC SINH & SỔ ĐIỂM (GAM MÀU XANH SGK & CHỮ TRẮNG NỔI BẬT) */}

      <div className="rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-800 border-2 border-blue-500/40 text-white shadow-xl relative overflow-hidden">

        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-white/10 to-transparent pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">

          <div className="space-y-2">

            <div className="flex items-center gap-2.5 flex-wrap">

              <span className="px-3.5 py-1 rounded-full text-xs font-black bg-white/20 text-white border border-white/30 flex items-center gap-1.5 backdrop-blur-md">

                <Sparkles className="w-3.5 h-3.5 text-amber-300" /> PHÂN HỆ QUẢN TRỊ ADMIN CHUYÊN SÂU

              </span>

              <span className="px-3 py-1 rounded-full text-xs font-black bg-amber-400 text-blue-950 shadow-sm">

                THẦY ĐINH VĂN THÀNH - 0915.213717

              </span>

            </div>

            <h2 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-2.5 tracking-tight">

              <GraduationCap className="w-8 h-8 text-amber-300" />

              Quản Lý Học Sinh Theo Lớp & Sổ Điểm Trực Tuyến Toàn Diện

            </h2>

            <p className="text-sm sm:text-base text-blue-100 max-w-2xl font-medium leading-relaxed">

              Theo dõi toàn diện học sinh theo từng lớp, tự động chấm điểm, quản lý sổ điểm online, biểu đồ phổ điểm và bảng thi đua giúp học sinh có mục tiêu học tập rõ ràng.

            </p>

          </div>



          <div className="flex flex-wrap items-center gap-3 shrink-0">

            <button

              onClick={() => { refreshData(); showToast('Đã đồng bộ dữ liệu học sinh tự đăng ký mới nhất!'); }}

              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs sm:text-sm shadow-md flex items-center gap-2 border border-emerald-300 transition-all hover:scale-105 cursor-pointer"

              title="Tải danh sách học sinh tự đăng ký & điểm số mới nhất từ Cloud (Chỉ Admin xem được)"

            >

              <RefreshCw className="w-4 h-4 text-amber-300" /> 🔄 Đồng Bộ Cloud

            </button>

            <button

              onClick={handlePurgeDemoAndSyncRoster}

              className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs sm:text-sm shadow-md flex items-center gap-2 border border-rose-300 transition-all hover:scale-105 cursor-pointer"

              title="Xóa sạch toàn bộ dữ liệu học sinh trên Cloud (chỉ giữ người đăng ký mới sau này)"

            >

              <Trash2 className="w-4 h-4 text-white" /> 🗑️ Xóa Dữ Liệu HS Cloud

            </button>

            <button

              onClick={handleExportCSV}

              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-black text-xs sm:text-sm shadow-md flex items-center gap-2 border border-emerald-300 transition-all hover:scale-105 cursor-pointer"

            >

              <FileSpreadsheet className="w-4 h-4" /> Xuất Excel Sổ Điểm

            </button>

            <button

              onClick={handlePrint}

              className="px-4 py-2.5 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-xs sm:text-sm border border-white/40 shadow-sm flex items-center gap-2 transition-colors cursor-pointer"

            >

              <Printer className="w-4 h-4 text-white" /> In Sổ Điểm

            </button>

          </div>

        </div>



        {/* THẺ THỐNG KÊ NHANH (NỀN TRẮNG SÁNG, CHỮ RÕ RÀNG) */}

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-6 pt-5 border-t border-blue-500/40">

          <div className="bg-white/95 backdrop-blur-md p-3.5 rounded-2xl border border-blue-200/50 flex items-center gap-3 shadow-md">

            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">

              <Users className="w-5 h-5" />

            </div>

            <div>

              <p className="text-[11px] text-slate-500 font-bold">Tổng Học Sinh</p>

              <p className="text-lg font-black text-blue-950">{totalStudentsCount} <span className="text-xs font-normal text-slate-500">em</span></p>

            </div>

          </div>



          <div className="bg-white/95 backdrop-blur-md p-3.5 rounded-2xl border border-blue-200/50 flex items-center gap-3 shadow-md">

            <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">

              <Layers className="w-5 h-5" />

            </div>

            <div>

              <p className="text-[11px] text-slate-500 font-bold">Lớp Học</p>

              <p className="text-lg font-black text-blue-950">{totalClassesCount} <span className="text-xs font-normal text-slate-500">lớp</span></p>

            </div>

          </div>



          <div className="bg-white/95 backdrop-blur-md p-3.5 rounded-2xl border border-blue-200/50 flex items-center gap-3 shadow-md">

            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">

              <BookOpen className="w-5 h-5" />

            </div>

            <div>

              <p className="text-[11px] text-slate-500 font-bold">Bài Đã Nộp</p>

              <p className="text-lg font-black text-blue-950">{totalSubmissionsCount} <span className="text-xs font-normal text-slate-500">lượt</span></p>

            </div>

          </div>



          <div className="bg-white/95 backdrop-blur-md p-3.5 rounded-2xl border border-blue-200/50 flex items-center gap-3 shadow-md">

            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">

              <Star className="w-5 h-5 text-amber-600 fill-amber-500" />

            </div>

            <div>

              <p className="text-[11px] text-slate-500 font-bold">Điểm Trung Bình</p>

              <p className="text-lg font-black text-amber-700">{globalAvg} <span className="text-xs font-normal text-slate-500">/ 10</span></p>

            </div>

          </div>



          <div className="bg-white/95 backdrop-blur-md p-3.5 rounded-2xl border border-blue-200/50 flex items-center gap-3 shadow-md">

            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">

              <Award className="w-5 h-5 text-rose-600" />

            </div>

            <div>

              <p className="text-[11px] text-slate-500 font-bold">Tỷ Lệ Giỏi - Xuất Sắc</p>

              <p className="text-lg font-black text-emerald-700">{highAchieversRate}%</p>

            </div>

          </div>

        </div>

      </div>



      {/* THANH ĐIỀU HƯỚNG 3 SUB-TABS (MÀU SẮC SÁNG TRƯỜNG HỌC) */}

      <div className="flex border-b-2 border-blue-200 gap-2 overflow-x-auto pb-0.5">

        <button

          onClick={() => setSubTab('learning')}

          className={`px-5 py-3 font-black text-xs sm:text-sm border-b-4 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${

            subTab === 'learning'

              ? 'border-blue-700 text-blue-800 bg-blue-50/80 rounded-t-2xl shadow-xs'

              : 'border-transparent text-slate-600 hover:text-blue-700 hover:bg-slate-100 rounded-t-2xl'

          }`}

        >

          <BarChart3 className="w-4 h-4 text-blue-700" /> Báo Cáo Học Tập

        </button>

        <button

          onClick={() => setSubTab('roster')}

          className={`px-5 py-3 font-black text-xs sm:text-sm border-b-4 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${

            subTab === 'roster'

              ? 'border-blue-700 text-blue-800 bg-blue-50/80 rounded-t-2xl shadow-xs'

              : 'border-transparent text-slate-600 hover:text-blue-700 hover:bg-slate-100 rounded-t-2xl'

          }`}

        >

          <Users className="w-4 h-4 text-blue-700" /> Danh Sách Lớp

        </button>

        <button

          onClick={() => setSubTab('gradebook')}

          className={`px-5 py-3 font-black text-xs sm:text-sm border-b-4 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${

            subTab === 'gradebook'

              ? 'border-blue-700 text-blue-800 bg-blue-50/80 rounded-t-2xl shadow-xs'

              : 'border-transparent text-slate-600 hover:text-blue-700 hover:bg-slate-100 rounded-t-2xl'

          }`}

        >

          <FileSpreadsheet className="w-4 h-4 text-blue-700" /> Sổ Điểm Trực Tuyến ({filteredSubmissions.length})

        </button>

        <button

          onClick={() => setSubTab('monitoring')}

          className={`px-5 py-3 font-black text-xs sm:text-sm border-b-4 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${

            subTab === 'monitoring'

              ? 'border-blue-700 text-blue-800 bg-blue-50/80 rounded-t-2xl shadow-xs'

              : 'border-transparent text-slate-600 hover:text-blue-700 hover:bg-slate-100 rounded-t-2xl'

          }`}

        >

          <BarChart3 className="w-4 h-4 text-blue-700" /> Theo Dõi Học Tập &amp; Tính Điểm ({students.length})

        </button>

        <button

          onClick={() => setSubTab('classes')}

          className={`px-5 py-3 font-black text-xs sm:text-sm border-b-4 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${

            subTab === 'classes'

              ? 'border-blue-700 text-blue-800 bg-blue-50/80 rounded-t-2xl shadow-xs'

              : 'border-transparent text-slate-600 hover:text-blue-700 hover:bg-slate-100 rounded-t-2xl'

          }`}

        >

          <Users className="w-4 h-4 text-blue-700" /> Quản Lý Lớp & Học Sinh ({classes.length} Lớp)

        </button>

        <button

          onClick={() => setSubTab('leaderboard')}

          className={`px-5 py-3 font-black text-xs sm:text-sm border-b-4 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${

            subTab === 'leaderboard'

              ? 'border-blue-700 text-blue-800 bg-blue-50/80 rounded-t-2xl shadow-xs'

              : 'border-transparent text-slate-600 hover:text-blue-700 hover:bg-slate-100 rounded-t-2xl'

          }`}

        >

          <Award className="w-4 h-4 text-blue-700" /> Bảng Thi Đua & Báo Cáo Lớp

        </button>

        <button

          onClick={() => setSubTab('hsg_approval')}

          className={`px-5 py-3 font-black text-xs sm:text-sm border-b-4 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${

            subTab === 'hsg_approval'

              ? 'border-amber-600 text-amber-900 bg-amber-50 rounded-t-2xl shadow-xs'

              : 'border-transparent text-amber-700 hover:text-amber-900 hover:bg-amber-50/60 rounded-t-2xl'

          }`}

        >

          <Sparkles className="w-4 h-4 text-amber-600" />
          <span>🏆 Học Sinh HSG</span>
          {hsgPendingCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-black animate-pulse">
              {hsgPendingCount}
            </span>
          )}

        </button>

      </div>



      {/* ========================================================================= */}

      {/* SUB-TAB 1: SỔ ĐIỂM TRỰC TUYẾN (GRADEBOOK) - NỀN SÁNG CHUẨN SGK */}

      {/* ========================================================================= */}

      {subTab === 'gradebook' && (

        <div className="space-y-4">

          {/* BỘ LỌC ĐA NĂNG TRÊN NỀN TRẮNG SẠCH SẼ */}

          <div className="p-4 rounded-2xl bg-white border border-blue-100 shadow-sm flex flex-wrap items-center justify-between gap-3">

            <div className="flex flex-wrap items-center gap-3">

              {/* Lọc khối */}

              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">

                <Filter className="w-3.5 h-3.5 text-blue-600" />

                <span>Khối:</span>

                <select

                  value={filterGrade}

                  onChange={(e) => {

                    const g = Number(e.target.value);

                    setFilterGrade(g);

                    setFilterClassId('all');

                  }}

                  className="bg-slate-50 text-blue-950 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"

                >

                  <option value={0}>Tất cả khối</option>

                  <option value={6}>Khối 6</option>

                  <option value={7}>Khối 7</option>

                  <option value={8}>Khối 8</option>

                  <option value={9}>Khối 9</option>

                  <option value={10}>Khối 10</option>

                  <option value={11}>Khối 11</option>

                  <option value={12}>Khối 12</option>

                </select>

              </div>



              {/* Lọc lớp */}

              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">

                <span>Lớp:</span>

                <select

                  value={filterClassId}

                  onChange={(e) => setFilterClassId(e.target.value)}

                  className="bg-slate-50 text-blue-950 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"

                >

                  <option value="all">Tất cả lớp</option>

                  {classes

                    .filter(c => filterGrade === 0 || c.grade === filterGrade)

                    .map(c => (

                      <option key={c.id} value={c.id}>Lớp {c.name}</option>

                    ))}

                </select>

              </div>



              {/* Lọc loại bài */}

              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">

                <span>Hình thức:</span>

                <select

                  value={filterTestType}

                  onChange={(e) => setFilterTestType(e.target.value)}

                  className="bg-slate-50 text-blue-950 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"

                >

                  <option value="all">Tất cả bài</option>

                  <option value="online_quiz">Đề Kiểm Tra Trắc Nghiệm Online</option>

                  <option value="sgk_exercise">Bài Tập SGK Từng Phần</option>

                  <option value="gk_ck_exam">Đề Thi Thử Giữa Kỳ / Cuối Kỳ</option>

                  <option value="hsg_practice">Luyện Tập Bồi Dưỡng HSG</option>

                  <option value="hsg_exam">Đề Thi Bồi Dưỡng HSG</option>

                </select>

              </div>



              {/* Lọc xếp loại */}

              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">

                <span>Xếp loại:</span>

                <select

                  value={filterRank}

                  onChange={(e) => setFilterRank(e.target.value)}

                  className="bg-slate-50 text-blue-950 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"

                >

                  <option value="all">Tất cả học lực</option>

                  <option value="XUAT_SAC">Xuất sắc (9 - 10)</option>

                  <option value="GIOI">Giỏi (8 - 8.9)</option>

                  <option value="KHA">Khá (6.5 - 7.9)</option>

                  <option value="DAT">Đạt (5.0 - 6.4)</option>

                  <option value="CAN_CO_GANG">Chưa đạt (&lt; 5.0)</option>

                </select>

              </div>

            </div>



            {/* Ô tìm kiếm */}

            <div className="relative w-full sm:w-64">

              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />

              <input

                type="text"

                placeholder="Tìm tên, mã HS, bài kiểm tra..."

                value={searchQuery}

                onChange={(e) => setSearchQuery(e.target.value)}

                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-300 text-xs text-slate-900 placeholder-slate-400 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"

              />

            </div>

          </div>



          {/* BẢNG SỔ ĐIỂM: TIÊU ĐỀ XANH DƯƠNG CHỮ TRẮNG TƯƠNG PHẢN NỔI BẬT */}

          <div className="rounded-2xl border-2 border-blue-200 bg-white overflow-hidden shadow-md">

            <div className="overflow-x-auto">

              <table className="w-full text-left text-xs sm:text-sm text-slate-800">

                <thead className="bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-800 text-white font-black uppercase text-[11px] tracking-wider">

                  <tr>

                    <th className="py-3.5 px-3 w-12 text-center text-white">STT</th>

                    <th className="py-3.5 px-3 text-white">Học Sinh</th>

                    <th className="py-3.5 px-3 text-center text-white">Lớp</th>

                    <th className="py-3.5 px-3 text-white">Bài Kiểm Tra / Bài Tập</th>

                    <th className="py-3.5 px-3 text-center text-white">Số Câu</th>

                    <th className="py-3.5 px-3 text-center text-white">Điểm Số</th>

                    <th className="py-3.5 px-3 text-center text-white">Xếp Loại</th>

                    <th className="py-3.5 px-3 text-center text-white">Ngày Nộp</th>

                    <th className="py-3.5 px-3 text-white">Lời Phê Của Thầy/Cô</th>

                    <th className="py-3.5 px-3 text-center w-24 text-white">Thao Tác</th>

                  </tr>

                </thead>

                <tbody className="divide-y divide-slate-100">

                  {filteredSubmissions.length === 0 ? (

                    <tr>

                      <td colSpan={10} className="py-12 text-center text-slate-500 bg-slate-50">

                        <BookOpen className="w-8 h-8 text-blue-300 mx-auto mb-2" />

                        Chưa có bản ghi điểm nào phù hợp với bộ lọc hiện tại.

                      </td>

                    </tr>

                  ) : (

                    filteredSubmissions.map((sub, idx) => (

                      <tr key={sub.id} className="hover:bg-blue-50/60 transition-colors">

                        <td className="py-3.5 px-3 text-center text-slate-500 font-mono text-xs font-bold">{idx + 1}</td>

                        <td className="py-3.5 px-3">

                          <p className="font-extrabold text-blue-950 text-sm">{sub.studentName}</p>

                          <span className="text-[11px] font-mono font-bold text-blue-600">{sub.studentCode}</span>

                        </td>

                        <td className="py-3.5 px-3 text-center">

                          <span className="px-2.5 py-1 rounded-lg bg-blue-100 font-black text-xs text-blue-800 border border-blue-200">

                            {sub.className}

                          </span>

                        </td>

                        <td className="py-3.5 px-3">

                          <p className="font-bold text-slate-900 line-clamp-1">{sub.testTitle}</p>

                          <span className="text-[11px] text-slate-500 font-medium">{sub.unitTitle}</span>

                        </td>

                        <td className="py-3.5 px-3 text-center font-mono">

                          <span className="text-emerald-700 font-black">{sub.correctCount}</span> / {sub.totalQuestions}

                        </td>

                        <td className="py-3.5 px-3 text-center">

                          <span className={`inline-block px-3 py-1 rounded-xl font-black text-sm shadow-xs ${

                            sub.score >= 9.0 ? 'bg-amber-100 text-amber-900 border border-amber-300' :

                            sub.score >= 8.0 ? 'bg-emerald-100 text-emerald-900 border border-emerald-300' :

                            sub.score >= 6.5 ? 'bg-blue-100 text-blue-900 border border-blue-300' :

                            sub.score >= 5.0 ? 'bg-slate-100 text-slate-800 border border-slate-300' :

                            'bg-rose-100 text-rose-900 border border-rose-300'

                          }`}>

                            {sub.score.toFixed(1)}

                          </span>

                        </td>

                        <td className="py-3.5 px-3 text-center">

                          {renderRankBadge(sub.rankLevel)}

                        </td>

                        <td className="py-3.5 px-3 text-center text-xs text-slate-500 font-medium whitespace-nowrap">

                          {new Date(sub.submittedAt).toLocaleDateString('vi-VN')}

                        </td>

                        <td className="py-3.5 px-3 max-w-xs">

                          {sub.teacherFeedback ? (

                            <p className="text-xs text-amber-900 font-semibold italic bg-amber-50 p-2 rounded-xl border border-amber-200 line-clamp-2">

                              "{sub.teacherFeedback}"

                            </p>

                          ) : (

                            <span className="text-xs text-slate-400 italic">Chưa có lời phê</span>

                          )}

                        </td>

                        <td className="py-3.5 px-3 text-center">

                          <div className="flex items-center justify-center gap-1.5">

                            <button

                              onClick={() => {

                                setFeedbackModalSub(sub);

                                setFeedbackText(sub.teacherFeedback || '');

                              }}

                              title="Ghi lời phê / nhận xét cho học sinh"

                              className="p-1.5 rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-700 transition-colors cursor-pointer"

                            >

                              <MessageSquare className="w-3.5 h-3.5" />

                            </button>

                            <button

                              onClick={() => handleDeleteSubmission(sub.id, sub.studentName)}

                              title="Xóa bài làm (cho phép học sinh làm lại)"

                              className="p-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 transition-colors cursor-pointer"

                            >

                              <Trash2 className="w-3.5 h-3.5" />

                            </button>

                          </div>

                        </td>

                      </tr>

                    ))

                  )}

                </tbody>

              </table>

            </div>

          </div>

        </div>

      )}



      {/* ========================================================================= */}

      {/* SUB-TAB 2: QUẢN LÝ LỚP HỌC & HỌC SINH (CLASSES & STUDENTS) */}

      {/* ========================================================================= */}

      {subTab === 'classes' && (

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

          {/* CỘT DANH SÁCH LỚP HỌC */}

          <div className="lg:col-span-1 space-y-3">

            <div className="flex items-center justify-between pb-2 border-b-2 border-blue-200">

              <h3 className="text-sm font-black text-blue-950 flex items-center gap-1.5">

                <Layers className="w-4 h-4 text-blue-700" /> Danh Sách Lớp ({classes.length})

              </h3>

              <button

                onClick={() => setShowAddClassModal(true)}

                className="px-2.5 py-1 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-bold text-xs flex items-center gap-1 shadow-sm cursor-pointer"

              >

                <Plus className="w-3.5 h-3.5 text-white" /> Thêm Lớp

              </button>

            </div>



            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">

              {classes.map(cls => {

                const stuCount = students.filter(s => s.classId === cls.id).length;

                const isSelected = cls.id === selectedClassId;

                return (

                  <div

                    key={cls.id}

                    onClick={() => setSelectedClassId(cls.id)}

                    className={`p-3.5 rounded-2xl cursor-pointer border-2 transition-all ${

                      isSelected

                        ? 'bg-blue-700 text-white border-blue-800 shadow-md ring-2 ring-blue-300'

                        : 'bg-white hover:bg-blue-50/70 border-blue-100 text-slate-800 shadow-xs'

                    }`}

                  >

                    <div className="flex items-center justify-between">

                      <div className="flex items-center gap-2.5">

                        <span className={`w-8 h-8 rounded-xl font-black text-xs flex items-center justify-center ${

                          isSelected ? 'bg-white text-blue-800' : 'bg-blue-100 text-blue-800'

                        }`}>

                          {cls.grade}

                        </span>

                        <div>

                          <p className={`font-black text-sm ${isSelected ? 'text-white' : 'text-blue-950'}`}>Lớp {cls.name}</p>

                          <p className={`text-[11px] font-medium ${isSelected ? 'text-blue-100' : 'text-slate-500'}`}>GVCN: {cls.homeroomTeacher}</p>

                        </div>

                      </div>

                      <div className="text-right">

                        <span className={`text-xs font-black ${isSelected ? 'text-amber-300' : 'text-blue-700'}`}>{stuCount} HS</span>

                        <p className={`text-[10px] ${isSelected ? 'text-blue-200' : 'text-slate-400'}`}>{cls.schoolYear}</p>

                      </div>

                    </div>

                  </div>

                );

              })}

            </div>

          </div>



          {/* CỘT CHI TIẾT HỌC SINH CỦA LỚP ĐƯỢC CHỌN */}

          <div className="lg:col-span-3 space-y-4">

            <div className="p-4 rounded-2xl bg-white border border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">

              <div>

                <h3 className="text-base sm:text-lg font-black text-blue-950 flex items-center gap-2">

                  <Users className="w-5 h-5 text-blue-700" />

                  Danh Sách Học Sinh: Lớp {currentClassObj?.name} (Khối {currentClassObj?.grade})

                </h3>

                <p className="text-xs text-slate-500 font-medium">

                  GVCN: {currentClassObj?.homeroomTeacher} | Sĩ số: <span className="font-bold text-blue-700">{currentClassStudents.length} học sinh</span>

                </p>

              </div>



              <div className="flex flex-wrap items-center gap-2">

                <button

                  onClick={() => setShowAddStudentModal(true)}

                  className="px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"

                >

                  <UserPlus className="w-3.5 h-3.5 text-white" /> Thêm 1 HS

                </button>

                <button

                  onClick={() => setShowBulkImportModal(true)}

                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"

                >

                  <Upload className="w-3.5 h-3.5 text-white" /> Dán Cả Lớp Từ Excel

                </button>

                <button

                  onClick={handlePurgeDemoAndSyncRoster}

                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"

                  title="Lọc học sinh demo, đồng nhất 1 tài khoản/học sinh và cộng điểm khuyến khích"

                >

                  <Sparkles className="w-3.5 h-3.5 text-amber-300" /> 🧹 Lọc Demo & Đồng Nhất (+15đ)

                </button>

                {currentClassObj && (

                  <button

                    onClick={() => handleDeleteClass(currentClassObj.id, currentClassObj.name)}

                    className="p-2 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-700 text-xs cursor-pointer"

                    title="Xóa lớp học này"

                  >

                    <Trash2 className="w-4 h-4" />

                  </button>

                )}

              </div>

            </div>



            {/* BẢNG DANH SÁCH HỌC SINH: TIÊU ĐỀ XANH DƯƠNG CHỮ TRẮNG */}

            <div className="rounded-2xl border-2 border-blue-200 bg-white overflow-hidden shadow-md">

              <div className="overflow-x-auto">

                <table className="w-full text-left text-xs sm:text-sm text-slate-800">

                  <thead className="bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-800 text-white font-black uppercase text-[11px] tracking-wider">

                    <tr>

                      <th className="py-3.5 px-3 w-12 text-center text-white">STT</th>

                      <th className="py-3.5 px-3 text-white">Mã HS</th>

                      <th className="py-3.5 px-3 text-white">Họ và Tên</th>

                      <th className="py-3.5 px-3 text-center text-white">Giới Tính</th>

                      <th className="py-3.5 px-3 text-center text-white">Số Bài Làm</th>

                      <th className="py-3.5 px-3 text-center text-white">Điểm TB</th>

                      <th className="py-3.5 px-3 text-white">Ghi Chú Sư Phạm</th>

                      <th className="py-3.5 px-3 text-center w-20 text-white">Thao Tác</th>

                    </tr>

                  </thead>

                  <tbody className="divide-y divide-slate-100">

                    {currentClassStudents.length === 0 ? (

                      <tr>

                        <td colSpan={8} className="py-12 text-center text-slate-500 bg-slate-50">

                          Lớp này chưa có học sinh nào. Thầy/Cô hãy bấm "Thêm 1 HS" hoặc "Dán Cả Lớp Từ Excel" để nạp danh sách.

                        </td>

                      </tr>

                    ) : (

                      currentClassStudents.map((stu, idx) => {

                        const stuSubs = submissions.filter(s => s.studentId === stu.id);

                        const count = stuSubs.length;

                        const avg = count > 0 

                          ? Math.round((stuSubs.reduce((acc, s) => acc + s.score, 0) / count) * 10) / 10 

                          : 0;

                        return (

                          <tr key={stu.id} className="hover:bg-blue-50/60 transition-colors">

                            <td className="py-3.5 px-3 text-center text-slate-500 font-mono text-xs font-bold">{idx + 1}</td>

                            <td className="py-3.5 px-3 font-mono font-bold text-blue-700">{stu.studentCode}</td>

                            <td className="py-3.5 px-3 font-extrabold text-blue-950">{stu.name}</td>

                            <td className="py-3.5 px-3 text-center">

                              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${

                                stu.gender === 'Nữ' ? 'bg-pink-100 text-pink-700' : 'bg-blue-100 text-blue-700'

                              }`}>

                                {stu.gender}

                              </span>

                            </td>

                            <td className="py-3.5 px-3 text-center font-black text-emerald-700">{count}</td>

                            <td className="py-3.5 px-3 text-center font-black text-amber-700">

                              {count > 0 ? avg : '-'}

                            </td>

                            <td className="py-3.5 px-3 text-xs text-slate-600 max-w-xs truncate">

                              {stu.note || stu.parentPhone || 'Bình thường'}

                            </td>

                            <td className="py-3.5 px-3 text-center">

                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => setInspectedStudent(stu)}
                                  className="px-2 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] cursor-pointer"
                                  title="Kiểm tra học tập & điểm số chi tiết"
                                >
                                  🔍
                                </button>
                                <button

                                  onClick={() => handleDeleteStudent(stu.id, stu.name)}

                                  className="p-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer"

                                  title="Xóa học sinh này"

                                >

                                  <Trash2 className="w-3.5 h-3.5" />

                                </button>
                              </div>

                            </td>

                          </tr>

                        );

                      })

                    )}

                  </tbody>

                </table>

              </div>

            </div>

          </div>

        </div>

      )}



      {/* ========================================================================= */}

      {/* SUB-TAB 3: BẢNG THI ĐUA & BÁO CÁO LỚP (LEADERBOARD & ANALYTICS) */}

      {/* ========================================================================= */}

      {subTab === 'leaderboard' && (

        <div className="space-y-6">

          {/* THANH CHỌN LỚP XEM THI ĐUA */}

          <div className="p-5 rounded-2xl bg-white border border-blue-100 flex flex-wrap items-center justify-between gap-4 shadow-sm">

            <div className="flex items-center gap-3">

              <Award className="w-7 h-7 text-amber-500" />

              <div>

                <h3 className="text-base sm:text-lg font-black text-blue-950">Bảng Xếp Hạng Thi Đua & Đánh Giá Năng Lực Học Sinh</h3>

                <p className="text-xs text-slate-500 font-medium">Theo dõi thứ hạng thi đua, điểm trung bình lớp và mục tiêu phấn đấu học sinh</p>

              </div>

            </div>



            <div className="flex items-center gap-2">

              <span className="text-xs font-bold text-slate-700">Chọn lớp:</span>

              <select

                value={selectedClassId}

                onChange={(e) => setSelectedClassId(e.target.value)}

                className="bg-slate-50 text-blue-950 font-bold px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"

              >

                {classes.map(c => (

                  <option key={c.id} value={c.id}>Lớp {c.name} (Khối {c.grade})</option>

                ))}

              </select>

            </div>

          </div>



          {/* THẺ THỐNG KÊ LỚP TRÊN NỀN TRẮNG SÁCH GIÁO KHOA */}

          {classStats && (

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">

              <div className="p-4 rounded-2xl bg-white border border-blue-100 shadow-sm">

                <p className="text-xs font-bold text-slate-500">Điểm Trung Bình Cả Lớp</p>

                <p className="text-2xl font-black text-amber-600 mt-1">{classStats.classAverageScore} <span className="text-xs font-normal text-slate-400">/ 10</span></p>

              </div>

              <div className="p-4 rounded-2xl bg-white border border-blue-100 shadow-sm">

                <p className="text-xs font-bold text-slate-500">Điểm Cao Nhất Lớp</p>

                <p className="text-2xl font-black text-emerald-600 mt-1">{classStats.highestScore} <span className="text-xs font-normal text-slate-400">/ 10</span></p>

              </div>

              <div className="p-4 rounded-2xl bg-white border border-blue-100 shadow-sm">

                <p className="text-xs font-bold text-slate-500">Thủ Khoa Lớp (Top 1)</p>

                <p className="text-base font-black text-blue-950 mt-1 line-clamp-1">{classStats.topStudentName}</p>

                <span className="text-xs text-amber-600 font-black">{classStats.topStudentScore} điểm</span>

              </div>

              <div className="p-4 rounded-2xl bg-white border border-blue-100 shadow-sm">

                <p className="text-xs font-bold text-slate-500">Tỷ Lệ Tham Gia Luyện Đề</p>

                <p className="text-2xl font-black text-blue-700 mt-1">

                  {classStats.totalStudents > 0 ? Math.round((classStats.activeStudents / classStats.totalStudents) * 100) : 0}%

                </p>

              </div>

            </div>

          )}



          {/* BẢNG VINH DANH THI ĐUA: HEADER XANH DƯƠNG CHỮ TRẮNG */}

          <div className="rounded-2xl border-2 border-blue-200 bg-white overflow-hidden shadow-md">

            <div className="p-4 bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-800 text-white flex items-center justify-between">

              <h4 className="font-black text-white text-sm sm:text-base flex items-center gap-2">

                <Star className="w-5 h-5 text-amber-300 fill-amber-300" />

                Bảng Vinh Danh Top Học Sinh Xuất Sắc Lớp {currentClassObj?.name}

              </h4>

              <span className="text-xs text-blue-100 font-bold bg-white/20 px-3 py-1 rounded-full">Sắp xếp theo Điểm Trung Bình</span>

            </div>



            <div className="overflow-x-auto">

              <table className="w-full text-left text-xs sm:text-sm text-slate-800">

                <thead className="bg-blue-50 text-blue-950 font-black uppercase text-[11px] tracking-wider border-b border-blue-100">

                  <tr>

                    <th className="py-3 px-4 w-16 text-center">Hạng</th>

                    <th className="py-3 px-4">Học Sinh</th>

                    <th className="py-3 px-4 text-center">Mã HS</th>

                    <th className="py-3 px-4 text-center">Số Bài Đã Làm</th>

                    <th className="py-3 px-4 text-center">Điểm Cao Nhất</th>

                    <th className="py-3 px-4 text-center">Điểm Trung Bình</th>

                    <th className="py-3 px-4 text-center">Xếp Loại</th>

                    <th className="py-3 px-4">Huy Hiệu Phấn Đấu</th>

                  </tr>

                </thead>

                <tbody className="divide-y divide-slate-100">

                  {classLeaderboard.map((item) => (

                    <tr 

                      key={item.studentId} 

                      className={`transition-colors ${

                        item.rank === 1 ? 'bg-amber-50/70 font-bold' :

                        item.rank === 2 ? 'bg-slate-50 font-semibold' :

                        item.rank === 3 ? 'bg-orange-50/60 font-semibold' :

                        'hover:bg-blue-50/40'

                      }`}

                    >

                      <td className="py-3.5 px-4 text-center font-black">

                        {item.rank === 1 && <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-amber-400 text-blue-950 font-black text-sm shadow-sm">1 👑</span>}

                        {item.rank === 2 && <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-slate-300 text-blue-950 font-black text-sm shadow-sm">2 🥈</span>}

                        {item.rank === 3 && <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-amber-600 text-white font-black text-sm shadow-sm">3 🥉</span>}

                        {item.rank > 3 && <span className="text-slate-500 font-mono font-bold">#{item.rank}</span>}

                      </td>

                      <td className="py-3.5 px-4">

                        <p className="font-extrabold text-blue-950">{item.studentName}</p>

                        {item.recentTestTitle && (

                          <span className="text-[11px] text-slate-500 font-medium">Gần nhất: {item.recentTestTitle} ({item.recentScore}đ)</span>

                        )}

                      </td>

                      <td className="py-3.5 px-4 text-center font-mono text-blue-700 font-bold">{item.studentCode}</td>

                      <td className="py-3.5 px-4 text-center font-black text-emerald-700">{item.testsCount} bài</td>

                      <td className="py-3.5 px-4 text-center font-black text-blue-950">

                        {item.highestScore > 0 ? item.highestScore.toFixed(1) : '-'}

                      </td>

                      <td className="py-3.5 px-4 text-center font-black text-amber-700 text-base">

                        {item.averageScore > 0 ? item.averageScore.toFixed(1) : '-'}

                      </td>

                      <td className="py-3.5 px-4 text-center">

                        {renderRankBadge(item.rankLevel)}

                      </td>

                      <td className="py-3.5 px-4">

                        <div className="flex flex-wrap gap-1">

                          {item.badges.length > 0 ? (

                            item.badges.map((b, i) => (

                              <span key={i} className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">

                                {b}

                              </span>

                            ))

                          ) : (

                            <span className="text-xs text-slate-400 italic">Đang phấn đấu</span>

                          )}

                        </div>

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          </div>

        </div>

      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 4: XÁC NHẬN & DUYỆT ĐƠN ĐĂNG KÝ ÔN THI HSG                        */}
      {/* ========================================================================= */}
      {subTab === 'learning' && (
        <AdminLearningReport
          students={students}
          submissions={submissions}
          loading={isReportLoading}
          onRefresh={async () => { setIsReportLoading(true); try { await refreshData(); } finally { setIsReportLoading(false); } }}
        />
      )}

      {subTab === 'roster' && <AdminRosterPanel students={students} submissions={submissions} onRefresh={refreshData} />}

      {subTab === 'hsg_approval' && (
        <AdminHsgApprovalPanel
          onCountsChanged={(pending) => setHsgPendingCount(pending)}
        />
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 5: ADMIN THEO DÕI, KIỂM TRA HỌC TẬP & TÍNH ĐIỂM TỪ ĐẦU            */}
      {/* ========================================================================= */}
      {subTab === 'monitoring' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-gradient-to-r from-[#0F2A54] via-[#14376C] to-[#1A4585] text-white border border-sky-400/40 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-sky-300" />
                <span>Theo Dõi Học Tập, Kiểm Tra Tiến Độ &amp; Tính Điểm Từ Đầu</span>
              </h3>
              <p className="text-xs text-blue-100 mt-0.5">
                Theo dõi thời gian học, số bài đã làm, điểm trung bình, điểm tích lũy (tính từ 0đ) và lưu trữ vĩnh viễn trên Cloud cho từng học sinh.
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await refreshData();
                showToast('Đã đồng bộ dữ liệu học tập & điểm số mới nhất từ Cloud!');
              }}
              className="px-4 py-2 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-black text-xs shadow-sm flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Đồng Bộ Điểm Từ Cloud</span>
            </button>
          </div>

          <div className="p-3.5 rounded-2xl bg-white border border-blue-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={monitoringSearch}
                onChange={e => setMonitoringSearch(e.target.value)}
                placeholder="Tìm tên, mã HS, lớp..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-900 outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {[
                { id: 'ALL', label: 'Tất cả lộ trình' },
                { id: 'standard', label: '📘 Chương trình Phổ thông' },
                { id: 'hsg', label: '🏆 Bồi dưỡng HSG' }
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMonitoringTrackFilter(opt.id as any)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
                    monitoringTrackFilter === opt.id
                      ? 'bg-blue-700 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border-2 border-blue-200 bg-white overflow-hidden shadow-md">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm text-slate-800">
                <thead className="bg-gradient-to-r from-[#0F2A54] via-[#14376C] to-[#1A4585] text-white font-black uppercase text-[11px] tracking-wider">
                  <tr>
                    <th className="py-3.5 px-3 text-center">STT</th>
                    <th className="py-3.5 px-3">Mã HS / Tên / Vào học lúc</th>
                    <th className="py-3.5 px-3 text-center">Lớp</th>
                    <th className="py-3.5 px-3 text-center">Lộ Trình &amp; Tiến Độ HSG</th>
                    <th className="py-3.5 px-3 text-center">Thời Gian Học</th>
                    <th className="py-3.5 px-3 text-center">Số Bài Làm</th>
                    <th className="py-3.5 px-3 text-center">Điểm TB</th>
                    <th className="py-3.5 px-3 text-center">Điểm Tích Lũy</th>
                    <th className="py-3.5 px-3 text-center">Kiểm Tra &amp; Tính Điểm</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {students
                    .filter(stu => {
                      if (monitoringTrackFilter !== 'ALL' && (stu.studyTrack || 'standard') !== monitoringTrackFilter) {
                        return false;
                      }
                      const q = monitoringSearch.trim().toLowerCase();
                      if (q) {
                        const hay = `${stu.name} ${stu.studentCode} ${stu.className}`.toLowerCase();
                        if (!hay.includes(q)) return false;
                      }
                      return true;
                    })
                    .map((stu, idx) => {
                      const stuSubs = submissions.filter(s => s.studentId === stu.id);
                      const count = stuSubs.length;
                      const avg = count > 0
                        ? Math.round((stuSubs.reduce((acc, s) => acc + s.score, 0) / count) * 10) / 10
                        : 0;
                      const studiedTopics = Object.values(stu.hsgTopicProgress || {}).filter(t => t.studied).length;
                      const hsgExamRuns = Object.values(stu.hsgExamAttempts || {}).reduce((acc, e) => acc + (e.attemptCount || 0), 0);
                      const enteredTimeStr = stu.lastEnteredAt
                        ? new Date(stu.lastEnteredAt).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })
                        : stu.lastLoginDate || 'Chưa vào';
                      return (
                        <tr key={stu.id} className="hover:bg-blue-50/60 transition-colors">
                          <td className="py-3 px-3 text-center text-slate-500 font-mono text-xs font-bold">{idx + 1}</td>
                          <td className="py-3 px-3">
                            <div className="font-extrabold text-blue-950">{stu.name}</div>
                            <div className="text-[11px] font-mono text-blue-700">{stu.studentCode}</div>
                            <div className="text-[10px] font-bold text-emerald-700 mt-0.5">⏰ Vào: {enteredTimeStr}</div>
                          </td>
                          <td className="py-3 px-3 text-center font-bold text-slate-700">{stu.className}</td>
                          <td className="py-3 px-3 text-center">
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                              stu.studyTrack === 'hsg'
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : 'bg-blue-100 text-blue-800 border border-blue-200'
                            }`}>
                              {stu.studyTrack === 'hsg' ? '🏆 Bồi dưỡng HSG' : '📘 Phổ thông'}
                            </span>
                            {(studiedTopics > 0 || hsgExamRuns > 0) && (
                              <div className="text-[10px] font-bold text-slate-600 mt-1">
                                {studiedTopics} CĐ • {hsgExamRuns} lượt thi
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-3 text-center font-bold text-slate-700">{stu.studyTimeMinutes || 0} phút</td>
                          <td className="py-3 px-3 text-center font-black text-emerald-700">{count} bài</td>
                          <td className="py-3 px-3 text-center font-black text-blue-700">{count > 0 ? avg : '-'}</td>
                          <td className="py-3 px-3 text-center font-black text-indigo-800">{stu.totalMeritPoints || 0}đ</td>
                          <td className="py-3 px-3">
                            <div className="flex items-center justify-center gap-1.5 flex-wrap">
                              <button
                                type="button"
                                onClick={() => setInspectedStudent(stu)}
                                className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] cursor-pointer"
                              >
                                🔍 Kiểm Tra
                              </button>
                              <button
                                type="button"
                                disabled={isRecalcBusy === stu.id}
                                onClick={async () => {
                                  setIsRecalcBusy(stu.id);
                                  try {
                                    const res = await studentGradebookService.adminRecalculateOrResetScore(stu.id, 'recalculate_from_subs');
                                    await refreshData();
                                    showToast(res.message);
                                  } finally {
                                    setIsRecalcBusy(null);
                                  }
                                }}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] cursor-pointer disabled:opacity-50"
                                title="Tính lại điểm từ 0 dựa trên bài làm & thời gian học thực tế"
                              >
                                🔄 Tính Từ Đầu
                              </button>
                              <button
                                type="button"
                                disabled={isRecalcBusy === stu.id}
                                onClick={async () => {
                                  if (!window.confirm(`Đặt lại điểm tích lũy của "${stu.name}" về 0đ để bắt đầu tính từ đầu?`)) return;
                                  setIsRecalcBusy(stu.id);
                                  try {
                                    const res = await studentGradebookService.adminRecalculateOrResetScore(stu.id, 'reset_zero');
                                    await refreshData();
                                    showToast(res.message);
                                  } finally {
                                    setIsRecalcBusy(null);
                                  }
                                }}
                                className="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-[11px] cursor-pointer disabled:opacity-50"
                                title="Đưa điểm tích lũy về 0đ"
                              >
                                0đ
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL KIỂM TRA HỌC TẬP CHI TIẾT CỦA HỌC SINH ==================== */}
      {inspectedStudent && (() => {
        const stuSubs = submissions.filter(s => s.studentId === inspectedStudent.id);
        const stuLogs = studentGradebookService.getAdminCheckinLogs(150, inspectedStudent.id);
        const topicList = Object.values(inspectedStudent.hsgTopicProgress || {}).sort((a, b) =>
          (b.lastStudiedAt || '').localeCompare(a.lastStudiedAt || '')
        );
        const examAttemptList = Object.values(inspectedStudent.hsgExamAttempts || {}).sort((a, b) =>
          (b.lastDoneAt || '').localeCompare(a.lastDoneAt || '')
        );
        const sessionList = inspectedStudent.activityTimeline || [];
        return (
          <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-[#102B54] text-white border border-sky-400/45 rounded-3xl p-5 sm:p-6 w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-blue-400/30 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-black uppercase px-2.5 py-0.5 rounded-full bg-sky-400 text-slate-950">
                      Hồ Sơ Học Tập &amp; Giám Sát Admin
                    </span>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/40 text-emerald-200">
                      ⏰ Vào học gần nhất:{' '}
                      {inspectedStudent.lastEnteredAt
                        ? new Date(inspectedStudent.lastEnteredAt).toLocaleString('vi-VN')
                        : inspectedStudent.lastLoginDate || 'Chưa ghi nhận'}
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-white mt-1.5">
                    {inspectedStudent.name} — Lớp {inspectedStudent.className} ({inspectedStudent.studentCode})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedStudent(null)}
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <div className="p-3 rounded-2xl bg-[#0B1F40] border border-blue-400/30">
                  <div className="text-blue-200">Điểm Tích Lũy</div>
                  <div className="text-xl font-black text-sky-300 mt-0.5">{inspectedStudent.totalMeritPoints || 0}đ</div>
                </div>
                <div className="p-3 rounded-2xl bg-[#0B1F40] border border-blue-400/30">
                  <div className="text-blue-200">Chuyên Đề Đã Ôn</div>
                  <div className="text-xl font-black text-emerald-300 mt-0.5">
                    {topicList.filter(t => t.studied).length}/{topicList.length} CĐ
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#0B1F40] border border-blue-400/30">
                  <div className="text-blue-200">Lượt Thi HSG</div>
                  <div className="text-xl font-black text-amber-300 mt-0.5">
                    {examAttemptList.reduce((acc, e) => acc + (e.attemptCount || 0), 0)} lượt ({examAttemptList.length} mã đề)
                  </div>
                </div>
                <div className="p-3 rounded-2xl bg-[#0B1F40] border border-blue-400/30">
                  <div className="text-blue-200">Thời Gian Học</div>
                  <div className="text-xl font-black text-sky-200 mt-0.5">{inspectedStudent.studyTimeMinutes || 0} phút</div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                {/* 1. CHUYÊN ĐỀ LÝ THUYẾT ĐÃ ÔN & THỜI GIAN TỪNG CHUYÊN ĐỀ */}
                <div>
                  <h4 className="text-xs font-black uppercase text-emerald-300 mb-2">
                    📚 Chuyên đề HSG đã học &amp; Thời gian từng chuyên đề ({topicList.length})
                  </h4>
                  {topicList.length === 0 ? (
                    <div className="p-3.5 rounded-2xl bg-[#0B1F40] border border-blue-400/25 text-xs text-blue-200">
                      Học sinh chưa mở học chuyên đề lý thuyết HSG nào.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {topicList.map(tp => (
                        <div key={tp.topicId} className="p-3 rounded-2xl bg-[#0B1F40] border border-emerald-400/30 flex items-center justify-between gap-3 text-xs">
                          <div>
                            <div className="font-black text-white flex items-center gap-2 flex-wrap">
                              <span>{tp.studied ? '✅' : '⬜'} {tp.topicTitle}</span>
                              {tp.exerciseScore10 !== undefined && (
                                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-200 font-black">
                                  BT bổ sung: {tp.exerciseScore10}/10đ
                                </span>
                              )}
                            </div>
                            <div className="text-blue-200 mt-0.5">
                              Bắt đầu: {new Date(tp.firstStudiedAt).toLocaleString('vi-VN')} • Gần nhất: {new Date(tp.lastStudiedAt).toLocaleString('vi-VN')}
                            </div>
                          </div>
                          <span className="px-3 py-1 rounded-xl bg-amber-400/20 border border-amber-300/40 text-amber-200 font-black shrink-0">
                            ⏱️ {formatDurationCompact(tp.secondsSpent)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 2. ĐỀ THI ĐÃ LÀM & SỐ LẦN LÀM THEO TỪNG MÃ ĐỀ */}
                <div>
                  <h4 className="text-xs font-black uppercase text-amber-300 mb-2">
                    🏆 Thống kê Đề thi HSG theo từng Mã Đề &amp; Số lần làm ({examAttemptList.length} mã đề)
                  </h4>
                  {examAttemptList.length === 0 ? (
                    <div className="p-3.5 rounded-2xl bg-[#0B1F40] border border-blue-400/25 text-xs text-blue-200">
                      Chưa ghi nhận lượt nộp đề HSG theo mã đề.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {examAttemptList.map(ex => (
                        <div key={ex.examCode} className="p-3 rounded-2xl bg-[#0B1F40] border border-amber-400/35 text-xs space-y-1">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="font-black text-white">
                              [{ex.examCode}] {ex.title}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/25 text-emerald-200 font-black">
                              🔁 {ex.attemptCount} lần • Cao nhất: {ex.bestScore10}/10đ
                            </span>
                          </div>
                          <div className="text-blue-200 flex flex-wrap gap-2">
                            {(ex.attempts || []).slice(0, 5).map((at, ai) => (
                              <span key={ai} className="px-2 py-0.5 rounded bg-[#14376D]">
                                Lần {(ex.attempts || []).length - ai}: {at.score10}đ ({at.correct}/{at.total}) lúc {new Date(at.submittedAt).toLocaleString('vi-VN')}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. DANH SÁCH BÀI NỘP CHÍNH THỨC */}
                <div>
                  <h4 className="text-xs font-black uppercase text-sky-200 mb-2">
                    📝 Danh sách bài làm &amp; điểm số đã lưu ({stuSubs.length} bài)
                  </h4>
                  {stuSubs.length === 0 ? (
                    <div className="p-4 rounded-2xl bg-[#0B1F40] border border-blue-400/25 text-xs text-blue-200">
                      Học sinh chưa nộp bài kiểm tra nào.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {stuSubs.map(sub => (
                        <div key={sub.id} className="p-3 rounded-2xl bg-[#0B1F40] border border-blue-400/30 flex items-center justify-between gap-3 text-xs">
                          <div>
                            <div className="font-black text-white">{sub.testTitle}</div>
                            <div className="text-blue-200 mt-0.5">
                              Đúng {sub.correctCount}/{sub.totalQuestions} câu • {new Date(sub.submittedAt).toLocaleString('vi-VN')}
                            </div>
                          </div>
                          <span className="px-3 py-1 rounded-xl bg-blue-500 text-white font-black text-sm shrink-0">
                            {sub.score}/10
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 4. THỜI ĐIỂM VÀO HỌC & NHẬT KÝ HOẠT ĐỘNG */}
                <div>
                  <h4 className="text-xs font-black uppercase text-sky-200 mb-2">
                    🕒 Nhật ký Vào học lúc nào &amp; Hoạt động ({sessionList.length + stuLogs.length} sự kiện)
                  </h4>
                  {sessionList.length === 0 && stuLogs.length === 0 ? (
                    <div className="p-4 rounded-2xl bg-[#0B1F40] border border-blue-400/25 text-xs text-blue-200">
                      Chưa có nhật ký hoạt động.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {sessionList.slice(0, 15).map(sess => (
                        <div key={sess.id} className="p-2.5 rounded-xl bg-[#0B1F40] border border-emerald-400/25 text-xs flex items-center justify-between gap-2">
                          <div>
                            <strong className="text-emerald-300">[{sess.module.toUpperCase()}]</strong>{' '}
                            <span className="text-white font-bold">{sess.detail}</span>
                            {sess.durationSeconds > 0 && (
                              <span className="text-amber-300 ml-1.5">({formatDurationCompact(sess.durationSeconds)})</span>
                            )}
                          </div>
                          <span className="text-[11px] text-blue-200/90 shrink-0">
                            Vào lúc {new Date(sess.enteredAt).toLocaleString('vi-VN')}
                          </span>
                        </div>
                      ))}
                      {stuLogs.slice(0, 15).map(log => (
                        <div key={log.id} className="p-2.5 rounded-xl bg-[#0B1F40] border border-blue-400/25 text-xs flex items-center justify-between gap-2">
                          <div>
                            <strong className="text-white">{log.action}</strong>
                            {log.detail ? <span className="text-blue-200 ml-1.5">— {log.detail}</span> : null}
                          </div>
                          <span className="text-[11px] text-blue-200/80 shrink-0">
                            {new Date(log.timestamp).toLocaleString('vi-VN')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-blue-400/30 pt-3">
                <button
                  type="button"
                  onClick={async () => {
                    const bonusInput = window.prompt(`Nhập số điểm thưởng cộng thêm cho "${inspectedStudent.name}":`, '10');
                    if (!bonusInput) return;
                    const pts = Number(bonusInput);
                    if (!Number.isFinite(pts) || pts <= 0) return;
                    const reason = window.prompt('Lý do cộng điểm:', 'Chăm chỉ học tập và làm bài đầy đủ') || 'Admin thưởng điểm';
                    const res = studentGradebookService.awardTeacherBonus(inspectedStudent.id, pts, reason, 'Admin Thầy Đinh Thành', true);
                    await studentGradebookService.syncToCloud(true);
                    await refreshData();
                    if (res.student) setInspectedStudent({ ...res.student });
                    showToast(res.message);
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-500 hover:bg-blue-400 text-white font-black text-xs cursor-pointer"
                >
                  ⭐ Thưởng Điểm Cho HS
                </button>
                <button
                  type="button"
                  onClick={() => setInspectedStudent(null)}
                  className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        );
      })()}



      {/* ==================== MODAL THÊM LỚP MỚI (NỀN TRẮNG SÁNG) ==================== */}

      {showAddClassModal && (

        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">

          <div className="bg-white border-2 border-blue-300 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4">

            <div className="flex items-center justify-between pb-3 border-b border-blue-100">

              <h3 className="font-black text-blue-950 text-base flex items-center gap-2">

                <FolderPlus className="w-5 h-5 text-blue-700" /> Thêm Lớp Học Mới

              </h3>

              <button onClick={() => setShowAddClassModal(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">

                <X className="w-5 h-5" />

              </button>

            </div>



            <form onSubmit={handleCreateClass} className="space-y-4 text-xs">

              <div>

                <label className="block text-slate-700 font-bold mb-1">Tên lớp (VD: 6A1, 7A2, 8A1, 9A1, 10A1...):</label>

                <input

                  type="text"

                  required

                  placeholder="Nhập tên lớp..."

                  value={newClassName}

                  onChange={(e) => setNewClassName(e.target.value)}

                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"

                />

              </div>



              <div>

                <label className="block text-slate-700 font-bold mb-1">Khối lớp:</label>

                <select

                  value={newClassGrade}

                  onChange={(e) => setNewClassGrade(Number(e.target.value))}

                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"

                >

                  <option value={6}>Khối 6 (THCS)</option>

                  <option value={7}>Khối 7 (THCS)</option>

                  <option value={8}>Khối 8 (THCS)</option>

                  <option value={9}>Khối 9 (THCS)</option>

                  <option value={10}>Khối 10 (THPT)</option>

                  <option value={11}>Khối 11 (THPT)</option>

                  <option value={12}>Khối 12 (THPT)</option>

                </select>

              </div>



              <div>

                <label className="block text-slate-700 font-bold mb-1">Giáo viên chủ nhiệm:</label>

                <input

                  type="text"

                  value={newClassTeacher}

                  onChange={(e) => setNewClassTeacher(e.target.value)}

                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"

                />

              </div>



              <div className="flex justify-end gap-2 pt-2">

                <button

                  type="button"

                  onClick={() => setShowAddClassModal(false)}

                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 cursor-pointer"

                >

                  Hủy

                </button>

                <button

                  type="submit"

                  className="px-5 py-2 rounded-xl bg-blue-700 text-white font-black hover:bg-blue-600 shadow-sm cursor-pointer"

                >

                  Tạo Lớp

                </button>

              </div>

            </form>

          </div>

        </div>

      )}



      {/* ==================== MODAL THÊM 1 HỌC SINH (NỀN TRẮNG SÁNG) ==================== */}

      {showAddStudentModal && (

        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">

          <div className="bg-white border-2 border-blue-300 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4">

            <div className="flex items-center justify-between pb-3 border-b border-blue-100">

              <h3 className="font-black text-blue-950 text-base flex items-center gap-2">

                <UserPlus className="w-5 h-5 text-blue-700" /> Thêm Học Sinh Vào Lớp {currentClassObj?.name}

              </h3>

              <button onClick={() => setShowAddStudentModal(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">

                <X className="w-5 h-5" />

              </button>

            </div>



            <form onSubmit={handleCreateStudent} className="space-y-3 text-xs">

              <div>

                <label className="block text-slate-700 font-bold mb-1">Họ và tên học sinh:</label>

                <input

                  type="text"

                  required

                  placeholder="VD: Nguyễn Văn Nam..."

                  value={studentFormName}

                  onChange={(e) => setStudentFormName(e.target.value)}

                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"

                />

              </div>



              <div className="grid grid-cols-2 gap-3">

                <div>

                  <label className="block text-slate-700 font-bold mb-1">Giới tính:</label>

                  <select

                    value={studentFormGender}

                    onChange={(e) => setStudentFormGender(e.target.value as 'Nam' | 'Nữ')}

                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"

                  >

                    <option value="Nam">Nam</option>

                    <option value="Nữ">Nữ</option>

                  </select>

                </div>

                <div>

                  <label className="block text-slate-700 font-bold mb-1">Số ĐT phụ huynh (nếu có):</label>

                  <input

                    type="text"

                    placeholder="VD: 0988.xxx..."

                    value={studentFormPhone}

                    onChange={(e) => setStudentFormPhone(e.target.value)}

                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"

                  />

                </div>

              </div>



              <div>

                <label className="block text-slate-700 font-bold mb-1">Ghi chú sư phạm:</label>

                <input

                  type="text"

                  placeholder="VD: Chăm chỉ, năng nổ trong giờ học..."

                  value={studentFormNote}

                  onChange={(e) => setStudentFormNote(e.target.value)}

                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"

                />

              </div>



              <div className="flex justify-end gap-2 pt-2">

                <button

                  type="button"

                  onClick={() => setShowAddStudentModal(false)}

                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 cursor-pointer"

                >

                  Hủy

                </button>

                <button

                  type="submit"

                  className="px-5 py-2 rounded-xl bg-blue-700 text-white font-black hover:bg-blue-600 shadow-sm cursor-pointer"

                >

                  Lưu Học Sinh

                </button>

              </div>

            </form>

          </div>

        </div>

      )}



      {/* ==================== MODAL DÁN CẢ LỚP TỪ EXCEL ==================== */}

      {showBulkImportModal && (

        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">

          <div className="bg-white border-2 border-blue-300 rounded-3xl p-6 w-full max-w-lg shadow-2xl space-y-4">

            <div className="flex items-center justify-between pb-3 border-b border-blue-100">

              <h3 className="font-black text-blue-950 text-base flex items-center gap-2">

                <Upload className="w-5 h-5 text-emerald-600" /> Nhập Nhanh Danh Sách Lớp {currentClassObj?.name}

              </h3>

              <button onClick={() => setShowBulkImportModal(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">

                <X className="w-5 h-5" />

              </button>

            </div>



            <p className="text-xs text-slate-600 font-medium leading-relaxed">

              Thầy/Cô chỉ cần copy cột Họ và Tên từ file Excel hoặc Word rồi dán vào ô bên dưới. Hệ thống sẽ tự động tách dòng và tạo mã học sinh tự động:

            </p>



            <textarea

              rows={8}

              placeholder={`Nguyễn Văn An\nTrần Thị Bích\nLê Hoàng Long\nPhạm Quỳnh Chi...`}

              value={bulkImportText}

              onChange={(e) => setBulkImportText(e.target.value)}

              className="w-full p-3.5 rounded-2xl bg-slate-50 border border-slate-300 text-blue-950 font-bold text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"

            />



            <div className="flex justify-between items-center pt-2">

              <span className="text-xs text-slate-600 font-bold">

                Số dòng phát hiện: <span className="font-black text-blue-700">{bulkImportText.split('\n').filter(l => l.trim()).length}</span>

              </span>

              <div className="flex gap-2">

                <button

                  onClick={() => setShowBulkImportModal(false)}

                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 text-xs cursor-pointer"

                >

                  Hủy

                </button>

                <button

                  onClick={handleBulkImport}

                  disabled={!bulkImportText.trim()}

                  className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-black hover:bg-emerald-500 shadow-sm disabled:opacity-50 text-xs flex items-center gap-1.5 cursor-pointer"

                >

                  <Check className="w-4 h-4 text-white" /> Nhập Vào Lớp

                </button>

              </div>

            </div>

          </div>

        </div>

      )}



      {/* ==================== MODAL GHI LỜI PHÊ / NHẬN XÉT ==================== */}

      {feedbackModalSub && (

        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">

          <div className="bg-white border-2 border-blue-300 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4">

            <div className="flex items-center justify-between pb-3 border-b border-blue-100">

              <h3 className="font-black text-blue-950 text-base flex items-center gap-2">

                <MessageSquare className="w-5 h-5 text-blue-700" />

                Lời Phê Cho: {feedbackModalSub.studentName}

              </h3>

              <button onClick={() => setFeedbackModalSub(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">

                <X className="w-5 h-5" />

              </button>

            </div>



            <div className="p-3.5 bg-blue-50 rounded-2xl text-xs space-y-1 border border-blue-100">

              <p className="text-slate-700 font-medium"><span className="text-slate-500">Bài kiểm tra:</span> {feedbackModalSub.testTitle}</p>

              <p className="text-slate-700 font-medium"><span className="text-slate-500">Điểm số:</span> <span className="font-black text-amber-700">{feedbackModalSub.score} điểm</span> ({feedbackModalSub.correctCount}/{feedbackModalSub.totalQuestions} câu)</p>

            </div>



            <div>

              <label className="block text-slate-700 font-bold text-xs mb-1">Lời phê / Nhận xét của Thầy/Cô:</label>

              <textarea

                rows={4}

                placeholder="VD: Em nắm vững từ vựng Unit 1 rất tốt, cần chú ý phát âm đuôi -s/es nhé!"

                value={feedbackText}

                onChange={(e) => setFeedbackText(e.target.value)}

                className="w-full p-3.5 rounded-2xl bg-slate-50 border border-slate-300 text-blue-950 font-medium text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"

              />

            </div>



            <div className="flex justify-end gap-2 pt-2">

              <button

                onClick={() => setFeedbackModalSub(null)}

                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 text-xs cursor-pointer"

              >

                Hủy

              </button>

              <button

                onClick={handleSaveFeedback}

                className="px-5 py-2 rounded-xl bg-blue-700 text-white font-black hover:bg-blue-600 shadow-sm text-xs flex items-center gap-1.5 cursor-pointer"

              >

                <Check className="w-4 h-4 text-white" /> Lưu Lời Phê

              </button>

            </div>

          </div>

        </div>

      )}

    </div>

  );

};

