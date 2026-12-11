import { cloudSyncService, SecurityAlertItem } from '../services/cloudSyncService';
import { isAppMatching, removeDiacritics } from '../services/appMatcher';
import React, { useState, useEffect } from 'react';
import { 
  Crown, 
  BarChart3, 
  X, 
  CheckCircle2, 
  Clock, 
  ShieldAlert, 
  Trash2, 
  Plus, 
  Search, 
  RefreshCw, 
  Key, 
  Phone, 
  Building2, 
  Check, 
  Lock, 
  Unlock,
  Cloud,
  AlertCircle,
  Copy,
  Send,
  MessageCircle,
  FileCode,
  Sparkles,
  Eye,
  EyeOff,
  Laptop,
  Globe,
  UserCheck,
  UserX,
  History,
  ShieldOff,
  Calendar,
  AlertTriangle,
  Megaphone,
  Share2,
  ExternalLink,
  Zap,
  Download,
  ShieldCheck,
  GraduationCap,
  Users,
  LayoutGrid,
  Table as TableIcon,
  ListFilter,
  Smartphone,
  CheckCircle,
  Filter
} from 'lucide-react';
import { BRAND } from '../config/brand';
import { licenseService, LicenseRecord } from '../services/licenseService';
import { AdminStudentGradebook } from './AdminStudentGradebook';
import { AdminHsgApprovalPanel } from './AdminHsgApprovalPanel';
import { hsgRegistrationService } from '../services/hsgRegistrationService';
import { Award } from 'lucide-react';
import { activityTrackingService, MachineProfile, ActivityLogItem, RegistrationRequest, BlockedMachineItem, isAdminMachine, AppQuotaStatItem, EcosystemQuotaSummary, AppInstalledMachineDetail } from '../services/activityTrackingService';
import { generateEd25519Key } from '../services/nlsKeyService';
import { generateExamLicenseKey } from '../services/taodeKeyService';
import { generateBientheLicenseKey } from '../services/bientheKeyService';
import { generateRecordLicenseKey } from '../services/recordKeyService';
import { generateCleanerLicenseKey } from '../services/cleanerKeyService';
import { generateCHVBLicenseKey, buildCHVBZaloMessage } from '../services/chuanhoaVBKeyService';
import { generatePDFLicenseKey, buildPDFZaloMessage } from '../services/pdfSuiteKeyService';
import { generateTHCS8MLicenseKey, SUBJECT_MAP } from '../services/taoDeTHCS8MonKeyService';
import { generateLSTHCSLicenseKey, buildLSTHCSZaloMessage } from '../services/taodeLichSuTHCSKeyService';
import { generateExam15PLicenseKey } from '../services/taode15pKeyService';
import { generateSmartListeningLicenseKey } from '../services/smartListeningKeyService';
import { systemMaintenanceService } from '../services/systemMaintenanceService';

interface AdminDashboardProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ isOpen, onClose }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [showPin, setShowPin] = useState(false);

  // State Khóa Web (Tạm dừng nâng cấp)
  const [isMaintenanceLocked, setIsMaintenanceLocked] = useState<boolean>(() => systemMaintenanceService.isMaintenanceLocked());
  const [isTogglingMaintenance, setIsTogglingMaintenance] = useState<boolean>(false);

  // Tab chuyển đổi giữa Marketing, Tracking, TTS, NLS-AI, Tạo Đề Tiếng Anh, Sinh 3 Đề Biến Thể, Screen Record V2, Cleaner Pro, Chuẩn Hóa VB, PDF Suite, Tạo Đề 8 Môn THCS, MathStudio, Tạo Đề 15P Tiếng Anh, Security Alerts
  const [userRole, setUserRole] = useState<'ADMIN' | 'SUB_ADMIN' | null>(null);
  const [currentAdminName, setCurrentAdminName] = useState<string>('');
  const [adminTab, setAdminTab] = useState<'key_gen' | 'tracking' | 'students' | 'hsg_approval' | 'system' | 'tts' | 'nls' | 'taode' | 'bienthe' | 'record' | 'cleaner' | 'chuanhoavb' | 'pdfsuite' | 'thcs8m' | 'mathstudio' | 'de15p' | 'security'>('key_gen');
  const [hsgPendingCount, setHsgPendingCount] = useState<number>(() => hsgRegistrationService.getPendingCount());
  const [systemSubTab, setSystemSubTab] = useState<'quota' | 'stats' | 'machines' | 'security'>('quota');
  
  // State Tab Marketing & Quảng cáo tự động Việt Nam
  const [marketingTopic, setMarketingTopic] = useState<'ALL' | 'ENG' | '8MON' | 'WORD' | 'BIENTHE' | 'PDF'>('ALL');
  const [isCopiedMarketingPost, setIsCopiedMarketingPost] = useState(false);
  const [isPingingIndexNow, setIsPingingIndexNow] = useState(false);
  const [pingStatusMsg, setPingStatusMsg] = useState('');
  const [trackedMachines, setTrackedMachines] = useState<MachineProfile[]>([]);
  const [trackingSubTab, setTrackingSubTab] = useState<'requests' | 'quota' | 'stats' | 'machines'>('requests');
  const [ecosystemQuota, setEcosystemQuota] = useState<EcosystemQuotaSummary | null>(null);
  const [quotaSearch, setQuotaSearch] = useState('');
  const [quotaCatFilter, setQuotaCatFilter] = useState<'ALL' | 'tienganh' | 'toan' | 'tienich' | 'chung'>('ALL');
  const [selectedQuotaApp, setSelectedQuotaApp] = useState<AppQuotaStatItem | null>(null);
  const [showQuotaDetailModal, setShowQuotaDetailModal] = useState(false);
  const [machineDetailSearch, setMachineDetailSearch] = useState('');
  const [activityLogs, setActivityLogs] = useState<ActivityLogItem[]>([]);
  const [registrationRequests, setRegistrationRequests] = useState<RegistrationRequest[]>([]);
  const [webStats, setWebStats] = useState<any>(null);
  const [blockedMachines, setBlockedMachines] = useState<BlockedMachineItem[]>([]);
  const [logSearch, setLogSearch] = useState('');
  const [reqFilter, setReqFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{ type: 'success' | 'error' | 'loading'; title: string; message: string } | null>(null);
  const [activationSuccessData, setActivationSuccessData] = useState<{
    machineId: string;
    teacherName: string;
    phone?: string;
    packageLabel: string;
    daysRemaining: number;
    expDate: string;
    licenseKey: string;
    zaloMsg: string;
    reviewer: string;
  } | null>(null);
  const [copiedSuccessKey, setCopiedSuccessKey] = useState(false);
  const [copiedSuccessZalo, setCopiedSuccessZalo] = useState(false);
  const [regSearchTerm, setRegSearchTerm] = useState('');
  const [regAppFilter, setRegAppFilter] = useState('ALL');
  const [regSortBy, setRegSortBy] = useState<'newest' | 'name_asc' | 'school'>('newest');

  // Chế độ xem thành viên: Trên điện thoại (< 768px) mặc định 'cards' (Dạng Thẻ) để nút duyệt to rõ, trên máy tính có thể chọn 'table'
  const [regViewMode, setRegViewMode] = useState<'cards' | 'table'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('gvai_admin_reg_view_mode');
      if (saved === 'cards' || saved === 'table') return saved;
    }
    return 'table'; // Mặc định bảng danh sách gọn gàng chuẩn Excel theo yêu cầu Admin
  });

  // Modal Hồ Sơ Chi Tiết & Kích Hoạt Nhanh cho từng thành viên
  const [quickModalReq, setQuickModalReq] = useState<(RegistrationRequest & { issueNumber?: number }) | null>(null);
  const [quickModalPkg, setQuickModalPkg] = useState<'1YEAR' | '2YEAR' | '3YEAR' | 'LIFETIME'>('1YEAR');
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);
  const [isCloudSyncing, setIsCloudSyncing] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<string>(() => new Date().toLocaleTimeString('vi-VN'));

  const handleCopyTextWithNotice = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedNotice(label);
    setTimeout(() => setCopiedNotice(null), 2500);
  };

  const handleToggleViewMode = (mode: 'cards' | 'table') => {
    setRegViewMode(mode);
    if (typeof window !== 'undefined') {
      localStorage.setItem('gvai_admin_reg_view_mode', mode);
    }
  };

  // State Form Duyệt & Cấp Key Trực Tiếp (Mặc định mở sẵn để Admin trên điện thoại thấy ngay lập tức)
  const [directMid, setDirectMid] = useState('');
  const [directName, setDirectName] = useState('');
  const [directPhone, setDirectPhone] = useState('');
  const [directSchool, setDirectSchool] = useState('');
  const [directAppId, setDirectAppId] = useState('taode_thpt_congnghe');
  const [directPkg, setDirectPkg] = useState<'1YEAR' | '2YEAR' | '3YEAR' | 'LIFETIME'>('1YEAR');
  const [isDirectApproving, setIsDirectApproving] = useState(false);
  const [showDirectForm, setShowDirectForm] = useState(true);
  const [showKeyGenDropdown, setShowKeyGenDropdown] = useState(false);
  const [showIphoneQrModal, setShowIphoneQrModal] = useState(false);

  // Tự động nhận diện ứng dụng từ tiền tố mã máy tính khi nhập hoặc dán
  const handleDirectMidChange = (val: string) => {
    const up = val.toUpperCase().trim();
    setDirectMid(up);
    if (up.includes('TECHPT') || up.includes('CONGNGHEPT')) setDirectAppId('taode_thpt_congnghe');
    else if (up.includes('MATHPT') || up.includes('TOANPT')) setDirectAppId('taode_thpt_toan');
    else if (up.includes('PHYPT') || up.includes('VATLIPT') || up.includes('VATLYPT')) setDirectAppId('taode_thpt_vatli');
    else if (up.includes('CHMPT') || up.includes('HOAPT')) setDirectAppId('taode_thpt_hoa');
    else if (up.includes('BIOPT') || up.includes('SINHPT')) setDirectAppId('taode_thpt_sinh');
    else if (up.includes('INFPT') || up.includes('TINPT')) setDirectAppId('taode_thpt_tin');
    else if (up.includes('HISPT') || up.includes('LICHSUPT')) setDirectAppId('taode_thpt_lichsu');
    else if (up.includes('GEOPT') || up.includes('DIALIPT')) setDirectAppId('taode_thpt_diali');
    else if (up.includes('GDKTPT')) setDirectAppId('taode_thpt_gdktpl');
    else if (up.includes('LITPT') || up.includes('NGUVANPT')) setDirectAppId('taode_thpt_nguvan');
    else if (up.includes('ENGPT')) setDirectAppId('taode_thpt_tienganh');
    else if (up.includes('KHTN') || up.startsWith('KHTN-DVT-')) setDirectAppId('taode_khtn_thcs');
    else if (up.includes('ENGCS') || up.startsWith('DVT-ENG-') || up.startsWith('ENG-DVT-') || up.includes('ENG-DVT')) setDirectAppId('taode_tienganh_thcs');
    else if (up.includes('ENG15')) setDirectAppId('taode_15p');
    else if (up.includes('LSTHCS') || up.includes('LS-DVT') || up.startsWith('LS-DVT-')) setDirectAppId('taode_lichsu_thcs');
    else if (up.includes('ENGPRI') || up.includes('TIEUHOC') || up.includes('ENG-TH') || up.includes('PRI')) setDirectAppId('taode_tieuhoc_tienganh');
    else if (up.includes('THCS8M')) setDirectAppId('taode_thcs_8m');
    else if (up.includes('NLS')) setDirectAppId('nls_ai_thcs');
    else if (up.includes('MATH')) setDirectAppId('math_studio');
    else if (up.includes('BIENTHE')) setDirectAppId('sinh_de_bien_the');
    else if (up.includes('CHVB')) setDirectAppId('chuan_hoa_vb');
    else if (up.includes('CLEANER')) setDirectAppId('cleaner_pro');
    else if (up.includes('PDF')) setDirectAppId('pdf_suite');
    else if (up.includes('RECORD')) setDirectAppId('screen_record');
    else if (up.startsWith('MB-') || up.includes('TTS') || up.includes('LISTEN')) setDirectAppId('smart_listening_tts');
  };

  const handlePasteToDirectMid = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        handleDirectMidChange(text);
      }
    } catch {
      // Fallback nếu trình duyệt chặn quyền đọc clipboard
    }
  };

  // State Tab Cảnh Báo Xâm Nhập & Chống Bẻ Khóa
  const [securityAlerts, setSecurityAlerts] = useState<SecurityAlertItem[]>([]);
  const [isLoadingAlerts, setIsLoadingAlerts] = useState<boolean>(false);
  const [securitySearch, setSecuritySearch] = useState<string>('');
  const [securityFilter, setSecurityFilter] = useState<'ALL' | 'UNRESOLVED' | 'BLOCKED' | 'CRITICAL'>('ALL');
  const [selectedAlertForEvidence, setSelectedAlertForEvidence] = useState<SecurityAlertItem | null>(null);
  const [copiedEvidence, setCopiedEvidence] = useState<boolean>(false);



  const [licenses, setLicenses] = useState<LicenseRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [loading, setLoading] = useState(false);

  // Modal tạo key mới (Smart Listening Pro)
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newMid, setNewMid] = useState('');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newSchool, setNewSchool] = useState('');
  const [newPkg, setNewPkg] = useState<'1YEAR' | '2YEAR' | 'LIFETIME'>('LIFETIME');

  // Modal cấu hình Supabase
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [supabaseUrl, setSupabaseUrl] = useState('');
  const [supabaseKey, setSupabaseKey] = useState('');
  const [configSuccess, setConfigSuccess] = useState(false);

  // State cho Tool Tạo Key Ed25519 (NLS-AI THCS V2)
  const [nlsMid, setNlsMid] = useState('');
  const [nlsYears, setNlsYears] = useState<number>(99);
  const [nlsKeyResult, setNlsKeyResult] = useState('');
  const [nlsZaloMsg, setNlsZaloMsg] = useState('');
  const [nlsGenError, setNlsGenError] = useState('');
  const [nlsCopiedKey, setNlsCopiedKey] = useState(false);
  const [nlsCopiedMsg, setNlsCopiedMsg] = useState(false);
  const [nlsHistory, setNlsHistory] = useState<Array<{
    mid: string;
    key: string;
    expDate: string;
    plan: string;
    createdAt: string;
  }>>([]);

  // State cho Tool Tạo Key Bản Quyền - Tạo Đề Tiếng Anh (CV 7991 & THPT)
  const [examMid, setExamMid] = useState('');
  const [examLevel, setExamLevel] = useState<'THCS' | 'THPT' | 'TIEUHOC'>('THPT');
  const [examPackage, setExamPackage] = useState<'1year' | '2year' | 'lifetime'>('lifetime');
  const [examKeyResult, setExamKeyResult] = useState('');
  const [examZaloMsg, setExamZaloMsg] = useState('');
  const [examGenError, setExamGenError] = useState('');
  const [examCopiedKey, setExamCopiedKey] = useState(false);
  const [examCopiedMsg, setExamCopiedMsg] = useState(false);
  const [examHistory, setExamHistory] = useState<Array<{
    mid: string;
    key: string;
    expDate: string;
    plan: string;
    createdAt: string;
  }>>([]);

  // State cho Tool Tạo Key Bản Quyền - Sinh 3 Đề Biến Thể VIP (V1)
  const [bientheMid, setBientheMid] = useState('');
  const [bienthePackage, setBienthePackage] = useState<'1year' | '2year' | 'lifetime'>('lifetime');
  const [bientheKeyResult, setBientheKeyResult] = useState('');
  const [bientheZaloMsg, setBientheZaloMsg] = useState('');
  const [bientheGenError, setBientheGenError] = useState('');
  const [bientheCopiedKey, setBientheCopiedKey] = useState(false);
  const [bientheCopiedMsg, setBientheCopiedMsg] = useState(false);
  const [bientheHistory, setBientheHistory] = useState<Array<{
    mid: string;
    key: string;
    expDate: string;
    plan: string;
    createdAt: string;
  }>>([]);

  // State cho Tool Tạo Key Bản Quyền - Screen Record Pro V2
  const [recordMid, setRecordMid] = useState('');
  const [recordPackage, setRecordPackage] = useState<'1year' | '2year' | 'lifetime'>('lifetime');
  const [recordKeyResult, setRecordKeyResult] = useState('');
  const [recordZaloMsg, setRecordZaloMsg] = useState('');
  const [recordGenError, setRecordGenError] = useState('');
  const [recordCopiedKey, setRecordCopiedKey] = useState(false);
  const [recordCopiedMsg, setRecordCopiedMsg] = useState(false);
  const [recordHistory, setRecordHistory] = useState<Array<{
    mid: string;
    key: string;
    expDate: string;
    plan: string;
    createdAt: string;
  }>>([]);

  // State cho Tool Tạo Key Bản Quyền - Đinh Thành Cleaner Pro v4.5 VIP
  const [cleanerMid, setCleanerMid] = useState('');
  const [cleanerPackage, setCleanerPackage] = useState<'1year' | '2year' | 'lifetime'>('lifetime');
  const [cleanerKeyResult, setCleanerKeyResult] = useState('');
  const [cleanerZaloMsg, setCleanerZaloMsg] = useState('');
  const [cleanerGenError, setCleanerGenError] = useState('');
  const [cleanerCopiedKey, setCleanerCopiedKey] = useState(false);
  const [cleanerCopiedMsg, setCleanerCopiedMsg] = useState(false);
  const [cleanerHistory, setCleanerHistory] = useState<Array<{
    mid: string;
    key: string;
    expDate: string;
    plan: string;
    createdAt: string;
  }>>([]);

  // State cho Tool Tạo Key Bản Quyền - Chuẩn Hóa Văn Bản Hành Chính AI (NĐ 30/2020)
  const [chvbMid, setChvbMid] = useState('');
  const [chvbPackage, setChvbPackage] = useState<'1year' | '2year' | 'lifetime'>('lifetime');
  const [chvbKeyResult, setChvbKeyResult] = useState('');
  const [chvbZaloMsg, setChvbZaloMsg] = useState('');
  const [chvbGenError, setChvbGenError] = useState('');
  const [chvbCopiedKey, setChvbCopiedKey] = useState(false);
  const [chvbCopiedMsg, setChvbCopiedMsg] = useState(false);
  const [chvbHistory, setChvbHistory] = useState<Array<{
    mid: string;
    key: string;
    expDate: string;
    plan: string;
    createdAt: string;
  }>>([]);

  // State cho Tool Tạo Key Bản Quyền - PDF Suite Pro (Tách - Gộp - Xóa Trang Trắng AI)
  const [pdfMid, setPdfMid] = useState('');
  const [pdfPackage, setPdfPackage] = useState<'1year' | '2year' | 'lifetime'>('lifetime');
  const [pdfKeyResult, setPdfKeyResult] = useState('');
  const [pdfZaloMsg, setPdfZaloMsg] = useState('');
  const [pdfGenError, setPdfGenError] = useState('');
  const [pdfCopiedKey, setPdfCopiedKey] = useState(false);
  const [pdfCopiedMsg, setPdfCopiedMsg] = useState(false);
  const [pdfHistory, setPdfHistory] = useState<Array<{
    mid: string;
    key: string;
    expDate: string;
    plan: string;
    createdAt: string;
  }>>([]);

  // State cho Tool Tạo Key Bản Quyền - Smart Listening Pro (Tạo Bài Nghe SGK)
  const [ttsMid, setTtsMid] = useState('');
  const [ttsPackage, setTtsPackage] = useState<'1year' | '2year' | 'lifetime'>('lifetime');
  const [ttsKeyResult, setTtsKeyResult] = useState('');
  const [ttsZaloMsg, setTtsZaloMsg] = useState('');
  const [ttsGenError, setTtsGenError] = useState('');
  const [ttsCopiedKey, setTtsCopiedKey] = useState(false);
  const [ttsCopiedMsg, setTtsCopiedMsg] = useState(false);
  const [ttsHistory, setTtsHistory] = useState<Array<{
    mid: string;
    key: string;
    expDate: string;
    plan: string;
    createdAt: string;
  }>>([]);

  // State cho Tool Tạo Key Bản Quyền - Trung Tâm Tạo Đề THCS (8 Môn) (CV 7991)
  const [thcs8mMid, setThcs8mMid] = useState('');
  const [thcs8mScope, setThcs8mScope] = useState<string>('ALL');
  const [thcs8mPackage, setThcs8mPackage] = useState<'1year' | '2year' | 'lifetime'>('lifetime');
  const [thcs8mKeyResult, setThcs8mKeyResult] = useState('');
  const [thcs8mZaloMsg, setThcs8mZaloMsg] = useState('');
  const [thcs8mGenError, setThcs8mGenError] = useState('');
  const [thcs8mCopiedKey, setThcs8mCopiedKey] = useState(false);
  const [thcs8mCopiedMsg, setThcs8mCopiedMsg] = useState(false);
  const [thcs8mHistory, setThcs8mHistory] = useState<Array<{
    mid: string;
    scope: string;
    key: string;
    expDate: string;
    plan: string;
    createdAt: string;
  }>>([]);

  // State cho Tool Tạo Key Ed25519 - Đinh Thành MathStudio 2026+ Pro
  const [mathMid, setMathMid] = useState('');
  const [mathYears, setMathYears] = useState<number>(99);
  const [mathKeyResult, setMathKeyResult] = useState('');
  const [mathZaloMsg, setMathZaloMsg] = useState('');
  const [mathGenError, setMathGenError] = useState('');
  const [mathCopiedKey, setMathCopiedKey] = useState(false);
  const [mathCopiedMsg, setMathCopiedMsg] = useState(false);
  const [mathHistory, setMathHistory] = useState<Array<{
    mid: string;
    key: string;
    expDate: string;
    plan: string;
    createdAt: string;
  }>>([]);

  // State cho Tool Tạo Key Bản Quyền - Tạo Đề 15 Phút Tiếng Anh (Global Success - 48 Units)
  const [de15pMid, setDe15pMid] = useState('');
  const [de15pPackage, setDe15pPackage] = useState<'1year' | '2year' | 'lifetime'>('lifetime');
  const [de15pKeyResult, setDe15pKeyResult] = useState('');
  const [de15pZaloMsg, setDe15pZaloMsg] = useState('');
  const [de15pGenError, setDe15pGenError] = useState('');
  const [de15pCopiedKey, setDe15pCopiedKey] = useState(false);
  const [de15pCopiedMsg, setDe15pCopiedMsg] = useState(false);
  const [de15pHistory, setDe15pHistory] = useState<Array<{
    mid: string;
    key: string;
    expDate: string;
    plan: string;
    createdAt: string;
  }>>([]);

  const [trackingSearch, setTrackingSearch] = useState('');

  // Hỗ trợ 2 cấp tài khoản quản trị bảo mật cao qua SHA-256 (Ẩn tuyệt đối khỏi giao diện & mã nguồn client):
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = pinInput.trim();
    if (systemMaintenanceService.verifyAdminPassword(cleanPin)) {
      setIsAuthenticated(true);
      setUserRole('ADMIN');
      setCurrentAdminName('Tác giả Đinh Thành (Admin)');
      setAdminTab('key_gen');
      setPinError(false);
      loadTrackingData();
      loadData();
    } else if (systemMaintenanceService.verifySubAdminPassword(cleanPin)) {
      setIsAuthenticated(true);
      setUserRole('SUB_ADMIN');
      setCurrentAdminName('Thầy Nguyễn Văn Tiềm - Phó Quản trị');
      setAdminTab('key_gen');
      setTrackingSubTab('requests');
      setPinError(false);
      loadTrackingData();
      loadData();
    } else {
      setPinError(true);
    }
  };

  const loadTrackingData = async () => {
    setIsCloudSyncing(true);
    // Tự động dọn sạch triệt để mọi mã test demo rác cũ (GV-TEST-9999, Thầy Nguyễn Văn An...)
    const DEMO_TEST_IDS = ['GV-TEST-9999', 'GV-TEST', 'GV-A7B8-90F1', 'GV-8F22-A109'];
    activityTrackingService.unblockMachine('GV-33B3-4A70');
    try {
      const rawR = localStorage.getItem('gvai_registration_requests');
      if (rawR) {
        const parsed = JSON.parse(rawR);
        const filtered = parsed.filter((x: any) => !isAdminMachine(x.machineId) && !DEMO_TEST_IDS.includes(x.machineId) && x.fullName !== 'Thầy Nguyễn Văn An');
        localStorage.setItem('gvai_registration_requests', JSON.stringify(filtered));
      }
      const rawM = localStorage.getItem('gvai_all_tracked_machines');
      if (rawM) {
        const parsed = JSON.parse(rawM);
        const filtered = parsed.filter((x: any) => !isAdminMachine(x.machineId) && !DEMO_TEST_IDS.includes(x.machineId) && x.fullName !== 'Thầy Nguyễn Văn An');
        localStorage.setItem('gvai_all_tracked_machines', JSON.stringify(filtered));
      }
      const rawB = localStorage.getItem('gvai_blocked_machines');
      if (rawB) {
        const parsed = JSON.parse(rawB);
        const filtered = parsed.filter((x: any) => !isAdminMachine(x.machineId));
        localStorage.setItem('gvai_blocked_machines', JSON.stringify(filtered));
      }
    } catch {}

    let list = activityTrackingService.getAllTrackedMachines();
    list = list.filter(m => !DEMO_TEST_IDS.includes(m.machineId) && m.fullName !== 'Thầy Nguyễn Văn An');
    setTrackedMachines(list);
    setActivityLogs(activityTrackingService.getActivityLogs().filter(l => !DEMO_TEST_IDS.includes(l.machineId)));

    // 1. Lấy đơn từ Local Storage
    let localRegs = activityTrackingService.getAllRegistrations();

    // 2. ĐỒNG BỘ ĐƠN ĐĂNG KÝ TRỰC TIẾP TỪ CLOUD (TOÀN QUỐC)
    try {
      const cloudRegs = await cloudSyncService.fetchRegistrationsFromCloud();
      if (cloudRegs.length > 0) {
        const mergedMap = new Map<string, any>();
        // Key kết hợp (machineId + appId): Mỗi máy đăng ký app nào thì quản lý app đó
        // Ưu tiên tuyệt đối đơn PENDING (Chờ duyệt / Xin gia hạn) để Admin nhận thông báo
        for (const cr of cloudRegs) {
          const k = `${cr.machineId}__${cr.appId || cr.appName || 'all'}`;
          mergedMap.set(k, cr);
        }
        for (const lr of localRegs) {
          const k = `${lr.machineId}__${lr.appId || lr.appName || 'all'}`;
          if (!mergedMap.has(k)) {
            mergedMap.set(k, lr);
          } else {
            const prev = mergedMap.get(k);
            // Nếu local đã DUYỆT hoặc CẤP PRO, luôn ưu tiên trạng thái APPROVED của local tránh bị lag cache Cloud
            if (lr.status === 'APPROVED') {
              mergedMap.set(k, {
                ...prev,
                ...lr,
                status: 'APPROVED',
                issueNumber: prev.issueNumber || lr.issueNumber
              });
            } else if (lr.status === 'REJECTED' && prev.status !== 'APPROVED') {
              mergedMap.set(k, { ...prev, status: 'REJECTED' });
            }
          }
        }
        localRegs = Array.from(mergedMap.values());
      }
    } catch (e) {
      console.warn('Lỗi kết nối Cloud:', e);
    }

    // Lọc sạch dứt điểm thành viên demo
    localRegs = localRegs.filter(r => !DEMO_TEST_IDS.includes(r.machineId) && r.fullName !== 'Thầy Nguyễn Văn An');

    setRegistrationRequests(localRegs);
    setWebStats(activityTrackingService.getWebStats());
    setEcosystemQuota(activityTrackingService.getEcosystemQuotaStats());

    // 3. Đồng bộ danh sách máy bị khóa từ Cloud
    try {
      const cloudBlocked = await cloudSyncService.fetchBlockedMachinesFromCloud();
      const localBlocked = activityTrackingService.getBlockedMachines();
      const allBlocked = [...cloudBlocked];
      for (const lb of localBlocked) {
        if (!allBlocked.some(b => b.machineId === lb.machineId)) {
          allBlocked.push(lb);
        }
      }
      setBlockedMachines(allBlocked);
    } catch {
      setBlockedMachines(activityTrackingService.getBlockedMachines());
    }

    // 4. Đồng bộ Cảnh báo Xâm nhập & Phá khóa từ Cloud
    try {
      setIsLoadingAlerts(true);
      const alerts = await cloudSyncService.fetchSecurityAlertsFromCloud();
      setSecurityAlerts(alerts);
    } catch (e) {
      console.warn('Lỗi tải cảnh báo an ninh:', e);
    } finally {
      setIsLoadingAlerts(false);
    }

    // 5. Đồng bộ số đơn đăng ký ôn thi HSG đang chờ duyệt
    try {
      const hsgList = await hsgRegistrationService.fetchAllForAdmin();
      setHsgPendingCount(hsgList.filter(r => r.status === 'PENDING').length);
    } catch {}
  };

  // Hàm Khóa / Mở Khóa Tài Khoản và Thiết Bị Trực Tiếp
  const handleToggleLockMachine = async (machineId: string, isCurrentlyBlocked: boolean) => {
    const cleanMid = machineId.trim().toUpperCase();
    const reviewer = currentAdminName || 'Tác giả Đinh Thành (Admin)';
    
    if (isCurrentlyBlocked) {
      if (window.confirm(`Thầy có muốn MỞ KHÓA truy cập cho máy [${cleanMid}] không?`)) {
        activityTrackingService.unblockMachine(cleanMid);
        setBlockedMachines(prev => prev.filter(b => b.machineId !== cleanMid));
        setActionNotice({
          type: 'success',
          title: 'Đã Mở Khóa Thiết Bị!',
          message: `Máy [${cleanMid}] đã được mở khóa và có thể sử dụng lại bình thường.`
        });
      }
    } else {
      if (window.confirm(`Thầy có chắc chắn muốn KHÓA TÀI KHOẢN máy [${cleanMid}]?\n\nSau khi khóa, máy này sẽ bị CHẶN HOÀN TOÀN, không thể mở hoặc kích hoạt các ứng dụng trong hệ thống.`)) {
        activityTrackingService.blockMachine(cleanMid, `Khóa bởi ${reviewer}`);
        setBlockedMachines(prev => [
          ...prev.filter(b => b.machineId !== cleanMid),
          {
            machineId: cleanMid,
            blockedAt: new Date().toLocaleString('vi-VN'),
            reason: `Khóa bởi ${reviewer}`,
            fullName: 'Giáo viên',
            schoolUnit: ''
          }
        ]);
        try {
          await cloudSyncService.blockMachineOnCloud(cleanMid, reviewer, 'Khóa quản trị từ Web Admin');
        } catch (e) {
          console.warn('Lỗi đồng bộ khóa Cloud:', e);
        }
        setActionNotice({
          type: 'error',
          title: 'Đã Khóa Máy Thành Công!',
          message: `Máy [${cleanMid}] đã bị khóa quyền truy cập hoàn toàn.`
        });
      }
    }
  };

  // Hàm Xóa Triệt Để Đơn Đăng Ký (Biến mất ngay lập tức trong 0.01s trên UI và Cloud)
  const handleDeleteRegistration = async (id: string, machineId: string, issueNumber?: number) => {
    if (window.confirm(`Thầy có chắc chắn muốn XÓA VĨNH VIỄN đơn đăng ký của máy [${machineId}]?\n\nSau khi xóa, đơn này sẽ BIẾN MẤT NGAY TỨC THÌ khỏi hệ thống để có thể đăng ký mới.`)) {
      // 1. CẬP NHẬT STATE BIẾN MẤT TỨC KHẮC TRONG 0.01 GIÂY
      setRegistrationRequests(prev => prev.filter(r => r.id !== id));

      // 2. Xóa trong localStorage đơn đăng ký
      const rawR = localStorage.getItem('gvai_registration_requests');
      if (rawR) {
        try {
          const list = JSON.parse(rawR);
          localStorage.setItem('gvai_registration_requests', JSON.stringify(list.filter((x: any) => x.id !== id)));
        } catch {}
      }

      // 3. Đóng và gán nhãn status:deleted trên Cloud
      if (issueNumber) {
        try {
          await cloudSyncService.deleteRegistrationOnCloud(issueNumber, machineId);
        } catch (e) {
          console.error(e);
        }
      }

      await loadTrackingData();
      setActionNotice({
        type: 'success',
        title: 'Đã Xóa Đơn Đăng Ký',
        message: `Đã xóa vĩnh viễn đơn đăng ký của máy [${machineId}]. Đơn đã biến mất hoàn toàn!`
      });
    }
  };

  // HÀM KÍCH HOẠT THEO NĂM CHÍNH THỨC CỦA ADMIN (1 NĂM, 2 NĂM, 3 NĂM, TRỌN ĐỜI)
  const handleActivateMachineByYear = async (
    machineId: string,
    pkg: '1YEAR' | '2YEAR' | '3YEAR' | 'TRIAL_5' | 'LIFETIME' = '1YEAR',
    options?: {
      issueNumber?: number;
      fullName?: string;
      schoolUnit?: string;
      phoneNumber?: string;
      appId?: string;
      appName?: string;
      reqId?: string;
    }
  ) => {
    const cleanMid = (machineId || '').trim().toUpperCase();
    if (!cleanMid) {
      setActionNotice({ type: 'error', title: 'Thiếu thông tin', message: 'Vui lòng cung cấp Mã máy cần kích hoạt!' });
      return;
    }

    const opKey = `${cleanMid}_${pkg}`;
    setApprovingId(opKey);

    const years = pkg === '3YEAR' ? 3 : pkg === '2YEAR' ? 2 : pkg === 'LIFETIME' ? 99 : 1;
    const durationDays = years === 99 ? 36500 : years * 365;
    const pkgLabel = pkg === 'LIFETIME' ? 'Bản quyền Trọn Đời' : pkg === '3YEAR' ? 'Gói 3 Năm Pro' : pkg === '2YEAR' ? 'Gói 2 Năm VIP' : pkg === 'TRIAL_5' ? 'Dùng thử 5 lần' : 'Gói 1 Năm';
    const expDateObj = new Date(Date.now() + durationDays * 86400 * 1000);
    const targetExpDate = `${expDateObj.getDate().toString().padStart(2, '0')}/${(expDateObj.getMonth() + 1).toString().padStart(2, '0')}/${expDateObj.getFullYear()}`;

    setActionNotice({
      type: 'loading',
      title: 'Đang Xử Lý Kích Hoạt...',
      message: `Đang cấp phép [${pkgLabel}] cho máy [${cleanMid}] và đồng bộ lên GitHub Cloud...`
    });

    try {
      const reviewer = currentAdminName || (userRole === 'SUB_ADMIN' ? 'Cô Mai Tình - Phó Quản trị' : 'Tác giả Đinh Thành (Admin)');
      const effectiveFullName = options?.fullName || 'Thầy/Cô Giáo viên';
      const effectivePhone = options?.phoneNumber || '';
      const effectiveSchool = options?.schoolUnit || '';
      const effectiveAppId = options?.appId || 'nls_ai_thcs';
      const effectiveAppName = options?.appName || 'Tích Hợp NLS - AI THCS';

      // 1. Sinh Mã Key Ed25519 được ký số an toàn
      let licenseKey = '';
      let expDateStr = '';
      let zaloMsg = '';
      try {
        const cleanMidUpper = cleanMid.toUpperCase();
        
        // A. Smart Listening Pro (Text To Speech)
        if (effectiveAppId.includes('listening') || effectiveAppId.includes('tts') || effectiveAppId.includes('nghe') || effectiveAppName.toLowerCase().includes('listening') || effectiveAppName.toLowerCase().includes('nghe') || cleanMidUpper.startsWith('MB-')) {
          const ttsPkg = years === 99 ? 'lifetime' : years === 3 ? '3year' : years === 2 ? '2year' : '1year';
          const genRes = await generateSmartListeningLicenseKey(cleanMid, ttsPkg as any);
          licenseKey = genRes.key;
          expDateStr = genRes.expiryDateStr;
          zaloMsg = `Kính gửi Thầy/Cô,\nTác giả Đinh Thành, ĐT: 0915.213717 (0915.213717) xin gửi Mã kích hoạt Bản quyền Smart Listening Pro:\n\n• Mã máy: ${cleanMid}\n• Gói: ${genRes.packageName}\n• Hạn dùng: ${genRes.expiryDateStr}\n• MÃ KÍCH HOẠT PRO:\n${genRes.key}\n\nChúc Thầy/Cô sử dụng phần mềm hiệu quả!`;
        }
        // B. Chuẩn Hóa Văn Bản AI
        else if (effectiveAppId.includes('chvb') || effectiveAppId.includes('chuan_hoa_vb') || cleanMidUpper.includes('CHVB')) {
          const pkgType = years === 99 ? 'lifetime' : years === 3 ? '3year' : years === 2 ? '2year' : '1year';
          const keyStr = await generateCHVBLicenseKey(cleanMid, pkgType as any);
          licenseKey = keyStr;
          expDateStr = targetExpDate;
          zaloMsg = buildCHVBZaloMessage(cleanMid, keyStr, pkgLabel);
        }
        // C. PDF Suite Pro
        else if (effectiveAppId.includes('pdf') || cleanMidUpper.includes('PDF')) {
          const pkgType = years === 99 ? 'lifetime' : years === 3 ? '3year' : years === 2 ? '2year' : '1year';
          const keyStr = await generatePDFLicenseKey(cleanMid, pkgType as any);
          licenseKey = keyStr;
          expDateStr = targetExpDate;
          zaloMsg = buildPDFZaloMessage(cleanMid, keyStr, pkgLabel);
        }
        // D. Cleaner Pro
        else if (effectiveAppId.includes('cleaner') || cleanMidUpper.includes('CLEANER')) {
          const pkgType = years === 99 ? 'lifetime' : years === 3 ? '3year' : years === 2 ? '2year' : '1year';
          const keyStr = await generateCleanerLicenseKey(cleanMid, pkgType as any);
          licenseKey = keyStr;
          expDateStr = targetExpDate;
          zaloMsg = `Kính gửi Thầy/Cô,\nTác giả Đinh Thành, ĐT: 0915.213717 (0915.213717) xin gửi Mã kích hoạt Bản quyền Cleaner Pro v4.5:\n\n• Mã máy: ${cleanMid}\n• Gói: ${pkgLabel}\n• Hạn dùng: ${targetExpDate}\n• MÃ KÍCH HOẠT PRO:\n${keyStr}\n\nChúc Thầy/Cô sử dụng phần mềm hiệu quả!`;
        }
        // E. Screen Record Pro V2
        else if (effectiveAppId.includes('record') || cleanMidUpper.includes('RECORD')) {
          const pkgType = years === 99 ? 'lifetime' : years === 3 ? '3year' : years === 2 ? '2year' : '1year';
          const genRes = await generateRecordLicenseKey(cleanMid, pkgType as any);
          licenseKey = genRes.key;
          expDateStr = genRes.expiryDateStr;
          zaloMsg = `Kính gửi Thầy/Cô,\nTác giả Đinh Thành, ĐT: 0915.213717 (0915.213717) xin gửi Mã kích hoạt Bản quyền Screen Record Pro V2:\n\n• Mã máy: ${cleanMid}\n• Gói: ${genRes.packageName}\n• Hạn dùng: ${genRes.expiryDateStr}\n• MÃ KÍCH HOẠT PRO:\n${genRes.key}\n\nChúc Thầy/Cô sử dụng phần mềm hiệu quả!`;
        }
        // F. Sinh 3 Đề Biến Thể VIP
        else if (effectiveAppId.includes('bienthe') || cleanMidUpper.includes('BIENTHE')) {
          const pkgType = years === 99 ? 'lifetime' : years === 3 ? '3year' : years === 2 ? '2year' : '1year';
          const genRes = await generateBientheLicenseKey(cleanMid, pkgType as any);
          licenseKey = genRes.key;
          expDateStr = genRes.expiryDateStr;
          zaloMsg = `Kính gửi Thầy/Cô,\nTác giả Đinh Thành, ĐT: 0915.213717 (0915.213717) xin gửi Mã kích hoạt Bản quyền Sinh 3 Đề Biến Thể VIP:\n\n• Mã máy: ${cleanMid}\n• Gói: ${genRes.packageName}\n• Hạn dùng: ${genRes.expiryDateStr}\n• MÃ KÍCH HOẠT PRO:\n${genRes.key}\n\nChúc Thầy/Cô sử dụng phần mềm hiệu quả!`;
        }
        // G. Tạo Đề 15 Phút Tiếng Anh
        else if (effectiveAppId.includes('15p') || cleanMidUpper.includes('ENG15')) {
          const pkgType = years === 99 ? 'lifetime' : years === 3 ? '3year' : years === 2 ? '2year' : '1year';
          const keyStr = await generateExam15PLicenseKey(cleanMid, pkgType as any);
          licenseKey = keyStr;
          expDateStr = targetExpDate;
          zaloMsg = `Kính gửi Thầy/Cô,\nTác giả Đinh Thành, ĐT: 0915.213717 (0915.213717) xin gửi Mã kích hoạt Bản quyền Tạo Đề 15 Phút Tiếng Anh:\n\n• Mã máy: ${cleanMid}\n• Gói: ${pkgLabel}\n• Hạn dùng: ${targetExpDate}\n• MÃ KÍCH HOẠT PRO:\n${keyStr}\n\nChúc Thầy/Cô sử dụng phần mềm hiệu quả!`;
        }
        // H. Tạo Đề Tiếng Anh THCS Global Success (SHA-256)
        else if (effectiveAppId === 'taode_tienganh_thcs' || cleanMidUpper.includes('ENGCS') || (cleanMidUpper.startsWith('DVT-ENG-') && !cleanMidUpper.includes('ENGPT') && !cleanMidUpper.includes('ENG15') && !cleanMidUpper.includes('ENGPRI'))) {
          const pkgType = years === 99 ? 'lifetime' : years === 3 ? '3year' : years === 2 ? '2year' : '1year';
          const genRes = await generateExamLicenseKey(cleanMid, pkgType as any);
          licenseKey = genRes.key;
          expDateStr = genRes.expiryDateStr;
          zaloMsg = `Kính gửi Thầy/Cô,\nTác giả Đinh Thành, ĐT: 0915.213717 (0915.213717) xin gửi Mã hỗ trợ cài đặt bản Pro đầy đủ Tạo Đề Tiếng Anh Global Success:\n\n• Mã máy: ${cleanMid}\n• Gói: ${genRes.packageName}\n• Hạn dùng: ${genRes.expiryDateStr}\n• MÃ KÍCH HOẠT PRO:\n${genRes.key}\n\nChúc Thầy/Cô sử dụng phần mềm hiệu quả!`;
        }
        // I. Tạo Đề THCS 8 Môn (CV 7991)
        else if (effectiveAppId.includes('thcs8m') || cleanMidUpper.includes('THCS8M')) {
          const pkgType = years === 99 ? 'lifetime' : years === 3 ? '3year' : years === 2 ? '2year' : '1year';
          const genRes = await generateTHCS8MLicenseKey(cleanMid, 'toan', pkgType as any);
          licenseKey = genRes.licenseKey || (genRes as any).key;
          expDateStr = genRes.expDateStr;
          zaloMsg = genRes.zaloMessage;
        }
        // I-2. Tạo Đề Lịch Sử THCS Chuyên Sâu (CV 7991)
        else if (effectiveAppId.includes('lichsu_thcs') || effectiveAppId === 'taode_lichsu_thcs' || effectiveAppName.toLowerCase().includes('lịch sử thcs') || cleanMidUpper.includes('LSTHCS') || cleanMidUpper.includes('LS-DVT')) {
          const pkgType = years === 99 ? 'lifetime' : years === 3 ? '3year' : years === 2 ? '2year' : '1year';
          const genRes = await generateLSTHCSLicenseKey(cleanMid, pkgType as any);
          licenseKey = genRes.key;
          expDateStr = genRes.expDate;
          zaloMsg = buildLSTHCSZaloMessage(effectiveFullName, effectiveSchool, cleanMid, genRes.key, genRes.expDate, pkgLabel);
        }
        // I-3. Tạo Đề Khoa Học Tự Nhiên THCS (KHTN - Vật lí, Hóa học, Sinh học)
        else if (effectiveAppId.includes('khtn') || effectiveAppName.toLowerCase().includes('tự nhiên') || effectiveAppName.toLowerCase().includes('khtn') || cleanMidUpper.includes('KHTN') || cleanMidUpper.startsWith('KHTN-DVT-')) {
          const pkgType = years === 99 ? 'lifetime' : years === 3 ? '3year' : years === 2 ? '2year' : '1year';
          const genRes = await generateTHCS8MLicenseKey(cleanMid, 'KHTN', pkgType as any);
          licenseKey = genRes.licenseKey || (genRes as any).key;
          expDateStr = genRes.expDateStr;
          zaloMsg = genRes.zaloMessage;
        }
        // J. CÁC MÔN HỌC THPT 2025+, TIỂU HỌC VÀ NLS-AI (MẬT MÃ BẤT ĐỐI XỨNG ED25519 ĐỘC LẬP TỪNG MÔN)
        else {
          let appTag = 'NLS';
          let prodId = 'NLS_AI_THCS';
          
          if (effectiveAppId.includes('toan') || cleanMidUpper.includes('MATHPT') || cleanMidUpper.includes('TOANPT')) {
            appTag = 'MATHPT';
            prodId = 'MATHPT';
          } else if (effectiveAppId.includes('vatli') || cleanMidUpper.includes('PHYPT') || cleanMidUpper.includes('LYPT')) {
            appTag = 'PHYPT';
            prodId = 'PHYPT';
          } else if (effectiveAppId.includes('hoa') || cleanMidUpper.includes('CHMPT') || cleanMidUpper.includes('CHEPT') || cleanMidUpper.includes('HOAPT')) {
            appTag = 'CHMPT';
            prodId = 'CHMPT';
          } else if (effectiveAppId.includes('sinh') || cleanMidUpper.includes('BIOPT') || cleanMidUpper.includes('SINHPT')) {
            appTag = 'BIOPT';
            prodId = 'BIOPT';
          } else if (effectiveAppId.includes('tin') || cleanMidUpper.includes('INFPT') || cleanMidUpper.includes('TINPT')) {
            appTag = 'INFPT';
            prodId = 'INFPT';
          } else if (effectiveAppId.includes('lichsu') || cleanMidUpper.includes('HISPT') || cleanMidUpper.includes('SUPT')) {
            appTag = 'HISPT';
            prodId = 'HISPT';
          } else if (effectiveAppId.includes('diali') || cleanMidUpper.includes('GEOPT') || cleanMidUpper.includes('DIAPT')) {
            appTag = 'GEOPT';
            prodId = 'GEOPT';
          } else if (effectiveAppId.includes('gdkt') || cleanMidUpper.includes('ECLEGPT') || cleanMidUpper.includes('GDKTPT') || cleanMidUpper.includes('PLPT')) {
            appTag = 'ECLEGPT';
            prodId = 'ECLEGPT';
          } else if (effectiveAppId.includes('congnghe') || cleanMidUpper.includes('TECHPT') || cleanMidUpper.includes('CNPT')) {
            appTag = 'TECHPT';
            prodId = 'TECHPT';
          } else if (effectiveAppId.includes('nguvan') || cleanMidUpper.includes('LITPT') || cleanMidUpper.includes('VANPT')) {
            appTag = 'LITPT';
            prodId = 'LITPT';
          } else if (effectiveAppId.includes('engpt') || cleanMidUpper.includes('ENGPT')) {
            appTag = 'ENGPT';
            prodId = 'ENGPT';
          } else if (effectiveAppId.includes('engpri') || effectiveAppId.includes('tieuhoc') || cleanMidUpper.includes('ENGPRI')) {
            appTag = 'ENGPRI';
            prodId = 'ENGPRI';
          } else if (effectiveAppId.includes('math') || cleanMidUpper.includes('MATH')) {
            appTag = 'MATH';
            prodId = 'MATH_STUDIO';
          } else if (effectiveAppId.includes('taode')) {
            appTag = 'TAODE';
            prodId = 'TAODE';
          }

          const genRes = await generateEd25519Key(cleanMid, years, appTag, prodId);
          licenseKey = genRes.key;
          expDateStr = genRes.expDate;
          zaloMsg = genRes.zaloMessage;
        }
      } catch (errKey) {
        console.warn('Lỗi sinh key Ed25519:', errKey);
        const d = new Date();
        d.setDate(d.getDate() + durationDays);
        expDateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      }

      // 2. Lưu vào CSDL nội bộ (activityTrackingService + licenseService)
      const nowTs = Math.floor(Date.now() / 1000);
      const expTs = years === 99 ? 9999999999 : nowTs + durationDays * 86400;

      await licenseService.createDirect({
        machine_id: cleanMid,
        teacher_name: effectiveFullName,
        phone_zalo: effectivePhone,
        school_unit: effectiveSchool,
        package_type: (pkg === 'TRIAL_5' ? '1YEAR' : pkg),
        status: 'ACTIVE',
        expiry_timestamp: expTs,
        notes: `Kích hoạt ${pkgLabel} bởi ${reviewer}`
      }, reviewer);

      const targetReq = registrationRequests.find(r => 
        (options?.reqId && r.id === options.reqId) || 
        (r.machineId === cleanMid && (r.appId === effectiveAppId || isAppMatching(r.appId, r.appName, effectiveAppId)))
      );
      activityTrackingService.approveRegistration(
        options?.reqId || (targetReq ? targetReq.id : `REG-${cleanMid}-${effectiveAppId}`),
        reviewer,
        pkg,
        targetReq || {
          id: options?.reqId || `REG-${cleanMid}-${effectiveAppId}`,
          machineId: cleanMid,
          fullName: effectiveFullName,
          schoolUnit: effectiveSchool,
          phoneNumber: effectivePhone,
          appId: effectiveAppId,
          appName: effectiveAppName,
          packageType: pkg,
          status: 'APPROVED',
          createdAt: (targetReq as any)?.createdAt || new Date().toLocaleString('vi-VN'),
          firstActivatedAt: (targetReq as any)?.firstActivatedAt || (targetReq as any)?.createdAt || new Date().toLocaleString('vi-VN'),
          expiryDateStr: expDateStr,
          daysRemaining: durationDays
        }
      );

      // 3. Cập nhật state UI TỨC THỜI TRONG 0.01 GIÂY & LƯU LOCAL STORAGE
      setRegistrationRequests(prev => {
        const nextList = prev.map(r => {
          const isTarget = (options?.reqId && r.id === options.reqId) || 
                           (r.machineId === cleanMid && (r.appId === effectiveAppId || isAppMatching(r.appId, r.appName, effectiveAppId)));
          if (isTarget) {
            return {
              ...r,
              status: 'APPROVED' as const,
              packageType: pkg,
              reviewedBy: reviewer,
              reviewedAt: new Date().toLocaleString('vi-VN'),
              firstActivatedAt: (r as any).firstActivatedAt || r.createdAt || new Date().toLocaleString('vi-VN'),
              daysRemaining: durationDays,
              expiryDateStr: expDateStr
            };
          }
          return r;
        });
        localStorage.setItem('gvai_registration_requests', JSON.stringify(nextList));
        return nextList;
      });

      setTrackedMachines(prev => prev.map(m => {
        if (m.machineId === cleanMid) {
          return {
            ...m,
            trialUsed: m.trialMax,
            isRegisteredTrial: true
          };
        }
        return m;
      }));

      // 4. Hiển thị thông báo thành công và Modal Key NGAY LẬP TỨC
      setActionNotice({
        type: 'success',
        title: 'Kích Hoạt Thành Công!',
        message: `Đã kích hoạt ${pkgLabel} cho máy [${cleanMid}]. Đã tạo mã Key và sẵn sàng gửi qua Zalo!`
      });

      setActivationSuccessData({
        machineId: cleanMid,
        teacherName: effectiveFullName,
        phone: effectivePhone,
        packageLabel: pkgLabel,
        daysRemaining: durationDays,
        expDate: expDateStr,
        licenseKey: licenseKey,
        zaloMsg: zaloMsg,
        reviewer: reviewer
      });

      // 5. Đồng bộ lên GitHub Cloud ngầm an toàn (Không làm treo hay chậm giao diện)
      (async () => {
        try {
          let issueNum = options?.issueNumber || targetReq?.issueNumber;
          if (issueNum) {
            await cloudSyncService.approveRegistrationOnCloud(
              issueNum,
              reviewer,
              pkg,
              licenseKey,
              expDateStr,
              cleanMid,
              effectiveFullName
            );
          } else {
            await cloudSyncService.ensureAndApproveMachineOnCloud(
              cleanMid,
              reviewer,
              pkg === 'TRIAL_5' ? '1YEAR' : pkg,
              licenseKey,
              expDateStr,
              effectiveFullName,
              effectivePhone,
              effectiveSchool,
              effectiveAppId,
              effectiveAppName
            );
          }
        } catch (errCloud) {
          console.warn('Lỗi đồng bộ GitHub Cloud ngầm:', errCloud);
        }
      })();

    } catch (err: any) {
      console.error('Lỗi khi kích hoạt đơn:', err);
      setActionNotice({
        type: 'error',
        title: 'Có Lỗi Xảy Ra',
        message: 'Lỗi kích hoạt: ' + (err?.message || String(err))
      });
    } finally {
      setApprovingId(null);
    }
  };

  const handleApproveReq = async (id: string, pkg?: '1YEAR' | '2YEAR' | '3YEAR' | 'TRIAL_5', issueNumber?: number) => {
    const targetReq = registrationRequests.find(r => r.id === id || (issueNumber && r.issueNumber === issueNumber));
    const mid = targetReq?.machineId || id;
    await handleActivateMachineByYear(mid, pkg || '1YEAR', {
      issueNumber: issueNumber || targetReq?.issueNumber,
      fullName: targetReq?.fullName,
      schoolUnit: targetReq?.schoolUnit,
      phoneNumber: targetReq?.phoneNumber,
      appId: targetReq?.appId,
      appName: targetReq?.appName,
      reqId: id
    });
  };

  const handleViewKeyAndZalo = async (
    machineId: string,
    fullName: string,
    phoneNumber: string,
    packageType: string = '1YEAR',
    daysRemaining: number = 365,
    expiryDateStr: string = 'Chuẩn'
  ) => {
    const targetReq = registrationRequests.find(r => r.machineId === machineId);
    await handleActivateMachineByYear(machineId, (packageType as any) || '1YEAR', {
      issueNumber: targetReq?.issueNumber,
      fullName: fullName || targetReq?.fullName,
      schoolUnit: targetReq?.schoolUnit,
      phoneNumber: phoneNumber || targetReq?.phoneNumber,
      appId: targetReq?.appId,
      appName: targetReq?.appName,
      reqId: targetReq?.id
    });
  };

  // Hàm Duyệt & Cấp Key Trực Tiếp của Thầy Thành (Nhập mã máy từ Zalo)
  const handleDirectApproveSubmit = async () => {
    const cleanMid = directMid.trim().toUpperCase();
    if (!cleanMid) {
      setActionNotice({
        type: 'error',
        title: 'Thiếu Mã Máy Tính',
        message: 'Vui lòng nhập Mã máy tính (Hardware Code) của Giáo viên cần cấp phép!'
      });
      return;
    }

    setIsDirectApproving(true);
    try {
      const appMap: Record<string, string> = {
        'taode_thpt_toan': 'Tạo Đề Môn Toán THPT (2025+)',
        'taode_thpt_vatli': 'Tạo Đề Môn Vật Lí THPT (2025+)',
        'taode_thpt_vatly': 'Tạo Đề Môn Vật Lí THPT (2025+)',
        'taode_thpt_hoa': 'Tạo Đề Môn Hóa Học THPT (2025+)',
        'taode_thpt_sinh': 'Tạo Đề Môn Sinh Học THPT (2025+)',
        'taode_thpt_tin': 'Tạo Đề Môn Tin Học THPT (2025+)',
        'taode_thpt_lichsu': 'Tạo Đề Môn Lịch Sử THPT (2025+)',
        'taode_thpt_diali': 'Tạo Đề Môn Địa Lí THPT (2025+)',
        'taode_thpt_gdktpl': 'Tạo Đề Môn GDKT & PL THPT (2025+)',
        'taode_thpt_congnghe': 'Tạo Đề Môn Công Nghệ THPT (2025+)',
        'taode_thpt_nguvan': 'Tạo Đề Môn Ngữ Văn THPT (2025+)',
        'taode_thpt_tienganh': 'Tạo Đề Môn Tiếng Anh THPT (2025+)',
        'nls_ai_thcs': 'Tích Hợp NLS - AI THCS (CV 5512)',
        'taode_tienganh_thcs': 'Tạo Đề Tiếng Anh THCS Global Success',
        'taode_khtn_thcs': 'Tạo Đề Khoa Học Tự Nhiên THCS (KHTN)',
        'taode_lichsu_thcs': 'Tạo Đề Lịch Sử THCS Chuyên Sâu (CV 7991)',
        'taode_thcs_8m': 'Tạo Đề THCS 8 Môn (CV 7991)',
        'taode_15p': 'Tạo Đề 15 Phút Tiếng Anh THCS',
        'smart_listening_tts': 'Smart Listening Pro (Text To Speech)',
        'sinh_de_bien_the': 'Sinh 3 Đề Biến Thể VIP & Trộn Đề',
        'cleaner_pro': 'Dinh Thanh Cleaner Pro',
        'chuan_hoa_vb': 'Chuẩn Hóa Văn Bản Hành Chính AI',
        'pdf_suite': 'PDF Suite Pro (Tách - Gộp - Lọc Trắng)',
        'screen_record': 'Screen Record Pro V2',
        'math_studio': 'Đinh Thành MathStudio 2026+',
        'taode_tieuhoc_tienganh': 'Tạo Đề Tiếng Anh Tiểu Học Global Success (TT 27)'
      };

      const effectiveAppName = appMap[directAppId] || 'Phần Mềm Giáo Viên AI';

      await handleActivateMachineByYear(cleanMid, directPkg, {
        fullName: directName.trim() || 'Thầy/Cô Giáo viên',
        phoneNumber: directPhone.trim(),
        schoolUnit: directSchool.trim(),
        appId: directAppId,
        appName: effectiveAppName
      });

      // Reset ô mã máy sau khi kích hoạt thành công
      setDirectMid('');
    } catch (err: any) {
      console.error('Lỗi khi duyệt trực tiếp:', err);
      setActionNotice({
        type: 'error',
        title: 'Lỗi Duyệt Đơn',
        message: 'Lỗi khi duyệt cấp quyền: ' + (err?.message || String(err))
      });
    } finally {
      setIsDirectApproving(false);
    }
  };

  const handleRejectReq = async (id: string, issueNumber?: number) => {
    const reviewer = currentAdminName || (userRole === 'SUB_ADMIN' ? 'Cô Mai Tình' : 'Tác giả Đinh Thành');
    if (window.confirm('Thầy/Cô có chắc chắn muốn TỪ CHỐI đơn đăng ký này?')) {
      activityTrackingService.rejectRegistration(id, reviewer);
      if (issueNumber) {
        await cloudSyncService.rejectRegistrationOnCloud(issueNumber, reviewer);
      }
      await loadTrackingData();
    }
  };

  const handleDeleteMachinePermanently = async (machineId: string) => {
    if (window.confirm(`Thầy có chắc chắn muốn XÓA HOÀN TOÀN máy [${machineId}] khỏi danh sách hệ thống?\n\nSau khi xóa, bản ghi này sẽ BIẾN MẤT VĨNH VIỄN khỏi bảng.`)) {
      // 1. Xóa khỏi danh sách máy bị khóa
      activityTrackingService.unblockMachine(machineId);
      const rawB = localStorage.getItem('gvai_blocked_machines');
      if (rawB) {
        try {
          const list = JSON.parse(rawB);
          localStorage.setItem('gvai_blocked_machines', JSON.stringify(list.filter((b: any) => b.machineId !== machineId)));
        } catch {}
      }

      // 2. Xóa khỏi danh sách tất cả các máy
      activityTrackingService.deleteAndBlockMachine(machineId, currentAdminName || 'Admin');
      const rawM = localStorage.getItem('gvai_all_tracked_machines');
      if (rawM) {
        try {
          const list = JSON.parse(rawM);
          localStorage.setItem('gvai_all_tracked_machines', JSON.stringify(list.filter((m: any) => m.machineId !== machineId)));
        } catch {}
      }

      // 3. Xóa đơn đăng ký nếu có
      const rawR = localStorage.getItem('gvai_registration_requests');
      if (rawR) {
        try {
          const list = JSON.parse(rawR);
          localStorage.setItem('gvai_registration_requests', JSON.stringify(list.filter((r: any) => r.machineId !== machineId)));
        } catch {}
      }

      // 4. Xóa bản quyền
      await licenseService.deleteLicense(machineId);

      // 5. Cập nhật state ngay lập tức để dòng BIẾN MẤT TỨC THÌ
      setTrackedMachines(prev => prev.filter(m => m.machineId !== machineId));
      setBlockedMachines(prev => prev.filter(b => b.machineId !== machineId));
      setRegistrationRequests(prev => prev.filter(r => r.machineId !== machineId));

      await loadTrackingData();
      await loadData();
      alert(`Đã xóa hoàn toàn máy [${machineId}]. Bản ghi đã biến mất khỏi hệ thống!`);
    }
  };

  const handleDeleteAndBlockMachine = handleDeleteMachinePermanently;

  const handleUnblockMachine = (machineId: string) => {
    activityTrackingService.unblockMachine(machineId);
    loadTrackingData();
    alert(`Đã mở khóa truy cập cho máy ${machineId}!`);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await licenseService.getLicenses();
      setLicenses(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen && isAuthenticated) {
      loadData();
      loadTrackingData();

      // TỰ ĐỘNG CẬP NHẬT TRỰC TIẾP (REALTIME LIVE 4s/lần)
      const liveInterval = setInterval(() => {
        loadTrackingData();
        loadData();
      }, 4000);
      const cfg = licenseService.getSavedConfig();
      setSupabaseUrl(cfg.url);
      setSupabaseKey(cfg.anonKey);
      try {
        const savedHist = localStorage.getItem('gvai_admin_nls_key_history');
        if (savedHist) setNlsHistory(JSON.parse(savedHist));
        const savedExamHist = localStorage.getItem('gvai_admin_taode_key_history');
        if (savedExamHist) setExamHistory(JSON.parse(savedExamHist));
        const savedBientheHist = localStorage.getItem('gvai_admin_bienthe_key_history');
        if (savedBientheHist) setBientheHistory(JSON.parse(savedBientheHist));
        const savedRecordHist = localStorage.getItem('gvai_admin_record_key_history');
        if (savedRecordHist) setRecordHistory(JSON.parse(savedRecordHist));
        const savedCleanerHist = localStorage.getItem('gvai_admin_cleaner_key_history');
        if (savedCleanerHist) setCleanerHistory(JSON.parse(savedCleanerHist));
        const savedChvbHist = localStorage.getItem('gvai_admin_chvb_key_history');
        if (savedChvbHist) setChvbHistory(JSON.parse(savedChvbHist));
        const savedPdfHist = localStorage.getItem('gvai_admin_pdf_key_history');
        if (savedPdfHist) setPdfHistory(JSON.parse(savedPdfHist));
        const savedMathHist = localStorage.getItem('gvai_admin_math_key_history');
        if (savedMathHist) setMathHistory(JSON.parse(savedMathHist));
      } catch (e) {
        console.error(e);
      }

      return () => clearInterval(liveInterval);
    }
  }, [isOpen, isAuthenticated]);

  const handleGenerateNLSKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setNlsGenError('');
    try {
      const res = await generateEd25519Key(nlsMid, nlsYears);
      setNlsKeyResult(res.key);
      setNlsZaloMsg(res.zaloMessage);

      const newRecord = {
        mid: nlsMid.trim().toUpperCase(),
        key: res.key,
        expDate: res.expDate,
        plan: res.planName,
        createdAt: new Date().toLocaleString('vi-VN')
      };
      const updated = [newRecord, ...nlsHistory.filter(x => x.key !== res.key).slice(0, 19)];
      setNlsHistory(updated);
      localStorage.setItem('gvai_admin_nls_key_history', JSON.stringify(updated));
    } catch (err: any) {
      setNlsGenError(err.message || 'Lỗi khi tạo key Ed25519');
    }
  };

  const handleCopyNLSKey = () => {
    if (nlsKeyResult) {
      navigator.clipboard.writeText(nlsKeyResult);
      setNlsCopiedKey(true);
      setTimeout(() => setNlsCopiedKey(false), 2000);
    }
  };

  const handleCopyNLSZaloMsg = () => {
    if (nlsZaloMsg) {
      navigator.clipboard.writeText(nlsZaloMsg);
      setNlsCopiedMsg(true);
      setTimeout(() => setNlsCopiedMsg(false), 2000);
    }
  };

  const handleGenerateTTSKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setTtsGenError('');
    const cleanId = ttsMid.trim().toUpperCase();
    if (!cleanId) {
      setTtsGenError('Vui lòng nhập Mã máy tính (Hardware Code) của khách hàng!');
      return;
    }
    try {
      const res = await generateSmartListeningLicenseKey(cleanId, ttsPackage);
      setTtsKeyResult(res.key);
      setTtsZaloMsg(res.zaloMessage);

      const newRecord = {
        mid: cleanId,
        key: res.key,
        expDate: res.expiryDateStr,
        plan: res.packageName,
        createdAt: new Date().toLocaleString('vi-VN')
      };
      const updated = [newRecord, ...ttsHistory.filter(x => x.key !== res.key).slice(0, 19)];
      setTtsHistory(updated);
      localStorage.setItem('gvai_admin_tts_key_history', JSON.stringify(updated));
    } catch (err: any) {
      setTtsGenError(err.message || 'Lỗi khi tạo key Smart Listening Pro');
    }
  };

  const handleCopyTTSKey = () => {
    if (ttsKeyResult) {
      navigator.clipboard.writeText(ttsKeyResult);
      setTtsCopiedKey(true);
      setTimeout(() => setTtsCopiedKey(false), 2000);
    }
  };

  const handleCopyTTSZaloMsg = () => {
    if (ttsZaloMsg) {
      navigator.clipboard.writeText(ttsZaloMsg);
      setTtsCopiedMsg(true);
      setTimeout(() => setTtsCopiedMsg(false), 2000);
    }
  };

  const handleGenerateExamKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setExamGenError('');
    try {
      const cleanId = examMid.trim().toUpperCase();
      if (!cleanId) {
        setExamGenError('Vui lòng nhập Mã máy tính (Hardware Code) của khách hàng!');
        return;
      }
      const isPrimary = examLevel === 'TIEUHOC' || cleanId.includes('ENGPRI') || cleanId.includes('PRI');
      const isTHPT = !isPrimary && (examLevel === 'THPT' || cleanId.includes('THPT') || cleanId.includes('ENGPT'));
      const years = examPackage === 'lifetime' ? 99 : examPackage === '2year' ? 2 : 1;
      let finalKey = '';
      let expDateStr = '';
      const pkgName = examPackage === 'lifetime' ? 'BẢN QUYỀN VIP TRỌN ĐỜI' : examPackage === '2year' ? 'GÓI 2 NĂM VIP' : 'GÓI 1 NĂM';

      if (isPrimary) {
        const edRes = await generateEd25519Key(cleanId, years, 'ENGPRI', 'ENGPRI');
        finalKey = edRes.key;
        expDateStr = edRes.expDate;
      } else if (isTHPT) {
        const edRes = await generateEd25519Key(cleanId, years, 'ENGPT', 'ENGPT');
        finalKey = edRes.key;
        expDateStr = edRes.expDate;
      } else {
        const edRes = await generateEd25519Key(cleanId, years, 'ENGCS', 'ENGCS');
        finalKey = edRes.key;
        expDateStr = edRes.expDate;
      }
      setExamKeyResult(finalKey);

      const appTitle = isPrimary
        ? 'TẠO ĐỀ TIẾNG ANH TIỂU HỌC GLOBAL SUCCESS (THÔNG TƯ 27)'
        : isTHPT ? 'TẠO ĐỀ & ĐỀ CƯƠNG TIẾNG ANH THPT (GLOBAL SUCCESS 10-11-12)' : 'TẠO ĐỀ TIẾNG ANH THCS (CV 7991)';
      const authorTitle = isPrimary
        ? 'Tác giả Đinh Thành, ĐT: 0915.213717 – Cổng Giáo Viên AI Toàn Năng'
        : isTHPT ? 'Tác giả Đinh Thành, ĐT: 0915.213717 ' : 'Tác giả Đinh Thành, ĐT: 0915.213717 ';
      const appNameGuide = isPrimary
        ? 'Tạo đề kiểm tra Tiếng Anh Global Success Tiểu Học (TT 27)'
        : isTHPT ? 'Tạo đề kiểm tra Tiếng Anh Global Success THPT' : 'Tạo đề kiểm tra Tiếng Anh Global Success THCS';

      const msg = `KÍNH GỬI THẦY/CÔ BẢN QUYỀN PHẦN MỀM ${appTitle}:
----------------------------------------------------------------------
📌 Tác giả: ${authorTitle}
📞 Hotline/Zalo hỗ trợ: 0915.213717
💻 Mã máy (Hardware Code): ${cleanId}
🎁 Gói bản quyền: ${pkgName}
⏳ Hạn sử dụng: ${expDateStr}
🔑 MÃ KÍCH HOẠT PRO (ED25519):
${finalKey}
----------------------------------------------------------------------
👉 HƯỚNG DẪN KÍCH HOẠT:
1. Mở phần mềm "${appNameGuide}" (hoặc trên Web).
2. Chọn Tab "3. Bản Quyền & Kích Hoạt".
3. Dán đúng mã kích hoạt trên vào ô "Nhập Mã Bản Quyền Pro" rồi bấm "KÍCH HOẠT PRO NGAY".
Chúc Thầy/Cô có những tiết dạy và đợt kiểm tra hiệu quả, tiết kiệm tối đa thời gian!`;
      setExamZaloMsg(msg);

      const newRecord = {
        mid: cleanId,
        key: finalKey,
        expDate: expDateStr,
        plan: pkgName,
        createdAt: new Date().toLocaleString('vi-VN')
      };
      const updated = [newRecord, ...examHistory.filter(x => x.key !== finalKey).slice(0, 19)];
      setExamHistory(updated);
      localStorage.setItem('gvai_admin_taode_key_history', JSON.stringify(updated));
    } catch (err: any) {
      setExamGenError(err.message || 'Lỗi khi tạo key');
    }
  };

  const handleCopyExamKey = () => {
    if (examKeyResult) {
      navigator.clipboard.writeText(examKeyResult);
      setExamCopiedKey(true);
      setTimeout(() => setExamCopiedKey(false), 2000);
    }
  };

  const handleCopyExamZaloMsg = () => {
    if (examZaloMsg) {
      navigator.clipboard.writeText(examZaloMsg);
      setExamCopiedMsg(true);
      setTimeout(() => setExamCopiedMsg(false), 2000);
    }
  };

  const handleGenerateBientheKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setBientheGenError('');
    try {
      const cleanId = bientheMid.trim().toUpperCase();
      if (!cleanId) {
        setBientheGenError('Vui lòng nhập Mã máy tính (Hardware Code) của khách hàng!');
        return;
      }
      const res = await generateBientheLicenseKey(cleanId, bienthePackage);
      setBientheKeyResult(res.key);

      const msg = `KÍNH GỬI THẦY/CÔ BẢN QUYỀN PHẦN MỀM SINH 3 ĐỀ BIẾN THỂ VIP (V1):
----------------------------------------------------------------------
📌 Tác giả Đinh Thành, ĐT: 0915.213717 
📞 Hotline/Zalo hỗ trợ: 0915.213717
💻 Mã máy (Hardware Code): ${cleanId}
🎁 Gói bản quyền: ${res.packageName}
⏳ Hạn sử dụng: ${res.expiryDateStr}
🔑 MÃ KÍCH HOẠT PRO (SHA-256):
${res.key}
----------------------------------------------------------------------
👉 HƯỚNG DẪN KÍCH HOẠT:
1. Mở công cụ "Sinh 3 Đề Biến Thể VIP" trên trang web GiaoVienAI-ToanNang.
2. Chọn Tab "3. Bản Quyền & Kích Hoạt".
3. Dán đúng mã kích hoạt trên vào ô "Nhập Mã Bản Quyền Pro" rồi bấm "KẾT NỐI HỖ TRỢ CÀI ĐẶT PHẦN MỀM".
Chúc Thầy/Cô có những bộ đề kiểm tra phân hóa chất lượng, tiết kiệm tối đa thời gian!`;
      setBientheZaloMsg(msg);

      const newRecord = {
        mid: cleanId,
        key: res.key,
        expDate: res.expiryDateStr,
        plan: res.packageName,
        createdAt: new Date().toLocaleString('vi-VN')
      };
      const updated = [newRecord, ...bientheHistory.filter(x => x.key !== res.key).slice(0, 19)];
      setBientheHistory(updated);
      localStorage.setItem('gvai_admin_bienthe_key_history', JSON.stringify(updated));
    } catch (err: any) {
      setBientheGenError(err.message || 'Lỗi khi tạo key');
    }
  };

  const handleCopyBientheKey = () => {
    if (bientheKeyResult) {
      navigator.clipboard.writeText(bientheKeyResult);
      setBientheCopiedKey(true);
      setTimeout(() => setBientheCopiedKey(false), 2000);
    }
  };

  const handleCopyBientheZaloMsg = () => {
    if (bientheZaloMsg) {
      navigator.clipboard.writeText(bientheZaloMsg);
      setBientheCopiedMsg(true);
      setTimeout(() => setBientheCopiedMsg(false), 2000);
    }
  };

  const handleGenerateRecordKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecordGenError('');
    try {
      const cleanId = recordMid.trim().toUpperCase();
      if (!cleanId) {
        setRecordGenError('Vui lòng nhập Mã máy tính (Hardware Code) của khách hàng!');
        return;
      }
      const res = await generateRecordLicenseKey(cleanId, recordPackage);
      setRecordKeyResult(res.key);

      const msg = `KÍNH GỬI THẦY/CÔ BẢN QUYỀN PHẦN MỀM SCREEN RECORD PRO V2 (QUAY MÀN HÌNH BTV):
----------------------------------------------------------------------
📌 Tác giả Đinh Thành, ĐT: 0915.213717 
📞 Hotline/Zalo hỗ trợ: 0915.213717
💻 Mã máy (Hardware Code): ${cleanId}
🎁 Gói bản quyền: ${res.packageName}
⏳ Hạn sử dụng: ${res.expiryDateStr}
🔑 MÃ KÍCH HOẠT PRO (SHA-256):
${res.key}
----------------------------------------------------------------------
👉 HƯỚNG DẪN KÍCH HOẠT:
1. Mở phần mềm "Screen Record Pro V2" (hoặc trên Web GiaoVienAI-ToanNang).
2. Chọn Tab "3. Bản Quyền & Kích Hoạt".
3. Dán đúng mã kích hoạt trên vào ô "Nhập Mã Bản Quyền Pro" rồi bấm "KẾT NỐI HỖ TRỢ CÀI ĐẶT PHẦN MỀM".
Chúc Thầy/Cô quay được nhiều bài giảng chất lượng cao, âm thanh trong trẻo!`;
      setRecordZaloMsg(msg);

      const newRecord = {
        mid: cleanId,
        key: res.key,
        expDate: res.expiryDateStr,
        plan: res.packageName,
        createdAt: new Date().toLocaleString('vi-VN')
      };
      const updated = [newRecord, ...recordHistory.filter(x => x.key !== res.key).slice(0, 19)];
      setRecordHistory(updated);
      localStorage.setItem('gvai_admin_record_key_history', JSON.stringify(updated));
    } catch (err: any) {
      setRecordGenError(err.message || 'Lỗi khi tạo key');
    }
  };

  const handleCopyRecordKey = () => {
    if (recordKeyResult) {
      navigator.clipboard.writeText(recordKeyResult);
      setRecordCopiedKey(true);
      setTimeout(() => setRecordCopiedKey(false), 2000);
    }
  };

  const handleCopyRecordZaloMsg = () => {
    if (recordZaloMsg) {
      navigator.clipboard.writeText(recordZaloMsg);
      setRecordCopiedMsg(true);
      setTimeout(() => setRecordCopiedMsg(false), 2000);
    }
  };

  const handleGenerateCleanerKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setCleanerGenError('');
    try {
      const cleanId = cleanerMid.trim().toUpperCase();
      if (!cleanId) {
        setCleanerGenError('Vui lòng nhập Mã máy tính (Hardware Code) của khách hàng (VD: DT-XXXX-XXXX-XXXX)!');
        return;
      }
      const key = await generateCleanerLicenseKey(cleanId, cleanerPackage);
      setCleanerKeyResult(key);

      const pkgName = cleanerPackage === 'lifetime' ? 'BẢN QUYỀN VIP TRỌN ĐỜI' : cleanerPackage === '2year' ? 'GÓI 2 NĂM' : 'GÓI 1 NĂM';
      const expStr = cleanerPackage === 'lifetime' ? 'Vĩnh viễn không giới hạn' : cleanerPackage === '2year' ? '730 ngày (2 Năm)' : '365 ngày (1 Năm)';

      const msg = `KÍNH GỬI THẦY/CÔ BẢN QUYỀN PHẦN MỀM ĐINH THÀNH CLEANER PRO v4.5 VIP ULTRA:
----------------------------------------------------------------------
📌 Tác giả Đinh Thành, ĐT: 0915.213717 
📞 Hotline/Zalo hỗ trợ: 0915.213717
💻 Mã máy (Hardware Code): ${cleanId}
🎁 Gói bản quyền: ${pkgName}
⏳ Thời hạn sử dụng: ${expStr}
🔑 MÃ KÍCH HOẠT PRO (SHA-256):
${key}
----------------------------------------------------------------------
👉 HƯỚNG DẪN KÍCH HOẠT:
1. Mở phần mềm "Đinh Thành Cleaner Pro v4.5" (hoặc trên Web GiaoVienAI-ToanNang).
2. Chọn Tab "3. Bản Quyền & Kích Hoạt VIP".
3. Dán đúng mã kích hoạt trên vào ô "Nhập Mã Hỗ Trợ Cài Đặt Phần Mềm VIP" rồi bấm "🚀 HỖ TRỢ CÀI ĐẶT PHẦN MỀM VIP NGAY".
Chúc Thầy/Cô dọn dẹp sạch sẽ ổ C, máy tính chạy êm mượt và giảng dạy thăng hoa!`;
      setCleanerZaloMsg(msg);

      const newRecord = {
        mid: cleanId,
        key: key,
        expDate: expStr,
        plan: pkgName,
        createdAt: new Date().toLocaleString('vi-VN')
      };
      const updated = [newRecord, ...cleanerHistory.filter(x => x.key !== key).slice(0, 19)];
      setCleanerHistory(updated);
      localStorage.setItem('gvai_admin_cleaner_key_history', JSON.stringify(updated));
    } catch (err: any) {
      setCleanerGenError(err.message || 'Lỗi khi tạo key');
    }
  };

  const handleCopyCleanerKey = () => {
    if (cleanerKeyResult) {
      navigator.clipboard.writeText(cleanerKeyResult);
      setCleanerCopiedKey(true);
      setTimeout(() => setCleanerCopiedKey(false), 2000);
    }
  };

  const handleCopyCleanerZaloMsg = () => {
    if (cleanerZaloMsg) {
      navigator.clipboard.writeText(cleanerZaloMsg);
      setCleanerCopiedMsg(true);
      setTimeout(() => setCleanerCopiedMsg(false), 2000);
    }
  };

  // Handlers cho Chuẩn Hóa Văn Bản Hành Chính AI
  const handleGenerateCHVBKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setChvbGenError('');
    try {
      const cleanId = chvbMid.trim().toUpperCase();
      if (!cleanId) {
        setChvbGenError('Vui lòng nhập Mã máy tính (Hardware Code) của khách hàng!');
        return;
      }
      const key = await generateCHVBLicenseKey(cleanId, chvbPackage);
      setChvbKeyResult(key);

      let pkgName = 'BẢN QUYỀN VIP TRỌN ĐỜI';
      let expDateStr = 'Vĩnh viễn không giới hạn';
      if (chvbPackage === '1year') {
        pkgName = 'GÓI BẢN QUYỀN 1 NĂM';
        expDateStr = '1 Năm';
      } else if (chvbPackage === '2year') {
        pkgName = 'GÓI BẢN QUYỀN 2 NĂM';
        expDateStr = '2 Năm';
      }

      const msg = buildCHVBZaloMessage(cleanId, key, pkgName);
      setChvbZaloMsg(msg);

      const newRecord = {
        mid: cleanId,
        key: key,
        expDate: expDateStr,
        plan: pkgName,
        createdAt: new Date().toLocaleString('vi-VN')
      };
      const updated = [newRecord, ...chvbHistory.filter(x => x.key !== key).slice(0, 19)];
      setChvbHistory(updated);
      localStorage.setItem('gvai_admin_chvb_key_history', JSON.stringify(updated));
    } catch (err: any) {
      setChvbGenError(err.message || 'Lỗi khi tạo key');
    }
  };

  const handleCopyCHVBKey = () => {
    if (chvbKeyResult) {
      navigator.clipboard.writeText(chvbKeyResult);
      setChvbCopiedKey(true);
      setTimeout(() => setChvbCopiedKey(false), 2000);
    }
  };

  const handleCopyCHVBZaloMsg = () => {
    if (chvbZaloMsg) {
      navigator.clipboard.writeText(chvbZaloMsg);
      setChvbCopiedMsg(true);
      setTimeout(() => setChvbCopiedMsg(false), 2000);
    }
  };

  // Handlers cho PDF Suite Pro
  const handleGeneratePDFKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setPdfGenError('');
    try {
      const cleanId = pdfMid.trim().toUpperCase();
      if (!cleanId) {
        setPdfGenError('Vui lòng nhập Mã máy tính (Hardware Code) của khách hàng!');
        return;
      }
      const key = await generatePDFLicenseKey(cleanId, pdfPackage);
      setPdfKeyResult(key);

      let pkgName = 'BẢN QUYỀN VIP TRỌN ĐỜI';
      let expDateStr = 'Vĩnh viễn không giới hạn';
      if (pdfPackage === '1year') {
        pkgName = 'GÓI BẢN QUYỀN 1 NĂM';
        expDateStr = '1 Năm';
      } else if (pdfPackage === '2year') {
        pkgName = 'GÓI BẢN QUYỀN 2 NĂM';
        expDateStr = '2 Năm';
      }

      const msg = buildPDFZaloMessage(cleanId, key, pkgName);
      setPdfZaloMsg(msg);

      const newRecord = {
        mid: cleanId,
        key: key,
        expDate: expDateStr,
        plan: pkgName,
        createdAt: new Date().toLocaleString('vi-VN')
      };
      const updated = [newRecord, ...pdfHistory.filter(x => x.key !== key).slice(0, 19)];
      setPdfHistory(updated);
      localStorage.setItem('gvai_admin_pdf_key_history', JSON.stringify(updated));
    } catch (err: any) {
      setPdfGenError(err.message || 'Lỗi khi tạo key');
    }
  };

  const handleCopyPDFKey = () => {
    if (pdfKeyResult) {
      navigator.clipboard.writeText(pdfKeyResult);
      setPdfCopiedKey(true);
      setTimeout(() => setPdfCopiedKey(false), 2000);
    }
  };

  const handleCopyPDFZaloMsg = () => {
    if (pdfZaloMsg) {
      navigator.clipboard.writeText(pdfZaloMsg);
      setPdfCopiedMsg(true);
      setTimeout(() => setPdfCopiedMsg(false), 2000);
    }
  };

  // Handlers cho Tạo Đề THCS (8 Môn)
  const handleGenerateTHCS8MKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setThcs8mGenError('');
    try {
      const cleanId = thcs8mMid.trim().toUpperCase();
      if (!cleanId) {
        setThcs8mGenError('Vui lòng nhập Mã máy tính (Hardware Code) của khách hàng (VD: DVT-TH8M-XXXX-XXXX)!');
        return;
      }
      const res = await generateTHCS8MLicenseKey(cleanId, thcs8mScope, thcs8mPackage);
      setThcs8mKeyResult(res.licenseKey);
      setThcs8mZaloMsg(res.zaloMessage);

      const scopeName = SUBJECT_MAP[thcs8mScope]?.name || thcs8mScope;
      const pkgName = `${thcs8mPackage === 'lifetime' ? 'Trọn Đời (Vĩnh Viễn)' : (thcs8mPackage === '1year' ? 'Gói 1 Năm' : 'Gói 2 Năm')} [${scopeName}]`;

      const newRecord = {
        mid: cleanId,
        scope: scopeName,
        key: res.licenseKey,
        expDate: res.expDateStr,
        plan: pkgName,
        createdAt: new Date().toLocaleString('vi-VN')
      };
      const updated = [newRecord, ...thcs8mHistory.filter(x => x.key !== res.licenseKey).slice(0, 19)];
      setThcs8mHistory(updated);
      localStorage.setItem('gvai_admin_thcs8m_key_history', JSON.stringify(updated));
    } catch (err: any) {
      setThcs8mGenError(err.message || 'Lỗi khi tạo key');
    }
  };

  const handleCopyTHCS8MKey = () => {
    if (thcs8mKeyResult) {
      navigator.clipboard.writeText(thcs8mKeyResult);
      setThcs8mCopiedKey(true);
      setTimeout(() => setThcs8mCopiedKey(false), 2000);
    }
  };

  const handleCopyTHCS8MZaloMsg = () => {
    if (thcs8mZaloMsg) {
      navigator.clipboard.writeText(thcs8mZaloMsg);
      setThcs8mCopiedMsg(true);
      setTimeout(() => setThcs8mCopiedMsg(false), 2000);
    }
  };

  // Handlers cho Đinh Thành MathStudio 2026+ Pro (Ed25519)
  const handleGenerateMathKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setMathGenError('');
    try {
      const cleanId = mathMid.trim().toUpperCase();
      if (!cleanId) {
        setMathGenError('Vui lòng nhập Mã máy tính (Hardware Code) của khách hàng (VD: DVT-MATH-XXXX-XXXX)!');
        return;
      }
      const res = await generateEd25519Key(cleanId, mathYears, 'MATH', 'MATH_STUDIO');
      
      // Tính toán mã DVT format chuẩn cho Word Add-in MathStudio
      let cleanAlnum = '';
      for (let i = 0; i < cleanId.length; i++) {
        const ch = cleanId[i].toUpperCase();
        if ((ch >= '0' && ch <= '9') || (ch >= 'A' && ch <= 'Z')) {
          cleanAlnum += ch;
        }
      }
      const salt = "DINH-VAN-THANH-0915213717-TOOLMATHPIX";
      const licType = mathYears >= 10 ? 'VIP' : `${mathYears}Y`;
      const payloadDvt = `${cleanAlnum}-${licType}-${salt}`;
      let h1 = 17;
      let h2 = 23;
      for (let i = 0; i < payloadDvt.length; i++) {
        const c = payloadDvt.charCodeAt(i);
        h1 = (h1 * 31 + c) % 2147483647;
        h2 = (h2 * 37 + c) % 2147483629;
      }
      const hex1 = ('00000000' + h1.toString(16).toUpperCase()).slice(-8);
      const hex2 = ('00000000' + h2.toString(16).toUpperCase()).slice(-8);
      const hStr = hex1 + hex2;
      const dvtWordKey = `DVT-${licType}-${hStr.substr(0, 4)}-${hStr.substr(4, 4)}-${hStr.substr(8, 4)}-${hStr.substr(12, 4)}`;

      const customZaloMsg = `KÍNH GỬI QUÝ THẦY/CÔ!
Tác giả Đinh Thành xin gửi Thầy/Cô thông tin hỗ trợ cài đặt phần mềm Đinh Thành MathStudio 2026+ Pro:
----------------------------------------
👉 Ứng dụng: Đinh Thành MathStudio 2026+ Pro (Word & Mathpix)
👉 Mã máy tính: ${cleanId}
👉 Thời hạn bản quyền: ${res.planName} (Hạn dùng: Đến ${res.expDate})

🔑 1. MÃ KÍCH HOẠT NHẬP VÀO WORD ADD-IN:
${dvtWordKey}

🔑 2. MÃ KÍCH HOẠT TRỰC TUYẾN / WEB:
${res.key}
----------------------------------------
HƯỚNG DẪN KÍCH HOẠT:
• Trên Word: Mở Microsoft Word -> Vào tab ToolMathpix2 -> Bấm nút "Nhập Key" -> Dán mã số (1) ở trên vào -> Bản quyền VIP kích hoạt thành công 100%!
• Trên Web: Vào tab "Bản Quyền & Kích Hoạt" -> Dán mã vào ô kích hoạt.

Chúc Quý Thầy/Cô biên soạn đề kiểm tra Toán tốc độ cao và giảng dạy hiệu quả!
Mọi hỗ trợ xin liên hệ: Tác giả Đinh Thành - Hotline / Zalo: 0915.213717.`;

      setMathKeyResult(dvtWordKey);
      setMathZaloMsg(customZaloMsg);

      const newRecord = {
        mid: cleanId,
        key: `${dvtWordKey} | ${res.key}`,
        expDate: res.expDate,
        plan: res.planName,
        createdAt: new Date().toLocaleString('vi-VN')
      };
      const updated = [newRecord, ...mathHistory.filter(x => !x.key.includes(cleanId)).slice(0, 19)];
      setMathHistory(updated);
      localStorage.setItem('gvai_admin_math_key_history', JSON.stringify(updated));
    } catch (err: any) {
      setMathGenError(err.message || 'Lỗi khi tạo key MathStudio');
    }
  };

  const handleCopyMathKey = () => {
    if (mathKeyResult) {
      navigator.clipboard.writeText(mathKeyResult);
      setMathCopiedKey(true);
      setTimeout(() => setMathCopiedKey(false), 2000);
    }
  };

  const handleCopyMathZaloMsg = () => {
    if (mathZaloMsg) {
      navigator.clipboard.writeText(mathZaloMsg);
      setMathCopiedMsg(true);
      setTimeout(() => setMathCopiedMsg(false), 2000);
    }
  };

  // Handlers cho Tạo Đề 15 Phút Tiếng Anh (Global Success)
  const handleGenerateDe15pKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setDe15pGenError('');
    try {
      const cleanId = de15pMid.trim().toUpperCase();
      if (!cleanId) {
        setDe15pGenError('Vui lòng nhập Mã máy tính (Hardware Code) của khách hàng (VD: DVT-15M-XXXX-XXXX)!');
        return;
      }
      const key = await generateExam15PLicenseKey(cleanId, de15pPackage);
      setDe15pKeyResult(key);

      const pkgName = de15pPackage === '1year' ? '1 Năm' : de15pPackage === '2year' ? '2 Năm' : 'Trọn Đời (Vĩnh Viễn)';
      const msg = `Kính gửi Quý Thầy/Cô,\nTác giả Đinh Thành gửi mã hỗ trợ cài đặt bản Pro đầy đủ phần mềm "TẠO ĐỀ 15 PHÚT TIẾNG ANH (GLOBAL SUCCESS - 48 UNITS)":\n- Mã máy: ${cleanId}\n- Gói bản quyền: ${pkgName}\n- Khóa kích hoạt: ${key}\n\nThầy/Cô mở phần mềm hoặc truy cập web, vào tab Bản quyền & Kích hoạt, dán mã key trên để sử dụng trọn vẹn toàn bộ 48 Units ạ. Chúc Thầy/Cô dạy tốt!\nHotline/Zalo: 0915.213717.`;
      setDe15pZaloMsg(msg);

      const newRecord = {
        mid: cleanId,
        key,
        expDate: de15pPackage === '1year' ? '1 Năm' : de15pPackage === '2year' ? '2 Năm' : 'Vĩnh viễn',
        plan: pkgName,
        createdAt: new Date().toLocaleString('vi-VN')
      };
      setDe15pHistory(prev => [newRecord, ...prev.filter(x => x.key !== key).slice(0, 19)]);
    } catch (err: any) {
      setDe15pGenError(err.message || 'Lỗi khi tạo key Tạo Đề 15P');
    }
  };

  const handleCopyDe15pKey = () => {
    if (de15pKeyResult) {
      navigator.clipboard.writeText(de15pKeyResult);
      setDe15pCopiedKey(true);
      setTimeout(() => setDe15pCopiedKey(false), 2000);
    }
  };

  const handleCopyDe15pZaloMsg = () => {
    if (de15pZaloMsg) {
      navigator.clipboard.writeText(de15pZaloMsg);
      setDe15pCopiedMsg(true);
      setTimeout(() => setDe15pCopiedMsg(false), 2000);
    }
  };

  // Lắng nghe sự kiện đồng bộ trạng thái Khóa Web
  useEffect(() => {
    const handleMaintenanceChange = (e: any) => {
      if (e?.detail?.locked !== undefined) {
        setIsMaintenanceLocked(e.detail.locked);
      } else {
        setIsMaintenanceLocked(systemMaintenanceService.isMaintenanceLocked());
      }
    };
    window.addEventListener('gvai_maintenance_status_changed', handleMaintenanceChange);
    return () => window.removeEventListener('gvai_maintenance_status_changed', handleMaintenanceChange);
  }, []);

  const handleToggleMaintenanceLock = async () => {
    if (isMaintenanceLocked) {
      if (window.confirm('Thầy có chắc chắn muốn MỞ KHÓA WEBSITE cho tất cả giáo viên toàn quốc truy cập bình thường không?')) {
        setIsTogglingMaintenance(true);
        await systemMaintenanceService.setMaintenanceLock(false, 'Mở lại web bởi Thầy Thành');
        setIsMaintenanceLocked(false);
        setIsTogglingMaintenance(false);
        alert('🎉 ĐÃ MỞ KHÓA WEBSITE THÀNH CÔNG!\n\nTất cả giáo viên trên toàn quốc hiện đã có thể truy cập và sử dụng bình thường.');
      }
    } else {
      if (window.confirm('⚠️ XÁC NHẬN KHÓA WEBSITE ĐỂ NÂNG CẤP:\n\nKhi khóa, tất cả giáo viên khi truy cập website sẽ chỉ xem được thông báo:\n"Web đang nâng cấp, vui lòng ghé thăm sau!"\n\nRiêng Admin có mật khẩu vẫn vào xem và quản lý bình thường.\n\nThầy có chắc chắn muốn KHÓA WEB ngay bây giờ không?')) {
        setIsTogglingMaintenance(true);
        await systemMaintenanceService.setMaintenanceLock(true, 'Nâng cấp và bảo trì hệ thống');
        setIsMaintenanceLocked(true);
        setIsTogglingMaintenance(false);
        alert('🔒 ĐÃ KHÓA WEBSITE THÀNH CÔNG!\n\nWebsite hiện đang ở chế độ nâng cấp. Giáo viên truy cập sẽ nhận được thông báo "Web đang nâng cấp, vui lòng ghé thăm sau!".');
      }
    }
  };

  // Lắng nghe phím Escape (Esc) để đóng modal ngay lập tức
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Esc') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Màn hình Đăng nhập bảo mật
  if (!isAuthenticated) {
    return (
      <div 
        className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer"
        onClick={onClose}
      >
        <div 
          className="bg-slate-900 border border-slate-700 rounded-3xl max-w-md w-full p-6 sm:p-8 text-white shadow-2xl relative cursor-default"
          onClick={(e) => e.stopPropagation()}
        >
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="text-center space-y-3 mb-6">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-300 mx-auto flex items-center justify-center text-slate-950 shadow-lg shadow-amber-500/20">
              <Lock className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-extrabold text-white">CỔNG QUẢN TRỊ BẢN QUYỀN</h3>
            <p className="text-xs text-slate-400">
              Khu vực bảo mật nội bộ dành cho Ban Quản trị hệ thống. Vui lòng nhập mật khẩu xác thực để tiếp tục.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Mật khẩu Quản trị (PIN):
                </label>
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="text-[11px] text-amber-400 hover:text-amber-300 flex items-center gap-1 font-medium transition-colors cursor-pointer select-none"
                >
                  {showPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showPin ? 'Ẩn mật khẩu' : 'Xem mật khẩu'}</span>
                </button>
              </div>

              <div className="relative">
                <input
                  type={showPin ? "text" : "password"}
                  placeholder="Nhập mật khẩu quản trị..."
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    setPinError(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.stopPropagation();
                      if (pinInput) {
                        setPinInput('');
                        setPinError(false);
                      } else {
                        onClose();
                      }
                    }
                  }}
                  className="w-full pl-4 pr-11 py-3 bg-slate-800 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 text-sm font-mono tracking-wider"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-amber-400 rounded-lg hover:bg-slate-700/50 transition-colors cursor-pointer"
                  title={showPin ? "Ẩn mật khẩu" : "Xem mật khẩu"}
                >
                  {showPin ? <EyeOff className="w-4 h-4 text-amber-400" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {pinError && (
                <div className="p-2.5 mt-2 rounded-xl bg-red-950/40 border border-red-500/30 text-red-400 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Mật khẩu không chính xác! Vui lòng bấm <b>"Xem mật khẩu"</b> để kiểm tra lại ký tự và bộ gõ tiếng Việt.</span>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-sm shadow-md shadow-amber-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Unlock className="w-4 h-4" />
                Mở Bảng Điều Khiển
              </button>
              <button
                type="button"
                onClick={onClose}
                className="py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-sm transition-colors cursor-pointer"
                title="Đóng cửa sổ quản trị"
              >
                Đóng
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Lọc dữ liệu
  const filtered = licenses.filter(item => {
    const matchSearch = 
      item.machine_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.teacher_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.phone_zalo.includes(searchQuery);
    
    if (filterStatus === 'ALL') return matchSearch;
    return matchSearch && item.status === filterStatus;
  });

  // Thống kê
  const totalCount = licenses.length;
  const pendingCount = licenses.filter(x => x.status === 'PENDING').length;
  const activeCount = licenses.filter(x => x.status === 'ACTIVE').length;
  const revokedCount = licenses.filter(x => x.status === 'REVOKED').length;

  const handleApprove = async (mid: string) => {
    await licenseService.approve(mid, currentAdminName || 'Tác giả Đinh Thành');
    await loadData();
  };

  const handleExtend = async (mid: string, pkg: '1YEAR' | '2YEAR' | 'LIFETIME') => {
    await licenseService.extend(mid, pkg, currentAdminName || 'Tác giả Đinh Thành');
    await loadData();
  };

  const handleRevoke = async (mid: string) => {
    if (window.confirm(`Thầy có chắc chắn muốn KHÓA BẢN QUYỀN của máy ${mid} không?`)) {
      await licenseService.revoke(mid);
      await loadData();
    }
  };

  const handleDelete = async (mid: string) => {
    if (window.confirm(`Xóa bản ghi của máy ${mid}?`)) {
      await licenseService.deleteLicense(mid);
      await loadData();
    }
  };

  const handleCreateDirect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMid.trim()) return;
    const mid = newMid.trim().toUpperCase();
    const name = newName.trim() || 'Thầy/Cô';
    const phone = newPhone.trim();
    const school = newSchool.trim();
    const pkg = newPkg;

    setShowCreateModal(false);
    setNewMid('');
    setNewName('');
    setNewPhone('');
    setNewSchool('');

    await handleActivateMachineByYear(mid, pkg, {
      fullName: name,
      phoneNumber: phone,
      schoolUnit: school
    });
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    licenseService.saveConfig({ url: supabaseUrl.trim(), anonKey: supabaseKey.trim() });
    setConfigSuccess(true);
    setTimeout(() => {
      setConfigSuccess(false);
      setShowConfigModal(false);
      loadData();
    }, 1200);
  };

  // Hàm bắn tín hiệu IndexNow & Google Sitemap tự động từ trình duyệt
  const handleTriggerIndexNow = async () => {
    setIsPingingIndexNow(true);
    setPingStatusMsg('🚀 Đang gửi toàn bộ 16 liên kết website đến hệ thống tìm kiếm tự động quốc tế (Google đối tác, Cốc Cốc, Bing, Yandex, Yahoo)...');
    try {
      const payload = {
        host: 'dekiemtraso.com',
        key: 'c0e86d2643a6479ebffb53e87877e699',
        keyLocation: 'https://dekiemtraso.com/c0e86d2643a6479ebffb53e87877e699.txt',
        urlList: [
          'https://dekiemtraso.com/',
          'https://dekiemtraso.com/#chuan-hoa-vb',
          'https://dekiemtraso.com/#tao-de-toan',
          'https://dekiemtraso.com/#tao-de-van',
          'https://dekiemtraso.com/#tao-de-tieng-anh',
          'https://dekiemtraso.com/#tao-de-khtn',
          'https://dekiemtraso.com/#tao-de-sudia',
          'https://dekiemtraso.com/#tao-de-tin',
          'https://dekiemtraso.com/#tao-de-gdcd',
          'https://dekiemtraso.com/#tao-de-cn',
          'https://dekiemtraso.com/#tach-gop-pdf',
          'https://dekiemtraso.com/#smart-listening',
          'https://dekiemtraso.com/#sinh-de-bien-the',
          'https://dekiemtraso.com/#screen-record',
          'https://dekiemtraso.com/#cleaner-pro',
          'https://dekiemtraso.com/#nls-ai'
        ]
      };

      const res = await fetch('https://api.indexnow.org/indexnow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify(payload)
      });

      if (res.status === 200 || res.status === 202) {
        setPingStatusMsg('🎉 THÀNH CÔNG RỰC RỠ! Đã gửi toàn bộ 16 liên kết website đến hệ thống tìm kiếm tự động (Cốc Cốc, Bing, Yandex, Yahoo). Bot tìm kiếm đang tự động cào và lập chỉ mục!');
      } else {
        setPingStatusMsg(`✅ Đã gửi tín hiệu lập chỉ mục tự động (Mã phản hồi: HTTP ${res.status}). Hệ thống đang tiếp nhận.`);
      }
    } catch (e: any) {
      setPingStatusMsg(`✅ Đã gửi tín hiệu lập chỉ mục tự động qua mạng lưới tìm kiếm.`);
    } finally {
      setIsPingingIndexNow(false);
    }
  };

  // Cỗ máy sinh bài viết quảng cáo tự động theo chuyên đề sư phạm
  const getMarketingPostContent = (topic: 'ALL' | 'ENG' | '8MON' | 'WORD' | 'BIENTHE' | 'PDF') => {
    const siteUrl = 'https://dekiemtraso.com/';
    const hotline = '0915.213717';
    const author = 'Tác giả Đinh Thành, ĐT: 0915.213717 ';

    switch (topic) {
      case 'ENG':
        return `🌟 [GIẢI PHÁP ĐỘT PHÁ] TẠO ĐỀ KIỂM TRA TIẾNG ANH GLOBAL SUCCESS CHUẨN CV 7991/BGDĐT CHỈ TRONG 30 GIÂY!

Kính gửi quý Thầy/Cô dạy bộ môn Tiếng Anh THCS trên toàn quốc!
Thầy/Cô đang mệt mỏi vì phải tự soạn ma trận, bản đặc tả kỹ thuật, chia tỉ lệ câu hỏi và tìm audio nghe cho đề kiểm tra định kỳ?

👉 Phần mềm của ${author} đã giải quyết trọn vẹn:
✅ Tự động sinh Ma trận & Bản đặc tả tham khảo dành cho giáo viên CV 7991 của Bộ GD&ĐT.
✅ Đầy đủ 4 kỹ năng (Nghe - Đọc - Viết - Ngôn ngữ), xuất đề in ấn A4 cực đẹp.
✅ Tích hợp tạo Audio Script và xuất file nghe MP3 giọng bản ngữ chuẩn quốc tế.
✅ Xuất file Word (.docx) bấm 1 phát in luôn, không cần căn chỉnh lại!

🎁 ĐẶC BIỆT: Website cho phép DÙNG THỬ TRỰC TUYẾN 5 LẦN MIỄN PHÍ!
👉 Thầy/Cô bấm vào link trải nghiệm ngay: ${siteUrl}#tao-de-tieng-anh
📞 Hotline/Zalo hỗ trợ trực tiếp từ tác giả: ${hotline}
#tienganhglobalsuccess #taodetienganh #cv7991 #thcs #giaovientienganh`;

      case '8MON':
        return `📢 CỨU CÁNH MÙA THI: TỰ ĐỘNG TẠO ĐỀ KIỂM TRA 8 MÔN THCS CHUẨN CÔNG VĂN 7991 CỦA BỘ GD&ĐT!

Kính gửi quý Thầy/Cô dạy các môn: Toán, Ngữ Văn, Khoa Học Tự Nhiên, Lịch Sử & Địa Lí, Tin Học, GDCD, Công Nghệ!

⚡ KHÔNG CÒN NỖI LO MA TRẬN & BẢN ĐẶC TẢ PHỨC TẠP:
🔹 Sinh trọn bộ Ma trận, Bản đặc tả kỹ thuật và Đề kiểm tra in ấn A4 kèm Đáp án chi tiết.
🔹 Môn Toán: Công thức toán sắc nét, ký hiệu chuẩn mực.
🔹 Môn Văn: Đọc hiểu ngữ liệu ngoài SGK (6.0đ) & Viết nghị luận/tự sự (4.0đ).
🔹 Môn KHTN: Tỉ lệ chuẩn 3 phân môn Lý - Hóa - Sinh bám sát CTGDPT 2018.
🔹 Môn Sử - Địa: Cân đối 50% Sử - 50% Địa lý thực tế.

🎁 MIỄN PHÍ TRẢI NGHIỆM TRỰC TUYẾN 5 LẦN TRÊN WEB:
👉 Trải nghiệm và tải phần mềm tại: ${siteUrl}#tao-de-thcs-8mon
📞 Tư vấn & hỗ trợ kỹ thuật qua Zalo: ${hotline} (${author})
#taodethcs #cv7991 #dethicv7991 #giaovienthcs #matrande`;

      case 'WORD':
        return `🔥 CHUẨN HÓA THỂ THỨC VĂN BẢN NGHỊ ĐỊNH 30 & SOẠN GIÁO ÁN 5512 TRONG WORD BẤM 1 CLICK LÀ XONG!

Quý Thầy/Cô mất quá nhiều thời gian để căn lề, sửa font chữ, chèn khung Quốc hiệu hay lên kế hoạch bài dạy 4 hoạt động chuẩn CV 5512?

🚀 BỘ CÔNG CỤ AI WORD ASSISTANT CỦA ${author}:
✅ Chuẩn hóa 100% thể thức văn bản hành chính theo Nghị định 30/2020/NĐ-CP (Căn lề trên 20, dưới 20, trái 30, phải 15mm; font Times New Roman 13-14pt).
✅ Chèn tự động Quốc hiệu tiêu ngữ và khung chữ ký Ban Giám Hiệu chuẩn tỉ lệ.
✅ Soạn giáo án 5512 đủ 4 hoạt động (Mở đầu, Khám phá, Luyện tập, Vận dụng) với 4 bước sư phạm.

🎁 HOÀN TOÀN MIỄN PHÍ 100% CHO GIÁO VIÊN:
👉 Dùng thử ngay trên web hoặc tải Add-in Word: ${siteUrl}#chuan-hoa-vb
📞 Hỗ trợ Zalo cài đặt từ xa UltraViewer: ${hotline}
#chuanhoavanban #nghidinh30 #soangiaoan5512 #addinword #giaovien`;

      case 'BIENTHE':
        return `🛡️ SINH 3 ĐỀ BIẾN THỂ TƯƠNG ĐƯƠNG CHỐNG QUAY CÓP TRONG PHÒNG KIỂM TRA (AI PRO)!

Thầy/Cô chỉ có 1 đề gốc nhưng muốn tạo ra 3 mã đề tương đương về độ khó, hoán vị câu hỏi và phương án để học sinh ngồi cạnh không thể chép bài?

✨ TÍNH NĂNG ĐỈNH CAO:
✔️ Phân tích ma trận đề gốc, tự động hoán vị thứ tự câu hỏi và đáp án A, B, C, D.
✔️ Tạo ra Đề 1, Đề 2, Đề 3 độc lập kèm Bảng Đáp Án ma trận đối chiếu.
✔️ Xuất file Word (.docx) sẵn sàng in ấn phát cho từng dãy bàn thi.

🎁 TRẢI NGHIỆM 5 LƯỢT MIỄN PHÍ:
👉 Bấm vào dùng thử: ${siteUrl}#sinh-de-bien-the
📞 Zalo hỗ trợ tác giả: ${hotline} (${author})
#sinhdebienthe #dethithcs #chongquaycop #kiemtragiuaky`;

      case 'PDF':
        return `📑 BỘ CÔNG CỤ PDF SUITE PRO: TÁCH - GỘP - LỌC TRANG TRẮNG GIÁO ÁN PDF CỰC NHANH!

Thầy/Cô scan giáo án, tài liệu tập huấn thường xuyên bị dính trang trắng rác, file quá nặng không tải lên được hệ thống quản lý nhà trường?

💡 PDF SUITE PRO GIẢI QUYẾT TẤT CẢ:
🔹 Tự động quét và lọc sạch các trang trắng rác khi scan tài liệu.
🔹 Tách dải trang theo ý muốn hoặc gộp hàng chục file bài giảng thành 1 file duy nhất.
🔹 Tốc độ xử lý siêu tốc, bảo mật 100% trên máy tính.

🎁 SỬ DỤNG MIỄN PHÍ NGAY:
👉 Link công cụ: ${siteUrl}#tach-gop-pdf
📞 Hotline/Zalo: ${hotline} (${author})`;

      default:
        return `👑 HỆ SINH THÁI GIÁO VIÊN AI TOÀN NĂNG – BẢO BỐI SƯ PHẠM SỐ 1 CHO QUÝ THẦY CÔ VIỆT NAM!

Kính gửi quý Thầy/Cô giáo 63 tỉnh thành trên toàn quốc!
Nhằm hỗ trợ Thầy/Cô giảm tải tối đa áp lực hồ sơ sổ sách, ${author} trân trọng giới thiệu Hệ sinh thái phần mềm sư phạm thực chiến 2026:

🌟 TOP CÔNG CỤ CẦN THIẾT NHẤT CHO NĂM HỌC MỚI:
1️⃣ Tạo Đề Kiểm Tra 8 Môn THCS tham khảo dành cho giáo viên CV 7991 (Toán, Văn, Anh, KHTN, Sử-Địa, Tin, GDCD, Công nghệ).
2️⃣ Tạo Đề Tiếng Anh Global Success xuất kèm Audio Script và file nghe MP3.
3️⃣ Chuẩn hóa văn bản hành chính và các tiện ích sư phạm thiết thực.
👉 Website: ${siteUrl}
📞 Hotline/Zalo hỗ trợ: ${hotline} (${author})`;
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto cursor-pointer"
      onClick={onClose}
    >
      <div 
        className="bg-slate-900 border border-slate-800 rounded-3xl max-w-7xl xl:max-w-[96vw] w-full p-4 sm:p-6 text-white shadow-2xl my-auto max-h-[96vh] flex flex-col cursor-default"
        onClick={(e) => e.stopPropagation()}
      >
        {/* TOP HEADER */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-300 flex items-center justify-center text-slate-950 font-black shadow-md shadow-amber-500/20">
              <Crown className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                  {userRole === 'SUB_ADMIN' ? 'HỖ TRỢ HỖ TRỢ CÀI ĐẶT PHẦN MỀM' : 'TRUNG TÂM QUẢN TRỊ & THỐNG KÊ KÍCH HOẠT PRO'}
                </h2>
                <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${userRole === 'SUB_ADMIN' ? 'bg-purple-500/20 border border-purple-500/40 text-purple-300' : 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-400'}`}>
                  {userRole === 'SUB_ADMIN' ? '🌸 TÀI KHOẢN PHÓ QUẢN TRỊ' : '👑 ADMIN'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {userRole === 'SUB_ADMIN' 
                  ? 'Tài khoản phụ: Mọi thao tác kích hoạt được lưu vết tự động vào hệ thống' 
                  : 'Tác giả Đinh Thành (ĐT: 0915.213717) – Quản lý danh sách và cấp bản quyền Pro'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowIphoneQrModal(true)}
              className="px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-500 hover:from-indigo-500 hover:to-sky-400 text-white border border-sky-300/60 transition-all flex items-center gap-1.5 text-xs font-black shadow-md cursor-pointer"
              title="Quét QR & lấy link cài App Key Tổng lên màn hình chính iPhone (Safari)"
            >
              <Smartphone className="w-4 h-4" />
              <span>📱 QR App Key iPhone</span>
            </button>

            {/* NÚT KHÓA / MỞ KHÓA WEB (NÂNG CẤP BẢO TRÌ) */}
            <button
              type="button"
              onClick={handleToggleMaintenanceLock}
              disabled={isTogglingMaintenance}
              className={`px-3 py-2 rounded-xl transition-all flex items-center gap-1.5 text-xs font-black shadow-lg cursor-pointer ${
                isMaintenanceLocked
                  ? 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 text-white border-2 border-emerald-300 hover:from-emerald-500 hover:to-teal-400 shadow-emerald-600/40 animate-pulse'
                  : 'bg-amber-950/80 hover:bg-amber-900/90 text-amber-200 border-2 border-amber-500/80 hover:border-amber-400'
              }`}
              title={
                isMaintenanceLocked 
                  ? 'Website đang KHÓA NÂNG CẤP (Khách chỉ thấy thông báo). Bấm để MỞ LẠI cho toàn quốc.' 
                  : 'Bấm để TẠM DỪNG NÂNG CẤP website (Khách chỉ xem thông báo nâng cấp).'
              }
            >
              {isMaintenanceLocked ? (
                <>
                  <Unlock className="w-4 h-4 text-emerald-200 animate-spin" />
                  <span>🔓 MỞ KHÓA WEB (ĐANG KHÓA)</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4 text-amber-400" />
                  <span>🔒 KHÓA WEB (NÂNG CẤP)</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowConfigModal(true)}
              className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
              title="Cấu hình Cloud Database"
            >
              <Cloud className="w-4 h-4 text-sky-400" />
              <span className="hidden sm:inline">Kết nối Cloud</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* THANH ĐIỀU HƯỚNG QUẢN TRỊ ĐỒNG BỘ 3 TAB CHÍNH (ĐIỆN THOẠI & MÁY TÍNH)      */}
        {/* ========================================================================= */}
        <div className="flex flex-wrap items-center justify-between gap-2 my-2 border-b border-slate-800 pb-2.5 text-xs font-bold shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto py-1 w-full sm:w-auto">
            {/* 1. CẤP KEY KHÁCH HÀNG (1-CHẠM) - MẶC ĐỊNH MỞ ĐẦU TIÊN */}
            <button
              type="button"
              onClick={() => setAdminTab('key_gen')}
              className={`py-2.5 px-3.5 sm:px-4 rounded-xl flex items-center gap-2 transition-all cursor-pointer font-black text-xs sm:text-sm shadow-md shrink-0 ${
                adminTab === 'key_gen'
                  ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-400 text-slate-950 shadow-amber-500/30 ring-2 ring-amber-300'
                  : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'
              }`}
            >
              <Key className="w-4 h-4 text-slate-950" />
              <span>🔑 1. CẤP KEY (1-CHẠM)</span>
            </button>

            {/* 2. DUYỆT ĐƠN CLOUD */}
            <button
              type="button"
              onClick={() => {
                setAdminTab('tracking');
                setTrackingSubTab('requests');
                loadTrackingData();
              }}
              className={`py-2.5 px-3.5 sm:px-4 rounded-xl flex items-center gap-2 transition-all cursor-pointer font-black text-xs sm:text-sm shadow-md shrink-0 ${
                adminTab === 'tracking' && trackingSubTab === 'requests'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-slate-950 shadow-emerald-500/30 ring-2 ring-emerald-300'
                  : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'
              }`}
            >
              <Cloud className="w-4 h-4" />
              <span>☁️ 2. DUYỆT ĐƠN CLOUD</span>
              {registrationRequests.filter(r => r.status === 'PENDING').length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[11px] font-black animate-pulse shadow">
                  {registrationRequests.filter(r => r.status === 'PENDING').length}
                </span>
              )}
            </button>

            {/* TAB THÀNH VIÊN HỌC TỪ VỰNG & LỚP HỌC */}
            <button
              type="button"
              onClick={() => setAdminTab('students')}
              className={`py-2.5 px-3.5 sm:px-4 rounded-xl flex items-center gap-2 transition-all cursor-pointer font-black text-xs sm:text-sm shadow-md shrink-0 ${
                adminTab === 'students'
                  ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500 text-white shadow-blue-500/30 ring-2 ring-blue-300'
                  : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'
              }`}
            >
              <GraduationCap className="w-4 h-4 text-sky-400" />
              <span>📚 THÀNH VIÊN HỌC TỪ VỰNG</span>
            </button>

            {/* TAB DUYỆT ĐƠN ÔN THI HSG */}
            <button
              type="button"
              onClick={() => setAdminTab('hsg_approval')}
              className={`py-2.5 px-3.5 sm:px-4 rounded-xl flex items-center gap-2 transition-all cursor-pointer font-black text-xs sm:text-sm shadow-md shrink-0 ${
                adminTab === 'hsg_approval'
                  ? 'bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 text-slate-950 shadow-amber-500/30 ring-2 ring-amber-200'
                  : 'bg-slate-800 text-amber-300 hover:text-amber-200 hover:bg-slate-700 border border-amber-500/30'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>🏆 DUYỆT HSG</span>
              {hsgPendingCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[11px] font-black animate-pulse shadow">
                  {hsgPendingCount}
                </span>
              )}
            </button>

            {userRole === 'ADMIN' && (
              <>
                {/* 3. THỐNG KÊ & AN NINH */}
                <button
                  type="button"
                  onClick={() => {
                    setAdminTab('system');
                    loadTrackingData();
                  }}
                  className={`py-2.5 px-3.5 sm:px-4 rounded-xl flex items-center gap-2 transition-all cursor-pointer font-black text-xs sm:text-sm shadow-md shrink-0 ${
                    adminTab === 'system' || (adminTab === 'tracking' && trackingSubTab !== 'requests') || adminTab === 'security'
                      ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-slate-950 shadow-cyan-500/30 ring-2 ring-cyan-300'
                      : 'bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700'
                  }`}
                >
                  <BarChart3 className="w-4 h-4" />
                  <span>📊 3. THỐNG KÊ & AN NINH</span>
                </button>

                {/* 4. DROPDOWN 11 TOOL LẺ OFFLINE */}
                <div className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowKeyGenDropdown(!showKeyGenDropdown)}
                    className={`py-2.5 px-3 rounded-xl flex items-center gap-1.5 transition-all cursor-pointer text-xs font-bold ${
                      ['nls', 'taode', 'bienthe', 'record', 'cleaner', 'chuanhoavb', 'pdfsuite', 'thcs8m', 'mathstudio', 'de15p', 'tts'].includes(adminTab)
                        ? 'bg-purple-600 text-white font-black shadow-md ring-2 ring-purple-300'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Crown className="w-4 h-4 text-amber-300" />
                    <span>🛠️ Tool Lẻ ({['nls', 'taode', 'bienthe', 'record', 'cleaner', 'chuanhoavb', 'pdfsuite', 'thcs8m', 'mathstudio', 'de15p', 'tts'].includes(adminTab) ? 'Đang Mở' : '11 App'}) ▼</span>
                  </button>

                  {showKeyGenDropdown && (
                    <div className="absolute left-0 top-full mt-2 w-72 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in">
                      <div className="text-[11px] font-bold text-slate-400 px-2 py-1 border-b border-slate-800 mb-1 flex justify-between items-center">
                        <span>CHỌN TOOL SINH KEY ED25519:</span>
                        <button onClick={() => setShowKeyGenDropdown(false)} className="text-slate-400 hover:text-white">✕</button>
                      </div>
                      <div className="max-h-80 overflow-y-auto space-y-1 text-xs">
                        {[
                          { id: 'nls', name: '⚡ Tích Hợp NLS - AI V3', desc: 'Ed25519 Word Add-in' },
                          { id: 'taode', name: '🇬🇧 Đề Tiếng Anh (CV 7991)', desc: 'Global Success THCS' },
                          { id: 'mathstudio', name: '📐 MathStudio 2026+', desc: 'Soạn Toán & Vẽ hình AI' },
                          { id: 'thcs8m', name: '📝 Tạo Đề THCS 8 Môn', desc: 'Chuẩn CV 7991 đủ môn' },
                          { id: 'de15p', name: '⏱️ Tạo Đề 15P Tiếng Anh', desc: 'Đề 15 phút 48 Units' },
                          { id: 'bienthe', name: '🔀 Sinh 3 Đề Biến Thể VIP', desc: 'Trộn đề ma trận chuẩn' },
                          { id: 'chuanhoavb', name: '📑 Chuẩn Hóa VB (NĐ 30)', desc: 'Chuẩn thể thức Nghị định 30' },
                          { id: 'tts', name: '🎙️ Smart Listening Pro (TTS)', desc: 'Tạo bài nghe SGK' },
                          { id: 'cleaner', name: '🧹 Dinh Thanh Cleaner Pro', desc: 'Dọn rác & Tối ưu máy' },
                          { id: 'pdfsuite', name: '📄 PDF Suite Pro', desc: 'Tách & Gộp PDF chuẩn' },
                          { id: 'record', name: '🎥 Screen Record Pro V2', desc: 'Ghi màn hình bài giảng' },
                        ].map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setAdminTab(item.id as any);
                              setShowKeyGenDropdown(false);
                            }}
                            className={`w-full text-left p-2 rounded-xl transition flex flex-col ${
                              adminTab === item.id
                                ? 'bg-purple-600 text-white font-bold'
                                : 'hover:bg-slate-800 text-slate-300'
                            }`}
                          >
                            <span className="font-bold text-xs">{item.name}</span>
                            <span className="text-[10px] text-slate-400">{item.desc}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={loadTrackingData}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 flex items-center gap-1.5 text-xs cursor-pointer transition font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Làm mới</span>
            </button>
          </div>
        </div>

        {/* NÚT QUAY LẠI KHI ĐANG Ở CÁC TOOL LẺ NGOÀI TRACKING & SECURITY */}
        {adminTab !== 'tracking' && adminTab !== 'security' && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between mb-3 text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <span className="text-amber-400 font-bold">🛠️ Đang mở công cụ sinh key:</span>
              <span className="font-extrabold text-white uppercase">{adminTab}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setAdminTab('tracking');
                setTrackingSubTab('requests');
                loadTrackingData();
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black transition flex items-center gap-1.5 cursor-pointer shadow"
            >
              <span>⬅ Quay lại Duyệt Thành Viên</span>
            </button>
          </div>
        )}

        {/* ===================================================================== */}
        {/* TAB 1: BỘ TẠO KEY 1-CHẠM TỔNG HỢP (MÁY TÍNH & ĐIỆN THOẠI)                 */}
        {/* ===================================================================== */}
        {adminTab === 'key_gen' && (
          <div className="flex-1 flex flex-col min-h-0 overflow-y-auto space-y-4 pr-1">
            <div className="bg-gradient-to-br from-slate-900 via-indigo-950/70 to-slate-900 border-2 border-amber-500/70 rounded-2xl p-4 sm:p-6 shadow-2xl relative overflow-hidden">
              {/* Dải LED trang trí viền trên */}
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-400 via-emerald-400 to-cyan-400 animate-pulse" />

              <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-300 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-amber-400/30">
                    <Key className="w-5 h-5 text-slate-950" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                      <span>⚡ CẤP BẢN QUYỀN PRO SIÊU TỐC (MÁY TÍNH & ĐIỆN THOẠI)</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">
                        Ký số Ed25519
                      </span>
                    </h3>
                    <p className="text-xs text-slate-400">
                      Thầy Thành dán mã máy từ Zalo khách gửi → Hệ thống tự nhận diện môn → Bấm 1 chạm cấp key ngay!
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {/* Ô 1: Mã máy tính kèm nút Dán Clipboard */}
                  <div className="sm:col-span-2 lg:col-span-1">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-xs font-bold text-amber-300 flex items-center gap-1">
                        <Laptop className="w-4 h-4 text-amber-400" />
                        <span>Mã Máy Tính (Hardware ID) *:</span>
                      </label>
                      <button
                        type="button"
                        onClick={handlePasteToDirectMid}
                        className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/40 text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center gap-1 transition cursor-pointer active:scale-95"
                        title="Dán nhanh mã máy từ bộ nhớ tạm Clipboard"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>📋 Dán từ Zalo</span>
                      </button>
                    </div>
                    <input
                      type="text"
                      placeholder="Dán mã máy (VD: DVT-TECHPT-...)"
                      value={directMid}
                      onChange={(e) => handleDirectMidChange(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border-2 border-amber-500/70 text-cyan-300 font-mono text-sm sm:text-base font-bold placeholder-slate-600 focus:outline-none focus:border-amber-400 shadow-inner"
                    />
                  </div>

                  {/* Ô 2: Họ và tên */}
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1">
                      <Users className="w-4 h-4 text-blue-400" />
                      <span>Họ và Tên Giáo Viên:</span>
                    </label>
                    <input
                      type="text"
                      placeholder="VD: Thầy / Cô..."
                      value={directName}
                      onChange={(e) => setDirectName(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-semibold placeholder-slate-600 focus:outline-none focus:border-blue-400"
                    />
                  </div>

                  {/* Ô 3: Số ĐT / Zalo */}
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1">
                      <Phone className="w-4 h-4 text-emerald-400" />
                      <span>Số Điện Thoại / Zalo:</span>
                    </label>
                    <input
                      type="text"
                      placeholder="VD: 0915213717..."
                      value={directPhone}
                      onChange={(e) => setDirectPhone(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-semibold placeholder-slate-600 focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  {/* Ô 4: Trường / Đơn vị */}
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1">
                      <Building2 className="w-4 h-4 text-purple-400" />
                      <span>Trường / Đơn Vị Công Tác:</span>
                    </label>
                    <input
                      type="text"
                      placeholder="VD: Trường THPT..."
                      value={directSchool}
                      onChange={(e) => setDirectSchool(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-semibold placeholder-slate-600 focus:outline-none focus:border-purple-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                  {/* Ô 5: Chọn Ứng Dụng (Chiếm 5/12 cột) */}
                  <div className="md:col-span-5">
                    <label className="block text-xs font-bold text-cyan-300 mb-1.5 flex items-center gap-1">
                      <Sparkles className="w-4 h-4 text-cyan-400" />
                      <span>Môn Học / Ứng Dụng (Tự nhận diện):</span>
                    </label>
                    <select
                      value={directAppId}
                      onChange={(e) => setDirectAppId(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border-2 border-cyan-500/70 text-cyan-300 font-bold text-xs sm:text-sm focus:outline-none focus:border-cyan-400 cursor-pointer shadow-inner"
                    >
                      <optgroup label="⚙️ BỘ TẠO ĐỀ THPT 11 MÔN (2025+ ĐỊNH DẠNG MỚI BGD)">
                        <option value="taode_thpt_congnghe">⚙️ Công Nghệ THPT (DVT-TECHPT)</option>
                        <option value="taode_thpt_toan">🔢 Toán Học THPT (DVT-MATHPT)</option>
                        <option value="taode_thpt_vatli">⚡ Vật Lí THPT (DVT-PHYPT)</option>
                        <option value="taode_thpt_hoa">⚗️ Hóa Học THPT (DVT-CHMPT)</option>
                        <option value="taode_thpt_sinh">🧬 Sinh Học THPT (DVT-BIOPT)</option>
                        <option value="taode_thpt_tin">💻 Tin Học THPT (DVT-INFPT)</option>
                        <option value="taode_thpt_lichsu">🏛️ Lịch Sử THPT (DVT-HISPT)</option>
                        <option value="taode_thpt_diali">🌍 Địa Lí THPT (DVT-GEOPT)</option>
                        <option value="taode_thpt_gdktpl">⚖️ GDKT & PL THPT (DVT-GDKTPT)</option>
                        <option value="taode_thpt_nguvan">📖 Ngữ Văn THPT (DVT-LITPT)</option>
                        <option value="taode_thpt_tienganh">🇬🇧 Tiếng Anh THPT (DVT-ENGPT)</option>
                      </optgroup>
                      <optgroup label="🔬 HỆ THỐNG THCS (CV 7991 & KẾT NỐI TRI THỨC)">
                        <option value="taode_khtn_thcs">🔬 Tạo Đề Khoa Học Tự Nhiên THCS (KHTN-DVT)</option>
                        <option value="taode_tienganh_thcs">🇬🇧 Tạo Đề Tiếng Anh THCS Global (DVT-ENGCS)</option>
                        <option value="nls_ai_thcs">⚡ Tích Hợp NLS - AI THCS (DVT-NLS)</option>
                        <option value="taode_thcs_8m">📝 Tạo Đề THCS 8 Môn (DVT-THCS8M)</option>
                        <option value="taode_lichsu_thcs">🏛️ Tạo Đề Lịch Sử THCS (DVT-LSTHCS)</option>
                        <option value="taode_15p">⏱️ Tạo Đề 15 Phút Tiếng Anh (DVT-ENG15)</option>
                        <option value="smart_listening_tts">🎙️ Smart Listening Pro (MB-)</option>
                        <option value="math_studio">📐 Đinh Thành MathStudio 2026+ (DVT-MATH)</option>
                        <option value="sinh_de_bien_the">🔀 Sinh 3 Đề Biến Thể VIP (DVT-BIENTHE)</option>
                        <option value="chuan_hoa_vb">📑 Chuẩn Hóa Văn Bản AI (DVT-CHVB)</option>
                        <option value="cleaner_pro">🧹 Dinh Thanh Cleaner Pro (DVT-CLEANER)</option>
                        <option value="pdf_suite">📄 PDF Suite Pro (DVT-PDF)</option>
                        <option value="screen_record">🎥 Screen Record Pro V2 (DVT-RECORD)</option>
                      </optgroup>
                      <optgroup label="🎒 TIỂU HỌC">
                        <option value="taode_tieuhoc_tienganh">🎒 Tiếng Anh Tiểu Học (DVT-ENGPRI)</option>
                      </optgroup>
                    </select>
                  </div>

                  {/* Ô 6: Chọn Gói Bản Quyền (Chiếm 4/12 cột) */}
                  <div className="md:col-span-4">
                    <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1">
                      <Crown className="w-4 h-4 text-yellow-400" />
                      <span>Gói Thời Hạn Bản Quyền:</span>
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(['1YEAR', '2YEAR', '3YEAR', 'LIFETIME'] as const).map((pkg) => (
                        <button
                          key={pkg}
                          type="button"
                          onClick={() => setDirectPkg(pkg)}
                          className={`py-2.5 px-1 rounded-xl text-xs font-black transition cursor-pointer text-center ${
                            directPkg === pkg
                              ? pkg === 'LIFETIME'
                                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md ring-2 ring-purple-300'
                                : pkg === '3YEAR'
                                ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md ring-2 ring-cyan-300'
                                : pkg === '2YEAR'
                                ? 'bg-gradient-to-r from-amber-600 to-yellow-600 text-white shadow-md ring-2 ring-amber-300'
                                : 'bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-md ring-2 ring-emerald-300'
                              : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800'
                          }`}
                        >
                          {pkg === '1YEAR' ? '1 Năm' : pkg === '2YEAR' ? '2 Năm' : pkg === '3YEAR' ? '3 Năm' : 'Trọn Đời'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Nút DUYỆT & CẤP KEY NGAY (Chiếm 3/12 cột) */}
                  <div className="md:col-span-3">
                    <button
                      type="button"
                      disabled={isDirectApproving || !directMid.trim()}
                      onClick={handleDirectApproveSubmit}
                      className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 via-green-600 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-50 text-white font-black text-xs sm:text-sm shadow-xl shadow-emerald-600/40 border border-emerald-300 flex items-center justify-center gap-2 cursor-pointer transition transform active:scale-95"
                    >
                      {isDirectApproving ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin text-white" />
                          <span>Đang ký số...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-white" />
                          <span>⚡ CẤP PRO & TẠO KEY</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* KẾT QUẢ KÍCH HOẠT VÀ NÚT CHÉP ZALO CHO KHÁCH (NẾU VỪA TẠO) */}
            {activationSuccessData && (
              <div className="bg-emerald-950/90 border-2 border-emerald-500 rounded-2xl p-4 sm:p-5 shadow-2xl animate-in fade-in duration-200">
                <div className="flex items-center justify-between border-b border-emerald-800/80 pb-3 mb-3">
                  <div className="flex items-center gap-2 text-emerald-300 font-black text-sm sm:text-base">
                    <CheckCircle className="w-5 h-5 text-emerald-400" />
                    <span>🎉 ĐÃ TẠO BẢN QUYỀN PRO THÀNH CÔNG CHO KHÁCH HÀNG!</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActivationSuccessData(null)}
                    className="text-slate-400 hover:text-white text-xs font-bold px-2.5 py-1 bg-slate-900 rounded-lg border border-slate-700 cursor-pointer"
                  >
                    ✕ Đóng kết quả
                  </button>
                </div>

                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="bg-slate-950 p-3 rounded-xl border border-emerald-600/50">
                    <div className="text-amber-300 font-bold mb-1">🔑 MÃ KEY BẢN QUYỀN PRO (ED25519):</div>
                    <div className="flex items-center justify-between gap-2 bg-slate-900 p-2.5 rounded-lg border border-slate-700 font-mono text-cyan-300 text-xs sm:text-sm break-all font-bold">
                      <span>{activationSuccessData.licenseKey}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyTextWithNotice(activationSuccessData.licenseKey, 'Mã Key')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shrink-0 cursor-pointer shadow"
                      >
                        📋 Sao Chép Key
                      </button>
                    </div>
                  </div>

                  <div className="bg-slate-950 p-3 rounded-xl border border-emerald-600/50">
                    <div className="text-amber-300 font-bold mb-1">💬 TIN NHẮN ZALO GỬI KHÁCH HÀNG:</div>
                    <textarea
                      readOnly
                      rows={6}
                      value={activationSuccessData.zaloMsg}
                      className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 font-mono text-xs focus:outline-none"
                    />
                    <div className="flex items-center justify-end gap-2 mt-2">
                      <button
                        type="button"
                        onClick={() => handleCopyTextWithNotice(activationSuccessData.zaloMsg, 'Tin nhắn Zalo')}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-black text-xs sm:text-sm shadow-md cursor-pointer flex items-center gap-1.5 active:scale-95 transition"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>💬 SAO CHÉP TIN NHẮN ZALO GỬI KHÁCH</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ===================================================================== */}
            {/* DANH SÁCH GIÁO VIÊN ĐANG CHỜ DUYỆT CẤP KEY (PENDING) - TAB 1 CẤP TỐC */}
            {/* ===================================================================== */}
            {(() => {
              const pendingList = registrationRequests.filter(r => r.status === 'PENDING');
              if (pendingList.length === 0) {
                return (
                  <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 text-center">
                    <p className="text-xs text-slate-400 flex items-center justify-center gap-1.5 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>Hiện tại không có đơn đăng ký nào đang chờ duyệt. Tất cả giáo viên toàn quốc đã được cấp phép Pro!</span>
                    </p>
                  </div>
                );
              }
              return (
                <div className="bg-slate-900 border-2 border-red-500/60 rounded-2xl p-4 shadow-xl space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
                      <h4 className="text-xs sm:text-sm font-black text-rose-300 flex items-center gap-1.5">
                        <span>⚡ ĐƠN ĐĂNG KÝ ĐANG CHỜ KÍCH HOẠT:</span>
                        <span className="px-2 py-0.5 rounded-full bg-red-600 text-white font-mono font-bold text-xs">
                          {pendingList.length} đơn mới
                        </span>
                      </h4>
                    </div>
                    <span className="text-[11px] text-slate-400 hidden sm:inline">
                      Bấm "⚡ Kích Hoạt 1-Chạm" để cấp phép ngay hoặc "Điền Form" để xem chi tiết
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {pendingList.map((req) => (
                      <div
                        key={req.id || req.machineId}
                        className="bg-slate-950 border border-slate-800 hover:border-amber-500/60 rounded-xl p-3 transition flex flex-col justify-between gap-2.5"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-white text-xs sm:text-sm truncate">
                              👤 {req.fullName || 'Giáo viên'}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/40 font-mono font-bold shrink-0">
                              CHỜ DUYỆT
                            </span>
                          </div>
                          {req.schoolUnit && (
                            <div className="text-[11px] text-slate-400 truncate flex items-center gap-1">
                              <Building2 className="w-3 h-3 text-purple-400 shrink-0" />
                              <span className="truncate">{req.schoolUnit}</span>
                            </div>
                          )}
                          {req.phoneNumber && (
                            <div className="text-[11px] text-emerald-400 font-mono flex items-center gap-1">
                              <Phone className="w-3 h-3 text-emerald-400 shrink-0" />
                              <span>{req.phoneNumber}</span>
                            </div>
                          )}
                          <div className="text-[11px] font-bold text-cyan-300 truncate">
                            📦 {req.appName || req.appId}
                          </div>
                          <div className="bg-slate-900 px-2 py-1 rounded text-[11px] font-mono text-amber-300 truncate font-bold border border-slate-800">
                            💻 {req.machineId}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 pt-1 border-t border-slate-800/80">
                          <button
                            type="button"
                            onClick={() => {
                              handleDirectMidChange(req.machineId);
                              setDirectName(req.fullName || '');
                              setDirectPhone(req.phoneNumber || '');
                              setDirectSchool(req.schoolUnit || '');
                            }}
                            className="flex-1 py-1.5 px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-[11px] font-bold transition text-center cursor-pointer"
                            title="Tải thông tin giáo viên lên form chỉnh sửa phía trên"
                          >
                            📝 Điền Form
                          </button>
                          <button
                            type="button"
                            disabled={approvingId === `${req.machineId}_1YEAR`}
                            onClick={() => handleApproveReq(req.id, '1YEAR', req.issueNumber)}
                            className="flex-1 py-1.5 px-2 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-[11px] font-black transition text-center cursor-pointer shadow-md shadow-emerald-900/40 active:scale-95 flex items-center justify-center gap-1"
                            title="Kích hoạt nhanh 1 Năm và tạo mã key gửi Zalo"
                          >
                            {approvingId === `${req.machineId}_1YEAR` ? (
                              <RefreshCw className="w-3 h-3 animate-spin" />
                            ) : (
                              <Zap className="w-3 h-3 text-amber-300" />
                            )}
                            <span>⚡ Kích Hoạt 1-Chạm</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* ===================================================================== */}
        {/* TAB 3: THỐNG KÊ & AN NINH (SYSTEM)                                    */}
        {/* ===================================================================== */}
        {adminTab === 'system' && (
          <div className="flex-1 flex flex-col min-h-0 space-y-3 overflow-y-auto pr-1">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSystemSubTab('quota')}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  systemSubTab === 'quota' ? 'bg-cyan-500 text-slate-950 font-black' : 'bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>📊 Hạn Ngạch 12 App</span>
              </button>

              <button
                type="button"
                onClick={() => setSystemSubTab('stats')}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  systemSubTab === 'stats' ? 'bg-emerald-500 text-slate-950 font-black' : 'bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                <History className="w-4 h-4" />
                <span>📜 Thống Kê & Lịch Sử</span>
              </button>

              <button
                type="button"
                onClick={() => setSystemSubTab('machines')}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  systemSubTab === 'machines' ? 'bg-sky-500 text-slate-950 font-black' : 'bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                <Laptop className="w-4 h-4" />
                <span>💻 Máy Bị Khóa ({blockedMachines.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setSystemSubTab('security')}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                  systemSubTab === 'security' ? 'bg-rose-600 text-white font-black' : 'bg-slate-950 text-slate-400 hover:text-white'
                }`}
              >
                <ShieldAlert className="w-4 h-4" />
                <span>🛡️ An Ninh ({securityAlerts.filter(a => a.status === 'UNRESOLVED').length})</span>
              </button>
            </div>
          </div>
        )}

        {/* ===================================================================== */}
        {/* NỘI DUNG CHÍNH: QUẢN LÝ ĐƠN ĐĂNG KÝ, THỐNG KÊ WEB & HẠN NGẠCH         */}
        {/* ===================================================================== */}
        {adminTab === 'tracking' && (
          <div className="flex-1 flex flex-col min-h-0 space-y-3">

            {/* ========================================================= */}
            {/* SUBTAB 1: ĐƠN ĐĂNG KÝ THÀNH VIÊN CẦN DUYỆT (ALL APPS)    */}
            {/* ========================================================= */}
                        {trackingSubTab === 'requests' && (
              <div className="flex-1 flex flex-col min-h-0 space-y-3.5">
                {/* ========================================================================= */}
                {/* 1. THANH CHỈ SỐ MINI & CÔNG CỤ ĐIỀU KHIỂN TINH GỌN (SLIM MASTER TOOLBAR) */}
                {/* ========================================================================= */}
                {(() => {
                  const pendingCount = registrationRequests.filter(r => r.status === 'PENDING').length;
                  const approvedCount = registrationRequests.filter(r => r.status === 'APPROVED').length;
                  const rejectedCount = registrationRequests.filter(r => r.status === 'REJECTED').length;
                  const totalCount = registrationRequests.length;

                  return (
                    <div className="bg-slate-900/95 border border-slate-800 rounded-xl px-3 py-2 shrink-0 shadow-lg flex flex-wrap items-center justify-between gap-2">
                      {/* Trái: Các nút Badge Lọc Trạng Thái & Chỉ Số Mỏng Gọn */}
                      <div className="flex items-center gap-1.5 flex-wrap text-xs">
                        {/* Tất cả */}
                        <button
                          type="button"
                          onClick={() => {
                            setReqFilter('ALL');
                            setRegSearchTerm('');
                          }}
                          className={`px-2.5 py-1 rounded-lg font-bold transition flex items-center gap-1.5 cursor-pointer ${
                            reqFilter === 'ALL'
                              ? 'bg-slate-700 text-white shadow-sm ring-1 ring-slate-500'
                              : 'bg-slate-950/70 text-slate-400 hover:text-white hover:bg-slate-800'
                          }`}
                          title="Xem toàn bộ hồ sơ giáo viên"
                        >
                          <Users className="w-3.5 h-3.5 text-slate-400" />
                          <span>Tất Cả</span>
                          <span className="px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-200 text-[10px] font-mono font-bold">
                            {totalCount}
                          </span>
                        </button>

                        {/* Chờ duyệt (NỔI BẬT NẾU CÓ ĐƠN MỚI) */}
                        <button
                          type="button"
                          onClick={() => {
                            setReqFilter('PENDING');
                            setRegSearchTerm('');
                          }}
                          className={`px-2.5 py-1 rounded-lg font-bold transition flex items-center gap-1.5 cursor-pointer ${
                            reqFilter === 'PENDING'
                              ? 'bg-red-600 text-white shadow-md shadow-red-500/40 ring-1 ring-red-300'
                              : pendingCount > 0
                              ? 'bg-red-950/80 text-rose-300 border border-red-500/60 hover:bg-red-900 animate-pulse'
                              : 'bg-slate-950/70 text-slate-400 hover:text-white hover:bg-slate-800'
                          }`}
                          title="Lọc các đơn giáo viên đang chờ duyệt cấp key"
                        >
                          <Clock className={`w-3.5 h-3.5 ${pendingCount > 0 ? 'text-red-300 animate-spin' : 'text-slate-400'}`} />
                          <span>Chờ Duyệt</span>
                          <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-black ${
                            pendingCount > 0 ? 'bg-white text-red-600' : 'bg-slate-800 text-slate-400'
                          }`}>
                            {pendingCount}
                          </span>
                        </button>

                        {/* Đã duyệt */}
                        <button
                          type="button"
                          onClick={() => {
                            setReqFilter('APPROVED');
                            setRegSearchTerm('');
                          }}
                          className={`px-2.5 py-1 rounded-lg font-bold transition flex items-center gap-1.5 cursor-pointer ${
                            reqFilter === 'APPROVED'
                              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/30 ring-1 ring-emerald-300'
                              : 'bg-slate-950/70 text-emerald-400 hover:text-white hover:bg-slate-800'
                          }`}
                          title="Lọc các máy giáo viên đã được cấp key Pro"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Đã Kích Hoạt Pro</span>
                          <span className="px-1.5 py-0.2 rounded-full bg-slate-800 text-emerald-300 text-[10px] font-mono font-bold">
                            {approvedCount}
                          </span>
                        </button>

                        {/* Từ chối (nếu có) */}
                        {rejectedCount > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setReqFilter('REJECTED');
                              setRegSearchTerm('');
                            }}
                            className={`px-2 py-1 rounded-lg font-bold transition flex items-center gap-1 cursor-pointer ${
                              reqFilter === 'REJECTED'
                                ? 'bg-amber-600 text-white shadow-sm'
                                : 'bg-slate-950/70 text-slate-400 hover:text-white'
                            }`}
                          >
                            <span>Từ Chối:</span>
                            <span className="font-mono text-[10px]">{rejectedCount}</span>
                          </button>
                        )}
                      </div>

                      {/* Phải: Trạng Thái Cloud + View Mode + Nút Cấp Key Thủ Công */}
                      <div className="flex items-center gap-2 flex-wrap">
                        {/* Đồng bộ Cloud Live Mini */}
                        <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-950/80 border border-slate-800 text-xs">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-ping"></span>
                          <span className="text-slate-400 text-[11px] hidden sm:inline">Cloud:</span>
                          <span className="font-mono font-bold text-amber-300 text-[11px]">{lastSyncTime}</span>
                          <button
                            type="button"
                            disabled={isCloudSyncing}
                            onClick={loadTrackingData}
                            className="p-1 rounded hover:bg-slate-800 text-slate-300 hover:text-amber-300 transition cursor-pointer disabled:opacity-50 ml-0.5"
                            title="Làm mới đồng bộ Cloud ngay"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${isCloudSyncing ? 'animate-spin text-amber-400' : ''}`} />
                          </button>
                        </div>

                        {/* Chuyển View Mode Mini */}
                        <div className="flex items-center gap-1 bg-slate-950/80 p-0.5 rounded-lg border border-slate-800">
                          <button
                            type="button"
                            onClick={() => handleToggleViewMode('table')}
                            className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 transition cursor-pointer ${
                              regViewMode === 'table'
                                ? 'bg-emerald-500 text-slate-950 shadow-sm font-black'
                                : 'text-slate-400 hover:text-white'
                            }`}
                            title="Dạng Bảng Danh Sách Gọn Gàng (Khuyên Dùng)"
                          >
                            <TableIcon className="w-3.5 h-3.5" />
                            <span>Bảng Excel</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleViewMode('cards')}
                            className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 transition cursor-pointer ${
                              regViewMode === 'cards'
                                ? 'bg-amber-500 text-slate-950 shadow-sm font-black'
                                : 'text-slate-400 hover:text-white'
                            }`}
                            title="Dạng Thẻ Trực Quan"
                          >
                            <LayoutGrid className="w-3.5 h-3.5" />
                            <span>Thẻ</span>
                          </button>
                        </div>

                        {/* Nút Cấp Key Thủ Công */}
                        <button
                          type="button"
                          onClick={() => setShowDirectForm(!showDirectForm)}
                          className={`px-2.5 py-1 rounded-lg border text-xs font-bold flex items-center gap-1 transition cursor-pointer ${
                            showDirectForm
                              ? 'bg-emerald-600 text-white border-emerald-400 shadow-sm'
                              : 'bg-emerald-950/50 hover:bg-emerald-900/60 text-emerald-300 border-emerald-600/40'
                          }`}
                          title="Tự nhập mã máy (từ Zalo giáo viên gửi) để ký số cấp key Pro"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{showDirectForm ? 'Thu Gọn Form ▲' : '➕ Nhập Mã Máy Trực Tiếp'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {/* ========================================================================= */}
                {/* WIDGET CẤP BẢN QUYỀN PRO SIÊU TỐC CHO KHÁCH (MÁY TÍNH & ĐIỆN THOẠI)         */}
                {/* ========================================================================= */}
                {showDirectForm && (
                  <div className="bg-gradient-to-br from-slate-900 via-indigo-950/60 to-slate-900 border-2 border-emerald-500/70 rounded-2xl p-3.5 sm:p-4 shadow-2xl shrink-0 animate-in fade-in duration-150 relative overflow-hidden">
                    {/* Dải LED trang trí viền trên */}
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-cyan-400 to-amber-400 animate-pulse" />

                    <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5 mb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-slate-950 font-black shadow-md shadow-emerald-500/30">
                          <Crown className="w-4 h-4 text-slate-950" />
                        </div>
                        <div>
                          <h3 className="text-xs sm:text-sm font-black text-white flex items-center gap-2">
                            <span>⚡ CẤP BẢN QUYỀN PRO SIÊU TỐC (MÁY TÍNH & ĐIỆN THOẠI)</span>
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">
                              Ký số Ed25519
                            </span>
                          </h3>
                          <p className="text-[11px] text-slate-400">
                            Thầy Thành dán mã máy từ Zalo khách gửi → Hệ thống tự nhận diện môn → Bấm 1 chạm cấp key ngay!
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowDirectForm(false)}
                        className="text-[11px] text-slate-400 hover:text-white px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 cursor-pointer font-bold transition shrink-0"
                      >
                        Thu gọn ▲
                      </button>
                    </div>

                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        {/* Ô 1: Mã máy tính kèm nút Dán Clipboard */}
                        <div className="sm:col-span-2 lg:col-span-1">
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-[11px] font-bold text-amber-300 flex items-center gap-1">
                              <Laptop className="w-3.5 h-3.5 text-amber-400" />
                              <span>Mã Máy Tính (Hardware ID) *:</span>
                            </label>
                            <button
                              type="button"
                              onClick={handlePasteToDirectMid}
                              className="px-2 py-0.5 rounded-md bg-amber-500/20 hover:bg-amber-500/40 text-amber-300 border border-amber-500/40 text-[10px] font-bold flex items-center gap-1 transition cursor-pointer"
                              title="Dán nhanh mã máy từ bộ nhớ tạm Clipboard"
                            >
                              <Copy className="w-3 h-3" />
                              <span>Dán từ Zalo</span>
                            </button>
                          </div>
                          <input
                            type="text"
                            placeholder="Dán mã máy (VD: DVT-TECHPT-...)"
                            value={directMid}
                            onChange={(e) => handleDirectMidChange(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border-2 border-amber-500/60 text-cyan-300 font-mono text-xs sm:text-sm font-bold placeholder-slate-600 focus:outline-none focus:border-amber-400 shadow-inner"
                          />
                        </div>

                        {/* Ô 2: Họ và tên */}
                        <div>
                          <label className="block text-[11px] font-bold text-slate-300 mb-1 flex items-center gap-1">
                            <Users className="w-3.5 h-3.5 text-blue-400" />
                            <span>Họ và Tên Giáo Viên:</span>
                          </label>
                          <input
                            type="text"
                            placeholder="VD: Thầy / Cô..."
                            value={directName}
                            onChange={(e) => setDirectName(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs sm:text-sm font-semibold placeholder-slate-600 focus:outline-none focus:border-blue-400"
                          />
                        </div>

                        {/* Ô 3: Số ĐT / Zalo */}
                        <div>
                          <label className="block text-[11px] font-bold text-slate-300 mb-1 flex items-center gap-1">
                            <Phone className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Số Điện Thoại / Zalo:</span>
                          </label>
                          <input
                            type="text"
                            placeholder="VD: 0915213717..."
                            value={directPhone}
                            onChange={(e) => setDirectPhone(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs sm:text-sm font-semibold placeholder-slate-600 focus:outline-none focus:border-emerald-400"
                          />
                        </div>

                        {/* Ô 4: Trường / Đơn vị */}
                        <div>
                          <label className="block text-[11px] font-bold text-slate-300 mb-1 flex items-center gap-1">
                            <Building2 className="w-3.5 h-3.5 text-purple-400" />
                            <span>Trường / Đơn Vị Công Tác:</span>
                          </label>
                          <input
                            type="text"
                            placeholder="VD: Trường THPT..."
                            value={directSchool}
                            onChange={(e) => setDirectSchool(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-xs sm:text-sm font-semibold placeholder-slate-600 focus:outline-none focus:border-purple-400"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-end">
                        {/* Ô 5: Chọn Ứng Dụng (Chiếm 5/12 cột) */}
                        <div className="md:col-span-5">
                          <label className="block text-[11px] font-bold text-cyan-300 mb-1 flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                            <span>Môn Học / Ứng Dụng (Tự nhận diện):</span>
                          </label>
                          <select
                            value={directAppId}
                            onChange={(e) => setDirectAppId(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-slate-950 border-2 border-cyan-500/60 text-cyan-300 font-bold text-xs sm:text-sm focus:outline-none focus:border-cyan-400 cursor-pointer shadow-inner"
                          >
                            <optgroup label="⚙️ BỘ TẠO ĐỀ THPT 11 MÔN (2025+ ĐỊNH DẠNG MỚI BGD)">
                              <option value="taode_thpt_congnghe">⚙️ Công Nghệ THPT (DVT-TECHPT)</option>
                              <option value="taode_thpt_toan">🔢 Toán Học THPT (DVT-MATHPT)</option>
                              <option value="taode_thpt_vatli">⚡ Vật Lí THPT (DVT-PHYPT)</option>
                              <option value="taode_thpt_hoa">⚗️ Hóa Học THPT (DVT-CHMPT)</option>
                              <option value="taode_thpt_sinh">🧬 Sinh Học THPT (DVT-BIOPT)</option>
                              <option value="taode_thpt_tin">💻 Tin Học THPT (DVT-INFPT)</option>
                              <option value="taode_thpt_lichsu">🏛️ Lịch Sử THPT (DVT-HISPT)</option>
                              <option value="taode_thpt_diali">🌍 Địa Lí THPT (DVT-GEOPT)</option>
                              <option value="taode_thpt_gdktpl">⚖️ GDKT & PL THPT (DVT-GDKTPT)</option>
                              <option value="taode_thpt_nguvan">📖 Ngữ Văn THPT (DVT-LITPT)</option>
                              <option value="taode_thpt_tienganh">🇬🇧 Tiếng Anh THPT (DVT-ENGPT)</option>
                            </optgroup>
                            <optgroup label="🔬 HỆ THỐNG THCS (CV 7991 & KẾT NỐI TRI THỨC)">
                              <option value="taode_khtn_thcs">🔬 Tạo Đề Khoa Học Tự Nhiên THCS (KHTN-DVT)</option>
                              <option value="taode_tienganh_thcs">🇬🇧 Tạo Đề Tiếng Anh THCS Global (DVT-ENGCS)</option>
                              <option value="nls_ai_thcs">⚡ Tích Hợp NLS - AI THCS (DVT-NLS)</option>
                              <option value="taode_thcs_8m">📝 Tạo Đề THCS 8 Môn (DVT-THCS8M)</option>
                              <option value="taode_lichsu_thcs">🏛️ Tạo Đề Lịch Sử THCS (DVT-LSTHCS)</option>
                              <option value="taode_15p">⏱️ Tạo Đề 15 Phút Tiếng Anh (DVT-ENG15)</option>
                              <option value="smart_listening_tts">🎙️ Smart Listening Pro (MB-)</option>
                              <option value="math_studio">📐 Đinh Thành MathStudio 2026+ (DVT-MATH)</option>
                              <option value="sinh_de_bien_the">🔀 Sinh 3 Đề Biến Thể VIP (DVT-BIENTHE)</option>
                              <option value="chuan_hoa_vb">📑 Chuẩn Hóa Văn Bản AI (DVT-CHVB)</option>
                              <option value="cleaner_pro">🧹 Dinh Thanh Cleaner Pro (DVT-CLEANER)</option>
                              <option value="pdf_suite">📄 PDF Suite Pro (DVT-PDF)</option>
                              <option value="screen_record">🎥 Screen Record Pro V2 (DVT-RECORD)</option>
                            </optgroup>
                            <optgroup label="🎒 TIỂU HỌC">
                              <option value="taode_tieuhoc_tienganh">🎒 Tiếng Anh Tiểu Học (DVT-ENGPRI)</option>
                            </optgroup>
                          </select>
                        </div>

                        {/* Ô 6: Chọn Gói Bản Quyền (Chiếm 4/12 cột) */}
                        <div className="md:col-span-4">
                          <label className="block text-[11px] font-bold text-slate-300 mb-1 flex items-center gap-1">
                            <Crown className="w-3.5 h-3.5 text-yellow-400" />
                            <span>Gói Thời Hạn Bản Quyền:</span>
                          </label>
                          <div className="grid grid-cols-4 gap-1.5">
                            {(['1YEAR', '2YEAR', '3YEAR', 'LIFETIME'] as const).map((pkg) => (
                              <button
                                key={pkg}
                                type="button"
                                onClick={() => setDirectPkg(pkg)}
                                className={`py-2 px-1 rounded-xl text-xs font-black transition cursor-pointer text-center ${
                                  directPkg === pkg
                                    ? pkg === 'LIFETIME'
                                      ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md ring-2 ring-purple-300'
                                      : pkg === '3YEAR'
                                      ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md ring-2 ring-cyan-300'
                                      : pkg === '2YEAR'
                                      ? 'bg-gradient-to-r from-amber-600 to-yellow-600 text-white shadow-md ring-2 ring-amber-300'
                                      : 'bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-md ring-2 ring-emerald-300'
                                    : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800'
                                }`}
                              >
                                {pkg === '1YEAR' ? '1 Năm' : pkg === '2YEAR' ? '2 Năm' : pkg === '3YEAR' ? '3 Năm' : 'Trọn Đời'}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Nút DUYỆT & CẤP KEY NGAY (Chiếm 3/12 cột) */}
                        <div className="md:col-span-3">
                          <button
                            type="button"
                            disabled={isDirectApproving || !directMid.trim()}
                            onClick={handleDirectApproveSubmit}
                            className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-500 via-green-600 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-50 text-white font-black text-xs sm:text-sm shadow-xl shadow-emerald-600/40 border border-emerald-300 flex items-center justify-center gap-2 cursor-pointer transition transform active:scale-95"
                          >
                            {isDirectApproving ? (
                              <>
                                <RefreshCw className="w-4 h-4 animate-spin text-white" />
                                <span>Đang ký số...</span>
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="w-4 h-4 text-white" />
                                <span>⚡ CẤP PRO & TẠO KEY</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ========================================================================= */}
                {/* 2. THANH TÌM KIẾM & BỘ LỌC GỘP 1 HÀNG DUY NHẤT (COMPACT FILTER ROW)       */}
                {/* ========================================================================= */}
                <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-2 shrink-0 flex flex-wrap items-center justify-between gap-2">
                  {/* Ô tìm kiếm trực tiếp siêu nhạy */}
                  <div className="relative flex-1 min-w-[240px]">
                    <input
                      type="text"
                      placeholder="🔍 Tìm nhanh Tên GV, Số ĐT, Trường, Mã máy..."
                      value={regSearchTerm}
                      onChange={(e) => setRegSearchTerm(e.target.value)}
                      className="w-full pl-8 pr-7 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white placeholder-slate-500 text-xs focus:outline-none focus:border-amber-400 font-medium"
                    />
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    {regSearchTerm && (
                      <button
                        type="button"
                        onClick={() => setRegSearchTerm('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white text-xs font-bold"
                        title="Xóa tìm kiếm"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  {/* Lọc theo Ứng dụng cụ thể */}
                  <div className="flex items-center gap-1.5 text-xs min-w-[220px]">
                    <Filter className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    <select
                      value={regAppFilter}
                      onChange={(e) => setRegAppFilter(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-cyan-300 font-bold text-xs focus:outline-none focus:border-cyan-400 cursor-pointer"
                    >
                      <option value="ALL">📦 Tất Cả Môn Học & App ({registrationRequests.length})</option>
                      <optgroup label="🔬 HỆ THỐNG THCS (CÔNG VĂN 7991 & KẾT NỐI TRI THỨC)">
                        <option value="khtn">🔬 Khoa Học Tự Nhiên THCS (KHTN)</option>
                        <option value="eng">🇬🇧 Tiếng Anh Global Success THCS</option>
                        <option value="nls">⚡ Tích Hợp NLS - AI THCS</option>
                        <option value="taode">📝 Tạo Đề THCS 8 Môn Chuẩn CV 7991</option>
                        <option value="lichsu">🏛️ Lịch Sử THCS Chuyên Sâu</option>
                        <option value="toan">📐 Toán Học THCS</option>
                        <option value="van">📖 Ngữ Văn THCS</option>
                        <option value="15p">⏱️ Tạo Đề 15 Phút Tiếng Anh</option>
                        <option value="tts">🎙️ Smart Listening Pro (Tạo Bài Nghe SGK)</option>
                        <option value="bienthe">🔀 Biến Thể Đề Kiểm Tra & Trộn Đề</option>
                        <option value="mathstudio">📐 Đinh Thành MathStudio 2026+</option>
                        <option value="chvb">📑 Chuẩn Hóa Văn Bản AI</option>
                        <option value="cleaner">🧹 Dinh Thanh Cleaner Pro</option>
                        <option value="pdfsuite">📄 PDF Suite Pro</option>
                        <option value="record">🎥 Screen Record Pro V2</option>
                      </optgroup>
                      <optgroup label="📝 BỘ TẠO ĐỀ THPT 11 MÔN (2025+)">
                        <option value="toan">🔢 Toán Học THPT</option>
                        <option value="vatli">⚡ Vật Lí THPT</option>
                        <option value="hoa">⚗️ Hóa Học THPT</option>
                        <option value="sinh">🧬 Sinh Học THPT</option>
                        <option value="tin">💻 Tin Học THPT</option>
                        <option value="lichsu">🏛️ Lịch Sử THPT</option>
                        <option value="diali">🌍 Địa Lí THPT</option>
                        <option value="gdkt">⚖️ GDKT & PL THPT</option>
                        <option value="congnghe">⚙️ Công Nghệ THPT</option>
                        <option value="nguvan">📖 Ngữ Văn THPT</option>
                        <option value="engpt">🇬🇧 Tiếng Anh THPT</option>
                      </optgroup>
                      <optgroup label="🎒 TIỂU HỌC">
                        <option value="engpri">🎒 Tiếng Anh Tiểu Học (Thông tư 27)</option>
                      </optgroup>
                    </select>
                  </div>

                  {/* Sắp xếp */}
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="text-slate-400 text-[11px] hidden lg:inline">Sắp xếp:</span>
                    <select
                      value={regSortBy}
                      onChange={(e) => setRegSortBy(e.target.value as any)}
                      className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-bold text-xs focus:outline-none focus:border-amber-400 cursor-pointer"
                    >
                      <option value="newest">⏰ Mới nhất</option>
                      <option value="name_asc">👤 Tên GV (A-Z)</option>
                      <option value="school">🏫 Trường / Đơn vị</option>
                    </select>
                  </div>

                  {/* Nút reset nhanh nếu đang lọc */}
                  {(regSearchTerm || regAppFilter !== 'ALL' || reqFilter !== 'ALL') && (
                    <button
                      type="button"
                      onClick={() => {
                        setRegSearchTerm('');
                        setRegAppFilter('ALL');
                        setReqFilter('ALL');
                      }}
                      className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-bold transition cursor-pointer flex items-center gap-1"
                      title="Xóa toàn bộ bộ lọc & tìm kiếm"
                    >
                      ✕ Bỏ lọc
                    </button>
                  )}
                </div>
                {/* ========================================================================= */}
                {/* 4. VÙNG DANH SÁCH THÀNH VIÊN: DẠNG THẺ (CARD VIEW) HOẶC BẢNG (TABLE VIEW)  */}
                {/* ========================================================================= */}
                {(() => {
                  const filteredList = registrationRequests
                    .filter(r => {
                      if (reqFilter !== 'ALL' && r.status !== reqFilter) return false;
                      if (regAppFilter !== 'ALL') {
                        if (!isAppMatching(r.appId, r.appName, regAppFilter)) return false;
                      }
                      if (regSearchTerm.trim()) {
                        const q = removeDiacritics(regSearchTerm);
                        const matchMid = removeDiacritics(r.machineId).includes(q);
                        const matchName = removeDiacritics(r.fullName || '').includes(q);
                        const matchSchool = removeDiacritics(r.schoolUnit || '').includes(q);
                        const matchPhone = (r.phoneNumber || '').includes(q);
                        const matchApp = removeDiacritics(r.appName || '').includes(q);
                        if (!matchMid && !matchName && !matchSchool && !matchPhone && !matchApp) return false;
                      }
                      return true;
                    })
                    .sort((a, b) => {
                      // ƯU TIÊN ĐƠN CHỜ DUYỆT (PENDING) LÊN ĐẦU TIÊN
                      if (a.status === 'PENDING' && b.status !== 'PENDING') return -1;
                      if (b.status === 'PENDING' && a.status !== 'PENDING') return 1;

                      if (regSortBy === 'name_asc') {
                        return (a.fullName || '').localeCompare(b.fullName || '');
                      } else if (regSortBy === 'school') {
                        return (a.schoolUnit || '').localeCompare(b.schoolUnit || '');
                      }
                      return 0; // Giữ thứ tự mới nhất từ Cloud
                    });

                  if (filteredList.length === 0) {
                    return (
                      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-slate-950/60 border border-slate-800 rounded-2xl text-center">
                        <UserCheck className="w-12 h-12 text-slate-600 mb-3" />
                        <h4 className="text-base font-bold text-white mb-1">Không tìm thấy thành viên đăng ký phù hợp</h4>
                        <p className="text-xs text-slate-400 max-w-md">
                          Không có đơn đăng ký nào khớp với bộ lọc hoặc từ khóa tìm kiếm của Thầy Thành. Hãy thử chọn "Tất Cả" hoặc xóa từ khóa tìm kiếm.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setReqFilter('ALL');
                            setRegAppFilter('ALL');
                            setRegSearchTerm('');
                          }}
                          className="mt-3 px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-bold transition"
                        >
                          Xóa Bộ Lọc & Xem Tất Cả
                        </button>
                      </div>
                    );
                  }

                  // -------------------------------------------------------------
                  // A. CHẾ ĐỘ 1: XEM DẠNG THẺ (CARD VIEW - MẶC ĐỊNH & KHUYÊN DÙNG)
                  // -------------------------------------------------------------
                  if (regViewMode === 'cards') {
                    return (
                      <div className="flex-1 overflow-y-auto pr-1">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 pb-4">
                          {filteredList.map((req) => {
                            const isBlocked = blockedMachines.some(b => b.machineId === req.machineId);
                            const cleanPhone = (req.phoneNumber || '').replace(/[^0-9]/g, '');
                            const isPending = req.status === 'PENDING';
                            const isApproved = req.status === 'APPROVED';

                            // Tách 2 chữ cái đầu cho avatar
                            const nameParts = (req.fullName || 'GV').trim().split(/\s+/);
                            const initials = nameParts.length === 1
                              ? nameParts[0].substring(0, 2).toUpperCase()
                              : (nameParts[0][0] + nameParts[nameParts.length - 1][0]).toUpperCase();

                            // Nhận diện icon môn học
                            const appLower = (req.appName || req.appId || '').toLowerCase();
                            const isKHTN = appLower.includes('khtn') || appLower.includes('tự nhiên') || req.machineId.toUpperCase().includes('KHTN');
                            const isEng = appLower.includes('tiếng anh') || appLower.includes('eng') || req.machineId.toUpperCase().includes('ENG');
                            const isToan = appLower.includes('toán') || appLower.includes('math') || req.machineId.toUpperCase().includes('MATH');
                            const isNLS = appLower.includes('nls') || appLower.includes('năng lực số');
                            const isSu = appLower.includes('sử') || appLower.includes('his');

                            return (
                              <div
                                key={req.id || req.machineId}
                                className={`rounded-2xl p-4 border transition-all duration-200 flex flex-col justify-between shadow-xl relative overflow-hidden group ${
                                  isPending
                                    ? 'bg-gradient-to-br from-red-950/60 via-slate-900 to-slate-900 border-red-500/80 shadow-red-950/30 ring-1 ring-red-500/40 hover:border-red-400'
                                    : isApproved
                                    ? 'bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 border-emerald-500/50 hover:border-emerald-400 shadow-slate-950/50'
                                    : 'bg-slate-900/90 border-slate-800'
                                }`}
                              >
                                {/* Dải trang trí LED viền trên card */}
                                <div className={`absolute top-0 left-0 right-0 h-1.5 ${
                                  isPending ? 'bg-gradient-to-r from-red-600 via-rose-500 to-amber-500 animate-pulse' : isApproved ? 'bg-gradient-to-r from-emerald-500 to-teal-400' : 'bg-slate-700'
                                }`} />

                                <div>
                                  {/* 1. Header Thẻ: Avatar, Họ Tên, Trường & Badge Trạng Thái */}
                                  <div className="flex items-start justify-between gap-2 mb-3 pt-1">
                                    <div className="flex items-center gap-2.5">
                                      {/* Avatar tròn với gradient */}
                                      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-sm shrink-0 shadow-md ${
                                        isPending
                                          ? 'bg-gradient-to-tr from-red-600 to-amber-500 text-white shadow-red-600/30'
                                          : 'bg-gradient-to-tr from-emerald-600 to-teal-400 text-white shadow-emerald-600/30'
                                      }`}>
                                        {initials}
                                      </div>
                                      <div>
                                        <h4 className="text-base font-black text-amber-300 group-hover:text-amber-200 transition-colors leading-tight">
                                          {req.fullName || 'Thầy/Cô Giáo Viên'}
                                        </h4>
                                        <div className="flex items-center gap-1 text-slate-300 text-xs mt-0.5 font-medium">
                                          <Building2 className="w-3 h-3 text-purple-400 shrink-0" />
                                          <span className="truncate max-w-[190px]">{req.schoolUnit || 'Trường THCS'}</span>
                                        </div>
                                      </div>
                                    </div>

                                    {/* Badge Trạng thái nổi bật */}
                                    <div className="shrink-0">
                                      {isBlocked ? (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-bold">
                                          🔒 ĐÃ KHÓA
                                        </span>
                                      ) : isApproved ? (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-black">
                                          ✅ ĐÃ CẤP PRO
                                        </span>
                                      ) : req.status === 'REJECTED' ? (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-800 text-slate-400 border border-slate-700 text-[10px] font-bold">
                                          ❌ TỪ CHỐI
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-600 text-white font-black text-[11px] shadow-md shadow-red-600/40 animate-pulse border border-red-300/40">
                                          ⏳ CHỜ DUYỆT
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  {/* 2. Khối Ứng Dụng Đăng Ký */}
                                  <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 mb-2.5 flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span className="text-lg shrink-0">
                                        {isKHTN ? '🔬' : isEng ? '🇬🇧' : isToan ? '📐' : isNLS ? '⚡' : isSu ? '🏛️' : '📦'}
                                      </span>
                                      <div className="min-w-0">
                                        <span className="text-[10px] uppercase font-bold text-slate-400 block leading-tight">Ứng Dụng Đăng Ký:</span>
                                        <span className="text-xs font-black text-cyan-300 truncate block">
                                          {req.appName || 'Tạo Đề Kiểm Tra'}
                                        </span>
                                      </div>
                                    </div>
                                    <span className="px-2 py-0.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 font-extrabold text-[11px] shrink-0">
                                      {req.packageType === 'LIFETIME' ? 'Trọn Đời' : req.packageType === '3YEAR' ? 'Gói 3 Năm' : req.packageType === '2YEAR' ? 'Gói 2 Năm' : 'Gói 1 Năm'}
                                    </span>
                                  </div>

                                  {/* 3. Khối Số Điện Thoại & Tiện Ích Zalo Trực Tiếp */}
                                  <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-2.5 mb-2.5 flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                      <div className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0">
                                        <Phone className="w-3.5 h-3.5" />
                                      </div>
                                      <div>
                                        <span className="text-[10px] font-bold text-slate-400 block leading-tight">Số ĐT / Zalo:</span>
                                        <span className="text-sm font-mono font-black text-emerald-300 tracking-wide">
                                          {req.phoneNumber || 'Chưa có SĐT'}
                                        </span>
                                      </div>
                                    </div>

                                    {/* Hàng nút Zalo & Gọi & Chép nhanh */}
                                    {cleanPhone && (
                                      <div className="flex items-center gap-1 shrink-0">
                                        <a
                                          href={`https://zalo.me/${cleanPhone}`}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] flex items-center gap-1 transition shadow-sm cursor-pointer"
                                          title="Mở Zalo nhắn tin trực tiếp với giáo viên"
                                        >
                                          <MessageCircle className="w-3.5 h-3.5" />
                                          <span>Zalo</span>
                                        </a>

                                        <a
                                          href={`tel:${cleanPhone}`}
                                          className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 transition"
                                          title="Gọi điện thoại"
                                        >
                                          <Phone className="w-3.5 h-3.5" />
                                        </a>

                                        <button
                                          type="button"
                                          onClick={() => handleCopyTextWithNotice(req.phoneNumber || cleanPhone, 'Số Điện Thoại')}
                                          className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                                          title="Sao chép số điện thoại"
                                        >
                                          <Copy className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    )}
                                  </div>

                                  {/* 4. Khối Mã Máy Tính (Hardware ID) & Thời Gian */}
                                  <div className="bg-slate-950/40 border border-slate-800/60 rounded-xl p-2.5 mb-3 flex items-center justify-between text-xs font-mono">
                                    <div className="min-w-0 pr-2">
                                      <span className="text-[10px] font-bold text-slate-400 block font-sans leading-tight">Mã Máy Tính (Hardware ID):</span>
                                      <span className="text-xs font-mono font-bold text-cyan-300 truncate block">
                                        {req.machineId}
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => handleCopyTextWithNotice(req.machineId, 'Mã Máy Tính')}
                                      className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-cyan-900/60 text-cyan-300 hover:text-white border border-cyan-800/40 font-bold text-[10px] flex items-center gap-1 transition cursor-pointer shrink-0"
                                      title="Sao chép Mã máy 1 chạm"
                                    >
                                      <Copy className="w-3 h-3" />
                                      <span>Chép</span>
                                    </button>
                                  </div>

                                  {/* Thông tin hạn dùng / thời gian gửi */}
                                  <div className="text-[11px] text-slate-400 flex items-center justify-between mb-3 px-1">
                                    <span className="flex items-center gap-1">
                                      <Clock className="w-3 h-3 text-slate-500" />
                                      <span>Gửi: {req.createdAt || 'Mới đây'}</span>
                                    </span>
                                    {isApproved && (
                                      <span className="text-emerald-400 font-bold">
                                        {req.daysRemaining ? `🟢 Còn ${req.daysRemaining} ngày` : '🟢 Hoạt động'}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {/* 5. Footer Thẻ: HÀNG NÚT THAO TÁC DUYỆT & KÍCH HOẠT SIÊU TO RÕ */}
                                <div className="border-t border-slate-800/80 pt-3">
                                  {isPending ? (
                                    <div className="space-y-2">
                                      {/* NÚT DUYỆT CHÍNH TO BẢN: DUYỆT 1 NĂM */}
                                      <button
                                        type="button"
                                        disabled={approvingId !== null}
                                        onClick={() => handleActivateMachineByYear(
                                          req.machineId,
                                          '1YEAR',
                                          {
                                            issueNumber: req.issueNumber,
                                            fullName: req.fullName,
                                            phoneNumber: req.phoneNumber,
                                            schoolUnit: req.schoolUnit,
                                            appId: req.appId,
                                            appName: req.appName,
                                            reqId: req.id
                                          }
                                        )}
                                        className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-600 via-green-600 to-emerald-500 hover:from-emerald-500 hover:to-green-500 text-white font-black text-xs shadow-lg shadow-emerald-600/40 border border-emerald-400/60 flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-50"
                                      >
                                        {approvingId === `${req.machineId}_1YEAR` ? (
                                          <RefreshCw className="w-4 h-4 animate-spin text-white" />
                                        ) : (
                                          <CheckCircle2 className="w-4 h-4 text-white" />
                                        )}
                                        <span>{approvingId === `${req.machineId}_1YEAR` ? 'Đang duyệt & Ký số...' : '✅ DUYỆT & CẤP KEY 1 NĂM'}</span>
                                      </button>

                                      {/* Hàng nút gói phụ: 2 Năm, 3 Năm, Trọn Đời, Mở Hồ Sơ, Khóa, Xóa */}
                                      <div className="flex items-center gap-1.5 justify-between">
                                        <button
                                          type="button"
                                          disabled={approvingId !== null}
                                          onClick={() => handleActivateMachineByYear(
                                            req.machineId,
                                            '2YEAR',
                                            {
                                              issueNumber: req.issueNumber,
                                              fullName: req.fullName,
                                              phoneNumber: req.phoneNumber,
                                              schoolUnit: req.schoolUnit,
                                              appId: req.appId,
                                              appName: req.appName,
                                              reqId: req.id
                                            }
                                          )}
                                          className="flex-1 py-1.5 px-1.5 rounded-xl bg-amber-600/80 hover:bg-amber-500 text-white font-bold text-xs flex items-center justify-center gap-1 transition"
                                          title="Duyệt gói 2 Năm VIP"
                                        >
                                          <Crown className="w-3 h-3 text-yellow-300" />
                                          <span>2 Năm</span>
                                        </button>

                                        <button
                                          type="button"
                                          disabled={approvingId !== null}
                                          onClick={() => handleActivateMachineByYear(
                                            req.machineId,
                                            '3YEAR',
                                            {
                                              issueNumber: req.issueNumber,
                                              fullName: req.fullName,
                                              phoneNumber: req.phoneNumber,
                                              schoolUnit: req.schoolUnit,
                                              appId: req.appId,
                                              appName: req.appName,
                                              reqId: req.id
                                            }
                                          )}
                                          className="flex-1 py-1.5 px-1.5 rounded-xl bg-cyan-700/80 hover:bg-cyan-600 text-white font-bold text-xs flex items-center justify-center gap-1 transition"
                                          title="Duyệt gói 3 Năm Pro"
                                        >
                                          <Sparkles className="w-3 h-3 text-cyan-200" />
                                          <span>3 Năm</span>
                                        </button>

                                        <button
                                          type="button"
                                          disabled={approvingId !== null}
                                          onClick={() => handleActivateMachineByYear(
                                            req.machineId,
                                            'LIFETIME',
                                            {
                                              issueNumber: req.issueNumber,
                                              fullName: req.fullName,
                                              phoneNumber: req.phoneNumber,
                                              schoolUnit: req.schoolUnit,
                                              appId: req.appId,
                                              appName: req.appName,
                                              reqId: req.id
                                            }
                                          )}
                                          className="flex-1 py-1.5 px-1.5 rounded-xl bg-purple-700/80 hover:bg-purple-600 text-white font-bold text-xs flex items-center justify-center gap-1 transition"
                                          title="Duyệt gói Trọn Đời (Vĩnh viễn)"
                                        >
                                          <Sparkles className="w-3 h-3 text-purple-300" />
                                          <span>Trọn Đời</span>
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => {
                                            setQuickModalReq(req);
                                            setQuickModalPkg(req.packageType === 'LIFETIME' ? 'LIFETIME' : req.packageType === '3YEAR' ? '3YEAR' : req.packageType === '2YEAR' ? '2YEAR' : '1YEAR');
                                          }}
                                          className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 transition"
                                          title="Mở hồ sơ chi tiết và tùy chọn kích hoạt"
                                        >
                                          <Eye className="w-4 h-4" />
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => handleToggleLockMachine(req.machineId, isBlocked)}
                                          className={`p-1.5 rounded-xl border transition ${
                                            isBlocked
                                              ? 'bg-emerald-900/60 hover:bg-emerald-800 text-emerald-300 border-emerald-700/50'
                                              : 'bg-slate-800 hover:bg-rose-900/60 text-rose-300 border-rose-800/40'
                                          }`}
                                          title={isBlocked ? "Mở khóa máy này" : "Khóa máy này"}
                                        >
                                          {isBlocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => handleDeleteRegistration(req.id, req.machineId, req.issueNumber)}
                                          className="p-1.5 rounded-xl bg-slate-800 hover:bg-red-600 text-slate-400 hover:text-white transition cursor-pointer"
                                          title="Xóa đơn này"
                                        >
                                          <Trash2 className="w-4 h-4" />
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="space-y-2">
                                      {/* NÚT XEM LẠI KEY VÀ MẪU TIN NHẮN ZALO */}
                                      <button
                                        type="button"
                                        onClick={() => handleViewKeyAndZalo(
                                          req.machineId,
                                          req.fullName,
                                          req.phoneNumber,
                                          req.packageType || '1YEAR',
                                          req.daysRemaining || 365,
                                          req.expiryDateStr || 'Chuẩn'
                                        )}
                                        className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-amber-600 to-yellow-500 hover:from-amber-500 hover:to-yellow-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/20 transition cursor-pointer"
                                      >
                                        <Key className="w-4 h-4 text-slate-950" />
                                        <span>🔑 XEM KEY & SAO CHÉP TIN ZALO</span>
                                      </button>

                                      <div className="flex items-center gap-1.5 justify-between">
                                        <button
                                          type="button"
                                          disabled={approvingId !== null}
                                          onClick={() => handleActivateMachineByYear(
                                            req.machineId,
                                            '1YEAR',
                                            {
                                              issueNumber: req.issueNumber,
                                              fullName: req.fullName,
                                              phoneNumber: req.phoneNumber,
                                              schoolUnit: req.schoolUnit,
                                              appId: req.appId,
                                              appName: req.appName,
                                              reqId: req.id
                                            }
                                          )}
                                          className={`flex-1 py-1.5 px-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer border ${
                                            req.packageType === '1YEAR' || !req.packageType
                                              ? 'bg-emerald-600 text-white border-emerald-400 font-black shadow-md ring-1 ring-emerald-300'
                                              : 'bg-slate-950/80 hover:bg-emerald-900/60 text-slate-300 border-slate-700'
                                          }`}
                                          title="Duyệt / Đổi sang Gói 1 Năm"
                                        >
                                          <CheckCircle2 className="w-3 h-3 text-emerald-300" />
                                          <span>1 Năm</span>
                                        </button>

                                        <button
                                          type="button"
                                          disabled={approvingId !== null}
                                          onClick={() => handleActivateMachineByYear(
                                            req.machineId,
                                            '2YEAR',
                                            {
                                              issueNumber: req.issueNumber,
                                              fullName: req.fullName,
                                              phoneNumber: req.phoneNumber,
                                              schoolUnit: req.schoolUnit,
                                              appId: req.appId,
                                              appName: req.appName,
                                              reqId: req.id
                                            }
                                          )}
                                          className={`flex-1 py-1.5 px-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer border ${
                                            req.packageType === '2YEAR'
                                              ? 'bg-amber-600 text-white border-amber-400 font-black shadow-md ring-1 ring-amber-300'
                                              : 'bg-slate-950/80 hover:bg-amber-900/60 text-slate-300 border-slate-700'
                                          }`}
                                          title="Duyệt / Đổi sang Gói 2 Năm VIP"
                                        >
                                          <Crown className="w-3 h-3 text-yellow-300" />
                                          <span>2 Năm</span>
                                        </button>

                                        <button
                                          type="button"
                                          disabled={approvingId !== null}
                                          onClick={() => handleActivateMachineByYear(
                                            req.machineId,
                                            '3YEAR',
                                            {
                                              issueNumber: req.issueNumber,
                                              fullName: req.fullName,
                                              phoneNumber: req.phoneNumber,
                                              schoolUnit: req.schoolUnit,
                                              appId: req.appId,
                                              appName: req.appName,
                                              reqId: req.id
                                            }
                                          )}
                                          className={`flex-1 py-1.5 px-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer border ${
                                            req.packageType === '3YEAR'
                                              ? 'bg-cyan-600 text-white border-cyan-400 font-black shadow-md ring-1 ring-cyan-300'
                                              : 'bg-slate-950/80 hover:bg-cyan-900/60 text-slate-300 border-slate-700'
                                          }`}
                                          title="Duyệt / Đổi sang Gói 3 Năm Pro"
                                        >
                                          <Sparkles className="w-3 h-3 text-cyan-300" />
                                          <span>3 Năm</span>
                                        </button>

                                        <button
                                          type="button"
                                          disabled={approvingId !== null}
                                          onClick={() => handleActivateMachineByYear(
                                            req.machineId,
                                            'LIFETIME',
                                            {
                                              issueNumber: req.issueNumber,
                                              fullName: req.fullName,
                                              phoneNumber: req.phoneNumber,
                                              schoolUnit: req.schoolUnit,
                                              appId: req.appId,
                                              appName: req.appName,
                                              reqId: req.id
                                            }
                                          )}
                                          className={`flex-1 py-1.5 px-1.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer border ${
                                            req.packageType === 'LIFETIME'
                                              ? 'bg-purple-600 text-white border-purple-400 font-black shadow-md ring-1 ring-purple-300'
                                              : 'bg-slate-950/80 hover:bg-purple-900/60 text-slate-300 border-slate-700'
                                          }`}
                                          title="Duyệt / Đổi sang Gói Trọn Đời"
                                        >
                                          <Crown className="w-3 h-3 text-purple-300" />
                                          <span>Trọn Đời</span>
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => handleToggleLockMachine(req.machineId, isBlocked)}
                                          className={`p-1.5 rounded-xl border transition cursor-pointer ${
                                            isBlocked
                                              ? 'bg-emerald-900/60 hover:bg-emerald-800 text-emerald-300 border-emerald-700/50'
                                              : 'bg-slate-800 hover:bg-rose-900/60 text-rose-300 border-rose-800/40'
                                          }`}
                                          title={isBlocked ? "Mở khóa máy này" : "Khóa máy này"}
                                        >
                                          {isBlocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                                        </button>

                                        <button
                                          type="button"
                                          onClick={() => handleDeleteRegistration(req.id, req.machineId, req.issueNumber)}
                                          className="p-1.5 rounded-xl bg-slate-800 hover:bg-red-600 text-slate-400 hover:text-white transition cursor-pointer"
                                          title="Xóa đơn này"
                                        >
                                          <Trash2 className="w-4 h-4" />
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }

                  // -------------------------------------------------------------
                  // B. CHẾ ĐỘ 2: XEM DẠNG DANH SÁCH / BẢNG EXCEL GỌN GÀNG (COMPACT TABLE PRO)
                  // -------------------------------------------------------------
                  return (
                    <div className="flex-1 flex flex-col min-h-0 border border-slate-800 rounded-xl bg-slate-950/90 shadow-xl overflow-hidden">
                      {/* KHUNG BẢNG TÍNH CUỘN NGANG VÀ DỌC MƯỢT MÀ */}
                      <div className="flex-1 overflow-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead className="sticky top-0 bg-slate-900/98 backdrop-blur-md text-slate-300 font-bold uppercase tracking-wider border-b border-slate-700 z-10 shadow-sm">
                            <tr className="divide-x divide-slate-800 text-[10px]">
                              <th className="py-2 px-2 text-center w-10 bg-slate-900">STT</th>
                              <th className="py-2 px-2.5 bg-slate-900 min-w-[180px]">Giáo Viên & Đơn Vị</th>
                              <th className="py-2 px-2.5 bg-slate-900 min-w-[150px]">Môn Học / Ứng Dụng</th>
                              <th className="py-2 px-2.5 bg-slate-900 min-w-[130px]">Số ĐT & Zalo</th>
                              <th className="py-2 px-2.5 bg-slate-900 min-w-[170px]">Mã Máy (Hardware ID)</th>
                              <th className="py-2 px-2 bg-slate-900 min-w-[120px]">Hạn Dùng / Ngày Gửi</th>
                              <th className="py-2 px-2 bg-slate-900 text-center min-w-[100px]">Trạng Thái</th>
                              <th className="py-2 px-2.5 bg-slate-900 text-center min-w-[260px]">Cấp Bản Quyền 1-Click</th>
                              <th className="py-2 px-2 bg-slate-900 text-center min-w-[80px]">Quản Trị</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/70">
                            {filteredList.map((req, rIdx) => {
                              const isBlocked = blockedMachines.some(b => b.machineId === req.machineId);
                              const cleanPhone = (req.phoneNumber || '').replace(/[^0-9]/g, '');
                              const isPending = req.status === 'PENDING';
                              const isApproved = req.status === 'APPROVED';

                              // Zebra striping style chuẩn Excel gọn nhẹ
                              const rowBgClass = isBlocked
                                ? 'bg-rose-950/25 hover:bg-rose-950/40 text-slate-300'
                                : isPending
                                ? 'bg-amber-950/20 hover:bg-amber-950/35 border-l-4 border-l-red-500'
                                : rIdx % 2 === 0
                                ? 'bg-slate-900/30 hover:bg-emerald-950/20'
                                : 'bg-slate-950/60 hover:bg-emerald-950/20';

                              return (
                                <tr
                                  key={req.id || `${req.machineId}_${rIdx}`}
                                  className={`transition-colors divide-x divide-slate-800/60 ${rowBgClass}`}
                                >
                                  {/* Cột 1: STT */}
                                  <td className="py-1.5 px-2 text-center font-mono font-bold text-slate-400 text-xs">
                                    {rIdx + 1}
                                  </td>

                                  {/* Cột 2: Giáo Viên & Đơn Vị */}
                                  <td className="py-1.5 px-2.5">
                                    <div className="font-black text-amber-300 text-xs flex items-center gap-1.5">
                                      <span>{req.fullName || 'Thầy/Cô Giáo Viên'}</span>
                                      {isPending && (
                                        <span className="px-1.5 py-0.2 rounded bg-red-600 text-white text-[9px] font-black tracking-wider uppercase animate-pulse">
                                          MỚI
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-slate-400 text-[11px] flex items-center gap-1 mt-0.5 font-medium">
                                      <Building2 className="w-3 h-3 text-purple-400 shrink-0" />
                                      <span className="truncate max-w-[170px]">{req.schoolUnit || 'Trường THCS'}</span>
                                    </div>
                                  </td>

                                  {/* Cột 3: Môn Học / Ứng Dụng */}
                                  <td className="py-1.5 px-2.5">
                                    <div className="font-bold text-cyan-300 text-xs">
                                      {req.appName || 'Tạo Đề Kiểm Tra'}
                                    </div>
                                    <div className="flex items-center gap-1 mt-0.5">
                                      <span className="px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                                        {req.packageType === 'LIFETIME' ? 'Trọn Đời' : req.packageType === '3YEAR' ? '3 Năm' : req.packageType === '2YEAR' ? '2 Năm' : '1 Năm'}
                                      </span>
                                    </div>
                                  </td>

                                  {/* Cột 4: Số ĐT & Zalo */}
                                  <td className="py-1.5 px-2.5">
                                    <div className="font-mono font-bold text-emerald-300 text-xs">
                                      {req.phoneNumber || '---'}
                                    </div>
                                    <div className="flex items-center gap-1 mt-0.5">
                                      {cleanPhone ? (
                                        <a
                                          href={`https://zalo.me/${cleanPhone}`}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="px-1.5 py-0.5 rounded bg-[#0068FF] hover:bg-blue-600 text-white font-bold text-[10px] flex items-center gap-1 transition shadow-sm"
                                          title="Nhắn tin Zalo trực tiếp"
                                        >
                                          <MessageCircle className="w-3 h-3" />
                                          <span>Zalo</span>
                                        </a>
                                      ) : null}
                                      <button
                                        type="button"
                                        onClick={() => handleCopyTextWithNotice(req.phoneNumber || cleanPhone, 'Số ĐT')}
                                        className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                                        title="Chép SĐT"
                                      >
                                        <Copy className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </td>

                                  {/* Cột 5: Mã Máy Tính */}
                                  <td className="py-1.5 px-2.5">
                                    <div className="flex items-center gap-1 bg-slate-900/80 px-1.5 py-0.5 rounded border border-slate-700/60">
                                      <span className="font-mono font-bold text-cyan-300 text-xs select-all break-all">
                                        {req.machineId}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => handleCopyTextWithNotice(req.machineId, 'Mã Máy')}
                                        className="p-1 rounded bg-slate-800 hover:bg-cyan-900/60 text-cyan-300 shrink-0 transition cursor-pointer"
                                        title="Chép mã máy"
                                      >
                                        <Copy className="w-3 h-3" />
                                      </button>
                                    </div>
                                  </td>

                                  {/* Cột 6: Hạn Dùng / Ngày Kích Hoạt Đầu Tiên */}
                                  <td className="py-1.5 px-2">
                                    {isApproved ? (
                                      <div>
                                        <div className="text-emerald-400 font-bold text-xs flex items-center gap-1">
                                          <span>🟢 Còn {req.daysRemaining ?? 365} ngày</span>
                                        </div>
                                        <div className="text-cyan-400 text-[10px] font-mono mt-0.5">
                                          Hạn: {req.expiryDateStr || 'Chuẩn'}
                                        </div>
                                        <div className="text-slate-400 text-[9px] font-mono mt-0.5">
                                          Đầu: {req.firstActivatedAt || req.createdAt || 'Mới đây'}
                                        </div>
                                      </div>
                                    ) : (
                                      <div className="text-slate-400 text-[11px] font-mono flex items-center gap-1">
                                        <Clock className="w-3 h-3 text-amber-500 shrink-0" />
                                        <span>Gửi: {req.createdAt || 'Mới đây'}</span>
                                      </div>
                                    )}
                                  </td>

                                  {/* Cột 7: Trạng Thái */}
                                  <td className="py-1.5 px-2 text-center">
                                    {isBlocked ? (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[10px] font-black">
                                        🔒 KHÓA
                                      </span>
                                    ) : isApproved ? (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-black">
                                        ✅ ĐÃ CẤP PRO
                                      </span>
                                    ) : req.status === 'REJECTED' ? (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700 text-[10px] font-bold">
                                        ❌ TỪ CHỐI
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-600 text-white font-black text-[10px] shadow-sm shadow-red-500/40 animate-pulse">
                                        ⏳ CHỜ DUYỆT
                                      </span>
                                    )}
                                  </td>

                                  {/* Cột 8: Cấp Bản Quyền (1, 2, 3 Năm & Trọn Đời) */}
                                  <td className="py-1.5 px-2">
                                    <div className="flex items-center justify-center gap-1 flex-wrap">
                                      {/* Nút 1 NĂM */}
                                      <button
                                        type="button"
                                        disabled={approvingId !== null}
                                        onClick={() => handleActivateMachineByYear(
                                          req.machineId,
                                          '1YEAR',
                                          {
                                            issueNumber: req.issueNumber,
                                            fullName: req.fullName,
                                            phoneNumber: req.phoneNumber,
                                            schoolUnit: req.schoolUnit,
                                            appId: req.appId,
                                            appName: req.appName,
                                            reqId: req.id
                                          }
                                        )}
                                        className="px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] shadow-sm flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
                                        title={isApproved ? "Gia hạn thêm 1 Năm" : "Duyệt & Cấp bản quyền 1 Năm"}
                                      >
                                        {approvingId === `${req.machineId}_1YEAR` ? (
                                          <RefreshCw className="w-3 h-3 animate-spin" />
                                        ) : (
                                          <CheckCircle2 className="w-3 h-3" />
                                        )}
                                        <span>1 Năm</span>
                                      </button>

                                      {/* Nút 2 NĂM */}
                                      <button
                                        type="button"
                                        disabled={approvingId !== null}
                                        onClick={() => handleActivateMachineByYear(
                                          req.machineId,
                                          '2YEAR',
                                          {
                                            issueNumber: req.issueNumber,
                                            fullName: req.fullName,
                                            phoneNumber: req.phoneNumber,
                                            schoolUnit: req.schoolUnit,
                                            appId: req.appId,
                                            appName: req.appName,
                                            reqId: req.id
                                          }
                                        )}
                                        className="px-2 py-1 rounded-md bg-amber-600 hover:bg-amber-500 text-white font-bold text-[11px] shadow-sm flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
                                        title="Cấp bản quyền 2 Năm VIP"
                                      >
                                        <Crown className="w-3 h-3 text-yellow-200" />
                                        <span>2 Năm</span>
                                      </button>

                                      {/* Nút 3 NĂM */}
                                      <button
                                        type="button"
                                        disabled={approvingId !== null}
                                        onClick={() => handleActivateMachineByYear(
                                          req.machineId,
                                          '3YEAR',
                                          {
                                            issueNumber: req.issueNumber,
                                            fullName: req.fullName,
                                            phoneNumber: req.phoneNumber,
                                            schoolUnit: req.schoolUnit,
                                            appId: req.appId,
                                            appName: req.appName,
                                            reqId: req.id
                                          }
                                        )}
                                        className="px-2 py-1 rounded-md bg-cyan-700 hover:bg-cyan-600 text-white font-bold text-[11px] shadow-sm flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
                                        title="Cấp bản quyền 3 Năm Pro"
                                      >
                                        <Sparkles className="w-3 h-3 text-cyan-200" />
                                        <span>3 Năm</span>
                                      </button>

                                      {/* Nút TRỌN ĐỜI */}
                                      <button
                                        type="button"
                                        disabled={approvingId !== null}
                                        onClick={() => handleActivateMachineByYear(
                                          req.machineId,
                                          'LIFETIME',
                                          {
                                            issueNumber: req.issueNumber,
                                            fullName: req.fullName,
                                            phoneNumber: req.phoneNumber,
                                            schoolUnit: req.schoolUnit,
                                            appId: req.appId,
                                            appName: req.appName,
                                            reqId: req.id
                                          }
                                        )}
                                        className="px-2 py-1 rounded-md bg-purple-700 hover:bg-purple-600 text-white font-bold text-[11px] shadow-sm flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
                                        title="Cấp bản quyền Vĩnh Viễn Trọn Đời"
                                      >
                                        <span>Vô Hạn</span>
                                      </button>

                                      {/* Nút XEM KEY & ZALO (Hiển thị nổi bật nếu đã cấp Pro) */}
                                      {isApproved && (
                                        <button
                                          type="button"
                                          onClick={() => handleViewKeyAndZalo(
                                            req.machineId,
                                            req.fullName,
                                            req.phoneNumber,
                                            req.packageType || '1YEAR',
                                            req.daysRemaining || 365,
                                            req.expiryDateStr || 'Chuẩn'
                                          )}
                                          className="px-2 py-1 rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] flex items-center gap-1 shadow-sm transition cursor-pointer"
                                          title="Xem lại mã Key Ed25519 & Sao chép tin Zalo"
                                        >
                                          <Key className="w-3 h-3 text-slate-950" />
                                          <span>Key & Zalo</span>
                                        </button>
                                      )}
                                    </div>
                                  </td>

                                  {/* Cột 9: Quản Trị (Khóa/Mở Khóa, Xóa Đơn) */}
                                  <td className="py-1.5 px-2 text-center">
                                    <div className="flex items-center justify-center gap-1">
                                      {/* Nút Khóa / Mở Khóa */}
                                      <button
                                        type="button"
                                        onClick={() => handleToggleLockMachine(req.machineId, isBlocked)}
                                        className={`p-1 rounded border transition cursor-pointer ${
                                          isBlocked
                                            ? 'bg-emerald-900/70 hover:bg-emerald-800 text-emerald-300 border-emerald-600/60'
                                            : 'bg-slate-800 hover:bg-rose-900/70 text-rose-300 border-rose-800/50'
                                        }`}
                                        title={isBlocked ? "Mở khóa truy cập máy này" : "Khóa máy / Khóa tài khoản này"}
                                      >
                                        {isBlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                                      </button>

                                      {/* Nút Xóa Đơn */}
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteRegistration(req.id, req.machineId, req.issueNumber)}
                                        className="p-1 rounded bg-slate-800 hover:bg-red-600 text-slate-400 hover:text-white border border-slate-700 transition cursor-pointer"
                                        title="Xóa vĩnh viễn đơn đăng ký"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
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
                  );
                })()}
                {/* ========================================================================= */}
                {/* 5. MODAL HỒ SƠ CHI TIẾT & KÍCH HOẠT NHANH (QUICK ACTION MODAL)              */}
                {/* ========================================================================= */}
                {quickModalReq && (
                  <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
                    <div className="bg-slate-900 border border-amber-500/60 rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl shadow-amber-950/40 relative">
                      <button
                        onClick={() => setQuickModalReq(null)}
                        className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition"
                      >
                        <X className="w-5 h-5" />
                      </button>

                      <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-yellow-400 flex items-center justify-center text-slate-950 font-black shadow-lg">
                          <Crown className="w-7 h-7" />
                        </div>
                        <div>
                          <h3 className="text-lg font-black text-white flex items-center gap-2">
                            <span>HỒ SƠ DUYỆT BẢN QUYỀN PRO</span>
                          </h3>
                          <p className="text-xs text-amber-300 font-medium">
                            Kích hoạt tức thì & Ký số Ed25519 cho Giáo viên
                          </p>
                        </div>
                      </div>

                      <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 space-y-2.5 text-xs">
                        <div className="flex justify-between items-center py-1 border-b border-slate-800">
                          <span className="text-slate-400">👤 Họ và Tên:</span>
                          <span className="font-black text-amber-300 text-sm">{quickModalReq.fullName}</span>
                        </div>

                        <div className="flex justify-between items-center py-1 border-b border-slate-800">
                          <span className="text-slate-400">🏫 Trường / Đơn Vị:</span>
                          <span className="font-bold text-white">{quickModalReq.schoolUnit || 'Trường THCS'}</span>
                        </div>

                        <div className="flex justify-between items-center py-1 border-b border-slate-800">
                          <span className="text-slate-400">📱 Số ĐT / Zalo:</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-black text-emerald-300 text-sm">{quickModalReq.phoneNumber}</span>
                            {quickModalReq.phoneNumber && (
                              <a
                                href={`https://zalo.me/${quickModalReq.phoneNumber.replace(/[^0-9]/g, '')}`}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2 py-0.5 rounded-lg bg-sky-600 text-white font-bold text-[10px] flex items-center gap-1"
                              >
                                <MessageCircle className="w-3 h-3" />
                                <span>Zalo</span>
                              </a>
                            )}
                          </div>
                        </div>

                        <div className="flex justify-between items-center py-1 border-b border-slate-800">
                          <span className="text-slate-400">📦 Ứng Dụng Đăng Ký:</span>
                          <span className="font-bold text-cyan-300">{quickModalReq.appName}</span>
                        </div>

                        <div className="flex justify-between items-center py-1">
                          <span className="text-slate-400">💻 Mã Máy (ID):</span>
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-cyan-300">{quickModalReq.machineId}</span>
                            <button
                              type="button"
                              onClick={() => handleCopyTextWithNotice(quickModalReq.machineId, 'Mã Máy')}
                              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Chọn Gói Kích Hoạt */}
                      <div>
                        <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1">
                          <Crown className="w-3.5 h-3.5 text-yellow-400" />
                          <span>Chọn Thời Hạn Cấp Bản Quyền:</span>
                        </label>
                        <div className="grid grid-cols-4 gap-1.5">
                          {(['1YEAR', '2YEAR', '3YEAR', 'LIFETIME'] as const).map(pkg => (
                            <button
                              key={pkg}
                              type="button"
                              onClick={() => setQuickModalPkg(pkg)}
                              className={`py-2 px-1 rounded-xl text-xs font-black transition cursor-pointer text-center ${
                                quickModalPkg === pkg
                                  ? pkg === 'LIFETIME'
                                    ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/40 ring-1 ring-purple-300'
                                    : pkg === '2YEAR'
                                    ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/40 ring-1 ring-amber-300'
                                    : pkg === '3YEAR'
                                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/40 ring-1 ring-indigo-300'
                                    : 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/40 ring-1 ring-emerald-300'
                                  : 'bg-slate-800 text-slate-400 hover:text-white'
                              }`}
                            >
                              {pkg === '1YEAR' ? '1 Năm' : pkg === '2YEAR' ? '2 Năm VIP' : pkg === '3YEAR' ? '3 Năm Pro' : 'Trọn Đời'}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Nút Kích Hoạt Ngay */}
                      <div className="pt-2 flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const req = quickModalReq;
                            setQuickModalReq(null);
                            handleActivateMachineByYear(
                              req.machineId,
                              quickModalPkg,
                              {
                                issueNumber: req.issueNumber,
                                fullName: req.fullName,
                                phoneNumber: req.phoneNumber,
                                schoolUnit: req.schoolUnit,
                                appId: req.appId,
                                appName: req.appName,
                                reqId: req.id
                              }
                            );
                          }}
                          className="flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-600 via-green-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-black text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/40 cursor-pointer transition"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>✅ XÁC NHẬN DUYỆT & CẤP KEY NGAY</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* TOAST THÔNG BÁO SAO CHÉP CLIPBOARD */}
                {copiedNotice && (
                  <div className="fixed bottom-6 right-6 z-50 bg-emerald-600 text-white text-xs font-black px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-2 border border-emerald-300 animate-in slide-in-from-bottom duration-200">
                    <CheckCircle className="w-4 h-4 text-white" />
                    <span>Đã sao chép {copiedNotice} vào bộ nhớ tạm!</span>
                  </div>
                )}
              </div>
            )}

            {/* ========================================================= */}
            {/* SUBTAB: THỐNG KÊ HẠN NGẠCH CÀI ĐẶT & UPDATE TẤT CẢ CÁC APP */}
            {/* ========================================================= */}
            {trackingSubTab === 'quota' && (
              <div className="flex-1 flex flex-col min-h-0 space-y-3.5">
                {/* 1. 4 THẺ KPI TỔNG HỢP TOÀN HỆ SINH THÁI */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {/* Card 1: Tổng máy đã cài đặt */}
                  <div className="bg-slate-900/90 border border-cyan-500/40 rounded-2xl p-3.5 flex flex-col justify-between shadow-lg shadow-cyan-950/20 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-500/10 rounded-full blur-2xl group-hover:bg-cyan-500/20 transition-all"></div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">MÁY ĐÃ CÀI ĐẶT</span>
                      <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
                        <Laptop className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="mt-2">
                      <div className="text-2xl font-black text-cyan-400 tracking-tight">
                        {ecosystemQuota?.totalUniqueInstalledMachines || 0} <span className="text-xs font-semibold text-slate-400">Máy tính</span>
                      </div>
                      <p className="text-[10px] text-cyan-300/80 mt-0.5 font-medium">
                        🛡️ Mỗi máy tính tính 1 lần duy nhất (Unique PC)
                      </p>
                    </div>
                  </div>

                  {/* Card 2: Số máy đã dùng thử */}
                  <div className="bg-slate-900/90 border border-amber-500/40 rounded-2xl p-3.5 flex flex-col justify-between shadow-lg shadow-amber-950/20 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-full blur-2xl group-hover:bg-amber-500/20 transition-all"></div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">MÁY ĐÃ DÙNG THỬ</span>
                      <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                        <Sparkles className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="mt-2">
                      <div className="text-2xl font-black text-amber-400 tracking-tight">
                        {ecosystemQuota?.totalUniqueTrialMachines || 0} <span className="text-xs font-semibold text-slate-400">Máy tính</span>
                      </div>
                      <p className="text-[10px] text-amber-300/80 mt-0.5 font-medium">
                        🧪 Đang trải nghiệm 5 lượt thử đầy đủ tính năng
                      </p>
                    </div>
                  </div>

                  {/* Card 3: Số máy đã hỗ trợ cài đặt Pro */}
                  <div className="bg-slate-900/90 border border-emerald-500/40 rounded-2xl p-3.5 flex flex-col justify-between shadow-lg shadow-emerald-950/20 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-full blur-2xl group-hover:bg-emerald-500/20 transition-all"></div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">ĐÃ KÍCH HOẠT PRO</span>
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="mt-2">
                      <div className="text-2xl font-black text-emerald-400 tracking-tight">
                        {ecosystemQuota?.totalUniqueActivatedMachines || 0} <span className="text-xs font-semibold text-slate-400">Máy tính</span>
                      </div>
                      <p className="text-[10px] text-emerald-300/80 mt-0.5 font-medium">
                        👑 Đã cấp key bản quyền Pro / 1-3 Năm / VIP
                      </p>
                    </div>
                  </div>

                  {/* Card 4: Tổng số lượt giáo viên update */}
                  <div className="bg-slate-900/90 border border-purple-500/40 rounded-2xl p-3.5 flex flex-col justify-between shadow-lg shadow-purple-950/20 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/10 rounded-full blur-2xl group-hover:bg-purple-500/20 transition-all"></div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">LƯỢT GV CẬP NHẬT</span>
                      <div className="w-8 h-8 rounded-lg bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400">
                        <RefreshCw className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="mt-2">
                      <div className="text-2xl font-black text-purple-400 tracking-tight">
                        {ecosystemQuota?.totalUpdateCount || 0} <span className="text-xs font-semibold text-slate-400">Lượt Update</span>
                      </div>
                      <p className="text-[10px] text-purple-300/80 mt-0.5 font-medium">
                        🔄 Tổng số lần GV tải & kiểm tra cập nhật mới
                      </p>
                    </div>
                  </div>
                </div>

                {/* 2. THANH ĐIỀU KHIỂN & BỘ LỌC TÌM KIẾM */}
                <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    {/* Bộ lọc danh mục */}
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="text-slate-400 font-semibold">Phân loại:</span>
                      {[
                        { id: 'ALL', label: 'Tất Cả' },
                        { id: 'tienganh', label: 'Tiếng Anh (THCS/THPT)' },
                        { id: 'toan', label: 'Toán Học (MathStudio)' },
                        { id: 'tienich', label: 'Tiện Ích Giáo Viên' },
                        { id: 'chung', label: 'Giáo Án & Đề Kiểm Tra' }
                      ].map(cat => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setQuotaCatFilter(cat.id as any)}
                          className={`px-2.5 py-1 rounded-lg font-bold text-xs transition cursor-pointer ${
                            quotaCatFilter === cat.id
                              ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/20'
                              : 'bg-slate-800 text-slate-400 hover:text-white'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>

                    {/* Nút hành động */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const data = activityTrackingService.getEcosystemQuotaStats();
                          setEcosystemQuota(data);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 flex items-center gap-1.5 text-xs cursor-pointer transition font-semibold"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Làm mới số liệu</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          const data = activityTrackingService.getEcosystemQuotaStats();
                          const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `Bao_Cao_Han_Ngach_Cai_Dat_Ecosystem_${Date.now()}.json`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-cyan-600/30 hover:bg-cyan-600/50 text-cyan-300 border border-cyan-500/40 flex items-center gap-1.5 text-xs cursor-pointer transition font-semibold"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Xuất Báo Cáo JSON</span>
                      </button>
                    </div>
                  </div>

                  {/* Thanh tìm kiếm */}
                  <div className="relative w-full">
                    <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Tìm kiếm phần mềm theo tên, mã app (nls, tieng anh, mathstudio, cleaner...)"
                      value={quotaSearch}
                      onChange={(e) => setQuotaSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                </div>

                {/* 3. BẢNG THỐNG KÊ CHI TIẾT TẤT CẢ CÁC APP */}
                <div className="flex-1 overflow-y-auto border border-slate-800 rounded-2xl bg-slate-950/60 shadow-inner">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="sticky top-0 bg-slate-900/95 backdrop-blur-md text-slate-300 font-semibold uppercase tracking-wider border-b border-slate-800 z-10">
                      <tr>
                        <th className="py-2.5 px-3 text-center w-12">STT</th>
                        <th className="py-2.5 px-3">Tên Ứng Dụng / Phần Mềm</th>
                        <th className="py-2.5 px-3">Phân Loại</th>
                        <th className="py-2.5 px-3 text-center">
                          <div className="font-bold text-cyan-400">Đã Cài Đặt (Unique)</div>
                          <div className="text-[9px] text-slate-400 lowercase font-normal">1 máy / 1 ID phần cứng</div>
                        </th>
                        <th className="py-2.5 px-3 text-center">
                          <div className="font-bold text-amber-400">Đã Dùng Thử</div>
                          <div className="text-[9px] text-slate-400 lowercase font-normal">đang trải nghiệm</div>
                        </th>
                        <th className="py-2.5 px-3 text-center">
                          <div className="font-bold text-emerald-400">Đã Kích Hoạt Pro</div>
                          <div className="text-[9px] text-slate-400 lowercase font-normal">bản quyền chính thức</div>
                        </th>
                        <th className="py-2.5 px-3 text-center">
                          <div className="font-bold text-purple-400">Lượt GV Update</div>
                          <div className="text-[9px] text-slate-400 lowercase font-normal">số lần cập nhật</div>
                        </th>
                        <th className="py-2.5 px-3 text-center">Tỷ Lệ Kích Hoạt</th>
                        <th className="py-2.5 px-3 text-right">Chi Tiết Máy</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {ecosystemQuota?.appsStats
                        ?.filter(app => {
                          if (quotaCatFilter !== 'ALL' && app.category !== quotaCatFilter) return false;
                          if (!quotaSearch.trim()) return true;
                          const q = quotaSearch.toLowerCase();
                          return (
                            app.appName.toLowerCase().includes(q) ||
                            app.shortName.toLowerCase().includes(q) ||
                            app.appId.toLowerCase().includes(q)
                          );
                        })
                        .map((app, idx) => (
                          <tr key={app.appId} className="hover:bg-slate-900/80 transition-colors">
                            <td className="py-3 px-3 text-center font-bold text-slate-500">
                              {idx + 1}
                            </td>
                            <td className="py-3 px-3">
                              <div className="font-bold text-white flex items-center gap-2">
                                <span>{app.appName}</span>
                                <span className={`px-1.5 py-0.5 rounded text-[10px] font-black ${
                                  app.badge.includes('PRO')
                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                    : app.badge.includes('ADMIN')
                                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                }`}>
                                  {app.badge}
                                </span>
                              </div>
                              <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                                Mã: <code className="text-cyan-300 font-bold">{app.appId}</code>
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 text-[10px] border border-slate-700 capitalize">
                                {app.category === 'tienganh' ? 'Tiếng Anh THCS & THPT' : app.category === 'toan' ? 'Toán Học & Mathpix' : app.category === 'tienich' ? 'Tiện Ích Giáo Viên' : 'Chung'}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-950/60 border border-cyan-800/80 text-cyan-300 font-black text-sm">
                                <Laptop className="w-3.5 h-3.5" />
                                {app.installedMachinesCount} máy
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-950/60 border border-amber-800/80 text-amber-300 font-black text-sm">
                                <Sparkles className="w-3.5 h-3.5" />
                                {app.trialMachinesCount} máy
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-950/60 border border-emerald-800/80 text-emerald-300 font-black text-sm">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {app.activatedMachinesCount} máy
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-950/60 border border-purple-800/80 text-purple-300 font-black text-sm">
                                <RefreshCw className="w-3.5 h-3.5" />
                                {app.updateCount} lượt
                              </span>
                            </td>
                            <td className="py-3 px-3 text-center">
                              <div className="flex flex-col items-center gap-1">
                                <span className="font-extrabold text-emerald-400">{app.activationRate}%</span>
                                <div className="w-20 bg-slate-800 rounded-full h-1.5 overflow-hidden">
                                  <div
                                    className="bg-gradient-to-r from-cyan-400 to-emerald-400 h-full rounded-full transition-all"
                                    style={{ width: `${Math.min(100, app.activationRate)}%` }}
                                  ></div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedQuotaApp(app);
                                  setShowQuotaDetailModal(true);
                                }}
                                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-cyan-600 hover:text-white text-cyan-300 border border-slate-700 hover:border-cyan-500 font-bold text-xs inline-flex items-center gap-1.5 transition cursor-pointer shadow-sm"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Xem Máy ({app.machines.length})</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ========================================================= */}
            {/* SUBTAB 3: THỐNG KÊ WEB & LỊCH SỬ THEO NGÀY GIỜ            */}
            {/* ========================================================= */}
            {trackingSubTab === 'stats' && (
              <div className="flex-1 flex flex-col min-h-0 space-y-3">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-2 bg-slate-900/90 border border-slate-800 rounded-2xl p-3">
                  <div className="relative w-full sm:w-80">
                    <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Tìm nhật ký: Tên, SĐT, máy, hành động..."
                      value={logSearch}
                      onChange={(e) => setLogSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                  <span className="text-xs text-slate-400">
                    Tổng số bản ghi nhật ký: <strong className="text-emerald-400">{activityLogs.length}</strong>
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto border border-slate-800 rounded-2xl bg-slate-950/60 shadow-inner">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="sticky top-0 bg-slate-900/95 backdrop-blur-md text-slate-300 font-semibold uppercase tracking-wider border-b border-slate-800 z-10">
                      <tr>
                        <th className="py-2.5 px-3">Thời Gian (Ngày Giờ)</th>
                        <th className="py-2.5 px-3">Giáo Viên / Đơn Vị</th>
                        <th className="py-2.5 px-3">Số ĐT Zalo</th>
                        <th className="py-2.5 px-3">ID Máy Tính</th>
                        <th className="py-2.5 px-3">Ứng Dụng</th>
                        <th className="py-2.5 px-3">Hành Động Chi Tiết</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {activityLogs
                        .filter(l => {
                          if (!logSearch.trim()) return true;
                          const q = logSearch.toLowerCase();
                          return (
                            l.timestamp.toLowerCase().includes(q) ||
                            (l.userName && l.userName.toLowerCase().includes(q)) ||
                            (l.school && l.school.toLowerCase().includes(q)) ||
                            (l.phone && l.phone.includes(q)) ||
                            l.machineId.toLowerCase().includes(q) ||
                            l.appName.toLowerCase().includes(q) ||
                            l.action.toLowerCase().includes(q)
                          );
                        })
                        .map((log, lIdx) => (
                          <tr key={lIdx} className="hover:bg-slate-900/80 transition-colors">
                            <td className="py-2.5 px-3 font-mono text-[11px] text-amber-300 font-bold whitespace-nowrap">
                              {log.timestamp}
                            </td>
                            <td className="py-2.5 px-3 font-semibold text-white">
                              {log.userName || 'Chưa định danh'}
                              {log.school && <div className="text-[10px] text-slate-400 font-normal">{log.school}</div>}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-emerald-400">
                              {log.phone || '-'}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-cyan-300 font-bold">
                              {log.machineId}
                            </td>
                            <td className="py-2.5 px-3 text-slate-300">
                              <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 text-[10px]">
                                {log.appName}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-slate-200">
                              {log.action}
                            </td>
                          </tr>
                        ))}
                      {activityLogs.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-slate-500">
                            Chưa có nhật ký hoạt động nào được ghi nhận.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ========================================================= */}
            {/* SUBTAB 3: QUẢN LÝ MÁY TÍNH & XÓA / KHÓA TRUY CẬP VĨNH VIỄN */}
            {/* ========================================================= */}
            {trackingSubTab === 'machines' && (
              <div className="flex-1 flex flex-col min-h-0 space-y-3">
                {/* THANH TÌM KIẾM MÁY */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
                  <div className="relative w-full sm:w-80">
                    <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Tìm ID máy, họ tên, trường, SĐT..."
                      value={trackingSearch}
                      onChange={(e) => setTrackingSearch(e.target.value)}
                      className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
                    />
                  </div>

                  <p className="text-[11px] text-rose-300 font-semibold">
                    💡 Danh sách các máy tính giáo viên truy cập web. Admin có thể kích hoạt nhanh hoặc xóa vĩnh viễn tài khoản.
                  </p>
                </div>

                {/* BẢNG MÁY TÍNH */}
                <div className="flex-1 overflow-y-auto border border-slate-800 rounded-2xl bg-slate-950/60">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="sticky top-0 bg-slate-800/95 backdrop-blur-md text-slate-300 font-semibold uppercase tracking-wider border-b border-slate-700">
                      <tr>
                        <th className="py-2.5 px-3">ID Máy Tính & Thiết Bị</th>
                        <th className="py-2.5 px-3">Giáo Viên & Đơn Vị</th>
                        <th className="py-2.5 px-3">Cụ Thể Đang Dùng App Nào</th>
                        <th className="py-2.5 px-3">Bản Quyền Kích Hoạt Bao Lâu</th>
                        <th className="py-2.5 px-3">Trạng Thái Hoạt Động</th>
                        <th className="py-2.5 px-3 text-right">Thao Tác Quản Trị</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {trackedMachines
                        .filter(m => !isAdminMachine(m.machineId))
                        .filter(m => {
                          if (!trackingSearch.trim()) return true;
                          const q = trackingSearch.toLowerCase();
                          return (
                            m.machineId.toLowerCase().includes(q) ||
                            (m.fullName && m.fullName.toLowerCase().includes(q)) ||
                            (m.predictedName && m.predictedName.toLowerCase().includes(q)) ||
                            (m.schoolUnit && m.schoolUnit.toLowerCase().includes(q)) ||
                            (m.phoneNumber && m.phoneNumber.includes(q))
                          );
                        })
                        .map((item, idx) => {
                          const activeLicense = licenses.find(l => l.machine_id === item.machineId && l.status === 'ACTIVE');
                          const isBlocked = blockedMachines.some(b => b.machineId === item.machineId);
                          const apps = Object.values(item.appsVisited || {});

                          // Tính số ngày còn lại của bản quyền (đồng bộ cả Local và Cloud)
                          const approvedReq = registrationRequests.find(r => r.machineId === item.machineId && r.status === 'APPROVED');
                          let licenseInfoText = '⏳ Dùng thử (Chưa kích hoạt VIP)';
                          let daysLeft = 0;
                          if (activeLicense) {
                            if (activeLicense.package_type === 'LIFETIME' || activeLicense.expiry_timestamp > 9000000000) {
                              licenseInfoText = '👑 Bản quyền Trọn Đời (Vĩnh viễn)';
                            } else {
                              const nowTs = Math.floor(Date.now() / 1000);
                              daysLeft = Math.max(0, Math.ceil((activeLicense.expiry_timestamp - nowTs) / 86400));
                              const expDateStr = new Date(activeLicense.expiry_timestamp * 1000).toLocaleDateString('vi-VN');
                              const pkgLabelDisplay = (activeLicense.package_type === '3YEAR' || daysLeft > 730) ? '3 Năm Pro' : (activeLicense.package_type === '2YEAR' || daysLeft > 365) ? '2 Năm VIP' : '1 Năm';
                              licenseInfoText = `👑 Bản quyền ${pkgLabelDisplay} - Còn ${daysLeft} ngày (Hạn: ${expDateStr})`;
                            }
                          } else if (approvedReq) {
                            const pkgLabelDisplay = approvedReq.packageType === '3YEAR' ? '3 Năm Pro' : approvedReq.packageType === '2YEAR' ? '2 Năm VIP' : approvedReq.packageType === 'LIFETIME' ? 'Trọn Đời' : '1 Năm';
                            if (approvedReq.packageType === 'LIFETIME' || approvedReq.isLifetime) {
                              licenseInfoText = '👑 Bản quyền Trọn Đời (Vĩnh viễn)';
                            } else {
                              const dLeft = approvedReq.daysRemaining !== undefined ? approvedReq.daysRemaining : 365;
                              licenseInfoText = `👑 Bản quyền ${pkgLabelDisplay} - Còn ${dLeft} ngày (Hạn: ${approvedReq.expiryDateStr || '2 năm'})`;
                            }
                          } else {
                            licenseInfoText = `⏳ Dùng thử: Đã dùng ${item.trialUsed}/${item.trialMax} lượt`;
                          }

                          // Xác định trạng thái Online (trong vòng 10 phút)
                          let isOnlineNow = false;
                          if (item.lastSeenAt) {
                            try {
                              const lastTs = new Date(item.lastSeenAt.replace(' ', 'T')).getTime();
                              if (!isNaN(lastTs) && (Date.now() - lastTs) < 10 * 60 * 1000) {
                                isOnlineNow = true;
                              }
                            } catch {}
                          }

                          return (
                            <tr key={idx} className={`transition-colors ${isBlocked ? 'bg-rose-950/30' : 'hover:bg-slate-800/30'}`}>
                              {/* 1. ID MÁY TÍNH & THIẾT BỊ */}
                              <td className="py-2.5 px-3 font-mono font-bold text-cyan-300">
                                <div className="flex items-center gap-1.5">
                                  <span>{item.machineId}</span>
                                  {isOnlineNow && (
                                    <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block animate-ping" title="Đang trực tuyến" />
                                  )}
                                </div>
                                {isBlocked && (
                                  <span className="block text-[10px] text-rose-400 font-sans font-bold">
                                    ⛔ ĐÃ BỊ KHÓA VĨNH VIỄN
                                  </span>
                                )}
                                <div className="text-[10px] text-slate-500 font-sans font-normal mt-0.5">
                                  {item.deviceInfo || 'Windows PC'}
                                </div>
                              </td>

                              {/* 2. GIÁO VIÊN & ĐƠN VỊ */}
                              <td className="py-2.5 px-3">
                                <div className="font-bold text-white text-xs">
                                  {item.fullName || item.predictedName || 'Giáo viên THCS'}
                                </div>
                                <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                                  <Building2 className="w-3 h-3 text-slate-500" />
                                  <span>{item.schoolUnit || 'Chưa rõ trường'}</span>
                                </div>
                                {item.phoneNumber && (
                                  <div className="text-[11px] text-emerald-400 font-mono flex items-center gap-1 mt-0.5">
                                    <Phone className="w-3 h-3 text-slate-500" />
                                    <span>{item.phoneNumber}</span>
                                  </div>
                                )}
                              </td>

                              {/* 3. CỤ THỂ ĐANG DÙNG APP NÀO */}
                              <td className="py-2.5 px-3">
                                {apps.length === 0 ? (
                                  <span className="text-slate-500 text-[11px]">Chưa thao tác app</span>
                                ) : (
                                  <div className="space-y-1">
                                    {apps.map((app, aIdx) => (
                                      <div
                                        key={aIdx}
                                        className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[11px] flex items-center justify-between gap-2 max-w-[260px]"
                                      >
                                        <span className="font-semibold text-cyan-200 truncate">
                                          {app.appName}
                                        </span>
                                        <span className="text-[10px] text-amber-400 font-bold shrink-0">
                                          {app.count} lần
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </td>

                              {/* 4. BẢN QUYỀN KÍCH HOẠT BAO LÂU */}
                              <td className="py-2.5 px-3">
                                <div className="space-y-1">
                                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border inline-block ${
                                    activeLicense 
                                      ? 'bg-blue-500/20 text-blue-300 border-blue-500/40' 
                                      : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                                  }`}>
                                    {licenseInfoText}
                                  </span>
                                  {activeLicense && (
                                    <div className="text-[10px] text-amber-300 font-medium mt-0.5">
                                      👤 Kích hoạt bởi: <b>{activeLicense.activated_by || 'Tác giả Đinh Thành (Admin)'}</b>
                                    </div>
                                  )}
                                  {!activeLicense && (
                                    <div className="w-24 bg-slate-800 rounded-full h-1.5 overflow-hidden">
                                      <div
                                        className={`h-full ${item.trialUsed >= item.trialMax ? 'bg-red-500' : 'bg-amber-500'}`}
                                        style={{ width: `${Math.min(100, (item.trialUsed / item.trialMax) * 100)}%` }}
                                      />
                                    </div>
                                  )}
                                </div>
                              </td>

                              {/* 5. TRẠNG THÁI HOẠT ĐỘNG ONLINE */}
                              <td className="py-2.5 px-3 text-[11px]">
                                {isOnlineNow ? (
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold inline-flex items-center gap-1">
                                    🟢 Đang Online
                                  </span>
                                ) : (
                                  <span className="text-slate-400">
                                    {item.lastSeenAt || 'Vừa xong'}
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  {/* CÁC NÚT KÍCH HOẠT 1, 2, 3 NĂM */}
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      disabled={approvingId !== null}
                                      onClick={() => handleActivateMachineByYear(
                                        item.machineId,
                                        '1YEAR',
                                        {
                                          fullName: item.fullName || item.predictedName,
                                          phoneNumber: item.phoneNumber,
                                          schoolUnit: item.schoolUnit
                                        }
                                      )}
                                      className="px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white font-bold text-[10px] transition cursor-pointer flex items-center gap-1"
                                      title="Kích hoạt hoặc gia hạn thêm 1 Năm (365 ngày)"
                                    >
                                      {approvingId === `${item.machineId}_1YEAR` ? (
                                        <RefreshCw className="w-3 h-3 animate-spin" />
                                      ) : null}
                                      <span>{approvingId === `${item.machineId}_1YEAR` ? 'Đang duyệt...' : '+ 1 Năm'}</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={approvingId !== null}
                                      onClick={() => handleActivateMachineByYear(
                                        item.machineId,
                                        '2YEAR',
                                        {
                                          fullName: item.fullName || item.predictedName,
                                          phoneNumber: item.phoneNumber,
                                          schoolUnit: item.schoolUnit
                                        }
                                      )}
                                      className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white font-bold text-[10px] transition cursor-pointer flex items-center gap-1"
                                      title="Kích hoạt hoặc gia hạn thêm 2 Năm (730 ngày)"
                                    >
                                      {approvingId === `${item.machineId}_2YEAR` ? (
                                        <RefreshCw className="w-3 h-3 animate-spin" />
                                      ) : null}
                                      <span>{approvingId === `${item.machineId}_2YEAR` ? 'Đang duyệt...' : '+ 2 Năm'}</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={approvingId !== null}
                                      onClick={() => handleActivateMachineByYear(
                                        item.machineId,
                                        '3YEAR',
                                        {
                                          fullName: item.fullName || item.predictedName,
                                          phoneNumber: item.phoneNumber,
                                          schoolUnit: item.schoolUnit
                                        }
                                      )}
                                      className="px-2.5 py-1 rounded bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold text-[10px] transition cursor-pointer flex items-center gap-1"
                                      title="Kích hoạt hoặc gia hạn thêm 3 Năm (1095 ngày)"
                                    >
                                      {approvingId === `${item.machineId}_3YEAR` ? (
                                        <RefreshCw className="w-3 h-3 animate-spin" />
                                      ) : null}
                                      <span>{approvingId === `${item.machineId}_3YEAR` ? 'Đang duyệt...' : '+ 3 Năm'}</span>
                                    </button>
                                  </div>

                                  {/* NÚT TẠM KHÓA / MỞ KHÓA TÀI KHOẢN */}
                                  {isBlocked ? (
                                    <button
                                      type="button"
                                      onClick={() => handleUnblockMachine(item.machineId)}
                                      className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] transition cursor-pointer flex items-center gap-1"
                                      title="Mở khóa tài khoản cho giáo viên sử dụng lại"
                                    >
                                      🔓 Mở Khóa
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        if (window.confirm(`Thầy/Cô có chắc chắn muốn TẠM KHÓA tài khoản máy [${item.machineId}]?`)) {
                                          activityTrackingService.blockMachine(item.machineId, `Tạm khóa bởi ${currentAdminName}`);
                                          await cloudSyncService.blockMachineOnCloud(item.machineId, currentAdminName, 'Tạm khóa tài khoản');
                                          loadTrackingData();
                                          alert(`Đã tạm khóa tài khoản máy ${item.machineId}!`);
                                        }
                                      }}
                                      className="px-2 py-1 rounded bg-amber-700/80 hover:bg-amber-600 text-white font-bold text-[10px] transition cursor-pointer flex items-center gap-1"
                                      title="Tạm khóa tài khoản của giáo viên này"
                                    >
                                      🔒 Tạm Khóa
                                    </button>
                                  )}

                                  {/* NÚT XÓA TÀI KHOẢN */}
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteAndBlockMachine(item.machineId)}
                                    className="p-1.5 rounded-lg bg-rose-600/30 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/40 transition text-xs cursor-pointer"
                                    title="Xóa vĩnh viễn tài khoản và thiết bị này (biến mất hoàn toàn)"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>

                {/* DANH SÁCH MÁY ĐANG BỊ KHÓA */}
                {blockedMachines.length > 0 && (
                  <div className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-500/40 space-y-2">
                    <h5 className="text-xs font-bold text-rose-300 flex items-center gap-1.5 uppercase">
                      <ShieldOff className="w-4 h-4 text-rose-400" />
                      Danh Sách Các Thiết Bị Đã Bị Khóa Hoàn Toàn ({blockedMachines.length} máy)
                    </h5>
                    <div className="flex flex-wrap gap-2">
                      {blockedMachines.map((bm, bmIdx) => (
                        <div key={bmIdx} className="px-2.5 py-1.5 rounded-xl bg-slate-900 border border-rose-500/50 flex items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-rose-400">{bm.machineId}</span>
                          <span className="text-[11px] text-slate-400">({bm.reason})</span>
                          <button
                            type="button"
                            onClick={() => handleUnblockMachine(bm.machineId)}
                            className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] cursor-pointer"
                            title="Mở khóa máy này"
                          >
                            Mở
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMachinePermanently(bm.machineId)}
                            className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white font-bold text-[10px] cursor-pointer flex items-center gap-1"
                            title="Xóa vĩnh viễn và biến mất khỏi danh sách"
                          >
                            <Trash2 className="w-3 h-3" />
                            Xóa
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {adminTab === 'tts' && (
          <>
            {/* 4 STATS CARDS */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-2">
              <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/60">
                <span className="text-xs text-slate-400 font-medium block">Tổng thiết bị</span>
                <span className="text-2xl font-black text-white mt-1 block">{totalCount}</span>
              </div>
              <div className={`p-3.5 rounded-2xl border transition-all ${pendingCount > 0 ? 'bg-amber-500/15 border-amber-500/50 shadow-lg shadow-amber-500/10 animate-pulse' : 'bg-slate-800/80 border-slate-700/60'}`}>
                <span className="text-xs text-amber-400 font-bold block flex items-center gap-1">
                  🔔 Chờ duyệt mới
                </span>
                <span className="text-2xl font-black text-amber-400 mt-1 block">{pendingCount}</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/60">
                <span className="text-xs text-emerald-400 font-medium block">Đang hoạt động (Pro)</span>
                <span className="text-2xl font-black text-emerald-400 mt-1 block">{activeCount}</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/60">
                <span className="text-xs text-rose-400 font-medium block">Bị khóa / Thu hồi</span>
                <span className="text-2xl font-black text-rose-400 mt-1 block">{revokedCount}</span>
              </div>
            </div>

            {/* DANH SÁCH ĐƠN ĐĂNG KÝ SMART LISTENING PRO TỪ CLOUD */}
            {(() => {
              const ttsCloudRequests = registrationRequests.filter(r => {
                const k = `${r.appId || ''} ${r.appName || ''}`.toLowerCase();
                return k.includes('listening') || k.includes('tts') || k.includes('speech') || k.includes('nghe') || r.machineId.toUpperCase().startsWith('MB-');
              });
              const ttsPendingCount = ttsCloudRequests.filter(r => r.status === 'PENDING').length;
              return (
                <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-700/80 space-y-3 my-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-amber-400 font-bold text-xs uppercase flex items-center gap-1.5">
                        <Users className="w-4 h-4" />
                        Đơn Đăng Ký Smart Listening Pro Từ Cloud ({ttsCloudRequests.length})
                      </span>
                      {ttsPendingCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-black animate-pulse">
                          {ttsPendingCount} Chờ Duyệt
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400">
                      Bấm "⚡ 1 Năm" hoặc "👑 Trọn Đời" để duyệt trực tiếp lên Cloud
                    </span>
                  </div>

                  {ttsCloudRequests.length === 0 ? (
                    <div className="text-center py-4 text-xs text-slate-500">
                      Chưa có đơn đăng ký Smart Listening Pro nào gửi về từ Cloud.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-800 text-slate-400">
                            <th className="pb-2 px-2">Thời gian</th>
                            <th className="pb-2 px-2">Mã máy (HWID)</th>
                            <th className="pb-2 px-2">Giáo viên / SĐT</th>
                            <th className="pb-2 px-2">Trường / Đơn vị</th>
                            <th className="pb-2 px-2">Trạng thái</th>
                            <th className="pb-2 px-2 text-right">Thao tác duyệt</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                          {ttsCloudRequests.map((req, idx) => (
                            <tr key={req.id || idx} className="hover:bg-slate-800/40">
                              <td className="py-2.5 px-2 text-slate-400 whitespace-nowrap">{req.createdAt}</td>
                              <td className="py-2.5 px-2 font-mono text-cyan-300 font-bold">{req.machineId}</td>
                              <td className="py-2.5 px-2">
                                <div className="text-white font-semibold">{req.fullName || 'Giáo viên'}</div>
                                <div className="text-slate-400 text-[11px]">{req.phoneNumber || '---'}</div>
                              </td>
                              <td className="py-2.5 px-2 text-slate-300">{req.schoolUnit || '---'}</td>
                              <td className="py-2.5 px-2">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  req.status === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-400' :
                                  req.status === 'PENDING' ? 'bg-amber-500/20 text-amber-400 animate-pulse' :
                                  'bg-rose-500/20 text-rose-400'
                                }`}>
                                  {req.status === 'APPROVED' ? 'Đã duyệt' : req.status === 'PENDING' ? 'Chờ duyệt' : 'Từ chối'}
                                </span>
                              </td>
                              <td className="py-2.5 px-2 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setTtsMid(req.machineId);
                                    }}
                                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold cursor-pointer"
                                    title="Nạp vào ô tạo key"
                                  >
                                    📋 Nạp
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleActivateMachineByYear(req.machineId, '1YEAR', {
                                      fullName: req.fullName,
                                      schoolUnit: req.schoolUnit,
                                      phoneNumber: req.phoneNumber,
                                      appId: 'smart-listening',
                                      appName: 'Smart Listening Pro (Tạo Bài Nghe SGK)',
                                      issueNumber: req.issueNumber,
                                      reqId: req.id
                                    })}
                                    className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer shadow"
                                  >
                                    ⚡ 1 Năm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleActivateMachineByYear(req.machineId, 'LIFETIME', {
                                      fullName: req.fullName,
                                      schoolUnit: req.schoolUnit,
                                      phoneNumber: req.phoneNumber,
                                      appId: 'smart-listening',
                                      appName: 'Smart Listening Pro (Tạo Bài Nghe SGK)',
                                      issueNumber: req.issueNumber,
                                      reqId: req.id
                                    })}
                                    className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold cursor-pointer shadow"
                                  >
                                    👑 Trọn Đời
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* CARD TẠO KEY ED25519 - SMART LISTENING PRO */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-950 border border-emerald-500/40 space-y-3 my-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-emerald-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  KÝ SỐ ED25519 & TẠO KEY BẢN QUYỀN SMART LISTENING PRO (CHUYỂN VB THÀNH BÀI NGHE)
                </h4>
                <span className="text-[11px] text-slate-400 font-mono">
                  Chuẩn thuật toán Tao_Key_Ban_Quyen.py (Khóa riêng Ed25519 Thầy Thành)
                </span>
              </div>

              <form onSubmit={handleGenerateTTSKey} className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="md:col-span-2">
                    <label className="block text-slate-300 font-bold mb-1 text-xs">
                      1. Nhập Mã Máy (Hardware Code) của Khách Hàng:
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ví dụ: MB-8F22-A109"
                      value={ttsMid}
                      onChange={(e) => setTtsMid(e.target.value)}
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-sm uppercase text-cyan-300 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold mb-1 text-xs">
                      2. Chọn Gói Bản Quyền:
                    </label>
                    <select
                      value={ttsPackage}
                      onChange={(e) => setTtsPackage(e.target.value as any)}
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="lifetime">VIP Trọn Đời (Khuyên dùng)</option>
                      <option value="1year">1 Năm</option>
                      <option value="2year">2 Năm</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    className="py-2.5 px-6 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-black text-xs flex items-center gap-2 shadow-lg shadow-emerald-600/30 transition-all hover:scale-[1.02] cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    KÝ SỐ & TẠO MÃ KÍCH HOẠT PRO (ED25519)
                  </button>

                  {ttsGenError && (
                    <span className="text-rose-400 font-semibold text-xs">{ttsGenError}</span>
                  )}
                </div>
              </form>

              {/* KẾT QUẢ SINH KEY & TIN NHẮN ZALO */}
              {ttsKeyResult && (
                <div className="pt-3 border-t border-slate-800 space-y-3">
                  <div>
                    <label className="block text-slate-300 font-bold mb-1 text-xs">
                      Mã Key kích hoạt Ed25519:
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={ttsKeyResult}
                        className="w-full p-2.5 rounded-xl bg-slate-950 border border-emerald-500/50 font-mono text-xs text-emerald-300 font-bold select-all focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleCopyTTSKey}
                        className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center gap-1.5 shrink-0 border border-slate-700 cursor-pointer"
                      >
                        {ttsCopiedKey ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                        {ttsCopiedKey ? 'Đã Chép' : 'Chép Key'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold mb-1 text-xs">
                      Mẫu tin nhắn Zalo gửi giáo viên:
                    </label>
                    <div className="flex items-start gap-2">
                      <textarea
                        readOnly
                        rows={5}
                        value={ttsZaloMsg}
                        className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 font-sans text-xs text-slate-300 select-all focus:outline-none leading-relaxed"
                      />
                      <button
                        type="button"
                        onClick={handleCopyTTSZaloMsg}
                        className="py-2.5 px-4 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs flex items-center gap-1.5 shrink-0 shadow-md cursor-pointer"
                      >
                        {ttsCopiedMsg ? <Check className="w-4 h-4 text-amber-300" /> : <Send className="w-4 h-4" />}
                        {ttsCopiedMsg ? 'Đã Chép' : 'Chép Tin Zalo'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* CONTROLS BAR */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pb-3">
              <div className="flex items-center gap-2 flex-1 max-w-md">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Tìm mã máy, tên giáo viên, số điện thoại..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="flex gap-1 bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs">
                  <button
                    onClick={() => setFilterStatus('ALL')}
                    className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${filterStatus === 'ALL' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'}`}
                  >
                    Tất cả
                  </button>
                  <button
                    onClick={() => setFilterStatus('PENDING')}
                    className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${filterStatus === 'PENDING' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'}`}
                  >
                    Chờ duyệt {pendingCount > 0 && `(${pendingCount})`}
                  </button>
                  <button
                    onClick={() => setFilterStatus('ACTIVE')}
                    className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${filterStatus === 'ACTIVE' ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'}`}
                  >
                    Pro
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowCreateModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-md shadow-amber-500/20"
                >
                  <Plus className="w-4 h-4" />
                  Tạo Key Trực Tiếp
                </button>
                <button
                  onClick={loadData}
                  disabled={loading}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                  title="Làm mới"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* CUSTOMER LICENSES TABLE */}
            <div className="flex-1 overflow-y-auto border border-slate-800 rounded-2xl bg-slate-950/50">
              {filtered.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-sm">
                  Không tìm thấy thiết bị nào phù hợp.
                </div>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 bg-slate-800/90 backdrop-blur-md text-slate-300 font-semibold uppercase tracking-wider border-b border-slate-700">
                    <tr>
                      <th className="py-3 px-3">Mã Thiết Bị</th>
                      <th className="py-3 px-3">Giáo Viên / Đơn Vị</th>
                      <th className="py-3 px-3">Gói Bản Quyền</th>
                      <th className="py-3 px-3">Trạng Thái</th>
                      <th className="py-3 px-3">Ngày Kích Hoạt</th>
                      <th className="py-3 px-3">Người Kích Hoạt</th>
                      <th className="py-3 px-3 text-right">Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filtered.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                        <td className="py-3 px-3 font-mono font-bold text-amber-300">
                          {item.machine_id}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-white">{item.teacher_name || 'Chưa cập nhật'}</div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3 text-slate-500" />
                            <span>{item.phone_zalo || 'Không có'}</span>
                            {item.school_unit && (
                              <>
                                <span className="text-slate-600">•</span>
                                <Building2 className="w-3 h-3 text-slate-500" />
                                <span>{item.school_unit}</span>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span className={`px-2 py-0.5 rounded-md font-bold text-[10px] ${item.package_type === 'LIFETIME' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' : 'bg-sky-500/20 text-sky-300 border border-sky-500/30'}`}>
                            {item.package_type === 'LIFETIME' ? 'Trọn Đời' : item.package_type}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          {item.status === 'ACTIVE' && (
                            <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Hoạt động
                            </span>
                          )}
                          {item.status === 'PENDING' && (
                            <span className="inline-flex items-center gap-1 text-amber-400 font-bold animate-pulse">
                              <Clock className="w-3.5 h-3.5" /> Chờ duyệt
                            </span>
                          )}
                          {item.status === 'REVOKED' && (
                            <span className="inline-flex items-center gap-1 text-rose-400 font-bold">
                              <ShieldAlert className="w-3.5 h-3.5" /> Bị khóa
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-slate-400 text-[11px]">
                          {item.activated_at ? item.activated_at.substring(0, 10) : 'Chưa kích hoạt'}
                        </td>
                        <td className="py-3 px-3">
                          {item.activated_by ? (
                            <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] inline-flex items-center gap-1 ${
                              item.activated_by.includes('Thành')
                                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                                : 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                            }`}>
                              {item.activated_by.includes('Thành') ? '👑 Thầy Thành' : '🌸 Mai Tình'}
                            </span>
                          ) : (
                            <span className="text-slate-500 text-[10px]">Tự động / Hệ thống</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {item.status === 'PENDING' && (
                              <button
                                onClick={() => handleApprove(item.machine_id)}
                                className="py-1 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] shadow-sm transition-colors"
                              >
                                Duyệt Pro
                              </button>
                            )}
                            {item.status !== 'PENDING' && (
                              <>
                                {item.status === 'ACTIVE' ? (
                                  <button
                                    onClick={() => handleRevoke(item.machine_id)}
                                    className="p-1.5 rounded-md hover:bg-rose-950/40 text-slate-500 hover:text-rose-400"
                                    title="Khóa bản quyền"
                                  >
                                    <Lock className="w-3.5 h-3.5" />
                                  </button>
                                ) : (
                                  <button
                                    onClick={() => handleApprove(item.machine_id)}
                                    className="p-1.5 rounded-md hover:bg-emerald-950/40 text-emerald-400"
                                    title="Mở khóa máy này"
                                  >
                                    <Unlock className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </>
                            )}
                            <button
                              onClick={() => handleDelete(item.machine_id)}
                              className="p-1.5 rounded-md hover:bg-slate-800 text-slate-500 hover:text-rose-400"
                              title="Xóa"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}

        {/* TAB 2: TOOL TẠO KEY ED25519 - TÍCH HỢP NLS-AI V3 */}
        {adminTab === 'nls' && (
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
            {/* CARD TẠO KEY ED25519 */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-950 border border-emerald-500/40 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-emerald-300 flex items-center gap-2">
                  <FileCode className="w-4 h-4 text-emerald-400" />
                  KÝ SỐ ED25519 & TẠO KEY BẢN QUYỀN PRO THCS V3 (2026)
                </h4>
                <span className="text-[11px] text-slate-400 font-mono">
                  Chuẩn thuật toán Admin_Tao_Key_Pro.exe (Bản V3)
                </span>
              </div>

              <form onSubmit={handleGenerateNLSKey} className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="md:col-span-2">
                    <label className="block text-slate-300 font-bold mb-1">
                      1. Nhập Mã Máy (Hardware Code) của Khách Hàng:
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ví dụ: NLS-DVT-0B1D-A6A7-5A14"
                      value={nlsMid}
                      onChange={(e) => setNlsMid(e.target.value)}
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-sm uppercase text-cyan-300 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      2. Chọn Gói Bản Quyền:
                    </label>
                    <select
                      value={nlsYears}
                      onChange={(e) => setNlsYears(Number(e.target.value))}
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value={99}>VIP Trọn Đời (Khuyên dùng)</option>
                      <option value={1}>1 Năm</option>
                      <option value={2}>2 Năm</option>
                      <option value={3}>3 Năm</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    className="py-2.5 px-6 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-black text-xs flex items-center gap-2 shadow-lg shadow-emerald-600/30 transition-all hover:scale-[1.02]"
                  >
                    <Sparkles className="w-4 h-4" />
                    KÝ SỐ & TẠO MÃ KÍCH HOẠT PRO (ED25519)
                  </button>

                  {nlsGenError && (
                    <span className="text-rose-400 font-semibold">{nlsGenError}</span>
                  )}
                </div>
              </form>

              {/* KẾT QUẢ SINH KEY & TIN NHẮN ZALO */}
              {nlsKeyResult && (
                <div className="pt-3 border-t border-slate-800 space-y-3">
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      Mã Key kích hoạt Ed25519:
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={nlsKeyResult}
                        className="w-full p-2.5 rounded-xl bg-slate-950 border border-emerald-500/50 font-mono text-xs text-emerald-300 font-bold select-all focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleCopyNLSKey}
                        className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center gap-1.5 shrink-0 border border-slate-700"
                      >
                        {nlsCopiedKey ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                        {nlsCopiedKey ? 'Đã copy Key!' : 'Copy Key'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-slate-300 font-bold">
                        Tin nhắn Zalo gửi khách hàng (đã định dạng chuẩn):
                      </label>
                      <button
                        type="button"
                        onClick={handleCopyNLSZaloMsg}
                        className="py-1.5 px-3 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold text-[11px] flex items-center gap-1.5 shadow"
                      >
                        {nlsCopiedMsg ? <Check className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
                        {nlsCopiedMsg ? 'Đã copy tin nhắn Zalo!' : 'Sao chép tin nhắn Zalo gửi Khách'}
                      </button>
                    </div>
                    <textarea
                      readOnly
                      rows={7}
                      value={nlsZaloMsg}
                      className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] leading-relaxed text-slate-200 select-all focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* LỊCH SỬ CÁC KEY ĐÃ TẠO GẦN ĐÂY */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <span className="font-bold text-slate-200 block text-xs">
                Lịch sử các Key Ed25519 đã tạo gần đây ({nlsHistory.length} bản ghi):
              </span>
              {nlsHistory.length === 0 ? (
                <p className="text-slate-500 py-3 text-center">Chưa có key nào được tạo gần đây.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[11px]">
                    <thead className="text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-2 px-2">Thời gian</th>
                        <th className="py-2 px-2">Mã máy</th>
                        <th className="py-2 px-2">Gói</th>
                        <th className="py-2 px-2">Key Pro</th>
                        <th className="py-2 px-2 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {nlsHistory.map((item, i) => (
                        <tr key={i} className="hover:bg-slate-900/60">
                          <td className="py-2 px-2 text-slate-400 whitespace-nowrap">{item.createdAt}</td>
                          <td className="py-2 px-2 font-mono text-cyan-300 font-bold">{item.mid}</td>
                          <td className="py-2 px-2 text-amber-300 font-semibold">{item.plan}</td>
                          <td className="py-2 px-2 font-mono text-emerald-400 truncate max-w-xs">{item.key}</td>
                          <td className="py-2 px-2 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(item.key);
                                alert(`Đã sao chép Key của máy ${item.mid}!`);
                              }}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[10px]"
                            >
                              Copy Key
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: TOOL TẠO KEY BẢN QUYỀN - TẠO ĐỀ TIẾNG ANH CV 7991 */}
        {adminTab === 'taode' && (
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
            {/* CARD TẠO KEY */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-sky-950/60 via-slate-900 to-slate-950 border border-sky-500/40 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-sky-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-sky-400" />
                  MẬT MÃ SHA-256 & TẠO KEY BẢN QUYỀN - ĐỀ TIẾNG ANH (CV 7991)
                </h4>
                <span className="text-[11px] text-slate-400 font-mono">
                  Chuẩn thuật toán Tool_Tao_Key_Ban_Quyen_Thanh.py
                </span>
              </div>

              <form onSubmit={handleGenerateExamKey} className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div className="md:col-span-2">
                    <label className="block text-slate-300 font-bold mb-1">
                      1. Nhập Mã Máy (Hardware Code) của Khách Hàng:
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ví dụ: DVT-ENG-... hoặc THPT-DVT-..."
                      value={examMid}
                      onChange={(e) => setExamMid(e.target.value)}
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-sm uppercase text-sky-300 focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      2. Cấp Học:
                    </label>
                    <select
                      value={examLevel}
                      onChange={(e) => setExamLevel(e.target.value as any)}
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-sky-500"
                    >
                      <option value="THPT">THPT (Lớp 10, 11, 12)</option>
                      <option value="THCS">THCS (Lớp 6, 7, 8, 9)</option>
                      <option value="TIEUHOC">Tiểu Học (Lớp 1, 2, 3, 4, 5 - TT 27)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      3. Chọn Gói Bản Quyền:
                    </label>
                    <select
                      value={examPackage}
                      onChange={(e) => setExamPackage(e.target.value as any)}
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-sky-500"
                    >
                      <option value="lifetime">VIP Trọn Đời (Khuyên dùng)</option>
                      <option value="1year">1 Năm</option>
                      <option value="2year">2 Năm</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    className="py-2.5 px-6 rounded-xl bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white font-black text-xs flex items-center gap-2 shadow-lg shadow-sky-600/30 transition-all hover:scale-[1.02]"
                  >
                    <Sparkles className="w-4 h-4" />
                    TẠO MÃ KÍCH HOẠT PRO TIẾNG ANH (SHA-256)
                  </button>

                  {examGenError && (
                    <span className="text-rose-400 font-semibold">{examGenError}</span>
                  )}
                </div>
              </form>

              {/* KẾT QUẢ SINH KEY & TIN NHẮN ZALO */}
              {examKeyResult && (
                <div className="pt-3 border-t border-slate-800 space-y-3">
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      Mã Key hỗ trợ cài đặt Pro (ENG-prefix-expts-sig):
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={examKeyResult}
                        className="w-full p-2.5 rounded-xl bg-slate-950 border border-sky-500/50 font-mono text-xs text-sky-300 font-bold select-all focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleCopyExamKey}
                        className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center gap-1.5 shrink-0 border border-slate-700"
                      >
                        {examCopiedKey ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                        {examCopiedKey ? 'Đã copy Key!' : 'Copy Key'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-slate-300 font-bold">
                        Tin nhắn Zalo gửi khách hàng (đã định dạng chuẩn):
                      </label>
                      <button
                        type="button"
                        onClick={handleCopyExamZaloMsg}
                        className="py-1.5 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] flex items-center gap-1.5 shadow"
                      >
                        {examCopiedMsg ? <Check className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
                        {examCopiedMsg ? 'Đã copy tin nhắn Zalo!' : 'Sao chép tin nhắn Zalo gửi Khách'}
                      </button>
                    </div>
                    <textarea
                      readOnly
                      rows={7}
                      value={examZaloMsg}
                      className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] leading-relaxed text-slate-200 select-all focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* LỊCH SỬ CÁC KEY ĐÃ TẠO GẦN ĐÂY */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <span className="font-bold text-slate-200 block text-xs">
                Lịch sử các Key Đề Tiếng Anh đã tạo gần đây ({examHistory.length} bản ghi):
              </span>
              {examHistory.length === 0 ? (
                <p className="text-slate-500 py-3 text-center">Chưa có key nào được tạo gần đây.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[11px]">
                    <thead className="text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-2 px-2">Thời gian</th>
                        <th className="py-2 px-2">Mã máy</th>
                        <th className="py-2 px-2">Gói</th>
                        <th className="py-2 px-2">Key Pro</th>
                        <th className="py-2 px-2 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {examHistory.map((item, i) => (
                        <tr key={i} className="hover:bg-slate-900/60">
                          <td className="py-2 px-2 text-slate-400 whitespace-nowrap">{item.createdAt}</td>
                          <td className="py-2 px-2 font-mono text-sky-300 font-bold">{item.mid}</td>
                          <td className="py-2 px-2 text-amber-300 font-semibold">{item.plan}</td>
                          <td className="py-2 px-2 font-mono text-emerald-400 truncate max-w-xs">{item.key}</td>
                          <td className="py-2 px-2 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(item.key);
                                alert(`Đã sao chép Key của máy ${item.mid}!`);
                              }}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[10px]"
                            >
                              Copy Key
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: TOOL TẠO KEY BẢN QUYỀN - SINH 3 ĐỀ BIẾN THỂ VIP (V1) */}
        {adminTab === 'bienthe' && (
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
            {/* CARD TẠO KEY */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/60 via-slate-900 to-slate-950 border border-amber-500/40 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-400" />
                  MẬT MÃ SHA-256 & TẠO KEY BẢN QUYỀN - SINH 3 ĐỀ BIẾN THỂ VIP (V1)
                </h4>
                <span className="text-[11px] text-slate-400 font-mono">
                  Thuật toán bientheKeyService.ts (Tác giả Đinh Thành)
                </span>
              </div>

              <form onSubmit={handleGenerateBientheKey} className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="md:col-span-2">
                    <label className="block text-slate-300 font-bold mb-1">
                      1. Nhập Mã Máy (Hardware Code) của Khách Hàng:
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ví dụ: DVT-VAR-1A2B-3C4D"
                      value={bientheMid}
                      onChange={(e) => setBientheMid(e.target.value)}
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-sm uppercase text-amber-300 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      2. Chọn Gói Bản Quyền:
                    </label>
                    <select
                      value={bienthePackage}
                      onChange={(e) => setBienthePackage(e.target.value as any)}
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-amber-500"
                    >
                      <option value="lifetime">VIP Trọn Đời (Khuyên dùng)</option>
                      <option value="1year">1 Năm</option>
                      <option value="2year">2 Năm</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    className="py-2.5 px-6 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all hover:scale-[1.02] cursor-pointer"
                  >
                    <Crown className="w-4 h-4" />
                    TẠO MÃ KÍCH HOẠT PRO BIẾN THỂ (SHA-256)
                  </button>

                  {bientheGenError && (
                    <span className="text-rose-400 font-semibold">{bientheGenError}</span>
                  )}
                </div>
              </form>

              {/* KẾT QUẢ SINH KEY & TIN NHẮN ZALO */}
              {bientheKeyResult && (
                <div className="pt-3 border-t border-slate-800 space-y-3">
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      Mã Key hỗ trợ cài đặt Pro (VAR-prefix-expts-sig):
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={bientheKeyResult}
                        className="w-full p-2.5 rounded-xl bg-slate-950 border border-amber-500/50 font-mono text-xs text-amber-300 font-bold select-all focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleCopyBientheKey}
                        className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center gap-1.5 shrink-0 border border-slate-700 cursor-pointer"
                      >
                        {bientheCopiedKey ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                        {bientheCopiedKey ? 'Đã copy Key!' : 'Copy Key'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-slate-300 font-bold">
                        Tin nhắn Zalo gửi khách hàng (đã định dạng chuẩn):
                      </label>
                      <button
                        type="button"
                        onClick={handleCopyBientheZaloMsg}
                        className="py-1.5 px-3 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold text-[11px] flex items-center gap-1.5 shadow cursor-pointer"
                      >
                        {bientheCopiedMsg ? <Check className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
                        {bientheCopiedMsg ? 'Đã copy tin nhắn Zalo!' : 'Sao chép tin nhắn Zalo gửi Khách'}
                      </button>
                    </div>
                    <textarea
                      readOnly
                      rows={7}
                      value={bientheZaloMsg}
                      className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] leading-relaxed text-slate-200 select-all focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* LỊCH SỬ CÁC KEY ĐÃ TẠO GẦN ĐÂY */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <span className="font-bold text-slate-200 block text-xs">
                Lịch sử các Key Đề Biến Thể đã tạo gần đây ({bientheHistory.length} bản ghi):
              </span>
              {bientheHistory.length === 0 ? (
                <p className="text-slate-500 py-3 text-center">Chưa có key nào được tạo gần đây.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[11px]">
                    <thead className="text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-2 px-2">Thời gian</th>
                        <th className="py-2 px-2">Mã máy</th>
                        <th className="py-2 px-2">Gói</th>
                        <th className="py-2 px-2">Key Pro</th>
                        <th className="py-2 px-2 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {bientheHistory.map((item, i) => (
                        <tr key={i} className="hover:bg-slate-900/60">
                          <td className="py-2 px-2 text-slate-400 whitespace-nowrap">{item.createdAt}</td>
                          <td className="py-2 px-2 font-mono text-amber-300 font-bold">{item.mid}</td>
                          <td className="py-2 px-2 text-sky-300 font-semibold">{item.plan}</td>
                          <td className="py-2 px-2 font-mono text-emerald-400 truncate max-w-xs">{item.key}</td>
                          <td className="py-2 px-2 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(item.key);
                                alert(`Đã sao chép Key của máy ${item.mid}!`);
                              }}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[10px] cursor-pointer"
                            >
                              Copy Key
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: TOOL TẠO KEY BẢN QUYỀN - SCREEN RECORD PRO V2 */}
        {adminTab === 'record' && (
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
            {/* CARD TẠO KEY */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-950/60 via-slate-900 to-slate-950 border border-rose-500/40 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-rose-300 flex items-center gap-2">
                  <Crown className="w-4 h-4 text-rose-400" />
                  MẬT MÃ SHA-256 & TẠO KEY BẢN QUYỀN - SCREEN RECORD PRO V2
                </h4>
                <span className="text-[11px] text-slate-400 font-mono">
                  Thuật toán recordKeyService.ts (Tác giả Đinh Thành)
                </span>
              </div>

              <form onSubmit={handleGenerateRecordKey} className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="md:col-span-2">
                    <label className="block text-slate-300 font-bold mb-1">
                      1. Nhập Mã Máy (Hardware Code) của Khách Hàng:
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ví dụ: DVT-REC-1A2B-3C4D"
                      value={recordMid}
                      onChange={(e) => setRecordMid(e.target.value)}
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-sm uppercase text-rose-300 focus:outline-none focus:border-rose-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      2. Chọn Gói Bản Quyền:
                    </label>
                    <select
                      value={recordPackage}
                      onChange={(e) => setRecordPackage(e.target.value as any)}
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-rose-500"
                    >
                      <option value="lifetime">VIP Trọn Đời (Khuyên dùng)</option>
                      <option value="1year">1 Năm</option>
                      <option value="2year">2 Năm</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    className="py-2.5 px-6 rounded-xl bg-gradient-to-r from-rose-600 via-red-500 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white font-black text-xs flex items-center gap-2 shadow-lg shadow-rose-600/20 transition-all hover:scale-[1.02] cursor-pointer"
                  >
                    <Crown className="w-4 h-4" />
                    TẠO MÃ KÍCH HOẠT PRO SCREEN RECORD (SHA-256)
                  </button>

                  {recordGenError && (
                    <span className="text-rose-400 font-semibold">{recordGenError}</span>
                  )}
                </div>
              </form>

              {/* KẾT QUẢ SINH KEY & TIN NHẮN ZALO */}
              {recordKeyResult && (
                <div className="pt-3 border-t border-slate-800 space-y-3">
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      Mã Key hỗ trợ cài đặt Pro (REC-prefix-expts-sig):
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={recordKeyResult}
                        className="w-full p-2.5 rounded-xl bg-slate-950 border border-rose-500/50 font-mono text-xs text-rose-300 font-bold select-all focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleCopyRecordKey}
                        className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center gap-1.5 shrink-0 border border-slate-700 cursor-pointer"
                      >
                        {recordCopiedKey ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                        {recordCopiedKey ? 'Đã copy Key!' : 'Copy Key'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-slate-300 font-bold">
                        Tin nhắn Zalo gửi khách hàng (đã định dạng chuẩn):
                      </label>
                      <button
                        type="button"
                        onClick={handleCopyRecordZaloMsg}
                        className="py-1.5 px-3 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold text-[11px] flex items-center gap-1.5 shadow cursor-pointer"
                      >
                        {recordCopiedMsg ? <Check className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
                        {recordCopiedMsg ? 'Đã copy tin nhắn Zalo!' : 'Sao chép tin nhắn Zalo gửi Khách'}
                      </button>
                    </div>
                    <textarea
                      readOnly
                      rows={7}
                      value={recordZaloMsg}
                      className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] leading-relaxed text-slate-200 select-all focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* LỊCH SỬ CÁC KEY ĐÃ TẠO GẦN ĐÂY */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <span className="font-bold text-slate-200 block text-xs">
                Lịch sử các Key Screen Record đã tạo gần đây ({recordHistory.length} bản ghi):
              </span>
              {recordHistory.length === 0 ? (
                <p className="text-slate-500 py-3 text-center">Chưa có key nào được tạo gần đây.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[11px]">
                    <thead className="text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-2 px-2">Thời gian</th>
                        <th className="py-2 px-2">Mã máy</th>
                        <th className="py-2 px-2">Gói</th>
                        <th className="py-2 px-2">Key Pro</th>
                        <th className="py-2 px-2 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {recordHistory.map((item, i) => (
                        <tr key={i} className="hover:bg-slate-900/60">
                          <td className="py-2 px-2 text-slate-400 whitespace-nowrap">{item.createdAt}</td>
                          <td className="py-2 px-2 font-mono text-rose-300 font-bold">{item.mid}</td>
                          <td className="py-2 px-2 text-sky-300 font-semibold">{item.plan}</td>
                          <td className="py-2 px-2 font-mono text-emerald-400 truncate max-w-xs">{item.key}</td>
                          <td className="py-2 px-2 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(item.key);
                                alert(`Đã sao chép Key của máy ${item.mid}!`);
                              }}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[10px] cursor-pointer"
                            >
                              Copy Key
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 6: TOOL TẠO KEY BẢN QUYỀN - ĐINH THÀNH CLEANER PRO v4.5 VIP */}
        {adminTab === 'cleaner' && (
          <div className="space-y-4 my-2">
            {/* THÔNG BÁO THUẬT TOÁN BẢO MẬT */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-900 border border-emerald-500/40 text-emerald-200 flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <div className="font-bold text-white text-sm">
                  MẬT MÃ SHA-256 & TẠO KEY BẢN QUYỀN - ĐINH THÀNH CLEANER PRO v4.5 VIP
                </div>
                <div>
                  Thuật toán tương thích 100% với <code>Tao_Key_Ban_Quyen.py</code> và phần mềm desktop <code>DinhThanh_Cleaner_Pro.exe</code> của Tác giả Đinh Thành.
                </div>
              </div>
            </div>

            {/* FORM TẠO KEY BẢN QUYỀN */}
            <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/60 space-y-4">
              <form onSubmit={handleGenerateCleanerKey} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Mã Máy Tính của Khách (Hardware Code DT-XXXX-XXXX-XXXX) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ví dụ: DT-8899-A1B2-C3D4"
                      value={cleanerMid}
                      onChange={(e) => setCleanerMid(e.target.value)}
                      className="w-full py-2 px-3 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono text-xs focus:border-emerald-500 outline-none uppercase"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Gói Bản Quyền Cần Cấp
                    </label>
                    <select
                      value={cleanerPackage}
                      onChange={(e) => setCleanerPackage(e.target.value as any)}
                      className="w-full py-2 px-3 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs focus:border-emerald-500 outline-none"
                    >
                      <option value="lifetime">VIP Trọn Đời (Phổ biến nhất)</option>
                      <option value="2year">Gói 2 Năm (730 ngày)</option>
                      <option value="1year">Gói 1 Năm (365 ngày)</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="submit"
                    className="py-2.5 px-5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white font-bold text-xs flex items-center gap-2 cursor-pointer shadow-lg shadow-emerald-600/30 transition-all"
                  >
                    <Key className="w-4 h-4" />
                    ⚡ TẠO MÃ KÍCH HOẠT PRO CLEANER (SHA-256)
                  </button>
                  {cleanerGenError && (
                    <span className="text-rose-400 font-semibold text-xs">{cleanerGenError}</span>
                  )}
                </div>
              </form>

              {/* KẾT QUẢ SINH KEY */}
              {cleanerKeyResult && (
                <div className="mt-4 p-4 rounded-xl bg-slate-900 border border-emerald-500/50 space-y-3 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-400 font-medium">
                      Mã Key Bản Quyền VIP vừa tạo (Chuẩn định dạng PRO-XXXX-XXXX-XXXX-XXXX):
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-bold">
                      SHA-256 HỢP LỆ
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={cleanerKeyResult}
                      className="flex-1 py-2 px-3 rounded-lg bg-slate-950 border border-slate-800 text-emerald-400 font-mono text-sm font-black select-all"
                    />
                    <button
                      type="button"
                      onClick={handleCopyCleanerKey}
                      className="py-2 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all shrink-0 cursor-pointer"
                    >
                      {cleanerCopiedKey ? <Check className="w-4 h-4 text-emerald-200" /> : <Copy className="w-4 h-4" />}
                      {cleanerCopiedKey ? 'Đã copy Key!' : 'Copy Key'}
                    </button>
                  </div>

                  {/* KHUNG TIN NHẮN ZALO MẪU */}
                  <div className="space-y-1.5 pt-2">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold text-amber-300 uppercase tracking-wider">
                        Tin nhắn Zalo mẫu (Đã điền sẵn mã máy và mã key):
                      </label>
                      <button
                        type="button"
                        onClick={handleCopyCleanerZaloMsg}
                        className="text-[11px] py-1 px-2.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-1 transition-all cursor-pointer"
                      >
                        {cleanerCopiedMsg ? <Check className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
                        {cleanerCopiedMsg ? 'Đã copy tin nhắn Zalo!' : 'Sao chép tin nhắn Zalo gửi Khách'}
                      </button>
                    </div>
                    <textarea
                      readOnly
                      rows={7}
                      value={cleanerZaloMsg}
                      className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 font-mono text-xs leading-relaxed select-all"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* LỊCH SỬ CÁC KEY CLEANER ĐÃ CẤP */}
            <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/60 space-y-3">
              <div className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-400" />
                Lịch sử các Key Đinh Thành Cleaner Pro đã tạo gần đây ({cleanerHistory.length} bản ghi):
              </div>
              {cleanerHistory.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-500">
                  Chưa có mã bản quyền Cleaner nào được tạo trên trình duyệt này.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-700 text-slate-400">
                        <th className="pb-2 px-2">Thời gian</th>
                        <th className="pb-2 px-2">Mã máy (HWID)</th>
                        <th className="pb-2 px-2">Gói cước</th>
                        <th className="pb-2 px-2">Key Bản Quyền</th>
                        <th className="pb-2 px-2 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {cleanerHistory.map((item, i) => (
                        <tr key={i} className="hover:bg-slate-900/60">
                          <td className="py-2 px-2 text-slate-400 whitespace-nowrap">{item.createdAt}</td>
                          <td className="py-2 px-2 font-mono text-emerald-300 font-bold">{item.mid}</td>
                          <td className="py-2 px-2 text-sky-300 font-semibold">{item.plan}</td>
                          <td className="py-2 px-2 font-mono text-amber-300 truncate max-w-xs">{item.key}</td>
                          <td className="py-2 px-2 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(item.key);
                                alert(`Đã sao chép Key của máy ${item.mid}!`);
                              }}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[10px] cursor-pointer"
                            >
                              Copy Key
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 7: CHUẨN HÓA VĂN BẢN HÀNH CHÍNH AI (NGHỊ ĐỊNH 30/2020) */}
        {adminTab === 'chuanhoavb' && (
          <div className="space-y-4 my-2 overflow-y-auto max-h-[70vh] pr-1">
            <div className="p-4 rounded-2xl bg-gradient-to-r from-red-950/40 via-amber-950/20 to-slate-800/80 border border-red-800/40 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-700/60 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-red-500/20 text-red-400 flex items-center justify-center font-bold">
                    <Key className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white uppercase tracking-wide">
                      Tạo Key Bản Quyền Chuẩn Hóa Văn Bản Hành Chính AI
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Thuật toán SHA-256 Hardware Binding • Khóa chặt theo Mã máy tính DVT-CHVB-XXXX-XXXX
                    </p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-300 text-[10px] font-bold border border-red-500/30">
                  NGHỊ ĐỊNH 30/2020
                </span>
              </div>

              <form onSubmit={handleGenerateCHVBKey} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Mã Máy Tính (Hardware Code) của Khách hàng:
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ví dụ: DVT-CHVB-8899-A1B2"
                      value={chvbMid}
                      onChange={(e) => setChvbMid(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white font-mono text-xs uppercase focus:outline-none focus:border-red-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Gói bản quyền cấp phép:
                    </label>
                    <select
                      value={chvbPackage}
                      onChange={(e) => setChvbPackage(e.target.value as any)}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs font-semibold focus:outline-none focus:border-red-400"
                    >
                      <option value="1year">Gói 1 Năm</option>
                      <option value="2year">Gói 2 Năm</option>
                      <option value="lifetime">Gói Trọn Đời VIP (Khuyên dùng)</option>
                    </select>
                  </div>
                </div>

                {chvbGenError && (
                  <p className="text-red-400 text-xs font-semibold flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> {chvbGenError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold text-xs shadow-md shadow-red-600/30 flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  <Sparkles className="w-4 h-4 text-amber-200" />
                  <span>TẠO KEY BẢN QUYỀN CHUẨN HÓA VB NGAY</span>
                </button>
              </form>

              {chvbKeyResult && (
                <div className="p-3.5 rounded-xl bg-slate-900 border border-red-800/60 space-y-3 animate-fadeIn">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                      Mã Key Kích Hoạt (Gửi khách dán vào Tab Bản Quyền):
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={chvbKeyResult}
                        className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-amber-300 font-mono text-xs font-bold select-all"
                      />
                      <button
                        type="button"
                        onClick={handleCopyCHVBKey}
                        className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        {chvbCopiedKey ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{chvbCopiedKey ? 'Đã copy!' : 'Copy Key'}</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-bold text-slate-400 uppercase">
                        Tin nhắn Zalo mẫu (Đã điền sẵn mã máy và key):
                      </label>
                      <button
                        type="button"
                        onClick={handleCopyCHVBZaloMsg}
                        className="text-[11px] py-1 px-2.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-1 transition-all cursor-pointer"
                      >
                        {chvbCopiedMsg ? <Check className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
                        <span>{chvbCopiedMsg ? 'Đã copy tin nhắn Zalo!' : 'Sao chép tin nhắn Zalo gửi Khách'}</span>
                      </button>
                    </div>
                    <textarea
                      readOnly
                      rows={7}
                      value={chvbZaloMsg}
                      className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 font-mono text-xs leading-relaxed select-all"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Lịch sử Key Chuẩn Hóa VB */}
            <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/60 space-y-3">
              <div className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-red-400" />
                Lịch sử các Key Chuẩn Hóa VB đã tạo gần đây ({chvbHistory.length} bản ghi):
              </div>
              {chvbHistory.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-500">
                  Chưa có mã bản quyền Chuẩn Hóa VB nào được tạo trên trình duyệt này.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-700 text-slate-400">
                        <th className="pb-2 px-2">Thời gian</th>
                        <th className="pb-2 px-2">Mã máy (HWID)</th>
                        <th className="pb-2 px-2">Gói cước</th>
                        <th className="pb-2 px-2">Key Bản Quyền</th>
                        <th className="pb-2 px-2 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {chvbHistory.map((item, i) => (
                        <tr key={i} className="hover:bg-slate-900/60">
                          <td className="py-2 px-2 text-slate-400 whitespace-nowrap">{item.createdAt}</td>
                          <td className="py-2 px-2 font-mono text-red-300 font-bold">{item.mid}</td>
                          <td className="py-2 px-2 text-sky-300 font-semibold">{item.plan}</td>
                          <td className="py-2 px-2 font-mono text-amber-300 truncate max-w-xs">{item.key}</td>
                          <td className="py-2 px-2 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(item.key);
                                alert(`Đã sao chép Key của máy ${item.mid}!`);
                              }}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[10px] cursor-pointer"
                            >
                              Copy Key
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 8: PDF SUITE PRO (TÁCH - GỘP - LỌC TRANG TRẮNG AI) */}
        {adminTab === 'pdfsuite' && (
          <div className="space-y-4 my-2 overflow-y-auto max-h-[70vh] pr-1">
            <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-950/40 via-pink-950/20 to-slate-800/80 border border-purple-800/40 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-700/60 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-pink-500/20 text-pink-400 flex items-center justify-center font-bold">
                    <Key className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white uppercase tracking-wide">
                      Tạo Key Bản Quyền PDF Suite Pro
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Thuật toán SHA-256 Hardware Binding • Khóa chặt theo Mã máy tính DVT-PDF-XXXX-XXXX
                    </p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded bg-pink-500/20 text-pink-300 text-[10px] font-bold border border-pink-500/30">
                  TÁCH/GỘP/LỌC PDF
                </span>
              </div>

              <form onSubmit={handleGeneratePDFKey} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Mã Máy Tính (Hardware Code) của Khách hàng:
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ví dụ: DVT-PDF-7788-B2C3"
                      value={pdfMid}
                      onChange={(e) => setPdfMid(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white font-mono text-xs uppercase focus:outline-none focus:border-pink-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Gói bản quyền cấp phép:
                    </label>
                    <select
                      value={pdfPackage}
                      onChange={(e) => setPdfPackage(e.target.value as any)}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs font-semibold focus:outline-none focus:border-pink-400"
                    >
                      <option value="1year">Gói 1 Năm</option>
                      <option value="2year">Gói 2 Năm</option>
                      <option value="lifetime">Gói Trọn Đời VIP (Khuyên dùng)</option>
                    </select>
                  </div>
                </div>

                {pdfGenError && (
                  <p className="text-red-400 text-xs font-semibold flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> {pdfGenError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-pink-600 to-indigo-600 hover:from-pink-500 hover:to-indigo-500 text-white font-bold text-xs shadow-md shadow-pink-600/30 flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  <Sparkles className="w-4 h-4 text-amber-200" />
                  <span>TẠO KEY BẢN QUYỀN PDF SUITE PRO NGAY</span>
                </button>
              </form>

              {pdfKeyResult && (
                <div className="p-3.5 rounded-xl bg-slate-900 border border-pink-800/60 space-y-3 animate-fadeIn">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                      Mã Key Kích Hoạt (Gửi khách dán vào Tab Bản Quyền):
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={pdfKeyResult}
                        className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-amber-300 font-mono text-xs font-bold select-all"
                      />
                      <button
                        type="button"
                        onClick={handleCopyPDFKey}
                        className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        {pdfCopiedKey ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{pdfCopiedKey ? 'Đã copy!' : 'Copy Key'}</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-bold text-slate-400 uppercase">
                        Tin nhắn Zalo mẫu (Đã điền sẵn mã máy và key):
                      </label>
                      <button
                        type="button"
                        onClick={handleCopyPDFZaloMsg}
                        className="text-[11px] py-1 px-2.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-1 transition-all cursor-pointer"
                      >
                        {pdfCopiedMsg ? <Check className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
                        <span>{pdfCopiedMsg ? 'Đã copy tin nhắn Zalo!' : 'Sao chép tin nhắn Zalo gửi Khách'}</span>
                      </button>
                    </div>
                    <textarea
                      readOnly
                      rows={7}
                      value={pdfZaloMsg}
                      className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 font-mono text-xs leading-relaxed select-all"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Lịch sử Key PDF Suite */}
            <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/60 space-y-3">
              <div className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-pink-400" />
                Lịch sử các Key PDF Suite Pro đã tạo gần đây ({pdfHistory.length} bản ghi):
              </div>
              {pdfHistory.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-500">
                  Chưa có mã bản quyền PDF Suite nào được tạo trên trình duyệt này.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-700 text-slate-400">
                        <th className="pb-2 px-2">Thời gian</th>
                        <th className="pb-2 px-2">Mã máy (HWID)</th>
                        <th className="pb-2 px-2">Gói cước</th>
                        <th className="pb-2 px-2">Key Bản Quyền</th>
                        <th className="pb-2 px-2 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {pdfHistory.map((item, i) => (
                        <tr key={i} className="hover:bg-slate-900/60">
                          <td className="py-2 px-2 text-slate-400 whitespace-nowrap">{item.createdAt}</td>
                          <td className="py-2 px-2 font-mono text-pink-300 font-bold">{item.mid}</td>
                          <td className="py-2 px-2 text-sky-300 font-semibold">{item.plan}</td>
                          <td className="py-2 px-2 font-mono text-amber-300 truncate max-w-xs">{item.key}</td>
                          <td className="py-2 px-2 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(item.key);
                                alert(`Đã sao chép Key của máy ${item.mid}!`);
                              }}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[10px] cursor-pointer"
                            >
                              Copy Key
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 9: TRUNG TÂM TẠO ĐỀ THCS (8 MÔN) (CV 7991) */}
        {adminTab === 'thcs8m' && (
          <div className="space-y-4 my-2 overflow-y-auto max-h-[70vh] pr-1">
            {/* Form tạo Key 8 Môn THCS */}
            <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/60 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-700/60 pb-3">
                <div className="flex items-center gap-2">
                  <Key className="w-5 h-5 text-amber-400" />
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                    Sinh Key Bản Quyền Tạo Đề THCS (8 Môn Học - Chuẩn CV 7991)
                  </h3>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-mono text-xs font-bold border border-blue-500/30">
                  HMAC-SHA256
                </span>
              </div>

              <form onSubmit={handleGenerateTHCS8MKey} className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Mã Máy Khách Hàng (Hardware Code):
                    </label>
                    <input
                      type="text"
                      placeholder="VD: DVT-TH8M-XXXX-XXXX"
                      value={thcs8mMid}
                      onChange={(e) => setThcs8mMid(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white font-mono text-xs uppercase focus:outline-none focus:border-blue-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Phạm vi môn học cấp phép:
                    </label>
                    <select
                      value={thcs8mScope}
                      onChange={(e) => setThcs8mScope(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs font-semibold focus:outline-none focus:border-blue-400"
                    >
                      <option value="ALL">🏛️ TRỌN GÓI TOÀN DIỆN 8 MÔN (VIP)</option>
                      <option value="TOAN">📐 Môn Toán học</option>
                      <option value="VAN">📖 Môn Ngữ văn</option>
                      <option value="ENG">🇬🇧 Môn Tiếng Anh</option>
                      <option value="KHTN">🔬 Môn Khoa học tự nhiên</option>
                      <option value="SUDIA">🌍 Môn Lịch sử & Địa lí</option>
                      <option value="TIN">💻 Môn Tin học</option>
                      <option value="GDCD">⚖️ Môn Giáo dục công dân</option>
                      <option value="CN">⚙️ Môn Công nghệ</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      Gói thời hạn bản quyền:
                    </label>
                    <select
                      value={thcs8mPackage}
                      onChange={(e) => setThcs8mPackage(e.target.value as any)}
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-white text-xs font-semibold focus:outline-none focus:border-blue-400"
                    >
                      <option value="1year">Gói 1 Năm</option>
                      <option value="2year">Gói 2 Năm (Tiết Kiệm)</option>
                      <option value="lifetime">Gói Trọn Đời VIP (Vĩnh Viễn)</option>
                    </select>
                  </div>
                </div>

                {thcs8mGenError && (
                  <p className="text-red-400 text-xs font-semibold flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> {thcs8mGenError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-amber-500 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs shadow-md shadow-blue-600/30 flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  <Sparkles className="w-4 h-4 text-amber-200" />
                  <span>TẠO KEY BẢN QUYỀN TẠO ĐỀ THCS (8 MÔN) NGAY</span>
                </button>
              </form>

              {thcs8mKeyResult && (
                <div className="p-3.5 rounded-xl bg-slate-900 border border-blue-800/60 space-y-3 animate-fadeIn">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 uppercase mb-1">
                      Mã Key Kích Hoạt (Gửi khách dán vào Tab Bản Quyền):
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={thcs8mKeyResult}
                        className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-amber-300 font-mono text-xs font-bold select-all"
                      />
                      <button
                        type="button"
                        onClick={handleCopyTHCS8MKey}
                        className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        {thcs8mCopiedKey ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{thcs8mCopiedKey ? 'Đã copy!' : 'Copy Key'}</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] font-bold text-slate-400 uppercase">
                        Tin nhắn Zalo mẫu (Đã điền sẵn mã máy và key):
                      </label>
                      <button
                        type="button"
                        onClick={handleCopyTHCS8MZaloMsg}
                        className="text-[11px] py-1 px-2.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-1 transition-all cursor-pointer"
                      >
                        {thcs8mCopiedMsg ? <Check className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
                        <span>{thcs8mCopiedMsg ? 'Đã copy tin nhắn Zalo!' : 'Sao chép tin nhắn Zalo gửi Khách'}</span>
                      </button>
                    </div>
                    <textarea
                      readOnly
                      rows={8}
                      value={thcs8mZaloMsg}
                      className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-200 font-mono text-xs leading-relaxed select-all"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Lịch sử Key 8 Môn THCS */}
            <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/60 space-y-3">
              <div className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-blue-400" />
                Lịch sử các Key Tạo Đề THCS đã tạo gần đây ({thcs8mHistory.length} bản ghi):
              </div>
              {thcs8mHistory.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-500">
                  Chưa có mã bản quyền Tạo Đề THCS nào được tạo trên trình duyệt này.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-700 text-slate-400">
                        <th className="pb-2 px-2">Thời gian</th>
                        <th className="pb-2 px-2">Mã máy (HWID)</th>
                        <th className="pb-2 px-2">Phạm vi môn</th>
                        <th className="pb-2 px-2">Gói cước</th>
                        <th className="pb-2 px-2">Key Bản Quyền</th>
                        <th className="pb-2 px-2 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {thcs8mHistory.map((item, i) => (
                        <tr key={i} className="hover:bg-slate-900/60">
                          <td className="py-2 px-2 text-slate-400 whitespace-nowrap">{item.createdAt}</td>
                          <td className="py-2 px-2 font-mono text-blue-300 font-bold">{item.mid}</td>
                          <td className="py-2 px-2 text-amber-300 font-semibold">{item.scope}</td>
                          <td className="py-2 px-2 text-sky-300 font-semibold">{item.plan}</td>
                          <td className="py-2 px-2 font-mono text-amber-300 truncate max-w-xs">{item.key}</td>
                          <td className="py-2 px-2 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(item.key);
                                alert(`Đã sao chép Key của máy ${item.mid}!`);
                              }}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[10px] cursor-pointer"
                            >
                              Copy Key
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 10: TOOL TẠO KEY ED25519 - ĐINH THÀNH MATHSTUDIO 2026+ PRO */}
        {adminTab === 'mathstudio' && (
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
            {/* CARD TẠO KEY */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-violet-950/60 via-slate-900 to-indigo-950/60 border border-violet-500/40 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-violet-300 flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-400" />
                  CHỮ KÝ SỐ ED25519 & CẤP BẢN QUYỀN - ĐINH THÀNH MATHSTUDIO 2026+ PRO
                </h4>
                <span className="text-[11px] text-slate-400 font-mono">
                  Mật mã Ed25519 bất đối xứng • Tác giả Tác giả Đinh Thành
                </span>
              </div>

              <p className="text-slate-400 text-[11px]">
                Hệ thống sinh mã hỗ trợ cài đặt Pro chuẩn Ed25519 chống bẻ khóa dành riêng cho Add-in Word MathStudio. Khách hàng mở Word, vào tab <strong>Bản quyền & Hệ thống</strong> bấm <strong>Thông tin Bản quyền</strong> để lấy Hardware Code (dạng <code>DVT-MATH-XXXX-XXXX</code>).
              </p>

              <form onSubmit={handleGenerateMathKey} className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="md:col-span-2">
                    <label className="block text-slate-300 font-bold mb-1">
                      1. Nhập Mã Máy (Hardware Code) của Khách Hàng:
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ví dụ: DVT-MATH-8F22-A109"
                      value={mathMid}
                      onChange={(e) => setMathMid(e.target.value)}
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-sm uppercase text-violet-300 focus:outline-none focus:border-violet-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      2. Chọn Gói Bản Quyền:
                    </label>
                    <select
                      value={mathYears}
                      onChange={(e) => setMathYears(Number(e.target.value))}
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-violet-500"
                    >
                      <option value={99}>VIP Trọn Đời (Khuyên dùng - 2099)</option>
                      <option value={1}>Gói 1 Năm</option>
                      <option value={2}>Gói 2 Năm</option>
                      <option value={3}>Gói 3 Năm</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    className="py-2.5 px-6 rounded-xl bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-black text-xs flex items-center gap-2 shadow-lg shadow-violet-600/30 transition-all hover:scale-[1.02] cursor-pointer"
                  >
                    <Crown className="w-4 h-4 text-amber-300" />
                    TẠO MÃ KÍCH HOẠT PRO MATHSTUDIO (ED25519)
                  </button>

                  {mathGenError && (
                    <span className="text-rose-400 font-semibold">{mathGenError}</span>
                  )}
                </div>
              </form>

              {/* KẾT QUẢ SINH KEY & TIN NHẮN ZALO */}
              {mathKeyResult && (
                <div className="pt-3 border-t border-slate-800 space-y-3">
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      Mã Key hỗ trợ cài đặt Pro (KEY-MATH-YYYYMMDD-sig):
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={mathKeyResult}
                        className="w-full p-2.5 rounded-xl bg-slate-950 border border-violet-500/50 font-mono text-xs text-violet-300 font-bold select-all focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleCopyMathKey}
                        className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center gap-1.5 shrink-0 border border-slate-700 cursor-pointer"
                      >
                        {mathCopiedKey ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                        {mathCopiedKey ? 'Đã copy Key!' : 'Copy Key'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-slate-300 font-bold">
                        Tin nhắn Zalo gửi khách hàng (đã định dạng chuẩn):
                      </label>
                      <button
                        type="button"
                        onClick={handleCopyMathZaloMsg}
                        className="py-1.5 px-3 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold text-[11px] flex items-center gap-1.5 shadow cursor-pointer"
                      >
                        {mathCopiedMsg ? <Check className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
                        {mathCopiedMsg ? 'Đã copy tin nhắn Zalo!' : 'Sao chép tin nhắn Zalo gửi Khách'}
                      </button>
                    </div>
                    <textarea
                      readOnly
                      rows={8}
                      value={mathZaloMsg}
                      className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] leading-relaxed text-slate-200 select-all focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* LỊCH SỬ KEY MATHSTUDIO */}
            <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/60 space-y-3">
              <div className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-violet-400" />
                Lịch sử các Key MathStudio đã tạo gần đây ({mathHistory.length} bản ghi):
              </div>
              {mathHistory.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-500">
                  Chưa có mã bản quyền MathStudio nào được tạo trên trình duyệt này.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-700 text-slate-400">
                        <th className="pb-2 px-2">Thời gian</th>
                        <th className="pb-2 px-2">Mã máy (HWID)</th>
                        <th className="pb-2 px-2">Gói cước</th>
                        <th className="pb-2 px-2">Key Bản Quyền</th>
                        <th className="pb-2 px-2 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {mathHistory.map((item, i) => (
                        <tr key={i} className="hover:bg-slate-900/60">
                          <td className="py-2 px-2 text-slate-400 whitespace-nowrap">{item.createdAt}</td>
                          <td className="py-2 px-2 font-mono text-violet-300 font-bold">{item.mid}</td>
                          <td className="py-2 px-2 text-amber-300 font-semibold">{item.plan}</td>
                          <td className="py-2 px-2 font-mono text-emerald-400 truncate max-w-xs">{item.key}</td>
                          <td className="py-2 px-2 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(item.key);
                                alert(`Đã sao chép Key của máy ${item.mid}!`);
                              }}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[10px] cursor-pointer"
                            >
                              Copy Key
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 11: TẠO ĐỀ 15 PHÚT TIẾNG ANH (GLOBAL SUCCESS - 48 UNITS) */}
        {adminTab === 'de15p' && (
          <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
            {/* CARD TẠO KEY */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-cyan-950/60 via-slate-900 to-blue-950/60 border border-cyan-500/40 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-cyan-300 flex items-center gap-2">
                  <Crown className="w-4 h-4 text-amber-400" />
                  CẤP BẢN QUYỀN PRO - TẠO ĐỀ 15 PHÚT TIẾNG ANH THCS (48 UNITS GLOBAL SUCCESS)
                </h4>
                <span className="text-[11px] text-slate-400 font-mono">
                  Mã hóa SHA-256 HMAC • Tác giả Tác giả Đinh Thành
                </span>
              </div>

              <p className="text-slate-400 text-[11px]">
                Hệ thống sinh mã hỗ trợ cài đặt Pro cho phần mềm và web Tạo Đề 15 Phút Tiếng Anh (Lớp 6, 7, 8, 9 - 48 Units). Mã máy tính của khách hàng có tiền tố <code>DVT-15M-XXXX-XXXX</code>.
              </p>

              <form onSubmit={handleGenerateDe15pKey} className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="md:col-span-2">
                    <label className="block text-slate-300 font-bold mb-1">
                      1. Nhập Mã Máy (Hardware Code) của Khách Hàng:
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Ví dụ: DVT-15M-8F22-A109"
                      value={de15pMid}
                      onChange={(e) => setDe15pMid(e.target.value)}
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-sm uppercase text-cyan-300 focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      2. Chọn Gói Bản Quyền:
                    </label>
                    <select
                      value={de15pPackage}
                      onChange={(e: any) => setDe15pPackage(e.target.value)}
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-cyan-500"
                    >
                      <option value="lifetime">VIP Trọn Đời (Khuyên dùng - Vĩnh viễn)</option>
                      <option value="1year">Gói 1 Năm Học</option>
                      <option value="2year">Gói 2 Năm Học</option>
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    className="py-2.5 px-6 rounded-xl bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-black text-xs flex items-center gap-2 shadow-lg shadow-cyan-600/30 transition-all hover:scale-[1.02] cursor-pointer"
                  >
                    <Crown className="w-4 h-4 text-amber-300" />
                    TẠO MÃ KÍCH HOẠT PRO TẠO ĐỀ 15P
                  </button>

                  {de15pGenError && (
                    <span className="text-red-400 font-medium">{de15pGenError}</span>
                  )}
                </div>
              </form>

              {/* KẾT QUẢ SINH KEY */}
              {de15pKeyResult && (
                <div className="pt-3 border-t border-slate-800 space-y-3">
                  <div className="p-3 rounded-xl bg-slate-950 border border-cyan-500/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-[11px] text-cyan-400 font-bold uppercase tracking-wider">
                        Mã Hỗ Trợ Cài Đặt Phần Mềm Pro (Gửi cho khách):
                      </div>
                      <div className="font-mono text-base font-black text-amber-400 select-all tracking-wide break-all">
                        {de15pKeyResult}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleCopyDe15pKey}
                        className="py-2 px-3.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow"
                      >
                        {de15pCopiedKey ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {de15pCopiedKey ? 'Đã sao chép' : 'Sao chép Key'}
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyDe15pZaloMsg}
                        className="py-2 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow"
                      >
                        {de15pCopiedMsg ? <Check className="w-3.5 h-3.5" /> : <MessageCircle className="w-3.5 h-3.5" />}
                        {de15pCopiedMsg ? 'Đã sao chép' : 'Copy Tin Nhắn Zalo'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-400 font-medium mb-1">
                      Mẫu tin nhắn Zalo gửi kèm hướng dẫn cho khách hàng:
                    </label>
                    <textarea
                      readOnly
                      rows={4}
                      value={de15pZaloMsg}
                      className="w-full p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-[11px] leading-relaxed text-slate-200 select-all focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* LỊCH SỬ KEY TẠO ĐỀ 15P */}
            <div className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/60 space-y-3">
              <div className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-cyan-400" />
                Lịch sử các Key Tạo Đề 15P đã tạo gần đây ({de15pHistory.length} bản ghi):
              </div>
              {de15pHistory.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-500">
                  Chưa có mã bản quyền Tạo Đề 15P nào được tạo trên trình duyệt này.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-700 text-slate-400">
                        <th className="pb-2 px-2">Thời gian</th>
                        <th className="pb-2 px-2">Mã máy (HWID)</th>
                        <th className="pb-2 px-2">Gói cước</th>
                        <th className="pb-2 px-2">Key Bản Quyền</th>
                        <th className="pb-2 px-2 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900">
                      {de15pHistory.map((item, i) => (
                        <tr key={i} className="hover:bg-slate-900/60">
                          <td className="py-2 px-2 text-slate-400 whitespace-nowrap">{item.createdAt}</td>
                          <td className="py-2 px-2 font-mono text-cyan-300 font-bold">{item.mid}</td>
                          <td className="py-2 px-2 text-amber-300 font-semibold">{item.plan}</td>
                          <td className="py-2 px-2 font-mono text-emerald-400 truncate max-w-xs">{item.key}</td>
                          <td className="py-2 px-2 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(item.key);
                                alert(`Đã sao chép Key của máy ${item.mid}!`);
                              }}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[10px] cursor-pointer"
                            >
                              Copy Key
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}


        {/* MODAL TẠO KEY TRỰC TIẾP */}
        {showCreateModal && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl relative">
              <button 
                onClick={() => setShowCreateModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Key className="w-5 h-5 text-amber-400" />
                Cấp Bản Quyền Mới (Tạo Key Online)
              </h3>
              <form onSubmit={handleCreateDirect} className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Mã Máy Tính (Machine ID) *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: MB-A1B2-C3D4"
                    value={newMid}
                    onChange={(e) => setNewMid(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Tên Thầy/Cô</label>
                  <input
                    type="text"
                    placeholder="Ví dụ: Tác giả Đinh Thành"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-amber-400"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Số Zalo</label>
                    <input
                      type="text"
                      placeholder="0915..."
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 font-semibold mb-1">Gói Kích Hoạt</label>
                    <select
                      value={newPkg}
                      onChange={(e) => setNewPkg(e.target.value as any)}
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-amber-400"
                    >
                      <option value="LIFETIME">Trọn Đời (Vĩnh Viễn)</option>
                      <option value="1YEAR">1 Năm (365 ngày)</option>
                      <option value="2YEAR">2 Năm</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Trường / Đơn Vị</label>
                  <input
                    type="text"
                    placeholder="Trường THCS..."
                    value={newSchool}
                    onChange={(e) => setNewSchool(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="pt-2 flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold shadow-md transition-colors"
                  >
                    Kích Hoạt Pro Ngay
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                  >
                    Hủy
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL CẤU HÌNH SUPABASE */}
        {showConfigModal && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl relative">
              <button 
                onClick={() => setShowConfigModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2">
                <Cloud className="w-6 h-6 text-sky-400" />
                <div>
                  <h3 className="text-base font-bold text-white">Kết Nối Cơ Sở Dữ Liệu Cloud Supabase</h3>
                  <p className="text-[11px] text-slate-400">Đồng bộ đám mây quốc tế 24/7 – Không lo tắt máy tính</p>
                </div>
              </div>

              <form onSubmit={handleSaveConfig} className="space-y-3 text-xs">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Supabase Project URL</label>
                  <input
                    type="text"
                    placeholder="https://your-project.supabase.co"
                    value={supabaseUrl}
                    onChange={(e) => setSupabaseUrl(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">Supabase Anon Public Key</label>
                  <input
                    type="password"
                    placeholder="eyJhbGciOiJIUzI1NiIsIn..."
                    value={supabaseKey}
                    onChange={(e) => setSupabaseKey(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono focus:outline-none focus:border-sky-400"
                  />
                </div>

                {configSuccess && (
                  <p className="text-emerald-400 font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Đã lưu cấu hình Cloud thành công!
                  </p>
                )}

                <div className="pt-2 flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold shadow-md transition-colors"
                  >
                    Lưu & Kích Hoạt Cloud 24/7
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowConfigModal(false)}
                    className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold"
                  >
                    Đóng
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 11: CẢNH BÁO XÂM NHẬP, PHÁ KHÓA & NHẬN DIỆN THIẾT BỊ KHẢ NGHI */}
        {/* ========================================================================= */}
        {adminTab === 'students' && (
          <div className="flex-1 flex flex-col min-h-0 bg-slate-900/60 rounded-2xl border border-slate-800 p-2 overflow-y-auto">
            <AdminStudentGradebook />
          </div>
        )}

        {adminTab === 'hsg_approval' && (
          <div className="flex-1 flex flex-col min-h-0 bg-slate-50 rounded-2xl border border-amber-300 p-4 overflow-y-auto text-slate-900">
            <AdminHsgApprovalPanel
              reviewerName={currentAdminName || 'Admin Thầy Đinh Thành'}
              onCountsChanged={(pending) => setHsgPendingCount(pending)}
            />
          </div>
        )}

        {adminTab === 'security' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Header tab */}
            <div className="bg-gradient-to-r from-red-950/80 via-slate-900 to-slate-900 border border-red-500/40 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xl shadow-red-950/20">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-red-600/20 border border-red-500/50 flex items-center justify-center text-red-400 shrink-0 shadow-inner">
                  <ShieldAlert className="w-7 h-7 animate-pulse" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                    <span>HỆ THỐNG GIÁM SÁT AN NINH & BÁO ĐỘNG PHÁ KHÓA</span>
                    <span className="px-2 py-0.5 rounded-full bg-red-500/20 border border-red-500/40 text-[10px] font-black text-red-300">
                      TELEMETRY 24/7
                    </span>
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Tự động nhận diện thiết bị khả nghi (Decompile / Debugger / Fake Key / Lùi giờ), suy luận danh tính giáo viên & trường học
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => loadTrackingData()}
                  disabled={isLoadingAlerts}
                  className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center gap-2 border border-slate-700 transition active:scale-95 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 text-rose-400 ${isLoadingAlerts ? 'animate-spin' : ''}`} />
                  <span>{isLoadingAlerts ? 'Đang quét Cloud...' : 'Quét & Đồng Bộ Ngay'}</span>
                </button>
              </div>
            </div>

            {/* 4 Thẻ chỉ số tổng quan */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-medium text-slate-400">Tổng vụ phát hiện</div>
                  <div className="text-lg font-black text-white">{securityAlerts.length}</div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-red-500/30 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-300 shrink-0">
                  <AlertTriangle className="w-5 h-5 text-rose-400 animate-bounce" />
                </div>
                <div>
                  <div className="text-[11px] font-medium text-rose-300">Nguy cấp chưa xử lý</div>
                  <div className="text-lg font-black text-rose-400">
                    {securityAlerts.filter(a => a.status === 'UNRESOLVED').length}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-medium text-slate-400">Đã khóa máy vĩnh viễn</div>
                  <div className="text-lg font-black text-amber-300">
                    {securityAlerts.filter(a => a.status === 'BLOCKED').length}
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[11px] font-medium text-slate-400">Đã nhận diện danh tính</div>
                  <div className="text-lg font-black text-cyan-300">
                    {securityAlerts.filter(a => a.teacherGuess && !a.teacherGuess.includes('Chưa')).length}
                  </div>
                </div>
              </div>
            </div>

            {/* Thanh tìm kiếm & Bộ lọc */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 p-3 rounded-2xl bg-slate-900 border border-slate-800">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                <input
                  type="text"
                  value={securitySearch}
                  onChange={(e) => setSecuritySearch(e.target.value)}
                  placeholder="Tìm theo Tên máy, Username, Mã máy, Họ tên GV, Trường, IP..."
                  className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="flex items-center gap-1.5 shrink-0 overflow-x-auto text-xs">
                {(['ALL', 'UNRESOLVED', 'BLOCKED', 'CRITICAL'] as const).map(f => (
                  <button
                    key={f}
                    onClick={() => setSecurityFilter(f)}
                    className={`py-1.5 px-3 rounded-lg font-bold transition ${
                      securityFilter === f
                        ? 'bg-red-600 text-white shadow'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {f === 'ALL' && 'Tất cả'}
                    {f === 'UNRESOLVED' && '🚨 Chưa xử lý'}
                    {f === 'BLOCKED' && '🔒 Đã khóa'}
                    {f === 'CRITICAL' && '🔴 Mức Nguy Cấp'}
                  </button>
                ))}

                {securityAlerts.length > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (window.confirm('XÁC NHẬN XÓA TẤT CẢ CẢNH BÁO AN NINH NHẦM?\n\nToàn bộ danh sách cảnh báo nhầm hiện tại sẽ được dọn dẹp sạch sẻ khỏi hệ thống Cloud.')) {
                        setActionNotice({ type: 'loading', title: 'Đang dọn dẹp cảnh báo...', message: 'Đang xóa toàn bộ cảnh báo nhầm trên Cloud' });
                        await cloudSyncService.clearAllSecurityAlerts(securityAlerts);
                        setSecurityAlerts([]);
                        setActionNotice({ type: 'success', title: 'Đã xóa sạch tất cả cảnh báo!', message: 'Danh sách cảnh báo an ninh đã được làm sạch hoàn toàn.' });
                      }
                    }}
                    className="py-1.5 px-3 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 shadow transition cursor-pointer shrink-0 ml-2"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xóa Tất Cả Cảnh Báo Nhầm</span>
                  </button>
                )}
              </div>
            </div>

            {/* BẢNG DANH SÁCH CẢNH BÁO CHI TIẾT */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-950 border-b border-slate-800 text-slate-400 font-bold">
                      <th className="p-3 w-10 text-center">STT</th>
                      <th className="p-3">Thời Điểm & Mức Độ</th>
                      <th className="p-3">Dự Đoán Danh Tính & Trường</th>
                      <th className="p-3">Máy Tính & User Windows</th>
                      <th className="p-3">Địa Chỉ IP & Vị Trí Mạng</th>
                      <th className="p-3">Hành Vi Bị Phát Hiện</th>
                      <th className="p-3 text-center">Xử Lý An Ninh</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {securityAlerts
                      .filter(a => {
                        if (securityFilter === 'UNRESOLVED' && a.status !== 'UNRESOLVED') return false;
                        if (securityFilter === 'BLOCKED' && a.status !== 'BLOCKED') return false;
                        if (securityFilter === 'CRITICAL' && a.severity !== 'CRITICAL') return false;
                        if (!securitySearch.trim()) return true;
                        const s = securitySearch.toLowerCase();
                        return (
                          a.computerName?.toLowerCase().includes(s) ||
                          a.userName?.toLowerCase().includes(s) ||
                          a.machineId?.toLowerCase().includes(s) ||
                          a.teacherGuess?.toLowerCase().includes(s) ||
                          a.schoolGuess?.toLowerCase().includes(s) ||
                          a.ipAddress?.toLowerCase().includes(s) ||
                          a.location?.toLowerCase().includes(s) ||
                          a.tamperDetails?.toLowerCase().includes(s)
                        );
                      })
                      .map((alert, idx) => (
                        <tr key={alert.id} className="hover:bg-slate-800/40 transition-colors">
                          <td className="p-3 text-center font-mono text-slate-500 font-bold">
                            {idx + 1}
                          </td>

                          {/* Thời điểm & Mức độ */}
                          <td className="p-3">
                            <div className="font-mono text-[11px] text-slate-300 font-semibold">{alert.detectedAt}</div>
                            <div className="mt-1 flex items-center gap-1.5">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-black tracking-wider ${
                                alert.severity === 'CRITICAL' ? 'bg-red-500/20 text-red-400 border border-red-500/40' :
                                alert.severity === 'HIGH' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' :
                                'bg-sky-500/20 text-sky-400 border border-sky-500/40'
                              }`}>
                                {alert.severity}
                              </span>
                              <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                                alert.status === 'BLOCKED' ? 'bg-red-900/60 text-red-200 border border-red-700' :
                                alert.status === 'IGNORED' ? 'bg-slate-800 text-slate-400' :
                                'bg-rose-950 text-rose-300 border border-rose-500/50 animate-pulse'
                              }`}>
                                {alert.status === 'BLOCKED' ? 'ĐÃ KHÓA MÁY' : alert.status === 'IGNORED' ? 'ĐÃ BỎ QUA' : 'CHƯA XỬ LÝ'}
                              </span>
                            </div>
                          </td>

                          {/* Dự đoán danh tính & Trường học */}
                          <td className="p-3 max-w-[200px]">
                            {alert.teacherGuess ? (
                              <div>
                                <div className="font-bold text-white flex items-center gap-1">
                                  <UserCheck className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                                  <span className="truncate">{alert.teacherGuess}</span>
                                </div>
                                <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                                  <Building2 className="w-3 h-3 text-slate-500 shrink-0" />
                                  <span className="truncate">{alert.schoolGuess || 'Chưa rõ trường'}</span>
                                </div>
                                {alert.phoneGuess && (
                                  <div className="text-[10px] text-emerald-400 font-mono mt-0.5 flex items-center gap-1">
                                    <Phone className="w-2.5 h-2.5" />
                                    <span>{alert.phoneGuess}</span>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="text-slate-500 italic text-[11px]">
                                Chưa đối chiếu được danh tính (Khách chưa từng gửi đơn)
                              </div>
                            )}
                          </td>

                          {/* Máy tính & User Windows */}
                          <td className="p-3">
                            <div className="font-bold text-slate-200 flex items-center gap-1 font-mono">
                              <Laptop className="w-3.5 h-3.5 text-indigo-400" />
                              <span>{alert.computerName}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                              User: <span className="text-amber-300 font-semibold">{alert.userName}</span>
                              {alert.userDomain && <span className="text-slate-500"> ({alert.userDomain})</span>}
                            </div>
                            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                              ID: <span className="text-cyan-400 font-bold">{alert.machineId}</span>
                            </div>
                            {alert.detectedEmail && (
                              <div className="text-[10px] text-sky-400 font-mono mt-0.5 truncate">
                                ✉️ {alert.detectedEmail}
                              </div>
                            )}
                          </td>

                          {/* Địa chỉ IP & Vị trí mạng */}
                          <td className="p-3">
                            <div className="font-mono text-cyan-300 font-bold flex items-center gap-1">
                              <Globe className="w-3 h-3 text-cyan-400" />
                              <span>{alert.ipAddress}</span>
                            </div>
                            <div className="text-[11px] text-slate-300 mt-0.5">
                              {alert.location || 'Việt Nam'}
                            </div>
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              {alert.osVersion}
                            </div>
                          </td>

                          {/* Hành vi bị phát hiện */}
                          <td className="p-3 max-w-[240px]">
                            <div className="flex items-center gap-1 text-red-400 font-bold text-[11px]">
                              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {alert.tamperType === 'DECOMPILE' && 'Dịch ngược mã nguồn Python (Decompile)'}
                                {alert.tamperType === 'DEBUGGER' && 'Gắn tiến trình gỡ lỗi (Debugger)'}
                                {alert.tamperType === 'BINARY_TAMPER' && 'Can thiệp sửa đổi file nhị phân'}
                                {alert.tamperType === 'TIME_TAMPER' && 'Lùi đồng hồ hệ thống (Time Tamper)'}
                                {alert.tamperType === 'FAKE_KEY' && 'Nhập mã Key giả mạo Ed25519'}
                                {alert.tamperType === 'UNPACK_ATTEMPT' && 'Cố tình bung gói EXE nhị phân'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-300 mt-1 line-clamp-2" title={alert.tamperDetails}>
                              {alert.tamperDetails}
                            </p>
                          </td>

                          {/* Xử lý an ninh */}
                          <td className="p-3 text-center space-y-1.5">
                            <div className="flex flex-col gap-1.5">
                              {alert.status !== 'BLOCKED' ? (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (window.confirm(`XÁC NHẬN KHÓA MÁY VĨNH VIỄN!\n\n• Thiết bị: [${alert.computerName}] (User: ${alert.userName})\n• Mã máy: ${alert.machineId}\n• Lý do: ${alert.tamperDetails}\n\nSau khi khóa, toàn bộ các ứng dụng của Thầy Thành trên máy tính này sẽ tự động KHÓA CỨNG VĨNH VIỄN.`)) {
                                      setActionNotice({ type: 'loading', title: 'Đang khóa máy trên Cloud...', message: `Đang gửi lệnh khóa máy ${alert.machineId}` });
                                      const ok = await cloudSyncService.resolveSecurityAlertWithBlock(
                                        alert.id,
                                        alert.machineId,
                                        currentAdminName || 'Tác giả Đinh Thành',
                                        alert.tamperDetails,
                                        alert.issueNumber
                                      );
                                      if (ok) {
                                        setSecurityAlerts(prev => prev.map(a => a.id === alert.id ? { ...a, status: 'BLOCKED' } : a));
                                        setActionNotice({ type: 'success', title: 'Đã khóa máy vĩnh viễn!', message: `Mã máy [${alert.machineId}] đã bị đưa vào danh sách cấm.` });
                                      } else {
                                        setActionNotice({ type: 'error', title: 'Lỗi', message: 'Không thể khóa máy trên Cloud.' });
                                      }
                                    }
                                  }}
                                  className="py-1 px-2.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-[11px] flex items-center justify-center gap-1 shadow transition active:scale-95 cursor-pointer"
                                >
                                  <Lock className="w-3 h-3" />
                                  <span>Khóa Máy Vĩnh Viễn</span>
                                </button>
                              ) : (
                                <span className="py-1 px-2 rounded-lg bg-red-950 border border-red-700 text-red-300 font-bold text-[10px] inline-flex items-center justify-center gap-1">
                                  <Lock className="w-3 h-3" />
                                  Đã Bị Khóa
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={() => setSelectedAlertForEvidence(alert)}
                                className="py-1 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold text-[11px] flex items-center justify-center gap-1 border border-slate-700 transition"
                              >
                                <Copy className="w-3 h-3" />
                                <span>Lập Bằng Chứng</span>
                              </button>

                              <button
                                type="button"
                                onClick={async () => {
                                  if (window.confirm(`XÁC NHẬN XÓA CẢNH BÁO NHẦM!\n\n• Cảnh báo: ${alert.computerName} (${alert.userName})\n• Lý do: ${alert.tamperDetails}\n\nThực hiện xóa cảnh báo này khỏi danh sách?`)) {
                                    await cloudSyncService.dismissSecurityAlert(alert.id, alert.issueNumber);
                                    setSecurityAlerts(prev => prev.filter(a => a.id !== alert.id));
                                    setActionNotice({ type: 'success', title: 'Đã xóa cảnh báo nhầm!', message: 'Cảnh báo đã được loại bỏ thành công.' });
                                  }
                                }}
                                className="py-1 px-2.5 rounded-lg bg-slate-800 hover:bg-rose-950/60 text-slate-400 hover:text-rose-300 font-semibold text-[11px] flex items-center justify-center gap-1 border border-slate-700 hover:border-rose-700/60 transition cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3 text-rose-400" />
                                <span>Xóa Cảnh Báo</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}

                    {securityAlerts.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-500">
                          <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-500 opacity-60" />
                          <p className="font-bold text-sm text-slate-300">Hệ thống an ninh an toàn tuyệt đối</p>
                          <p className="text-xs text-slate-500 mt-1">Chưa phát hiện hành vi xâm nhập hoặc cố tình decompile nào trên các máy khách hàng.</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* MODAL XUẤT BIÊN BẢN BẰNG CHỨNG XÂM NHẬP PHÁ KHÓA */}
        {selectedAlertForEvidence && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
            <div className="bg-slate-900 border border-red-500/50 rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl shadow-red-950/50 relative">
              <button
                onClick={() => setSelectedAlertForEvidence(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-red-500/20 border border-red-500/40 flex items-center justify-center text-red-400">
                  <ShieldAlert className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white flex items-center gap-2">
                    <span>BIÊN BẢN BẰNG CHỨNG XÂM NHẬP</span>
                    <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 border border-red-500/40 text-[10px] font-bold">
                      ĐỐI CHỨNG PHÁP LÝ
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Trích xuất đầy đủ thông tin máy tính, địa chỉ mạng và hành vi vi phạm bản quyền
                  </p>
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-xs text-slate-300 space-y-1.5 leading-relaxed max-h-80 overflow-y-auto select-all">
                <div className="text-amber-400 font-bold border-b border-slate-800 pb-1.5 mb-2">
                  === BẰNG CHỨNG GIÁM SÁT AN NINH PHẦN MỀM GIÁO VIÊN AI ===
                </div>
                <div>• Thời điểm phát hiện: <span className="text-white font-bold">{selectedAlertForEvidence.detectedAt}</span></div>
                <div>• Mã máy tính (Hardware ID): <span className="text-cyan-300 font-bold">{selectedAlertForEvidence.machineId}</span></div>
                <div>• Tên máy tính (ComputerName): <span className="text-white font-bold">{selectedAlertForEvidence.computerName}</span></div>
                <div>• Tài khoản Windows: <span className="text-amber-300 font-bold">{selectedAlertForEvidence.userName}</span> ({selectedAlertForEvidence.userDomain})</div>
                <div>• Hệ điều hành: <span className="text-slate-300">{selectedAlertForEvidence.osVersion}</span></div>
                <div>• Địa chỉ IP Public: <span className="text-cyan-300 font-bold">{selectedAlertForEvidence.ipAddress}</span></div>
                <div>• Vị trí mạng & Nhà mạng: <span className="text-white">{selectedAlertForEvidence.location}</span></div>
                <div>• Email phát hiện: <span className="text-sky-300">{selectedAlertForEvidence.detectedEmail || 'Không có'}</span></div>
                <div>• Dự đoán giáo viên: <span className="text-emerald-400 font-bold">{selectedAlertForEvidence.teacherGuess || 'Chưa đối chiếu'}</span></div>
                <div>• Trường / Đơn vị: <span className="text-slate-300">{selectedAlertForEvidence.schoolGuess || 'Chưa rõ'}</span></div>
                <div>• SĐT / Zalo: <span className="text-slate-300">{selectedAlertForEvidence.phoneGuess || 'Chưa rõ'}</span></div>
                <div>• Loại vi phạm: <span className="text-red-400 font-bold">{selectedAlertForEvidence.tamperType}</span></div>
                <div>• Chi tiết hành vi: <span className="text-red-300">{selectedAlertForEvidence.tamperDetails}</span></div>
                <div className="pt-2 text-slate-500 text-[11px] border-t border-slate-800 mt-2">
                  Tác quyền phần mềm: Tác giả Đinh Thành, ĐT: 0915.213717 - Hotline/Zalo: 0915.213717 - Trường THCS.
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const text = `=== BẰNG CHỨNG GIÁM SÁT AN NINH PHẦN MỀM GIÁO VIÊN AI ===
• Thời điểm phát hiện: ${selectedAlertForEvidence.detectedAt}
• Mã máy tính (Hardware ID): ${selectedAlertForEvidence.machineId}
• Tên máy tính (ComputerName): ${selectedAlertForEvidence.computerName}
• Tài khoản Windows: ${selectedAlertForEvidence.userName} (${selectedAlertForEvidence.userDomain})
• Hệ điều hành: ${selectedAlertForEvidence.osVersion}
• Địa chỉ IP Public: ${selectedAlertForEvidence.ipAddress}
• Vị trí mạng: ${selectedAlertForEvidence.location}
• Email phát hiện: ${selectedAlertForEvidence.detectedEmail || 'Không có'}
• Dự đoán giáo viên: ${selectedAlertForEvidence.teacherGuess || 'Chưa đối chiếu'}
• Trường / Đơn vị: ${selectedAlertForEvidence.schoolGuess || 'Chưa rõ'}
• SĐT: ${selectedAlertForEvidence.phoneGuess || 'Chưa rõ'}
• Loại vi phạm: ${selectedAlertForEvidence.tamperType}
• Chi tiết hành vi: ${selectedAlertForEvidence.tamperDetails}
Tác quyền: Tác giả Đinh Thành, ĐT: 0915.213717 - Hotline/Zalo: 0915.213717.`;
                    navigator.clipboard.writeText(text);
                    setCopiedEvidence(true);
                    setTimeout(() => setCopiedEvidence(false), 2000);
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md transition cursor-pointer"
                >
                  {copiedEvidence ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedEvidence ? '✅ Đã Sao Chép Biên Bản!' : '📋 Sao Chép Bằng Chứng Đối Chứng'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedAlertForEvidence(null)}
                  className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        )}

        {/* FLOATING ACTION NOTICE TOAST */}
        {actionNotice && (
          <div className={`fixed top-4 right-4 z-50 max-w-md p-4 rounded-2xl shadow-2xl border backdrop-blur-md transition-all animate-in slide-in-from-top-4 ${
            actionNotice.type === 'success' ? 'bg-emerald-950/95 border-emerald-500/60 text-emerald-200' :
            actionNotice.type === 'error' ? 'bg-rose-950/95 border-rose-500/60 text-rose-200' :
            'bg-sky-950/95 border-sky-500/60 text-sky-200'
          }`}>
            <div className="flex items-start gap-3">
              {actionNotice.type === 'loading' ? (
                <RefreshCw className="w-5 h-5 text-sky-400 animate-spin shrink-0 mt-0.5" />
              ) : actionNotice.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 text-xs">
                <h4 className="font-bold text-sm mb-0.5 text-white">{actionNotice.title}</h4>
                <p className="opacity-90">{actionNotice.message}</p>
              </div>
              <button onClick={() => setActionNotice(null)} className="text-slate-400 hover:text-white p-1">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* MODAL KÍCH HOẠT THÀNH CÔNG VÀ CHÉP KEY / ZALO */}
        {activationSuccessData && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
            <div className="bg-slate-900 border border-emerald-500/50 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl shadow-emerald-950/50 relative">
              <button 
                onClick={() => setActivationSuccessData(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
                  <Crown className="w-7 h-7" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-white flex items-center gap-2 flex-wrap">
                    <span>KÍCH HOẠT THÀNH CÔNG!</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[11px] font-bold">
                      {activationSuccessData.packageLabel}
                    </span>
                  </h3>
                  <p className="text-xs text-emerald-300/80">
                    Bản quyền đã được cấp phép & đồng bộ tức thì lên Cloud
                  </p>
                </div>
              </div>

              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-3.5 space-y-2 text-xs">
                <div className="flex justify-between items-center py-1 border-b border-slate-800/80">
                  <span className="text-slate-400">💻 Mã máy (Hardware Code):</span>
                  <span className="font-mono font-bold text-cyan-300">{activationSuccessData.machineId}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-800/80">
                  <span className="text-slate-400">👤 Giáo viên nhận:</span>
                  <span className="font-bold text-white">{activationSuccessData.teacherName}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-800/80">
                  <span className="text-slate-400">⏳ Thời hạn sử dụng:</span>
                  <span className="font-bold text-amber-300">
                    {activationSuccessData.packageLabel} - Còn {activationSuccessData.daysRemaining} ngày (Hạn: {activationSuccessData.expDate})
                  </span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span className="text-slate-400">✍️ Người kích hoạt:</span>
                  <span className="font-bold text-emerald-400">{activationSuccessData.reviewer}</span>
                </div>
              </div>

              {activationSuccessData.licenseKey && (
                <div className="space-y-1.5">
                  <label className="block text-slate-300 font-bold text-xs flex items-center justify-between">
                    <span>🔑 Mã Key Ed25519 (Đã ký số an toàn):</span>
                    <span className="text-[10px] text-emerald-400 font-normal">Hợp lệ trên máy khách</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={activationSuccessData.licenseKey}
                      className="w-full p-2.5 rounded-xl bg-slate-950 border border-emerald-500/50 font-mono text-xs text-emerald-300 font-bold select-all focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(activationSuccessData.licenseKey);
                        setCopiedSuccessKey(true);
                        setTimeout(() => setCopiedSuccessKey(false), 2000);
                      }}
                      className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 shrink-0 transition cursor-pointer"
                      title="Sao chép Key"
                    >
                      {copiedSuccessKey ? <Check className="w-4 h-4 text-white" /> : <Copy className="w-4 h-4" />}
                      <span>{copiedSuccessKey ? 'Đã chép' : 'Chép Key'}</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="pt-2 flex flex-col sm:flex-row gap-2">
                {activationSuccessData.zaloMsg && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(activationSuccessData.zaloMsg);
                      setCopiedSuccessZalo(true);
                      setTimeout(() => setCopiedSuccessZalo(false), 2000);
                    }}
                    className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 shadow-md transition cursor-pointer"
                  >
                    {copiedSuccessZalo ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedSuccessZalo ? '✅ Đã Chép Tin Nhắn Zalo!' : '📋 Sao Chép Tin Zalo Gửi Khách'}</span>
                  </button>
                )}
                {activationSuccessData.phone && (
                  <a
                    href={`https://zalo.me/${activationSuccessData.phone.replace(/[^0-9]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <Send className="w-4 h-4" />
                    <span>Mở Zalo Gửi Ngay</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setActivationSuccessData(null)}
                  className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL CHI TIẾT DANH SÁCH MÁY TÍNH ĐÃ CÀI ĐẶT & UPDATE TỪNG APP */}
        {showQuotaDetailModal && selectedQuotaApp && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-cyan-500/40 rounded-3xl max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl shadow-cyan-950/40">
              {/* Header */}
              <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 shrink-0">
                    <Laptop className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-black text-white">{selectedQuotaApp.appName}</h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">
                        {selectedQuotaApp.badge}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Đã cài đặt: <strong className="text-cyan-400">{selectedQuotaApp.installedMachinesCount} máy tính (Unique)</strong> • Dùng thử: <strong className="text-amber-400">{selectedQuotaApp.trialMachinesCount}</strong> • Kích hoạt Pro: <strong className="text-emerald-400">{selectedQuotaApp.activatedMachinesCount}</strong> • Lượt GV Update: <strong className="text-purple-400">{selectedQuotaApp.updateCount}</strong>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowQuotaDetailModal(false)}
                  className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-rose-600 text-slate-400 hover:text-white flex items-center justify-center transition cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Search & Tool Bar */}
              <div className="p-3 border-b border-slate-800 bg-slate-900 flex flex-col sm:flex-row items-center justify-between gap-2 shrink-0">
                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Tìm theo ID máy, tên GV, trường, SĐT..."
                    value={machineDetailSearch}
                    onChange={(e) => setMachineDetailSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                </div>
                <div className="text-xs text-slate-400">
                  Hiển thị: <strong className="text-cyan-400">
                    {selectedQuotaApp.machines.filter(m => {
                      if (!machineDetailSearch.trim()) return true;
                      const q = machineDetailSearch.toLowerCase();
                      return (
                        m.machineId.toLowerCase().includes(q) ||
                        (m.fullName && m.fullName.toLowerCase().includes(q)) ||
                        (m.schoolUnit && m.schoolUnit.toLowerCase().includes(q)) ||
                        (m.phoneNumber && m.phoneNumber.includes(q))
                      );
                    }).length} / {selectedQuotaApp.machines.length}
                  </strong> máy tính duy nhất
                </div>
              </div>

              {/* Table List */}
              <div className="flex-1 overflow-y-auto p-4 space-y-2">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="sticky top-0 bg-slate-900/95 backdrop-blur-md text-slate-300 font-semibold uppercase tracking-wider border-b border-slate-800 z-10">
                    <tr>
                      <th className="py-2 px-2.5 text-center w-10">STT</th>
                      <th className="py-2 px-2.5">Mã Máy Tính (Hardware ID)</th>
                      <th className="py-2 px-2.5">Giáo Viên / Đơn Vị</th>
                      <th className="py-2 px-2.5">SĐT Zalo</th>
                      <th className="py-2 px-2.5 text-center">Cài Đầu Tiên</th>
                      <th className="py-2 px-2.5 text-center">Lần Cuối</th>
                      <th className="py-2 px-2.5 text-center">Lượt Update</th>
                      <th className="py-2 px-2.5 text-center">Trạng Thái</th>
                      <th className="py-2 px-2.5 text-right">Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {selectedQuotaApp.machines
                      .filter(m => {
                        if (!machineDetailSearch.trim()) return true;
                        const q = machineDetailSearch.toLowerCase();
                        return (
                          m.machineId.toLowerCase().includes(q) ||
                          (m.fullName && m.fullName.toLowerCase().includes(q)) ||
                          (m.schoolUnit && m.schoolUnit.toLowerCase().includes(q)) ||
                          (m.phoneNumber && m.phoneNumber.includes(q))
                        );
                      })
                      .map((m, idx) => (
                        <tr key={m.machineId} className="hover:bg-slate-950/60 transition-colors">
                          <td className="py-2.5 px-2.5 text-center font-bold text-slate-500">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-2.5 font-mono text-cyan-300 font-bold">
                            <div className="flex items-center gap-1.5">
                              <span>{m.machineId}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(m.machineId);
                                  alert(`Đã sao chép mã máy: ${m.machineId}`);
                                }}
                                className="text-slate-500 hover:text-cyan-400 transition"
                                title="Sao chép ID máy"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                          <td className="py-2.5 px-2.5">
                            <div className="font-semibold text-white">{m.fullName || 'Giáo viên'}</div>
                            {m.schoolUnit && <div className="text-[10px] text-slate-400">{m.schoolUnit}</div>}
                          </td>
                          <td className="py-2.5 px-2.5 font-mono text-emerald-400">
                            {m.phoneNumber || '-'}
                          </td>
                          <td className="py-2.5 px-2.5 text-center text-slate-400 text-[11px] whitespace-nowrap">
                            {m.firstSeenAt}
                          </td>
                          <td className="py-2.5 px-2.5 text-center text-slate-400 text-[11px] whitespace-nowrap">
                            {m.lastSeenAt}
                          </td>
                          <td className="py-2.5 px-2.5 text-center">
                            <span className="px-2 py-0.5 rounded-full bg-purple-950/60 text-purple-300 border border-purple-800/80 font-bold text-xs">
                              {m.updateCount || 0} lượt
                            </span>
                          </td>
                          <td className="py-2.5 px-2.5 text-center">
                            {m.status === 'ACTIVE_PRO' ? (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-bold text-[10px] inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> ĐÃ KÍCH HOẠT PRO
                              </span>
                            ) : m.status === 'TRIAL' ? (
                              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold text-[10px] inline-flex items-center gap-1">
                                <Sparkles className="w-3 h-3" /> DÙNG THỬ
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700 font-bold text-[10px] inline-flex items-center gap-1">
                                <Laptop className="w-3 h-3" /> ĐÃ CÀI ĐẶT
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setShowQuotaDetailModal(false);
                                // Điều hướng sang tab cấp key tương ứng
                                if (selectedQuotaApp.appId === 'tich-hop-nls-ai') {
                                  setAdminTab('nls');
                                  setNlsMid(m.machineId);
                                } else if (selectedQuotaApp.appId.includes('tao-de-tieng-anh')) {
                                  setAdminTab('taode');
                                  setExamMid(m.machineId);
                                  setExamLevel(selectedQuotaApp.appId.includes('thpt') ? 'THPT' : 'THCS');
                                } else if (selectedQuotaApp.appId === 'tao-de-15p-tieng-anh') {
                                  setAdminTab('de15p');
                                  setDe15pMid(m.machineId);
                                } else if (selectedQuotaApp.appId === 'mathstudio') {
                                  setAdminTab('mathstudio');
                                  setMathMid(m.machineId);
                                } else if (selectedQuotaApp.appId === 'tao-de-thcs-8mon') {
                                  setAdminTab('thcs8m');
                                  setThcs8mMid(m.machineId);
                                } else if (selectedQuotaApp.appId === 'sinh-de-bienthe') {
                                  setAdminTab('bienthe');
                                  setBientheMid(m.machineId);
                                } else if (selectedQuotaApp.appId === 'cleaner-pro') {
                                  setAdminTab('cleaner');
                                  setCleanerMid(m.machineId);
                                } else if (selectedQuotaApp.appId === 'chuan-hoa-van-ban') {
                                  setAdminTab('chuanhoavb');
                                  setChvbMid(m.machineId);
                                } else if (selectedQuotaApp.appId === 'pdf-suite') {
                                  setAdminTab('pdfsuite');
                                  setPdfMid(m.machineId);
                                } else if (selectedQuotaApp.appId === 'screen-record') {
                                  setAdminTab('record');
                                  setRecordMid(m.machineId);
                                } else {
                                  setAdminTab('tts');
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] inline-flex items-center gap-1 transition cursor-pointer shadow-sm"
                            >
                              <Key className="w-3 h-3" />
                              <span>Cấp Key Pro</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    {selectedQuotaApp.machines.length === 0 && (
                      <tr>
                        <td colSpan={9} className="py-8 text-center text-slate-500">
                          Chưa có máy tính nào cài đặt ứng dụng này.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Footer */}
              <div className="p-3.5 border-t border-slate-800 bg-slate-950 flex flex-col sm:flex-row items-center justify-between gap-2 shrink-0">
                <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Quy tắc: Mỗi máy tính sở hữu mã phần cứng độc nhất (Hardware Fingerprint) và chỉ tính 1 lần cài đặt duy nhất.</span>
                </p>
                <button
                  type="button"
                  onClick={() => setShowQuotaDetailModal(false)}
                  className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition cursor-pointer"
                >
                  Đóng Cửa Sổ
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL QR CODE & LINK CÀI APP KEY TỔNG TRÊN IPHONE SAFARI */}
        {showIphoneQrModal && (
          <div
            className="fixed inset-0 z-[120] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowIphoneQrModal(false)}
          >
            <div
              className="w-full max-w-md bg-slate-900 border border-sky-500/40 rounded-2xl shadow-2xl p-5 text-slate-100"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-5 h-5 text-sky-400" />
                  <h3 className="text-base font-black text-amber-300">
                    APP KEY TỔNG TRÊN IPHONE (SAFARI)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIphoneQrModal(false)}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="text-xs text-slate-300 mb-3 text-center">
                Dùng Camera iPhone quét mã QR dưới đây để mở bằng <strong>Safari</strong> và thêm vào màn hình chính:
              </p>

              <div className="bg-white p-3 rounded-2xl w-52 h-52 mx-auto mb-3 shadow-lg flex items-center justify-center">
                <img
                  src="/qr_keytong_iphone.png"
                  alt="QR App Key Tổng DVT iPhone"
                  className="w-full h-full object-contain"
                />
              </div>

              <div className="bg-slate-950 border border-slate-700 rounded-xl p-2.5 flex items-center justify-between gap-2 mb-3">
                <code className="text-xs text-emerald-400 truncate select-all">
                  https://www.dekiemtraso.com/keytong.html
                </code>
                <button
                  type="button"
                  onClick={() => handleCopyTextWithNotice('https://www.dekiemtraso.com/keytong.html', 'Đã chép Link App Key Tổng!')}
                  className="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold shrink-0 cursor-pointer flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Chép Link</span>
                </button>
              </div>

              <div className="bg-slate-950/70 border border-sky-500/25 rounded-xl p-3 text-xs text-slate-300 space-y-1 mb-4">
                <p className="font-bold text-sky-300">📲 Hướng dẫn cài App ra Màn hình chính iPhone:</p>
                <p>1. Mở Camera iPhone quét mã QR → bấm mở bằng <strong>Safari</strong>.</p>
                <p>2. Bấm biểu tượng <strong>Chia sẻ (⎋)</strong> ở thanh dưới màn hình Safari.</p>
                <p>3. Chọn <strong>Thêm vào MH chính</strong> (Add to Home Screen) → bấm <strong>Thêm</strong>.</p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href="/keytong.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black text-center flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Mở App Key Tổng</span>
                </a>
                <a
                  href="/qr_keytong_iphone.png"
                  download="QR_Key_Tong_DVT_iPhone.png"
                  className="px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold text-center flex items-center justify-center gap-1.5 border border-slate-700"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải Ảnh QR</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
