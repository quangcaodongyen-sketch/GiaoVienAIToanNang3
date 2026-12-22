export interface AppCard {
  id: string;
  title: string;
  description: string;
  image: string;
  url: string;
  category: string;
  levelBadge?: 'THCS' | 'THPT' | 'TIỂU HỌC' | 'CV 5512' | 'TIỆN ÍCH';
  badge?: string;
  active: boolean;
  featured: boolean;
  order: number;
  version?: string;
  updatedAt?: string;
}

export const apps: AppCard[] = [
  // ==================== TRỘN ĐỀ KIỂM TRA CÁC MÔN PRO (CHUẨN BGD&ĐT) ====================
  {
    id: "tron-de-kiem-tra-pro",
    title: "TRỘN ĐỀ KIỂM TRA CÁC MÔN PRO",
    description: "Trộn và hoán vị đề thi mọi môn học (Toán, KHTN, Lý, Hóa, Sinh, Anh, Văn, Sử, Địa, Tin...) chuẩn Bộ GD&ĐT. Bảo toàn 100% công thức MathType/OMML native và hình vẽ vector. Tùy chọn đảo/khóa nhóm câu linh hoạt, sinh N mã đề kèm Bảng đáp án song song và Ma trận hoán vị.",
    image: "/tronde_pro_banner.png",
    url: "#tron-de-kiem-tra-pro",
    category: "CÔNG CỤ TẠO ĐỀ & TRỘN ĐỀ",
    levelBadge: "TIỆN ÍCH",
    badge: "MỚI NHẤT PRO",
    active: true,
    featured: true,
    order: 1,
    version: "6.0.0",
    updatedAt: "20/12/2026"
  },

  // ==================== STUDIO AI: CHỈNH SỬA & LÀM ẢNH THẺ HÀNG LOẠT ====================
  {
    id: "studio-ai-anh-the-hang-loat",
    title: "STUDIO AI - LÀM ẢNH THẺ HÀNG LOẠT",
    description: "Chỉnh sửa ảnh thẻ học sinh và giáo viên hàng loạt: Tự xoay thẳng mặt, căn chuẩn tỷ lệ 68%, khử sạch viền phông xanh, thay trang phục vest/sơ mi, xóa vật thể và xếp khổ in 10x15cm, A4 chuẩn 300 DPI.",
    image: "/anh_the_studio.jpg",
    url: "/anhthe/",
    category: "TIỆN ÍCH SƯ PHẠM",
    levelBadge: "TIỆN ÍCH",
    badge: "ADMIN VIP",
    active: true,
    featured: true,
    order: 0
  },

  // ==================== KHO ĐỀ CƯƠNG, BÀI TẬP & ĐỀ THI HSG TIẾNG ANH 8-9 ====================
  {
    id: "bo-on-thi-hsg-tieng-anh-8-9",
    title: "ĐỀ CƯƠNG, BÀI TẬP & 94 ĐỀ HSG ANH 8–9",
    description: "Kho Đề cương lộ trình 20 tuần, 24 Chuyên đề, 1.752 câu Trắc nghiệm có giải thích, 1.188 câu Word Form & 94 Đề HSG (61 Lớp 8 + 33 Lớp 9). Tải về đúng mẫu Word (.docx) hoặc làm trực tiếp online!",
    image: "/taode_tienganh.png",
    url: "#hsg",
    category: "ĐỀ KIỂM TRA CẤP THCS (CV 7991)",
    levelBadge: "THCS",
    badge: "WORD + ONLINE",
    active: true,
    featured: true,
    order: 0,
    version: "2026.12",
    updatedAt: "22/12/2026"
  },

  // ==================== KHO ĐỀ KIỂM TRA 15 PHÚT TIẾNG ANH THCS (50 MÃ ĐỀ / KHỐI) ====================
  {
    id: "kho-de-15p-tienganh-online",
    title: "KHO ĐỀ 15 PHÚT ANH THCS (50 MÃ/KHỐI)",
    description: "Kho 2.400 mã đề kiểm tra 15 phút Tiếng Anh THCS (Lớp 6, 7, 8, 9 - Global Success), mỗi khối 50 mã đề độc lập (601-650, 701-750, 801-850, 901-950). Làm online sôi động chấm điểm ngay hoặc tải từng mã đề Word (.docx) chuẩn mẫu 3 trang kèm Phiếu TLTN!",
    image: "/taode_15p_tienganh.png",
    url: "/15phut",
    category: "ĐỀ KIỂM TRA CẤP THCS (CV 7991)",
    levelBadge: "THCS",
    badge: "MIỄN PHÍ • 50 MÃ",
    active: true,
    featured: true,
    order: 0
  },

  // ==================== HỌC TỪ VỰNG TIẾNG ANH THCS (6 - 9) & THPT ADMIN ====================
  {
    id: "hoc-tu-vung-tieng-anh-6-12",
    title: "SIÊU TRÍ NHỚ TỪ VỰNG THCS (6 - 9)",
    description: "Học từ vựng Tiếng Anh Lớp 6 - 9 (Global Success) siêu tốc qua Flashcard 3D, Nhạc Chant sôi động, 11 game trí tuệ, phát âm AI bản xứ và theo dõi học sinh cho giáo viên. (Khối 10 - 12 dành riêng cho Admin).",
    image: "/trolygvnn.jpg",
    url: "/hocsinh",
    category: "HỌC TỪ VỰNG & LUYỆN THI",
    levelBadge: "THCS",
    badge: "MIỄN PHÍ 100%",
    active: true,
    featured: true,
    order: 0
  },


  // ==================== CÔNG CỤ CHỦ LỰC: NĂNG LỰC SỐ & AI ====================
  {
    id: "tichhop-nls-ai-thcs",
    title: "NLS & AI GIÁO VIÊN (CV 5512)",
    description: "Tự động bổ sung Năng lực số, STEM, AI và Giáo dục hòa nhập vào giáo án chuẩn CV 5512 cho cấp THCS và THPT.",
    image: "/giaoanNLS.png",
    url: "#nls-ai",
    category: "GIÁO ÁN & NLS (5512)",
    levelBadge: "CV 5512",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: true,
    order: 1
  },

  // ==================== NHÓM TIỂU HỌC: BÁM SÁT THÔNG TƯ 27/2020 ====================
  {
    id: "tao-de-tieng-anh-tieu-hoc",
    title: "TẠO ĐỀ ANH TIỂU HỌC (TT 27)",
    description: "Tạo đề kiểm tra Tiếng Anh 4 kỹ năng Tiểu Học (Lớp 1-5 Global Success) chuẩn Thông tư 27 kèm Ma trận 4 mức độ, bản đặc tả, audio script và phiếu nhận xét.",
    image: "/taode_tienganh_tieuhoc.png",
    url: "#taode-tienganh-tieuhoc",
    category: "ĐỀ KIỂM TRA TIỂU HỌC (TT 27)",
    levelBadge: "TIỂU HỌC",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: true,
    order: 2
  },
  {
    id: "tao-de-tieng-viet-tieu-hoc",
    title: "TẠO ĐỀ TIẾNG VIỆT TIỂU HỌC (TT 27)",
    description: "Tạo đề kiểm tra Tiếng Việt Tiểu Học (Lớp 1-5) chuẩn Thông tư 27 gồm Đọc thành tiếng, Đọc hiểu, Chính tả, Tập làm văn kèm Ma trận và Bản đặc tả.",
    image: "/taode_tiengviet_tieuhoc.png",
    url: "#taode-tiengviet-tieuhoc",
    category: "ĐỀ KIỂM TRA TIỂU HỌC (TT 27)",
    levelBadge: "TIỂU HỌC",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: true,
    order: 2
  },

  // ==================== NHÓM 1: CẤP THCS (CV 7991) ====================
  {
    id: "tao-de-tieng-anh-thcs",
    title: "TẠO ĐỀ ANH THCS (CV 7991)",
    description: "Tạo đề kiểm tra Tiếng Anh 4 kỹ năng THCS kèm ma trận, bản đặc tả, audio script và đáp án chi tiết.",
    image: "/taode_tienganh.png",
    url: "#tao-de-tieng-anh",
    category: "ĐỀ KIỂM TRA CẤP THCS (CV 7991)",
    levelBadge: "THCS",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: true,
    order: 3
  },
  {
    id: "tao-de-15p-tienganh",
    title: "TẠO ĐỀ 15P ANH THCS (CV 7991)",
    description: "Công cụ tạo đề kiểm tra 15 phút trắc nghiệm Tiếng Anh nội bộ dành riêng cho Quản trị viên (Admin).",
    image: "/taode_15p_tienganh.png",
    url: "#tao-de-15p-tienganh",
    category: "ĐỀ KIỂM TRA CẤP THCS (CV 7991)",
    levelBadge: "THCS",
    badge: "NỘI BỘ ADMIN",
    active: true,
    featured: true,
    order: 3
  },
  {
    id: "tao-de-toan-thcs",
    title: "TẠO ĐỀ TOÁN THCS (CV 7991)",
    description: "Tạo đề kiểm tra Toán THCS kèm ma trận, bản đặc tả và công thức toán học chuẩn.",
    image: "/taode_toan.png",
    url: "#tao-de-toan",
    category: "ĐỀ KIỂM TRA CẤP THCS (CV 7991)",
    levelBadge: "THCS",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: false,
    order: 4
  },
  {
    id: "tao-de-van-thcs",
    title: "TẠO ĐỀ NGỮ VĂN THCS (CV 7991)",
    description: "Tạo đề kiểm tra Ngữ văn THCS gồm phần Đọc hiểu ngoài SGK và Viết văn kèm hướng dẫn chấm.",
    image: "/taode_van.png",
    url: "#tao-de-van",
    category: "ĐỀ KIỂM TRA CẤP THCS (CV 7991)",
    levelBadge: "THCS",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: false,
    order: 5
  },
  {
    id: "tao-de-khtn-thcs",
    title: "TẠO ĐỀ KHOA HỌC TỰ NHIÊN THCS (CV 7991)",
    description: "Tạo đề kiểm tra Khoa học tự nhiên THCS tích hợp phân môn Vật lí, Hóa học và Sinh học.",
    image: "/taode_khtn.png",
    url: "#tao-de-khtn",
    category: "ĐỀ KIỂM TRA CẤP THCS (CV 7991)",
    levelBadge: "THCS",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: false,
    order: 6
  },
  {
    id: "tao-de-sudia-thcs",
    title: "TẠO ĐỀ LỊCH SỬ & ĐỊA LÍ THCS (CV 7991)",
    description: "Tạo đề kiểm tra Lịch sử & Địa lí THCS cân đối kiến thức hai phân môn kèm đáp án chi tiết.",
    image: "/taode_sudia.png",
    url: "#tao-de-sudia",
    category: "ĐỀ KIỂM TRA CẤP THCS (CV 7991)",
    levelBadge: "THCS",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: false,
    order: 7
  },
  {
    id: "tao-de-lich-su-thcs",
    title: "TẠO ĐỀ LỊCH SỬ THCS (CV 7991)",
    description: "Tạo đề Lịch sử THCS chuẩn Công văn 7991 (12 TN + 4 Đúng/Sai tư liệu + 2 Tự luận), Ma trận 18 cột, Bản đặc tả 13 cột có dòng Tổng, phân bổ chuẩn % theo số tiết PPCT 78 bài SGK Kết nối tri thức.",
    image: "/taode_lichsu_thcs.png",
    url: "#tao-de-lichsu-thcs",
    category: "ĐỀ KIỂM TRA CẤP THCS (CV 7991)",
    levelBadge: "THCS",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: true,
    order: 7.5
  },
  {
    id: "tao-de-dia-li-thcs",
    title: "TẠO ĐỀ ĐỊA LÍ THCS (CV 7991)",
    description: "Tạo đề Địa lí THCS chuẩn Công văn 7991 (12 TN + 3 Đúng/Sai + 2 Điền số + 2 Tự luận), Ma trận 16 cột 3 tầng, Bản đặc tả 8 cột có dòng Tổng, tự động tạo theo Phụ lục 3 & PPCT SGK Kết nối tri thức.",
    image: "/taode_diali_thcs.png",
    url: "#tao-de-dia-li-thcs",
    category: "ĐỀ KIỂM TRA CẤP THCS (CV 7991)",
    levelBadge: "THCS",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: true,
    order: 7.6
  },
  {
    id: "tao-de-gdcd-thcs",
    title: "TẠO ĐỀ GIÁO DỤC CÔNG DÂN THCS (CV 7991)",
    description: "Tạo đề kiểm tra Giáo dục công dân THCS trắc nghiệm và câu hỏi xử lý tình huống thực tế.",
    image: "/taode_gdcd.png",
    url: "#tao-de-gdcd",
    category: "ĐỀ KIỂM TRA CẤP THCS (CV 7991)",
    levelBadge: "THCS",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: false,
    order: 8
  },
  {
    id: "tao-de-tin-thcs",
    title: "TẠO ĐỀ TIN HỌC THCS (CV 7991)",
    description: "Chuẩn Công văn 7991: 12 MCQ (3A-3B-3C-3D), 2 Đúng/Sai, 4 TL ngắn, 2 Tự luận và Biên bản phản biện 1 trang A4.",
    image: "/taode_tin.png",
    url: "#tao-de-tin",
    category: "ĐỀ KIỂM TRA CẤP THCS (CV 7991)",
    levelBadge: "THCS",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: false,
    order: 9
  },
  {
    id: "tao-de-cn-thcs",
    title: "TẠO ĐỀ CÔNG NGHỆ THCS (CV 7991)",
    description: "Tạo đề kiểm tra Công nghệ THCS bám sát chương trình giáo dục phổ thông hiện hành.",
    image: "/taode_cn.png",
    url: "#tao-de-cn",
    category: "ĐỀ KIỂM TRA CẤP THCS (CV 7991)",
    levelBadge: "THCS",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: false,
    order: 10
  },
  {
    id: "tao-de-gddp-thcs",
    title: "TẠO ĐỀ GIÁO DỤC ĐỊA PHƯƠNG THCS (CV 7991)",
    description: "Chuẩn Công văn 7991: 5 Mẫu đề kiểm tra đa dạng (20 TN + 3 TL, 16 TN + 2 TL, 12 TN + 3 TL, 100% TN). Nạp 100% ngữ liệu tỉnh Hà Giang & Tuyên Quang Lớp 6, 7, 8, 9 kèm Ma trận, Bản đặc tả & Biên bản phản biện.",
    image: "/taode_gddp_thcs.png",
    url: "#tao-de-gddp-thcs",
    category: "ĐỀ KIỂM TRA CẤP THCS (CV 7991)",
    levelBadge: "THCS",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: true,
    order: 10.1
  },
  {
    id: "tao-de-hdtn-thcs",
    title: "TẠO ĐỀ HOẠT ĐỘNG TRẢI NGHIỆM THCS (CV 7991)",
    description: "Chuẩn Công văn 7991: Toàn bộ 3 mạch nội dung Hoạt động trải nghiệm, hướng nghiệp Lớp 6, 7, 8, 9 SGK Kết nối tri thức. Tự động tính điểm thời gian thực, cân bằng 10.0đ, Ma trận 3 tầng & Bộ xuất All-in-One.",
    image: "/taode_hdtn_thcs.png",
    url: "#tao-de-hdtn-thcs",
    category: "ĐỀ KIỂM TRA CẤP THCS (CV 7991)",
    levelBadge: "THCS",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: true,
    order: 10.2
  },
  {
    id: "sinhdebienthe",
    title: "SINH ĐỀ BIẾN THỂ (AI PRO)",
    description: "Phân tích đề gốc để sinh ngay 3 đề biến thể tương đương chống sao chép trong phòng kiểm tra.",
    image: "/sinhdebientheVIP.png",
    url: "#sinh-de-bien-the",
    category: "ĐỀ KIỂM TRA CẤP THCS (CV 7991)",
    levelBadge: "THCS",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: true,
    order: 11
  },

  // ==================== NHÓM 2: CẤP THPT (ĐỊNH DẠNG MỚI 2025+) ====================
  {
    id: "tao-de-tieng-anh-thpt",
    title: "TẠO ĐỀ ANH THPT (2025+)",
    description: "Tạo đề kiểm tra Tiếng Anh THPT định dạng mới kèm ma trận, bản đặc tả và đáp án chi tiết.",
    image: "/taode_tienganh_thpt.png",
    url: "#tao-de-tieng-anh-thpt",
    category: "ĐỀ KIỂM TRA CẤP THPT (2025+)",
    levelBadge: "THPT",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: true,
    order: 12
  },
  {
    id: "tao-de-toan-thpt",
    title: "TẠO ĐỀ TOÁN THPT (2025+)",
    description: "Tạo đề kiểm tra Toán THPT cấu trúc mới gồm 3 phần trắc nghiệm kèm ma trận và đáp án.",
    image: "/taode_toan_thpt.png",
    url: "#tao-de-toan-thpt",
    category: "ĐỀ KIỂM TRA CẤP THPT (2025+)",
    levelBadge: "THPT",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: true,
    order: 13
  },
  {
    id: "tao-de-van-thpt",
    title: "TẠO ĐỀ VĂN THPT (2025+)",
    description: "Tạo đề kiểm tra Ngữ văn THPT với ngữ liệu ngoài SGK, đọc hiểu và viết văn kèm biểu điểm.",
    image: "/taode_nguvan_thpt.png",
    url: "#tao-de-van-thpt",
    category: "ĐỀ KIỂM TRA CẤP THPT (2025+)",
    levelBadge: "THPT",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: false,
    order: 14
  },
  {
    id: "tao-de-vatli-thpt",
    title: "TẠO ĐỀ VẬT LÍ THPT (2025+)",
    description: "Tạo đề kiểm tra Vật lí THPT định dạng mới gồm trắc nghiệm nhiều lựa chọn và đúng/sai.",
    image: "/taode_vatli_thpt.png",
    url: "#tao-de-vatli-thpt",
    category: "ĐỀ KIỂM TRA CẤP THPT (2025+)",
    levelBadge: "THPT",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: false,
    order: 15
  },
  {
    id: "tao-de-hoahoc-thpt",
    title: "TẠO ĐỀ HÓA HỌC THPT (2025+)",
    description: "Tạo đề kiểm tra Hóa học THPT cấu trúc mới kèm ma trận, bản đặc tả và bảng đáp án.",
    image: "/taode_hoahoc_thpt.png",
    url: "#tao-de-hoahoc-thpt",
    category: "ĐỀ KIỂM TRA CẤP THPT (2025+)",
    levelBadge: "THPT",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: false,
    order: 16
  },
  {
    id: "tao-de-sinhhoc-thpt",
    title: "TẠO ĐỀ SINH HỌC THPT (2025+)",
    description: "Tạo đề kiểm tra Sinh học THPT định dạng mới gồm trắc nghiệm và câu hỏi trả lời ngắn.",
    image: "/taode_sinhhoc_thpt.png",
    url: "#tao-de-sinhhoc-thpt",
    category: "ĐỀ KIỂM TRA CẤP THPT (2025+)",
    levelBadge: "THPT",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: false,
    order: 17
  },
  {
    id: "tao-de-tin-thpt",
    title: "TẠO ĐỀ TIN HỌC THPT (2025+)",
    description: "Tạo đề kiểm tra Tin học THPT theo định hướng Khoa học máy tính và Tin học ứng dụng.",
    image: "/taode_tinhoc_thpt.png",
    url: "#tao-de-tin-thpt",
    category: "ĐỀ KIỂM TRA CẤP THPT (2025+)",
    levelBadge: "THPT",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: false,
    order: 18
  },
  {
    id: "tao-de-lichsu-thpt",
    title: "TẠO ĐỀ LỊCH SỬ THPT (2025+)",
    description: "Tạo đề kiểm tra Lịch sử THPT định dạng mới với các chủ đề lịch sử Việt Nam và thế giới.",
    image: "/taode_lichsu_thpt.png",
    url: "#tao-de-lichsu-thpt",
    category: "ĐỀ KIỂM TRA CẤP THPT (2025+)",
    levelBadge: "THPT",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: false,
    order: 19
  },
  {
    id: "tao-de-diali-thpt",
    title: "TẠO ĐỀ ĐỊA LÍ THPT (2025+)",
    description: "Tạo đề kiểm tra Địa lí THPT định dạng mới kết hợp lý thuyết và kỹ năng sử dụng Atlat.",
    image: "/taode_diali_thpt.png",
    url: "#tao-de-diali-thpt",
    category: "ĐỀ KIỂM TRA CẤP THPT (2025+)",
    levelBadge: "THPT",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: false,
    order: 20
  },
  {
    id: "tao-de-gdktpl-thpt",
    title: "TẠO ĐỀ GDKT & PL THPT (2025+)",
    description: "Tạo đề kiểm tra Giáo dục kinh tế & Pháp luật THPT với các tình huống pháp lý thực tiễn.",
    image: "/taode_gdktpl_thpt.png",
    url: "#tao-de-gdktpl-thpt",
    category: "ĐỀ KIỂM TRA CẤP THPT (2025+)",
    levelBadge: "THPT",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: false,
    order: 21
  },
  {
    id: "tao-de-cn-thpt",
    title: "TẠO ĐỀ CÔNG NGHỆ THPT (2025+)",
    description: "Tạo đề kiểm tra Công nghệ THPT theo định hướng Công nghiệp và Nông nghiệp.",
    image: "/taode_congnghe_thpt.png",
    url: "#tao-de-cn-thpt",
    category: "ĐỀ KIỂM TRA CẤP THPT (2025+)",
    levelBadge: "THPT",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: false,
    order: 22
  },

  // ==================== NHÓM 3: BÀI GIẢNG SỐ & TIỆN ÍCH ====================
  {
    id: "smart-listening-pro",
    title: "TẠO BÀI NGHE MP3 (SMART LISTENING)",
    description: "Chuyển văn bản tiếng Anh thành file nghe MP3 giọng bản ngữ chuẩn kèm chuông hiệu lệnh.",
    image: "/smart_listening_icon.png",
    url: "#smart-listening",
    category: "BÀI GIẢNG & TIỆN ÍCH",
    levelBadge: "TIỆN ÍCH",
    badge: "PHIÊN BẢN PRO",
    active: true,
    featured: true,
    order: 23
  },
  {
    id: "mathstudio-pro",
    title: "ĐINH THÀNH MATHSTUDIO (MATHPIX SANG WORD)",
    description: "Công cụ thử nghiệm nội bộ dành cho Admin. Chuyển đổi Mathpix LaTeX sang Word Equation.",
    image: "/congthucmathtype.jpg",
    url: "#mathstudio",
    category: "BÀI GIẢNG & TIỆN ÍCH",
    levelBadge: "TIỆN ÍCH",
    badge: "NỘI BỘ ADMIN",
    active: true,
    featured: false,
    order: 24
  },
  {
    id: "chuanhoavanbanvip",
    title: "CHUẨN HÓA VĂN BẢN (NĐ 30)",
    description: "Căn lề, chèn Quốc hiệu, khung ký tên tham khảo dành cho giáo viên Nghị định 30/2020 trong Word.",
    image: "/chuanhoavanbanvip.jpg",
    url: "#chuan-hoa-vb",
    category: "BÀI GIẢNG & TIỆN ÍCH",
    levelBadge: "TIỆN ÍCH",
    badge: "MIỄN PHÍ",
    active: true,
    featured: false,
    order: 25
  },
  {
    id: "screen-record-v2",
    title: "QUAY MÀN HÌNH (SCREEN RECORD)",
    description: "Quay màn hình bài giảng Full HD sắc nét, khử tạp âm và hiệu ứng chuột Spotlight.",
    image: "/screenrecord_banner.png",
    url: "#screen-record",
    category: "BÀI GIẢNG & TIỆN ÍCH",
    levelBadge: "TIỆN ÍCH",
    badge: "MIỄN PHÍ",
    active: true,
    featured: false,
    order: 26
  },
  {
    id: "TACH-GOP-PDF",
    title: "TÁCH - GỘP PDF (PDF SUITE)",
    description: "Tách trang, gộp nhiều giáo án PDF tốc độ cao và tự động lọc sạch các trang trắng.",
    image: "/tachgoppdf.jpg",
    url: "#tach-gop-pdf",
    category: "BÀI GIẢNG & TIỆN ÍCH",
    levelBadge: "TIỆN ÍCH",
    badge: "MIỄN PHÍ",
    active: true,
    featured: false,
    order: 27
  },
  {
    id: "dinhthanh-cleaner-pro",
    title: "DỌN RÁC MÁY TÍNH (CLEANER)",
    description: "Dọn sạch rác Zalo, temp phình ổ C và giải phóng RAM, giúp máy tính chạy êm mượt.",
    image: "/cleaner_pro_banner.png",
    url: "#cleaner-pro",
    category: "BÀI GIẢNG & TIỆN ÍCH",
    levelBadge: "TIỆN ÍCH",
    badge: "MIỄN PHÍ",
    active: true,
    featured: false,
    order: 28
  },
  {
    id: "trolyGVCN",
    title: "TRỢ LÝ CHỦ NHIỆM (GVCN)",
    description: "Tự động sinh nhận xét học sinh định kỳ, biên bản họp phụ huynh và quản lý nề nếp lớp học.",
    image: "/trolygvnn.jpg",
    url: "https://tro-ly-gvcn.vercel.app/",
    category: "BÀI GIẢNG & TIỆN ÍCH",
    levelBadge: "TIỆN ÍCH",
    badge: "MIỄN PHÍ",
    active: true,
    featured: false,
    order: 29
  }
];
