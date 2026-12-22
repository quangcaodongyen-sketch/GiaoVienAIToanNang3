import React, { useState, useRef } from 'react';
import {
  Search,
  Download,
  Sparkles,
  MessageCircle,
  Filter,
  Share2,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  ListFilter,
  ArrowRight,
  Laptop,
  Key,
  GraduationCap,
  CheckCircle2,
  FolderArchive
} from 'lucide-react';
import { apps, AppCard } from '../data/apps';
import { BRAND } from '../config/brand';

interface TeacherCatalogProps {
  onOpenAppModal: (app: AppCard) => void;
  onCopyShareLink: (url: string, title: string, e: React.MouseEvent) => void;
  searchQuery?: string;
  onSearchQueryChange?: (q: string) => void;
  categoryFilter?: string;
  onCategoryFilterChange?: (cat: string) => void;
  viewMode?: 'grid' | 'compact';
  onViewModeChange?: (mode: 'grid' | 'compact') => void;
  onOpenStudentPortal?: () => void;
  onOpenHsgPortal?: () => void;
  onOpenAuthModal?: (tab: 'teacher' | 'student' | 'lookup' | 'admin') => void;
  isGreenTheme?: boolean;
  deviceLayoutMode?: 'desktop' | 'mobile';
}

const CDN_BASE = 'https://github.com/quangcaodongyen-sketch/GiaoVienAIToanNang3/releases/download/v3.0-nls';

export const APP_DOWNLOAD_LINKS: Record<string, { exe?: string; zip?: string }> = {
  'bo-on-thi-hsg-tieng-anh-8-9': {
    icon: '🏆',
    shortText: 'Đề cương 20 tuần, 2.940 bài tập & 94 đề HSG Anh 8–9 • Tải Word & Làm Online',
    tag: 'WORD + ONLINE',
    theme: 'emerald'
  },
  'tron-de-kiem-tra-pro': {
    exe: `${CDN_BASE}/Trung_Tam_Tao_De_THCS.exe`,
    zip: `${CDN_BASE}/Trung_Tam_Tao_De_THCS_Pass_123.zip`
  },
  'tichhop-nls-ai-thcs': {
    exe: `${CDN_BASE}/Cai_Dat_Tich_Hop_NLS_AI.exe`,
    zip: `${CDN_BASE}/Tich_Hop_NLS_AI_Pass_123.zip`
  },
  'tao-de-tieng-anh-tieu-hoc': {
    zip: `${CDN_BASE}/Tao_De_Tieng_Anh_Tieu_Hoc_Pass_123.zip`
  },
  'tao-de-tieng-viet-tieu-hoc': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_TiengViet_TieuHoc.exe`,
    zip: `${CDN_BASE}/Cai_Dat_TaoDe_TiengViet_TieuHoc_Pass_123.zip`
  },
  'tao-de-tieng-anh-thcs': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_TiengAnh_THCS.exe`,
    zip: `${CDN_BASE}/Tao_De_Tieng_Anh_THCS_Pass_123.zip`
  },
  'tao-de-15p-tienganh': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_15Phut_TiengAnh_THCS.exe`,
    zip: `${CDN_BASE}/Tao_De_15Phut_TiengAnh_THCS_Pass_123.zip`
  },
  'tao-de-toan-thcs': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_TOAN_THCS.exe`,
    zip: `${CDN_BASE}/Tao_De_Toan_THCS_Pass_123.zip`
  },
  'tao-de-van-thcs': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_VAN_THCS.exe`,
    zip: `${CDN_BASE}/Tao_De_Van_THCS_Pass_123.zip`
  },
  'tao-de-khtn-thcs': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_KHTN_THCS.exe`,
    zip: `${CDN_BASE}/Tao_De_KHTN_THCS_Pass_123.zip`
  },
  'tao-de-sudia-thcs': {
    exe: `${CDN_BASE}/Tao_De_Su_Dia_THCS.exe`,
    zip: `${CDN_BASE}/Tao_De_Su_Dia_THCS_Pass_123.zip`
  },
  'tao-de-lich-su-thcs': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_LS_THCS.exe`,
    zip: `${CDN_BASE}/Tao_De_Lich_Su_THCS_Pass_123.zip`
  },
  'tao-de-dia-li-thcs': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_DIA_THCS.exe`,
    zip: `${CDN_BASE}/Tao_De_Dia_Li_THCS_Pass_123.zip`
  },
  'tao-de-tin-thcs': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_Tin_THCS.exe`,
    zip: `${CDN_BASE}/Tao_De_Tin_Hoc_THCS_Pass_123.zip`
  },
  'tao-de-gddp-thcs': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_CN_THCS.exe`,
    zip: `${CDN_BASE}/Tao_De_Cong_Nghe_THCS_Pass_123.zip`
  },
  'tao-de-hdtn-thcs': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_GDCD_THCS.exe`,
    zip: `${CDN_BASE}/Tao_De_GDCD_THCS_Pass_123.zip`
  },
  'tao-de-cn-thcs': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_CN_THCS.exe`,
    zip: `${CDN_BASE}/Tao_De_Cong_Nghe_THCS_Pass_123.zip`
  },
  'tao-de-gdcd-thcs': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_GDCD_THCS.exe`,
    zip: `${CDN_BASE}/Tao_De_GDCD_THCS_Pass_123.zip`
  },
  'tao-de-tieng-anh-thpt': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_TiengAnh_THPT.exe`,
    zip: `${CDN_BASE}/Tao_De_Tieng_Anh_THPT_Pass_123.zip`
  },
  'tao-de-toan-thpt': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_Toan_THPT.exe`,
    zip: `${CDN_BASE}/Tao_De_Toan_THPT_Pass_123.zip`
  },
  'tao-de-van-thpt': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_NguVan_THPT.exe`,
    zip: `${CDN_BASE}/Tao_De_NguVan_THPT_Pass_123.zip`
  },
  'tao-de-vatli-thpt': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_VatLi_THPT.exe`,
    zip: `${CDN_BASE}/Tao_De_VatLi_THPT_Pass_123.zip`
  },
  'tao-de-hoahoc-thpt': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_HoaHoc_THPT.exe`,
    zip: `${CDN_BASE}/Tao_De_HoaHoc_THPT_Pass_123.zip`
  },
  'tao-de-sinhhoc-thpt': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_SinhHoc_THPT.exe`,
    zip: `${CDN_BASE}/Tao_De_SinhHoc_THPT_Pass_123.zip`
  },
  'tao-de-tin-thpt': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_TinHoc_THPT.exe`,
    zip: `${CDN_BASE}/Tao_De_TinHoc_THPT_Pass_123.zip`
  },
  'tao-de-lichsu-thpt': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_LichSu_THPT.exe`,
    zip: `${CDN_BASE}/Tao_De_LichSu_THPT_Pass_123.zip`
  },
  'tao-de-diali-thpt': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_DiaLi_THPT.exe`,
    zip: `${CDN_BASE}/Tao_De_DiaLi_THPT_Pass_123.zip`
  },
  'tao-de-cn-thpt': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_CongNghe_THPT.exe`,
    zip: `${CDN_BASE}/Tao_De_CongNghe_THPT_Pass_123.zip`
  },
  'tao-de-gdktpl-thpt': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_GDKTPL_THPT.exe`,
    zip: `${CDN_BASE}/Tao_De_GDKTPL_THPT_Pass_123.zip`
  },
  'smart-listening-pro': {
    exe: `${CDN_BASE}/Cai_Dat_Smart_Listening_Pro.exe`,
    zip: `${CDN_BASE}/Smart_Listening_Pro_Pass_123.zip`
  },
  'mathstudio-pro': {
    exe: `${CDN_BASE}/Cai_Dat_MathStudio_Pass_123.zip`,
    zip: `${CDN_BASE}/MathStudio_Pro_Pass_123.zip`
  },
  'chuanhoavanbanvip': {
    exe: `${CDN_BASE}/Cai_Dat_AI_Word.exe`,
    zip: `${CDN_BASE}/Chuan_Hoa_Van_Ban_VIP_Pass_123.zip`
  },
  'dinhthanh-cleaner-pro': {
    exe: `${CDN_BASE}/DinhThanh_Cleaner_Pro.exe`,
    zip: `${CDN_BASE}/DinhThanh_Cleaner_Pro_v4.5.zip`
  },
  'TACH-GOP-PDF': {
    zip: `${CDN_BASE}/PDF_Suite_Pro_Pass_123.zip`
  },
  'screen-record-v2': {
    exe: `${CDN_BASE}/Screen_Record_Pro_V2.exe`
  },
  'sinhdebienthe': {
    zip: `${CDN_BASE}/Sinh_3_De_Bien_The_VIP_Pass_123.zip`
  }
};

export interface AppHighlightInfo {
  icon: string;
  shortText: string;
  tag: string;
  theme: 'blue' | 'emerald' | 'purple' | 'amber' | 'rose' | 'cyan';
}

export const APP_HIGHLIGHT_BARS: Record<string, AppHighlightInfo> = {
  'bo-on-thi-hsg-tieng-anh-8-9': {
    icon: '🏆',
    shortText: 'Đề cương 20 tuần, 2.940 bài tập & 94 đề HSG Anh 8–9 • Tải Word & Làm Online',
    tag: 'WORD + ONLINE',
    theme: 'emerald'
  },
  'tron-de-kiem-tra-pro': {
    icon: '⚡',
    shortText: 'Giữ 100% MathType & Hình vẽ • Đảo N mã đề & Đáp án đỏ',
    tag: 'CHUẨN BGD',
    theme: 'blue'
  },
  'studio-ai-anh-the-hang-loat': {
    icon: '📸',
    shortText: 'Căn chuẩn 68% • Khử viền xanh • Thay vest sơ mi chuẩn 300 DPI',
    tag: 'IN 1-CHẠM',
    theme: 'emerald'
  },
  'kho-de-15p-tienganh-online': {
    icon: '⚡',
    shortText: '48 Units × 50 Mã Độc Lập • Làm Online Sôi Động & Tải Word Chuẩn 3 Trang',
    tag: '50 MÃ/KHỐI',
    theme: 'blue'
  },
  'hoc-tu-vung-tieng-anh-6-12': {
    icon: '💡',
    shortText: 'Flashcard 3D • Nhạc Chant sôi động • 11 game trí tuệ',
    tag: 'MIỄN PHÍ',
    theme: 'blue'
  },
  'tichhop-nls-ai-thcs': {
    icon: '🚀',
    shortText: 'Tự động chèn NLS, STEM, AI vào giáo án • Chuẩn CV 5512 BGD',
    tag: 'CV 5512',
    theme: 'purple'
  },
  'tao-de-tieng-anh-tieu-hoc': {
    icon: '🎒',
    shortText: 'Đề thi 4 kỹ năng Nghe - Nói - Đọc - Viết • Ma trận 4 mức độ',
    tag: 'TT 27',
    theme: 'amber'
  },
  'tao-de-tieng-viet-tieu-hoc': {
    icon: '📝',
    shortText: 'Đọc hiểu ngoài SGK & Tập làm văn • Chuẩn Thông tư 27',
    tag: 'TT 27',
    theme: 'rose'
  },
  'tao-de-tieng-anh-thcs': {
    icon: '🇬🇧',
    shortText: 'Ma trận 16 cột 3 tầng • Bản đặc tả 7 cột • Đáp án đỏ #FF0000',
    tag: 'CV 7991',
    theme: 'blue'
  },
  'tao-de-15p-tienganh': {
    icon: '⏱️',
    shortText: 'Đề 15 phút trắc nghiệm siêu tốc • Tự sinh ma trận nhận thức',
    tag: '15 PHÚT',
    theme: 'amber'
  },
  'tao-de-toan-thcs': {
    icon: '📐',
    shortText: '100% MathType OMML • Ma trận 3 tầng chuẩn CV 7991',
    tag: 'CV 7991',
    theme: 'blue'
  },
  'tao-de-van-thcs': {
    icon: '✍️',
    shortText: 'Đọc hiểu ngoài SGK & Viết đoạn văn • Rubric biểu điểm chi tiết',
    tag: 'CV 7991',
    theme: 'purple'
  },
  'tao-de-khtn-thcs': {
    icon: '🔬',
    shortText: 'Tích hợp Lý - Hóa - Sinh • Cân bằng điểm số chuẩn PPCT',
    tag: 'CV 7991',
    theme: 'emerald'
  },
  'tao-de-sudia-thcs': {
    icon: '🧭',
    shortText: 'Tích hợp Lịch sử 50% & Địa lí 50% • Khóa nhóm câu đọc hiểu',
    tag: 'CV 7991',
    theme: 'emerald'
  },
  'tao-de-lich-su-thcs': {
    icon: '🛡️',
    shortText: 'Đề chuẩn CV 7991: 12 TN + 4 Đúng/Sai + 2 TL • Ma trận 18 cột',
    tag: 'CV 7991',
    theme: 'rose'
  },
  'tao-de-dia-li-thcs': {
    icon: '🗺️',
    shortText: 'Đề chuẩn CV 7991: 12 TN + 3 Đúng/Sai + 2 Điền số + 2 TL',
    tag: 'CV 7991',
    theme: 'cyan'
  },
  'tao-de-gdcd-thcs': {
    icon: '⚖️',
    shortText: 'Tình huống đạo đức & Pháp luật thực tiễn • Trắc nghiệm 4 lựa chọn',
    tag: 'CV 7991',
    theme: 'blue'
  },
  'tao-de-tin-thcs': {
    icon: '💻',
    shortText: 'Chuẩn CV 7991: 12 MCQ + 2 Đúng/Sai + 4 TL ngắn + Biên bản phản biện',
    tag: 'CV 7991',
    theme: 'blue'
  },
  'tao-de-cn-thcs': {
    icon: '🔧',
    shortText: 'Nông nghiệp & Công nghiệp • Ma trận phân hóa 4 mức độ',
    tag: 'CV 7991',
    theme: 'amber'
  },
  'tao-de-gddp-thcs': {
    icon: '🏮',
    shortText: '5 Mẫu đề kiểm tra đa dạng • 100% ngữ liệu tỉnh thành chuẩn CV 7991',
    tag: 'CV 7991',
    theme: 'rose'
  },
  'tao-de-hdtn-thcs': {
    icon: '🎯',
    shortText: '3 Mạch nội dung HĐTN • Cân bằng 10.0đ thời gian thực All-in-One',
    tag: 'CV 7991',
    theme: 'emerald'
  },
  'sinhdebienthe': {
    icon: '🤖',
    shortText: 'Sinh ngay 3 đề biến thể tương đương chống sao chép thi',
    tag: 'AI PRO',
    theme: 'purple'
  },
  'tao-de-tieng-anh-thpt': {
    icon: '🇬🇧',
    shortText: 'Định dạng mới QĐ 764: Đọc hiểu, điền từ & Trắc nghiệm 4 lựa chọn',
    tag: 'QĐ 764',
    theme: 'blue'
  },
  'tao-de-toan-thpt': {
    icon: '📐',
    shortText: '3 Phần mới: MCQ 4 lựa chọn, Đúng/Sai 4 ý, Trả lời ngắn • 100% MathType',
    tag: 'QĐ 764',
    theme: 'blue'
  },
  'tao-de-van-thpt': {
    icon: '✍️',
    shortText: 'Đọc hiểu ngoài SGK • Viết đoạn NLXH & Bài NLVH chuẩn QĐ 764',
    tag: 'QĐ 764',
    theme: 'purple'
  },
  'tao-de-vatli-thpt': {
    icon: '⚡',
    shortText: 'Đồ thị vector sắc nét • Trắc nghiệm Đúng/Sai & Câu hỏi ngắn',
    tag: 'QĐ 764',
    theme: 'cyan'
  },
  'tao-de-hoahoc-thpt': {
    icon: '🧪',
    shortText: 'Phương trình hóa học & Cấu tạo phân tử • Ma trận chuẩn QĐ 764',
    tag: 'QĐ 764',
    theme: 'cyan'
  },
  'tao-de-sinhhoc-thpt': {
    icon: '🧬',
    shortText: 'Trắc nghiệm 4 lựa chọn, Đúng/Sai 4 ý & Câu hỏi trả lời ngắn',
    tag: 'QĐ 764',
    theme: 'emerald'
  },
  'tao-de-tin-thpt': {
    icon: '💻',
    shortText: 'Khoa học máy tính (CS) & Tin học ứng dụng (ICT) chuẩn QĐ 764',
    tag: 'QĐ 764',
    theme: 'blue'
  },
  'tao-de-lichsu-thpt': {
    icon: '🏛️',
    shortText: 'Định dạng mới 2025+: Lịch sử VN & Thế giới • Đáp án đỏ #FF0000',
    tag: 'QĐ 764',
    theme: 'rose'
  },
  'tao-de-diali-thpt': {
    icon: '🌍',
    shortText: 'Lý thuyết kết hợp kỹ năng Atlat & Biểu đồ • Chuẩn QĐ 764',
    tag: 'QĐ 764',
    theme: 'cyan'
  },
  'tao-de-gdktpl-thpt': {
    icon: '⚖️',
    shortText: 'Xử lý tình huống pháp lý & Kinh tế thực tiễn • Trắc nghiệm chuẩn',
    tag: 'QĐ 764',
    theme: 'amber'
  },
  'tao-de-cn-thpt': {
    icon: '⚙️',
    shortText: 'Công nghệ Công nghiệp & Nông nghiệp công nghệ cao 2025+',
    tag: 'QĐ 764',
    theme: 'amber'
  },
  'smart-listening-pro': {
    icon: '🎧',
    shortText: 'Chuyển văn bản thành Audio giọng bản ngữ kèm chuông hiệu lệnh',
    tag: 'MP3 CHUẨN',
    theme: 'blue'
  },
  'mathstudio-pro': {
    icon: '🧮',
    shortText: 'Chuyển Mathpix LaTeX sang Word Equation native • Giữ nguyên cỡ chữ',
    tag: 'MATHTYPE',
    theme: 'blue'
  },
  'chuanhoavanbanvip': {
    icon: '📜',
    shortText: 'Căn lề, Quốc hiệu, Font 13pt Times New Roman • Chuẩn NĐ 30/2020',
    tag: 'NĐ 30/2020',
    theme: 'emerald'
  },
  'screen-record-v2': {
    icon: '🎥',
    shortText: 'Quay màn hình bài giảng Full HD sắc nét • Khử tạp âm • Spotlight',
    tag: 'FULL HD',
    theme: 'rose'
  },
  'TACH-GOP-PDF': {
    icon: '📂',
    shortText: 'Ghép nối & Cắt tách giáo án PDF siêu tốc offline • Tự lọc trang trắng',
    tag: 'OFFLINE 100%',
    theme: 'amber'
  },
  'dinhthanh-cleaner-pro': {
    icon: '🧹',
    shortText: 'Dọn rác Zalo, temp phình ổ C & Giải phóng RAM • Tăng tốc 200%',
    tag: 'TĂNG TỐC',
    theme: 'cyan'
  },
  'trolyGVCN': {
    icon: '📋',
    shortText: 'Sổ liên lạc điện tử • Tự sinh nhận xét học sinh & Họp phụ huynh',
    tag: 'CHỦ NHIỆM',
    theme: 'purple'
  }
};

// 8 Danh mục trực quan giống hàng "Danh mục sản phẩm" của trang mẫu
const CATEGORY_CARDS = [
  {
    id: 'THCS',
    title: 'Đề Kiểm Tra THCS (CV 7991)',
    image: '/taode_tienganh.png',
    filterKey: 'THCS',
    countText: '11 môn chuẩn'
  },
  {
    id: 'THPT',
    title: 'Đề Kiểm Tra THPT (QĐ 764)',
    image: '/taode_tienganh_thpt.png',
    filterKey: 'THPT',
    countText: '11 môn 2025+'
  },
  {
    id: 'TIỂU HỌC',
    title: 'Đề Tiểu Học (Thông Tư 27)',
    image: '/taode_tienganh_tieuhoc.png',
    filterKey: 'TIỂU HỌC',
    countText: 'Anh & Tiếng Việt'
  },
  {
    id: 'CV 5512',
    title: 'Giáo Án 5512 & Năng Lực Số',
    image: '/giaoanNLS.png',
    filterKey: 'CV 5512',
    countText: 'Tích hợp AI'
  },
  {
    id: 'TRON_DE',
    title: 'Trộn Đề & Sinh Biến Thể',
    image: '/tronde_pro_banner.png',
    filterKey: 'ALL',
    searchPreset: 'trộn đề',
    countText: 'Giữ 100% MathType'
  },
  {
    id: 'AUDIO',
    title: 'Smart Listening MP3 Chuẩn',
    image: '/smart_listening_icon.png',
    filterKey: 'TIỆN ÍCH',
    searchPreset: 'nghe',
    countText: 'Giọng bản ngữ'
  },
  {
    id: 'TIỆN ÍCH',
    title: 'Word, MathStudio & PDF',
    image: '/congthucmathtype.jpg',
    filterKey: 'TIỆN ÍCH',
    countText: 'Tiện ích sư phạm'
  },
  {
    id: 'HOC_SINH',
    title: 'Đề Cương & Ôn Thi HSG',
    image: '/trolygvnn.jpg',
    filterKey: 'HSG_PORTAL',
    countText: 'Word + Online 8–9'
  }
];

export const TeacherCatalog: React.FC<TeacherCatalogProps> = ({
  onOpenAppModal,
  onCopyShareLink,
  searchQuery: controlledSearch,
  onSearchQueryChange,
  categoryFilter: controlledCategory,
  onCategoryFilterChange,
  viewMode: controlledViewMode,
  onViewModeChange,
  onOpenStudentPortal,
  onOpenHsgPortal,
  onOpenAuthModal,
  isGreenTheme = true,
  deviceLayoutMode = 'desktop'
}) => {
  const isMobile = deviceLayoutMode === 'mobile';
  const [internalSearch, setInternalSearch] = useState('');
  const [internalCategory, setInternalCategory] = useState<string>('ALL');
  const [internalViewMode, setInternalViewMode] = useState<'grid' | 'compact'>('grid');
  const [showAllApps, setShowAllApps] = useState(false);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const categoryScrollRef = useRef<HTMLDivElement>(null);

  const searchQuery = controlledSearch !== undefined ? controlledSearch : internalSearch;
  const setSearchQuery = (val: string) => {
    setInternalSearch(val);
    if (onSearchQueryChange) onSearchQueryChange(val);
  };

  const categoryFilter = controlledCategory !== undefined ? controlledCategory : internalCategory;
  const setCategoryFilter = (cat: string) => {
    setInternalCategory(cat);
    if (onCategoryFilterChange) onCategoryFilterChange(cat);
  };

  const viewMode = controlledViewMode !== undefined ? controlledViewMode : internalViewMode;
  const setViewMode = (m: 'grid' | 'compact') => {
    setInternalViewMode(m);
    if (onViewModeChange) onViewModeChange(m);
  };

  const filteredApps = apps.filter((app) => {
    if (!app.active) return false;
    const matchCategory =
      categoryFilter === 'ALL' ||
      (categoryFilter === 'TIỂU HỌC' &&
        (app.levelBadge === 'TIỂU HỌC' || app.category.includes('TIỂU HỌC'))) ||
      (categoryFilter === 'THCS' &&
        (app.levelBadge === 'THCS' || app.category.includes('THCS'))) ||
      (categoryFilter === 'THPT' &&
        (app.levelBadge === 'THPT' || app.category.includes('THPT'))) ||
      (categoryFilter === 'CV 5512' &&
        (app.levelBadge === 'CV 5512' || app.category.includes('5512'))) ||
      (categoryFilter === 'TIỆN ÍCH' &&
        (app.levelBadge === 'TIỆN ÍCH' ||
          app.category.includes('TIỆN ÍCH') ||
          app.category.includes('TẠO ĐỀ & TRỘN ĐỀ')));

    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      q === '' ||
      app.title.toLowerCase().includes(q) ||
      app.description.toLowerCase().includes(q) ||
      app.category.toLowerCase().includes(q) ||
      (APP_HIGHLIGHT_BARS[app.id]?.shortText || '').toLowerCase().includes(q);

    return matchCategory && matchSearch;
  });

  const isFiltering = categoryFilter !== 'ALL' || searchQuery.trim() !== '';
  const visibleApps = isFiltering || showAllApps ? filteredApps : filteredApps.slice(0, 12);

  const scrollCategories = (dir: 'left' | 'right') => {
    if (!categoryScrollRef.current) return;
    const offset = dir === 'left' ? -320 : 320;
    categoryScrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  const handleCategoryCardClick = (card: (typeof CATEGORY_CARDS)[number]) => {
    if (card.filterKey === 'HSG_PORTAL') {
      if (onOpenHsgPortal) onOpenHsgPortal();
      else if (onOpenStudentPortal) onOpenStudentPortal();
      return;
    }
    if (card.filterKey === 'STUDENT_PORTAL') {
      if (onOpenStudentPortal) onOpenStudentPortal();
      return;
    }
    setCategoryFilter(card.filterKey);
    if (card.searchPreset) {
      setSearchQuery(card.searchPreset);
    } else {
      setSearchQuery('');
    }
    const el = document.getElementById('kho-cong-cu-section');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className={`${isMobile ? 'max-w-[480px]' : 'max-w-[1320px]'} mx-auto px-3 sm:px-5 lg:px-6 py-5 space-y-8`}>
      {/* =====================================================================
          TẦNG 1: DANH MỤC SẢN PHẨM / CÔNG CỤ (8 Ô VUÔNG TRẮNG GIỐNG MẪU)
         ===================================================================== */}
      <section aria-label="Danh mục công cụ">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className={`text-lg sm:text-xl font-black tracking-tight ${isGreenTheme ? 'text-[#111111]' : 'text-white'}`}>
            Danh mục công cụ giáo dục
          </h2>
          <span className={`text-xs font-bold hidden sm:inline ${isGreenTheme ? 'text-[#0f4c81]' : 'text-sky-300'}`}>
            Bấm để lọc nhanh theo cấp học &amp; chuyên môn
          </span>
        </div>

        <div className="relative group">
          <button
            type="button"
            onClick={() => scrollCategories('left')}
            className="hidden md:flex lg:hidden absolute -left-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white border-2 border-[#0f4c81] text-[#0f4c81] hover:bg-[#0f4c81] hover:text-white items-center justify-center shadow-md transition cursor-pointer"
            aria-label="Cuộn sang trái"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div
            ref={categoryScrollRef}
            className={
              isMobile
                ? 'grid grid-cols-2 gap-2.5'
                : 'grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3'
            }
          >
            {CATEGORY_CARDS.map((card) => {
              const isSelected =
                categoryFilter === card.filterKey &&
                (!card.searchPreset || searchQuery.toLowerCase() === card.searchPreset);

              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => handleCategoryCardClick(card)}
                  className={`bg-white rounded-xl p-2.5 border text-center transition-all duration-200 flex flex-col items-center justify-between cursor-pointer hover:-translate-y-0.5 hover:shadow-md ${
                    isSelected
                      ? 'border-[#0f4c81] ring-2 ring-[#0f4c81]/30 shadow-md'
                      : 'border-slate-200 shadow-xs'
                  }`}
                >
                  <div className="w-full h-20 rounded-lg bg-slate-50 border border-slate-100 overflow-hidden flex items-center justify-center mb-2">
                    <img
                      src={card.image}
                      alt={card.title}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  </div>
                  <div className="space-y-0.5">
                    <div className="text-[12px] font-bold text-[#111111] leading-snug line-clamp-2">
                      {card.title}
                    </div>
                    <div className="text-[10px] font-bold text-[#0f4c81]">
                      {card.countText}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => scrollCategories('right')}
            className="hidden md:flex lg:hidden absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white border-2 border-[#0f4c81] text-[#0f4c81] hover:bg-[#0f4c81] hover:text-white items-center justify-center shadow-md transition cursor-pointer"
            aria-label="Cuộn sang phải"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* =====================================================================
          TẦNG 2: KHO CÔNG CỤ NỔI BẬT & DANH SÁCH ĐẦY ĐỦ (LƯỚI 4 CỘT / BẢNG)
         ===================================================================== */}
      <section id="kho-cong-cu-section" className="space-y-4 scroll-mt-24">
        {/* Thanh tiêu đề + Lọc + Chuyển đổi Thẻ lưới / Bảng */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-1.5 h-7 rounded-full bg-[#0f4c81]" />
              <div>
                <h2 className="text-lg sm:text-xl font-black text-[#111111] leading-tight">
                  Phần Mềm &amp; Công Cụ Giáo Dục Nổi Bật
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-500 font-medium">
                  Trải nghiệm trực tuyến 5 lượt miễn phí • Tải bản cài đặt <strong className="text-[#0f4c81]">.zip (Pass: 123)</strong> an toàn, siêu tốc
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Ô tìm kiếm tại chỗ */}
              <div className="relative min-w-[210px] sm:min-w-[250px]">
                <Search className="w-4 h-4 text-[#0f4c81] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Tìm môn học, lớp hoặc app..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs rounded-full border border-slate-300 bg-slate-50 text-slate-900 placeholder:text-slate-400 font-semibold focus:outline-none focus:ring-2 focus:ring-[#0f4c81] focus:bg-white"
                />
              </div>

              {/* Bộ chuyển Thẻ lưới / Bảng */}
              <div className="inline-flex items-center p-0.5 rounded-full bg-slate-100 border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`px-3 py-1.5 rounded-full font-bold flex items-center gap-1 transition cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-[#0f4c81] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Thẻ lưới</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('compact')}
                  className={`px-3 py-1.5 rounded-full font-bold flex items-center gap-1 transition cursor-pointer ${
                    viewMode === 'compact'
                      ? 'bg-[#0f4c81] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ListFilter className="w-3.5 h-3.5" />
                  <span>Bảng danh mục</span>
                </button>
              </div>
            </div>
          </div>

          {/* Thanh Tab phân loại khoa học */}
          <div className="flex items-center gap-1.5 flex-wrap pt-1 border-t border-slate-100">
            <span className="text-xs font-bold text-slate-500 mr-1 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5 text-[#0f4c81]" />
              <span>Bộ lọc:</span>
            </span>
            {[
              { id: 'ALL', label: 'Tất Cả', sub: `${apps.filter((a) => a.active).length}` },
              { id: 'THCS', label: 'THCS (CV 7991)', sub: '11 môn' },
              { id: 'THPT', label: 'THPT (QĐ 764)', sub: '11 môn' },
              { id: 'TIỂU HỌC', label: 'Tiểu Học (TT 27)', sub: 'Anh & Việt' },
              { id: 'CV 5512', label: 'Giáo Án 5512 & NLS', sub: 'AI' },
              { id: 'TIỆN ÍCH', label: 'Tiện Ích & Trộn Đề', sub: 'Word/PDF' }
            ].map((tab) => {
              const isAct = categoryFilter === tab.id && searchQuery === '';
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setCategoryFilter(tab.id);
                    if (tab.id === 'ALL') setSearchQuery('');
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                    isAct || (categoryFilter === tab.id && tab.id !== 'ALL')
                      ? 'bg-[#0f4c81] text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-sky-50 text-slate-700 hover:text-[#0b3a63]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      isAct || (categoryFilter === tab.id && tab.id !== 'ALL')
                        ? 'bg-white/25 text-white'
                        : 'bg-white text-slate-500'
                    }`}
                  >
                    {tab.sub}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* HIỂN THỊ DẠNG THẺ LƯỚI (MẶC ĐỊNH GIỐNG TRANG MẪU) */}
        {viewMode === 'grid' ? (
          <>
            {visibleApps.length > 0 ? (
              <div className={isMobile ? 'grid grid-cols-1 gap-3.5' : 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4'}>
                {visibleApps.map((app) => {
                  const downloads = APP_DOWNLOAD_LINKS[app.id] || {};
                  const hl = APP_HIGHLIGHT_BARS[app.id];
                  const isFree =
                    (app.badge || '').toUpperCase().includes('MIỄN PHÍ') ||
                    (app.badge || '').toUpperCase().includes('WORD + ONLINE');
                  const isAdminOnly = (app.badge || '').toUpperCase().includes('ADMIN');

                  return (
                    <div
                      key={app.id}
                      className="bg-white rounded-2xl border border-slate-200 hover:border-[#0f4c81] hover:shadow-lg transition-all duration-200 overflow-hidden flex flex-col justify-between group"
                    >
                      {/* Ảnh minh họa + Huy hiệu */}
                      <div
                        onClick={() => onOpenAppModal(app)}
                        className="relative h-44 bg-slate-50 border-b border-slate-100 overflow-hidden cursor-pointer"
                      >
                        {!imgErrors[app.id] && app.image ? (
                          <img
                            src={app.image}
                            alt={app.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            onError={() =>
                              setImgErrors((prev) => ({ ...prev, [app.id]: true }))
                            }
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center bg-sky-50 text-[#0f4c81] p-4 text-center">
                            <span className="text-3xl mb-1">{hl?.icon || '📚'}</span>
                            <span className="text-xs font-black">{app.levelBadge || 'GIÁO DỤC'}</span>
                          </div>
                        )}

                        {/* Badge Góc Trái: Cấp học */}
                        <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-white/95 text-[#111111] border border-slate-200 shadow-xs">
                          {app.levelBadge || 'TIỆN ÍCH'}
                        </span>

                        {/* Badge Góc Phải: PRO / MIỄN PHÍ */}
                        <span
                          className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-black shadow-xs ${
                            isFree
                              ? 'bg-[#0f4c81] text-white'
                              : isAdminOnly
                              ? 'bg-slate-900 text-amber-300'
                              : 'bg-[#ee7420] text-white'
                          }`}
                        >
                          {app.badge || 'BẢN QUYỀN PRO'}
                        </span>
                      </div>

                      {/* Nội dung thẻ */}
                      <div className="p-3.5 flex-1 flex flex-col justify-between space-y-3">
                        <div className="space-y-1.5">
                          <h3
                            onClick={() => onOpenAppModal(app)}
                            className="text-sm font-black text-[#111111] group-hover:text-[#0f4c81] transition-colors line-clamp-2 cursor-pointer leading-snug min-h-[40px]"
                            title={app.title}
                          >
                            {app.title}
                          </h3>

                          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed min-h-[34px]">
                            {hl?.shortText || app.description}
                          </p>

                          {/* Dòng trạng thái cam nổi bật (thay thế vị trí giá tiền ở web mẫu, không ghi giá tiền cố định) */}
                          <div className="pt-1 flex items-center justify-between gap-2 text-xs">
                            <span className="font-black text-[#ee7420]">
                              {isFree
                                ? 'Miễn phí 100%'
                                : isAdminOnly
                                ? 'Nội bộ Admin'
                                : 'Dùng thử 5 lượt • Pro'}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => onCopyShareLink(app.url, app.title, e)}
                              className="text-[11px] font-semibold text-slate-400 hover:text-[#0f4c81] inline-flex items-center gap-1 cursor-pointer"
                              title="Sao chép link gửi đồng nghiệp"
                            >
                              <Share2 className="w-3 h-3" />
                              <span>Chia sẻ</span>
                            </button>
                          </div>
                        </div>

                        {/* Cụm nút hành động chuẩn Xanh Rừng #0f4c81 */}
                        <div className="flex items-center gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() => onOpenAppModal(app)}
                            className="flex-1 py-2 px-3 rounded-lg bg-[#0f4c81] hover:bg-[#0b3a63] text-white font-black text-xs transition flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>
                              {app.id === 'bo-on-thi-hsg-tieng-anh-8-9'
                                ? 'Mở Đề Cương & Làm Online'
                                : app.id === 'hoc-tu-vung-tieng-anh-6-12'
                                ? 'Vào Học Ngay'
                                : app.id === 'kho-de-15p-tienganh-online'
                                ? 'Làm Online / Tải Đề'
                                : 'Trải Nghiệm / Tải'}
                            </span>
                          </button>

                          {(downloads.zip || downloads.exe) && (
                            <a
                              href={downloads.zip || downloads.exe}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2 rounded-lg bg-sky-50 hover:bg-sky-100 text-[#0b3a63] border border-sky-200 transition flex items-center justify-center"
                              title={
                                downloads.zip
                                  ? 'Tải trực tiếp bộ cài .zip (Pass: 123)'
                                  : 'Tải bộ cài .exe'
                              }
                            >
                              <Download className="w-4 h-4" />
                            </a>
                          )}
                        </div>

                        {app.id === 'smart-listening-pro' && (
                          <a
                            href="https://nghe.dekiemtraso.com"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs transition flex items-center justify-center gap-1.5 shadow-2xs"
                            title="Mở bản Web Online Smart Listening Pro trên nghe.dekiemtraso.com"
                          >
                            <span>🎧 Mở Smart Listening Pro</span>
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500 text-sm">
                Không tìm thấy phần mềm phù hợp với từ khóa "<strong>{searchQuery}</strong>". Thầy/Cô vui lòng thử từ khóa khác hoặc chọn <strong>Tất Cả</strong>.
              </div>
            )}

            {/* Nút XEM THÊM dạng pill #0f4c81 giống trang mẫu */}
            {!isFiltering && filteredApps.length > 12 && (
              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => setShowAllApps(!showAllApps)}
                  className="px-7 py-2.5 rounded-full bg-[#0f4c81] hover:bg-[#0b3a63] text-white font-black text-xs sm:text-sm uppercase tracking-wide shadow-md hover:shadow-lg transition cursor-pointer inline-flex items-center gap-2"
                >
                  <span>
                    {showAllApps
                      ? 'Thu Gọn Danh Sách'
                      : `Xem Thêm Tất Cả (${filteredApps.length} Công Cụ)`}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        ) : (
          /* HIỂN THỊ DẠNG BẢNG DANH MỤC CHI TIẾT */
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-[#0f4c81] text-white font-bold border-b border-sky-700">
                  <tr>
                    <th className="py-3 px-3 w-10 text-center">STT</th>
                    <th className="py-3 px-3 min-w-[210px]">Tên Phần Mềm &amp; Ứng Dụng</th>
                    <th className="py-3 px-3 min-w-[120px]">Cấp Học / Môn</th>
                    <th className="py-3 px-3 min-w-[320px]">Tính Năng Nổi Bật</th>
                    <th className="py-3 px-3 text-center min-w-[140px]">Trải Nghiệm Online</th>
                    <th className="py-3 px-3 text-center min-w-[160px]">Tải Bộ Cài Đặt</th>
                    <th className="py-3 px-3 text-center min-w-[150px]">Hỗ Trợ Cài Đặt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredApps.length > 0 ? (
                    filteredApps.map((app, idx) => {
                      const downloads = APP_DOWNLOAD_LINKS[app.id] || {};
                      const hl = APP_HIGHLIGHT_BARS[app.id];
                      return (
                        <tr key={app.id} className="hover:bg-sky-50/40 transition-colors">
                          <td className="py-3 px-3 text-center text-slate-400 font-mono font-semibold">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-3">
                            <button
                              type="button"
                              onClick={() => onOpenAppModal(app)}
                              className="font-bold text-[#111111] hover:text-[#0f4c81] transition text-left cursor-pointer"
                            >
                              {app.title}
                            </button>
                            <div className="flex items-center gap-1.5 mt-1">
                              <span className="text-[10px] px-2 py-0.5 rounded-full font-black bg-sky-100 text-[#0b3a63]">
                                {app.badge || 'PRO'}
                              </span>
                              <button
                                type="button"
                                onClick={(e) => onCopyShareLink(app.url, app.title, e)}
                                className="text-[10px] text-slate-400 hover:text-[#0f4c81] inline-flex items-center gap-0.5 cursor-pointer"
                              >
                                <Share2 className="w-2.5 h-2.5" />
                                <span>Link</span>
                              </button>
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <span className="px-2.5 py-0.5 rounded-lg font-black text-[11px] bg-slate-100 text-slate-800 border border-slate-200">
                              {app.levelBadge || 'TIỆN ÍCH'}
                            </span>
                            <p className="text-[10px] text-slate-400 mt-0.5 truncate max-w-[130px]">
                              {app.category}
                            </p>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-sky-50/60 border border-sky-200/70">
                              <span className="text-sm shrink-0">{hl?.icon || '⚡'}</span>
                              <span className="text-xs font-semibold text-slate-800 line-clamp-2">
                                {hl?.shortText || app.description}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => onOpenAppModal(app)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-[#0f4c81] text-slate-800 hover:text-white text-xs font-bold transition cursor-pointer"
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>Mở Online</span>
                            </button>
                          </td>
                          <td className="py-3 px-3 text-center">
                            {downloads.zip || downloads.exe ? (
                              <a
                                href={downloads.zip || downloads.exe}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0f4c81] hover:bg-[#0b3a63] text-white font-bold text-xs shadow-2xs transition"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>{downloads.zip ? 'Tải (.zip)' : 'Tải (.exe)'}</span>
                              </a>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onOpenAppModal(app)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-sky-50 text-[#0b3a63] text-xs font-bold border border-sky-200 cursor-pointer"
                              >
                                <span>Xem chi tiết</span>
                              </button>
                            )}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <a
                              href={BRAND.zaloUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-orange-50 hover:bg-orange-100 text-[#ee7420] border border-orange-200 text-xs font-bold transition"
                            >
                              <MessageCircle className="w-3 h-3" />
                              <span>Zalo hỗ trợ</span>
                            </a>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        Không tìm thấy phần mềm phù hợp với từ khóa "{searchQuery}".
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* =====================================================================
          TẦNG 3A: BANNER GIỚI THIỆU HỆ SINH THÁI (MÔ PHỎNG BANNER ĐẬM GIỮA TRANG)
         ===================================================================== */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#072640] via-[#0f4c81] to-[#082f52] text-white p-6 sm:p-10 shadow-lg border border-sky-700/40">
        <div className="absolute -top-16 -right-16 w-64 h-64 bg-sky-300/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-64 h-64 bg-amber-300/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/15 border border-white/25 text-xs font-black uppercase tracking-wider text-sky-100">
            <ShieldCheck className="w-4 h-4 text-amber-300" />
            <span>Hệ Sinh Thái Giáo Dục Số • dekiemtraso.com</span>
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight uppercase leading-tight">
            HỆ THỐNG PHẦN MỀM GIÁO VIÊN AI TOÀN NĂNG
          </h2>

          <p className="text-sm sm:text-base text-sky-50 font-medium max-w-2xl mx-auto leading-relaxed">
            Chuẩn hóa Công văn 7991 (THCS), Quyết định 764 (THPT), Thông tư 27 (Tiểu học) &amp; Công văn 5512. Bảo toàn 100% công thức MathType, đồng bộ trực tiếp Add-in Microsoft Word và miễn phí 100% cho Góc Học Sinh.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {onOpenAuthModal && (
              <button
                type="button"
                onClick={() => onOpenAuthModal('teacher')}
                className="px-6 py-2.5 rounded-full bg-white text-[#0b3a63] hover:bg-sky-50 font-black text-xs sm:text-sm shadow-md transition cursor-pointer inline-flex items-center gap-2"
              >
                <Key className="w-4 h-4" />
                <span>Đăng Ký Dùng Thử / Bản Quyền</span>
              </button>
            )}
            {onOpenStudentPortal && (
              <button
                type="button"
                onClick={onOpenStudentPortal}
                className="px-6 py-2.5 rounded-full bg-[#ee7420] hover:bg-[#d96210] text-white font-black text-xs sm:text-sm shadow-md transition cursor-pointer inline-flex items-center gap-2"
              >
                <GraduationCap className="w-4 h-4" />
                <span>Vào Góc Học Sinh (Miễn Phí)</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* =====================================================================
          TẦNG 3B: 4 BƯỚC SỬ DỤNG DỄ DÀNG TẠI GIÁO VIÊN AI (GIỐNG 4 CÁCH MUA THUỐC)
         ===================================================================== */}
      <section className="space-y-4 pb-2">
        <div className="text-center space-y-1">
          <h3 className={`text-lg sm:text-2xl font-black uppercase tracking-tight ${isGreenTheme ? 'text-[#111111]' : 'text-white'}`}>
            4 Bước Sử Dụng Dễ Dàng Tại Giáo Viên AI
          </h3>
          <p className={`text-xs sm:text-sm font-medium ${isGreenTheme ? 'text-slate-500' : 'text-slate-300'}`}>
            Quy trình minh bạch, cài đặt nhanh gọn và luôn có Tác giả Đinh Thành đồng hành hỗ trợ
          </p>
        </div>

        <div className={isMobile ? 'grid grid-cols-1 gap-3.5' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'}>
          {/* Bước 1 */}
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById('kho-cong-cu-section');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
            className="bg-white rounded-2xl border border-slate-200 hover:border-[#0f4c81] hover:shadow-md p-5 text-left transition flex flex-col justify-between gap-3 cursor-pointer"
          >
            <div className="space-y-2.5">
              <div className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-200 text-[#0f4c81] flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="text-xs font-black text-[#0f4c81] uppercase">Bước 1</div>
              <h4 className="font-black text-slate-900 text-sm sm:text-base">
                Trải Nghiệm Online 5 Lượt
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Chọn trực tiếp phần mềm môn học và trải nghiệm thử ngay trên trình duyệt mà chưa cần cài đặt.
              </p>
            </div>
            <span className="text-xs font-black text-[#0f4c81] inline-flex items-center gap-1">
              <span>Chọn công cụ ngay</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          {/* Bước 2 */}
          <button
            type="button"
            onClick={() => {
              setViewMode('compact');
              const el = document.getElementById('kho-cong-cu-section');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
            className="bg-white rounded-2xl border border-slate-200 hover:border-[#0f4c81] hover:shadow-md p-5 text-left transition flex flex-col justify-between gap-3 cursor-pointer"
          >
            <div className="space-y-2.5">
              <div className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-200 text-[#0f4c81] flex items-center justify-center">
                <FolderArchive className="w-5 h-5" />
              </div>
              <div className="text-xs font-black text-[#0f4c81] uppercase">Bước 2</div>
              <h4 className="font-black text-slate-900 text-sm sm:text-base">
                Tải Bộ Cài .zip (Pass: 123)
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Tải bản nén có mật khẩu <strong>123</strong> để tránh trình duyệt chặn nhầm, giải nén và chạy 1-Click.
              </p>
            </div>
            <span className="text-xs font-black text-[#0f4c81] inline-flex items-center gap-1">
              <span>Xem bảng link tải</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          {/* Bước 3 */}
          <button
            type="button"
            onClick={() => onOpenAuthModal && onOpenAuthModal('lookup')}
            className="bg-white rounded-2xl border border-slate-200 hover:border-[#0f4c81] hover:shadow-md p-5 text-left transition flex flex-col justify-between gap-3 cursor-pointer"
          >
            <div className="space-y-2.5">
              <div className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-200 text-[#0f4c81] flex items-center justify-center">
                <Laptop className="w-5 h-5" />
              </div>
              <div className="text-xs font-black text-[#0f4c81] uppercase">Bước 3</div>
              <h4 className="font-black text-slate-900 text-sm sm:text-base">
                Đăng Ký &amp; Tra Cứu Mã Máy
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Mỗi phần mềm cấp key bản quyền độc lập theo mã máy <code>DVT-...</code>, tra cứu trạng thái tức thì.
              </p>
            </div>
            <span className="text-xs font-black text-[#0f4c81] inline-flex items-center gap-1">
              <span>Đăng ký / Tra cứu</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          {/* Bước 4 */}
          <a
            href={BRAND.zaloUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-white rounded-2xl border border-slate-200 hover:border-[#ee7420] hover:shadow-md p-5 text-left transition flex flex-col justify-between gap-3"
          >
            <div className="space-y-2.5">
              <div className="w-11 h-11 rounded-2xl bg-orange-50 border border-orange-200 text-[#ee7420] flex items-center justify-center">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div className="text-xs font-black text-[#ee7420] uppercase">Bước 4</div>
              <h4 className="font-black text-slate-900 text-sm sm:text-base">
                Chat Zalo Tác Giả {BRAND.phone}
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Liên hệ Admin Thầy Thành để kích hoạt bản quyền Pro &amp; nhận báo giá ưu đãi sư phạm qua Zalo.
              </p>
            </div>
            <span className="text-xs font-black text-[#ee7420] inline-flex items-center gap-1">
              <span>Chat Zalo ngay</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </a>
        </div>

        {/* Ghi chú miễn trừ bắt buộc */}
        <div className="text-center pt-1">
          <p className="text-[11px] text-slate-500 italic flex items-center justify-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#0f4c81]" />
            <span>Công cụ hỗ trợ, tham khảo dành cho giáo viên.</span>
          </p>
        </div>
      </section>
    </div>
  );
};
