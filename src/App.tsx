import { cloudSyncService } from './services/cloudSyncService';
import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft,
  Menu, 
  X, 
  Sparkles, 
  ExternalLink, 
  Phone, 
  MessageCircle, 
  Share2, 
  GraduationCap, 
  UserCheck, 
  FileText, 
  Layers,
  Crown,
  Lock,
  Unlock,
  Search,
  CheckCircle2,
  Check,
  Palette,
  LayoutGrid,
  ListFilter,
  SlidersHorizontal,
  Globe,
  Copy,
  Info,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Award,
  Zap,
  Key,
  LogIn
} from 'lucide-react';
import { VisitorStatsBar } from './components/VisitorStatsBar';
import { AuthHubModal, AuthHubTab } from './components/AuthHubModal';
import { BRAND } from './config/brand';
import { apps, AppCard } from './data/apps';
import { TrialRegisterModal } from './components/TrialRegisterModal';
import { activityTrackingService, ADMIN_WHITELIST_MACHINES } from './services/activityTrackingService';
import { CrossPromoBanner } from './components/CrossPromoBanner';
import { webSecurityGuard } from './services/webSecurityGuard';
import { MaintenanceScreen } from './components/MaintenanceScreen';
import { systemMaintenanceService } from './services/systemMaintenanceService';
import { getAppShareUrl, copyToClipboard, syncBrowserHash } from './utils/shareUtils';
import { TeacherCatalog } from './components/TeacherCatalog';
import { SiteFooter, SiteHeader } from './components/SiteFrame';
import { MasterAdminBar } from './components/MasterAdminBar';
import { WelcomeRoleGateway } from './components/WelcomeRoleGateway';
import { PublicStudentPraiseBoard } from './components/PublicStudentPraiseBoard';

// [TỐC ĐỘ 14/12/2026] Các cổng & công cụ nặng chỉ tải khi người dùng mở (giảm mạnh dung lượng tải trang đầu)
function LazyPanelLoading() {
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] px-4 py-2 rounded-full bg-[#0f4c81] text-white text-sm font-bold shadow-lg" role="status" aria-live="polite">
      Đang tải…
    </div>
  );
}
function lazyPanel(loader: () => Promise<{ default: React.ComponentType<any> }>) {
  const Lazy = React.lazy(loader);
  const Panel = (props: any) => (
    <React.Suspense fallback={<LazyPanelLoading />}>
      <Lazy {...props} />
    </React.Suspense>
  );
  return Panel;
}
const AdminDashboard = lazyPanel(() => import('./components/AdminDashboard').then(m => ({ default: m.AdminDashboard })));
const StudentPortal = lazyPanel(() => import('./components/StudentPortal').then(m => ({ default: m.StudentPortal })));
const AdminPortal = lazyPanel(() => import('./components/AdminPortal').then(m => ({ default: m.AdminPortal })));
const Quiz15PhutPortal = lazyPanel(() => import('./components/Quiz15PhutPortal').then(m => ({ default: m.Quiz15PhutPortal })));
const OnlineTTSModal = lazyPanel(() => import('./components/OnlineTTSModal').then(m => ({ default: m.OnlineTTSModal })));
const NLSAIModal = lazyPanel(() => import('./components/NLSAIModal').then(m => ({ default: m.NLSAIModal })));
const TaoDeTiengAnhModal = lazyPanel(() => import('./components/TaoDeTiengAnhModal').then(m => ({ default: m.TaoDeTiengAnhModal })));
const SinhDeBienTheModal = lazyPanel(() => import('./components/SinhDeBienTheModal').then(m => ({ default: m.SinhDeBienTheModal })));
const TaoDeTHCS8MonModal = lazyPanel(() => import('./components/TaoDeTHCS8MonModal').then(m => ({ default: m.TaoDeTHCS8MonModal })));
const MathStudioModal = lazyPanel(() => import('./components/MathStudioModal').then(m => ({ default: m.MathStudioModal })));
const ChuanHoaVBModal = lazyPanel(() => import('./components/ChuanHoaVBModal').then(m => ({ default: m.ChuanHoaVBModal })));
const CleanerModal = lazyPanel(() => import('./components/CleanerModal').then(m => ({ default: m.CleanerModal })));
const TachGopPDFModal = lazyPanel(() => import('./components/TachGopPDFModal').then(m => ({ default: m.TachGopPDFModal })));
const ScreenRecordModal = lazyPanel(() => import('./components/ScreenRecordModal').then(m => ({ default: m.ScreenRecordModal })));
const TaoDe15PhutModal = lazyPanel(() => import('./components/TaoDe15PhutModal').then(m => ({ default: m.TaoDe15PhutModal })));
const TaoDeTHPTSubjectModal = lazyPanel(() => import('./components/TaoDeTHPTSubjectModal').then(m => ({ default: m.TaoDeTHPTSubjectModal })));
const TaoDeLichSuTHCSModal = lazyPanel(() => import('./components/TaoDeLichSuTHCSModal').then(m => ({ default: m.TaoDeLichSuTHCSModal })));
const TaoDeToanTHPTModal = lazyPanel(() => import('./components/TaoDeToanTHPTModal').then(m => ({ default: m.TaoDeToanTHPTModal })));
const TaoDeTiengAnhTHPTModal = lazyPanel(() => import('./components/TaoDeTiengAnhTHPTModal').then(m => ({ default: m.TaoDeTiengAnhTHPTModal })));
const TaoDeTiengAnhTieuHocModal = lazyPanel(() => import('./components/TaoDeTiengAnhTieuHocModal').then(m => ({ default: m.TaoDeTiengAnhTieuHocModal })));
const TaoDeTiengVietTieuHocModal = lazyPanel(() => import('./components/TaoDeTiengVietTieuHocModal').then(m => ({ default: m.TaoDeTiengVietTieuHocModal })));

export type MainViewTab = 'welcome' | 'teachers' | 'admin' | 'students' | 'quiz15m';
export type ThemeMode = 'pharmacy-green' | 'pedagogical' | 'dark-cyber' | 'emerald-sage' | 'royal-purple';
export type ViewMode = 'grid' | 'compact';

export interface ThemeConfig {
  id: ThemeMode;
  name: string;
  shortName: string;
  icon: string;
  description: string;
  pageBg: string;
  topbarBg: string;
  topbarText: string;
  topbarBorder: string;
  navbarBg: string;
  navBorder: string;
  textHeading: string;
  textBody: string;
  textMuted: string;
  heroGradient: string;
  heroBorder: string;
  heroBadge: string;
  cardBg: string;
  cardBorder: string;
  cardHoverBorder: string;
  cardHoverShadow: string;
  filterBoxBg: string;
  filterBoxBorder: string;
  activeTabBg: string;
  activeTabText: string;
  activeTabShadow: string;
  inactiveTabBg: string;
  inactiveTabText: string;
  primaryBtn: string;
  badgeBg: string;
  footerBg: string;
  footerBorder: string;
  accentColor: string;
}

const THEMES: Record<ThemeMode, ThemeConfig> = {
  'pharmacy-green': {
    id: 'pharmacy-green',
    name: 'Xanh Học Thuật',
    shortName: 'Học Thuật',
    icon: '🍃',
    description: 'Tông Xanh Học Thuật #0f4c81, điểm nhấn cam, nền sáng sạch; phân khu chức năng khoa học, dễ nhìn',
    pageBg: 'bg-white',
    topbarBg: 'bg-[#0f4c81]',
    topbarText: 'text-white',
    topbarBorder: 'border-[#0b3a63]',
    navbarBg: 'bg-white',
    navBorder: 'border-slate-200',
    textHeading: 'text-[#111111]',
    textBody: 'text-[#111111]',
    textMuted: 'text-slate-600',
    heroGradient: 'bg-gradient-to-r from-[#082f52] via-[#0f4c81] to-[#0b3a63]',
    heroBorder: 'border-[#0b3a63]',
    heroBadge: 'bg-white/20 text-white border-white/35',
    cardBg: 'bg-white',
    cardBorder: 'border-slate-200',
    cardHoverBorder: 'hover:border-[#0f4c81]',
    cardHoverShadow: 'hover:shadow-lg',
    filterBoxBg: 'bg-white',
    filterBoxBorder: 'border-slate-200',
    activeTabBg: 'bg-[#0f4c81]',
    activeTabText: 'text-white font-black',
    activeTabShadow: 'shadow-sm',
    inactiveTabBg: 'bg-slate-100 hover:bg-sky-50',
    inactiveTabText: 'text-slate-700',
    primaryBtn: 'bg-[#0f4c81] hover:bg-[#0b3a63] text-white font-bold',
    badgeBg: 'bg-sky-50 text-[#0b3a63] border-sky-200',
    footerBg: 'bg-[#0f4c81]',
    footerBorder: 'border-[#0b3a63]',
    accentColor: '#0f4c81'
  },
  'pedagogical': {
    id: 'pedagogical',
    name: 'Xanh Dương Dịu Mắt',
    shortName: 'Xanh Dương',
    icon: '🌊',
    description: 'Nền xanh dương dịu mắt, chữ trắng tương phản cao, bảo vệ thị lực khi dạy và học',
    pageBg: 'bg-gradient-to-br from-[#1B4C89] via-[#2560A6] to-[#1A457C]',
    topbarBg: 'bg-[#0E274D]',
    topbarText: 'text-blue-50',
    topbarBorder: 'border-sky-400/25',
    navbarBg: 'bg-[#113060]/95 backdrop-blur-md',
    navBorder: 'border-sky-400/30',
    textHeading: 'text-white',
    textBody: 'text-blue-50',
    textMuted: 'text-blue-100/85',
    heroGradient: 'bg-gradient-to-br from-[#164688] via-[#1E5BB0] to-[#2670D1]',
    heroBorder: 'border-sky-300/40',
    heroBadge: 'bg-sky-400/20 text-sky-100 border-sky-300/45',
    cardBg: 'bg-[#133B73]',
    cardBorder: 'border-sky-300/35',
    cardHoverBorder: 'hover:border-sky-300',
    cardHoverShadow: 'hover:shadow-xl hover:shadow-sky-400/20',
    filterBoxBg: 'bg-[#113468]',
    filterBoxBorder: 'border-sky-300/35',
    activeTabBg: 'bg-[#2563EB]',
    activeTabText: 'text-white font-black',
    activeTabShadow: 'shadow-md shadow-blue-500/40',
    inactiveTabBg: 'bg-[#164280] hover:bg-[#1E539D]',
    inactiveTabText: 'text-blue-50',
    primaryBtn: 'bg-gradient-to-r from-[#2563EB] via-[#1D4ED8] to-[#0284C7] hover:from-blue-500 hover:to-sky-400 text-white',
    badgeBg: 'bg-sky-400/20 text-sky-100 border-sky-300/40',
    footerBg: 'bg-[#0E274D]',
    footerBorder: 'border-sky-400/25',
    accentColor: '#38BDF8'
  },
  'dark-cyber': {
    id: 'dark-cyber',
    name: 'Đêm AI Chuyên Nghiệp',
    shortName: 'Đêm AI',
    icon: '🌌',
    description: 'Chế độ tối công nghệ cao, tương phản sắc nét, làm việc ban đêm không mỏi mắt',
    pageBg: 'bg-[#070B14]',
    topbarBg: 'bg-[#030712]',
    topbarText: 'text-slate-300',
    topbarBorder: 'border-slate-800',
    navbarBg: 'bg-[#0B1222]/95 backdrop-blur-md',
    navBorder: 'border-slate-800',
    textHeading: 'text-white',
    textBody: 'text-slate-300',
    textMuted: 'text-slate-400',
    heroGradient: 'bg-gradient-to-br from-[#0B1120] via-[#101D38] to-[#15274E]',
    heroBorder: 'border-cyan-500/30',
    heroBadge: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/30',
    cardBg: 'bg-[#0F172A]',
    cardBorder: 'border-slate-800',
    cardHoverBorder: 'hover:border-cyan-400/80',
    cardHoverShadow: 'hover:shadow-xl hover:shadow-cyan-500/15',
    filterBoxBg: 'bg-[#0B1222]',
    filterBoxBorder: 'border-slate-800',
    activeTabBg: 'bg-cyan-500',
    activeTabText: 'text-slate-950 font-black',
    activeTabShadow: 'shadow-md shadow-cyan-500/30',
    inactiveTabBg: 'bg-slate-800/80 hover:bg-slate-700',
    inactiveTabText: 'text-slate-300',
    primaryBtn: 'bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-bold',
    badgeBg: 'bg-cyan-950/70 text-cyan-300 border-cyan-800/60',
    footerBg: 'bg-[#030611]',
    footerBorder: 'border-slate-800/80',
    accentColor: '#06B6D4'
  },
  'emerald-sage': {
    id: 'emerald-sage',
    name: 'Xanh Tri Thức Học Đường',
    shortName: 'Tri Thức',
    icon: '🌿',
    description: 'Tông Xanh Ngọc Lục Bảo tươi mát, khơi gợi cảm hứng giáo dục đổi mới',
    pageBg: 'bg-[#F1F7F4]',
    topbarBg: 'bg-[#052C20]',
    topbarText: 'text-sky-100',
    topbarBorder: 'border-sky-900/40',
    navbarBg: 'bg-white/95 backdrop-blur-md',
    navBorder: 'border-sky-100',
    textHeading: 'text-slate-900',
    textBody: 'text-slate-700',
    textMuted: 'text-slate-500',
    heroGradient: 'bg-gradient-to-br from-[#064E3B] via-[#047857] to-[#0D9488]',
    heroBorder: 'border-sky-600/40',
    heroBadge: 'bg-sky-400/20 text-sky-200 border-sky-400/30',
    cardBg: 'bg-white',
    cardBorder: 'border-sky-100/90',
    cardHoverBorder: 'hover:border-sky-400',
    cardHoverShadow: 'hover:shadow-xl hover:shadow-sky-600/10',
    filterBoxBg: 'bg-white',
    filterBoxBorder: 'border-sky-100/90',
    activeTabBg: 'bg-sky-600',
    activeTabText: 'text-white',
    activeTabShadow: 'shadow-md shadow-sky-600/30',
    inactiveTabBg: 'bg-sky-50/70 hover:bg-sky-100/80',
    inactiveTabText: 'text-sky-900',
    primaryBtn: 'bg-gradient-to-r from-sky-700 via-teal-700 to-sky-600 hover:from-sky-800 hover:to-teal-600 text-white font-bold',
    badgeBg: 'bg-sky-50 text-sky-800 border-sky-200/60',
    footerBg: 'bg-[#04241A]',
    footerBorder: 'border-sky-900/50',
    accentColor: '#10B981'
  },
  'royal-purple': {
    id: 'royal-purple',
    name: 'Tím Sáng Tạo Số',
    shortName: 'Sáng Tạo',
    icon: '🔮',
    description: 'Tông Tím Hoàng Gia hiện đại, đậm chất công nghệ giáo dục kỷ nguyên số',
    pageBg: 'bg-[#F8F5FC]',
    topbarBg: 'bg-[#1C0B3B]',
    topbarText: 'text-purple-100',
    topbarBorder: 'border-purple-900/40',
    navbarBg: 'bg-white/95 backdrop-blur-md',
    navBorder: 'border-purple-100',
    textHeading: 'text-slate-900',
    textBody: 'text-slate-700',
    textMuted: 'text-slate-500',
    heroGradient: 'bg-gradient-to-br from-[#2E1065] via-[#4C1D95] to-[#6D28D9]',
    heroBorder: 'border-purple-600/40',
    heroBadge: 'bg-purple-400/20 text-purple-200 border-purple-400/30',
    cardBg: 'bg-white',
    cardBorder: 'border-purple-100/90',
    cardHoverBorder: 'hover:border-purple-400',
    cardHoverShadow: 'hover:shadow-xl hover:shadow-purple-600/10',
    filterBoxBg: 'bg-white',
    filterBoxBorder: 'border-purple-100/90',
    activeTabBg: 'bg-purple-600',
    activeTabText: 'text-white',
    activeTabShadow: 'shadow-md shadow-purple-600/30',
    inactiveTabBg: 'bg-purple-50/70 hover:bg-purple-100/80',
    inactiveTabText: 'text-purple-900',
    primaryBtn: 'bg-gradient-to-r from-[#3B0764] via-[#581C87] to-[#7E22CE] hover:from-[#2e054f] hover:to-purple-700 text-white font-bold',
    badgeBg: 'bg-purple-50 text-purple-800 border-purple-200/60',
    footerBg: 'bg-[#14062E]',
    footerBorder: 'border-purple-900/50',
    accentColor: '#8B5CF6'
  }
};

const QUICK_SUBJECT_CHIPS = [
  { label: 'Tất cả môn', query: '' },
  { label: 'Tiếng Anh', query: 'tiếng anh' },
  { label: 'Toán học', query: 'toán' },
  { label: 'Ngữ văn', query: 'văn' },
  { label: 'KHTN & Lý Hóa', query: 'khoa học tự nhiên' },
  { label: 'Lịch sử', query: 'lịch sử' },
  { label: 'Địa lí', query: 'địa lí' },
  { label: 'Tin học', query: 'tin học' },
  { label: 'GDCD & CN', query: 'công dân' },
  { label: 'Cấp THCS (CV 7991)', query: '7991' },
  { label: 'Cấp THPT (2025+)', query: 'thpt' },
  { label: 'Kế hoạch 5512', query: '5512' },
  { label: 'Chuẩn NĐ 30', query: 'nghị định 30' }
];

export default function App() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Kiểm tra đường dẫn URL hoặc hash có thuộc Cổng Học Sinh hay không
  const isTeacherRoute = () => {
    const rawPath = window.location.pathname.toLowerCase().replace(/\/+$/, '');
    const rawHash = window.location.hash.toLowerCase();
    return (
      rawPath === '/giaovien' ||
      rawPath === '/giao-vien' ||
      rawPath === '/gv' ||
      rawPath === '/teachers' ||
      rawPath === '/apps' ||
      rawHash === '#giaovien' ||
      rawHash === '#giao-vien' ||
      rawHash === '#gv' ||
      rawHash === '#teachers' ||
      rawHash === '#apps' ||
      // Liên kết mở thẳng một phần mềm (dekiemtraso.com/#tao-de-toan…) thuộc khu Giáo viên
      (rawHash.length > 1 && !['#home', '#top'].includes(rawHash))
    );
  };

  const isHsgRoute = () => {
    const rawPath = window.location.pathname.toLowerCase().replace(/\/+$/, '');
    const rawHash = window.location.hash.toLowerCase();
    const tabParam = new URLSearchParams(window.location.search).get('tab');
    return (
      rawPath === '/hsg' ||
      rawPath === '/on-thi-hsg' ||
      rawHash === '#hsg' ||
      rawHash === '#on-thi-hsg' ||
      tabParam === 'hsg'
    );
  };

  const isStudentRoute = () => {
    const rawPath = window.location.pathname.toLowerCase().replace(/\/+$/, '');
    const rawHash = window.location.hash.toLowerCase();
    return (
      isHsgRoute() ||
      rawPath === '/hocsinh' ||
      rawPath === '/hoc-sinh' ||
      rawPath === '/students' ||
      rawPath === '/tuvung' ||
      rawPath === '/tu-vung' ||
      rawPath === '/kiemtra' ||
      rawPath === '/kiem-tra' ||
      rawHash === '#hocsinh' ||
      rawHash === '#hoc-sinh' ||
      rawHash === '#students' ||
      rawHash === '#tuvung' ||
      rawHash === '#tu-vung' ||
      rawHash === '#kiemtra' ||
      rawHash === '#kiem-tra' ||
      rawHash === '#exam' ||
      rawHash === '#eng12_vocab' ||
      rawHash === '#teams' ||
      rawHash === '#to-thi-dua'
    );
  };

  const isQuiz15mRoute = () => {
    const rawPath = window.location.pathname.toLowerCase().replace(/\/+$/, '');
    const rawHash = window.location.hash.toLowerCase().replace(/_/g, '-');
    return (
      rawPath === '/15phut' ||
      rawPath === '/kiemtra15phut' ||
      rawPath === '/de-15p' ||
      rawPath === '/de15p' ||
      rawHash === '#15phut' ||
      rawHash === '#de-15p' ||
      rawHash === '#de-15-phut' ||
      rawHash === '#kiem-tra-15-phut' ||
      rawHash === '#kho-de-15p-tienganh' ||
      rawHash === '#15p-tienganh'
    );
  };

  const isAdminRoute = () => {
    const rawPath = window.location.pathname.toLowerCase().replace(/\/+$/, '');
    const rawHash = window.location.hash.toLowerCase();
    return rawPath === '/admin' || rawHash === '#admin' || rawHash === '#quan-tri';
  };

  // Quản lý Phân Hệ Của Website dekiemtraso.com: Cổng Tổng Quan & Kho Giáo Viên | Quản Trị Admin | Góc Học Sinh | Kho Đề 15 Phút
  const [mainViewTab, setMainViewTab] = useState<MainViewTab>(() => {
    if (isAdminRoute()) return 'admin';
    if (isQuiz15mRoute()) return 'quiz15m';
    if (isStudentRoute()) return 'students';
    if (isTeacherRoute()) return 'teachers';
    // Mặc định khi vào dekiemtraso.com: giao diện Học sinh trước, Giáo viên ở tab bên cạnh (thầy yêu cầu 23/12/2026)
    return 'students';
  });
  const [requestedStudentTab, setRequestedStudentTab] = useState<string | undefined>(() =>
    isHsgRoute() ? 'hsg' : undefined
  );
  const [requestedStudentTabSeq, setRequestedStudentTabSeq] = useState<number>(0);

  // State tìm kiếm & lọc danh mục đồng bộ giữa Header Search, Thanh Tab Xanh & TeacherCatalog
  const [catalogSearch, setCatalogSearch] = useState<string>('');
  const [catalogCategory, setCatalogCategory] = useState<string>('ALL');
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const [authModalTab, setAuthModalTab] = useState<AuthHubTab>('teacher');
  const [openNavDropdown, setOpenNavDropdown] = useState<string | null>(null);
  const [showBackToTop, setShowBackToTop] = useState<boolean>(false);

  const openAuthModal = (tab: AuthHubTab = 'teacher') => {
    setAuthModalTab(tab);
    setShowAuthModal(true);
  };

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 280);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const goTo = (tab: MainViewTab, path: string) => {
    setMainViewTab(tab);
    if (tab === 'teachers') {
      setCatalogCategory('ALL');
      setCatalogSearch('');
    }
    window.history.pushState(null, '', path);
    window.scrollTo({ top: 0 });
  };

  const openHsgPortal = () => {
    setMainViewTab('students');
    setRequestedStudentTab('hsg');
    setRequestedStudentTabSeq(prev => prev + 1);
    window.history.pushState(null, '', '/hocsinh?tab=hsg');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openQuiz15mPortal = () => {
    setMainViewTab('quiz15m');
    if (window.location.pathname !== '/15phut' || window.location.hash) {
      window.history.pushState(null, '', '/15phut');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Tự động lắng nghe thay đổi URL (pathname, hash, popstate) và chuẩn hóa về link ngắn: dekiemtraso.com/hocsinh, /giaovien, /admin, /15phut
  useEffect(() => {
    const syncCurrentRoute = () => {
      if (isAdminRoute()) {
        setMainViewTab('admin');
      } else if (isQuiz15mRoute()) {
        setMainViewTab('quiz15m');
      } else if (isStudentRoute()) {
        const wantHsg = isHsgRoute();
        setMainViewTab('students');
        if (wantHsg) {
          setRequestedStudentTab('hsg');
          setRequestedStudentTabSeq(prev => prev + 1);
          // Giữ &bai=... để link giao bài HSG mở đúng đề
          const hsgQuery = new URLSearchParams(window.location.search);
          if (window.location.pathname !== '/hocsinh' || hsgQuery.get('tab') !== 'hsg' || window.location.hash) {
            hsgQuery.set('tab', 'hsg');
            window.history.replaceState(null, '', '/hocsinh?' + hsgQuery.toString());
          }
        } else if (window.location.pathname !== '/hocsinh' || window.location.hash) {
          window.history.replaceState(null, '', '/hocsinh');
        }
      } else if (isTeacherRoute()) {
        setMainViewTab('teachers');
      } else {
        setMainViewTab('students');
      }
    };

    syncCurrentRoute();

    window.addEventListener('hashchange', syncCurrentRoute);
    window.addEventListener('popstate', syncCurrentRoute);
    return () => {
      window.removeEventListener('hashchange', syncCurrentRoute);
      window.removeEventListener('popstate', syncCurrentRoute);
    };
  }, []);

  // Cố định 1 giao diện Xanh Rừng (#0f4c81) & Nền Trắng Sạch mặc định duy nhất
  const themeMode: ThemeMode = 'pharmacy-green';

  const [appViewMode, setAppViewMode] = useState<ViewMode>(() => {
    const saved = localStorage.getItem('gvai_app_view_mode_v2');
    if (saved === 'grid' || saved === 'compact') {
      return saved;
    }
    return 'grid';
  });

  const detectSmartDeviceMode = (): 'desktop' | 'mobile' => {
    if (typeof window === 'undefined') return 'desktop';
    const width = window.innerWidth;
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    const isMobileUA = /Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
    if (width < 768) return 'mobile';
    if (isMobileUA && width < 900) return 'mobile';
    return 'desktop';
  };

  const [devicePreference, setDevicePreference] = useState<'auto' | 'desktop' | 'mobile'>(() => {
    const saved = localStorage.getItem('gvai_device_preference_v2');
    if (saved === 'auto' || saved === 'desktop' || saved === 'mobile') {
      return saved;
    }
    return 'auto';
  });

  const [deviceLayoutMode, setDeviceLayoutMode] = useState<'desktop' | 'mobile'>(() => {
    const savedPref = localStorage.getItem('gvai_device_preference_v2');
    if (savedPref === 'desktop' || savedPref === 'mobile') return savedPref;
    return detectSmartDeviceMode();
  });

  useEffect(() => {
    const syncDeviceMode = () => {
      if (devicePreference === 'auto') {
        setDeviceLayoutMode(detectSmartDeviceMode());
      } else {
        setDeviceLayoutMode(devicePreference);
      }
    };
    syncDeviceMode();
    window.addEventListener('resize', syncDeviceMode);
    window.addEventListener('orientationchange', syncDeviceMode);
    return () => {
      window.removeEventListener('resize', syncDeviceMode);
      window.removeEventListener('orientationchange', syncDeviceMode);
    };
  }, [devicePreference]);

  const changeDeviceLayoutMode = (mode: 'desktop' | 'mobile' | 'auto') => {
    setDevicePreference(mode);
    localStorage.setItem('gvai_device_preference_v2', mode);
    if (mode === 'auto') {
      const detected = detectSmartDeviceMode();
      setDeviceLayoutMode(detected);
      setThemeToast(
        detected === 'mobile'
          ? '🤖 Tự động nhận diện: 📱 Điện thoại'
          : '🤖 Tự động nhận diện: 🖥️ Máy tính'
      );
    } else {
      setDeviceLayoutMode(mode);
      setThemeToast(
        mode === 'mobile'
          ? '📱 Đã chuyển sang Giao Diện Điện Thoại'
          : '🖥️ Đã chuyển sang Giao Diện Máy Tính'
      );
    }
    setTimeout(() => setThemeToast(null), 2800);
  };

  const [themeToast, setThemeToast] = useState<string | null>(null);

  const changeViewMode = (mode: ViewMode) => {
    setAppViewMode(mode);
    localStorage.setItem('gvai_app_view_mode_v2', mode);
    const names: Record<ViewMode, string> = {
      'grid': '🎴 Dạng Thẻ Lưới Trực Quan',
      'compact': '📋 Dạng Bảng Danh Mục Chi Tiết'
    };
    setThemeToast(`Đã chuyển bố cục: ${names[mode]}`);
    setTimeout(() => setThemeToast(null), 2500);
  };

  const t = THEMES[themeMode];
  const [showSKKNModal, setShowSKKNModal] = useState(false);
  const [showListeningModal, setShowListeningModal] = useState(false);
  const [showNLSAIModal, setShowNLSAIModal] = useState(false);
  const [showTaoDeModal, setShowTaoDeModal] = useState(false);
  const [showTaoDeTieuHocModal, setShowTaoDeTieuHocModal] = useState(false);
  const [showTaoDeTiengVietTieuHocModal, setShowTaoDeTiengVietTieuHocModal] = useState(false);
  const [showTaoDeTHPTModal, setShowTaoDeTHPTModal] = useState(false);
  const [showTaoDeToanTHPTModal, setShowTaoDeToanTHPTModal] = useState(false);
  const [showTaoDeTHPTSubjectModal, setShowTaoDeTHPTSubjectModal] = useState(false);
  const [thptSelectedSubject, setThptSelectedSubject] = useState<string>('TOAN');
  const [showSinhDeBienTheModal, setShowSinhDeBienTheModal] = useState(false);
  const [showScreenRecordModal, setShowScreenRecordModal] = useState(false);
  const [showCleanerModal, setShowCleanerModal] = useState(false);
  const [showChuanHoaVBModal, setShowChuanHoaVBModal] = useState(false);
  const [showTachGopPDFModal, setShowTachGopPDFModal] = useState(false);
  const [showTaoDeTHCS8MonModal, setShowTaoDeTHCS8MonModal] = useState(false);
  const [showTaoDeLichSuTHCSModal, setShowTaoDeLichSuTHCSModal] = useState(false);
  const [showMathStudioModal, setShowMathStudioModal] = useState(false);
  const [showTaoDe15PhutModal, setShowTaoDe15PhutModal] = useState(false);
  const [thcs8MonSelectedSubject, setThcs8MonSelectedSubject] = useState<string>('TOAN');
  const [showAdminDashboard, setShowAdminDashboard] = useState(false);
  const [showTrialModal, setShowTrialModal] = useState(false);
  const [isCurrentBlocked, setIsCurrentBlocked] = useState(false);

  // Quản lý trạng thái Khóa Web (Nâng cấp hệ thống)
  const [isMaintenanceLocked, setIsMaintenanceLocked] = useState<boolean>(() => systemMaintenanceService.isMaintenanceLocked());
  const [isAdminSession, setIsAdminSession] = useState<boolean>(() => systemMaintenanceService.isAdminSession());
  useEffect(() => {
    const mid = activityTrackingService.getOrCreateMachineId();
    const isAdmin = ADMIN_WHITELIST_MACHINES.includes(mid) || mid === 'GV-0DAD-F76C' || mid.includes('DVT');

    if (isAdmin) {
      localStorage.removeItem('gvai_blocked_machines');
      localStorage.removeItem('gvai_blocked_list');
      activityTrackingService.unblockMachine(mid);
      setIsCurrentBlocked(false);
    } else {
      localStorage.removeItem('gvai_unlimited_machine');
      // Dọn dẹp các master key rò rỉ nếu từng vô tình lưu
      if (localStorage.getItem('gvai_taode_active_key')?.includes('DVT-ENG-LIFETIME-MASTER')) {
        localStorage.removeItem('gvai_taode_active_key');
      }
      if (localStorage.getItem('gvai_nls_active_key')?.includes('DVT-NLS-LIFETIME-MASTER')) {
        localStorage.removeItem('gvai_nls_active_key');
      }
      if (localStorage.getItem('gvai_bienthe_active_key')?.includes('DVT-BIENTHE-LIFETIME-MASTER')) {
        localStorage.removeItem('gvai_bienthe_active_key');
      }
      if (localStorage.getItem('gvai_cleaner_active_key')?.includes('DVT-CLEANER-LIFETIME-MASTER')) {
        localStorage.removeItem('gvai_cleaner_active_key');
      }
      if (localStorage.getItem('gvai_mathstudio_active_key')?.includes('DVT-MATH-LIFETIME-MASTER')) {
        localStorage.removeItem('gvai_mathstudio_active_key');
      }
      setIsCurrentBlocked(false);
    }
  }, []);

  // Lắng nghe sự kiện Khóa Web và thay đổi quyền Admin
  useEffect(() => {
    const handleMaintenanceChange = (e: any) => {
      if (e?.detail?.locked !== undefined) {
        setIsMaintenanceLocked(e.detail.locked);
      } else {
        setIsMaintenanceLocked(systemMaintenanceService.isMaintenanceLocked());
      }
    };

    const handleAdminAuthChange = (e: any) => {
      if (e?.detail?.isAuthenticated !== undefined) {
        setIsAdminSession(e.detail.isAuthenticated);
      } else {
        setIsAdminSession(systemMaintenanceService.isAdminSession());
      }
    };

    window.addEventListener('gvai_maintenance_status_changed', handleMaintenanceChange);
    window.addEventListener('gvai_admin_auth_changed', handleAdminAuthChange);

    // Đồng bộ kiểm tra trạng thái bảo trì Cloud
    systemMaintenanceService.checkCloudMaintenanceStatus().then(locked => {
      setIsMaintenanceLocked(locked);
    }).catch(() => {});

    return () => {
      window.removeEventListener('gvai_maintenance_status_changed', handleMaintenanceChange);
      window.removeEventListener('gvai_admin_auth_changed', handleAdminAuthChange);
    };
  }, []);

  const [imgError, setImgError] = useState(false);
  const [appImgErrors, setAppImgErrors] = useState<Record<string, boolean>>({});

  const closeAllModals = () => {
    setShowSKKNModal(false);
    setShowListeningModal(false);
    setShowNLSAIModal(false);
    setShowTaoDeModal(false);
    setShowTaoDeTieuHocModal(false);
    setShowTaoDeTiengVietTieuHocModal(false);
    setShowTaoDeTHPTModal(false);
    setShowTaoDeToanTHPTModal(false);
    setShowTaoDeTHPTSubjectModal(false);
    setShowSinhDeBienTheModal(false);
    setShowScreenRecordModal(false);
    setShowCleanerModal(false);
    setShowChuanHoaVBModal(false);
    setShowTachGopPDFModal(false);
    setShowTaoDeTHCS8MonModal(false);
    setShowTaoDeLichSuTHCSModal(false);
    setShowMathStudioModal(false);
    setShowTaoDe15PhutModal(false);
    setShowAdminDashboard(false);
    webSecurityGuard.setActiveApp('home', 'Cổng Thông Tin Giáo Viên AI Toàn Năng');
    if (window.location.hash && window.location.hash !== '#') {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
  };

  // Lắng nghe phím Escape (Esc) trên toàn trang để đóng modal ngay lập tức
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Esc') {
        closeAllModals();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Lắng nghe URL hash để mở modal tương ứng khi người dùng truy cập link trực tiếp
  useEffect(() => {
    activityTrackingService.trackAppVisit('home', 'Trang Chủ Giáo Viên AI Toàn Năng');
    const handleHash = () => {
      const rawHash = window.location.hash;
      const hash = rawHash.replace(/_/g, '-');
      if (hash === '#admin' || hash === '#quan-tri') {
        setMainViewTab('admin');
        return;
      }
      if (hash === '#hsg' || hash === '#on-thi-hsg') {
        openHsgPortal();
        return;
      }
      if (hash === '#hoc-sinh' || hash === '#students' || hash === '#hocsinh' || hash === '#tuvung' || hash === '#tu-vung') {
        setMainViewTab('students');
        window.history.replaceState(null, '', '/hocsinh');
        return;
      }
      if (hash === '#giao-vien' || hash === '#apps') {
        setMainViewTab('teachers');
        return;
      }
      if (hash === '#dung-thu' || hash === '#trial') {
        setShowTrialModal(true);
        webSecurityGuard.setActiveApp('trial', 'Đăng Ký Trải Nghiệm Giáo Viên AI');
        return;
      }
      if (hash === '#tao-de-tieng-anh') {
        setShowTaoDeModal(true);
        webSecurityGuard.setActiveApp('tao-de-tieng-anh-thcs', 'Tạo Đề Tiếng Anh THCS (CV 7991)');
      }
      else if (hash === '#taode-tienganh-tieuhoc' || hash === '#tao-de-tieng-anh-tieu-hoc') {
        setShowTaoDeTieuHocModal(true);
        webSecurityGuard.setActiveApp('tao-de-tieng-anh-tieu-hoc', 'Tạo Đề Tiếng Anh Tiểu Học (TT 27)');
      }
      else if (hash === '#taode-tiengviet-tieuhoc' || hash === '#tao-de-tieng-viet-tieu-hoc') {
        setShowTaoDeTiengVietTieuHocModal(true);
        webSecurityGuard.setActiveApp('tao-de-tieng-viet-tieu-hoc', 'Tạo Đề Tiếng Việt Tiểu Học (TT 27)');
      }
      else if (hash === '#tao-de-tieng-anh-thpt') {
        setShowTaoDeTHPTModal(true);
        webSecurityGuard.setActiveApp('tao-de-tieng-anh-thpt', 'Tạo Đề Tiếng Anh THPT (Lớp 10, 11, 12)');
      }
      else if (hash === '#tao-de-toan-thpt') {
        setShowTaoDeToanTHPTModal(true);
        webSecurityGuard.setActiveApp('tao-de-toan-thpt', 'Tạo Đề Toán THPT (QĐ 764/BGDĐT)');
      }
      else if (hash === '#tao-de-van-thpt' || hash === '#tao-de-nguvan-thpt') {
        setThptSelectedSubject('NGUVAN');
        setShowTaoDeTHPTSubjectModal(true);
        webSecurityGuard.setActiveApp('tao-de-van-thpt', 'Tạo Đề Ngữ Văn THPT (2025+)');
      }
      else if (hash === '#tao-de-vatli-thpt' || hash === '#tao-de-vat-li-thpt' || hash === '#tao-de-ly-thpt') {
        setThptSelectedSubject('VATLI');
        setShowTaoDeTHPTSubjectModal(true);
        webSecurityGuard.setActiveApp('tao-de-vatli-thpt', 'Tạo Đề Vật Lí THPT (2025+)');
      }
      else if (hash === '#tao-de-hoahoc-thpt' || hash === '#tao-de-hoa-hoc-thpt' || hash === '#tao-de-hoa-thpt') {
        setThptSelectedSubject('HOAHOC');
        setShowTaoDeTHPTSubjectModal(true);
        webSecurityGuard.setActiveApp('tao-de-hoahoc-thpt', 'Tạo Đề Hóa Học THPT (2025+)');
      }
      else if (hash === '#tao-de-sinhhoc-thpt' || hash === '#tao-de-sinh-hoc-thpt' || hash === '#tao-de-sinh-thpt') {
        setThptSelectedSubject('SINHHOC');
        setShowTaoDeTHPTSubjectModal(true);
        webSecurityGuard.setActiveApp('tao-de-sinhhoc-thpt', 'Tạo Đề Sinh Học THPT (2025+)');
      }
      else if (hash === '#tao-de-tin-thpt' || hash === '#tao-de-tinhoc-thpt') {
        setThptSelectedSubject('TINHOC');
        setShowTaoDeTHPTSubjectModal(true);
        webSecurityGuard.setActiveApp('tao-de-tin-thpt', 'Tạo Đề Tin Học THPT (2025+)');
      }
      else if (hash === '#tao-de-lichsu-thpt' || hash === '#tao-de-lich-su-thpt' || hash === '#tao-de-su-thpt') {
        setThptSelectedSubject('LICHSU');
        setShowTaoDeTHPTSubjectModal(true);
        webSecurityGuard.setActiveApp('tao-de-lichsu-thpt', 'Tạo Đề Lịch Sử THPT (2025+)');
      }
      else if (hash === '#tao-de-diali-thpt' || hash === '#tao-de-dia-li-thpt' || hash === '#tao-de-dia-thpt') {
        setThptSelectedSubject('DIALI');
        setShowTaoDeTHPTSubjectModal(true);
        webSecurityGuard.setActiveApp('tao-de-diali-thpt', 'Tạo Đề Địa Lí THPT (2025+)');
      }
      else if (hash === '#tao-de-gdktpl-thpt' || hash === '#tao-de-gdkt-pl-thpt' || hash === '#tao-de-kinhte-phapluat-thpt') {
        setThptSelectedSubject('GDKTPL');
        setShowTaoDeTHPTSubjectModal(true);
        webSecurityGuard.setActiveApp('tao-de-gdktpl-thpt', 'Tạo Đề GDKT & PL THPT (2025+)');
      }
      else if (hash === '#tao-de-cn-thpt' || hash === '#tao-de-congnghe-thpt' || hash === '#tao-de-cong-nghe-thpt') {
        setThptSelectedSubject('CONGNGHE');
        setShowTaoDeTHPTSubjectModal(true);
        webSecurityGuard.setActiveApp('tao-de-cn-thpt', 'Tạo Đề Công Nghệ THPT (2025+)');
      }
      else if (hash === '#tao-de-gddp' || hash === '#tao-de-gddp-thcs') {
        setThcs8MonSelectedSubject('GDDP');
        setShowTaoDeTHCS8MonModal(true);
        webSecurityGuard.setActiveApp('tao-de-gddp-thcs', 'Tạo Đề Giáo Dục Địa Phương THCS (CV 7991)');
      }
      else if (hash === '#tao-de-hdtn' || hash === '#tao-de-hdtn-thcs') {
        setThcs8MonSelectedSubject('HDTN');
        setShowTaoDeTHCS8MonModal(true);
        webSecurityGuard.setActiveApp('tao-de-hdtn-thcs', 'Tạo Đề Hoạt Động Trải Nghiệm THCS (CV 7991)');
      }
      else if (hash === '#tao-de-toan' || hash === '#tao-de-toan-thcs') {
        setThcs8MonSelectedSubject('TOAN');
        setShowTaoDeTHCS8MonModal(true);
        webSecurityGuard.setActiveApp('tao-de-toan-thcs', 'Tạo Đề Toán THCS (CV 7991)');
      }
      else if (hash === '#tao-de-van' || hash === '#tao-de-van-thcs' || hash === '#tao-de-nguvan-thcs') {
        setThcs8MonSelectedSubject('VAN');
        setShowTaoDeTHCS8MonModal(true);
        webSecurityGuard.setActiveApp('tao-de-van-thcs', 'Tạo Đề Ngữ Văn THCS (CV 7991)');
      }
      else if (hash === '#tao-de-khtn' || hash === '#tao-de-khtn-thcs') {
        setThcs8MonSelectedSubject('KHTN');
        setShowTaoDeTHCS8MonModal(true);
        webSecurityGuard.setActiveApp('tao-de-khtn-thcs', 'Tạo Đề KHTN THCS (CV 7991)');
      }
      else if (hash === '#tao-de-sudia' || hash === '#tao-de-sudia-thcs' || hash === '#tao-de-su-dia-thcs') {
        setThcs8MonSelectedSubject('SUDIA');
        setShowTaoDeTHCS8MonModal(true);
        webSecurityGuard.setActiveApp('tao-de-sudia-thcs', 'Tạo Đề Lịch Sử - Địa Lí THCS');
      }
      else if (hash === '#tao-de-lichsu' || hash === '#tao-de-lich-su-thcs' || hash === '#tao-de-lichsu-thcs') {
        setShowTaoDeLichSuTHCSModal(true);
        webSecurityGuard.setActiveApp('tao-de-lichsu-thcs', 'Tạo Đề Lịch Sử THCS (CV 7991)');
      }
      else if (hash === '#tao-de-diali' || hash === '#tao-de-dia-li-thcs' || hash === '#tao-de-diali-thcs' || hash === '#tao-de-dia') {
        setThcs8MonSelectedSubject('DIALI');
        setShowTaoDeTHCS8MonModal(true);
        webSecurityGuard.setActiveApp('tao-de-dia-li-thcs', 'Tạo Đề Địa Lí THCS (CV 7991)');
      }
      else if (hash === '#tao-de-tin' || hash === '#tao-de-tin-thcs' || hash === '#tao-de-tinhoc-thcs') {
        setThcs8MonSelectedSubject('TIN');
        setShowTaoDeTHCS8MonModal(true);
        webSecurityGuard.setActiveApp('tao-de-tin-thcs', 'Tạo Đề Tin Học THCS');
      }
      else if (hash === '#tao-de-gdcd' || hash === '#tao-de-gdcd-thcs' || hash === '#tao-de-giao-duc-cong-dan-thcs') {
        setThcs8MonSelectedSubject('GDCD');
        setShowTaoDeTHCS8MonModal(true);
        webSecurityGuard.setActiveApp('tao-de-gdcd-thcs', 'Tạo Đề GDCD THCS');
      }
      else if (hash === '#tao-de-cn' || hash === '#tao-de-cn-thcs' || hash === '#tao-de-congnghe-thcs' || hash === '#tao-de-cong-nghe-thcs' || hash === '#tao-de-cong-nghe') {
        setThcs8MonSelectedSubject('CN');
        setShowTaoDeTHCS8MonModal(true);
        webSecurityGuard.setActiveApp('tao-de-cn-thcs', 'Tạo Đề Công Nghệ THCS');
      }
      else if (hash === '#sinh-de-bien-the') {
        setShowSinhDeBienTheModal(true);
        webSecurityGuard.setActiveApp('sinhdebienthe', 'Sinh Đề Biến Thể AI Pro');
      }
      else if (hash === '#screen-record') {
        setShowScreenRecordModal(true);
        webSecurityGuard.setActiveApp('screen-record-v2', 'Quay Màn Hình (Screen Record)');
      }
      else if (hash === '#cleaner-pro' || hash === '#cleaner') {
        setShowCleanerModal(true);
        webSecurityGuard.setActiveApp('dinhthanh-cleaner-pro', 'Dọn Rác Máy Tính Cleaner Pro');
      }
      else if (hash === '#chuan-hoa-vb' || hash === '#chuanhoavanban') {
        setShowChuanHoaVBModal(true);
        webSecurityGuard.setActiveApp('chuanhoavanbanvip', 'Chuẩn Hóa Văn Bản (NĐ 30)');
      }
      else if (hash === '#tach-gop-pdf' || hash === '#pdf-suite') {
        setShowTachGopPDFModal(true);
        webSecurityGuard.setActiveApp('TACH-GOP-PDF', 'Tách - Gộp PDF Suite');
      }
      else if (hash === '#tao-de-thcs-8mon' || hash === '#tao-de-8mon' || hash === '#thcs-8mon') {
        setShowTaoDeTHCS8MonModal(true);
        webSecurityGuard.setActiveApp('tao-de-thcs-8mon', 'Tạo Đề THCS 8 Môn (CV 7991)');
      }
      else if (hash === '#smart-listening') {
        setShowListeningModal(true);
        webSecurityGuard.setActiveApp('smart-listening-pro', 'Tạo Bài Nghe MP3 (Smart Listening)');
      }
      else if (hash === '#nls-ai') {
        setShowNLSAIModal(true);
        webSecurityGuard.setActiveApp('tichhop-nls-ai-thcs', 'Tích Hợp NLS - AI (Add-ins V3)');
      }
      else if (hash === '#mathstudio' || hash === '#congthucmathtype' || hash === '#mathpix') {
        setShowMathStudioModal(true);
        webSecurityGuard.setActiveApp('mathstudio-pro', 'Đinh Thành MathStudio 2026+ Pro');
      }
      else if (hash === '#tao-de-15p-tienganh') {
        setShowTaoDe15PhutModal(true);
        webSecurityGuard.setActiveApp('tao-de-15p-tienganh', 'Tạo Đề 15 Phút Tiếng Anh (Global Success)');
      }
      else if (hash === '#15phut' || hash === '#de-15p' || hash === '#de-15-phut' || hash === '#15p-tienganh' || hash === '#kiem-tra-15-phut' || hash === '#kho-de-15p-tienganh') {
        openQuiz15mPortal();
        webSecurityGuard.setActiveApp('kho-de-15p-tienganh-online', 'Kho Đề 15 Phút Tiếng Anh THCS (50 Mã/Khối)');
        return;
      }
      else if (hash === '#admin') {
        setShowAdminDashboard(true);
        webSecurityGuard.setActiveApp('admin', 'Bảng Điều Khiển Quản Trị Hệ Thống');
      }
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    window.addEventListener('popstate', handleHash);
    return () => {
      window.removeEventListener('hashchange', handleHash);
      window.removeEventListener('popstate', handleHash);
    };
  }, []);

  const [copyToast, setCopyToast] = useState<{ visible: boolean; url: string; title: string }>({
    visible: false,
    url: '',
    title: ''
  });

  const handleCopyShareLink = async (appUrl: string, appTitle: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const shareUrl = getAppShareUrl(appUrl);
    const ok = await copyToClipboard(shareUrl);
    if (ok) {
      setCopyToast({ visible: true, url: shareUrl, title: appTitle });
      setTimeout(() => {
        setCopyToast((prev) => ({ ...prev, visible: false }));
      }, 3500);
    }
  };

  // Hàm điều hướng mở modal từ Chat Box Trợ Lý AI
  const handleOpenAppFromChat = (appId: string, subjectKey?: string) => {
    if (appId === 'tao-de-gddp-thcs') {
      setThcs8MonSelectedSubject('GDDP');
      setShowTaoDeTHCS8MonModal(true);
      return;
    }
    if (appId === 'tao-de-hdtn-thcs') {
      setThcs8MonSelectedSubject('HDTN');
      setShowTaoDeTHCS8MonModal(true);
      return;
    }
    if (appId === 'tao-de-toan-thcs') {
      setThcs8MonSelectedSubject('TOAN');
      setShowTaoDeTHCS8MonModal(true);
    } else if (appId === 'tao-de-van-thcs') {
      setThcs8MonSelectedSubject('VAN');
      setShowTaoDeTHCS8MonModal(true);
    } else if (appId === 'tao-de-khtn-thcs') {
      setThcs8MonSelectedSubject('KHTN');
      setShowTaoDeTHCS8MonModal(true);
    } else if (appId === 'tao-de-sudia-thcs') {
      setThcs8MonSelectedSubject('SUDIA');
      setShowTaoDeTHCS8MonModal(true);
    } else if (appId === 'tao-de-thcs-8mon') {
      setThcs8MonSelectedSubject(subjectKey || 'TOAN');
      setShowTaoDeTHCS8MonModal(true);
    } else if (appId === 'tao-de-lichsu-thcs') {
      setShowTaoDeLichSuTHCSModal(true);
    } else if (appId === 'tao-de-tieng-anh') {
      setShowTaoDeModal(true);
    } else if (appId === 'tao-de-tieng-anh-thpt') {
      setShowTaoDeTHPTModal(true);
    } else if (appId === 'tao-de-toan-thpt') {
      setShowTaoDeToanTHPTModal(true);
    } else if (appId === 'tao-de-thpt-subject') {
      setThptSelectedSubject(subjectKey || 'TOAN');
      setShowTaoDeTHPTSubjectModal(true);
    } else if (appId === 'tich-hop-nls-ai') {
      setShowNLSAIModal(true);
    } else if (appId === 'text-to-speech') {
      setShowListeningModal(true);
    } else if (appId === 'math-studio') {
      setShowMathStudioModal(true);
    } else if (appId === 'cleaner') {
      setShowCleanerModal(true);
    } else if (appId === 'trial') {
      setShowTrialModal(true);
    } else {
      window.location.hash = '#' + appId;
    }
  };

  const handleAppClick = (app: AppCard, e: React.MouseEvent) => {
    webSecurityGuard.setActiveApp(app.id, app.title);
    if (app.id === 'bo-on-thi-hsg-tieng-anh-8-9' || app.url === '#hsg') {
      e.preventDefault();
      openHsgPortal();
      return;
    }
    if (app.id === 'kho-de-15p-tienganh-online' || app.url === '/15phut' || app.url === '#de-15-phut') {
      e.preventDefault();
      openQuiz15mPortal();
      return;
    }
    if (app.id === 'hoc-tu-vung-tieng-anh-6-12' || app.url === '/hocsinh' || app.url === '#hoc-sinh') {
      e.preventDefault();
      setMainViewTab('students');
      window.history.pushState(null, '', '/hocsinh');
      return;
    }
    if (app.url && app.url.startsWith('#')) {
      syncBrowserHash(app.url);
    }
    if (app.id === 'smart-listening-pro') {
      e.preventDefault();
      setShowListeningModal(true);
      return;
    }
    if (app.id === 'tichhop-nls-ai-thcs' || app.id === 'soangiaoannanglucso') {
      e.preventDefault();
      setShowNLSAIModal(true);
      return;
    }
    if (app.id === 'tao-de-tieng-anh-tieu-hoc' || app.url === '#taode-tienganh-tieuhoc') {
      e.preventDefault();
      setShowTaoDeTieuHocModal(true);
      return;
    }
    if (app.id === 'tao-de-tieng-viet-tieu-hoc' || app.url === '#taode-tiengviet-tieuhoc') {
      e.preventDefault();
      setShowTaoDeTiengVietTieuHocModal(true);
      return;
    }
    if (app.id === 'tao-de-tieng-anh-thcs' || app.url === '#tao-de-tieng-anh') {
      e.preventDefault();
      setShowTaoDeModal(true);
      return;
    }
    if (app.id === 'tao-de-tieng-anh-thpt' || app.url === '#tao-de-tieng-anh-thpt') {
      e.preventDefault();
      setShowTaoDeTHPTModal(true);
      return;
    }
    if (app.id === 'tao-de-toan-thpt' || app.url === '#tao-de-toan-thpt') {
      e.preventDefault();
      setShowTaoDeToanTHPTModal(true);
      return;
    }
    if (app.id === 'tao-de-van-thpt' || app.url === '#tao-de-van-thpt') {
      e.preventDefault();
      setThptSelectedSubject('NGUVAN');
      setShowTaoDeTHPTSubjectModal(true);
      return;
    }
    if (app.id === 'tao-de-vatli-thpt' || app.url === '#tao-de-vatli-thpt') {
      e.preventDefault();
      setThptSelectedSubject('VATLI');
      setShowTaoDeTHPTSubjectModal(true);
      return;
    }
    if (app.id === 'tao-de-hoahoc-thpt' || app.url === '#tao-de-hoahoc-thpt') {
      e.preventDefault();
      setThptSelectedSubject('HOAHOC');
      setShowTaoDeTHPTSubjectModal(true);
      return;
    }
    if (app.id === 'tao-de-sinhhoc-thpt' || app.url === '#tao-de-sinhhoc-thpt') {
      e.preventDefault();
      setThptSelectedSubject('SINHHOC');
      setShowTaoDeTHPTSubjectModal(true);
      return;
    }
    if (app.id === 'tao-de-tin-thpt' || app.url === '#tao-de-tin-thpt') {
      e.preventDefault();
      setThptSelectedSubject('TINHOC');
      setShowTaoDeTHPTSubjectModal(true);
      return;
    }
    if (app.id === 'tao-de-lichsu-thpt' || app.url === '#tao-de-lichsu-thpt') {
      e.preventDefault();
      setThptSelectedSubject('LICHSU');
      setShowTaoDeTHPTSubjectModal(true);
      return;
    }
    if (app.id === 'tao-de-diali-thpt' || app.url === '#tao-de-diali-thpt') {
      e.preventDefault();
      setThptSelectedSubject('DIALI');
      setShowTaoDeTHPTSubjectModal(true);
      return;
    }
    if (app.id === 'tao-de-gdktpl-thpt' || app.url === '#tao-de-gdktpl-thpt') {
      e.preventDefault();
      setThptSelectedSubject('GDKTPL');
      setShowTaoDeTHPTSubjectModal(true);
      return;
    }
    if (app.id === 'tao-de-cn-thpt' || app.url === '#tao-de-cn-thpt') {
      e.preventDefault();
      setThptSelectedSubject('CONGNGHE');
      setShowTaoDeTHPTSubjectModal(true);
      return;
    }
    if (app.id === 'sinhdebienthe' || app.url === '#sinh-de-bien-the') {
      e.preventDefault();
      setShowSinhDeBienTheModal(true);
      return;
    }
    if (app.id === 'screen-record-v2' || app.url === '#screen-record') {
      e.preventDefault();
      setShowScreenRecordModal(true);
      return;
    }
    if (app.id === 'dinhthanh-cleaner-pro' || app.url === '#cleaner-pro' || app.url === '#cleaner') {
      e.preventDefault();
      setShowCleanerModal(true);
      return;
    }
    if (app.id === 'chuanhoavanbanvip' || app.url === '#chuan-hoa-vb') {
      e.preventDefault();
      setShowChuanHoaVBModal(true);
      return;
    }
    if (app.id === 'TACH-GOP-PDF' || app.url === '#tach-gop-pdf') {
      e.preventDefault();
      setShowTachGopPDFModal(true);
      return;
    }
    if (app.id === 'mathstudio-pro' || app.id === 'congthutoan' || app.url === '#mathstudio') {
      e.preventDefault();
      setShowMathStudioModal(true);
      return;
    }
    if (app.id === 'tao-de-15p-tienganh' || app.url === '#tao-de-15p-tienganh') {
      e.preventDefault();
      setShowTaoDe15PhutModal(true);
      return;
    }
    if (app.id === 'tao-de-gddp-thcs' || app.url === '#tao-de-gddp-thcs' || app.url === '#tao-de-gddp') {
      e.preventDefault();
      setThcs8MonSelectedSubject('GDDP');
      setShowTaoDeTHCS8MonModal(true);
      return;
    }
    if (app.id === 'tao-de-hdtn-thcs' || app.url === '#tao-de-hdtn-thcs' || app.url === '#tao-de-hdtn') {
      e.preventDefault();
      setThcs8MonSelectedSubject('HDTN');
      setShowTaoDeTHCS8MonModal(true);
      return;
    }
    if (app.id === 'tao-de-toan-thcs' || app.url === '#tao-de-toan') {
      e.preventDefault();
      setThcs8MonSelectedSubject('TOAN');
      setShowTaoDeTHCS8MonModal(true);
      return;
    }
    if (app.id === 'tao-de-van-thcs' || app.url === '#tao-de-van') {
      e.preventDefault();
      setThcs8MonSelectedSubject('VAN');
      setShowTaoDeTHCS8MonModal(true);
      return;
    }
    if (app.id === 'tao-de-khtn-thcs' || app.url === '#tao-de-khtn') {
      e.preventDefault();
      setThcs8MonSelectedSubject('KHTN');
      setShowTaoDeTHCS8MonModal(true);
      return;
    }
    if (app.id === 'tao-de-sudia-thcs' || app.url === '#tao-de-sudia') {
      e.preventDefault();
      setThcs8MonSelectedSubject('SUDIA');
      setShowTaoDeTHCS8MonModal(true);
      return;
    }
    if (app.id === 'tao-de-lich-su-thcs' || app.id === 'tao-de-lichsu-thcs' || app.url === '#tao-de-lichsu-thcs' || app.url === '#tao-de-lichsu') {
      e.preventDefault();
      setShowTaoDeLichSuTHCSModal(true);
      return;
    }
    if (app.id === 'tao-de-dia-li-thcs' || app.id === 'tao-de-diali-thcs' || app.url === '#tao-de-dia-li-thcs' || app.url === '#tao-de-diali') {
      e.preventDefault();
      setThcs8MonSelectedSubject('DIALI');
      setShowTaoDeTHCS8MonModal(true);
      return;
    }
    if (app.id === 'tao-de-tin-thcs' || app.url === '#tao-de-tin') {
      e.preventDefault();
      setThcs8MonSelectedSubject('TIN');
      setShowTaoDeTHCS8MonModal(true);
      return;
    }
    if (app.id === 'tao-de-gdcd-thcs' || app.url === '#tao-de-gdcd') {
      e.preventDefault();
      setThcs8MonSelectedSubject('GDCD');
      setShowTaoDeTHCS8MonModal(true);
      return;
    }
    if (app.id === 'tao-de-cn-thcs' || app.url === '#tao-de-cn') {
      e.preventDefault();
      setThcs8MonSelectedSubject('CN');
      setShowTaoDeTHCS8MonModal(true);
      return;
    }
    if (app.id === 'trung-tam-tao-de-thcs-8mon' || app.url === '#tao-de-thcs-8mon') {
      e.preventDefault();
      setShowTaoDeTHCS8MonModal(true);
      return;
    }
    if (app.id === 'viet-skkn') {
      e.preventDefault();
      setShowSKKNModal(true);
      return;
    }
  };

  const handleAppImgError = (appId: string) => {
    setAppImgErrors((prev) => ({ ...prev, [appId]: true }));
  };

  // KHI WEB ĐANG KHÓA NÂNG CẤP VÀ NGƯỜI DÙNG KHÔNG PHẢI ADMIN:
  // Hiển thị toàn màn hình thông báo "Web đang nâng cấp, vui lòng ghé thăm sau!"
  if (isMaintenanceLocked && !isAdminSession) {
    return (
      <>
        <MaintenanceScreen 
          onAdminLoginSuccess={() => {
            setIsAdminSession(true);
          }} 
        />
        <AdminDashboard
          isOpen={showAdminDashboard}
          onClose={closeAllModals}
        />
      </>
    );
  }

  return (
    <div className={`min-h-screen ${mainViewTab === 'admin' ? `${t.pageBg} ${t.textBody}` : 'bg-[#eef4ff] text-slate-900'} ${mainViewTab === 'students' || mainViewTab === 'quiz15m' ? 'gon' : ''} flex flex-col font-sans transition-colors duration-300 relative`}>
      {/* BANNER NỔI BẬT DÀNH CHO ADMIN KHI WEB ĐANG KHÓA NÂNG CẤP */}
      {isMaintenanceLocked ? (
        <div className="bg-gradient-to-r from-red-600 via-rose-600 to-amber-600 text-white px-3 sm:px-6 py-2.5 text-xs sm:text-sm font-bold flex flex-wrap items-center justify-between gap-2 shadow-xl z-50 sticky top-0 border-b border-red-400/40">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping"></span>
            <span>⚠️ CHẾ ĐỘ BẢO TRÌ NÂNG CẤP ĐANG BẬT: Giáo viên chỉ xem được thông báo "Web đang nâng cấp, vui lòng ghé thăm sau!". Admin đang xem nội bộ.</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={async () => {
                if (window.confirm('Thầy có chắc chắn muốn MỞ KHÓA WEBSITE cho tất cả giáo viên toàn quốc ngay bây giờ?')) {
                  await systemMaintenanceService.setMaintenanceLock(false, 'Mở lại web bởi Thầy Thành từ banner');
                  setIsMaintenanceLocked(false);
                  alert('🎉 ĐÃ MỞ KHÓA WEBSITE THÀNH CÔNG!\n\nTất cả giáo viên trên toàn quốc hiện đã có thể truy cập và sử dụng bình thường.');
                }
              }}
              className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-black shadow-md transition cursor-pointer flex items-center gap-1.5"
            >
              <span>🔓 MỞ KHÓA WEB NGAY</span>
            </button>
            <button
              onClick={() => setShowAdminDashboard(true)}
              className="px-3 py-1.5 rounded-xl bg-black/40 hover:bg-black/60 text-white font-semibold transition flex items-center gap-1.5 cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5 text-amber-300" />
              <span>Bảng Admin</span>
            </button>
          </div>
        </div>
      ) : null}

      <SiteHeader
        area={mainViewTab === 'students' || mainViewTab === 'quiz15m' ? 'student' : mainViewTab === 'admin' ? 'admin' : 'teacher'}
        isAdmin={isAdminSession}
        onHome={() => goTo('students', '/')}
        onStudents={() => goTo('students', '/hocsinh')}
        onTeachers={() => goTo('teachers', '/giaovien')}
        onAdmin={() => goTo('admin', '/admin')}
        onLogin={() => openAuthModal('teacher')}
      />
      {isAdminSession && mainViewTab !== 'students' && (
        <MasterAdminBar
          currentTab={mainViewTab === 'quiz15m' ? 'students' : mainViewTab}
          onNavigateTab={(tab) => {
            setMainViewTab(tab);
            if (tab === 'admin') window.history.pushState(null, '', '/admin');
            else if (tab === 'students') window.history.pushState(null, '', '/hocsinh');
            else if (tab === 'teachers') window.history.pushState(null, '', '/giaovien');
            else window.history.pushState(null, '', '/');
          }}
          onAdminLogout={() => {
            systemMaintenanceService.logoutAdminSession();
            setIsAdminSession(false);
            setMainViewTab('students');
            window.history.pushState(null, '', '/');
          }}
        />
      )}

      <main className="flex-1">
        {/* 0. CỔNG CHÀO MỪNG DỰ PHÒNG NẾU CHỌN TRỰC TIẾP */}
        {mainViewTab === 'welcome' && (
          <WelcomeRoleGateway
            onSelectTeachers={() => {
              setMainViewTab('teachers');
              window.history.pushState(null, '', '/giaovien');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectStudents={() => {
              setMainViewTab('students');
              window.history.pushState(null, '', '/hocsinh');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectHsg={openHsgPortal}
            onOpenAdmin={() => {
              setMainViewTab('admin');
              window.history.pushState(null, '', '/admin');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {/* 1. TRANG CHỦ TỔNG QUAN & KHO ỨNG DỤNG GIÁO VIÊN (PHONG CÁCH HIỆN ĐẠI) */}
        {mainViewTab === 'teachers' && (
          <>
            <TeacherCatalog
              onOpenAppModal={(app) => {
                handleAppClick(app, { preventDefault: () => {} } as any);
              }}
              searchQuery={catalogSearch}
              onSearchQueryChange={setCatalogSearch}
              categoryFilter={catalogCategory}
              onCategoryFilterChange={setCatalogCategory}
              onOpenAuthModal={(tab) => openAuthModal(tab)}
              isAdmin={isAdminSession}
            />
          </>
        )}

        {/* 2. PHÂN HỆ QUẢN TRỊ ADMIN (THẦY THÀNH) */}
        {mainViewTab === 'admin' && (
          <AdminPortal 
            onBackToHome={() => {
              setMainViewTab('teachers');
              window.history.pushState(null, '', '/giaovien');
            }} 
            onSwitchToStudents={() => {
              setMainViewTab('students');
              window.history.pushState(null, '', '/hocsinh');
            }}
          />
        )}

        {/* 3. PHÂN HỆ DÀNH CHO HỌC SINH (TỪ VỰNG + KIỂM TRA ONLINE + TẢI ĐỀ) */}
        {mainViewTab === 'students' && (
          <StudentPortal 
            requestedTab={requestedStudentTab}
            requestedTabSeq={requestedStudentTabSeq}
            deviceLayoutMode={deviceLayoutMode}
            onChangeDeviceLayoutMode={changeDeviceLayoutMode}
            onOpenQuiz15m={openQuiz15mPortal}
            onSwitchToTeachers={() => {
              setMainViewTab('teachers');
              window.history.pushState(null, '', '/giaovien');
            }}
            onOpenAdminPortal={() => {
              setMainViewTab('admin');
              window.history.pushState(null, '', '/admin');
            }}
          />
        )}

        {/* 4. KHO ĐỀ KIỂM TRA 15 PHÚT TIẾNG ANH THCS (50 MÃ ĐỀ / KHỐI - LÀM ONLINE & TẢI WORD) */}
        {mainViewTab === 'quiz15m' && (
          <div className={`${deviceLayoutMode === 'mobile' ? 'max-w-[480px]' : 'max-w-6xl'} mx-auto px-4 py-6`}>
            <Quiz15PhutPortal
              onBackHome={() => {
                setMainViewTab('students');
                window.history.pushState(null, '', '/');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onOpenStudentPortal={() => {
                setMainViewTab('students');
                setRequestedStudentTab('quiz15m');
                setRequestedStudentTabSeq(prev => prev + 1);
                window.history.pushState(null, '', '/hocsinh?tab=15phut');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </div>
        )}

      </main>

      <SiteFooter
        student={mainViewTab === 'students' || mainViewTab === 'quiz15m'}
        onStudents={() => goTo('students', '/hocsinh')}
        onRegister={() => openAuthModal('teacher')}
        onLookup={() => openAuthModal('lookup')}
        onAdmin={() => goTo('admin', '/admin')}
      />

      {/* NÚT LÊN ĐẦU TRANG (BACK TO TOP MÀU ĐỎ #e53935 GIỐNG MẪU) */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-5 right-5 z-40 w-10 h-10 rounded-full bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 flex items-center justify-center transition cursor-pointer"
          aria-label="Lên đầu trang"
          title="Lên đầu trang"
        >
          <ChevronUp className="w-5 h-5 stroke-[2.5]" />
        </button>
      )}

      {/* THÔNG BÁO TOAST KHI CHUYỂN GIAO DIỆN HOẶC BỐ CỤC */}
      {themeToast && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full bg-slate-950/95 text-white text-xs font-bold shadow-2xl border border-slate-700/90 flex items-center gap-2 animate-bounce backdrop-blur-md">
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span>{themeToast}</span>
        </div>
      )}

      {/* SKKN MODAL IF NEEDED */}
      {showSKKNModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-6 shadow-2xl relative">
            <button
              onClick={() => setShowSKKNModal(false)}
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-blue-50 text-[#2563EB] mx-auto flex items-center justify-center">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-[#123A63]">Viết SKKN Tự Động</h3>
              <p className="text-slate-600 text-sm">
                Vui lòng liên hệ tác giả để được hướng dẫn sử dụng công cụ.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <a
                href={BRAND.zaloUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 rounded-xl bg-[#0D9488] hover:bg-teal-700 text-white font-bold text-sm flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                Liên hệ Zalo: {BRAND.phone}
              </a>
              <button
                onClick={() => setShowSKKNModal(false)}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ONLINE TTS & SMART LISTENING PRO MODAL (3 TABS) */}
      {showListeningModal && (
        <OnlineTTSModal
          isOpen={showListeningModal}
          onClose={closeAllModals}
        />
      )}

      {/* TÍCH HỢP NLS - AI THCS (ADD-INS V3) MODAL (3 TABS) */}
      {showNLSAIModal && (
        <NLSAIModal
          isOpen={showNLSAIModal}
          onClose={closeAllModals}
          onOpenAdmin={() => setShowAdminDashboard(true)}
        />
      )}

      {/* TẠO ĐỀ TIẾNG ANH TIỂU HỌC (GLOBAL SUCCESS - THÔNG TƯ 27) MODAL (3 TABS) */}
      {showTaoDeTieuHocModal && (
        <TaoDeTiengAnhTieuHocModal
          isOpen={showTaoDeTieuHocModal}
          onClose={closeAllModals}
          onOpenAdmin={() => setShowAdminDashboard(true)}
        />
      )}

      {/* TẠO ĐỀ TIẾNG VIỆT TIỂU HỌC (TT 27) MODAL (3 TABS) */}
      {showTaoDeTiengVietTieuHocModal && (
        <TaoDeTiengVietTieuHocModal
          isOpen={showTaoDeTiengVietTieuHocModal}
          onClose={closeAllModals}
          onOpenAdmin={() => setShowAdminDashboard(true)}
        />
      )}

      {/* TẠO ĐỀ KIỂM TRA TIẾNG ANH GLOBAL SUCCESS (CV 7991) MODAL (3 TABS) */}
      {showTaoDeModal && (
        <TaoDeTiengAnhModal
          isOpen={showTaoDeModal}
          onClose={closeAllModals}
          onOpenAdmin={() => setShowAdminDashboard(true)}
        />
      )}

      {/* TẠO ĐỀ KIỂM TRA TIẾNG ANH THPT (LỚP 10 - 11 - 12) MODAL (3 TABS) */}
      {showTaoDeTHPTModal && (
        <TaoDeTiengAnhTHPTModal
          isOpen={showTaoDeTHPTModal}
          onClose={closeAllModals}
          onOpenAdmin={() => setShowAdminDashboard(true)}
        />
      )}

      {/* TẠO ĐỀ KIỂM TRA TOÁN THPT (LỚP 10 - 11 - 12) MODAL (3 TABS) */}
      {showTaoDeToanTHPTModal && (
        <TaoDeToanTHPTModal
          isOpen={showTaoDeToanTHPTModal}
          onClose={closeAllModals}
          onOpenAdmin={() => setShowAdminDashboard(true)}
        />
      )}

      {/* HỆ THỐNG TẠO ĐỀ CÁC MÔN THPT (11 MÔN - ĐỊNH DẠNG MỚI 2025+) (3 TABS) */}
      {showTaoDeTHPTSubjectModal && (
        <TaoDeTHPTSubjectModal
          isOpen={showTaoDeTHPTSubjectModal}
          onClose={closeAllModals}
          initialSubject={thptSelectedSubject}
          onOpenAdmin={() => setShowAdminDashboard(true)}
        />
      )}

      {/* SINH 3 ĐỀ BIẾN THỂ VIP (V1) MODAL (3 TABS) */}
      {showSinhDeBienTheModal && (
        <SinhDeBienTheModal
          isOpen={showSinhDeBienTheModal}
          onClose={closeAllModals}
          onOpenAdmin={() => setShowAdminDashboard(true)}
        />
      )}

      {/* SCREEN RECORD PRO V2 (3 TABS) */}
      {showScreenRecordModal && (
        <ScreenRecordModal
          isOpen={showScreenRecordModal}
          onClose={closeAllModals}
          onOpenAdmin={() => setShowAdminDashboard(true)}
        />
      )}

      {/* ĐINH THÀNH CLEANER PRO v4.5 VIP (3 TABS) */}
      {showCleanerModal && (
        <CleanerModal
          isOpen={showCleanerModal}
          onClose={closeAllModals}
          onOpenAdmin={() => setShowAdminDashboard(true)}
        />
      )}

      {/* CHUẨN HÓA VĂN BẢN HÀNH CHÍNH AI (NGHỊ ĐỊNH 30/2020) (3 TABS) */}
      {showChuanHoaVBModal && (
        <ChuanHoaVBModal
          isOpen={showChuanHoaVBModal}
          onClose={closeAllModals}
          onOpenAdmin={() => setShowAdminDashboard(true)}
        />
      )}

      {/* PDF SUITE PRO (TÁCH - GỘP - LỌC TRANG TRẮNG AI) (3 TABS) */}
      {showTachGopPDFModal && (
        <TachGopPDFModal
          isOpen={showTachGopPDFModal}
          onClose={closeAllModals}
          onOpenAdmin={() => setShowAdminDashboard(true)}
        />
      )}

      {/* HỆ THỐNG PHẦN MỀM TẠO ĐỀ KIỂM TRA THCS (7 MÔN & 7 APP ĐỘC LẬP) */}
      {showTaoDeTHCS8MonModal && (
        <TaoDeTHCS8MonModal
          isOpen={showTaoDeTHCS8MonModal}
          onClose={closeAllModals}
          initialSubject={thcs8MonSelectedSubject}
          selectedSubject={thcs8MonSelectedSubject}
          onOpenAdmin={() => setShowAdminDashboard(true)}
          onSwitchToEnglish={() => setShowTaoDeModal(true)}
        />
      )}

      {/* PHẦN MỀM TẠO ĐỀ LỊCH SỬ THCS (CV 7991) - MÔN CHUYÊN BIỆT */}
      {showTaoDeLichSuTHCSModal && (
        <TaoDeLichSuTHCSModal
          isOpen={showTaoDeLichSuTHCSModal}
          onClose={closeAllModals}
          onOpenAdmin={() => setShowAdminDashboard(true)}
        />
      )}

      {/* ĐINH THÀNH MATHSTUDIO 2026+ (WORD & MATHPIX) */}
      {showMathStudioModal && (
        <MathStudioModal
          isOpen={showMathStudioModal}
          onClose={closeAllModals}
          onOpenAdmin={() => setShowAdminDashboard(true)}
        />
      )}

      {/* TẠO ĐỀ 15 PHÚT TIẾNG ANH (GLOBAL SUCCESS) - CHỈ DÀNH CHO ADMIN */}
      {showTaoDe15PhutModal && (
        <TaoDe15PhutModal
          isOpen={showTaoDe15PhutModal}
          onClose={closeAllModals}
          onOpenAdmin={() => setShowAdminDashboard(true)}
          onSwitchToStandardExam={() => {
            closeAllModals();
            setShowTaoDeModal(true);
          }}
        />
      )}

      {/* CLOUD ADMIN DASHBOARD 24/7 */}
      {showAdminDashboard && (
        <AdminDashboard
          isOpen={showAdminDashboard}
          onClose={closeAllModals}
        />
      )}

      {/* MODAL ĐĂNG KÝ DÙNG THỬ 5 LẦN */}
      {showTrialModal && (
        <TrialRegisterModal
          isOpen={showTrialModal}
          onClose={() => setShowTrialModal(false)}
        />
      )}

      {/* MODAL ĐĂNG KÝ / ĐĂNG NHẬP / TRA CỨU BẢN QUYỀN TÍCH HỢP */}
      <AuthHubModal
        isOpen={showAuthModal}
        initialTab={authModalTab}
        onClose={() => setShowAuthModal(false)}
        onOpenStudentPortal={(tab) => {
          setMainViewTab('students');
          if (tab === 'hsg') {
            setRequestedStudentTab('hsg');
            window.history.pushState(null, '', '/hocsinh?tab=hsg');
          } else {
            setRequestedStudentTab('vocab');
            window.history.pushState(null, '', '/hocsinh');
          }
          setRequestedStudentTabSeq(prev => prev + 1);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onAdminLoginSuccess={() => {
          setIsAdminSession(true);
          setMainViewTab('admin');
          window.history.pushState(null, '', '/admin');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
      {/* FLOATING TOAST THÔNG BÁO SAO CHÉP LINK GỬI KHÁCH THÀNH CÔNG */}
      {copyToast.visible && (
        <div className="fixed bottom-20 sm:bottom-24 right-4 sm:right-6 z-50 max-w-sm bg-slate-950/95 border-2 border-sky-500 text-white p-4 rounded-2xl shadow-2xl shadow-sky-950/60 flex items-start gap-3 backdrop-blur-md animate-bounce">
          <div className="w-8 h-8 rounded-xl bg-sky-500/20 text-sky-400 border border-sky-500/40 flex items-center justify-center shrink-0 mt-0.5">
            <CheckCircle2 className="w-5 h-5 text-sky-400" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-black text-sky-400 text-xs sm:text-sm uppercase tracking-wide">
              ĐÃ SAO CHÉP LINK GỬI KHÁCH!
            </div>
            <div className="text-white text-xs font-semibold truncate mt-0.5">
              {copyToast.title}
            </div>
            <code className="block bg-slate-900 border border-slate-800 text-cyan-300 font-mono text-[11px] px-2 py-1 rounded-lg mt-1 truncate select-all">
              {copyToast.url}
            </code>
            <div className="text-slate-400 text-[10px] mt-1">
              Thầy có thể dán (Ctrl+V) vào Zalo / Facebook để gửi giáo viên ngay.
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
