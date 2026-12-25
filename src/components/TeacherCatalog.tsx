import React, { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { apps, AppCard } from '../data/apps';
import { BRAND } from '../config/brand';
import { ThongKe } from './ThongKe';

interface TeacherCatalogProps {
  onOpenAppModal: (app: AppCard) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  /** 'ALL' | 'THCS' | 'THPT' | 'TIỂU HỌC' | 'CV 5512' | 'TIỆN ÍCH' | 'HOC_SINH' */
  categoryFilter: string;
  onCategoryFilterChange: (cat: string) => void;
  onOpenAuthModal: (tab: 'teacher' | 'student' | 'lookup' | 'admin') => void;
  isAdmin?: boolean;
}

const CDN_BASE = 'https://github.com/quangcaodongyen-sketch/GiaoVienAIToanNang3/releases/download/v3.0-nls';

export const APP_DOWNLOAD_LINKS: Record<string, { exe?: string; zip?: string }> = {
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
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_GDDP_THCS.exe`,
    zip: `${CDN_BASE}/TaoDe_GDDP_THCS_Pass_123.zip`
  },
  'tao-de-hdtn-thcs': {
    exe: `${CDN_BASE}/Cai_Dat_TaoDe_HDTN_THCS.exe`,
    zip: `${CDN_BASE}/TaoDe_HDTN_THCS_Pass_123.zip`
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
/** Tên ngắn trong từng nhóm. Công cụ mới thêm vào apps.ts mà chưa có ở đây vẫn tự hiện theo levelBadge. */
const NAMES: Record<string, [string, string?]> = {
  'tao-de-tieng-anh-thcs': ['Tiếng Anh'], 'tao-de-toan-thcs': ['Toán'], 'tao-de-van-thcs': ['Ngữ văn'], 'tao-de-khtn-thcs': ['Khoa học tự nhiên'],
  'tao-de-sudia-thcs': ['Lịch sử và Địa lí'], 'tao-de-lich-su-thcs': ['Lịch sử'], 'tao-de-dia-li-thcs': ['Địa lí'], 'tao-de-gdcd-thcs': ['Giáo dục công dân'],
  'tao-de-tin-thcs': ['Tin học'], 'tao-de-cn-thcs': ['Công nghệ'], 'tao-de-gddp-thcs': ['Giáo dục địa phương'], 'tao-de-hdtn-thcs': ['Hoạt động trải nghiệm'],
  'tao-de-15p-tienganh': ['Tiếng Anh 15 phút'],
  'tao-de-tieng-anh-thpt': ['Tiếng Anh'], 'tao-de-toan-thpt': ['Toán'], 'tao-de-van-thpt': ['Ngữ văn'], 'tao-de-vatli-thpt': ['Vật lí'], 'tao-de-hoahoc-thpt': ['Hóa học'],
  'tao-de-sinhhoc-thpt': ['Sinh học'], 'tao-de-tin-thpt': ['Tin học'], 'tao-de-lichsu-thpt': ['Lịch sử'], 'tao-de-diali-thpt': ['Địa lí'],
  'tao-de-gdktpl-thpt': ['Kinh tế và Pháp luật'], 'tao-de-cn-thpt': ['Công nghệ'],
  'tao-de-tieng-anh-tieu-hoc': ['Tiếng Anh'], 'tao-de-tieng-viet-tieu-hoc': ['Tiếng Việt'],
  'tichhop-nls-ai-thcs': ['Thêm năng lực số và AI vào giáo án', 'Chèn tự động vào giáo án Word theo Công văn 5512'],
  'tron-de-kiem-tra-pro': ['Trộn đề kiểm tra', 'Đảo nhiều mã đề mọi môn, giữ nguyên công thức MathType và hình vẽ'],
  'sinhdebienthe': ['Sinh đề biến thể', 'Từ một đề gốc tạo ba đề tương đương'],
  'smart-listening-pro': ['Tạo bài nghe MP3', 'Chuyển văn bản tiếng Anh thành file nghe giọng bản ngữ'],
  'chuanhoavanbanvip': ['Chuẩn hóa văn bản', 'Căn lề, phông chữ, Quốc hiệu theo Nghị định 30'],
  'TACH-GOP-PDF': ['Tách, gộp PDF', 'Tách trang, ghép nhiều file, bỏ trang trắng'],
  'screen-record-v2': ['Quay màn hình', 'Ghi bài giảng Full HD có tiếng'],
  'dinhthanh-cleaner-pro': ['Dọn rác máy tính', 'Xóa file tạm, giải phóng ổ C'],
  'trolyGVCN': ['Trợ lý chủ nhiệm', 'Soạn nhận xét học sinh, biên bản họp phụ huynh'],
  'mathstudio-pro': ['MathStudio', 'Chuyển công thức Mathpix sang Word'],
  'studio-ai-anh-the-hang-loat': ['Làm ảnh thẻ hàng loạt', 'Căn mặt, thay phông, xếp trang in'],
  'bo-on-thi-hsg-tieng-anh-8-9': ['Ôn thi HSG Tiếng Anh 8, 9', 'Đề cương 20 tuần và 94 đề, làm trên web hoặc tải Word'],
  'kho-de-15p-tienganh-online': ['Đề 15 phút Tiếng Anh', 'Lớp 6 đến 9, làm trên web hoặc tải Word'],
  'hoc-tu-vung-tieng-anh-6-12': ['Học từ vựng Tiếng Anh', 'Lớp 6 đến 9, theo từng Unit'],
};
const STUDENT = ['bo-on-thi-hsg-tieng-anh-8-9', 'kho-de-15p-tienganh-online', 'hoc-tu-vung-tieng-anh-6-12'];
const PREP = ['tichhop-nls-ai-thcs', 'tron-de-kiem-tra-pro', 'sinhdebienthe'];
const groupOf = (a: AppCard) => (STUDENT.includes(a.id) ? 'HOC_SINH' : PREP.includes(a.id) || a.levelBadge === 'CV 5512' ? 'CV 5512' : a.levelBadge || 'TIỆN ÍCH');

const GROUPS: { id: string; tab: string; title: string; mau: string; note?: string; rows?: boolean }[] = [
  { id: 'CV 5512', tab: 'Giáo án, trộn đề', title: 'Giáo án và trộn đề', mau: '#1d4ed8' },
  { id: 'THCS', tab: 'Đề THCS', title: 'Tạo đề THCS', mau: '#047857', note: 'Theo Công văn 7991, có ma trận, bản đặc tả và đáp án', rows: true },
  { id: 'THPT', tab: 'Đề THPT', title: 'Tạo đề THPT', mau: '#6d28d9', note: 'Theo Quyết định 764, dạng đề từ 2025', rows: true },
  { id: 'TIỂU HỌC', tab: 'Đề tiểu học', title: 'Tạo đề tiểu học', mau: '#c2410c', note: 'Theo Thông tư 27', rows: true },
  { id: 'TIỆN ÍCH', tab: 'Công cụ khác', title: 'Công cụ khác', mau: '#0e7490' },
  { id: 'HOC_SINH', tab: 'Cho học sinh', title: 'Cho học sinh', mau: '#b91c1c', note: 'Miễn phí, làm ngay trên web' },
];
const color = (c: string) => ({ '--c': c } as React.CSSProperties);

const plain = (v: string) => v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const nameOf = (a: AppCard) => NAMES[a.id]?.[0] || a.title.charAt(0) + a.title.slice(1).toLowerCase();
const isFree = (a: AppCard) => /MIỄN PHÍ|ONLINE/i.test(a.badge || '');

export const TeacherCatalog: React.FC<TeacherCatalogProps> = ({
  onOpenAppModal, searchQuery, onSearchQueryChange, categoryFilter, onCategoryFilterChange, onOpenAuthModal, isAdmin,
}) => {
  const [copied, setCopied] = useState('');
  const list = useMemo(() => apps.filter(a => a.active && (isAdmin || !/ADMIN/i.test(a.badge || ''))), [isAdmin]);
  const q = plain(searchQuery.trim());
  const groups = GROUPS.map(g => ({
    ...g,
    items: list.filter(a => groupOf(a) === g.id && (!q || plain(`${nameOf(a)} ${NAMES[a.id]?.[1] || ''} ${a.title} ${a.description} ${g.title}`).includes(q)))
      .sort((a, b) => a.order - b.order),
  })).filter(g => g.items.length && (q || categoryFilter === 'ALL' || categoryFilter === g.id));

  const share = (a: AppCard) => {
    const url = a.url.startsWith('http') ? a.url : `https://dekiemtraso.com/${a.url.replace(/^\//, '')}`;
    navigator.clipboard?.writeText(url).then(() => { setCopied(a.id); window.setTimeout(() => setCopied(''), 1800); }).catch(() => {});
  };
  const actions = (a: AppCard, mau: string) => {
    const file = APP_DOWNLOAD_LINKS[a.id]?.zip || APP_DOWNLOAD_LINKS[a.id]?.exe;
    const trangWeb = a.id === 'tron-de-kiem-tra-pro' ? '/tron-de/' : '';
    return (
      <span className="flex items-center gap-1 shrink-0">
        {isAdmin && <button type="button" onClick={() => share(a)} className="h-11 px-2 text-[15px] text-slate-700 hover:underline cursor-pointer">{copied === a.id ? 'Đã chép' : 'Chép link'}</button>}
        {a.id === 'smart-listening-pro' && <a href="https://nghe.dekiemtraso.com" target="_blank" rel="noopener noreferrer" className="h-11 px-2 inline-flex items-center text-[15px] font-bold text-[#1d4ed8] hover:underline">Bản web</a>}
        {file && <a href={file} aria-label={`Tải ${nameOf(a)} về máy`} title="Tải về máy" className="w-11 h-11 grid place-items-center rounded-lg border-2 border-slate-300 bg-white text-[#10245c] hover:border-[#1d4ed8]"><Download className="w-5 h-5" /></a>}
        {/* Công cụ có trang web riêng hoặc ở địa chỉ khác thì mở tab mới */}
        {trangWeb ? <a href={trangWeb} target="_blank" rel="noopener noreferrer" aria-label={`Mở ${nameOf(a)}`} style={{ background: mau }} className="h-11 px-4 inline-flex items-center rounded-lg text-white text-base font-bold hover:brightness-110 cursor-pointer whitespace-nowrap">Mở</a>
          : ['trolyGVCN', 'studio-ai-anh-the-hang-loat'].includes(a.id) ? <a href={a.url} target="_blank" rel="noopener noreferrer" aria-label={`Mở ${nameOf(a)}`} style={{ background: mau }} className="h-11 px-4 inline-flex items-center rounded-lg text-white text-base font-bold hover:brightness-110 cursor-pointer whitespace-nowrap">Mở</a>
          : <button type="button" onClick={() => onOpenAppModal(a)} aria-label={`Mở ${nameOf(a)}`} style={{ background: mau }} className="h-11 px-4 rounded-lg text-white text-base font-bold hover:brightness-110 cursor-pointer">Mở</button>}
      </span>
    );
  };

  return (
    <div id="kho-cong-cu-section" className="max-w-6xl mx-auto px-4 py-6 sm:py-9 text-slate-900">
      <div className="rounded-2xl border border-[#cddcf6] bg-gradient-to-br from-white via-[#eef4ff] to-[#dbe8ff] p-5 sm:p-8">
        <span className="nhan-vang">CÁC TIỆN ÍCH CHO GIÁO VIÊN</span>
        <h1 className="mt-3 text-[32px] sm:text-5xl font-black leading-tight"><span className="text-[#10245c]">Công cụ soạn đề</span> <span className="text-[#1d4ed8]">và giáo án</span></h1>
        <p className="mt-2 text-lg text-[#1e293b] max-w-[62ch]">Tạo đề, trộn đề và soạn giáo án rồi xuất ra Word. Dùng thử 5 lượt trên web, chưa cần cài đặt.</p>

        <label className="relative block mt-5 max-w-xl">
          <span className="sr-only">Tìm công cụ</span>
          <Search className="absolute left-4 top-4 w-6 h-6 text-[#1d4ed8]" />
          <input type="search" value={searchQuery} onChange={e => onSearchQueryChange(e.target.value)} placeholder="Tìm môn học hoặc công cụ" className="w-full h-14 pl-13 pr-4 rounded-xl border-2 border-[#1d4ed8] bg-white text-lg placeholder:text-slate-500" style={{ paddingLeft: 52 }} />
        </label>
      </div>

      <div className="luoi-tab mt-5" role="group" aria-label="Lọc theo nhóm">
        {[{ id: 'ALL', tab: 'Tất cả', mau: '#10245c' }, ...GROUPS].map(g => (
          <button key={g.id} type="button" aria-pressed={!q && categoryFilter === g.id} onClick={() => { onSearchQueryChange(''); onCategoryFilterChange(g.id); }}
            className="tab-mau" style={color(g.mau)}>{g.tab}</button>
        ))}
      </div>

      {groups.map(g => (
        <section key={g.id} className="mt-7">
          <div className="thanh-muc" style={color(g.mau)}>
            <h2 className="text-xl sm:text-2xl font-extrabold">{g.title}</h2>
            {g.note && <p className="text-base text-white">{g.note}</p>}
          </div>
          <ul className={`hop-muc grid gap-x-10 sm:grid-cols-2 ${g.rows ? 'lg:grid-cols-3' : ''}`}>
            {g.items.map((a, i) => (
              <li key={a.id} className="flex items-center justify-between gap-3 py-3 border-b border-[#e2eaf8] min-w-0">
                <span className="flex items-center gap-3 min-w-0">
                  <span className="so-to max-sm:!hidden" style={color(g.mau)} aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                  <span className="min-w-0">
                    <span className="font-bold text-lg leading-snug text-[#10245c]">{nameOf(a)}</span>
                    {!g.rows && isFree(a) && g.id !== 'HOC_SINH' && <span className="ml-2 text-base font-bold text-emerald-800">Miễn phí</span>}
                    {!g.rows && <span className="block text-base text-slate-700">{NAMES[a.id]?.[1] || a.description}</span>}
                  </span>
                </span>
                {actions(a, g.mau)}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {!groups.length && <p className="py-12 text-slate-700 text-lg">Không có công cụ nào khớp “{searchQuery}”. <button type="button" onClick={() => onSearchQueryChange('')} className="text-[#1d4ed8] font-bold underline cursor-pointer">Xem tất cả</button></p>}

      <ThongKe loai="gv" className="mt-12" />
      <section className="mt-6 rounded-2xl bg-white border-2 border-[#1d4ed8] p-5">
        <h2 className="text-xl font-extrabold text-[#10245c]">Dùng lâu dài</h2>
        <p className="mt-1 text-lg text-slate-700 max-w-[75ch]">Tải bản cài về máy, giải nén bằng mật khẩu <b className="text-slate-900">123</b>, rồi gửi mã máy để kích hoạt. Cần giúp thì nhắn Zalo <a href={BRAND.zaloUrl} target="_blank" rel="noopener noreferrer" className="text-[#1d4ed8] font-bold hover:underline">{BRAND.phone}</a>.</p>
        <button type="button" onClick={() => onOpenAuthModal('teacher')} className="nut-chinh mt-3">Đăng ký, kích hoạt</button>
      </section>
    </div>
  );
};
