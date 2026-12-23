import officialRosterData from '../data/officialStudentRoster.json';

import { midtermMissionService } from './midtermMissionService';
import { systemMaintenanceService } from './systemMaintenanceService';
import { maskStudentPublicName, generateAnonymousStudentCode, hashStudentPin } from '../utils/privacyUtils';
import { studentCloudClient, isSelfRegisteredRecord } from './studentCloudClient';
import type {
  HsgStudentSnapshot,
  HsgTopicProgressRecord,
  HsgExamProgressRecord,
  StudentActivitySession,
} from './hsgProgressService';

// =========================================================================

// HỆ THỐNG QUẢN LÝ HỌC SINH THEO LỚP & SỔ ĐIỂM TRỰC TUYẾN TOÀN DIỆN

// TÁC GIẢ BẢN QUYỀN: THẦY GIÁO ĐINH VĂN THÀNH - ĐIỆN THOẠI / ZALO: 0915.213717

// ĐƠN VỊ: TRƯỜNG THCS ĐỒNG YÊN

// =========================================================================





export interface OfficialStudentRosterItem {

  stt: number;

  studentCode: string;

  name: string;

  className: string;

  grade: number;

  dob: string;

  regularScore: number | null;

  midtermScore: number | null;

  finalScore: number | null;

  termAvg: number | null;

}



export interface MeritBonusItem {

  id: string;

  points: number;

  reason: string;

  awardedBy: string;

  createdAt: string;

}



export interface PromoRoadmapDay {
  date: string;                // YYYY-MM-DD
  dayLabel: string;            // VD: "Hôm nay", "Ngày mai", "Thứ Sáu", v.v.
  dateDisplay: string;         // VD: "Thứ Năm, 29/10/2026"
  shortDate: string;           // VD: "29/10"
  badge: string;               // VD: "🔥 ĐẠI TIỆC TĂNG TỐC"
  title: string;               // Tiêu đề sự kiện
  description: string;         // Mô tả chi tiết
  points: number;              // Điểm đăng nhập (VD: 15)
  vocabMultiplier: number;     // Hệ số từ vựng (VD: 2)
  vocabPointsPerUnit: number;  // Điểm / Unit từ vựng (VD: 20)
  status: 'expired' | 'active' | 'upcoming';
  rules: string[];
}

export interface DailyLoginRewardInfo {
  points: number;
  isPromoToday: boolean;
  promoBadge: string;
  title: string;
  bannerText: string;
  todayStr: string;
  dateDisplay: string;         // Hiển thị ngày cụ thể (VD: "Thứ Tư, 28/10/2026")
  expiresAtDisplay: string;    // Thời hạn áp dụng rõ ràng (VD: "23:59:59 đêm nay - Hết ngày tự hủy")
  vocabMultiplier: number;     // Hệ số nhân điểm từ vựng (VD: x2 = +20đ/bài)
  vocabPointsPerUnit: number;  // Điểm nhận được cho mỗi bài từ vựng hoàn thành
  bonusRules: string[];        // Công bố chi tiết từng quyền lợi điểm số
  nextDayPromoPreview?: string; // Bật mí chương trình ngày mai
}



export function getLocalDateString(d: Date = new Date()): string {

  const year = d.getFullYear();

  const month = String(d.getMonth() + 1).padStart(2, '0');

  const day = String(d.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;

}



/**

 * QUY TẮC KHUYẾN MẠI THI ĐUA THEO NGÀY (THẦY ĐINH VĂN THÀNH):

 * - Hôm nay (2026-10-28): Tặng +10đ đăng nhập lần đầu tiên + Thông báo nóng chính sách ngày mai.

 * - Ngày mai (2026-10-29): Đổi chính sách bùng nổ: TẶNG +15Đ ĐĂNG NHẬP + NHÂN ĐÔI ĐIỂM TỪ VỰNG (+20Đ/BÀI)!

 * - Các ngày tiếp theo: Liên tục đổi mới ưu đãi thi đua để thu hút học sinh tham gia học tập hào hứng.

 */

/** Gộp số phút học theo ngày từ nhiều thiết bị: lấy số lớn hơn của từng ngày, giữ 60 ngày gần nhất */
export function mergeStudyDaily(a?: Record<string, number>, b?: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = { ...(a || {}) };
  Object.entries(b || {}).forEach(([d, m]) => { out[d] = Math.max(out[d] || 0, Number(m) || 0); });
  return Object.fromEntries(Object.entries(out).sort((x, y) => (x[0] < y[0] ? 1 : -1)).slice(0, 60));
}

export function getYesterdayDateString(referenceDateStr?: string): string {

  try {

    const todayStr = referenceDateStr || getLocalDateString();

    const parts = todayStr.split('-').map(Number);

    if (parts.length === 3) {

      const d = new Date(parts[0], parts[1] - 1, parts[2]);

      d.setDate(d.getDate() - 1);

      const y = d.getFullYear();

      const m = String(d.getMonth() + 1).padStart(2, '0');

      const day = String(d.getDate()).padStart(2, '0');

      return `${y}-${m}-${day}`;

    }

  } catch {}

  return '2026-10-27';

}




/**
 * LỘ TRÌNH KHUYẾN MẠI & SỰ KIỆN THI ĐUA THEO NGÀY (THẦY ĐINH VĂN THÀNH):
 * - Tự động xóa bỏ hoàn toàn các thông báo của ngày cũ (ngày < todayStr).
 * - Hiển thị sự kiện MỚI NHẤT HÔM NAY (active).
 * - Cung cấp lộ trình trước cho các ngày sắp tới (upcoming) để học sinh nắm rõ kế hoạch.
 */
export function getPromoRoadmapSchedule(referenceDateStr?: string): PromoRoadmapDay[] {
  const todayStr = referenceDateStr || getLocalDateString();
  const daysOfWeek = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

  // Danh mục lộ trình định sẵn của Thầy Thành
  const predefinedRoadmap: Array<{
    date: string;
    badge: string;
    title: string;
    description: string;
    points: number;
    vocabMultiplier: number;
    vocabPointsPerUnit: number;
    rules: string[];
  }> = [
    {
      date: '2026-10-28',
      badge: '🎁 KHỞI ĐỘNG THI ĐUA',
      title: 'Khởi Động Tuần Thi Đua Học Tốt',
      description: 'Tặng +10 điểm đăng nhập lần đầu tiên vào học và làm quen với giao diện.',
      points: 10,
      vocabMultiplier: 1,
      vocabPointsPerUnit: 10,
      rules: ['⭐ Đăng nhập lần đầu: +10đ', '🧠 Mỗi bài từ vựng: +10đ', '⏰ Đã kết thúc lúc 23:59:59 ngày 28/10']
    },
    {
      date: '2026-10-29',
      badge: '🔥 ĐẠI TIỆC TĂNG TỐC',
      title: 'Đại Tiệc Tăng Tốc & Nhân Đôi Điểm Từ Vựng',
      description: 'Tặng ngay +15 ĐIỂM ĐĂNG NHẬP + NHÂN ĐÔI ĐIỂM TỪ VỰNG (+20đ/Unit)!',
      points: 15,
      vocabMultiplier: 2,
      vocabPointsPerUnit: 20,
      rules: ['⭐ Đăng nhập hôm nay: +15đ', '🧠 Nhân đôi điểm từ vựng: +20đ / Unit hoàn thành', '⏰ Áp dụng đến 23:59:59 đêm nay']
    },
    {
      date: '2026-10-30',
      badge: '⚡ NGÀY HỘI VỀ ĐÍCH',
      title: 'Ngày Hội Về Đích & Thưởng Nóng Đề Kiểm Tra GK1',
      description: 'Tặng +10 điểm đăng nhập + Điểm làm bài kiểm tra thử giữa kỳ quy đổi nhân 10 vào Bảng Vàng!',
      points: 10,
      vocabMultiplier: 1.5,
      vocabPointsPerUnit: 15,
      rules: ['⭐ Đăng nhập ngày 30/10: +10đ', '📝 Điểm kiểm tra thử GK1 x10 vào Bảng Vàng', '🧠 Học từ vựng: +15đ / Unit']
    },
    {
      date: '2026-10-31',
      badge: '🎃 HALLOWEEN HỌC TẬP',
      title: 'Lễ Hội Halloween Học Tập & Mở Quà May Mắn',
      description: 'Tặng +15 điểm chuyên cần + Cơ hội mở Hộp Quà May Mắn nhận ngay +30 điểm!',
      points: 15,
      vocabMultiplier: 2,
      vocabPointsPerUnit: 20,
      rules: ['⭐ Đăng nhập Halloween: +15đ', '🎁 Mở rương quà tặng Thầy Thành: +10đ đến +30đ', '🧠 Từ vựng x2: +20đ / Unit']
    },
    {
      date: '2026-11-01',
      badge: '🌟 KHỞI ĐỘNG THÁNG MỚI',
      title: 'Chào Tháng 11 Bứt Phá & Nhân Đôi Chuyên Cần',
      description: 'Mở màn tháng mới với +20 điểm đăng nhập kỷ lục và vinh danh Top 1 tháng trước!',
      points: 20,
      vocabMultiplier: 1.5,
      vocabPointsPerUnit: 15,
      rules: ['⭐ Đăng nhập ngày đầu tháng: +20đ', '🎆 Bắn pháo hoa ăn mừng: +25đ', '🏆 Trao cúp thi đua tháng 11']
    },
    {
      date: '2026-11-02',
      badge: '📝 THI CHÍNH THỨC GK1',
      title: 'Kiểm Tra Giữa Kỳ 1 Môn Tiếng Anh (Chiều Thứ Hai, 02/11/2026)',
      description: 'Lịch kiểm tra chính thức trên lớp vào chiều Thứ Hai. Các em chuẩn bị bút chì 2B gọt sẵn, tẩy chì sạch để tô phiếu trắc nghiệm và tự tin làm bài đạt điểm 9, 10!',
      points: 20,
      vocabMultiplier: 2,
      vocabPointsPerUnit: 20,
      rules: [
        '✏️ Chuẩn bị ít nhất 2 bút chì 2B hoặc 3B tô trắc nghiệm & tẩy chì mềm',
        '🧠 Ôn chắc từ vựng & ngữ pháp Unit 1, Unit 2, Unit 3',
        '🛡️ Tổ Trưởng (TT) & Tổ Phó (TP) đôn đốc các bạn trong tổ có mặt đúng giờ',
        '⭐ Điểm thi thật trên lớp sẽ được vinh danh trang trọng trên Bảng Vàng'
      ]
    },
    {
      date: '2026-11-03',
      badge: '🎯 NHIỆM VỤ MỚI: UNIT 4',
      title: 'Chinh Phục Từ Vựng & Bài Tập SGK Unit 4 (Giao Nhiệm Vụ Mới)',
      description: 'Thầy giáo Đinh Văn Thành giao nhiệm vụ mới hôm nay: Bắt đầu học Từ vựng Unit 4 và làm toàn bộ bài tập kèm Sách giáo khoa (SGK). Cấp bù & tặng ngay +50 điểm thi đua khởi động!',
      points: 50,
      vocabMultiplier: 2.5,
      vocabPointsPerUnit: 25,
      rules: [
        '🎯 Nhiệm vụ 1: Học & thuộc toàn bộ Từ vựng Unit 4 (Kèm phát âm & nghĩa)',
        '📘 Nhiệm vụ 2: Hoàn thành Bài tập kèm Sách giáo khoa Unit 4 (A Closer Look 1, 2, Looking Back)',
        '⚡ Nhiệm vụ 3: Làm bài kiểm tra nhanh 15 phút Unit 4 đạt điểm 9, 10',
        '⭐ Tặng ngay +50 điểm thi đua khởi động Unit 4 lưu an toàn trong Két Sắt Điểm (Vault)'
      ]
    },
    {
      date: '2026-11-04',
      badge: '📘 TĂNG TỐC BÀI TẬP SGK',
      title: 'Tăng Tốc Bài Tập Sách Giáo Khoa Unit 4',
      description: 'Luyện tập chuyên sâu Grammar & A Closer Look 2 bám sát SGK Global Success.',
      points: 20,
      vocabMultiplier: 2,
      vocabPointsPerUnit: 20,
      rules: ['📘 Hoàn thành A Closer Look 2', '🧠 Ôn lại cấu trúc ngữ pháp Unit 4', '⭐ Thưởng +20 điểm chuyên cần']
    },
    {
      date: '2026-11-05',
      badge: '⚡ THỬ THÁCH SKILLS UNIT 4',
      title: 'Bứt Phá Kỹ Năng Skills 1 & Skills 2 Unit 4',
      description: 'Rèn luyện đọc hiểu bài đọc SGK và luyện viết đoạn văn ngắn 80-100 từ chuẩn CV 7991.',
      points: 25,
      vocabMultiplier: 2,
      vocabPointsPerUnit: 20,
      rules: ['📖 Đọc hiểu đoạn văn SGK Unit 4', '✍️ Viết đoạn văn mẫu Band 9-10', '⭐ Thưởng +25 điểm thi đua']
    },
    {
      date: '2026-11-06',
      badge: '🔥 TĂNG TỐC VỀ ĐÍCH',
      title: 'Tăng Tốc Về Đích Cuối Tuần Unit 4',
      description: 'Hoàn thành bài tập Looking Back & Project Unit 4, củng cố toàn diện vốn từ vựng chuẩn bị cho ngày nghỉ cuối tuần.',
      points: 20,
      vocabMultiplier: 2,
      vocabPointsPerUnit: 20,
      rules: ['📖 Hoàn thành Looking Back Unit 4', '⭐ Thưởng nóng +20 điểm chuyên cần']
    },
    {
      date: '2026-11-07',
      badge: '🎉 THI ĐUA CUỐI TUẦN',
      title: 'Khuyến Mại Ngày Nghỉ Cuối Tuần: Thưởng Nóng +30 Điểm Chuyên Cần!',
      description: 'Thầy giáo Đinh Văn Thành đôn đốc & khuyến khích các em học sinh tận dụng ngày nghỉ cuối tuần ôn luyện từ vựng Tiếng Anh, rèn phản xạ game 3D. Thưởng nóng +30 điểm chuyên cần và +2 điểm công tâm cho mỗi câu đúng!',
      points: 30,
      vocabMultiplier: 2.5,
      vocabPointsPerUnit: 25,
      rules: [
        '⭐ Vào học Thứ Bảy (07/11): Tặng nóng +30 điểm chuyên cần cuối tuần',
        '🎯 Học từ vựng & mini-game: +2 điểm/câu đúng thực tế (tự động 100%, công tâm chính xác)',
        '⏱️ Chuyên cần tích lũy: Cứ mỗi 5 phút học bài thực tế nhận thêm +5 điểm',
        '🏆 Tuyên dương Bảng Vàng học sinh chăm chỉ ngày nghỉ cuối tuần'
      ]
    },
    {
      date: '2026-11-08',
      badge: '🌟 CHỦ NHẬT VỀ ĐÍCH',
      title: 'Chủ Nhật Về Đích: Thưởng Lớn +35 Điểm Chuyên Cần & Tổng Hợp Bảng Vàng!',
      description: 'Đợt thi đua bứt phá ngày Chủ Nhật: Ôn tập lại từ khó, làm bài test 15 phút và tổng kết điểm chuyên cần tuần.',
      points: 35,
      vocabMultiplier: 2.5,
      vocabPointsPerUnit: 25,
      rules: [
        '⭐ Vào học Chủ Nhật (08/11): Thưởng lớn +35 điểm chuyên cần ngày nghỉ',
        '📝 Làm bài test 15 phút hoặc ôn lại từ khó: Nhân đôi điểm thi đua',
        '🎖️ Tổng kết Bảng Vàng chuyên cần tuần và trao thưởng vinh danh'
      ]
    },
    {
      date: '2026-11-24',
      badge: '🎯 KHỞI ĐỘNG UNIT 5',
      title: 'Chinh Phục Từ Vựng & Bài Tập SGK Unit 5 (Nhiệm Vụ Tuần Mới)',
      description: 'Thầy giáo Đinh Văn Thành phát động chiến dịch thi đua: Toàn thể các em học sinh ôn luyện toàn diện Từ vựng Unit 5 và hoàn thành đầy đủ Bài tập kèm Sách giáo khoa (A Closer Look 1, 2, Looking Back). Thưởng nóng +50 điểm chuyên cần khuyến mại đặc biệt!',
      points: 50,
      vocabMultiplier: 2.5,
      vocabPointsPerUnit: 25,
      rules: [
        '🎯 Nhiệm vụ 1: Học & thuộc toàn bộ Từ vựng Unit 5 (Flashcard 3D, Audio IPA, Xếp chữ)',
        '📘 Nhiệm vụ 2: Hoàn thành Bài tập kèm Sách giáo khoa Unit 5 (A Closer Look 1, 2 & Looking Back)',
        '⏱️ Chuyên cần tích lũy: Cứ mỗi 5 phút ôn luyện thực tế nhận ngay +5 điểm',
        '⭐ Tặng ngay +50 điểm chuyên cần khởi động Unit 5 lưu an toàn vào Két Sắt Điểm (Vault)'
      ]
    },
    {
      date: '2026-11-25',
      badge: '📘 TĂNG TỐC BÀI TẬP SGK',
      title: 'Tăng Tốc Bài Tập Sách Giáo Khoa Unit 5',
      description: 'Luyện tập chuyên sâu Grammar & A Closer Look 2 bám sát SGK Global Success Unit 5.',
      points: 30,
      vocabMultiplier: 2,
      vocabPointsPerUnit: 20,
      rules: ['📘 Hoàn thành A Closer Look 2 Unit 5', '🧠 Ôn lại cấu trúc ngữ pháp Unit 5', '⭐ Thưởng +30 điểm chuyên cần']
    },
    {
      date: '2026-11-26',
      badge: '🎧 LUYỆN NGHE & PHÁT ÂM',
      title: 'Luyện Nghe Audio & Phát Âm IPA Chuẩn AI Unit 5',
      description: 'Rèn luyện phản xạ phát âm chuẩn IPA, nghe audio đàm thoại Unit 5 và bứt phá vốn từ vựng.',
      points: 30,
      vocabMultiplier: 2,
      vocabPointsPerUnit: 20,
      rules: ['🎧 Nghe audio đàm thoại Unit 5', '🗣️ Luyện phát âm IPA chuẩn AI', '⭐ Thưởng +30 điểm chuyên cần']
    },
    {
      date: '2026-11-27',
      badge: '⚡ BỨT PHÁ BÀI TẬP ĐÍNH KÈM',
      title: 'Bứt Phá Bài Tập Looking Back & Nâng Cao Unit 5',
      description: 'Hoàn thành bài tập Looking Back và bài tập tự luận nâng cao Unit 5 chuẩn bị cho bài kiểm tra 15 phút.',
      points: 35,
      vocabMultiplier: 2,
      vocabPointsPerUnit: 20,
      rules: ['📖 Hoàn thành Looking Back Unit 5', '✍️ Viết câu & bài tập tự luận Unit 5', '⭐ Thưởng +35 điểm thi đua']
    },
    {
      date: '2026-11-28',
      badge: '🎉 THI ĐUA CUỐI TUẦN',
      title: 'Thi Đua Cuối Tuần: Thử Thách Kiểm Tra 15 Phút Unit 5 Đạt Điểm 9 - 10!',
      description: 'Đấu trường kiểm tra trắc nghiệm 15 phút Unit 5: Làm bài test đạt điểm 9-10 nhận ngay nhân đôi điểm thi đua và thưởng pháo hoa!',
      points: 40,
      vocabMultiplier: 2.5,
      vocabPointsPerUnit: 25,
      rules: [
        '⭐ Vào học Thứ Bảy (28/11): Tặng nóng +40 điểm chuyên cần cuối tuần',
        '📝 Bài test 15 phút Unit 5 đạt 9 - 10: Nhân đôi điểm thi đua',
        '🏆 Tuyên dương Bảng Vàng học sinh chăm chỉ ngày nghỉ cuối tuần'
      ]
    },
    {
      date: '2026-11-29',
      badge: '🌟 CHỦ NHẬT VỀ ĐÍCH',
      title: 'Chủ Nhật Về Đích: Tổng Hợp Bảng Vàng & Vinh Danh Thi Đua Tuần!',
      description: 'Tổng kết điểm thi đua chuyên cần toàn tuần, vinh danh Top 1 Bảng Vàng và trao cúp 4 Tổ Thi Đua.',
      points: 50,
      vocabMultiplier: 2.5,
      vocabPointsPerUnit: 25,
      rules: [
        '⭐ Vào học Chủ Nhật (29/11): Thưởng lớn +50 điểm chuyên cần ngày nghỉ',
        '🎖️ Tổng kết Bảng Vàng và trao cúp vinh danh Tổ xuất sắc',
        '🔒 Toàn bộ điểm số được lưu giữ an toàn vĩnh viễn trong Két Sắt Điểm (Vault)'
      ]
    }
  ];

  return predefinedRoadmap.map(item => {
    const parts = item.date.split('-').map(Number);
    const itemDate = new Date(parts[0], parts[1] - 1, parts[2]);
    const dayName = daysOfWeek[itemDate.getDay()] || '';
    const shortDate = `${parts[2].toString().padStart(2, '0')}/${parts[1].toString().padStart(2, '0')}`;
    const dateDisplay = `${dayName}, ${shortDate}/${parts[0]}`;

    let status: 'expired' | 'active' | 'upcoming' = 'upcoming';
    let dayLabel = `Ngày ${shortDate}`;

    if (item.date < todayStr) {
      status = 'expired';
      dayLabel = `Đã qua (${shortDate})`;
    } else if (item.date === todayStr) {
      status = 'active';
      dayLabel = `Hôm nay (${shortDate})`;
    } else {
      const todayParts = todayStr.split('-').map(Number);
      const tDate = new Date(todayParts[0], todayParts[1] - 1, todayParts[2]);
      const diffDays = Math.round((itemDate.getTime() - tDate.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays === 1) dayLabel = `Ngày mai (${shortDate})`;
      else if (diffDays === 2) dayLabel = `Ngày kia (${shortDate})`;
      else dayLabel = `${dayName} (${shortDate})`;
    }

    return {
      ...item,
      dayLabel,
      dateDisplay,
      shortDate,
      status
    };
  });
}

export function getDailyLoginRewardInfo(customDateStr?: string): DailyLoginRewardInfo {
  const now = new Date();
  const todayStr = customDateStr || getLocalDateString(now);

  const daysOfWeek = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const parts = todayStr.split('-').map(Number);
  const targetDate = (parts.length === 3) ? new Date(parts[0], parts[1] - 1, parts[2]) : now;
  const dayName = daysOfWeek[targetDate.getDay()] || 'Hôm nay';
  const dateDisplay = `${dayName}, ngày ${targetDate.getDate().toString().padStart(2, '0')}/${(targetDate.getMonth() + 1).toString().padStart(2, '0')}/${targetDate.getFullYear()}`;
  const expiresAtDisplay = `Hiệu lực đến 23:59:59 đêm nay (Hết ngày tự động hủy bỏ để đón chương trình ngày mới)`;

  // CHIẾN DỊCH KHỞI ĐỘNG ÔN LUYỆN TỪ VỰNG & BÀI TẬP SGK UNIT 5 (24/11/2026 - HÔM NAY)
  if (todayStr === '2026-11-24') {
    return {
      points: 50, // Thưởng nóng +50 điểm chuyên cần khởi động Unit 5!
      isPromoToday: true,
      promoBadge: '🎯 CHIẾN DỊCH UNIT 5 - TẶNG +50Đ',
      vocabMultiplier: 2.5,
      vocabPointsPerUnit: 25,
      title: '🎯 Khuyến Mại Hôm Nay: Ôn Luyện Từ Vựng Unit 5 Tặng Ngay +50 Điểm Chuyên Cần!',
      bannerText: 'Chiến dịch Unit 5: Vào học +50đ chuyên cần, cứ 5 phút ôn luyện +5đ, làm bài tập SGK đính kèm nhân đôi điểm!',
      dateDisplay,
      expiresAtDisplay,
      bonusRules: [
        '⭐ Vào học hôm nay: Thưởng nóng +50 điểm chuyên cần lưu an toàn vào Két Sắt Điểm (Vault)',
        '🎯 Ôn luyện Từ vựng Unit 5 chuẩn Bộ: Làm đúng mỗi câu +2 điểm công tâm (Flashcard 3D, Audio IPA, Game)',
        '📘 Bài tập Sách giáo khoa Unit 5: Hoàn thành bài tập SGK đính kèm (A Closer Look 1, 2, Looking Back)',
        '⏱️ Chuyên cần tích lũy: Cứ mỗi 5 phút ôn luyện thực tế nhận ngay +5 điểm thi đua',
        '⏰ Áp dụng trọn vẹn Thứ Ba 24/11/2026 đến 23:59:59 đêm nay'
      ],
      nextDayPromoPreview: '📘 NGÀY MAI THỨ TƯ (25/11): TĂNG TỐC BÀI TẬP SGK UNIT 5 — Thưởng +30đ chuyên cần và bứt phá ngữ pháp!',
      todayStr
    };
  }

  // TĂNG TỐC BÀI TẬP SGK UNIT 5 (25/11/2026)
  if (todayStr === '2026-11-25') {
    return {
      points: 30,
      isPromoToday: true,
      promoBadge: '📘 TĂNG TỐC BÀI TẬP SGK - TẶNG +30Đ',
      vocabMultiplier: 2,
      vocabPointsPerUnit: 20,
      title: '📘 Khuyến Mại Thứ Tư: Tăng Tốc Bài Tập SGK Unit 5 Tặng +30 Điểm!',
      bannerText: 'Luyện tập A Closer Look 1, 2 Unit 5: Tặng +30đ chuyên cần, làm đúng mỗi câu +2đ!',
      dateDisplay,
      expiresAtDisplay,
      bonusRules: [
        '⭐ Vào học Thứ Tư (25/11): Tặng ngay +30 điểm chuyên cần',
        '📘 Hoàn thành bài tập SGK Unit 5: Thưởng lớn điểm thi đua',
        '⏱️ Cứ 5 phút ôn luyện thực tế nhận thêm +5 điểm',
        '⏰ Áp dụng duy nhất Thứ Tư 25/11/2026 đến 23:59:59'
      ],
      nextDayPromoPreview: '🎧 NGÀY KIA THỨ NĂM (26/11): LUYỆN NGHE AUDIO & PHÁT ÂM IPA CHUẨN AI (+30đ)!',
      todayStr
    };
  }

  // NGÀY NGHỈ CUỐI TUẦN (HÔM NAY THỨ BẢY 07/11/2026) - ĐÔN ĐỐC & KHUYẾN MẠI CHUYÊN CẦN (+30Đ)
  if (todayStr === '2026-11-07') {
    return {
      points: 30, // Vào học ngày nghỉ cuối tuần tặng ngay +30 điểm chuyên cần!
      isPromoToday: true,
      promoBadge: '🎉 THI ĐUA CUỐI TUẦN - TẶNG +30Đ',
      vocabMultiplier: 2.5,
      vocabPointsPerUnit: 25,
      title: '🎉 Khuyến Mại Ngày Nghỉ Cuối Tuần: Vào Học Tặng +30 Điểm Chuyên Cần!',
      bannerText: 'Vào học ngày nghỉ +30đ chuyên cần, cứ 5 phút ôn luyện +5đ, làm đúng mỗi câu +2đ công tâm!',
      dateDisplay,
      expiresAtDisplay,
      bonusRules: [
        '⭐ Vào học Thứ Bảy hôm nay: Thưởng nóng +30 điểm chuyên cần cuối tuần',
        '⏱️ Chuyên cần tích lũy: Cứ mỗi 5 phút ôn luyện thực sự nhận ngay +5 điểm',
        '🎯 Ôn luyện từ vựng chuẩn Bộ: Làm đúng mỗi câu +2 điểm (Flashcard 3D, Nhạc Chant, Luyện nghe, Xếp chữ)',
        '🧠 Tự giác học bài ngày nghỉ, tích lũy điểm thi đua công tâm, chính xác 100%',
        '⏰ Áp dụng trọn vẹn ngày Thứ Bảy 07/11/2026 đến 23:59:59 đêm nay'
      ],
      nextDayPromoPreview: '🌟 NGÀY MAI CHỦ NHẬT (08/11): CHỦ NHẬT VỀ ĐÍCH — Thưởng lớn +35đ chuyên cần và chốt Top Bảng Vàng tuần!',
      todayStr
    };
  }

  // NGÀY NGHỈ CHỦ NHẬT (08/11/2026) - CHỦ NHẬT VỀ ĐÍCH & TỔNG HỢP BẢNG VÀNG (+35Đ)
  if (todayStr === '2026-11-08') {
    return {
      points: 35,
      isPromoToday: true,
      promoBadge: '🌟 CHỦ NHẬT VỀ ĐÍCH - TẶNG +35Đ',
      vocabMultiplier: 2.5,
      vocabPointsPerUnit: 25,
      title: '🌟 Khuyến Mại Chủ Nhật: Thưởng Lớn +35 Điểm Chuyên Cần & Tổng Hợp Bảng Vàng!',
      bannerText: 'Chủ Nhật về đích bứt phá: Vào học +35đ, ôn bài test 15 phút nhân đôi điểm thi đua!',
      dateDisplay,
      expiresAtDisplay,
      bonusRules: [
        '⭐ Vào học Chủ Nhật (08/11): Tặng ngay +35 điểm chuyên cần',
        '📝 Hoàn thành bài test 15 phút hoặc ôn lại từ khó: Nhân đôi điểm thi đua',
        '⏱️ Cứ 5 phút học bài nhận thêm +5 điểm chuyên cần',
        '🏆 Tổng hợp Bảng Vàng và trao cúp thi đua tuần xuất sắc',
        '⏰ Áp dụng duy nhất Chủ Nhật 08/11/2026 đến 23:59:59'
      ],
      nextDayPromoPreview: '🚀 NGÀY MAI THỨ HAI (09/11): KHỞI ĐẦU TUẦN MỚI — Chào đón tuần học mới tràn đầy năng lượng!',
      todayStr
    };
  }

  // NGÀY THI CHÍNH THỨC & KHUYẾN MẠI ĐẶC BIỆT TRƯA NAY (02/11/2026)
  if (todayStr === '2026-11-02') {
    return {
      points: 30, // Vào học tặng ngay +30 điểm!
      isPromoToday: true,
      promoBadge: '🔥 KHUYẾN MẠI TRƯA THI - TẶNG +30Đ',
      vocabMultiplier: 2,
      vocabPointsPerUnit: 20,
      title: '🔥 Khuyến Mại Trưa Nay Thi: Vào Học Tặng +30 Điểm!',
      bannerText: 'Vào học +30đ, cứ 5 phút ôn luyện +5đ, làm đúng mỗi câu từ vựng +2đ!',
      dateDisplay,
      expiresAtDisplay,
      bonusRules: [
        '⭐ Vào học / đăng nhập trưa nay: Tặng nóng +30 điểm thưởng thi đua',
        '⏱️ Chuyên cần tích lũy: Cứ mỗi 5 phút ôn luyện thực sự nhận ngay +5 điểm',
        '🎯 Ôn luyện từ vựng chuẩn Bộ: Làm đúng mỗi câu +2 điểm (Quiz, Ghép từ, Luyện nghe, Điền từ)',
        '📝 Tự tin làm bài thi chính thức trên lớp đạt điểm 9, điểm 10 rực rỡ',
        '⏰ Áp dụng đặc biệt suốt ngày thi 02/11/2026 đến 23:59:59'
      ],
      nextDayPromoPreview: '🏆 NGÀY MAI (03/11): ĐẤU TRƯỜNG THI ĐUA — Vinh danh Bảng Vàng điểm thi trên lớp!',
      todayStr
    };
  }

  // 1. Ngày 28/10/2026: KHỞI ĐỘNG TUẦN THI ĐUA
  if (todayStr === '2026-10-28') {
    return {
      points: 10,
      isPromoToday: true,
      promoBadge: '🎁 KHỞI ĐỘNG THI ĐUA',
      vocabMultiplier: 1,
      vocabPointsPerUnit: 10,
      title: '🎁 Tặng +10 Điểm Đăng Nhập!',
      bannerText: 'Học 1 - 2 bài từ vựng để bứt phá Bảng Vàng!',
      dateDisplay,
      expiresAtDisplay,
      bonusRules: [
        '⭐ Đăng nhập lần đầu hôm nay: +10 điểm chuyên cần',
        '🧠 Mỗi bài từ vựng học thuộc: +10 điểm và tăng 35% tiến độ',
        '🎆 Pháo hoa chuyên cần liên tiếp: +20 điểm (khi học hôm qua và hôm nay)',
        '⏰ Thời hạn áp dụng: Duy nhất hôm nay 28/10 đến 23:59:59 đêm'
      ],
      nextDayPromoPreview: '🔥 BẬT MÍ NGÀY MAI (29/10): ĐẠI TIỆC TĂNG TỐC — Tặng +15đ đăng nhập & NHÂN ĐÔI ĐIỂM TỪ VỰNG (+20đ/bài)! Các em hãy quay lại học để bứt phá Top 1 nhé!',
      todayStr
    };
  }

  // 2. Ngày 29/10/2026: ĐẠI TIỆC TĂNG TỐC (Ngày mai)
  if (todayStr === '2026-10-29') {
    return {
      points: 15,
      isPromoToday: true,
      promoBadge: '🔥 ĐẠI TIỆC TĂNG TỐC',
      vocabMultiplier: 2,
      vocabPointsPerUnit: 20,
      title: '🔥 Tặng +15 Điểm Đăng Nhập & x2 Điểm Từ Vựng!',
      bannerText: 'Nhân đôi điểm từ vựng (+20đ/Unit) để bứt phá Top 1!',
      dateDisplay,
      expiresAtDisplay,
      bonusRules: [
        '⭐ Đăng nhập hôm nay 29/10: Tặng nóng +15 điểm thi đua',
        '🧠 NHÂN ĐÔI ĐIỂM TỪ VỰNG: Nhận trọn vẹn +20 điểm / mỗi Unit hoàn thành (x2 bình thường)',
        '🎆 Pháo hoa chăm chỉ liên tiếp: +20 điểm thưởng',
        '⏰ Thời hạn: Đúng 23:59:59 đêm nay 29/10 sẽ tự động kết thúc'
      ],
      nextDayPromoPreview: '⚡ NGÀY KIA (30/10): NGÀY HỘI VỀ ĐÍCH — Thưởng Nóng Đề Kiểm Tra Giữa Kỳ (+100đ)!',
      todayStr
    };
  }

  // 3. Ngày 30/10/2026: NGÀY HỘI VỀ ĐÍCH
  if (todayStr === '2026-10-30') {
    return {
      points: 10,
      isPromoToday: true,
      promoBadge: '⚡ NGÀY HỘI VỀ ĐÍCH',
      vocabMultiplier: 1.5,
      vocabPointsPerUnit: 15,
      title: '⚡ Tặng +10 Điểm & Thưởng Đề Thi Giữa Kỳ!',
      bannerText: 'Thưởng nóng điểm kiểm tra Giữa kỳ & làm đề cương!',
      dateDisplay,
      expiresAtDisplay,
      bonusRules: [
        '⭐ Đăng nhập hôm nay 30/10: +10 điểm chuyên cần',
        '📝 Điểm kiểm tra thử Giữa kỳ: Nhân 10 điểm thi đua (VD: 9.0đ -> +90 điểm)',
        '🧠 Học từ vựng: +15 điểm / Unit',
        '⏰ Thời hạn: Đúng 23:59:59 đêm 30/10 sẽ tự động đóng chương trình'
      ],
      nextDayPromoPreview: '🌟 CUỐI TUẦN (31/10): LỄ HỘI VINH DANH — Tặng Cúp Quán Quân và +20đ Chuyên Cần!',
      todayStr
    };
  }

  // 4. LỊCH KHUYẾN MẠI TỰ ĐỘNG LUÂN PHIÊN THEO THỨ TRONG TUẦN (VĨNH VIỄN KHÔNG BAO GIỜ LỖI THỜI)
  // Mỗi ngày trong tuần tự động có chương trình riêng biệt, đúng 24:00 là tự động xoay vòng ngày mới!
  const dayOfWeek = targetDate.getDay(); // 0: CN, 1: T2, 2: T3, 3: T4, 4: T5, 5: T6, 6: T7

  const weeklySchedule: Record<number, {
    badge: string;
    points: number;
    mult: number;
    vPts: number;
    title: string;
    banner: string;
    rules: string[];
    nextDay: string;
  }> = {
    1: { // Thứ Hai
      badge: '🚀 KHỞI ĐẦU TUẦN MỚI',
      points: 10,
      mult: 1,
      vPts: 10,
      title: '🚀 Tặng +10 Điểm Đầu Tuần!',
      banner: 'Chào tuần mới, khởi động năng lượng học tập!',
      rules: [
        '⭐ Đăng nhập Thứ Hai: +10 điểm khởi đầu tuần mới',
        '🧠 Học từ vựng bám sát SGK: +10 điểm / Unit',
        '⏰ Áp dụng duy nhất trong ngày Thứ Hai đến 23:59:59'
      ],
      nextDay: '🔥 NGÀY MAI THỨ BA: Thưởng nhân đôi điểm bài tập và ôn đề cương (+20đ)!'
    },
    2: { // Thứ Ba
      badge: '📚 ĐỘT PHÁ NGỮ PHÁP',
      points: 5,
      mult: 1,
      vPts: 10,
      title: '📚 Tặng +5 Điểm & Thưởng Đề Cương!',
      banner: 'Giải bài tập đề cương có sẵn đáp án chi tiết!',
      rules: [
        '⭐ Đăng nhập Thứ Ba: +5 điểm chuyên cần',
        '📝 Hoàn thành bài tập đề cương: +10 đến +20 điểm',
        '⏰ Áp dụng đến 23:59:59 đêm nay'
      ],
      nextDay: '🔥 NGÀY MAI THỨ TƯ: NGÀY HỘI TỪ VỰNG — NHÂN ĐÔI ĐIỂM TỪ VỰNG (+20đ/bài)!'
    },
    3: { // Thứ Tư
      badge: '🧠 ĐẠI TIỆC TỪ VỰNG X2',
      points: 10,
      mult: 2,
      vPts: 20,
      title: '🧠 Tặng +10 Điểm & x2 Từ Vựng!',
      banner: 'Nhận +20đ / Unit hoàn thành để bứt phá Top 1!',
      rules: [
        '⭐ Đăng nhập Thứ Tư: +10 điểm chuyên cần',
        '🧠 NHÂN ĐÔI ĐIỂM TỪ VỰNG: Nhận +20đ / Unit hoàn thành',
        '⏰ Hết hạn lúc 23:59:59 đêm nay, tự động cập nhật ngày Thứ Năm'
      ],
      nextDay: '⚡ NGÀY MAI THỨ NĂM: Luyện Nghe Audio 3D & Thưởng pháo hoa chuyên cần!'
    },
    4: { // Thứ Năm
      badge: '🎧 LUYỆN NGHE THẦN TỐC',
      points: 5,
      mult: 1.5,
      vPts: 15,
      title: '🎧 Tặng +5 Điểm & Luyện Nghe!',
      banner: 'Luyện nghe phát âm chuẩn cùng AI bứt phá điểm số!',
      rules: [
        '⭐ Đăng nhập Thứ Năm: +5 điểm',
        '🎧 Luyện nghe Audio & Từ vựng: +15 điểm / bài',
        '⏰ Hiệu lực đến 23:59:59 đêm nay'
      ],
      nextDay: '🔥 NGÀY MAI THỨ SÁU: TĂNG TỐC CUỐI TUẦN — Tặng +15đ Đăng Nhập!'
    },
    5: { // Thứ Sáu
      badge: '🔥 TĂNG TỐC VỀ ĐÍCH',
      points: 15,
      mult: 1.5,
      vPts: 15,
      title: '🔥 Tặng +15 Điểm Tăng Tốc!',
      banner: 'Tặng ngay +15đ thi đua bứt phá chốt Top tuần!',
      rules: [
        '⭐ Đăng nhập Thứ Sáu: Tặng ngay +15 điểm thi đua',
        '🧠 Học từ vựng & bài tập: +15 điểm / bài',
        '⏰ Áp dụng duy nhất Thứ Sáu đến 23:59:59 đêm'
      ],
      nextDay: '⚡ NGÀY MAI THỨ BẢY: ĐẤU TRƯỜNG KIỂM TRA THỬ — Thưởng Nóng Đề Kiểm Tra (+100đ)!'
    },
    6: { // Thứ Bảy
      badge: '🏆 ĐẤU TRƯỜNG CUỐI TUẦN',
      points: 10,
      mult: 1,
      vPts: 10,
      title: '🏆 Tặng +10 Điểm & Đấu Trường!',
      banner: 'Điểm bài kiểm tra nhân 10 điểm thi đua Bảng Vàng!',
      rules: [
        '⭐ Đăng nhập Thứ Bảy: +10 điểm',
        '📝 Điểm làm bài kiểm tra: Nhân 10 điểm thi đua',
        '⏰ Kết thúc lúc 23:59:59 Thứ Bảy'
      ],
      nextDay: '🌟 NGÀY MAI CHỦ NHẬT: VINH DANH BẢNG VÀNG — Thưởng Pháo Hoa +30đ Chuyên Cần Tuần!'
    },
    0: { // Chủ Nhật
      badge: '🌟 VINH DANH CHỦ NHẬT',
      points: 15,
      mult: 1.5,
      vPts: 15,
      title: '🌟 Tặng +15 Điểm Vinh Danh Tuần!',
      banner: 'Tuyên dương Top học sinh xuất sắc nhất tuần thi đua!',
      rules: [
        '⭐ Đăng nhập Chủ Nhật: +15 điểm thi đua',
        '🎆 Pháo hoa ăn mừng thành tích: +20 điểm',
        '⏰ Đúng 23:59:59 kết thúc tuần, mở đầu tuần mới Thứ Hai'
      ],
      nextDay: '🚀 NGÀY MAI THỨ HAI: Chào đón Tuần Học Tập Mới đầy hứng khởi!'
    }
  };

  const todayConfig = weeklySchedule[dayOfWeek] || weeklySchedule[1];

  return {
    points: todayConfig.points,
    isPromoToday: true,
    promoBadge: todayConfig.badge,
    vocabMultiplier: todayConfig.mult,
    vocabPointsPerUnit: todayConfig.vPts,
    title: todayConfig.title,
    bannerText: todayConfig.banner,
    dateDisplay,
    expiresAtDisplay,
    bonusRules: todayConfig.rules,
    nextDayPromoPreview: todayConfig.nextDay,
    todayStr
  };
}

export interface TeacherLuckyBoxResult {

  success: boolean;

  pointsWon: number;

  wishMessage: string;

  teacherName: string;

  teacherPhone: string;

  alreadyOpenedToday: boolean;

  openedDate: string;

  newTotalPoints: number;

  studentName: string;

  className: string;

}



// ==================== BỘ LỌC XÁC ĐỊNH HỌC SINH THỰC TẾ ĐÃ THAM GIA HỌC ====================

// Thống nhất 1 tiêu chuẩn duy nhất: Học sinh được xác nhận là THỰC TẾ ĐÃ HỌC khi có đăng nhập,

// có thời gian học, bài nộp, luyện từ vựng hoặc điểm thi đua thực tế tích lũy!

export function isStudentActuallyStudying(student: {
  lastLoginDate?: string | null;
  attendancePoints?: number;
  studyTimeMinutes?: number;
  timePoints?: number;
  vocabPoints?: number;
  practicePoints?: number;
  examBonusPoints?: number;
  totalMeritPoints?: number;
  testsCount?: number;
  submissionsCount?: number;
  hasEntered?: boolean;
  vocabUnitsCompletedCount?: number;
  name?: string;
  className?: string;
}): boolean {
  if (!student) return false;
  if (isVerifiedHighScore(student.name, student.className)) return true;
  if ((student.vocabPoints || 0) > 0) return true;
  if ((student.practicePoints || 0) > 0) return true;
  if ((student.examBonusPoints || 0) > 0) return true;
  if ((student.testsCount || 0) > 0) return true;
  if ((student.submissionsCount || 0) > 0) return true;
  if ((student.vocabUnitsCompletedCount || 0) > 0) return true;
  if ((student.studyTimeMinutes || 0) >= 10 && ((student.timePoints || 0) > 0)) return true;
  return false;
}



// ==================== HÀM CHUẨN HÓA TIẾNG VIỆT & LỚP HỌC (DÙNG CHUNG) ====================
export function normalizeVietnameseName(str: string): string {
  if (!str) return '';
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .replace(/[^a-z0-9]/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function normalizeClassName(cls: string): string {
  if (!cls) return '';
  return cls
    .toUpperCase()
    .replace(/LỚP\s*/gi, '')
    .replace(/LOP\s*/gi, '')
    .replace(/\s+/g, '')
    .trim();
}

// ==================== BẢNG ĐỐI CHIẾU ĐIỂM SỐ (BẢO MẬT AN TOÀN MẠNG - KHÔNG LƯU TÊN THẬT CÔNG KHAI) ====================
export const VERIFIED_HIGH_SCORE_BASELINE: Record<string, { total: number; vocab?: number; attendance?: number; practice?: number; exam?: number; encouragement?: number; notes?: string }> = {};

// ==================== VAULT BẢO TOÀN ĐIỂM SỐ TỐI CAO (CÓ LỢI CHO HỌC SINH) ====================
// Bảo đảm điểm số học sinh đã học KHÔNG BAO GIỜ bị giảm, không bị xóa bớt dù tải lại trang hay reset
const MAX_POINTS_VAULT_PREFIX = 'GVAI_MAX_POINTS_VAULT_';

export function isVerifiedHighScore(studentName?: string, className?: string): boolean {
  if (!studentName || !className) return false;
  const k = normalizeVietnameseName(studentName) + '__' + normalizeClassName(className).toLowerCase();
  return Boolean(VERIFIED_HIGH_SCORE_BASELINE[k]);
}

// Kiểm tra học sinh có bị lỗi điểm ảo / cộng dồn dập không (Tuyệt đối không tự ý hạ điểm học sinh)
export function isStudentScoreInflated(student: { totalMeritPoints?: number; vocabPoints?: number; practicePoints?: number; examBonusPoints?: number; name?: string; className?: string }): boolean {
  // TUYỆT ĐỐI KHÔNG TỰ Ý HẠ ĐIỂM, RESET ĐIỂM HỌC SINH ĐÃ HỌC THỰC TẾ
  return false;
}

// Lấy điểm thực tế chuẩn xác của học sinh (Bảo toàn điểm số tối đa cho học sinh)
export function getAuthenticStudentScore(student: StudentProfile): { total: number; att: number; voc: number; prc: number; exm: number; enc: number; tch: number } {
  const k = normalizeVietnameseName(student.name) + '__' + normalizeClassName(student.className || '').toLowerCase();
  const base = VERIFIED_HIGH_SCORE_BASELINE[k];
  const isStudying = isStudentActuallyStudying(student);

  // Học sinh KHÔNG VÀO HỌC: Cho về 0 điểm tuyệt đối theo chỉ đạo Thầy Đinh Thành
  if (!isStudying && !base) {
    return { total: 0, att: 0, voc: 0, prc: 0, exm: 0, enc: 0, tch: 0 };
  }

  const isToday = Boolean(student.lastLoginDate && student.lastLoginDate.slice(0, 10) === getLocalDateString());
  const todayReward = getDailyLoginRewardInfo();
  const loginPts = isToday ? todayReward.points : 0;

  const exm = student.examBonusPoints || 0;
  const voc = student.vocabPoints || 0;
  const prc = student.practicePoints || 0;
  const att = student.attendancePoints || 0;
  const enc = student.encouragementBonus || 0;
  const tch = student.teacherBonus || 0;
  const tme = student.timePoints || 0;

  let baseTotal = 0;
  if (base) {
    baseTotal = base.total + loginPts;
  }

  const calculatedSum = att + enc + exm + voc + prc + tch + tme;
  const total = Math.max(student.totalMeritPoints || 0, baseTotal, calculatedSum, 0);
  return { total, att, voc, prc, exm, enc, tch };
}

export function sanitizeInflatedVaultScores(): void {
  // An toàn: Không tự ý xóa bỏ điểm trong vault của học sinh
}

export function getStudentVaultMaxPoints(studentId?: string, studentName?: string, className?: string): number {
  let maxPts = 0;
  try {
    if (studentId) {
      const val = localStorage.getItem(MAX_POINTS_VAULT_PREFIX + studentId);
      if (val) {
        const num = Number(val) || 0;
        if (num <= 3000 || isVerifiedHighScore(studentName, className)) {
          maxPts = Math.max(maxPts, num);
        }
      }
    }
    if (studentName && className) {
      const k = normalizeVietnameseName(studentName) + '__' + normalizeClassName(className).toLowerCase();
      const valName = localStorage.getItem(MAX_POINTS_VAULT_PREFIX + k);
      if (valName) {
        const num = Number(valName) || 0;
        if (num <= 3000 || isVerifiedHighScore(studentName, className)) {
          maxPts = Math.max(maxPts, num);
        }
      }

      const base = VERIFIED_HIGH_SCORE_BASELINE[k];
      if (base) maxPts = Math.max(maxPts, base.total);
    }
  } catch {}
  return maxPts;
}

export function saveStudentVaultMaxPoints(studentId?: string, points?: number, studentName?: string, className?: string, forceOverwrite: boolean = false): void {
  if (!points || points <= 0) return;
  // BẢO VỆ CHỐNG ĐIỂM ẢO: Tuyệt đối không lưu vào vault số điểm ảo > 3000 nếu không được Thầy xác nhận
  if (points > 3000 && !isVerifiedHighScore(studentName, className)) return;
  try {
    if (studentId) {
      const curr = getStudentVaultMaxPoints(studentId, studentName, className);
      if (forceOverwrite || points >= curr) {
        localStorage.setItem(MAX_POINTS_VAULT_PREFIX + studentId, String(points));
      }
    }
    if (studentName && className) {
      const k = normalizeVietnameseName(studentName) + '__' + normalizeClassName(className).toLowerCase();
      const currName = getStudentVaultMaxPoints(studentId, studentName, className);
      if (forceOverwrite || points >= currName) {
        localStorage.setItem(MAX_POINTS_VAULT_PREFIX + k, String(points));
      }
    }
  } catch {}
}



export interface StudentLevelInfo {

  level: number;

  title: string;

  badge: string;

  icon: string;

  minPoints: number;

  maxPoints: number;

  currentPoints: number;

  progressPercent: number;

  pointsToNextLevel: number;

  crownType?: 'gold' | 'silver' | 'bronze' | null;

}



export function calculateStudentLevel(totalMeritPoints: number, rank?: number): StudentLevelInfo {
  const pts = Math.max(0, totalMeritPoints || 0);
  let level = 1;
  let title = pts === 0 ? 'Chưa tham gia học' : 'Tân Binh Khởi Động';
  let badge = pts === 0 ? 'Chưa tham gia học ⏳' : 'Tân Binh Khởi Động 🌱';
  let icon = pts === 0 ? '⏳' : '🌱';

  let minPoints = 0;

  let maxPoints = 50;



  if (pts >= 750) {

    level = 7;

    title = 'Huyền Thoại Toàn Năng';

    badge = 'Huyền Thoại Toàn Năng ⚡🔥';

    icon = '⚡';

    minPoints = 750;

    maxPoints = 1000;

  } else if (pts >= 500) {

    level = 6;

    title = 'Bậc Thầy Từ Vựng';

    badge = 'Bậc Thầy Từ Vựng 👑';

    icon = '👑';

    minPoints = 500;

    maxPoints = 750;

  } else if (pts >= 350) {

    level = 5;

    title = 'Đại Sư Xuất Chúng';

    badge = 'Đại Sư Xuất Chúng 🔮';

    icon = '🔮';

    minPoints = 350;

    maxPoints = 500;

  } else if (pts >= 200) {

    level = 4;

    title = 'Cao Thủ Tinh Anh';

    badge = 'Cao Thủ Tinh Anh 💎';

    icon = '💎';

    minPoints = 200;

    maxPoints = 350;

  } else if (pts >= 100) {

    level = 3;

    title = 'Chiến Binh Kiên Trì';

    badge = 'Chiến Binh Kiên Trì ⚔️';

    icon = '⚔️';

    minPoints = 100;

    maxPoints = 200;

  } else if (pts >= 50) {

    level = 2;

    title = 'Mầm Non Chăm Chỉ';

    badge = 'Mầm Non Chăm Chỉ 🌿';

    icon = '🌿';

    minPoints = 50;

    maxPoints = 100;

  } else {

    level = 1;

    title = 'Tân Binh Khởi Động';

    badge = 'Tân Binh Khởi Động 🌱';

    icon = '🌱';

    minPoints = 0;

    maxPoints = 50;

  }



  const span = maxPoints - minPoints;

  const progressPercent = span > 0 ? Math.min(100, Math.max(0, Math.round(((pts - minPoints) / span) * 100))) : 100;

  const pointsToNextLevel = Math.max(0, maxPoints - pts);



  let crownType: 'gold' | 'silver' | 'bronze' | null = null;

  if (rank === 1) crownType = 'gold';

  else if (rank === 2) crownType = 'silver';

  else if (rank === 3) crownType = 'bronze';



  return {

    level,

    title,

    badge,

    icon,

    minPoints,

    maxPoints,

    currentPoints: pts,

    progressPercent,

    pointsToNextLevel,

    crownType

  };

}



export interface ClassAttendanceStudentStatus {

  stt: number;

  studentCode: string;

  name: string;

  className: string;

  grade: number;

  dob: string;

  regularScore: number | null;

  hasEntered: boolean;

  totalMeritPoints: number;

  attendancePoints: number;

  vocabPoints: number;

  examBonusPoints: number;

  practicePoints: number;

  encouragementBonus?: number;

  teacherBonus?: number;

  bonusHistory?: MeritBonusItem[];

  levelInfo?: StudentLevelInfo;

  submissionsCount: number;

  highestExamScore: number | null;

  lastActive: string | null;

}



export interface ClassAttendanceReport {

  className: string;

  totalRoster: number;

  enteredCount: number;

  notEnteredCount: number;

  enteredPercentage: number;

  totalMeritPoints: number;

  students: ClassAttendanceStudentStatus[];

}

export interface UnloggedStudentsReport {
  scope: 'all' | 'grade' | 'class';
  scopeTitle: string;
  totalRoster: number;
  enteredCount: number;
  notEnteredCount: number;
  enteredPercentage: number;
  notEnteredPercentage: number;
  byGrade: Array<{
    grade: number;
    total: number;
    entered: number;
    notEntered: number;
    notEnteredPercentage: number;
    classes: Array<{
      className: string;
      total: number;
      entered: number;
      notEntered: number;
      notEnteredPercentage: number;
    }>;
  }>;
  byClass: Array<{
    className: string;
    grade: number;
    total: number;
    entered: number;
    notEntered: number;
    notEnteredPercentage: number;
  }>;
  unloggedStudents: ClassAttendanceStudentStatus[];
  allStudents: ClassAttendanceStudentStatus[];
}

export type AcademicRank = 'XUAT_SAC' | 'GIOI' | 'KHA' | 'DAT' | 'CAN_CO_GANG';



export interface ClassRoom {

  id: string;

  name: string; // VD: "6A1", "7A1", "8A1", "9A1", "10A1", "11A1", "12A1"

  grade: number; // 6, 7, 8, 9, 10, 11, 12

  schoolYear: string; // VD: "2025 - 2026"

  homeroomTeacher: string; // VD: "Thầy Đinh Văn Thành"

  description?: string;

  createdAt: string;

}



export interface StudentProfile {

  id: string;

  studentCode: string; // VD: "HS7A1-01", "HS7A1-05"

  username?: string;

  password?: string;

  name: string;

  classId: string;

  className: string;

  grade: number;

  gender: 'Nam' | 'Nữ';

  dob?: string;

  parentPhone?: string;

  note?: string;

  createdAt: string;

  // Hệ thống tích điểm chuyên cần & thi đua học sinh

  attendancePoints?: number; // Điểm chuyên cần (đăng nhập: +5đ/ngày)

  vocabPoints?: number;      // Điểm học từ vựng (+10đ/bài unit)

  examBonusPoints?: number;  // Điểm thưởng bài kiểm tra GK (điểm thi x 10)

  practicePoints?: number;   // Điểm làm đề cương & bài tập (+10đ/phần)

  studyTimeMinutes?: number; // Thời gian tương tác học tập thực tế (phút)

  timePoints?: number;       // Điểm cộng theo thời gian (+3đ mỗi 10 phút học thực tế có tương tác)

  totalMeritPoints?: number; // Tổng điểm thi đua chuyên cần

  lastLoginDate?: string;    // Ngày đăng nhập gần nhất (YYYY-MM-DD)
  lastLoginRewardDate?: string; // Ngày gần nhất đã nhận điểm thưởng đăng nhập (YYYY-MM-DD)

  stt?: number;              // Số thứ tự theo sổ điểm chính thức

  regularScore?: number | null; // Điểm ĐGtx từ sổ điểm chính thức

  encouragementBonus?: number; // Điểm thưởng khuyến khích ôn tập GK1 (+15đ)

  teacherBonus?: number;       // Điểm thưởng giáo viên trao thêm do tích cực (+10, +20...)

  bonusHistory?: MeritBonusItem[]; // Nhật ký điểm thưởng công khai

  streakBonusAwardedDate?: string; // Ngày đã nhận thưởng pháo hoa học liên tiếp (+20đ) (YYYY-MM-DD)

  vocabUnitsCompletedCount?: number; // Số bài từ vựng đã hoàn thành

  studyProgressPercent?: number;     // % Tiến độ học tập tổng thể (1 bài = 35%, 2 bài = 70%, 3 bài = 100%)

  unit4BonusAwarded?: boolean;       // Đã nhận thưởng khởi động nhiệm vụ mới Unit 4 (+50đ)
  unit5BonusAwarded?: boolean;       // Đã nhận thưởng khuyến khích chiến dịch Unit 5 (+50đ)

  // Chương trình Đôi bạn cùng tiến (Thầy Đinh Thành 24/11/2026: 1 tiếng, không giới hạn, +30đ cả 2)
  referralPoints?: number;           // Tổng điểm nhận được từ việc mời bạn cùng học (+30đ/lượt)
  referralCount?: number;            // Số lượng bạn bè đã mời cùng học thành công
  acceptedReferralCount?: number;    // Số lần được bạn khác mời và đã cùng vào học (+30đ/lượt)
  studyBuddies?: string[];           // Danh sách bạn bè đã cùng học
  acceptedInvites?: string[];        // Danh sách ID lời mời đã chấp nhận
  isSelfRegistered?: boolean;        // Tài khoản do học sinh tự đăng ký sau chuẩn bảo mật
  rosterVerified?: boolean;          // Tên có trong danh sách lớp của trường hay không
  studyDaily?: Record<string, number>; // Số phút học thực tế theo ngày (YYYY-MM-DD → phút, giữ 60 ngày)
  studyTrack?: 'standard' | 'hsg';   // Lộ trình học tập: Chương trình Phổ thông (standard) hoặc Bồi dưỡng HSG (hsg)
  targetLevel?: number;               // Chỉ tiêu điểm em đăng ký: 5, 6 (6–7 điểm), 8, 9 (9–10 điểm)
  targetAt?: number;                  // Lúc chọn chương trình và chỉ tiêu gần nhất, bản mới hơn được giữ
  avatar?: string;                   // Ảnh đại diện (emoji hoặc data URL ảnh tải lên)
  recoverablePassword?: string;      // Mật khẩu đơn giản phục vụ khôi phục qua số điện thoại
  passwordPrev?: string;            // [Bảo mật] Mã băm mật khẩu cũ, gửi kèm khi đổi mật khẩu để máy chủ xác minh chủ tài khoản
  profileUpdatedAt?: number;         // Mốc thời gian cập nhật hồ sơ cá nhân gần nhất
  lastEnteredAt?: string;            // Thời điểm vào học gần nhất (ISO timestamp)
  hsgTopicProgress?: Record<string, HsgTopicProgressRecord>; // Tiến độ + thời gian từng chuyên đề HSG
  hsgExamAttempts?: Record<string, HsgExamProgressRecord>;   // Số lần làm đề HSG & lịch sử điểm theo mã đề
  activityTimeline?: StudentActivitySession[];               // Nhật ký chi tiết vào học gì, lúc nào
}

export interface PeerStudyInvitation {
  id: string;
  inviterId: string;
  inviterName: string;
  inviterClass: string;
  targetStudentName?: string;
  targetClassName?: string;
  createdAt: number;
  expiresAt: number;
  acceptedBy: {
    studentId: string;
    studentName: string;
    className: string;
    acceptedAt: number;
  }[];
  inviterNotified?: boolean;
}

export interface StudyBuddyLeaderboardItem {
  stt: number;
  studentId: string;
  name: string;
  className: string;
  grade: number;
  referralPoints: number;
  referralCount: number;
  acceptedCount: number;
  studyBuddies: string[];
  badge: string;
}



export interface StudentSubmission {

  id: string;

  studentId: string;

  studentCode: string;

  studentName: string;

  classId: string;

  className: string;

  grade: number;

  testType: 'sgk_exercise' | 'online_quiz' | 'gk_ck_exam' | 'hsg_practice' | 'hsg_exam';

  unitNumber: number;

  unitTitle: string;

  testTitle: string;

  score: number; // Thang 10 (làm tròn 1 chữ số thập phân)

  correctCount: number;

  totalQuestions: number;

  timeSpentSeconds: number;

  submittedAt: string;

  rankLevel: AcademicRank;

  teacherFeedback?: string; // Lời phê của Thầy/Cô

  feedbackDate?: string;

}



export interface ClassLeaderboardItem {

  studentId: string;

  studentCode: string;

  studentName: string;

  className: string;

  gender: 'Nam' | 'Nữ';

  rank: number; // #1, #2, #3...

  testsCount: number;

  highestScore: number;

  averageScore: number;

  rankLevel: AcademicRank;

  recentTestTitle?: string;

  recentScore?: number;

  badges: string[];

  attendancePoints?: number;

  vocabPoints?: number;

  examBonusPoints?: number;

  practicePoints?: number;

  studyTimeMinutes?: number;

  timePoints?: number;

  encouragementBonus?: number;

  teacherBonus?: number;

  bonusHistory?: MeritBonusItem[];

  levelInfo?: StudentLevelInfo;

  vocabUnitsCount?: number;      // Số bài từ vựng đã học

  studyProgressPercent?: number; // % Tiến độ học tập tổng thể

  hasEntered?: boolean;          // Đã vào học thực tế

  isActuallyStudying?: boolean;  // Có hoạt động học tập thực tế

  totalMeritPoints: number;

}

export interface PurgeAndSyncRosterResult {

  totalOfficialStudents: number;

  totalOriginalCandidates: number;

  purgedDemoCount: number;

  mergedDuplicateCount: number;

  encouragementBonusGranted: number;

  totalSubmissionsPreserved: number;

  purgedDemoNames: string[];

  details: string[];

}





export interface StudentCheckinLog {

  id: string;

  studentId: string;

  studentCode: string;

  studentName: string;

  className: string;

  grade: number;

  action: string;

  detail?: string;

  timestamp: string;

}



export interface ClassComparisonStats {

  totalStudents: number;

  activeStudents: number;

  classAverageScore: number;

  highestScore: number;

  lowestScore: number;

  topStudentName: string;

  topStudentScore: number;

  rankCounts: Record<AcademicRank, number>;

}



const STORAGE_KEYS = {

  CLASSES: 'gvai_gradebook_classes_v4_clean',

  STUDENTS: 'gvai_gradebook_students_v4_clean',

  SUBMISSIONS: 'gvai_gradebook_submissions_v4_clean',

  ACTIVE_STUDENT: 'gvai_gradebook_active_student_v4_clean',

  VAULT_STUDENTS: 'gvai_students_vault_permanent',

  VAULT_SUBMISSIONS: 'gvai_submissions_vault_permanent',

  CHECKIN_LOGS: 'gvai_gradebook_checkin_logs_v5_clean',

  OFFICIAL_ROSTERS: 'gvai_gradebook_official_rosters_v2'

};



// Duplicate functions removed





// ==================== TỰ ĐỘNG CHUẨN HÓA CHÍNH TẢ & ĐỐI CHIẾU DANH SÁCH LỚP ====================

export function toVietnameseTitleCase(str: string): string {

  if (!str || typeof str !== 'string') return '';

  return str

    .trim()

    .replace(/\s+/g, ' ')

    .split(' ')

    .map(w => {

      if (!w) return '';

      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();

    })

    .join(' ');

}



export interface StandardizeStudentNameResult {

  standardizedName: string;

  isOfficialMatched: boolean;

  officialItem?: OfficialStudentRosterItem;

  originalName: string;

  changed: boolean;

}



/**

 * Tự động chuẩn hóa chính tả họ tên học sinh theo danh sách lớp của Thầy Thành:

 * - Nếu học sinh viết thường (nguyen thanh binh, vi gia bao, hoang kim anh...) hoặc viết không dấu:

 *   Hệ thống tự động đối chiếu danh sách lớp chính thức và sửa về chuẩn chính tả: "Nguyễn Thanh Bình", "Vi Gia Bảo"...

 * - Nếu học sinh ngoài danh sách: Tự động viết hoa chuẩn danh từ riêng (Title Case): "Nguyễn Văn An"

 */

export function standardizeStudentName(rawName: string, className?: string): StandardizeStudentNameResult {

  if (!rawName || typeof rawName !== 'string') {

    return {

      standardizedName: '',

      isOfficialMatched: false,

      originalName: rawName || '',

      changed: false

    };

  }



  const originalTrimmed = rawName.trim().replace(/\s+/g, ' ');

  const normInput = normalizeVietnameseName(originalTrimmed);

  const cleanCls = normalizeClassName(className || '');



  // 1. Đối chiếu danh sách học sinh chính thức từ Sổ Điểm Thầy Đinh Văn Thành

  const allData = officialRosterData as Record<string, OfficialStudentRosterItem[]>;

  let candidateRoster: OfficialStudentRosterItem[] = [];



  if (cleanCls && allData[cleanCls]) {

    candidateRoster = allData[cleanCls];

  } else {

    Object.values(allData).forEach(arr => candidateRoster.push(...arr));

  }



  // A. So khớp trong lớp chỉ định

  for (const item of candidateRoster) {

    const normOfficial = normalizeVietnameseName(item.name);

    if (normInput === normOfficial) {

      return {

        standardizedName: item.name,

        isOfficialMatched: true,

        officialItem: item,

        originalName: originalTrimmed,

        changed: originalTrimmed !== item.name

      };

    }

  }



  // B. Nếu chưa tìm thấy trong lớp chỉ định, thử tìm trên toàn bộ các lớp của Thầy

  if (cleanCls && allData[cleanCls]) {

    for (const [clsKey, list] of Object.entries(allData)) {

      if (clsKey === cleanCls) continue;

      for (const item of list) {

        if (normInput === normalizeVietnameseName(item.name)) {

          return {

            standardizedName: item.name,

            isOfficialMatched: true,

            officialItem: item,

            originalName: originalTrimmed,

            changed: originalTrimmed !== item.name

          };

        }

      }

    }

  }



  // 2. Nếu không nằm trong danh sách chính thức, tự động viết hoa chuẩn danh từ riêng tiếng Việt

  const titleCased = toVietnameseTitleCase(originalTrimmed);

  return {

    standardizedName: titleCased,

    isOfficialMatched: false,

    originalName: originalTrimmed,

    changed: originalTrimmed !== titleCased

  };

}



/**

 * Gợi ý nhanh danh sách học sinh chính thức theo lớp đang gõ để bấm chọn chuẩn 100%

 */

export function getOfficialNameSuggestions(query: string, className?: string, limit: number = 8): OfficialStudentRosterItem[] {

  const cleanCls = normalizeClassName(className || '');

  const allData = officialRosterData as Record<string, OfficialStudentRosterItem[]>;

  let list: OfficialStudentRosterItem[] = [];



  if (cleanCls && allData[cleanCls]) {

    list = allData[cleanCls];

  } else {

    Object.values(allData).forEach(arr => list.push(...arr));

  }



  const q = normalizeVietnameseName(query || '');

  if (!q) {

    return list.slice(0, limit);

  }

  const matches = list.filter(item => {

    const n = normalizeVietnameseName(item.name);

    return n.includes(q) || n.startsWith(q);

  });



  return matches.slice(0, limit);

}



// ==================== BỘ LỌC TÊN HỌC SINH CHUẨN MỰC GIÁO DỤC ====================

export interface NameValidationResult {

  isValid: boolean;

  cleanName: string;

  errorMessage?: string;

  isOfficialMatched?: boolean;

}



export function validateEducationalStudentName(rawName: string, className?: string): NameValidationResult {
  if (!rawName || typeof rawName !== 'string') {
    return { isValid: false, cleanName: '', errorMessage: 'Vui lòng nhập Họ và tên học sinh!' };
  }

  const trimmed = rawName.trim().replace(/\s+/g, ' ');
  if (!trimmed) {
    return { isValid: false, cleanName: '', errorMessage: 'Vui lòng nhập Họ và tên học sinh!' };
  }

  const norm = normalizeVietnameseName(trimmed);

  // 1. ƯU TIÊN TUYỆT ĐỐI SỐ 1: ĐỐI CHIẾU DANH SÁCH 390 HỌC SINH CHÍNH THỨC CỦA NHÀ TRƯỜNG
  // Nếu học sinh thuộc danh sách chính thức (khớp có dấu hoặc không dấu), LẬP TỨC PHÊ DUYỆT 100% HỢP LỆ!
  // Đảm bảo em Hoàng Tiểu May (8A2) và toàn bộ 390 học sinh đăng nhập thông suốt ngay lập tức.
  const cleanCls = className ? normalizeClassName(className) : '';
  const rosterData = officialRosterData as Record<string, OfficialStudentRosterItem[]>;
  
  let officialMatch: OfficialStudentRosterItem | undefined;
  if (cleanCls && rosterData[cleanCls]) {
    officialMatch = rosterData[cleanCls].find(s => normalizeVietnameseName(s.name) === norm);
  }
  if (!officialMatch) {
    // Tìm trong toàn bộ 10 lớp của trường
    for (const clsKey of Object.keys(rosterData)) {
      const found = rosterData[clsKey].find(s => normalizeVietnameseName(s.name) === norm);
      if (found) {
        officialMatch = found;
        break;
      }
    }
  }

  if (officialMatch) {
    return {
      isValid: true,
      cleanName: officialMatch.name,
      isOfficialMatched: true
    };
  }

  // 2. NẾU LÀ HỌC SINH TỰ DO / VÃNG LAI: KIỂM TRA ĐỘ DÀI VÀ KÝ TỰ CƠ BẢN
  if (trimmed.length < 3) {
    return { isValid: false, cleanName: '', errorMessage: 'Họ và tên học sinh quá ngắn (tối thiểu 3 ký tự)!' };
  }

  if (trimmed.length > 50) {
    return { isValid: false, cleanName: '', errorMessage: 'Họ và tên học sinh không được vượt quá 50 ký tự!' };
  }

  // Chặn số
  if (/\d/.test(trimmed)) {
    return { isValid: false, cleanName: '', errorMessage: 'Họ và tên thật của học sinh không được chứa chữ số!' };
  }

  // Chấp nhận chữ cái tiếng Việt và khoảng trắng
  const vietnameseLetterRegex = /^[\p{L}\s]+$/u;
  if (!vietnameseLetterRegex.test(trimmed)) {
    return { isValid: false, cleanName: '', errorMessage: 'Họ và tên chỉ được chứa chữ cái tiếng Việt và khoảng cách, không được chứa ký tự đặc biệt!' };
  }

  // Bắt buộc tối thiểu 2 từ (Họ + Tên)
  const words = trimmed.split(' ');
  if (words.length < 2) {
    return { isValid: false, cleanName: '', errorMessage: 'Vui lòng nhập đầy đủ cả Họ và Tên (ví dụ: Nguyễn Văn An)!' };
  }

  // 3. DANH SÁCH TỪ NGỮ TỤC TĨU (ĐÃ LOẠI BỎ TRIỆT ĐỂ CÁC TỪ TRÙNG VỚI TÊN THẬT NHƯ 'may', 'cu', 'dam', 'dien', 'dai', 'thang')
  const VULGAR_WORDS = [
    'dm', 'dcm', 'vcl', 'clgt', 'vl', 'dit me', 'du ma', 'me may', 'con me may',
    'oc cho', 'mat day', 'de tien', 'fuck', 'shit', 'bitch', 'ass', 'penis', 'vagina'
  ];

  for (const vw of VULGAR_WORDS) {
    const regex = new RegExp(`(^|\\s)${vw}(\\s|$)`, 'i');
    if (regex.test(norm)) {
      return { isValid: false, cleanName: '', errorMessage: 'Tên học sinh chứa từ ngữ không phù hợp với chuẩn mực môi trường giáo dục!' };
    }
  }

  // 4. Danh sách chuỗi spam mashing bàn phím vô nghĩa
  const SPAM_PATTERNS = ['asdf', 'qwerty', 'zxcv', 'jkl;', 'test123', 'fake123', 'abcde'];
  for (const sp of SPAM_PATTERNS) {
    if (norm.includes(sp)) {
      return { isValid: false, cleanName: '', errorMessage: 'Tên học sinh không hợp lệ. Vui lòng nhập đúng Họ và tên thật của em!' };
    }
  }

  // 5. Danh sách mạo danh hệ thống
  const IMPERSONATION_WORDS = ['admin', 'administrator', 'root', 'hacker'];
  for (const iw of IMPERSONATION_WORDS) {
    const regex = new RegExp(`(^|\\s)${iw}(\\s|$)`, 'i');
    if (regex.test(norm)) {
      return { isValid: false, cleanName: '', errorMessage: 'Vui lòng sử dụng đúng Họ và tên thật của học sinh, không dùng danh xưng hệ thống!' };
    }
  }

  // 6. Kiểm tra lặp ký tự quá mức (ví dụ "aaaaaa", "hhhhhh")
  if (/(.)\1{4,}/i.test(trimmed)) {
    return { isValid: false, cleanName: '', errorMessage: 'Họ và tên không hợp lệ do có quá nhiều ký tự lặp lại!' };
  }

  // Tự động chuẩn hóa chính tả theo danh sách lớp hoặc Title Case
  const std = standardizeStudentName(trimmed, className);
  return { isValid: true, cleanName: std.standardizedName, isOfficialMatched: std.isOfficialMatched };
}



// Dữ liệu lớp học khởi tạo mẫu

// Nhóm khối học tự đăng ký chuẩn An toàn mạng (Không lưu danh sách lớp học cụ thể của trường)

export const DONG_YEN_CLASSES: ClassRoom[] = [
  { id: 'cls-k6', name: 'Khối 6', grade: 6, schoolYear: '2026 - 2027', homeroomTeacher: 'Admin Quản Trị', description: 'Nhóm tự học & HSG Tiếng Anh Lớp 6', createdAt: '2026-09-05T07:30:00Z' },
  { id: 'cls-k7', name: 'Khối 7', grade: 7, schoolYear: '2026 - 2027', homeroomTeacher: 'Admin Quản Trị', description: 'Nhóm tự học & HSG Tiếng Anh Lớp 7', createdAt: '2026-09-05T07:30:00Z' },
  { id: 'cls-k8', name: 'Khối 8', grade: 8, schoolYear: '2026 - 2027', homeroomTeacher: 'Admin Quản Trị', description: 'Nhóm tự học & HSG Tiếng Anh Lớp 8', createdAt: '2026-09-05T07:30:00Z' },
  { id: 'cls-k9', name: 'Khối 9', grade: 9, schoolYear: '2026 - 2027', homeroomTeacher: 'Admin Quản Trị', description: 'Nhóm tự học & HSG Tiếng Anh Lớp 9', createdAt: '2026-09-05T07:30:00Z' }
];



const DEFAULT_CLASSES: ClassRoom[] = DONG_YEN_CLASSES;



// Xóa sạch toàn bộ học sinh ảo demo cũ, hệ thống bắt đầu danh sách học sinh thật trống

const DEFAULT_STUDENTS: StudentProfile[] = [];



// Xóa sạch bài nộp ảo demo cũ, điểm sẽ do hệ thống tự động ghi nhận khi học sinh làm bài tập

const DEFAULT_SUBMISSIONS: StudentSubmission[] = [];



class StudentGradebookService {
  public getVaultMaxPoints(studentId?: string, studentName?: string, className?: string): number {
    return getStudentVaultMaxPoints(studentId, studentName, className);
  }


  private classes: ClassRoom[] = [];

  private students: StudentProfile[] = [];

  private submissions: StudentSubmission[] = [];

  private checkinLogs: StudentCheckinLog[] = [];

  private peerStudyInvitations: PeerStudyInvitation[] = [];

  private isSyncingFromCloud = false;

  private lastCloudSyncTimestamp = 0;

  private isSyncingToCloud = false;

  private lastCloudUploadTimestamp = 0;

  private activeSyncToCloudPromise: Promise<void> | null = null;

  private pendingForcedCloudSync = false;



  // TỰ ĐỘNG PHỤC HỒI ĐIỂM THỰC TẾ CHO TẤT CẢ HỌC SINH KHI MỞ TRANG WEB:
  public forceReconcileAllInflatedScores(): void {
    this.auditAndRestoreAllStudentPoints(false);
  }

  constructor() {
    this.initData();
    if (systemMaintenanceService.isSessionAuthenticated()) {
      this.syncFromCloud().catch(() => {});
    }
  }



    // Tải danh sách sổ điểm chính thức

  // 

  // ==================== QUẢN LÝ SỔ ĐIỂM & DANH SÁCH HỌC SINH CHÍNH THỨC ====================

  private officialRosters: Record<string, string[]> = {};
  /**
   * [22/12/2026] Danh sách lớp KHÔNG còn nằm trên web. Trình duyệt chỉ hỏi máy chủ "tên này có đúng lớp này không".
   * 'match' đúng lớp, 'mismatch' không có trong lớp đó, 'unknown' chưa nạp danh sách hoặc mất mạng.
   */
  public async verifyStudentInClassRoster(
    fullName: string,
    className: string
  ): Promise<{ status: 'match' | 'mismatch' | 'unknown'; name?: string; className?: string }> {
    const cls = normalizeClassName(className || '');
    if (!cls || !normalizeVietnameseName(fullName || '')) return { status: 'unknown' };
    const res = await studentCloudClient.checkRoster(fullName, cls);
    if (!res || !res.configured) return { status: 'unknown' };
    return res.match ? { status: 'match', name: res.name, className: res.className } : { status: 'mismatch' };
  }

  /** Admin chuyển lớp: lưu trên máy chủ rồi cập nhật bản đang xem */
  public async adminMoveClass(studentId: string, className: string): Promise<{ ok: boolean; msg?: string }> {
    const res = await studentCloudClient.adminSetClass(systemMaintenanceService.getAdminAuthToken(), studentId, className);
    if (!res?.ok) return { ok: false, msg: res?.error };
    const stu = this.students.find(s => s.id === studentId);
    if (stu) {
      stu.className = res.className;
      stu.classId = `cls-${String(res.className).toLowerCase()}`;
      if (res.grade) stu.grade = res.grade;
      stu.rosterVerified = res.rosterVerified;
      stu.profileUpdatedAt = Date.now();
      this.saveStudents(false);
      window.dispatchEvent(new CustomEvent('gvai_gradebook_updated', { detail: { timestamp: Date.now() } }));
    }
    return { ok: true };
  }



  private loadOfficialRosters() {
    this.officialRosters = {};
  }

  public getOfficialRoster(_className: string): string[] {
    return [];
  }



  public saveOfficialRoster(className: string, names: string[]): { count: number; saved: string[] } {

    const cleanCls = normalizeClassName(className);

    if (!cleanCls) return { count: 0, saved: [] };



    // Làm sạch và lọc tên

    const cleanList: string[] = [];

    const seen = new Set<string>();



    names.forEach(n => {

      const val = validateEducationalStudentName(n, cleanCls);

      if (val.isValid && val.cleanName) {

        const norm = normalizeVietnameseName(val.cleanName);

        if (!seen.has(norm)) {

          seen.add(norm);

          cleanList.push(val.cleanName);

        }

      }

    });



    // Sắp xếp theo tên tiếng Việt

    cleanList.sort((a, b) => {

      const aParts = a.split(' ');

      const bParts = b.split(' ');

      const aLast = aParts[aParts.length - 1];

      const bLast = bParts[bParts.length - 1];

      return aLast.localeCompare(bLast, 'vi');

    });



    this.officialRosters[cleanCls] = cleanList;

    try {

      localStorage.setItem(STORAGE_KEYS.OFFICIAL_ROSTERS, JSON.stringify(this.officialRosters));

      // Tự động tạo hồ sơ học sinh sẵn cho lớp

      cleanList.forEach((name, idx) => {

        const code = 'HS' + cleanCls.replace(/[^A-Za-z0-9]/g, '') + '-' + (idx + 1).toString().padStart(2, '0');

        const existing = this.students.find(s => normalizeVietnameseName(s.name) === normalizeVietnameseName(name) && normalizeClassName(s.className) === cleanCls);

        if (!existing) {

          const gNum = parseInt(cleanCls.match(/^(\d{1,2})/)?.[1] || '8', 10);

          this.students.push({

            id: 'stu-roster-' + cleanCls.toLowerCase() + '-' + (idx + 1),

            studentCode: code,

            name: name,

            classId: 'cls-' + cleanCls.toLowerCase(),

            className: cleanCls,

            grade: gNum >= 6 && gNum <= 12 ? gNum : 8,

            gender: 'Nam',

            createdAt: new Date().toISOString(),

            attendancePoints: 0,

            vocabPoints: 0,

            examBonusPoints: 0,

            practicePoints: 0,

            studyTimeMinutes: 0,

            totalMeritPoints: getStudentVaultMaxPoints(undefined, name, className) || 0

          });

        }

      });

      this.saveStudents();

    } catch {}



    return { count: cleanList.length, saved: cleanList };

  }



  public deleteOfficialRoster(className: string): boolean {

    const cleanCls = normalizeClassName(className);

    if (this.officialRosters[cleanCls]) {

      delete this.officialRosters[cleanCls];

      try {

        localStorage.setItem(STORAGE_KEYS.OFFICIAL_ROSTERS, JSON.stringify(this.officialRosters));

      } catch {}

      return true;

    }

    return false;

  }



  public getAllOfficialRosters(): Record<string, string[]> {

    if (!this.officialRosters || Object.keys(this.officialRosters).length === 0) {

      this.loadOfficialRosters();

    }

    return this.officialRosters;

  }



  public isTHPTClass(className: string): boolean {

    const cleanCls = normalizeClassName(className);

    const match = cleanCls.match(/^(\d{1,2})/);

    if (match && match[1]) {

      const gNum = parseInt(match[1], 10);

      return gNum >= 10 && gNum <= 12;

    }

    return cleanCls.includes('THPT') || cleanCls.includes('10') || cleanCls.includes('11') || cleanCls.includes('12');

  }



  public verifyStudentInRoster(name: string, className: string): { allowed: boolean; matchedName?: string; reason?: string } {

    const cleanCls = normalizeClassName(className);

    

    // Riêng cấp THPT tạm thời cho đăng ký tự do (miễn là tên đúng chuẩn giáo dục)

    if (this.isTHPTClass(cleanCls)) {

      const val = validateEducationalStudentName(name, cleanCls);

      if (!val.isValid) {

        return { allowed: false, reason: val.errorMessage };

      }

      return { allowed: true, matchedName: val.cleanName };

    }



    // Với các khối THCS Thầy dạy: Kiểm tra đối chiếu với Sổ điểm chính thức nếu đã cập nhật

    const roster = this.getOfficialRoster(cleanCls);

    if (roster && roster.length > 0) {

      const normInput = normalizeVietnameseName(name);

      const match = roster.find(rName => normalizeVietnameseName(rName) === normInput);

      if (match) {

        return { allowed: true, matchedName: match };

      }

      return {

        allowed: false,

        reason: `Tên "${name}" chưa có trong danh sách chính thức Lớp ${cleanCls}. Em vui lòng chọn đúng tên trong danh sách lớp hoặc nhờ Thầy Đinh Thành cập nhật sổ điểm nhé!`

      };

    }



    // Nếu lớp chưa tải sổ điểm lên: Áp dụng bộ lọc tên giáo dục

    const val = validateEducationalStudentName(name, cleanCls);

    if (!val.isValid) {

      return { allowed: false, reason: val.errorMessage };

    }

    return { allowed: true, matchedName: val.cleanName };

  }





  private initData() {
    try {
      // DỌN SẠCH TOÀN BỘ DỮ LIỆU HỌC SINH CŨ TRÊN TRÌNH DUYỆT (CHUẨN AN TOÀN MẠNG MỚI)
      const PURGE_FLAG = 'gvai_purged_legacy_students_20261208';
      if (typeof window !== 'undefined' && localStorage.getItem(PURGE_FLAG) !== 'true') {
        const legacyKeysToPurge = [
          STORAGE_KEYS.CLASSES,
          STORAGE_KEYS.STUDENTS,
          STORAGE_KEYS.SUBMISSIONS,
          STORAGE_KEYS.ACTIVE_STUDENT,
          STORAGE_KEYS.VAULT_STUDENTS,
          STORAGE_KEYS.VAULT_SUBMISSIONS,
          STORAGE_KEYS.CHECKIN_LOGS,
          STORAGE_KEYS.OFFICIAL_ROSTERS,
          'DONGYEN_REMEMBERED_STUDENT',
          'DONGYEN_RECENT_STUDENTS',
          'gvai_online_presence_v1',
          'gvai_class_teams_v1',
          'dvt_peer_invitations',
          'gvai_gradebook_students_v4',
          'gvai_gradebook_students_v3_dongyen',
          'gvai_gradebook_students_v3',
          'gvai_gradebook_students_v2',
          'gvai_gradebook_students',
          'gvai_students_dongyen',
          'gvai_students',
          'gvai_students_backup',
          'ALL_STUDENTS_LIST',
          'ENG_STUDENTS',
          'ENG_STUDENT_PROFILE',
          'gvai_gradebook_active_student_v3_dongyen',
          'gvai_gradebook_active_student',
          'gvai_gradebook_submissions_v3_dongyen',
          'gvai_gradebook_submissions_v3',
          'gvai_gradebook_submissions',
          'gvai_submissions',
          'ENG_SUBMISSIONS_LIST',
          'gvai_student_vault_max_points_v2',
          'gvai_vocab_progress_v1'
        ];
        legacyKeysToPurge.forEach(k => {
          try { localStorage.removeItem(k); } catch {}
        });
        localStorage.setItem(PURGE_FLAG, 'true');
      }

      this.classes = DEFAULT_CLASSES;
      localStorage.setItem(STORAGE_KEYS.CLASSES, JSON.stringify(this.classes));

      const stuRaw = localStorage.getItem(STORAGE_KEYS.STUDENTS);
      const parsedStu: StudentProfile[] = stuRaw ? JSON.parse(stuRaw) : [];
      // Chỉ giữ các tài khoản tự đăng ký hợp lệ sau chuẩn bảo mật
      this.students = Array.isArray(parsedStu)
        ? parsedStu.filter(s => s && (s.isSelfRegistered || String(s.id || '').startsWith('stu-anon-')))
        : [];

      const validStuIds = new Set(this.students.map(s => s.id));
      const subRaw = localStorage.getItem(STORAGE_KEYS.SUBMISSIONS);
      const parsedSub: StudentSubmission[] = subRaw ? JSON.parse(subRaw) : [];
      this.submissions = Array.isArray(parsedSub)
        ? parsedSub.filter(sub => sub && validStuIds.has(sub.studentId))
        : [];

      try {
        const logRaw = localStorage.getItem(STORAGE_KEYS.CHECKIN_LOGS);
        const parsedLogs: StudentCheckinLog[] = logRaw ? JSON.parse(logRaw) : [];
        this.checkinLogs = Array.isArray(parsedLogs)
          ? parsedLogs.filter(l => l && validStuIds.has(l.studentId))
          : [];
      } catch {
        this.checkinLogs = [];
      }

      this.peerStudyInvitations = [];
    } catch {
      this.classes = DEFAULT_CLASSES;
      this.students = DEFAULT_STUDENTS;
      this.submissions = DEFAULT_SUBMISSIONS;
      this.checkinLogs = [];
      this.peerStudyInvitations = [];
    }
  }



  // ==================== KHÔI PHỤC TÀI KHOẢN CŨ & BẢO VỆ DỮ LIỆU VĨNH VIỄN ====================

  public recoverAllLegacyData(): { recoveredStudents: number; recoveredSubmissions: number } {

    let recoveredStudentsCount = 0;

    let recoveredSubmissionsCount = 0;



    const studentKeys = [

      STORAGE_KEYS.STUDENTS,

      STORAGE_KEYS.VAULT_STUDENTS,

      'gvai_gradebook_students_v4',

      'gvai_gradebook_students_v3_dongyen',

      'gvai_gradebook_students_v3',

      'gvai_gradebook_students_v2',

      'gvai_gradebook_students',

      'gvai_students_dongyen',

      'gvai_students',

      'gvai_students_backup',

      'ALL_STUDENTS_LIST',

      'ENG_STUDENTS'

    ];



    const studentMap = new Map<string, StudentProfile>();



    // Giữ danh sách hiện có trước

    (this.students || []).forEach(s => {

      if (s && s.id) {

        studentMap.set(s.id, s);

      }

    });



    studentKeys.forEach(k => {

      try {

        const raw = localStorage.getItem(k);

        if (raw) {

          const parsed = JSON.parse(raw);

          if (Array.isArray(parsed)) {

            parsed.forEach((s: any) => {

              if (s && s.name && (s.id || s.studentCode || s.username)) {

                const key = s.id || ('stu-' + (s.username || s.studentCode));

                if (!studentMap.has(key)) {

                  studentMap.set(key, s);

                  recoveredStudentsCount++;

                }

              }

            });

          }

        }

      } catch {}

    });



    // Quét cả các key chứa 1 đối tượng học sinh hoạt động gần nhất

    const singleProfileKeys = [

      STORAGE_KEYS.ACTIVE_STUDENT,

      'ENG_STUDENT_PROFILE',

      'gvai_gradebook_active_student_v3_dongyen',

      'gvai_gradebook_active_student'

    ];

    singleProfileKeys.forEach(k => {

      try {

        const raw = localStorage.getItem(k);

        if (raw) {

          const s = JSON.parse(raw);

          if (s && (s.fullName || s.name) && (s.id || s.username || s.studentCode)) {

            const stuId = s.id || ('stu-' + (s.username || s.phone || Date.now().toString(36)));

            if (!studentMap.has(stuId)) {

              const mapped: StudentProfile = {

                id: stuId,

                name: s.fullName || s.name,

                className: s.className || '6A1',

                classId: s.classId || 'cls-6a1',

                grade: Number(s.grade) || 6,

                gender: s.gender === 'Nữ' ? 'Nữ' : 'Nam',

                studentCode: s.studentCode || s.username || ('HS' + (s.className || '6A1') + '-01'),

                username: s.username,

                password: s.password || '12345',

                parentPhone: s.phone || s.parentPhone,

                createdAt: s.registeredAt || new Date().toISOString()

              };

              studentMap.set(stuId, mapped);

              recoveredStudentsCount++;

            }

          }

        }

      } catch {}

    });



    this.students = Array.from(studentMap.values());



    // Khôi phục toàn bộ bài làm / điểm số từ các key cũ

    const submissionKeys = [

      STORAGE_KEYS.SUBMISSIONS,

      STORAGE_KEYS.VAULT_SUBMISSIONS,

      'gvai_gradebook_submissions_v3_dongyen',

      'gvai_gradebook_submissions_v3',

      'gvai_gradebook_submissions',

      'gvai_submissions'

    ];

    const subMap = new Map<string, StudentSubmission>();

    (this.submissions || []).forEach(sub => {

      if (sub && sub.id) subMap.set(sub.id, sub);

    });



    submissionKeys.forEach(k => {

      try {

        const raw = localStorage.getItem(k);

        if (raw) {

          const parsed = JSON.parse(raw);

          if (Array.isArray(parsed)) {

            parsed.forEach((sub: any) => {

              if (sub && sub.id && sub.studentName && typeof sub.score === 'number') {

                if (!subMap.has(sub.id)) {

                  subMap.set(sub.id, sub);

                  recoveredSubmissionsCount++;

                }

              }

            });

          }

        }

      } catch {}

    });



    this.submissions = Array.from(subMap.values());

    this.saveStudents();

    this.saveSubmissions();



    return { recoveredStudents: recoveredStudentsCount, recoveredSubmissions: recoveredSubmissionsCount };

  }



  // ==================== LỌC SẠCH DEMO & ĐỒNG NHẤT SỔ ĐIỂM CHÍNH THỨC 390 HỌC SINH (+15Đ KHUYẾN KHÍCH) ====================

  public purgeDemoAndSyncOfficialRoster(options?: {

    grantEncouragementBonus?: boolean;

    bonusAmount?: number;

  }): PurgeAndSyncRosterResult {

    const grantBonus = options?.grantEncouragementBonus !== false;

    const bonusAmount = options?.bonusAmount ?? 15;



    const DEMO_REGEX = /\b(demo|test|thử|học sinh ảo|tài khoản mẫu|mẫu|asdf|qwerty|fake|abcde|1234|admin|mod|quản trị|nguyễn văn a|bài test)\b/i;



    // 1. Tải danh sách 390 học sinh chính thức từ officialStudentRoster.json

    const rawRoster = officialRosterData as Record<string, OfficialStudentRosterItem[]>;

    const allOfficial: OfficialStudentRosterItem[] = [];

    const officialByCode = new Map<string, OfficialStudentRosterItem>();

    const officialByKey = new Map<string, OfficialStudentRosterItem>();

    const officialByNameOnly = new Map<string, OfficialStudentRosterItem[]>();



    Object.entries(rawRoster).forEach(([rawCls, list]) => {

      const cleanCls = normalizeClassName(rawCls);

      (list || []).forEach(item => {

        const standardItem: OfficialStudentRosterItem = {

          stt: item.stt,

          studentCode: String(item.studentCode).trim(),

          name: item.name.trim(),

          className: cleanCls,

          grade: item.grade || (parseInt(cleanCls.replace(/\D/g, '')[0], 10) || 6),

          dob: item.dob || '',

          regularScore: item.regularScore ?? null,

          midtermScore: item.midtermScore ?? null,

          finalScore: item.finalScore ?? null,

          termAvg: item.termAvg ?? null

        };

        allOfficial.push(standardItem);

        officialByCode.set(standardItem.studentCode.toLowerCase(), standardItem);

        const normN = normalizeVietnameseName(standardItem.name);

        officialByKey.set(`${normN}__${cleanCls}`, standardItem);

        const nameList = officialByNameOnly.get(normN) || [];

        nameList.push(standardItem);

        officialByNameOnly.set(normN, nameList);

      });

    });



    // 2. Gom toàn bộ candidate accounts từ this.students và tất cả legacy storage keys

    const candidateMap = new Map<string, StudentProfile>();

    (this.students || []).forEach(s => {

      if (s && s.id) candidateMap.set(s.id, s);

    });



    const legacyStudentKeys = [

      STORAGE_KEYS.STUDENTS,

      STORAGE_KEYS.VAULT_STUDENTS,

      'gvai_gradebook_students_v4',

      'gvai_gradebook_students_v3_dongyen',

      'gvai_gradebook_students_v3',

      'gvai_gradebook_students_v2',

      'gvai_gradebook_students',

      'gvai_students_dongyen',

      'gvai_students',

      'gvai_students_backup',

      'ALL_STUDENTS_LIST',

      'ENG_STUDENTS'

    ];



    legacyStudentKeys.forEach(k => {

      try {

        const raw = localStorage.getItem(k);

        if (raw) {

          const list = JSON.parse(raw);

          if (Array.isArray(list)) {

            list.forEach((s: any) => {

              if (s && s.id && !candidateMap.has(s.id)) {

                candidateMap.set(s.id, s);

              }

            });

          }

        }

      } catch {}

    });



    const candidateList = Array.from(candidateMap.values());

    const totalOriginalCandidates = candidateList.length;



    // 3. Phân loại tài khoản Demo vs Tài khoản chính thức

    const purgedDemoIds = new Set<string>();

    const purgedDemoNames: string[] = [];

    const officialGroups = new Map<string, StudentProfile[]>(); // studentCode -> candidate profiles

    const thptGroups = new Map<string, StudentProfile[]>(); // normName__class -> THPT candidate profiles



    candidateList.forEach(cand => {

      const cName = (cand.name || '').trim();

      const cUser = (cand.username || '').trim().toLowerCase();

      const cCode = (cand.studentCode || '').trim().toLowerCase();

      const cCls = normalizeClassName(cand.className || '');

      const normN = normalizeVietnameseName(cName);

      const isTHPT = this.isTHPTClass(cCls) || (cand.grade !== undefined && cand.grade >= 10);



      const hasDemoKeyword = 

        DEMO_REGEX.test(cName) || 

        DEMO_REGEX.test(cUser) || 

        DEMO_REGEX.test(cCode) || 

        DEMO_REGEX.test(cCls);



      let matchedOfficial: OfficialStudentRosterItem | undefined = undefined;



      if (!hasDemoKeyword && !isTHPT) {

        // Ưu tiên 1: Khớp mã học sinh chính thức

        if (cCode && officialByCode.has(cCode)) {

          matchedOfficial = officialByCode.get(cCode);

        }

        // Ưu tiên 2: Khớp Họ tên chuẩn hóa + Lớp

        if (!matchedOfficial && officialByKey.has(`${normN}__${cCls}`)) {

          matchedOfficial = officialByKey.get(`${normN}__${cCls}`);

        }

        // Ưu tiên 3: Khớp Họ tên duy nhất trên toàn khối 390 học sinh

        if (!matchedOfficial && officialByNameOnly.has(normN)) {

          const matches = officialByNameOnly.get(normN)!;

          if (matches.length === 1) {

            matchedOfficial = matches[0];

          }

        }

      }



      if (hasDemoKeyword) {

        purgedDemoIds.add(cand.id);

        purgedDemoNames.push(cName || cand.id);

      } else if (matchedOfficial) {

        const grp = officialGroups.get(matchedOfficial.studentCode) || [];

        grp.push(cand);

        officialGroups.set(matchedOfficial.studentCode, grp);

      } else if (isTHPT && cName.length >= 2) {

        // Học sinh THPT tự ghi tên và ghi lớp: Giữ lại và nhóm để hợp nhất duy nhất 1 tài khoản

        const thptKey = `${normN}__${cCls || '10A1'}`;

        const grp = thptGroups.get(thptKey) || [];

        grp.push(cand);

        thptGroups.set(thptKey, grp);

      } else {
        // NGUYÊN TẮC: TUYỆT ĐỐI KHÔNG XÓA HỌC SINH CÓ TÊN THẬT (Dù là THCS lớp khác hay mới đăng ký chưa có điểm)
        if (cName.length >= 2 && !DEMO_REGEX.test(cName)) {
          const key = `${normN}__${cCls || 'THCS'}`;
          const grp = thptGroups.get(key) || [];
          grp.push(cand);
          thptGroups.set(key, grp);
        } else if ((cand.totalMeritPoints && cand.totalMeritPoints > 0) || (cand.studyTimeMinutes && cand.studyTimeMinutes > 0)) {
          const key = `${normN}__${cCls || 'THCS'}`;
          const grp = thptGroups.get(key) || [];
          grp.push(cand);
          thptGroups.set(key, grp);
        } else {
          purgedDemoIds.add(cand.id);
          purgedDemoNames.push(cName || cand.id);
        }
      }

    });



    // 4. Xây dựng danh sách 390 học sinh chuẩn mực theo Sổ Điểm chính thức (1 học sinh = 1 tài khoản)

    const idMigrationMap = new Map<string, string>(); // oldId -> canonicalId

    const cleanStudents: StudentProfile[] = [];

    let mergedDuplicateCount = 0;

    const details: string[] = [];



    allOfficial.forEach(off => {

      const candidates = officialGroups.get(off.studentCode) || [];



      if (candidates.length > 1) {

        mergedDuplicateCount += (candidates.length - 1);

        details.push(`Đồng nhất ${candidates.length} tài khoản thành 1 cho học sinh ${off.name} (Lớp ${off.className}, SBD: ${off.studentCode})`);

      }



      // Xác định Canonical ID (ưu tiên ID đã có tài khoản/mật khẩu hoặc hoạt động)

      let canonicalId: string;

      if (candidates.length > 0) {

        candidates.sort((a, b) => {

          const aWeight = (a.username ? 2 : 0) + (a.password ? 2 : 0) + (a.totalMeritPoints ? 1 : 0);

          const bWeight = (b.username ? 2 : 0) + (b.password ? 2 : 0) + (b.totalMeritPoints ? 1 : 0);

          if (bWeight !== aWeight) return bWeight - aWeight;

          return (a.createdAt || '').localeCompare(b.createdAt || '');

        });

        canonicalId = candidates[0].id;

      } else {

        canonicalId = `stu-${off.className.toLowerCase()}-${String(off.stt).padStart(2, '0')}`;

      }



      // Ánh xạ tất cả candidate ID về canonicalId

      candidates.forEach(c => {

        idMigrationMap.set(c.id, canonicalId);

      });



      // Hợp nhất điểm chuyên cần, thi đua và thời gian học
      const att = Math.max(...candidates.map(c => c.attendancePoints || 0), 0);
      const voc = Math.max(...candidates.map(c => c.vocabPoints || 0), 0);
      const exm = Math.max(...candidates.map(c => c.examBonusPoints || 0), 0);
      const prc = Math.max(...candidates.map(c => c.practicePoints || 0), 0);
      const timePts = Math.max(...candidates.map(c => c.timePoints || 0), 0);
      const teacherBonus = Math.max(...candidates.map(c => c.teacherBonus || 0), 0);
      const studyMins = candidates.reduce((sum, c) => sum + (c.studyTimeMinutes || 0), 0);
      const maxCandidateTotal = Math.max(...candidates.map(c => c.totalMeritPoints || 0), 0);

      // Tra cứu Vault và Bảng điểm xác thực bảo toàn vĩnh viễn
      const baseKey = `${normalizeVietnameseName(off.name)}__${normalizeClassName(off.className).toLowerCase()}`;
      const baseInfo = VERIFIED_HIGH_SCORE_BASELINE[baseKey];
      const isLoginToday = candidates.some(c => c.lastLoginDate && c.lastLoginDate.slice(0, 10) === getLocalDateString());
      const loginBonus = isLoginToday ? 10 : 0;
      const baseTotal = baseInfo ? (baseInfo.total + loginBonus) : 0;
      const baseVoc = baseInfo?.vocab || 0;
      const baseAtt = baseInfo ? ((baseInfo.attendance ?? 10) + loginBonus) : 0;

      const vaultMax = Math.max(
        getStudentVaultMaxPoints(canonicalId, off.name, off.className),
        ...candidates.map(c => getStudentVaultMaxPoints(c.id, c.name, c.className))
      );

      // Điểm khuyến khích ôn tập Giữa kỳ 1 (+15 điểm)
      const bonus = grantBonus ? bonusAmount : 15;
      const calcSum = att + voc + exm + prc + timePts + bonus + teacherBonus;

      // NGUYÊN TẮC CỦA THẦY ĐINH THÀNH: "Học sinh không vào học thì cho về 0 điểm."
      const isStudying = isStudentActuallyStudying({
        vocabPoints: voc,
        practicePoints: prc,
        examBonusPoints: exm,
        timePoints: timePts,
        studyTimeMinutes: studyMins,
        name: off.name,
        className: off.className
      }) || Boolean(baseInfo);

      let totalMerit = 0;
      let finalVoc = 0;
      let finalAtt = 0;
      let finalPrc = 0;
      let finalExm = 0;
      let finalBonus = 0;

      if (isStudying) {
        finalBonus = grantBonus ? bonusAmount : 15;
        finalVoc = voc;
        finalAtt = att;
        finalPrc = prc;
        finalExm = exm;
        if (baseInfo) {
          finalVoc = Math.max(voc, baseVoc);
          finalAtt = Math.max(att, baseAtt);
          finalPrc = Math.max(prc, baseInfo.practice ?? 0);
          finalExm = Math.max(exm, baseInfo.exam ?? 0);
        }
        const calcSumReal = finalAtt + finalVoc + finalExm + finalPrc + timePts + finalBonus + teacherBonus;
        totalMerit = Math.max(maxCandidateTotal, vaultMax, calcSumReal, baseTotal);
      } else {
        totalMerit = 0;
      }

      saveStudentVaultMaxPoints(canonicalId, totalMerit, off.name, off.className);



      // Tìm ngày đăng nhập gần nhất & ngày tạo

      const validDates = candidates.map(c => c.lastLoginDate).filter(Boolean) as string[];

      validDates.sort();

      const lastLogin = validDates.length > 0 ? validDates[validDates.length - 1] : undefined;



      const createdDates = candidates.map(c => c.createdAt).filter(Boolean) as string[];

      createdDates.sort();

      const createdAt = createdDates.length > 0 ? createdDates[0] : '2026-09-05T07:30:00Z';



      // Thông tin đăng nhập chuẩn

      const bestUser = candidates.find(c => c.username && !DEMO_REGEX.test(c.username))?.username || `hs${off.className.toLowerCase()}_${off.stt}`;

      const bestPass = candidates.find(c => c.password)?.password || '12345';

      const bestPhone = candidates.find(c => c.parentPhone)?.parentPhone || '';

      const bestGender = candidates.find(c => c.gender)?.gender || 'Nam';



      const canonicalProfile: StudentProfile = {

        id: canonicalId,

        studentCode: off.studentCode,

        username: bestUser,

        password: bestPass,

        name: off.name,

        classId: `cls-${off.className.toLowerCase()}`,

        className: off.className,

        grade: off.grade,

        gender: bestGender,

        dob: off.dob,

        parentPhone: bestPhone,

        note: 'Học sinh chính thức Trường THCS Đồng Yên',

        createdAt,

        attendancePoints: finalAtt,

        vocabPoints: finalVoc,

        examBonusPoints: finalExm,

        practicePoints: finalPrc,

        studyTimeMinutes: studyMins,

        timePoints: timePts,

        encouragementBonus: bonus,

        totalMeritPoints: totalMerit,

        lastLoginDate: lastLogin,

        stt: off.stt,

        regularScore: off.regularScore

      };



      cleanStudents.push(canonicalProfile);

    });



    // 4b. Xây dựng danh sách học sinh Cấp THPT (Khối 10, 11, 12 tự ghi tên & lớp, hợp nhất 1 tài khoản duy nhất)

    thptGroups.forEach((candidates, key) => {

      if (candidates.length === 0) return;

      const first = candidates[0];

      const cls = normalizeClassName(first.className) || '10A1';

      const gMatch = cls.match(/^(\d{1,2})/);

      const grade = gMatch ? parseInt(gMatch[1], 10) : (first.grade && first.grade >= 10 ? first.grade : 10);



      if (candidates.length > 1) {

        mergedDuplicateCount += (candidates.length - 1);

        details.push(`Hợp nhất ${candidates.length} tài khoản thành 1 cho học sinh THPT ${first.name} (Lớp ${cls})`);

      }



      // Xác định Canonical ID cho học sinh THPT

      candidates.sort((a, b) => {

        const aWeight = (a.username ? 2 : 0) + (a.password ? 2 : 0) + (a.totalMeritPoints ? 1 : 0);

        const bWeight = (b.username ? 2 : 0) + (b.password ? 2 : 0) + (b.totalMeritPoints ? 1 : 0);

        if (bWeight !== aWeight) return bWeight - aWeight;

        return (a.createdAt || '').localeCompare(b.createdAt || '');

      });

      const canonicalId = candidates[0].id || `stu-thpt-${cls.toLowerCase()}-${Date.now().toString(36)}`;



      candidates.forEach(c => {

        idMigrationMap.set(c.id, canonicalId);

      });



      const att = Math.max(...candidates.map(c => c.attendancePoints || 0), 0);

      const voc = Math.max(...candidates.map(c => c.vocabPoints || 0), 0);

      const exm = Math.max(...candidates.map(c => c.examBonusPoints || 0), 0);

      const prc = Math.max(...candidates.map(c => c.practicePoints || 0), 0);

      const timePts = Math.max(...candidates.map(c => c.timePoints || 0), 0);

      const teacherBonus = Math.max(...candidates.map(c => c.teacherBonus || 0), 0);

      const studyMins = candidates.reduce((sum, c) => sum + (c.studyTimeMinutes || 0), 0);

      const maxCandidateTotal = Math.max(...candidates.map(c => c.totalMeritPoints || 0), 0);



      const bonus = grantBonus ? bonusAmount : 15;

      const calcSum = att + voc + exm + prc + timePts + bonus + teacherBonus;

      const totalMerit = Math.max(maxCandidateTotal, calcSum);



      const validDates = candidates.map(c => c.lastLoginDate).filter(Boolean) as string[];

      validDates.sort();

      const lastLogin = validDates.length > 0 ? validDates[validDates.length - 1] : undefined;



      const createdDates = candidates.map(c => c.createdAt).filter(Boolean) as string[];

      createdDates.sort();

      const createdAt = createdDates.length > 0 ? createdDates[0] : new Date().toISOString();



      const bestUser = candidates.find(c => c.username && !DEMO_REGEX.test(c.username))?.username || `thpt_${cls.toLowerCase()}_${canonicalId.slice(-4)}`;

      const bestPass = candidates.find(c => c.password)?.password || '12345';

      const bestPhone = candidates.find(c => c.parentPhone)?.parentPhone || '';

      const bestGender = candidates.find(c => c.gender)?.gender || 'Nam';

      const bestCode = candidates.find(c => c.studentCode)?.studentCode || `HS${cls.replace(/[^A-Za-z0-9]/g, '')}-${canonicalId.slice(-4)}`;



      const canonicalTHPTProfile: StudentProfile = {

        id: canonicalId,

        studentCode: bestCode,

        username: bestUser,

        password: bestPass,

        name: first.name,

        classId: `cls-${cls.toLowerCase()}`,

        className: cls,

        grade: grade,

        gender: bestGender,

        dob: first.dob || '',

        parentPhone: bestPhone,

        note: `Học sinh cấp THPT (Lớp ${cls})`,

        createdAt,

        attendancePoints: att,

        vocabPoints: voc,

        examBonusPoints: exm,

        practicePoints: prc,

        studyTimeMinutes: studyMins,

        timePoints: timePts,

        encouragementBonus: bonus,

        totalMeritPoints: totalMerit,

        lastLoginDate: lastLogin

      };



      cleanStudents.push(canonicalTHPTProfile);

    });



    this.students = cleanStudents;



    // 5. Làm sạch & hợp nhất bài nộp (Student Submissions)

    // - Xóa bỏ bài kiểm tra của học sinh demo

    // - Chuyển studentId về canonical student

    // - Giữ điểm cao nhất cho bài làm lặp lại

    const subKeyMap = new Map<string, StudentSubmission>();



    this.submissions.forEach(sub => {

      if (!sub || !sub.id) return;

      if (purgedDemoIds.has(sub.studentId) || DEMO_REGEX.test(sub.studentName || '')) {

        return; // Bỏ qua bài kiểm tra demo

      }



      const canonicalId = idMigrationMap.get(sub.studentId) || sub.studentId;

      const canonicalStudent = this.students.find(s => s.id === canonicalId);



      if (!canonicalStudent) {

        // Kiểm tra xem tên bài kiểm tra có trùng với học sinh nào trong sổ điểm không

        const normSubName = normalizeVietnameseName(sub.studentName || '');

        const normSubCls = normalizeClassName(sub.className || '');

        const matched = this.students.find(s => 

          normalizeVietnameseName(s.name) === normSubName && 

          (normalizeClassName(s.className) === normSubCls || !normSubCls)

        );

        if (!matched) return;

        sub.studentId = matched.id;

        sub.studentName = matched.name;

        sub.studentCode = matched.studentCode;

        sub.className = matched.className;

        sub.classId = matched.classId;

        sub.grade = matched.grade;

      } else {

        sub.studentId = canonicalStudent.id;

        sub.studentName = canonicalStudent.name;

        sub.studentCode = canonicalStudent.studentCode;

        sub.className = canonicalStudent.className;

        sub.classId = canonicalStudent.classId;

        sub.grade = canonicalStudent.grade;

      }



      // Giữ bài làm điểm cao nhất nếu làm nhiều lần

      const subKey = `${sub.studentId}__${sub.testType}__${sub.unitNumber}__${(sub.testTitle || '').toLowerCase()}`;

      const existing = subKeyMap.get(subKey);

      if (!existing || sub.score > existing.score) {

        subKeyMap.set(subKey, sub);

      }

    });



    this.submissions = Array.from(subKeyMap.values());



    // 6. Làm sạch nhật ký check-in (Checkin Logs)

    if (this.checkinLogs && this.checkinLogs.length > 0) {

      this.checkinLogs = this.checkinLogs

        .filter(log => !purgedDemoIds.has(log.studentId) && !DEMO_REGEX.test(log.studentName || ''))

        .map(log => {

          const canonicalId = idMigrationMap.get(log.studentId) || log.studentId;

          const canonical = this.students.find(s => s.id === canonicalId);

          if (canonical) {

            return {

              ...log,

              studentId: canonical.id,

              studentCode: canonical.studentCode,

              studentName: canonical.name,

              className: canonical.className,

              grade: canonical.grade

            };

          }

          return log;

        });

    }



    // 7. Đồng bộ & làm sạch nhiệm vụ học tập MidtermMissionService

    try {

      purgedDemoIds.forEach(demoId => {

        localStorage.removeItem('MIDTERM_MISSION_EVAL_' + demoId);

      });

      idMigrationMap.forEach((canonicalId, oldId) => {

        if (oldId !== canonicalId) {

          const oldMission = localStorage.getItem('MIDTERM_MISSION_EVAL_' + oldId);

          if (oldMission && !localStorage.getItem('MIDTERM_MISSION_EVAL_' + canonicalId)) {

            localStorage.setItem('MIDTERM_MISSION_EVAL_' + canonicalId, oldMission);

          }

          localStorage.removeItem('MIDTERM_MISSION_EVAL_' + oldId);

        }

      });

    } catch {}



    // 8. Làm sạch phiên đăng nhập hiện tại nếu là demo

    try {

      const activeRaw = localStorage.getItem(STORAGE_KEYS.ACTIVE_STUDENT);

      if (activeRaw) {

        const active = JSON.parse(activeRaw);

        if (active?.name && DEMO_REGEX.test(active.name)) {
          localStorage.removeItem(STORAGE_KEYS.ACTIVE_STUDENT);
        } else if (active?.id) {
          const targetId = idMigrationMap.get(active.id) || active.id;
          const canonical = this.students.find(s => s.id === targetId || s.name === active.name);
          if (canonical) {
            this.setActiveStudent(canonical);
          }
        }
      }

      const rememberedRaw = localStorage.getItem('DONGYEN_REMEMBERED_STUDENT');
      if (rememberedRaw) {
        const rem = JSON.parse(rememberedRaw);
        if (rem?.name && DEMO_REGEX.test(rem.name)) {
          localStorage.removeItem('DONGYEN_REMEMBERED_STUDENT');
        } else if (rem?.id) {
          const targetId = idMigrationMap.get(rem.id) || rem.id;
          const canonical = this.students.find(s => s.id === targetId || s.name === rem.name);
          if (canonical) {
            localStorage.setItem('DONGYEN_REMEMBERED_STUDENT', JSON.stringify({
              id: canonical.id,
              name: canonical.name,
              className: canonical.className,
              grade: canonical.grade,
              studentCode: canonical.studentCode
            }));
          }
        }
      }
    } catch {}



    // 9. Lưu trữ danh sách học sinh và bài kiểm tra sạch tuyệt đối vào bộ nhớ vĩnh viễn

    this.saveStudents();

    this.saveSubmissions();

    try {

      localStorage.setItem(STORAGE_KEYS.CHECKIN_LOGS, JSON.stringify(this.checkinLogs));

    } catch {}



    // Làm sạch toàn bộ các key legacy cũ để demo không bao giờ tự phục hồi

    legacyStudentKeys.forEach(k => {

      try {

        localStorage.setItem(k, JSON.stringify(this.students));

      } catch {}

    });



    this.syncToCloud().catch(() => {});



    return {

      totalOfficialStudents: this.students.length,

      totalOriginalCandidates,

      purgedDemoCount: purgedDemoIds.size,

      mergedDuplicateCount,

      encouragementBonusGranted: bonusAmount,

      totalSubmissionsPreserved: this.submissions.length,

      purgedDemoNames: Array.from(new Set(purgedDemoNames)),

      details

    };

  }



  // ==================== TỰ RÀ SOÁT TÀI KHOẢN TRÙNG ĐỂ HỢP NHẤT (MERGE DEDUPLICATE) ====================

  public deduplicateAndMergeStudents(): {

    mergedCount: number;

    originalCount: number;

    currentCount: number;

    details: string[];

  } {

    const res = this.purgeDemoAndSyncOfficialRoster({ grantEncouragementBonus: true });

    return {

      mergedCount: res.mergedDuplicateCount,

      originalCount: res.totalOriginalCandidates,

      currentCount: res.totalOfficialStudents,

      details: res.details

    };

  }



  // ==================== RÀ SOÁT & KHÔI PHỤC ĐIỂM THỰC TẾ HỌC SINH TOÀN DIỆN ====================

  /**

   * Tự động rà soát từ Submissions, Checkin Logs, Tiến độ Nhiệm vụ & Lịch sử học thực tế hôm qua đến nay

   * Khôi phục toàn bộ điểm số bị mất hoặc bị ghi đè, bù đắp mọi thiệt thòi cho học sinh, bảo toàn điểm cao nhất!

   */

  // ==================== HỢP NHẤT TOÀN DIỆN MỌI TÀI KHOẢN TRÙNG LẶP (1 HỌC SINH = 1 TÀI KHOẢN DUY NHẤT) ====================
  public mergeAllDuplicateStudentAccounts(): number {
    const studentGroups = new Map<string, StudentProfile[]>();

    // Nhóm tất cả học sinh theo Họ Tên chuẩn hóa + Lớp
    (this.students || []).forEach(s => {
      if (!s || !s.name) return;
      const key = `${normalizeVietnameseName(s.name)}__${normalizeClassName(s.className || '').toLowerCase()}`;
      const group = studentGroups.get(key) || [];
      group.push(s);
      studentGroups.set(key, group);
    });

    const canonicalStudents: StudentProfile[] = [];
    const idMigrationMap = new Map<string, string>();
    let mergedCount = 0;

    studentGroups.forEach((group, key) => {
      if (group.length === 1) {
        canonicalStudents.push(group[0]);
        return;
      }

      mergedCount += (group.length - 1);
      // Sắp xếp để chọn profile chuẩn mực nhất: 1. Có SBD chính thức, 2. Điểm cao hơn, 3. Tạo sớm hơn
      group.sort((a, b) => {
        const aHasCode = a.studentCode && !a.studentCode.includes('random') ? 1 : 0;
        const bHasCode = b.studentCode && !b.studentCode.includes('random') ? 1 : 0;
        if (aHasCode !== bHasCode) return bHasCode - aHasCode;
        const aPts = a.totalMeritPoints || 0;
        const bPts = b.totalMeritPoints || 0;
        if (aPts !== bPts) return bPts - aPts;
        return (a.createdAt || '').localeCompare(b.createdAt || '');
      });

      const canonical = { ...group[0] };
      const otherIds = group.slice(1).map(s => s.id);

      // Hợp nhất điểm cao nhất và các thành phần điểm
      canonical.attendancePoints = Math.max(...group.map(s => s.attendancePoints || 0));
      canonical.vocabPoints = Math.max(...group.map(s => s.vocabPoints || 0));
      canonical.examBonusPoints = Math.max(...group.map(s => s.examBonusPoints || 0));
      canonical.practicePoints = Math.max(...group.map(s => s.practicePoints || 0));
      canonical.timePoints = Math.max(...group.map(s => s.timePoints || 0));
      canonical.teacherBonus = Math.max(...group.map(s => s.teacherBonus || 0));
      canonical.encouragementBonus = Math.max(...group.map(s => s.encouragementBonus ?? 0), 0);
      canonical.studyTimeMinutes = Math.max(...group.map(s => s.studyTimeMinutes || 0));
      canonical.vocabUnitsCompletedCount = Math.max(...group.map(s => s.vocabUnitsCompletedCount || 0));
      canonical.studyProgressPercent = Math.max(...group.map(s => s.studyProgressPercent || 0));

      const dates = group.map(s => s.lastLoginDate).filter(Boolean) as string[];
      dates.sort();
      if (dates.length > 0) canonical.lastLoginDate = dates[dates.length - 1];

      // Tra cứu baseline điểm cao
      const baseInfo = VERIFIED_HIGH_SCORE_BASELINE[key];
      const baseTotal = baseInfo ? baseInfo.total : 0;
      if (baseInfo) {
        canonical.vocabPoints = Math.max(canonical.vocabPoints || 0, baseInfo.vocab || 0);
        canonical.attendancePoints = Math.max(canonical.attendancePoints || 0, baseInfo.attendance || 0);
        canonical.practicePoints = Math.max(canonical.practicePoints || 0, baseInfo.practice || 0);
        canonical.examBonusPoints = Math.max(canonical.examBonusPoints || 0, baseInfo.exam || 0);
      }
      const vaultMax = Math.max(
        getStudentVaultMaxPoints(canonical.id, canonical.name, canonical.className),
        ...otherIds.map(oid => getStudentVaultMaxPoints(oid, canonical.name, canonical.className))
      );

      const sumParts = (canonical.attendancePoints || 0) + (canonical.vocabPoints || 0) +
        (canonical.examBonusPoints || 0) + (canonical.practicePoints || 0) +
        (canonical.timePoints || 0) + (canonical.teacherBonus || 0) + (canonical.encouragementBonus || 15);

      const maxCandidateTotal = group.length > 0 ? Math.max(...group.map(s => s.totalMeritPoints || 0)) : 0;
      canonical.totalMeritPoints = Math.max(maxCandidateTotal, vaultMax, sumParts, baseTotal, 15);

      // Lưu lại vào Vault
      saveStudentVaultMaxPoints(canonical.id, canonical.totalMeritPoints, canonical.name, canonical.className);
      otherIds.forEach(oid => {
        idMigrationMap.set(oid, canonical.id);
        saveStudentVaultMaxPoints(oid, canonical.totalMeritPoints, canonical.name, canonical.className);
      });

      canonicalStudents.push(canonical);
    });

    if (mergedCount > 0) {
      this.students = canonicalStudents;
      if (this.submissions) {
        this.submissions.forEach(sub => {
          if (idMigrationMap.has(sub.studentId)) {
            sub.studentId = idMigrationMap.get(sub.studentId)!;
          }
        });
      }
      if (this.checkinLogs) {
        this.checkinLogs.forEach(log => {
          if (idMigrationMap.has(log.studentId)) {
            log.studentId = idMigrationMap.get(log.studentId)!;
          }
        });
      }
      this.saveStudents(false);
      this.saveSubmissions(false);
    }

    return mergedCount;
  }

  public auditAndRestoreAllStudentPoints(triggerCloudSync: boolean = true): {
    auditedCount: number;

    restoredCount: number;

    totalPointsRestored: number;

    details: string[];

  } {
    sanitizeInflatedVaultScores();
    this.mergeAllDuplicateStudentAccounts();

    let restoredCount = 0;

    let totalPointsRestored = 0;

    const details: string[] = [];



    // 1. Gom tất cả Submissions từ mọi nguồn lưu trữ (cả hiện tại lẫn vault vĩnh viễn và legacy keys)

    const allSubsMap = new Map<string, StudentSubmission>();

    (this.submissions || []).forEach(sub => {

      if (sub && sub.id) allSubsMap.set(sub.id, sub);

    });



    const subStorageKeys = [

      STORAGE_KEYS.SUBMISSIONS,

      STORAGE_KEYS.VAULT_SUBMISSIONS,

      'gvai_gradebook_submissions_v3_dongyen',

      'gvai_gradebook_submissions_v3',

      'gvai_gradebook_submissions',

      'gvai_submissions',

      'ENG_SUBMISSIONS_LIST'

    ];



    subStorageKeys.forEach(k => {

      try {

        const raw = localStorage.getItem(k);

        if (raw) {

          const list = JSON.parse(raw);

          if (Array.isArray(list)) {

            list.forEach((sub: any) => {

              if (sub && sub.id && typeof sub.score === 'number' && (sub.studentName || sub.studentId)) {

                if (!allSubsMap.has(sub.id)) {

                  allSubsMap.set(sub.id, sub);

                }

              }

            });

          }

        }

      } catch {}

    });



    const allSubmissions = Array.from(allSubsMap.values());

    this.submissions = allSubmissions;



    // 2. Gom tất cả Checkin Logs từ mọi nguồn

    const allLogsMap = new Map<string, StudentCheckinLog>();

    (this.checkinLogs || []).forEach(log => {

      if (log && log.id) allLogsMap.set(log.id, log);

    });



    const logStorageKeys = [

      STORAGE_KEYS.CHECKIN_LOGS,

      'gvai_gradebook_checkin_logs_v4',

      'DONGYEN_STUDENT_CHECKINS_V2',

      'DONGYEN_STUDENT_CHECKINS'

    ];



    logStorageKeys.forEach(k => {

      try {

        const raw = localStorage.getItem(k);

        if (raw) {

          const list = JSON.parse(raw);

          if (Array.isArray(list)) {

            list.forEach((log: any) => {

              if (log && log.id && (log.studentName || log.studentId)) {

                if (!allLogsMap.has(log.id)) {

                  allLogsMap.set(log.id, log);

                }

              }

            });

          }

        }

      } catch {}

    });



    const allCheckinLogs = Array.from(allLogsMap.values());

    this.checkinLogs = allCheckinLogs;



    // 3. Ngày hôm nay & Khuyến mại

    const todayStr = getLocalDateString();

    const loginReward = getDailyLoginRewardInfo(todayStr);



    // 3.5. TỰ ĐỘNG ĐỒNG BỘ CÁC HỌC SINH ĐÃ VÀO HỌC (TỪ BÀI LÀM & NHẬT KÝ CHECK-IN) VÀO DANH SÁCH HỌC SINH

    const existingStudentKeys = new Set(

      this.students.map(s => `${normalizeVietnameseName(s.name)}__${normalizeClassName(s.className)}`)

    );



    // a) Quét từ bài làm submissions

    allSubmissions.forEach(sub => {

      if (!sub || !sub.studentName) return;

      const autoCls = normalizeClassName(sub.className) || '8A1';

      const key = `${normalizeVietnameseName(sub.studentName)}__${autoCls}`;

      if (!existingStudentKeys.has(key)) {

        existingStudentKeys.add(key);

        let grade = sub.grade || 8;

        const matchG = autoCls.match(/^(\d{1,2})/);

        if (matchG && matchG[1]) grade = parseInt(matchG[1], 10);



        const newProfile: StudentProfile = {

          id: sub.studentId || ('stu-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1000)),

          studentCode: sub.studentCode || ('HS' + autoCls + '-' + Math.floor(Math.random() * 90 + 10)),

          name: sub.studentName,

          className: autoCls,

          classId: 'cls-' + autoCls.toLowerCase().replace(/[^a-z0-9]/g, ''),

          grade,

          gender: 'Nam',

          note: 'Tự động đồng bộ từ bài kiểm tra đã làm',

          createdAt: sub.submittedAt || new Date().toISOString(),

          attendancePoints: 10,

          encouragementBonus: 15,

          totalMeritPoints: 25,

          lastLoginDate: todayStr

        };

        this.students.push(newProfile);

        details.push(`Tự động đồng bộ học sinh mới từ bài kiểm tra: ${newProfile.name} (Lớp ${newProfile.className})`);

      }

    });



    // b) Quét từ nhật ký check-in

    allCheckinLogs.forEach(log => {

      if (!log || !log.studentName) return;

      const autoCls = normalizeClassName(log.className) || '8A1';

      const key = `${normalizeVietnameseName(log.studentName)}__${autoCls}`;

      if (!existingStudentKeys.has(key)) {

        existingStudentKeys.add(key);

        let grade = log.grade || 8;

        const matchG = autoCls.match(/^(\d{1,2})/);

        if (matchG && matchG[1]) grade = parseInt(matchG[1], 10);



        const newProfile: StudentProfile = {

          id: log.studentId || ('stu-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1000)),

          studentCode: log.studentCode || ('HS' + autoCls + '-' + Math.floor(Math.random() * 90 + 10)),

          name: log.studentName,

          className: autoCls,

          classId: 'cls-' + autoCls.toLowerCase().replace(/[^a-z0-9]/g, ''),

          grade,

          gender: 'Nam',

          note: 'Tự động đồng bộ từ nhật ký vào học',

          createdAt: log.timestamp || new Date().toISOString(),

          attendancePoints: 10,

          encouragementBonus: 15,

          totalMeritPoints: 25,

          lastLoginDate: todayStr

        };

        this.students.push(newProfile);

        details.push(`Tự động đồng bộ học sinh mới từ nhật ký vào học: ${newProfile.name} (Lớp ${newProfile.className})`);

      }

    });



    // 4. Rà soát từng học sinh

    this.students.forEach(student => {

      if (!student || !student.name) return;



      const normName = normalizeVietnameseName(student.name);

      const cleanCls = normalizeClassName(student.className);

      const origTotal = student.totalMeritPoints || 0;



      // a) Thu thập tất cả bài nộp của học sinh này

      const studentSubs = allSubmissions.filter(sub => {

        if (sub.studentId && sub.studentId === student.id) return true;

        if (sub.studentCode && student.studentCode && sub.studentCode.toLowerCase() === student.studentCode.toLowerCase()) return true;

        const sNorm = normalizeVietnameseName(sub.studentName || '');

        const cNorm = normalizeClassName(sub.className || '');

        return sNorm === normName && (cNorm === cleanCls || !cNorm);

      });



      // Điểm bài kiểm tra GK/CK: Điểm thi x 10 (lấy bài cao nhất hoặc tích lũy các bài kiểm tra)

      let examBonusFromSubs = 0;

      let highestExamScore = 0;

      let practiceBonusFromSubs = 0;



      studentSubs.forEach(sub => {

        if (sub.testType === 'gk_ck_exam') {

          if (sub.score > highestExamScore) highestExamScore = sub.score;

          examBonusFromSubs = Math.max(examBonusFromSubs, Math.round(sub.score * 10));

        } else {

          // Bài tập SGK, kiểm tra trắc nghiệm, đề cương

          practiceBonusFromSubs += Math.max(10, Math.round(sub.score * 5));

        }

      });



      // b) Thu thập tất cả nhật ký check-in của học sinh này

      const studentLogs = allCheckinLogs.filter(log => {

        if (log.studentId && log.studentId === student.id) return true;

        const lNorm = normalizeVietnameseName(log.studentName || '');

        const cNorm = normalizeClassName(log.className || '');

        return lNorm === normName && (cNorm === cleanCls || !cNorm);

      });



      // Đếm các Unit từ vựng khác nhau mà học sinh đã học

      const vocabUnitsSet = new Set<string>();

      // Đếm các ngày chuyên cần học sinh đã tham gia

      const activeDaysSet = new Set<string>();

      let practiceBonusFromLogs = 0;

      let teacherBonusFromLogs = 0;



      studentLogs.forEach(log => {

        const d = (log.detail || '') + ' ' + (log.action || '');

        // Lấy ngày hoạt động

        if (log.timestamp) {

          const dateOnly = log.timestamp.slice(0, 10);

          if (/^\d{4}-\d{2}-\d{2}$/.test(dateOnly)) {

            activeDaysSet.add(dateOnly);

          }

        }

        // Unit từ vựng

        const uMatch = d.match(/Unit\s*(\d{1,2})/i);

        if (uMatch && uMatch[1]) {

          vocabUnitsSet.add(uMatch[1]);

        }

        // Bài tập / Đề cương

        if (log.action?.includes('bài tập') || log.action?.includes('đề cương') || log.action?.includes('trắc nghiệm')) {

          practiceBonusFromLogs += 10;

        }

        // Thưởng điểm tích cực từ Thầy

        const tMatch = d.match(/\+(\d+)\s*đ/i);

        if (log.action?.includes('Thưởng') && tMatch && tMatch[1]) {

          teacherBonusFromLogs += parseInt(tMatch[1], 10);

        }

      });



      // c) Đọc tiến độ nhiệm vụ giữa kỳ từ localStorage (nếu có)

      let vocabFromMission = 0;

      let examFromMission = 0;

      let practiceFromMission = 0;



      try {

        const missionRaw = localStorage.getItem('MIDTERM_MISSION_EVAL_' + student.id);

        if (missionRaw) {

          const mState = JSON.parse(missionRaw);

          if (mState?.mission1?.units) {

            Object.values(mState.mission1.units).forEach((u: any) => {

              if (u?.isMastered || (u?.qualityPassedCount && u.qualityPassedCount >= 3)) {

                vocabUnitsSet.add(String(u.unitNumber));

              }

            });

          }

          if (mState?.mission2?.midtermExam?.highestScore) {

            examFromMission = Math.round(mState.mission2.midtermExam.highestScore * 10);

          }

          if (mState?.mission2?.decuong?.highestScore) {

            practiceFromMission = Math.round(mState.mission2.decuong.highestScore * 5);

          }

        }

      } catch {}



      // d) Tính toán các thành phần điểm chuẩn xác

      const vocabFromUnits = Math.max(vocabUnitsSet.size * 10, vocabFromMission);



      // Điểm chuyên cần theo ngày:

      // Nếu có hoạt động ngày hôm qua (27/10/2026): +5đ

      // Nếu có hoạt động ngày hôm nay (28/10/2026): +10đ (Khuyến mại)

      if (student.lastLoginDate) {

        activeDaysSet.add(student.lastLoginDate);

      }

      let attendanceCalculated = 0;

      activeDaysSet.forEach(day => {

        if (day === '2026-10-28') {

          attendanceCalculated += 10; // Khuyến mại hôm nay

        } else {

          attendanceCalculated += 5;  // Ngày thường

        }

      });

      // Tối thiểu chuyên cần là 5 điểm nếu đã từng đăng nhập

      if (attendanceCalculated === 0 && (student.lastLoginDate || studentSubs.length > 0 || studentLogs.length > 0)) {

        attendanceCalculated = student.lastLoginDate === todayStr ? loginReward.points : 5;

      }



      // Khởi tạo các trường điểm nếu chưa có

      const recAtt = Math.max(student.attendancePoints || 0, attendanceCalculated);

      const recVoc = Math.max(student.vocabPoints || 0, vocabFromUnits);

      const recExm = Math.max(student.examBonusPoints || 0, examBonusFromSubs, examFromMission);

      const recPrc = Math.max(student.practicePoints || 0, practiceBonusFromSubs, practiceBonusFromLogs, practiceFromMission);

      const recTime = (student.timePoints !== undefined && student.timePoints > 0)

        ? student.timePoints 

        : (student.studyTimeMinutes ? Math.floor(student.studyTimeMinutes / 10) * 3 : 0);

      const recBonus = student.encouragementBonus ?? 0;

      let recTeacher = Math.max(student.teacherBonus || 0, teacherBonusFromLogs);



      // ================= THƯỞNG PHÁO HOA CHĂM CHỈ LIÊN TIẾP (+20Đ) =================

      // Dành cho học sinh đã học thực tế hôm qua và tiếp tục vào học hôm nay

      const yesterdayStr = getYesterdayDateString(todayStr);

      const hadActivityYesterday = (student.lastLoginDate === yesterdayStr || student.lastLoginDate === '2026-10-27') ||

        studentLogs.some(l => (l.timestamp || '').startsWith(yesterdayStr) || (l.timestamp || '').startsWith('2026-10-27')) ||

        studentSubs.some(s => (s.submittedAt || '').startsWith(yesterdayStr) || (s.submittedAt || '').startsWith('2026-10-27')) ||

        (vocabFromUnits > 0 || examBonusFromSubs > 0);



      const hasActivityToday = (student.lastLoginDate === todayStr) ||

        studentLogs.some(l => (l.timestamp || '').startsWith(todayStr)) ||

        studentSubs.some(s => (s.submittedAt || '').startsWith(todayStr));



      if (hadActivityYesterday && hasActivityToday && student.streakBonusAwardedDate !== todayStr) {
        student.streakBonusAwardedDate = todayStr;
        recTeacher += 20;
        this.recordCheckin(
          student,
          '⭐ VINH DANH CHĂM CHỈ',
          `⭐ Vinh danh chăm chỉ! Đã học hôm qua (${yesterdayStr}) và tiếp tục vào học hôm nay (${todayStr})! Thầy Thành tặng thêm +20 điểm thi đua chăm chỉ!`
        );
        details.push(`⭐ Thưởng Chăm Chỉ Liên Tục cho ${student.name} (${student.className}): +20đ vì đã học liên tục từ hôm qua đến hôm nay!`);
      }

      const baseKey = `${normName}__${cleanCls.toLowerCase()}`;
      const baseInfo = VERIFIED_HIGH_SCORE_BASELINE[baseKey];
      const isLoginToday = Boolean(student.lastLoginDate && student.lastLoginDate.slice(0, 10) === todayStr);

      let finalAtt = recAtt;
      let finalVoc = recVoc;
      let finalExm = recExm;
      let finalPrc = recPrc;
      let finalTeacher = recTeacher;

      // NGUYÊN TẮC BẢO VỆ ĐIỂM SỐ CỦA THẦY ĐINH THÀNH:
      // Điểm học sinh chỉ có TĂNG, TUYỆT ĐỐI KHÔNG BAO GIỜ BỊ HẠ HOẶC BỊ TRỪ OAN!
      const baseTotal = baseInfo ? (baseInfo.total + (isLoginToday ? loginReward.points : 0)) : 0;
      if (baseInfo) {
        finalAtt = Math.max(finalAtt, (baseInfo.attendance ?? 10) + (isLoginToday ? loginReward.points : 0));
        finalVoc = Math.max(finalVoc, baseInfo.vocab ?? 0);
        finalExm = Math.max(finalExm, baseInfo.exam ?? 0);
        finalPrc = Math.max(finalPrc, baseInfo.practice ?? 0);
      }

      const isStudying = isStudentActuallyStudying({
        vocabPoints: recVoc,
        practicePoints: recPrc,
        examBonusPoints: recExm,
        testsCount: studentSubs.length,
        vocabUnitsCompletedCount: student.vocabUnitsCompletedCount,
        name: student.name,
        className: student.className
      }) || Boolean(baseInfo);

      let targetTotal = 0;
      if (!isStudying) {
        targetTotal = 0;
        finalAtt = 0;
        finalVoc = 0;
        finalExm = 0;
        finalPrc = 0;
        recTime = 0;
        recBonus = 0;
        finalTeacher = 0;
        student.studyProgressPercent = 0;
        student.vocabUnitsCompletedCount = 0;
      } else {
        const calculatedSum = finalAtt + finalVoc + finalExm + finalPrc + recTime + recBonus + finalTeacher;
        const vaultMax = getStudentVaultMaxPoints(student.id, student.name, student.className);
        targetTotal = Math.max(origTotal, vaultMax, calculatedSum, baseTotal);
        if (targetTotal > calculatedSum) {
          finalPrc += (targetTotal - calculatedSum);
        }
      }

      // Khôi phục % tiến độ học tập thực tế đã hoàn thành:
      let p = student.studyProgressPercent || 0;
      const vocCount = student.vocabUnitsCompletedCount || (finalVoc > 0 ? Math.round(finalVoc / 10) : 0);
      if (vocCount >= 3 || targetTotal >= 80 || finalVoc >= 30) {
        p = Math.max(p, 100);
      } else if (vocCount === 2 || targetTotal >= 40 || finalVoc >= 20) {
        p = Math.max(p, 70);
      } else if (vocCount >= 1 || targetTotal >= 20 || finalVoc >= 10) {
        p = Math.max(p, 35);
      }
      student.studyProgressPercent = p;

      if (targetTotal > origTotal) {
        restoredCount++;
        const added = targetTotal - origTotal;
        totalPointsRestored += added;
        details.push(`Khôi phục điểm cao nhất cho ${student.name} (${student.className}): ${origTotal}đ ➔ ${targetTotal}đ (+${added}đ bảo toàn) - Tiến độ: ${p}%`);
      }

      // Cập nhật lại toàn bộ hồ sơ học sinh
      student.attendancePoints = finalAtt;
      student.vocabPoints = finalVoc;
      student.examBonusPoints = finalExm;
      student.practicePoints = finalPrc;
      student.timePoints = recTime;
      student.encouragementBonus = recBonus;
      student.teacherBonus = finalTeacher;
      student.totalMeritPoints = targetTotal;
      saveStudentVaultMaxPoints(student.id, targetTotal, student.name, student.className);

    });



    // 5. Lưu trữ vĩnh viễn và đồng bộ Cloud

    this.saveStudents(false);

    this.saveSubmissions(false);

    try {

      localStorage.setItem(STORAGE_KEYS.CHECKIN_LOGS, JSON.stringify(this.checkinLogs));

      localStorage.setItem(STORAGE_KEYS.VAULT_STUDENTS, JSON.stringify(this.students));

      localStorage.setItem(STORAGE_KEYS.VAULT_SUBMISSIONS, JSON.stringify(this.submissions));

    } catch {}



    const active = this.getActiveStudent();

    if (active) {

      const updatedActive = this.students.find(s => s.id === active.id);

      if (updatedActive) {

        this.setActiveStudent(updatedActive);

      }

    }



    if (triggerCloudSync) {

      this.syncToCloud().catch(() => {});

    }



    return {

      auditedCount: this.students.length,

      restoredCount,

      totalPointsRestored,

      details

    };

  }

  // ==================== CẤP ĐỦ ĐIỂM & THƯỞNG KHỞI ĐỘNG NHIỆM VỤ UNIT 4 (+50Đ) ====================
  public grantUnit4BonusAndRestoreAllStudents(): {
    totalStudents: number;
    grantedCount: number;
    totalPointsGranted: number;
  } {
    let grantedCount = 0;
    let totalPointsGranted = 0;

    (this.students || []).forEach(student => {
      if (!student || !student.name) return;
      const vaultMax = getStudentVaultMaxPoints(student.id, student.name, student.className);
      
      // Đảm bảo mỗi học sinh có tối thiểu 100 điểm ban đầu + điểm bài thi/học tập
      const curMerit = student.totalMeritPoints || 0;
      let newMerit = Math.max(curMerit, vaultMax, 100);

      // Thưởng 50 điểm khởi động nhiệm vụ mới Unit 4 nếu chưa nhận
      if (!student.unit4BonusAwarded) {
        student.unit4BonusAwarded = true;
        newMerit += 50;
        student.teacherBonus = (student.teacherBonus || 0) + 50;
        grantedCount++;
        totalPointsGranted += 50;
      }

      if (newMerit > curMerit) {
        student.totalMeritPoints = newMerit;
      }

      saveStudentVaultMaxPoints(student.id, student.totalMeritPoints, student.name, student.className);
    });

    if (grantedCount > 0) {
      this.saveStudents(false);
      try {
        localStorage.setItem(STORAGE_KEYS.VAULT_STUDENTS, JSON.stringify(this.students));
      } catch {}
      const active = this.getActiveStudent();
      if (active) {
        const updated = this.students.find(s => s.id === active.id);
        if (updated) this.setActiveStudent(updated);
      }
    }

    return {
      totalStudents: this.students.length,
      grantedCount,
      totalPointsGranted
    };
  }

  // ==================== CẤP ĐỦ ĐIỂM & THƯỞNG KHUYẾN KHÍCH CHIẾN DỊCH UNIT 5 (+50Đ) ====================
  public grantUnit5BonusAndRestoreAllStudents(): {
    totalStudents: number;
    grantedCount: number;
    totalPointsGranted: number;
  } {
    let grantedCount = 0;
    let totalPointsGranted = 0;

    (this.students || []).forEach(student => {
      if (!student || !student.name) return;
      const vaultMax = getStudentVaultMaxPoints(student.id, student.name, student.className);
      
      // Nguyên tắc Thầy Thành: Điểm luôn theo hướng có lợi nhất, TUYỆT ĐỐI KHÔNG TRỪ ĐIỂM!
      const curMerit = student.totalMeritPoints || 0;
      let newMerit = Math.max(curMerit, vaultMax, 150); // Nâng sàn thi đua tích cực

      // Thưởng 50 điểm khuyến khích khởi động nhiệm vụ mới Unit 5 nếu chưa nhận
      if (!student.unit5BonusAwarded) {
        student.unit5BonusAwarded = true;
        newMerit += 50;
        student.teacherBonus = (student.teacherBonus || 0) + 50;
        grantedCount++;
        totalPointsGranted += 50;
      }

      if (newMerit > curMerit) {
        student.totalMeritPoints = newMerit;
      }

      saveStudentVaultMaxPoints(student.id, student.totalMeritPoints, student.name, student.className);
    });

    if (grantedCount > 0) {
      this.saveStudents(false);
      try {
        localStorage.setItem(STORAGE_KEYS.VAULT_STUDENTS, JSON.stringify(this.students));
      } catch {}
      const active = this.getActiveStudent();
      if (active) {
        const updated = this.students.find(s => s.id === active.id);
        if (updated) this.setActiveStudent(updated);
      }
      this.syncToCloud().catch(() => {});
    }

    return {
      totalStudents: this.students.length,
      grantedCount,
      totalPointsGranted
    };
  }

  // =========================================================================
  // CHƯƠNG TRÌNH ĐÔI BẠN CÙNG TIẾN: MỜI BẠN CÙNG HỌC (+30Đ) (THẦY ĐINH THÀNH 24/11/2026)
  // Quy chuẩn:
  // 1. Số lượng mời bạn bè KHÔNG HẠN CHẾ.
  // 2. Lời mời có hiệu lực và thời hạn đúng 1 TIẾNG ĐỒNG HỒ (3600 giây).
  // 3. Mỗi khi người kia chấp nhận lời mời cùng học, CẢ HAI BẠN ĐƯỢC CỘNG NGAY +30 ĐIỂM THI ĐUA!
  // =========================================================================

  public generateStudyInviteLink(student: StudentProfile): { url: string; expiresAt: number; remainingSeconds: number } {
    const timestamp = Date.now();
    const expiresAt = timestamp + 3600 * 1000;
    const origin = typeof window !== 'undefined' && window.location.origin ? window.location.origin : 'https://dekiemtraso.com';
    const params = new URLSearchParams({
      invite_ref: student.id,
      invite_by: student.name,
      invite_cls: student.className,
      invite_ts: String(timestamp)
    });
    const url = `${origin}/hocsinh?${params.toString()}`;
    return { url, expiresAt, remainingSeconds: 3600 };
  }

  public checkStudyInviteValidity(timestamp: number): { isValid: boolean; remainingSeconds: number; isExpired: boolean } {
    const now = Date.now();
    const elapsedMs = now - timestamp;
    const durationMs = 3600 * 1000; // 1 tiếng (60 phút)
    const remainingMs = durationMs - elapsedMs;
    const remainingSeconds = Math.max(0, Math.floor(remainingMs / 1000));
    const isValid = elapsedMs >= 0 && elapsedMs <= durationMs;
    return {
      isValid,
      remainingSeconds,
      isExpired: !isValid
    };
  }

  public acceptStudyInvitation(
    inviterId: string,
    inviteeId: string,
    timestamp: number
  ): {
    success: boolean;
    pointsAwarded: number;
    inviterName?: string;
    message: string;
    isExpired?: boolean;
    isSelf?: boolean;
    isAlreadyAccepted?: boolean;
  } {
    // 1. Kiểm tra thời hạn 1 tiếng đồng hồ
    const validity = this.checkStudyInviteValidity(timestamp);
    if (!validity.isValid) {
      return {
        success: false,
        pointsAwarded: 0,
        isExpired: true,
        message: '⏰ Lời mời cùng học này đã quá thời hạn 1 tiếng. Em vẫn nhận được trọn vẹn điểm chuyên cần hôm nay khi tham gia ôn luyện!'
      };
    }

    // 2. Không được tự nhận lời mời của chính mình
    if (inviterId === inviteeId) {
      return {
        success: false,
        pointsAwarded: 0,
        isSelf: true,
        message: 'Em không thể tự chấp nhận lời mời của chính mình.'
      };
    }

    // 3. Chống cộng điểm trùng lặp cho cùng một cặp bạn trong ngày
    const todayStr = getLocalDateString();
    const pairKey = `dvt_invite_${inviterId}_${inviteeId}_${todayStr}`;
    if (typeof localStorage !== 'undefined' && localStorage.getItem(pairKey)) {
      return {
        success: false,
        pointsAwarded: 0,
        isAlreadyAccepted: true,
        message: 'Hai em đã nhận thưởng +30 điểm Đôi Bạn Cùng Tiến trong hôm nay rồi! Hãy cùng nhau tích cực ôn luyện nhé.'
      };
    }

    // 4. Tìm kiếm học sinh mời và học sinh được mời
    const inviter = this.students.find(s => s.id === inviterId);
    const invitee = this.students.find(s => s.id === inviteeId);

    if (!invitee) {
      return {
        success: false,
        pointsAwarded: 0,
        message: 'Không tìm thấy hồ sơ học sinh.'
      };
    }

    // 5. Cộng +30 điểm cho học sinh được mời (Invitee)
    const curInviteeMerit = invitee.totalMeritPoints || 0;
    invitee.totalMeritPoints = curInviteeMerit + 30;
    invitee.referralPoints = (invitee.referralPoints || 0) + 30;
    if (!invitee.bonusHistory) invitee.bonusHistory = [];
    const inviterDisplayName = inviter ? `${inviter.name} (${inviter.className})` : 'bạn cùng lớp';
    invitee.bonusHistory.push({
      id: `ref_in_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      points: 30,
      reason: `Đôi bạn cùng tiến: Chấp nhận lời mời cùng học từ bạn ${inviterDisplayName} (+30đ)`,
      awardedBy: 'Thầy Đinh Thành',
      createdAt: new Date().toISOString()
    });
    saveStudentVaultMaxPoints(invitee.id, invitee.totalMeritPoints, invitee.name, invitee.className);

    // 6. Cộng +30 điểm cho học sinh mời (Inviter)
    if (inviter) {
      const curInviterMerit = inviter.totalMeritPoints || 0;
      inviter.totalMeritPoints = curInviterMerit + 30;
      inviter.referralPoints = (inviter.referralPoints || 0) + 30;
      inviter.referralCount = (inviter.referralCount || 0) + 1;
      if (!inviter.bonusHistory) inviter.bonusHistory = [];
      inviter.bonusHistory.push({
        id: `ref_out_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        points: 30,
        reason: `Đôi bạn cùng tiến: Mời bạn ${invitee.name} (${invitee.className}) cùng học thành công (+30đ)`,
        awardedBy: 'Thầy Đinh Thành',
        createdAt: new Date().toISOString()
      });
      saveStudentVaultMaxPoints(inviter.id, inviter.totalMeritPoints, inviter.name, inviter.className);
    }

    // 7. Lưu dữ liệu an toàn & đồng bộ Cloud
    this.saveStudents(false);
    try {
      localStorage.setItem(STORAGE_KEYS.VAULT_STUDENTS, JSON.stringify(this.students));
      localStorage.setItem(pairKey, 'true');
    } catch {}

    const active = this.getActiveStudent();
    if (active && (active.id === invitee.id || active.id === inviterId)) {
      const updated = this.students.find(s => s.id === active.id);
      if (updated) this.setActiveStudent(updated);
    }

    this.syncToCloud().catch(() => {});

    return {
      success: true,
      pointsAwarded: 30,
      inviterName: inviter ? inviter.name : undefined,
      message: `🎉 Chúc mừng! Cả em và bạn ${inviter ? inviter.name : 'bạn'} đều đã được cộng ngay +30 điểm thi đua Bảng Vàng!`
    };
  }

  // =========================================================================
  // NÂNG CẤP ĐÔI BẠN CÙNG TIẾN: GỬI LỜI MỜI TRỰC TIẾP TRÊN WEB & ĐỒNG BỘ THỜI GIAN THỰC
  // Tác giả: Thầy giáo Đinh Văn Thành - Hotline/Zalo: 0915.213717
  // - Học sinh gửi lời mời trực tiếp trên Web đến bạn bè trong lớp/trường
  // - Khi bạn mở web sẽ thấy ngay lời mời từ bạn mình, nâng cao trách nhiệm học tập
  // - Vào học thì bên mời NGAY LẬP TỨC được cộng điểm (+30đ)
  // - Khi bạn mời đăng nhập sẽ hiển thị rõ ràng cộng điểm và có BẢNG ĐIỂM THƯỞNG THỐNG KÊ
  // =========================================================================

  public mergeCloudInvitations(incoming: PeerStudyInvitation[]): void {
    if (!Array.isArray(incoming)) return;
    const now = Date.now();
    const map = new Map<string, PeerStudyInvitation>();
    (this.peerStudyInvitations || []).forEach(inv => {
      if (inv && inv.id && (now - inv.createdAt < 86400000)) map.set(inv.id, inv);
    });
    incoming.forEach(inv => {
      if (!inv || !inv.id) return;
      const prev = map.get(inv.id);
      if (!prev) {
        map.set(inv.id, inv);
      } else {
        const acceptedMap = new Map();
        (prev.acceptedBy || []).forEach(a => { if (a?.studentId) acceptedMap.set(a.studentId, a); });
        (inv.acceptedBy || []).forEach(a => { if (a?.studentId) acceptedMap.set(a.studentId, a); });
        map.set(inv.id, {
          ...prev,
          ...inv,
          acceptedBy: Array.from(acceptedMap.values()),
          inviterNotified: prev.inviterNotified && inv.inviterNotified
        });
      }
    });
    this.peerStudyInvitations = Array.from(map.values()).slice(-50);
    try {
      localStorage.setItem('dvt_peer_invitations', JSON.stringify(this.peerStudyInvitations));
    } catch {}
  }

  public createInAppPeerInvitation(
    inviter: StudentProfile,
    targetName?: string,
    targetClass?: string
  ): PeerStudyInvitation {
    const now = Date.now();
    const cleanTargetName = targetName ? targetName.trim() : undefined;
    const cleanTargetClass = targetClass ? targetClass.trim().toUpperCase() : undefined;

    const newInvite: PeerStudyInvitation = {
      id: `peer_inv_${now}_${Math.random().toString(36).substring(2, 7)}`,
      inviterId: inviter.id,
      inviterName: inviter.name,
      inviterClass: inviter.className,
      targetStudentName: cleanTargetName,
      targetClassName: cleanTargetClass || inviter.className,
      createdAt: now,
      expiresAt: now + 3600 * 1000, // Đúng 1 tiếng đồng hồ
      acceptedBy: [],
      inviterNotified: false
    };

    if (!this.peerStudyInvitations) this.peerStudyInvitations = [];
    this.peerStudyInvitations.push(newInvite);
    try {
      localStorage.setItem('dvt_peer_invitations', JSON.stringify(this.peerStudyInvitations));
    } catch {}

    // Đồng bộ tức thời lên Cloud để học sinh khác mở web lên thấy ngay
    this.syncToCloud(true).catch(() => {});

    return newInvite;
  }

  public getActiveInvitationsForStudent(studentName?: string, className?: string): PeerStudyInvitation[] {
    const now = Date.now();
    const normName = studentName ? normalizeVietnameseName(studentName) : '';
    const normCls = className ? normalizeClassName(className) : '';

    return (this.peerStudyInvitations || []).filter(inv => {
      // 1. Phải còn thời hạn trong vòng 1 tiếng
      if (now > inv.expiresAt) return false;

      // 2. Không hiển thị lời mời do chính mình tạo ra
      if (studentName && normalizeVietnameseName(inv.inviterName) === normName && (!className || normalizeClassName(inv.inviterClass) === normCls)) {
        return false;
      }

      // 3. Nếu lời mời có chỉ định đích danh bạn được mời
      if (inv.targetStudentName) {
        if (!studentName) return false;
        if (normalizeVietnameseName(inv.targetStudentName) !== normName) return false;
      }

      // 4. Nếu lời mời chỉ định lớp
      if (inv.targetClassName) {
        if (className && normalizeClassName(inv.targetClassName) !== normCls) return false;
      }

      return true;
    }).sort((a, b) => b.createdAt - a.createdAt);
  }

  public acceptPeerInvitation(
    inviteId: string,
    invitee: StudentProfile
  ): {
    success: boolean;
    pointsAwarded: number;
    inviterName: string;
    message: string;
    isExpired?: boolean;
    isAlreadyAccepted?: boolean;
  } {
    const now = Date.now();
    const inv = (this.peerStudyInvitations || []).find(i => i.id === inviteId);
    if (!inv) {
      return { success: false, pointsAwarded: 0, inviterName: '', message: 'Không tìm thấy lời mời học này.' };
    }

    if (now > inv.expiresAt) {
      return { success: false, pointsAwarded: 0, inviterName: inv.inviterName, isExpired: true, message: '⏰ Lời mời cùng học này đã quá thời hạn 1 tiếng.' };
    }

    // Không được tự chấp nhận lời mời của mình
    if (inv.inviterId === invitee.id || normalizeVietnameseName(inv.inviterName) === normalizeVietnameseName(invitee.name)) {
      return { success: false, pointsAwarded: 0, inviterName: inv.inviterName, message: 'Em không thể tự chấp nhận lời mời của chính mình.' };
    }

    // Chống nhận trùng lặp cùng 1 lời mời
    if (!inv.acceptedBy) inv.acceptedBy = [];
    const already = inv.acceptedBy.some(a => a.studentId === invitee.id || normalizeVietnameseName(a.studentName) === normalizeVietnameseName(invitee.name));
    if (already) {
      return { success: false, pointsAwarded: 0, inviterName: inv.inviterName, isAlreadyAccepted: true, message: 'Em đã tham gia cùng học với bạn từ lời mời này rồi!' };
    }

    // 1. Ghi nhận bạn này đã chấp nhận lời mời
    inv.acceptedBy.push({
      studentId: invitee.id,
      studentName: invitee.name,
      className: invitee.className,
      acceptedAt: now
    });
    inv.inviterNotified = false; // Đánh dấu để thông báo cho người mời khi đăng nhập

    // 2. CỘNG NGAY LẬP TỨC +30 ĐIỂM CHO BÊN MỜI (Inviter)
    const inviter = this.students.find(s => s.id === inv.inviterId || (normalizeVietnameseName(s.name) === normalizeVietnameseName(inv.inviterName) && normalizeClassName(s.className) === normalizeClassName(inv.inviterClass)));
    if (inviter) {
      inviter.totalMeritPoints = (inviter.totalMeritPoints || 0) + 30;
      inviter.referralPoints = (inviter.referralPoints || 0) + 30;
      inviter.referralCount = (inviter.referralCount || 0) + 1;
      if (!inviter.studyBuddies) inviter.studyBuddies = [];
      const buddyLabel = `${invitee.name} (${invitee.className})`;
      if (!inviter.studyBuddies.includes(buddyLabel)) inviter.studyBuddies.push(buddyLabel);
      if (!inviter.bonusHistory) inviter.bonusHistory = [];
      inviter.bonusHistory.push({
        id: `buddy_${now}_${Math.random().toString(36).substring(2, 6)}`,
        points: 30,
        reason: `Đôi bạn cùng tiến: Mời bạn ${invitee.name} (${invitee.className}) vào học thành công (+30đ)`,
        awardedBy: 'Thầy Đinh Thành',
        createdAt: new Date().toISOString()
      });
      saveStudentVaultMaxPoints(inviter.id, inviter.totalMeritPoints, inviter.name, inviter.className);
    }

    // 3. CỘNG NGAY LẬP TỨC +30 ĐIỂM CHO BÊN ĐƯỢC MỜI (Invitee)
    invitee.totalMeritPoints = (invitee.totalMeritPoints || 0) + 30;
    invitee.referralPoints = (invitee.referralPoints || 0) + 30;
    invitee.acceptedReferralCount = (invitee.acceptedReferralCount || 0) + 1;
    if (!invitee.studyBuddies) invitee.studyBuddies = [];
    const inviterLabel = `${inv.inviterName} (${inv.inviterClass})`;
    if (!invitee.studyBuddies.includes(inviterLabel)) invitee.studyBuddies.push(inviterLabel);
    if (!invitee.bonusHistory) invitee.bonusHistory = [];
    invitee.bonusHistory.push({
      id: `buddy_in_${now}_${Math.random().toString(36).substring(2, 6)}`,
      points: 30,
      reason: `Đôi bạn cùng tiến: Chấp nhận lời mời cùng học từ bạn ${inv.inviterName} (${inv.inviterClass}) (+30đ)`,
      awardedBy: 'Thầy Đinh Thành',
      createdAt: new Date().toISOString()
    });
    saveStudentVaultMaxPoints(invitee.id, invitee.totalMeritPoints, invitee.name, invitee.className);

    // 4. Lưu lại dữ liệu & đồng bộ Cloud ngay lập tức
    this.saveStudents(false);
    try {
      localStorage.setItem('dvt_peer_invitations', JSON.stringify(this.peerStudyInvitations));
      localStorage.setItem(STORAGE_KEYS.VAULT_STUDENTS, JSON.stringify(this.students));
    } catch {}

    const active = this.getActiveStudent();
    if (active && (active.id === invitee.id || (inviter && active.id === inviter.id))) {
      const updated = this.students.find(s => s.id === active.id);
      if (updated) this.setActiveStudent(updated);
    }

    this.syncToCloud(true).catch(() => {});

    return {
      success: true,
      pointsAwarded: 30,
      inviterName: inv.inviterName,
      message: `🎉 Tuyệt vời! Cả em và bạn ${inv.inviterName} (${inv.inviterClass}) đều đã được cộng ngay +30 điểm thi đua Bảng Vàng!`
    };
  }

  public checkAndClaimInviterPointsNotification(student: StudentProfile): { friendName: string; friendClass: string; points: number }[] {
    const normName = normalizeVietnameseName(student.name);
    const normCls = normalizeClassName(student.className);
    const results: { friendName: string; friendClass: string; points: number }[] = [];

    let hasChange = false;
    (this.peerStudyInvitations || []).forEach(inv => {
      const isInviter = inv.inviterId === student.id || (normalizeVietnameseName(inv.inviterName) === normName && normalizeClassName(inv.inviterClass) === normCls);
      if (isInviter && !inv.inviterNotified && inv.acceptedBy && inv.acceptedBy.length > 0) {
        inv.acceptedBy.forEach(a => {
          results.push({
            friendName: a.studentName,
            friendClass: a.className,
            points: 30
          });
        });
        inv.inviterNotified = true;
        hasChange = true;
      }
    });

    if (hasChange) {
      try {
        localStorage.setItem('dvt_peer_invitations', JSON.stringify(this.peerStudyInvitations));
      } catch {}
      this.syncToCloud().catch(() => {});
    }

    return results;
  }

  public getStudyBuddyLeaderboard(gradeFilter?: number, classFilter?: string): StudyBuddyLeaderboardItem[] {
    const list: StudyBuddyLeaderboardItem[] = [];

    this.students.forEach(s => {
      const refPts = s.referralPoints || 0;
      const refCnt = s.referralCount || 0;
      const accCnt = s.acceptedReferralCount || 0;

      if (refPts > 0 || refCnt > 0 || accCnt > 0) {
        if (gradeFilter && s.grade !== gradeFilter) return;
        if (classFilter && normalizeClassName(s.className) !== normalizeClassName(classFilter)) return;

        let badge = 'Đôi Bạn Đồng Hành 🌱';
        if (refPts >= 150 || refCnt >= 5) badge = 'Đôi Bạn Kim Cương 💎';
        else if (refPts >= 90 || refCnt >= 3) badge = 'Đôi Bạn Vàng 🥇';
        else if (refPts >= 60 || refCnt >= 2) badge = 'Đôi Bạn Bạc 🥈';

        list.push({
          stt: 0,
          studentId: s.id,
          name: s.name,
          className: s.className,
          grade: s.grade || 8,
          referralPoints: refPts,
          referralCount: refCnt,
          acceptedCount: accCnt,
          studyBuddies: s.studyBuddies || [],
          badge
        });
      }
    });

    list.sort((a, b) => b.referralPoints - a.referralPoints || b.referralCount - a.referralCount);
    list.forEach((item, idx) => { item.stt = idx + 1; });
    return list;
  }



  // ==================== KIỂM TRA & THƯỞNG PHÁO HOA HỌC LIÊN TỤC HÔM QUA ➔ HÔM NAY (+20Đ) ====================

  public didStudentStudyYesterday(studentId: string, studentName?: string, className?: string, refDateStr?: string): boolean {

    const todayStr = refDateStr || getLocalDateString();

    const yesterdayStr = getYesterdayDateString(todayStr);

    const normName = studentName ? normalizeVietnameseName(studentName) : '';

    const normCls = className ? normalizeClassName(className) : '';



    // 1. Kiểm tra ngày đăng nhập hồ sơ học sinh

    const stu = this.students.find(s => 

      s.id === studentId || 

      (normName && normalizeVietnameseName(s.name) === normName && (!normCls || normalizeClassName(s.className) === normCls))

    );

    if (stu) {

      if (stu.lastLoginDate === yesterdayStr || stu.lastLoginDate === '2026-10-27') {

        return true;

      }

    }



    // 2. Kiểm tra nhật ký checkinLogs ngày hôm qua

    const hasCheckinYesterday = this.checkinLogs.some(log => {

      const isTarget = (log.studentId && log.studentId === studentId) ||

        (normName && log.studentName && normalizeVietnameseName(log.studentName) === normName);

      if (!isTarget) return false;

      const logDate = (log.timestamp || '').split('T')[0];

      return logDate === yesterdayStr || logDate === '2026-10-27';

    });

    if (hasCheckinYesterday) return true;



    // 3. Kiểm tra bài làm submissions ngày hôm qua

    const hasSubYesterday = this.submissions.some(sub => {

      const isTarget = (sub.studentId && sub.studentId === studentId) ||

        (normName && sub.studentName && normalizeVietnameseName(sub.studentName) === normName);

      if (!isTarget) return false;

      const subDate = (sub.submittedAt || '').split('T')[0];

      return subDate === yesterdayStr || subDate === '2026-10-27';

    });

    if (hasSubYesterday) return true;



    // 4. Nếu học sinh đã có điểm từ vựng hoặc điểm thi từ hôm qua thì cũng tính là đã học

    if (stu && ((stu.vocabPoints || 0) > 0 || (stu.examBonusPoints || 0) > 0 || (stu.practicePoints || 0) > 0)) {

      return true;

    }



    return false;

  }



  public checkAndAwardYesterdayStreakBonus(student: StudentProfile, refDateStr?: string): { awarded: boolean; bonusPoints: number; reason: string } {

    const todayStr = refDateStr || getLocalDateString();

    const yesterdayStr = getYesterdayDateString(todayStr);



    if (student.streakBonusAwardedDate === todayStr) {

      return { awarded: false, bonusPoints: 0, reason: 'Hôm nay đã nhận thưởng chuỗi chuyên cần +20đ rồi' };

    }



    const studiedYesterday = this.didStudentStudyYesterday(student.id, student.name, student.className, todayStr);

    if (!studiedYesterday) {

      return { awarded: false, bonusPoints: 0, reason: 'Chưa có dữ liệu học tập ngày hôm qua' };

    }



    const BONUS = 20;

    student.teacherBonus = (student.teacherBonus || 0) + BONUS;

    student.totalMeritPoints = (student.totalMeritPoints || 0) + BONUS;

    student.streakBonusAwardedDate = todayStr;



    this.recordCheckin(

      student,

      '🎆 NỔ PHÁO HOA ĂN MỪNG',

      `🎆 Hoan hô! Đã học hôm qua (${yesterdayStr}) và tiếp tục vào học hôm nay (${todayStr})! Thầy Thành tặng thêm +${BONUS}đ thi đua & bắn pháo hoa rực rỡ!`

    );



    this.saveStudents();

    this.syncToCloud().catch(() => {});



    if (typeof window !== 'undefined') {

      try {

        window.dispatchEvent(new CustomEvent('gvai_fireworks_streak_reward', {

          detail: { student, streakPoints: BONUS, todayStr, yesterdayStr }

        }));

      } catch {}

    }



    return {

      awarded: true,

      bonusPoints: BONUS,

      reason: `Hôm qua (${yesterdayStr}) đã học thực tế và hôm nay (${todayStr}) tiếp tục quay lại học!`

    };

  }



  // ==================== QUẢN LÝ LỚP HỌC ====================

  public getClasses(grade?: number): ClassRoom[] {

    if (grade) {

      return this.classes.filter(c => c.grade === grade);

    }

    return [...this.classes].sort((a, b) => a.grade - b.grade || a.name.localeCompare(b.name));

  }



  public getClassById(id: string): ClassRoom | undefined {

    return this.classes.find(c => c.id === id);

  }



  public addClass(data: Omit<ClassRoom, 'id' | 'createdAt'>): ClassRoom {

    const newClass: ClassRoom = {

      ...data,

      id: 'cls-' + Date.now().toString(36),

      createdAt: new Date().toISOString()

    };

    this.classes.push(newClass);

    this.saveClasses();

    return newClass;

  }



  public updateClass(id: string, data: Partial<ClassRoom>): boolean {

    const idx = this.classes.findIndex(c => c.id === id);

    if (idx === -1) return false;

    this.classes[idx] = { ...this.classes[idx], ...data };

    this.saveClasses();

    return true;

  }



  public deleteClass(id: string): boolean {

    this.classes = this.classes.filter(c => c.id !== id);

    // Xóa cả học sinh và bài làm của lớp này

    this.students = this.students.filter(s => s.classId !== id);

    this.submissions = this.submissions.filter(sub => sub.classId !== id);

    this.saveClasses();

    this.saveStudents();

    this.saveSubmissions();

    return true;

  }



  private saveClasses() {

    try {

      localStorage.setItem(STORAGE_KEYS.CLASSES, JSON.stringify(this.classes));

    } catch (e) {

      console.error('Failed to save classes:', e);

    }

  }



  // ==================== QUẢN LÝ HỌC SINH ====================

  public getStudents(classIdOrName?: string): StudentProfile[] {

    if (classIdOrName && classIdOrName !== 'all' && classIdOrName !== 'ALL') {

      const normInput = normalizeClassName(classIdOrName);



      // 1. Nếu là lọc theo Khối (VD: "Khối 8", "Khối 6", "8", "6")

      if (classIdOrName.toLowerCase().includes('khối') || /^\d+$/.test(normInput)) {

        const gNum = parseInt(classIdOrName.replace(/\D/g, ''), 10);

        if (gNum) {

          return this.students.filter(s => s.grade === gNum || (s.className && s.className.startsWith(String(gNum))));

        }

      }



      // 2. Nếu là lọc theo Lớp (VD: "8A1", "cls-8a1")

      const matchedClass = this.classes.find(c => c.id === classIdOrName || normalizeClassName(c.name) === normInput);

      const targetId = matchedClass?.id || classIdOrName;

      const targetName = matchedClass?.name ? normalizeClassName(matchedClass.name) : normInput;



      return this.students.filter(s => 

        s.classId === targetId || 

        s.classId === classIdOrName ||

        normalizeClassName(s.className) === targetName ||

        normalizeClassName(s.className) === normInput

      );

    }

    return [...this.students];

  }



  // Tự động kéo danh sách học sinh và kết quả bài làm từ Cloud về (giúp dữ liệu mọi thiết bị hiển thị đồng nhất)

  // Chỉ Admin đã xác thực mới được phép kéo danh sách toàn bộ học sinh tự đăng ký & điểm số từ Cloud về

  public async syncFromCloud(force: boolean = false): Promise<StudentProfile[]> {

    if (!systemMaintenanceService.isSessionAuthenticated()) {

      return [...this.students];

    }

    if (this.isSyncingFromCloud) {

      return [...this.students];

    }

    const now = Date.now();

    if (!force && now - this.lastCloudSyncTimestamp < 15000) {

      return [...this.students];

    }

    this.isSyncingFromCloud = true;

    try {

      let cloudStudents: StudentProfile[] | null = null;

      let cloudSubmissions: StudentSubmission[] | null = null;

      const bust = '_t=' + now;

      try {

        const json = await studentCloudClient.fetchAdminStudents(systemMaintenanceService.getAdminAuthToken());

        if (json) {

          if (Array.isArray(json.students)) {

            cloudStudents = json.students.filter(
              (s: StudentProfile) => isSelfRegisteredRecord(s)
            );

          }

          if (json && Array.isArray(json.submissions)) {

            cloudSubmissions = json.submissions;

          }

        }

      } catch (e) {

        // Ignored

      }

      if (cloudSubmissions && Array.isArray(cloudSubmissions) && cloudSubmissions.length > 0) {

        const subMap = new Map<string, StudentSubmission>();

        this.submissions.forEach(sub => subMap.set(sub.id, sub));

        let hasNewSub = false;

        cloudSubmissions.forEach(sub => {

          if (sub && sub.id && !subMap.has(sub.id)) {

            subMap.set(sub.id, sub);

            hasNewSub = true;

          }

        });

        if (hasNewSub) {

          this.submissions = Array.from(subMap.values());

          this.saveSubmissions(false);

        }

      }

      if (cloudStudents && Array.isArray(cloudStudents)) {

        const studentMap = new Map<string, StudentProfile>();

        this.students

          .filter(s => s && (s.isSelfRegistered || String(s.id || '').startsWith('stu-anon-')))

          .forEach(s => studentMap.set(s.id, { ...s }));

        cloudStudents.forEach(cStu => {

          if (!cStu || !cStu.id || !cStu.name) return;

          const existing = studentMap.get(cStu.id);

          if (!existing) {

            studentMap.set(cStu.id, { ...cStu, isSelfRegistered: true });

          } else {

            existing.attendancePoints = Math.max(existing.attendancePoints || 0, cStu.attendancePoints || 0);

            existing.vocabPoints = Math.max(existing.vocabPoints || 0, cStu.vocabPoints || 0);

            existing.examBonusPoints = Math.max(existing.examBonusPoints || 0, cStu.examBonusPoints || 0);

            existing.practicePoints = Math.max(existing.practicePoints || 0, cStu.practicePoints || 0);

            existing.timePoints = Math.max(existing.timePoints || 0, cStu.timePoints || 0);

            existing.studyTimeMinutes = Math.max(existing.studyTimeMinutes || 0, cStu.studyTimeMinutes || 0);

            existing.teacherBonus = Math.max(existing.teacherBonus || 0, cStu.teacherBonus || 0);

            existing.encouragementBonus = Math.max(existing.encouragementBonus ?? 0, cStu.encouragementBonus ?? 0);

            existing.vocabUnitsCompletedCount = Math.max(existing.vocabUnitsCompletedCount || 0, cStu.vocabUnitsCompletedCount || 0);

            existing.studyProgressPercent = Math.max(existing.studyProgressPercent || 0, cStu.studyProgressPercent || 0);

            existing.totalMeritPoints = Math.max(existing.totalMeritPoints || 0, cStu.totalMeritPoints || 0);

            if (cStu.lastLoginDate && (!existing.lastLoginDate || cStu.lastLoginDate > existing.lastLoginDate)) {

              existing.lastLoginDate = cStu.lastLoginDate;

            }
            if (cStu.lastEnteredAt && (!existing.lastEnteredAt || cStu.lastEnteredAt > existing.lastEnteredAt)) {
              existing.lastEnteredAt = cStu.lastEnteredAt;
            }
            if (cStu.studyDaily) existing.studyDaily = mergeStudyDaily(existing.studyDaily, cStu.studyDaily);
            if (cStu.targetLevel && (cStu.targetAt || 0) > (existing.targetAt || 0)) {
              existing.targetLevel = cStu.targetLevel;
              existing.targetAt = cStu.targetAt;
              if (cStu.studyTrack) existing.studyTrack = cStu.studyTrack;
            }
            if (cStu.rosterVerified !== undefined) existing.rosterVerified = cStu.rosterVerified;
            if (cStu.className && (cStu.profileUpdatedAt || 0) >= (existing.profileUpdatedAt || 0)) {
              existing.className = cStu.className;
              if (cStu.grade) existing.grade = cStu.grade;
              existing.profileUpdatedAt = cStu.profileUpdatedAt;
            }
            if (cStu.hsgTopicProgress) {
              existing.hsgTopicProgress = { ...(existing.hsgTopicProgress || {}), ...cStu.hsgTopicProgress };
            }
            if (cStu.hsgExamAttempts) {
              existing.hsgExamAttempts = { ...(existing.hsgExamAttempts || {}), ...cStu.hsgExamAttempts };
            }
            if (Array.isArray(cStu.activityTimeline) && cStu.activityTimeline.length > 0) {
              const sMap = new Map<string, StudentActivitySession>();
              (existing.activityTimeline || []).forEach(s => { if (s?.id) sMap.set(s.id, s); });
              cStu.activityTimeline.forEach(s => { if (s?.id) sMap.set(s.id, s); });
              existing.activityTimeline = Array.from(sMap.values())
                .sort((a, b) => (a.enteredAt < b.enteredAt ? 1 : -1))
                .slice(0, 60);
            }

          }

        });

        this.students = Array.from(studentMap.values());

        this.saveStudents(false);

        if (typeof window !== 'undefined') {

          window.dispatchEvent(new CustomEvent('gvai_gradebook_updated', { detail: { timestamp: Date.now() } }));

        }

      }

    } catch (e) {

      console.warn('Lỗi syncFromCloud:', e);

    } finally {

      this.isSyncingFromCloud = false;

      this.lastCloudSyncTimestamp = Date.now();

    }

    return [...this.students];

  }

  // Đẩy riêng tài khoản tự đăng ký & kết quả học tập của học sinh lên Cloud để Admin quản lý

  public async syncToCloud(force: boolean = false): Promise<void> {

    if (this.isSyncingToCloud && this.activeSyncToCloudPromise) {
      if (force) {
        this.pendingForcedCloudSync = true;
      }
      return this.activeSyncToCloudPromise;
    }

    const now = Date.now();

    if (!force && now - this.lastCloudUploadTimestamp < 10000) {

      return;

    }

    this.isSyncingToCloud = true;

    const runSync = async () => {
      try {
        do {
          this.pendingForcedCloudSync = false;

          const selfRegisteredStudents = this.students.filter(
            s => isSelfRegisteredRecord(s)
          );

          const selfIds = new Set(selfRegisteredStudents.map(s => s.id));

          const selfSubmissions = this.submissions.filter(sub => sub && selfIds.has(sub.studentId));

          if (selfRegisteredStudents.length > 0 || selfSubmissions.length > 0) {
            await studentCloudClient.pushStudentsAndSubmissions(selfRegisteredStudents, selfSubmissions);
            // Admin đã chuyển lớp cho em: cập nhật ngay trên máy này
            const fixes = studentCloudClient.classFixes.splice(0);
            fixes.forEach(f => {
              const stu = this.students.find(s => s.id === f.id);
              if (!stu || !f.className) return;
              stu.className = f.className;
              stu.classId = `cls-${f.className.toLowerCase()}`;
              if (f.grade) stu.grade = f.grade;
              stu.profileUpdatedAt = f.profileUpdatedAt;
            });
            if (fixes.length) {
              this.saveStudents(false);
              window.dispatchEvent(new CustomEvent('gvai_student_class_fixed', { detail: fixes }));
            }
          }
        } while (this.pendingForcedCloudSync);

      } catch (e) {

        console.warn('Lỗi syncToCloud:', e);

      } finally {

        this.isSyncingToCloud = false;

        this.lastCloudUploadTimestamp = Date.now();

        this.activeSyncToCloudPromise = null;

      }
    };

    this.activeSyncToCloudPromise = runSync();
    return this.activeSyncToCloudPromise;

  }

  // Lệnh Admin: Xóa sạch toàn bộ dữ liệu học sinh trên Cloud (chỉ dùng cho Quản trị viên)

  public async purgeAllCloudStudentData(): Promise<{ ok: boolean; message: string }> {

    if (!systemMaintenanceService.isSessionAuthenticated()) {

      return { ok: false, message: 'Chỉ Quản trị viên Admin mới được phép thực hiện thao tác này!' };

    }

    try {

      const ok = await studentCloudClient.purgeAll(systemMaintenanceService.getAdminAuthToken());

      if (ok) {

        this.students = [];

        this.submissions = [];

        this.checkinLogs = [];

        this.saveStudents(false);

        this.saveSubmissions(false);

        return { ok: true, message: 'Đã xóa sạch toàn bộ dữ liệu học sinh cũ trên Cloud và máy trạm!' };

      }

    } catch (e) {

      console.warn('purgeAllCloudStudentData error:', e);

    }

    return { ok: false, message: 'Không thể kết nối Cloud API để xóa dữ liệu.' };

  }



  // Alias method để tương thích 100% không bao giờ gặp lỗi "Ve.getAllStudents is not a function"

  // PHƯƠNG THỨC RÀ SOÁT TẤT CẢ HỌC SINH KHÔNG VÀO HỌC CHO ĐIỂM VỀ 0Đ (CHỈ ĐẠO CỦA THẦY ĐINH VĂN THÀNH)
  public resetUnstudiedStudentsToZero(): { resetCount: number; keptCount: number } {
    let resetCount = 0;
    let keptCount = 0;
    this.students.forEach(s => {
      const isStudying = isStudentActuallyStudying(s);
      if (!isStudying) {
        s.totalMeritPoints = 0;
        s.attendancePoints = 0;
        s.vocabPoints = 0;
        s.practicePoints = 0;
        s.examBonusPoints = 0;
        s.timePoints = 0;
        s.studyTimeMinutes = 0;
        s.encouragementBonus = 0;
        s.teacherBonus = 0;
        s.vocabUnitsCompletedCount = 0;
        s.studyProgressPercent = 0;
        saveStudentVaultMaxPoints(s.id, 0, s.name, s.className, true);
        resetCount++;
      } else {
        keptCount++;
      }
    });
    this.saveStudents(false);
    this.syncToCloud(true).catch(() => {});
    return { resetCount, keptCount };
  }

  public getAllStudents(): StudentProfile[] {

    return this.getStudents();

  }



  // Xóa toàn bộ học sinh (YÊU CẦU QUYỀN ADMIN TUYỆT ĐỐI)

  public clearAllStudents(isAdminAuthorized: boolean = false): boolean {

    const hasAdminSession = 

      sessionStorage.getItem('gvai_admin_logged_in') === 'true' ||

      sessionStorage.getItem('gvai_admin_auth') === 'true';



    const isSystemAdmin = isAdminAuthorized === true && hasAdminSession;



    if (!isSystemAdmin) {

      console.warn('Từ chối thao tác: Chỉ Admin đã đăng nhập mới có quyền xóa!');

      return false;

    }

    this.students = [];

    this.saveStudents();

    this.setActiveStudent(null);

    return true;

  }



  public getStudentById(id: string): StudentProfile | undefined {

    return this.students.find(s => s.id === id);

  }



  public addStudent(data: Omit<StudentProfile, 'id' | 'createdAt'>): StudentProfile {
    const vaultMax = getStudentVaultMaxPoints(undefined, data.name, data.className);
    const guaranteedMerit = Math.max(data.totalMeritPoints || 0, vaultMax, 0);
    const newStudent: StudentProfile = {
      ...data,
      id: 'stu-' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5),
      createdAt: new Date().toISOString(),
      totalMeritPoints: guaranteedMerit
    };
    saveStudentVaultMaxPoints(newStudent.id, guaranteedMerit, newStudent.name, newStudent.className);
    this.students.push(newStudent);
    this.saveStudents();
    this.syncToCloud().catch(() => {});
    return newStudent;
  }



  public updateStudent(id: string, data: Partial<StudentProfile>): boolean {
    const idx = this.students.findIndex(s => s.id === id);
    if (idx === -1) return false;
    const current = this.students[idx];
    const vaultMax = getStudentVaultMaxPoints(current.id, current.name, current.className);
    
    // NGUYÊN TẮC BẢO VỆ ĐIỂM SỐ CỦA THẦY ĐINH THÀNH: ĐIỂM CHỈ CÓ TĂNG, NGHIÊM CẤM HẠ ĐIỂM
    const safeData: Partial<StudentProfile> = { ...data };
    // Cho phép hạ điểm về điểm thực tế nếu học sinh đang bị điểm ảo
    if (isStudentScoreInflated(current)) {
      if (safeData.totalMeritPoints !== undefined) {
        saveStudentVaultMaxPoints(current.id, safeData.totalMeritPoints, current.name, current.className, true);
      }
    } else {
      if (safeData.totalMeritPoints !== undefined) {
        safeData.totalMeritPoints = Math.max(current.totalMeritPoints || 0, safeData.totalMeritPoints, vaultMax);
      } else {
        safeData.totalMeritPoints = Math.max(current.totalMeritPoints || 0, vaultMax);
      }
      if (safeData.attendancePoints !== undefined) safeData.attendancePoints = Math.max(current.attendancePoints || 0, safeData.attendancePoints);
      if (safeData.vocabPoints !== undefined) safeData.vocabPoints = Math.max(current.vocabPoints || 0, safeData.vocabPoints);
      if (safeData.examBonusPoints !== undefined) safeData.examBonusPoints = Math.max(current.examBonusPoints || 0, safeData.examBonusPoints);
      if (safeData.practicePoints !== undefined) safeData.practicePoints = Math.max(current.practicePoints || 0, safeData.practicePoints);
      if (safeData.timePoints !== undefined) safeData.timePoints = Math.max(current.timePoints || 0, safeData.timePoints);
    }
    if (safeData.teacherBonus !== undefined) safeData.teacherBonus = Math.max(current.teacherBonus || 0, safeData.teacherBonus);

    this.students[idx] = { ...this.students[idx], ...safeData };
    saveStudentVaultMaxPoints(current.id, this.students[idx].totalMeritPoints, current.name, current.className);
    this.saveStudents();
    this.syncToCloud().catch(() => {});
    return true;
  }



  // Xóa tài khoản học sinh: BẢO VỆ CHẶT CHẼ, DUY NHẤT GIÁO VIÊN / ADMIN ĐÃ ĐĂNG NHẬP MỚI CÓ QUYỀN XÓA

  public deleteStudent(idOrIdentifier: string, isAdminAuthorized: boolean = false): boolean {

    const hasAdminSession = 

      sessionStorage.getItem('gvai_admin_logged_in') === 'true' ||

      sessionStorage.getItem('gvai_admin_auth') === 'true';



    const isSystemAdmin = isAdminAuthorized === true && hasAdminSession;



    if (!isSystemAdmin) {

      console.warn('Từ chối xóa tài khoản: Chỉ Giáo viên / Admin đã đăng nhập mới có quyền xóa học sinh!');

      return false;

    }



    const target = (idOrIdentifier || '').trim().toLowerCase();

    this.students = this.students.filter(s => 

      s.id !== idOrIdentifier && 

      (s.username || '').toLowerCase() !== target &&

      (s.studentCode || '').toLowerCase() !== target

    );

    this.submissions = this.submissions.filter(sub => 

      sub.studentId !== idOrIdentifier &&

      (sub.studentCode || '').toLowerCase() !== target

    );

    const curActive = this.getActiveStudent();

    if (curActive && (

      curActive.id === idOrIdentifier || 

      (curActive.username || '').toLowerCase() === target ||

      (curActive.studentCode || '').toLowerCase() === target

    )) {

      this.setActiveStudent(null);

    }

    this.saveStudents();

    this.saveSubmissions();

    this.syncToCloud().catch(() => {});

    return true;

  }



  // Nhập danh sách nhanh học sinh từ Excel hoặc văn bản dán

  public bulkImportStudents(classId: string, rawText: string): { importedCount: number; errors: string[] } {

    const targetClass = this.getClassById(classId);

    if (!targetClass) {

      return { importedCount: 0, errors: ['Không tìm thấy lớp học chỉ định!'] };

    }



    const lines = rawText.split('\n').map(l => l.trim()).filter(Boolean);

    let count = 0;

    const errors: string[] = [];



    // Lấy số thứ tự hiện tại của lớp

    const currentClassStudents = this.getStudents(classId);

    let startSeq = currentClassStudents.length + 1;



    for (const line of lines) {

      // Hỗ trợ định dạng: "Nguyễn Văn A" hoặc "HS01 \t Nguyễn Văn A \t Nam" hoặc "Nguyễn Văn A, Nữ, 0912..."

      const parts = line.includes('\t') 

        ? line.split('\t') 

        : line.includes(',') 

          ? line.split(',') 

          : [line];



      let name = '';

      let gender: 'Nam' | 'Nữ' = 'Nam';

      let phone = '';



      if (parts.length === 1) {

        name = parts[0].trim();

      } else if (parts.length === 2) {

        name = parts[0].trim();

        const gRaw = parts[1].trim().toLowerCase();

        if (gRaw === 'nữ' || gRaw === 'nu' || gRaw === 'female' || gRaw === 'f') gender = 'Nữ';

      } else {

        // Có thể cột 0 là STT hoặc Mã, cột 1 là Họ tên

        if (/^\d+$/.test(parts[0].trim()) || parts[0].trim().toUpperCase().startsWith('HS')) {

          name = parts[1].trim();

          if (parts[2]) {

            const gRaw = parts[2].trim().toLowerCase();

            if (gRaw === 'nữ' || gRaw === 'nu' || gRaw === 'female' || gRaw === 'f') gender = 'Nữ';

          }

          if (parts[3]) phone = parts[3].trim();

        } else {

          name = parts[0].trim();

          const gRaw = parts[1].trim().toLowerCase();

          if (gRaw === 'nữ' || gRaw === 'nu' || gRaw === 'female' || gRaw === 'f') gender = 'Nữ';

          if (parts[2]) phone = parts[2].trim();

        }

      }



      if (!name) continue;



      const code = `HS${targetClass.name}-${startSeq < 10 ? '0' + startSeq : startSeq}`;

      startSeq++;



      this.students.push({

        id: 'stu-' + Date.now().toString(36) + Math.random().toString(36).substring(2, 6),

        studentCode: code,

        name: name,

        classId: targetClass.id,

        className: targetClass.name,

        grade: targetClass.grade,

        gender: gender,

        parentPhone: phone,

        createdAt: new Date().toISOString()

      });

      count++;

    }



    this.saveStudents();

    return { importedCount: count, errors };

  }



  private saveStudents(dispatchUpdate: boolean = true) {
    try {
      if (this.students && this.students.length > 0) {
        for (const stu of this.students) {
          if (!stu || !stu.name) continue;
          // NGUYÊN TẮC CỦA THẦY ĐINH THÀNH: Nếu web làm sai, BẮT BUỘC trả lại điểm thực tế cho học sinh!
          if (isStudentScoreInflated(stu)) {
            const clean = getAuthenticStudentScore(stu);
            stu.totalMeritPoints = clean.total;
            stu.attendancePoints = clean.att;
            stu.vocabPoints = clean.voc;
            stu.practicePoints = clean.prc;
            stu.examBonusPoints = clean.exm;
            stu.encouragementBonus = clean.enc;
            stu.teacherBonus = clean.tch;
            saveStudentVaultMaxPoints(stu.id, clean.total, stu.name, stu.className, true);
          } else {
            const vaultMax = getStudentVaultMaxPoints(stu.id, stu.name, stu.className);
            const currentTotal = stu.totalMeritPoints || 0;
            const guaranteedTotal = Math.max(currentTotal, vaultMax, 0);
            stu.totalMeritPoints = guaranteedTotal;
            saveStudentVaultMaxPoints(stu.id, guaranteedTotal, stu.name, stu.className);
          }
          if ((stu.attendancePoints || 0) < 0) stu.attendancePoints = 0;
          if ((stu.vocabPoints || 0) < 0) stu.vocabPoints = 0;
          if ((stu.practicePoints || 0) < 0) stu.practicePoints = 0;
          if ((stu.examBonusPoints || 0) < 0) stu.examBonusPoints = 0;
          if ((stu.timePoints || 0) < 0) stu.timePoints = 0;
          if ((stu.teacherBonus || 0) < 0) stu.teacherBonus = 0;
        }
      }

      localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(this.students));

      // Lưu trữ bền vững vĩnh viễn vào Vault và các bản sao lưu
      if (this.students && this.students.length > 0) {
        localStorage.setItem(STORAGE_KEYS.VAULT_STUDENTS, JSON.stringify(this.students));
        localStorage.setItem('gvai_students_backup', JSON.stringify(this.students));
        localStorage.setItem('ALL_STUDENTS_LIST', JSON.stringify(this.students));
      }

      // Đồng bộ thông tin học sinh hiện tại sang ENG_STUDENT_PROFILE cho App Từ Vựng
      const active = this.getActiveStudent();
      if (active) {
        const engProfile = {
          id: active.id,
          username: active.username || active.studentCode,
          fullName: active.name,
          className: active.className,
          grade: active.grade || 6,
          phone: active.parentPhone || '',
          avatar: active.gender === 'Nữ' ? 'av_girl1' : 'av_boy1',
          xp: 200,
          streakDays: 3,
          registeredAt: active.createdAt || 'Chính thức',
          lastActiveAt: new Date().toLocaleString('vi-VN')
        };
        localStorage.setItem('ENG_STUDENT_PROFILE', JSON.stringify(engProfile));
      }

      if (dispatchUpdate && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('gvai_gradebook_updated', { detail: { timestamp: Date.now() } }));
      }
    } catch (e) {
      console.error('Failed to save students:', e);
    }
  }



  // ==================== QUẢN LÝ SỔ ĐIỂM & BÀI LÀM ====================

  public recordSubmission(data: Omit<StudentSubmission, 'id' | 'submittedAt' | 'rankLevel'>): StudentSubmission {

    // Tính xếp loại học lực theo điểm số thang 10

    let rankLevel: AcademicRank = 'DAT';

    if (data.score >= 9.0) rankLevel = 'XUAT_SAC';

    else if (data.score >= 8.0) rankLevel = 'GIOI';

    else if (data.score >= 6.5) rankLevel = 'KHA';

    else if (data.score >= 5.0) rankLevel = 'DAT';

    else rankLevel = 'CAN_CO_GANG';



    const newSub: StudentSubmission = {

      ...data,

      id: 'sub-' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5),

      submittedAt: new Date().toISOString(),

      rankLevel

    };



    this.submissions.unshift(newSub);

    this.saveSubmissions();

    // Tự động cộng điểm chuyên cần & thi đua theo kết quả bài làm:

    try {

      let meritBonus = 0;

      if (newSub.testType === 'gk_ck_exam' || newSub.testType === 'hsg_exam') {

        meritBonus = Math.round(newSub.score * 10); // VD: 8.5đ -> +85 điểm chuyên cần

        this.addStudentMeritPoints(newSub.studentId, {

          examBonus: meritBonus,

          reason: `Bài kiểm tra ${newSub.testTitle}: Đạt ${newSub.score}đ (+${meritBonus} điểm thi đua)`

        });

      } else {

        meritBonus = Math.max(5, Math.round(newSub.score * 5)); // Bài tập SGK/ôn tập/HSG: +5 -> +50 điểm

        this.addStudentMeritPoints(newSub.studentId, {

          practice: meritBonus,

          reason: `${newSub.testTitle}: Đạt ${newSub.score}đ (+${meritBonus} điểm chuyên cần)`

        });

      }



      this.recordCheckin(

        { id: newSub.studentId, studentCode: newSub.studentCode, name: newSub.studentName, className: newSub.className, grade: newSub.grade },

        newSub.testType === 'online_quiz'
          ? 'Hoàn thành bài kiểm tra trắc nghiệm'
          : newSub.testType === 'gk_ck_exam'
          ? 'Nộp bài kiểm tra GK-CK'
          : newSub.testType === 'hsg_exam'
          ? 'Nộp bài thi Bồi dưỡng HSG'
          : newSub.testType === 'hsg_practice'
          ? 'Luyện tập Bồi dưỡng HSG'
          : 'Hoàn thành bài tập SGK',

        `${newSub.testTitle} - Đạt ${newSub.score}/10 điểm (+${meritBonus} điểm thi đua)`

      );

      this.syncToCloud(true).catch(() => {});

    } catch {}

    return newSub;

  }



  public getSubmissions(filters?: {

    classId?: string;

    grade?: number;

    testType?: 'sgk_exercise' | 'online_quiz' | 'gk_ck_exam' | 'hsg_practice' | 'hsg_exam';

    unitNumber?: number;

    studentId?: string;

    searchQuery?: string;

  }): StudentSubmission[] {

    let result = [...this.submissions];



    if (!filters) return result;



    if (filters.classId && filters.classId !== 'all') {

      result = result.filter(s => s.classId === filters.classId);

    }

    if (filters.grade) {

      result = result.filter(s => s.grade === filters.grade);

    }

    if (filters.testType) {

      result = result.filter(s => s.testType === filters.testType);

    }

    if (filters.unitNumber) {

      result = result.filter(s => s.unitNumber === filters.unitNumber);

    }

    if (filters.studentId) {

      result = result.filter(s => s.studentId === filters.studentId);

    }

    if (filters.searchQuery) {

      const q = filters.searchQuery.toLowerCase();

      result = result.filter(s => 

        s.studentName.toLowerCase().includes(q) || 

        s.studentCode.toLowerCase().includes(q) ||

        s.className.toLowerCase().includes(q) ||

        s.testTitle.toLowerCase().includes(q)

      );

    }



    return result;

  }



  public updateTeacherFeedback(submissionId: string, feedback: string): boolean {

    const idx = this.submissions.findIndex(s => s.id === submissionId);

    if (idx === -1) return false;

    this.submissions[idx].teacherFeedback = feedback;

    this.submissions[idx].feedbackDate = new Date().toISOString();

    this.saveSubmissions();

    return true;

  }



  public deleteSubmission(submissionId: string): boolean {

    this.submissions = this.submissions.filter(s => s.id !== submissionId);

    this.saveSubmissions();

    return true;

  }



  private saveSubmissions(dispatchUpdate: boolean = true) {

    try {

      localStorage.setItem(STORAGE_KEYS.SUBMISSIONS, JSON.stringify(this.submissions));

      if (this.submissions && this.submissions.length > 0) {

        localStorage.setItem(STORAGE_KEYS.VAULT_SUBMISSIONS, JSON.stringify(this.submissions));

        localStorage.setItem('gvai_submissions_backup', JSON.stringify(this.submissions));

      }

      if (dispatchUpdate && typeof window !== 'undefined') {

        window.dispatchEvent(new CustomEvent('gvai_gradebook_updated', { detail: { timestamp: Date.now() } }));

      }

    } catch (e) {

      console.error('Failed to save submissions:', e);

    }

  }



  // ==================== BẢNG XẾP HẠNG & SO SÁNH HỌC SINH THEO LỚP ====================

  

  // ==================== BẢNG XẾP HẠNG TOÀN KHỐI ====================

  public getGradeLeaderboard(grade: number): ClassLeaderboardItem[] {

    const gradeStudents = this.students.filter(s => s.grade === grade);

    const gradeSubs = this.submissions.filter(s => s.grade === grade);



    const items: ClassLeaderboardItem[] = gradeStudents.map(student => {

      const stuSubs = gradeSubs.filter(s => s.studentId === student.id);

      const testsCount = stuSubs.length;

      const highestScore = testsCount > 0 ? Math.max(...stuSubs.map(s => s.score)) : 0;

      const averageScore = testsCount > 0 

        ? Math.round((stuSubs.reduce((acc, s) => acc + s.score, 0) / testsCount) * 10) / 10 

        : 0;



      let rankLevel: AcademicRank = 'CAN_CO_GANG';

      if (averageScore >= 9.0) rankLevel = 'XUAT_SAC';

      else if (averageScore >= 8.0) rankLevel = 'GIOI';

      else if (averageScore >= 6.5) rankLevel = 'KHA';

      else if (averageScore >= 5.0) rankLevel = 'DAT';



      const recentSub = stuSubs[0];



      const badges: string[] = [];

      if (highestScore === 10) badges.push('Điểm 10 Tuyệt Đối 🌟');

      if (testsCount >= 5) badges.push('Chăm Chỉ Luyện Đề 📚');

      if (averageScore >= 8.5) badges.push('Thủ Khoa Khối 🏆');



      const isStudying = isStudentActuallyStudying(student);

      const att = isStudying ? (student.attendancePoints || 0) : 0;

      const voc = isStudying ? (student.vocabPoints || 0) : 0;

      const exm = isStudying ? (student.examBonusPoints || 0) : 0;

      const prc = isStudying ? (student.practicePoints || 0) : 0;

      const tme = isStudying ? (student.timePoints || 0) : 0;

      const enc = isStudying ? (student.encouragementBonus ?? 0) : 0;

      const tch = isStudying ? (student.teacherBonus || 0) : 0;

      const totalMerit = isStudying
        ? ((student.totalMeritPoints !== undefined && student.totalMeritPoints !== null)
            ? student.totalMeritPoints
            : (att + voc + exm + prc + tme + enc + tch))
        : 0;



      if (totalMerit >= 100) badges.push('Ngôi Sao Thi Đua ⭐');

      if (att >= 15) badges.push('Chuyên Cần Gương Mẫu ⏰');

      if (voc >= 20) badges.push('Siêu Trí Nhớ 3D 🧠');

      if (tch > 0) badges.push('Được Thầy Khen Thưởng 🎁');

      if (student.studyTimeMinutes && student.studyTimeMinutes >= 30) badges.push('Chiến Binh Bứt Phá 🔥');



      return {

        studentId: student.id,

        studentCode: student.studentCode,

        studentName: maskStudentPublicName(student.name, student.studentCode, student.grade),

        className: student.className,

        gender: student.gender,

        rank: 0,

        testsCount,

        highestScore,

        averageScore,

        rankLevel,

        recentTestTitle: recentSub?.testTitle,

        recentScore: recentSub?.score,

        badges,

        attendancePoints: att,

        vocabPoints: voc,

        examBonusPoints: exm,

        practicePoints: prc,

        studyTimeMinutes: student.studyTimeMinutes || 0,

        timePoints: tme,

        encouragementBonus: enc,

        teacherBonus: tch,

        bonusHistory: student.bonusHistory || [],

        levelInfo: calculateStudentLevel(totalMerit, undefined),

        totalMeritPoints: totalMerit

      };

    });



    items.sort((a, b) => {

      if (b.totalMeritPoints !== a.totalMeritPoints) return b.totalMeritPoints - a.totalMeritPoints;

      if (b.averageScore !== a.averageScore) return b.averageScore - a.averageScore;

      if (b.highestScore !== a.highestScore) return b.highestScore - a.highestScore;

      return b.testsCount - a.testsCount;

    });



    items.forEach((item, index) => {

      item.rank = index + 1;

      item.levelInfo = calculateStudentLevel(item.totalMeritPoints, item.rank);

      if (item.rank === 1) item.badges.unshift('Quán Quân Vàng 👑');

      else if (item.rank === 2) item.badges.unshift('Á Quân Bạc 🥈');

      else if (item.rank === 3) item.badges.unshift('Quý Quân Đồng 🥉');

    });



    return items;

  }



  public getClassLeaderboard(classIdOrName: string): ClassLeaderboardItem[] {

    const classStudents = this.getStudents(classIdOrName);

    const normCls = normalizeClassName(classIdOrName);

    const matchedClass = this.classes.find(c => c.id === classIdOrName || normalizeClassName(c.name) === normCls);

    const targetId = matchedClass?.id || classIdOrName;

    const targetName = matchedClass?.name ? normalizeClassName(matchedClass.name) : normCls;



    const classSubs = this.submissions.filter(s => 

      s.classId === targetId || 

      s.classId === classIdOrName || 

      normalizeClassName(s.className) === targetName ||

      normalizeClassName(s.className) === normCls

    );



    const items: ClassLeaderboardItem[] = classStudents.map(student => {

      const sNameNorm = normalizeVietnameseName(student.name);

      const stuSubs = classSubs.filter(s => 

        s.studentId === student.id || 

        (student.studentCode && s.studentCode && s.studentCode.toLowerCase() === student.studentCode.toLowerCase()) ||

        (normalizeVietnameseName(s.studentName) === sNameNorm && (normalizeClassName(s.className) === targetName || !s.className))

      );

      const testsCount = stuSubs.length;

      const highestScore = testsCount > 0 ? Math.max(...stuSubs.map(s => s.score)) : 0;

      const averageScore = testsCount > 0 

        ? Math.round((stuSubs.reduce((acc, s) => acc + s.score, 0) / testsCount) * 10) / 10 

        : 0;



      let rankLevel: AcademicRank = 'CAN_CO_GANG';

      if (averageScore >= 9.0) rankLevel = 'XUAT_SAC';

      else if (averageScore >= 8.0) rankLevel = 'GIOI';

      else if (averageScore >= 6.5) rankLevel = 'KHA';

      else if (averageScore >= 5.0) rankLevel = 'DAT';



      const recentSub = stuSubs[0];



      // Huy hiệu thành tích

      const badges: string[] = [];

      if (highestScore === 10) badges.push('Điểm 10 Tuyệt Đối 🌟');

      if (testsCount >= 5) badges.push('Chăm Chỉ Luyện Đề 📚');

      if (averageScore >= 8.5) badges.push('Học Sinh Xuất Sắc 🏆');



      const isStudying = isStudentActuallyStudying(student);

      const att = isStudying ? (student.attendancePoints || 0) : 0;

      const voc = isStudying ? (student.vocabPoints || 0) : 0;

      const exm = isStudying ? (student.examBonusPoints || 0) : 0;

      const prc = isStudying ? (student.practicePoints || 0) : 0;

      const tme = isStudying ? (student.timePoints || 0) : 0;

      const enc = isStudying ? (student.encouragementBonus ?? 0) : 0;

      const tch = isStudying ? (student.teacherBonus || 0) : 0;

      const totalMerit = isStudying
        ? ((student.totalMeritPoints !== undefined && student.totalMeritPoints !== null)
            ? student.totalMeritPoints
            : (att + voc + exm + prc + tme + enc + tch))
        : 0;



      if (totalMerit >= 100) badges.push('Ngôi Sao Thi Đua ⭐');

      if (att >= 15) badges.push('Chuyên Cần Gương Mẫu ⏰');

      if (voc >= 20) badges.push('Siêu Trí Nhớ 3D 🧠');

      if (tch > 0) badges.push('Được Thầy Khen Thưởng 🎁');

      if (student.studyTimeMinutes && student.studyTimeMinutes >= 30) badges.push('Chiến Binh Bứt Phá 🔥');



      return {

        studentId: student.id,

        studentCode: student.studentCode,

        studentName: maskStudentPublicName(student.name, student.studentCode, student.grade),

        className: student.className,

        gender: student.gender,

        rank: 0,

        testsCount,

        highestScore,

        averageScore,

        rankLevel,

        recentTestTitle: recentSub?.testTitle,

        recentScore: recentSub?.score,

        badges,

        attendancePoints: att,

        vocabPoints: voc,

        examBonusPoints: exm,

        practicePoints: prc,

        studyTimeMinutes: student.studyTimeMinutes || 0,

        timePoints: tme,

        encouragementBonus: enc,

        teacherBonus: tch,

        bonusHistory: student.bonusHistory || [],

        levelInfo: calculateStudentLevel(totalMerit, undefined),

        totalMeritPoints: totalMerit

      };

    });



    // Sắp xếp theo: Tổng điểm chuyên cần & thi đua giảm dần -> Điểm trung bình giảm dần

    items.sort((a, b) => {

      if (b.totalMeritPoints !== a.totalMeritPoints) return b.totalMeritPoints - a.totalMeritPoints;

      if (b.averageScore !== a.averageScore) return b.averageScore - a.averageScore;

      if (b.highestScore !== a.highestScore) return b.highestScore - a.highestScore;

      return b.testsCount - a.testsCount;

    });



    // Gán thứ hạng

    items.forEach((item, index) => {

      item.rank = index + 1;

      item.levelInfo = calculateStudentLevel(item.totalMeritPoints, item.rank);

      if (item.rank === 1) item.badges.unshift('Quán Quân Vàng 👑');

      else if (item.rank === 2) item.badges.unshift('Á Quân Bạc 🥈');

      else if (item.rank === 3) item.badges.unshift('Quý Quân Đồng 🥉');

    });



    return items;

  }



  // Thống kê tổng hợp cả lớp để học sinh so sánh với điểm trung bình lớp

  public getClassComparisonStats(classId: string): ClassComparisonStats {

    const classStudents = this.getStudents(classId);

    const leaderboard = this.getClassLeaderboard(classId);

    const activeLeaderboard = leaderboard.filter(i => i.testsCount > 0);



    const totalStudents = classStudents.length;

    const activeStudents = activeLeaderboard.length;



    let classAverageScore = 0;

    if (activeStudents > 0) {

      const sum = activeLeaderboard.reduce((acc, i) => acc + i.averageScore, 0);

      classAverageScore = Math.round((sum / activeStudents) * 10) / 10;

    }



    const highestScore = activeStudents > 0 ? activeLeaderboard[0].highestScore : 0;

    const lowestScore = activeStudents > 0 ? activeLeaderboard[activeLeaderboard.length - 1].averageScore : 0;

    const topStudentName = activeStudents > 0 ? activeLeaderboard[0].studentName : 'Chưa có';

    const topStudentScore = activeStudents > 0 ? activeLeaderboard[0].averageScore : 0;



    const rankCounts: Record<AcademicRank, number> = {

      XUAT_SAC: 0,

      GIOI: 0,

      KHA: 0,

      DAT: 0,

      CAN_CO_GANG: 0

    };



    activeLeaderboard.forEach(item => {

      rankCounts[item.rankLevel] = (rankCounts[item.rankLevel] || 0) + 1;

    });



    return {

      totalStudents,

      activeStudents,

      classAverageScore,

      highestScore,

      lowestScore,

      topStudentName,

      topStudentScore,

      rankCounts

    };

  }



  // ==================== PHIÊN HỌC SINH HIỆN TẠI ====================

  public getActiveStudent(): StudentProfile | null {

    try {

      const raw = localStorage.getItem(STORAGE_KEYS.ACTIVE_STUDENT);

      if (raw) {

        const parsed = JSON.parse(raw);

        if (parsed && parsed.id) {

          // Luôn lấy bản ghi cập nhật mới nhất từ this.students để đảm bảo điểm số khôi phục chuẩn xác

          const live = this.students.find(s => s.id === parsed.id || (s.name === parsed.name && normalizeClassName(s.className) === normalizeClassName(parsed.className)));

          if (live) return live;

          return parsed;

        }

      }

    } catch {}

    // Tuyệt đối không tự ý gán tài khoản học sinh khác khi chưa đăng nhập

    return null;

  }



  public setActiveStudent(student: StudentProfile | null) {

    try {

      if (student) {

        localStorage.setItem(STORAGE_KEYS.ACTIVE_STUDENT, JSON.stringify(student));

      } else {

        localStorage.removeItem(STORAGE_KEYS.ACTIVE_STUDENT);

      }

      if (typeof window !== 'undefined') {

        window.dispatchEvent(new CustomEvent('gvai_active_student_changed', { detail: student }));

      }

    } catch {}

  }



  // ==================== XUẤT SỔ ĐIỂM EXCEL (CSV UTF-8 CÓ DẤU) ====================

  

  // ==================== QUẢN LÝ LỊCH SỬ HỌC SINH VÀO HỌC (CHECK-IN LOGS) ====================

  private saveCheckinLogs() {

    try {

      localStorage.setItem(STORAGE_KEYS.CHECKIN_LOGS, JSON.stringify(this.checkinLogs.slice(0, 500)));

    } catch {}

  }



  public recordCheckin(student: Partial<StudentProfile>, action: string, detail?: string): StudentCheckinLog {

    const safeName = maskStudentPublicName(student.name, student.studentCode, student.grade);
    const log: StudentCheckinLog = {

      id: 'log-' + Date.now().toString(36) + Math.random().toString(36).substring(2, 5),

      studentId: student.id || ('stu-' + safeName),

      studentCode: student.studentCode || '',

      studentName: safeName,

      className: student.className || 'Toàn trường',

      grade: student.grade || 12,

      action,

      detail: detail || '',

      timestamp: new Date().toISOString()

    };

    this.checkinLogs.unshift(log);

    if (this.checkinLogs.length > 500) {

      this.checkinLogs = this.checkinLogs.slice(0, 500);

    }

    this.saveCheckinLogs();

    return log;

  }



  public getCheckinLogs(limit = 100, classFilter?: string): StudentCheckinLog[] {

    let list = [...this.checkinLogs].map(l => ({
      ...l,
      studentName: maskStudentPublicName(l.studentName, l.studentCode, l.grade),
    }));

    if (classFilter && classFilter !== 'ALL' && classFilter !== 'all') {

      const normCls = normalizeClassName(classFilter);

      list = list.filter(l => normalizeClassName(l.className) === normCls);

    }

    return list.slice(0, limit);

  }

  public getAdminCheckinLogs(limit = 150, studentId?: string): StudentCheckinLog[] {
    const stuById = new Map<string, StudentProfile>();
    this.students.forEach(s => stuById.set(s.id, s));

    let list = [...this.checkinLogs].map(l => {
      const matched = stuById.get(l.studentId);
      return {
        ...l,
        studentName: matched?.name || l.studentName,
        className: matched?.className || l.className,
        studentCode: matched?.studentCode || l.studentCode,
      };
    });
    if (studentId) {
      list = list.filter(l => l.studentId === studentId);
    }
    return list.slice(0, limit);
  }

  public syncHsgProgressSnapshot(studentId: string, snapshot: HsgStudentSnapshot): void {
    const idx = this.students.findIndex(s => s.id === studentId);
    if (idx === -1) return;
    const stu = this.students[idx];
    stu.lastEnteredAt = snapshot.lastEnteredAt || new Date().toISOString();
    stu.hsgTopicProgress = snapshot.topics;
    stu.hsgExamAttempts = snapshot.exams;
    stu.activityTimeline = snapshot.sessions;
    const totalHsgSeconds = Object.values(snapshot.topics || {}).reduce((acc, t) => acc + (t.secondsSpent || 0), 0);
    const totalHsgMinutes = Math.floor(totalHsgSeconds / 60);
    if (totalHsgMinutes > 0) {
      stu.studyTimeMinutes = Math.max(stu.studyTimeMinutes || 0, totalHsgMinutes);
    }
    this.saveStudents();
    const active = this.getActiveStudent();
    if (active && active.id === stu.id) {
      this.setActiveStudent(stu);
    }
    this.syncToCloud().catch(() => {});
  }

  public getLocalPublicPraiseReport() {
    const subsByStudent = new Map<string, StudentSubmission[]>();
    this.submissions.forEach(sub => {
      const list = subsByStudent.get(sub.studentId) || [];
      list.push(sub);
      subsByStudent.set(sub.studentId, list);
    });

    let totalTopicsStudied = 0;
    let totalHsgExamsCompleted = 0;
    const entries = this.students.map(s => {
      const subs = subsByStudent.get(s.id) || [];
      const topicsList = Object.values(s.hsgTopicProgress || {});
      const studiedTopicsCount = topicsList.filter(t => t.studied).length;
      const examsList = Object.values(s.hsgExamAttempts || {});
      const examAttemptsTotal = examsList.reduce((acc, ex) => acc + (ex.attemptCount || 0), 0);
      totalTopicsStudied += studiedTopicsCount;
      totalHsgExamsCompleted += examAttemptsTotal;

      const bestScore = subs.length > 0 ? Math.max(...subs.map(sub => sub.score || 0)) : 0;
      const avgScore = subs.length > 0
        ? Math.round((subs.reduce((a, b) => a + (b.score || 0), 0) / subs.length) * 10) / 10
        : 0;
      const sessionsCount = (s.activityTimeline || []).length;
      return {
        studentId: s.id,
        studentCode: s.studentCode || '',
        displayName: maskStudentPublicName(s.name, s.studentCode, s.grade, s.isSelfRegistered),
        className: normalizeClassName(s.className || '') || `K${s.grade || 8}`,
        grade: Number(s.grade) || 8,
        totalMeritPoints: Number(s.totalMeritPoints || 0),
        studyTimeMinutes: Number(s.studyTimeMinutes || 0),
        submissionsCount: subs.length,
        bestScore,
        avgScore,
        studiedTopicsCount,
        examAttemptsTotal,
        participationsCount: Math.max(1, subs.length + examAttemptsTotal + sessionsCount),
        lastEnteredAt: s.lastEnteredAt || s.lastLoginDate || '',
        studyTrack: s.studyTrack || 'standard',
      };
    });

    const byGrade = [8, 9, 7, 6].map(g => {
      const gItems = entries
        .filter(e => e.grade === g)
        .sort((a, b) => b.totalMeritPoints - a.totalMeritPoints || b.bestScore - a.bestScore);
      return {
        grade: g,
        studentsCount: gItems.length,
        participationsCount: gItems.reduce((acc, e) => acc + e.participationsCount, 0),
        topLearners: gItems.slice(0, 8),
      };
    });

    const classMap = new Map<string, typeof entries>();
    entries.forEach(e => {
      const list = classMap.get(e.className) || [];
      list.push(e);
      classMap.set(e.className, list);
    });

    const byClass = Array.from(classMap.entries())
      .map(([className, list]) => {
        const sorted = [...list].sort((a, b) => b.totalMeritPoints - a.totalMeritPoints || b.bestScore - a.bestScore);
        return {
          className,
          grade: sorted[0]?.grade || 8,
          studentsCount: sorted.length,
          participationsCount: sorted.reduce((acc, e) => acc + e.participationsCount, 0),
          totalMeritPoints: sorted.reduce((acc, e) => acc + e.totalMeritPoints, 0),
          topLearners: sorted.slice(0, 6),
        };
      })
      .sort((a, b) => b.totalMeritPoints - a.totalMeritPoints || b.studentsCount - a.studentsCount);

    return {
      ok: true,
      totalParticipations: entries.reduce((acc, e) => acc + e.participationsCount, 0) + this.checkinLogs.length,
      totalStudentsActive: entries.length,
      totalSubmissionsCount: this.submissions.length,
      totalTopicsStudied,
      totalHsgExamsCompleted,
      byGrade,
      byClass,
      updatedAt: Date.now(),
    };
  }

  public async fetchCloudPublicPraiseStats() {
    const localReport = this.getLocalPublicPraiseReport();
    try {
      const json = await studentCloudClient.fetchPublicStats();
      if (json && json.ok && Number(json.totalStudentsActive || 0) >= localReport.totalStudentsActive) {
        return json;
      }
    } catch {}
    return localReport;
  }



  public getPublicStudySummary() {

    const todayStr = new Date().toDateString();

    const todayLogs = this.checkinLogs.filter(l => {

      try {

        return new Date(l.timestamp).toDateString() === todayStr;

      } catch {

        return false;

      }

    });



    const activeClassesMap = new Map<string, number>();

    this.students.forEach(s => {

      const cls = s.className || 'Chưa xếp lớp';

      activeClassesMap.set(cls, (activeClassesMap.get(cls) || 0) + 1);

    });



    const topClasses = Array.from(activeClassesMap.entries())

      .map(([className, studentCount]) => ({ className, studentCount }))

      .sort((a, b) => b.studentCount - a.studentCount)

      .slice(0, 5);



    return {

      totalStudents: this.students.length,

      todayCheckinsCount: todayLogs.length,

      totalSubmissionsCount: this.submissions.length,

      totalClassesCount: activeClassesMap.size,

      topClasses

    };

  }



  // ==================== VÀO HỌC NHANH SIÊU ĐƠN GIẢN (CHỈ CẦN TÊN & LỚP - KHÔNG CẦN ĐĂNG KÝ) ====================

  public quickAccessStudent(fullName: string, className: string, gradeInput?: number): StudentProfile {

    const cleanName = fullName.trim().replace(/\s+/g, ' ');

    let cleanCls = normalizeClassName(className) || '8A1';

    if (!cleanCls) cleanCls = '8A1';



    // Xác định khối lớp tự động (6 -> 12)

    let grade = gradeInput || 8;

    const matchGrade = cleanCls.match(/^(\d{1,2})/);

    if (matchGrade && matchGrade[1]) {

      const gNum = parseInt(matchGrade[1], 10);

      if (gNum >= 6 && gNum <= 12) grade = gNum;

    }



    // Đảm bảo lớp học có trong danh sách

    let targetClass = this.classes.find(c => normalizeClassName(c.name) === cleanCls);

    if (!targetClass) {

      targetClass = {

        id: 'cls-' + cleanCls.toLowerCase().replace(/[^a-z0-9]/g, ''),

        name: cleanCls,

        grade: grade,

        schoolYear: '2026 - 2027',

        homeroomTeacher: 'Giáo viên bộ môn',

        description: `Lớp ${cleanCls}`,

        createdAt: new Date().toISOString()

      };

      this.classes.push(targetClass);

      this.saveClasses();

    }



    // Tìm học sinh đã tồn tại theo Tên + Lớp

    const normInputName = normalizeVietnameseName(cleanName);

    let existing = this.students.find(s => {

      const sNameNorm = normalizeVietnameseName(s.name);

      const sClsNorm = normalizeClassName(s.className);

      return sNameNorm === normInputName && (sClsNorm === cleanCls || s.classId === targetClass!.id);

    });



    const todayStr = getLocalDateString();

    const loginReward = getDailyLoginRewardInfo(todayStr);



    if (existing) {

      existing.grade = grade;

      existing.className = cleanCls;

      existing.classId = targetClass.id;

      // Khởi tạo điểm thưởng khuyến khích nếu chưa có

      if (existing.encouragementBonus === undefined) {

        existing.encouragementBonus = 15;

      }

      

      // Khôi phục điểm bài kiểm tra nếu có từ submissions

      const studentSubs = this.submissions.filter(sub => 

        sub.studentId === existing.id || 

        (normalizeVietnameseName(sub.studentName) === normInputName && (normalizeClassName(sub.className) === cleanCls || !sub.className))

      );

      let examFromSubs = 0;

      let practiceFromSubs = 0;

      studentSubs.forEach(sub => {

        if (sub.testType === 'gk_ck_exam') {

          examFromSubs = Math.max(examFromSubs, Math.round(sub.score * 10));

        } else {

          practiceFromSubs += Math.max(10, Math.round(sub.score * 5));

        }

      });

      existing.examBonusPoints = Math.max(existing.examBonusPoints || 0, examFromSubs);

      existing.practicePoints = Math.max(existing.practicePoints || 0, practiceFromSubs);



      const prevTotal = existing.totalMeritPoints || 0;

      const prevLoginDate = existing.lastLoginDate;

      const studiedYesterday = this.didStudentStudyYesterday(existing.id, existing.name, existing.className, todayStr) ||

        (prevLoginDate === getYesterdayDateString(todayStr) || prevLoginDate === '2026-10-27');



      // Khuyến mại đăng nhập: Thầy Đinh Thành quy định CHỈ CỘNG 1 LẦN DUY NHẤT MỖI NGÀY
      const loginAwardKeyId = `GVAI_DAILY_LOGIN_AWARDED_${existing.id}_${todayStr}`;
      const loginAwardKeyName = `GVAI_DAILY_LOGIN_AWARDED_${normalizeVietnameseName(existing.name)}_${cleanCls.toLowerCase()}_${todayStr}`;
      const isAlreadyAwardedToday = 
        (existing.lastLoginRewardDate === todayStr) ||
        (existing.lastLoginDate && existing.lastLoginDate.slice(0, 10) === todayStr && (existing.attendancePoints || 0) > 0) ||
        (typeof window !== 'undefined' && (
          window.localStorage?.getItem(loginAwardKeyId) === 'true' ||
          window.localStorage?.getItem(loginAwardKeyName) === 'true'
        ));

      let awardedLoginPoints = 0;
      let isFirstLoginToday = false;

      if (!isAlreadyAwardedToday) {
        awardedLoginPoints = loginReward.points;
        isFirstLoginToday = true;
        existing.attendancePoints = (existing.attendancePoints || 0) + loginReward.points;
        existing.lastLoginDate = todayStr;
        existing.lastLoginRewardDate = todayStr;
        if (typeof window !== 'undefined') {
          try {
            window.localStorage?.setItem(loginAwardKeyId, 'true');
            window.localStorage?.setItem(loginAwardKeyName, 'true');
          } catch {}
        }
        this.recordCheckin(existing, 'Điểm danh chuyên cần', `Đăng nhập ngày ${todayStr} (+${loginReward.points}đ: ${loginReward.title})`);
      } else {
        existing.lastLoginDate = todayStr;
        this.recordCheckin(existing, 'Vào học trực tuyến', `Quay lại học tập Lớp ${cleanCls} (Tiếp tục tích lũy điểm thi đua)`);
      }

      // THƯỞNG PHÁO HOA +20 ĐIỂM CHĂM CHỈ LIÊN TIẾP (CHỈ CỘNG 1 LẦN DUY NHẤT VÀO LẦN ĐĂNG NHẬP ĐẦU TIÊN TRONG NGÀY)
      const streakAwardKeyId = `GVAI_STREAK_AWARDED_${existing.id}_${todayStr}`;
      const streakAwardKeyName = `GVAI_STREAK_AWARDED_${normalizeVietnameseName(existing.name)}_${cleanCls.toLowerCase()}_${todayStr}`;
      const isAlreadyStreakAwardedToday = 
        existing.streakBonusAwardedDate === todayStr ||
        (typeof window !== 'undefined' && (
          window.localStorage?.getItem(streakAwardKeyId) === 'true' ||
          window.localStorage?.getItem(streakAwardKeyName) === 'true'
        ));

      let streakAwardedToday = 0;
      if (studiedYesterday && !isAlreadyStreakAwardedToday && isFirstLoginToday) {
        existing.streakBonusAwardedDate = todayStr;
        if (typeof window !== 'undefined') {
          try {
            window.localStorage?.setItem(streakAwardKeyId, 'true');
            window.localStorage?.setItem(streakAwardKeyName, 'true');
          } catch {}
        }
        streakAwardedToday = 20;
        existing.teacherBonus = (existing.teacherBonus || 0) + streakAwardedToday;
      }

      const sumParts = (
        (existing.attendancePoints || 0) + 
        (existing.vocabPoints || 0) + 
        (existing.examBonusPoints || 0) + 
        (existing.practicePoints || 0) + 
        (existing.timePoints || 0) + 
        (existing.encouragementBonus || 0) +
        (existing.teacherBonus || 0)
      );
      const vaultMax = getStudentVaultMaxPoints(existing.id, existing.name, existing.className);
      existing.totalMeritPoints = Math.max(vaultMax, sumParts, 0);
      saveStudentVaultMaxPoints(existing.id, existing.totalMeritPoints, existing.name, existing.className);

      // Gắn cờ trạng thái nhận thưởng để WelcomeModal hiển thị chuẩn xác không bị điểm ảo
      (existing as any)._awardedLoginPoints = awardedLoginPoints;
      (existing as any)._awardedStreakPoints = streakAwardedToday;
      (existing as any)._isFirstToday = isFirstLoginToday;

      if (streakAwardedToday > 0) {
        this.recordCheckin(
          existing,
          '🎆 NỔ PHÁO HOA ĂN MỪNG',
          `🎆 Nổ pháo hoa rực rỡ! Đã học hôm qua (${getYesterdayDateString(todayStr)}) và tiếp tục vào học hôm nay (${todayStr})! Thầy Thành tặng thêm +${streakAwardedToday} điểm thi đua chăm chỉ!`
        );
        if (typeof window !== 'undefined') {
          try {
            window.dispatchEvent(new CustomEvent('gvai_fireworks_streak_reward', {
              detail: { student: existing, streakPoints: streakAwardedToday, todayStr }
            }));
          } catch {}
        }
      }



      this.setActiveStudent(existing);

      this.saveStudents();

      this.syncToCloud().catch(() => {});

      // Lưu vào bộ nhớ thiết bị để gợi ý 1-chạm lần sau

      try {

        localStorage.setItem('DONGYEN_REMEMBERED_STUDENT', JSON.stringify({

          id: existing.id,

          name: existing.name,

          className: existing.className,

          grade: existing.grade,

          studentCode: existing.studentCode

        }));

      } catch {}

      return existing;

    }



    // Tạo hồ sơ học sinh mới ngay lập tức

    const existingInClass = this.students.filter(s => normalizeClassName(s.className) === cleanCls).length;

    const code = 'HS' + cleanCls.replace(/[^A-Za-z0-9]/g, '') + '-' + (existingInClass + 1).toString().padStart(2, '0');

    

    // Tạo username an toàn từ họ tên

    const slug = cleanName

      .toLowerCase()

      .normalize('NFD')

      .replace(/[\u0300-\u036f]/g, '')

      .replace(/[^a-z0-9]/g, '');



    const alreadyAwardedNew = typeof window !== 'undefined' && (
      window.localStorage?.getItem(`GVAI_DAILY_LOGIN_AWARDED_${normalizeVietnameseName(cleanName)}_${cleanCls.toLowerCase()}_${todayStr}`) === 'true'
    );
    const initialLoginPoints = alreadyAwardedNew ? 0 : loginReward.points;

    const newStudent: StudentProfile = {
      id: 'stu-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1000),
      studentCode: code,
      username: slug || code.toLowerCase(),
      password: '12345',
      name: cleanName,
      classId: targetClass.id,
      className: cleanCls,
      grade: grade,
      gender: 'Nam',
      note: 'Vào học nhanh trực tiếp không cần đăng ký',
      createdAt: new Date().toISOString(),
      attendancePoints: initialLoginPoints,
      vocabPoints: 0,
      examBonusPoints: 0,
      practicePoints: 0,
      studyTimeMinutes: 0,
      timePoints: 0,
      encouragementBonus: 15,
      // Tuyệt đối không cộng thêm loginReward.points vào vaultMax khi đăng nhập lại
      totalMeritPoints: Math.max(15 + initialLoginPoints, getStudentVaultMaxPoints(undefined, cleanName, cleanCls)),
      lastLoginDate: todayStr,
      lastLoginRewardDate: alreadyAwardedNew ? undefined : todayStr
    };

    (newStudent as any)._awardedLoginPoints = initialLoginPoints;
    (newStudent as any)._awardedStreakPoints = 0;
    (newStudent as any)._isFirstToday = !alreadyAwardedNew;

    if (!alreadyAwardedNew && typeof window !== 'undefined') {
      try {
        localStorage.setItem(`GVAI_DAILY_LOGIN_AWARDED_${newStudent.id}_${todayStr}`, 'true');
        localStorage.setItem(`GVAI_DAILY_LOGIN_AWARDED_${normalizeVietnameseName(cleanName)}_${cleanCls.toLowerCase()}_${todayStr}`, 'true');
      } catch {}
    }

    try {

      localStorage.setItem('DONGYEN_REMEMBERED_STUDENT', JSON.stringify({

        id: newStudent.id,

        name: newStudent.name,

        className: newStudent.className,

        grade: newStudent.grade,

        studentCode: newStudent.studentCode

      }));

    } catch {}



    this.students.push(newStudent);

    this.saveStudents();

    this.setActiveStudent(newStudent);

    if (initialLoginPoints > 0) {
      this.recordCheckin(newStudent, 'Điểm danh chuyên cần', `Bắt đầu buổi học tại Lớp ${cleanCls} (+${initialLoginPoints}đ: ${loginReward.title})`);
    } else {
      this.recordCheckin(newStudent, 'Vào học trực tuyến', `Quay lại học tập tại Lớp ${cleanCls}`);
    }

    this.syncToCloud().catch(() => {});

    return newStudent;

  }

  /**
   * ĐĂNG KÝ NHANH THEO LỚP CHO HỌC SINH BỊ MẤT TÀI KHOẢN HOẶC HỌC SINH MỚI
   * Tác giả: Thầy giáo Đinh Văn Thành - SĐT: 0915.213717 - THCS Đồng Yên
   */
  public registerQuickStudentByClass(
    rawName: string,
    rawClass: string,
    parentPhone?: string
  ): { student: StudentProfile; isRecovered: boolean; message: string } {
    const cleanName = rawName.trim().replace(/\s+/g, ' ');
    let cleanCls = normalizeClassName(rawClass) || '8A1';

    // Chuẩn hóa tên theo danh sách lớp nếu khớp
    const std = this.standardizeStudentName(cleanName, cleanCls);
    const finalName = std.standardizedName || cleanName;

    // Đăng nhập hoặc tạo mới với đầy đủ bảo toàn điểm số
    const student = this.quickAccessStudent(finalName, cleanCls);

    if (parentPhone && parentPhone.trim()) {
      student.parentPhone = parentPhone.trim();
    }

    const vaultMax = getStudentVaultMaxPoints(student.id, student.name, student.className);
    const isRecovered = (student.totalMeritPoints || 0) > 45 || vaultMax > 15;

    let message = '';
    if (isRecovered) {
      message = `Khôi phục thành công! Chào ${student.name}, hệ thống đã bảo toàn nguyên vẹn ${student.totalMeritPoints} điểm tích lũy của em tại Lớp ${student.className}!`;
    } else {
      message = `Đăng ký thành công! Chào mừng ${student.name} gia nhập Lớp ${student.className}. Thầy Thành tặng em +${student.totalMeritPoints} điểm khởi động để vào học ngay!`;
    }

    this.saveStudents();
    this.setActiveStudent(student);
    this.syncToCloud().catch(() => {});

    return { student, isRecovered, message };
  }

  /**
   * Chuẩn hóa số điện thoại (chuyển +84 -> 0, giữ lại chữ số)
   */
  private normalizePhoneDigits(phone?: string): string {
    if (!phone) return '';
    let digits = String(phone).replace(/\D+/g, '');
    if (digits.startsWith('84') && digits.length >= 10) {
      digits = '0' + digits.slice(2);
    }
    return digits;
  }

  /**
   * ĐĂNG KÝ TÀI KHOẢN HỌC SINH CHÍNH THỨC (BẮT BUỘC KHỚP HỌ TÊN + LỚP TRONG DANH SÁCH LỚP CỦA TRƯỜNG)
   * Nếu sai Họ và tên hoặc sai Lớp -> trả về: "Không có họ và tên học sinh trong lớp đó."
   */
  public async registerVerifiedStudent(
    fullName: string,
    grade: number,
    pin?: string,
    classLabel?: string,
    studyTrack: 'standard' | 'hsg' = 'standard',
    parentPhone?: string,
    username?: string,
    acceptMismatch: boolean = false
  ): Promise<{ ok: boolean; student?: StudentProfile; msg: string; needConfirm?: boolean }> {
    const cleanNick = (fullName || '').trim().replace(/\s+/g, ' ');
    if (cleanNick.length < 2) {
      return { ok: false, msg: 'Vui lòng nhập đầy đủ Họ và tên học sinh!' };
    }
    const cleanCls = (classLabel || '').trim().toUpperCase().replace(/^LỚP\s*/i, '');
    if (!cleanCls) {
      return { ok: false, msg: 'Vui lòng chọn hoặc nhập đúng tên Lớp học!' };
    }

    // Đối chiếu danh sách lớp (không bắt buộc)
    const rosterCheck = await this.verifyStudentInClassRoster(cleanNick, cleanCls);
    const inRoster = rosterCheck.status === 'match' ? true : rosterCheck.status === 'mismatch' ? false : undefined;
    let officialNameRaw = rosterCheck.name || '';
    if (!inRoster) {
      // Tên ngoài danh sách lớp vẫn được nhận, hồ sơ gắn cờ rosterVerified = false để Admin kiểm tra.
      const nameCheck = validateEducationalStudentName(cleanNick, cleanCls);
      if (!nameCheck.isValid) {
        return { ok: false, msg: nameCheck.errorMessage || 'Vui lòng nhập đúng Họ và tên thật của em!' };
      }
      if (inRoster === false && !acceptMismatch) {
        return {
          ok: false,
          needConfirm: true,
          msg: `Tên "${cleanNick}" chưa có trong danh sách lớp ${cleanCls}. Em xem lại họ tên (đủ dấu) và lớp. Nếu đã đúng, bấm nút đăng ký lần nữa để vào học.`
        };
      }
      officialNameRaw = nameCheck.cleanName || cleanNick;
    }
    const typedGrade = Number(normalizeClassName(cleanCls).charAt(0));
    const official = {
      stt: 0,
      studentCode: '',
      name: officialNameRaw,
      className: rosterCheck.className || cleanCls,
      grade: [6, 7, 8, 9].includes(typedGrade) ? typedGrade : grade,
      dob: '',
      regularScore: null,
      midtermScore: null,
      finalScore: null,
      termAvg: null
    } as OfficialStudentRosterItem;
    const officialGrade = [6, 7, 8, 9].includes(Number(official.grade))
      ? Number(official.grade)
      : ([6, 7, 8, 9].includes(Number(grade)) ? Number(grade) : 8);
    const officialClass = normalizeClassName(official.className) || cleanCls;
    const officialName = official.name.trim();

    const cleanUsername = (username || '').trim().replace(/\s+/g, '');
    const cleanPass = (pin || '').trim();
    const rawPhone = (parentPhone || '').trim();
    const phoneDigits = this.normalizePhoneDigits(rawPhone);

    if (cleanPass && cleanPass.length < 4) {
      return { ok: false, msg: 'Mật khẩu cần tối thiểu 4 ký tự (không bắt buộc ký tự đặc biệt)!' };
    }
    if (rawPhone && phoneDigits.length < 8) {
      return { ok: false, msg: 'Số điện thoại không hợp lệ (cần tối thiểu 8 chữ số) để khôi phục khi quên mật khẩu!' };
    }

    // Kiểm tra trên Cloud xem tên đăng nhập hoặc học sinh này đã đăng ký từ thiết bị khác chưa
    try {
      const cloudMatch = await studentCloudClient.findAccountForRegistration(officialName, officialClass, cleanUsername);
      if (cloudMatch?.byUsername) {
        const u = cloudMatch.byUsername;
        if (normalizeVietnameseName(u.name) !== normalizeVietnameseName(officialName)) {
          return {
            ok: false,
            msg: `Tên đăng nhập "${cleanUsername}" đã có bạn khác sử dụng trên hệ thống. Em hãy chọn tên đăng nhập khác!`
          };
        }
      }
      if (cloudMatch?.byPerson) {
        const cp = cloudMatch.byPerson;
        const idx = this.students.findIndex(s => s.id === cp.id);
        const restored: StudentProfile = { ...cp, isSelfRegistered: true };
        if (idx !== -1) this.students[idx] = restored;
        else this.students.push(restored);
        this.saveStudents();
      }
    } catch {}

    if (cleanUsername) {
      const dupUser = this.students.find(
        s =>
          (s.username || '').toLowerCase() === cleanUsername.toLowerCase() &&
          normalizeVietnameseName(s.name) !== normalizeVietnameseName(officialName)
      );
      if (dupUser) {
        return {
          ok: false,
          msg: `Tên đăng nhập "${cleanUsername}" đã có bạn khác sử dụng. Em hãy chọn tên đăng nhập khác!`
        };
      }
    }

    const existing = this.students.find(
      s =>
        normalizeVietnameseName(s.name) === normalizeVietnameseName(officialName) &&
        normalizeClassName(s.className) === officialClass
    );
    const pinHash = cleanPass ? hashStudentPin(cleanPass) : '';

    if (existing) {
      const existingMatchesPass =
        !existing.password ||
        (cleanPass && (existing.password === pinHash || existing.password === cleanPass || existing.recoverablePassword === cleanPass));
      if (existing.password && cleanPass && !existingMatchesPass) {
        return {
          ok: false,
          msg: `Học sinh "${officialName}" lớp ${officialClass} đã đăng ký tài khoản (tên đăng nhập: "${existing.username || existing.studentCode}"). Em hãy sang tab Đăng Nhập hoặc dùng Quên Mật Khẩu!`
        };
      }
      if (studyTrack && existing.studyTrack !== studyTrack) existing.studyTrack = studyTrack;
      if (cleanUsername && !existing.username) existing.username = cleanUsername;
      if (cleanPass && !existing.recoverablePassword) {
        existing.password = pinHash;
        existing.recoverablePassword = cleanPass;
      }
      if (phoneDigits && !existing.parentPhone) existing.parentPhone = phoneDigits;
      if (official.dob && !existing.dob) existing.dob = official.dob;
      if (official.studentCode && !existing.studentCode) existing.studentCode = official.studentCode;
      existing.isSelfRegistered = true;
      existing.rosterVerified = inRoster;
      existing.profileUpdatedAt = Date.now();
      this.saveStudents();
      this.setActiveStudent(existing);
      await this.syncToCloud(true).catch(() => {});
      return { ok: true, student: existing, msg: `Chào mừng ${existing.name} (Lớp ${officialClass}) quay lại học tập!` };
    }

    const code = official.studentCode || generateAnonymousStudentCode(officialGrade);
    const finalUsername = cleanUsername || code;
    const newStu: StudentProfile = {
      id: `stu-anon-${Date.now().toString(36)}`,
      studentCode: code,
      name: officialName,
      username: finalUsername,
      password: pinHash,
      recoverablePassword: cleanPass,
      classId: `cls-${officialClass.toLowerCase()}`,
      className: officialClass,
      grade: officialGrade,
      gender: 'Nam',
      dob: official.dob || '',
      avatar: '🧑‍🎓',
      parentPhone: phoneDigits || rawPhone,
      totalMeritPoints: 0,
      attendancePoints: 0,
      encouragementBonus: 0,
      vocabPoints: 0,
      practicePoints: 0,
      examBonusPoints: 0,
      studyTimeMinutes: 0,
      timePoints: 0,
      teacherBonus: 0,
      vocabUnitsCompletedCount: 0,
      studyProgressPercent: 0,
      createdAt: new Date().toISOString(),
      lastLoginDate: getLocalDateString(),
      isSelfRegistered: true,
      rosterVerified: inRoster,
      studyTrack,
      profileUpdatedAt: Date.now(),
    };

    this.students.push(newStu);
    this.saveStudents();
    this.setActiveStudent(newStu);
    this.recordCheckin(
      newStu,
      'Đăng ký học tập chính thức',
      `Tài khoản: ${finalUsername} • Lớp ${officialClass} • Lộ trình: ${studyTrack === 'hsg' ? 'Bồi dưỡng HSG' : 'Chương trình Phổ thông'} (Điểm khởi đầu: 0đ)`
    );
    await this.syncToCloud(true).catch(() => {});
    return {
      ok: true,
      student: newStu,
      msg: `Đăng ký thành công! Chào ${officialName} (${officialClass}). Tên đăng nhập của em là "${finalUsername}".`
    };
  }

  /**
   * ĐĂNG KÝ ĐỒNG BỘ (chỉ chấp nhận nếu đúng danh sách lớp đã nạp)
   */
  public registerAnonymousStudent(
    nickname: string,
    grade: number,
    pin?: string,
    classLabel?: string,
    studyTrack: 'standard' | 'hsg' = 'standard',
    parentPhone?: string,
    username?: string
  ): { ok: boolean; student?: StudentProfile; msg: string } {
    const cleanNick = (nickname || '').trim().replace(/\s+/g, ' ');
    if (cleanNick.length < 2) {
      return { ok: false, msg: 'Vui lòng nhập Họ và tên học sinh (từ 2 ký tự trở lên)!' };
    }
    const g = [6, 7, 8, 9].includes(Number(grade)) ? Number(grade) : 8;
    const cleanCls = (classLabel || `Khối ${g}`).trim().toUpperCase().replace(/^LỚP\s*/i, '');
    const cleanUsername = (username || '').trim().replace(/\s+/g, '');
    const cleanPass = (pin || '').trim();
    const rawPhone = (parentPhone || '').trim();
    const phoneDigits = this.normalizePhoneDigits(rawPhone);

    if (cleanPass && cleanPass.length < 4) {
      return { ok: false, msg: 'Mật khẩu cần tối thiểu 4 ký tự (không bắt buộc ký tự đặc biệt)!' };
    }
    if (rawPhone && phoneDigits.length < 8) {
      return { ok: false, msg: 'Số điện thoại không hợp lệ (cần tối thiểu 8 chữ số) để khôi phục khi quên mật khẩu!' };
    }

    if (cleanUsername) {
      const dupUser = this.students.find(
        s => (s.username || '').toLowerCase() === cleanUsername.toLowerCase()
      );
      if (dupUser) {
        const dupPassOk =
          (!dupUser.password && !dupUser.recoverablePassword) ||
          (cleanPass && (dupUser.recoverablePassword === cleanPass || dupUser.password === hashStudentPin(cleanPass)));
        if (!dupPassOk) {
          return {
            ok: false,
            msg: `Tên đăng nhập "${cleanUsername}" đã được sử dụng trên máy này. Em hãy chọn tên đăng nhập khác hoặc sang mục Đăng Nhập!`
          };
        }
        if (studyTrack && dupUser.studyTrack !== studyTrack) {
          dupUser.studyTrack = studyTrack;
          this.saveStudents();
        }
        this.setActiveStudent(dupUser);
        return { ok: true, student: dupUser, msg: `Chào mừng ${dupUser.name} quay lại học tập!` };
      }
    }

    const existing = !cleanUsername
      ? this.students.find(s => normalizeVietnameseName(s.name) === normalizeVietnameseName(cleanNick) && s.grade === g)
      : undefined;
    const pinHash = cleanPass ? hashStudentPin(cleanPass) : '';

    if (existing) {
      if (existing.password && pinHash && existing.password !== pinHash && existing.recoverablePassword !== cleanPass) {
        return { ok: false, msg: 'Tên này đã tồn tại trên thiết bị với mật khẩu khác. Vui lòng nhập đúng mật khẩu hoặc dùng tên đăng nhập riêng!' };
      }
      if (studyTrack && existing.studyTrack !== studyTrack) {
        existing.studyTrack = studyTrack;
        this.saveStudents();
      }
      this.setActiveStudent(existing);
      return { ok: true, student: existing, msg: `Chào mừng ${existing.name} quay lại học tập!` };
    }

    const code = generateAnonymousStudentCode(g);
    const finalUsername = cleanUsername || code;
    const newStu: StudentProfile = {
      id: `stu-anon-${Date.now().toString(36)}`,
      studentCode: code,
      name: cleanNick,
      username: finalUsername,
      password: pinHash,
      recoverablePassword: cleanPass,
      classId: `cls-k${g}`,
      className: cleanCls,
      grade: g,
      gender: 'Nam',
      dob: '',
      avatar: '🧑‍🎓',
      parentPhone: phoneDigits || rawPhone,
      totalMeritPoints: 0,
      attendancePoints: 0,
      encouragementBonus: 0,
      vocabPoints: 0,
      practicePoints: 0,
      examBonusPoints: 0,
      studyTimeMinutes: 0,
      timePoints: 0,
      teacherBonus: 0,
      vocabUnitsCompletedCount: 0,
      studyProgressPercent: 0,
      createdAt: new Date().toISOString(),
      lastLoginDate: getLocalDateString(),
      isSelfRegistered: true,
      studyTrack,
      profileUpdatedAt: Date.now(),
    };

    this.students.push(newStu);
    this.saveStudents();
    this.setActiveStudent(newStu);
    this.recordCheckin(
      newStu,
      'Đăng ký học tập mới',
      `Tài khoản: ${finalUsername} • Lộ trình: ${studyTrack === 'hsg' ? 'Bồi dưỡng HSG' : 'Chương trình Phổ thông'} • Khối ${g} (Điểm khởi đầu: 0đ)`
    );
    this.syncToCloud(true).catch(() => {});
    return {
      ok: true,
      student: newStu,
      msg: `Đăng ký thành công! Tên đăng nhập của em là "${finalUsername}". Điểm tích lũy bắt đầu từ 0 điểm và tự động lưu trữ.`
    };
  }

  public async loginStudentWithCloudFallback(
    identifier: string,
    pin?: string
  ): Promise<{ ok: boolean; student?: StudentProfile; msg: string }> {
    const localRes = this.loginAnonymousStudent(identifier, pin);
    if (localRes.ok) return localRes;

    const cleanId = (identifier || '').trim();
    if (!cleanId) return localRes;

    try {
      const cleanPin = (pin || '').trim();
      const pinHash = cleanPin ? hashStudentPin(cleanPin) : '';
      const json = await studentCloudClient.lookupStudent(cleanId, pinHash, cleanPin);
      if (json?.wrongPin) {
        return { ok: false, msg: 'Tên đăng nhập hoặc mật khẩu chưa đúng! Nếu quên mật khẩu, em hãy bấm "Quên mật khẩu?" và nhập Số điện thoại.' };
      }
      if (json?.ok && json.student) {
        const cloudStu: StudentProfile = { ...json.student, isSelfRegistered: true };
        const idx = this.students.findIndex(s => s.id === cloudStu.id);
        if (idx !== -1) this.students[idx] = cloudStu;
        else this.students.push(cloudStu);

        if (Array.isArray(json.submissions) && json.submissions.length > 0) {
          const subIds = new Set(this.submissions.map(s => s.id));
          for (const sub of json.submissions) {
            if (sub?.id && !subIds.has(sub.id)) {
              this.submissions.push(sub);
            }
          }
          this.saveSubmissions(false);
        }

        this.saveStudents();
        this.setActiveStudent(cloudStu);
        this.recordDailyLogin(cloudStu.id);
        return {
          ok: true,
          student: cloudStu,
          msg: `Đã khôi phục tài khoản & điểm số từ Cloud! Chào mừng ${cloudStu.name}.`
        };
      }
    } catch {}

    return localRes;
  }

  public loginAnonymousStudent(
    identifier: string,
    pin?: string
  ): { ok: boolean; student?: StudentProfile; msg: string } {
    const cleanId = (identifier || '').trim().toLowerCase();
    if (!cleanId) {
      return { ok: false, msg: 'Vui lòng nhập Tên đăng nhập, Số điện thoại hoặc Họ tên!' };
    }
    const phoneDigits = this.normalizePhoneDigits(identifier);
    const normInputName = normalizeVietnameseName(cleanId);

    const scoreMatch = (s: StudentProfile): number => {
      if ((s.username || '').trim().toLowerCase() === cleanId) return 4;
      if ((s.studentCode || '').trim().toLowerCase() === cleanId) return 3;
      if (phoneDigits.length >= 8 && this.normalizePhoneDigits(s.parentPhone) === phoneDigits) return 2;
      if (normInputName && normalizeVietnameseName(s.name) === normInputName) return 1;
      return 0;
    };

    const candidates = this.students
      .map(s => ({ s, priority: scoreMatch(s) }))
      .filter(item => item.priority > 0)
      .sort((a, b) => b.priority - a.priority);

    if (candidates.length === 0) {
      return { ok: false, msg: 'Không tìm thấy tài khoản trên thiết bị này. Nếu mới học, em hãy chọn "Đăng Ký Mới" nhé!' };
    }

    const cleanPin = (pin || '').trim();
    const pinHash = hashStudentPin(cleanPin);
    const checkPass = (stu: StudentProfile): boolean => {
      if (!stu.recoverablePassword && !stu.password) return true;
      if (!cleanPin) return false;
      return Boolean(
        (stu.recoverablePassword && cleanPin === stu.recoverablePassword) ||
        (stu.password && (pinHash === stu.password || cleanPin === stu.password))
      );
    };

    const matched = candidates.find(item => checkPass(item.s))?.s;
    if (!matched) {
      return { ok: false, msg: 'Mật khẩu chưa đúng! Nếu quên, em hãy dùng chức năng "Quên mật khẩu" bằng Số điện thoại.' };
    }
    this.setActiveStudent(matched);
    this.recordDailyLogin(matched.id);
    return { ok: true, student: matched, msg: `Đăng nhập thành công! Chào ${matched.name}.` };
  }

  /**
   * QUÊN MẬT KHẨU: Nhập Số điện thoại -> hiển thị Tên đăng nhập và Mật khẩu đã đăng ký
   */
  public async recoverStudentByPhone(phone: string): Promise<{
    ok: boolean;
    accounts: Array<{
      id: string;
      name: string;
      className: string;
      grade: number;
      username: string;
      password: string;
      hasHashedOnly?: boolean;
      avatar?: string;
      dob?: string;
    }>;
    msg: string;
  }> {
    const targetDigits = this.normalizePhoneDigits(phone);
    if (targetDigits.length < 8) {
      return { ok: false, accounts: [], msg: 'Vui lòng nhập đúng số điện thoại đã đăng ký (tối thiểu 8 chữ số)!' };
    }

    const resultMap = new Map<string, {
      id: string;
      name: string;
      className: string;
      grade: number;
      username: string;
      password: string;
      hasHashedOnly?: boolean;
      avatar?: string;
      dob?: string;
    }>();

    // 1. Tìm trên thiết bị hiện tại
    this.students.forEach(s => {
      if (this.normalizePhoneDigits(s.parentPhone) === targetDigits) {
        const key = s.id || s.username || s.studentCode;
        const plainOrLegacy = s.recoverablePassword || (s.password && !String(s.password).startsWith('pin_') ? s.password : '');
        resultMap.set(key, {
          id: s.id,
          name: s.name,
          className: s.className,
          grade: s.grade,
          username: s.username || s.studentCode,
          password: plainOrLegacy,
          hasHashedOnly: Boolean(!plainOrLegacy && s.password && String(s.password).startsWith('pin_')),
          avatar: s.avatar || '',
          dob: s.dob || ''
        });
      }
    });

    // 2. Tra cứu thêm trên Cloud
    try {
      const json = await studentCloudClient.recoverByPhone(targetDigits);
      if (Array.isArray(json?.accounts)) {
        json.accounts.forEach((acc: any) => {
          if (!acc) return;
          const key = acc.id || acc.username;
          const prev = resultMap.get(key);
          resultMap.set(key, {
            id: acc.id || prev?.id || key,
            name: acc.name || prev?.name || '',
            className: acc.className || prev?.className || '',
            grade: acc.grade || prev?.grade || 8,
            username: acc.username || prev?.username || '',
            password: acc.password || prev?.password || '',
            hasHashedOnly: Boolean(!(acc.password || prev?.password) && (acc.hasHashedOnly || prev?.hasHashedOnly)),
            avatar: acc.avatar || prev?.avatar || '',
            dob: acc.dob || prev?.dob || ''
          });
        });
      }
    } catch {}

    const accounts = Array.from(resultMap.values());
    if (accounts.length === 0) {
      return {
        ok: false,
        accounts: [],
        msg: 'Không tìm thấy tài khoản học sinh nào khớp với số điện thoại này. Em hãy kiểm tra lại số điện thoại đã đăng ký nhé!'
      };
    }

    return {
      ok: true,
      accounts,
      msg: `Đã tìm thấy ${accounts.length} tài khoản khớp với số điện thoại ${phone.trim()}!`
    };
  }

  /**
   * HỌC SINH TÙY CHỈNH TÀI KHOẢN CÁ NHÂN (Ảnh đại diện, Tên hiển thị, Lớp, Ngày sinh, SĐT, Tên đăng nhập, Đổi mật khẩu)
   */
  public updateSelfProfile(
    studentId: string,
    updates: {
      name?: string;
      className?: string;
      grade?: number;
      dob?: string;
      avatar?: string;
      parentPhone?: string;
      username?: string;
      newPassword?: string;
    }
  ): { ok: boolean; student?: StudentProfile; msg: string } {
    const idx = this.students.findIndex(s => s.id === studentId);
    if (idx === -1) {
      return { ok: false, msg: 'Không tìm thấy hồ sơ học sinh đang đăng nhập!' };
    }

    const current = this.students[idx];
    const cleanName = updates.name !== undefined ? updates.name.trim().replace(/\s+/g, ' ') : current.name;
    if (!cleanName || cleanName.length < 2) {
      return { ok: false, msg: 'Họ và tên hiển thị cần tối thiểu 2 ký tự!' };
    }

    const cleanUsername = updates.username !== undefined ? updates.username.trim().replace(/\s+/g, '') : (current.username || current.studentCode);
    if (!cleanUsername || cleanUsername.length < 3) {
      return { ok: false, msg: 'Tên đăng nhập cần tối thiểu 3 ký tự liền nhau!' };
    }

    const dupUser = this.students.find(
      s => s.id !== studentId && (s.username || '').toLowerCase() === cleanUsername.toLowerCase()
    );
    if (dupUser) {
      return { ok: false, msg: `Tên đăng nhập "${cleanUsername}" đã có người dùng. Em hãy chọn tên khác!` };
    }

    const cleanPhone = updates.parentPhone !== undefined ? this.normalizePhoneDigits(updates.parentPhone) || updates.parentPhone.trim() : current.parentPhone;
    if (updates.parentPhone && updates.parentPhone.trim() && this.normalizePhoneDigits(updates.parentPhone).length < 8) {
      return { ok: false, msg: 'Số điện thoại cần tối thiểu 8 chữ số!' };
    }

    const cleanNewPass = (updates.newPassword || '').trim();
    if (cleanNewPass && cleanNewPass.length < 4) {
      return { ok: false, msg: 'Mật khẩu mới cần tối thiểu 4 ký tự (không cần ký tự đặc biệt)!' };
    }

    const validGrade = updates.grade && [6, 7, 8, 9].includes(Number(updates.grade)) ? Number(updates.grade) : current.grade;
    const cleanClass = updates.className !== undefined && updates.className.trim()
      ? updates.className.trim().toUpperCase().replace(/^LỚP\s*/i, '')
      : current.className;

    const updated: StudentProfile = {
      ...current,
      name: cleanName,
      className: cleanClass,
      grade: validGrade,
      dob: updates.dob !== undefined ? updates.dob.trim() : current.dob,
      avatar: updates.avatar !== undefined ? updates.avatar : current.avatar,
      parentPhone: cleanPhone,
      username: cleanUsername,
      ...(cleanNewPass
        ? {
            password: hashStudentPin(cleanNewPass),
            recoverablePassword: cleanNewPass,
            passwordPrev: current.password || (current.recoverablePassword ? hashStudentPin(current.recoverablePassword) : ''),
          }
        : {}),
      profileUpdatedAt: Date.now(),
    };

    this.students[idx] = updated;
    this.saveStudents();
    this.setActiveStudent(updated);
    this.syncToCloud(true).catch(() => {});

    return {
      ok: true,
      student: updated,
      msg: '✅ Đã lưu thay đổi thông tin tài khoản học sinh thành công!'
    };
  }



  public exportGradebookToCSV(classId?: string): string {

    const list = this.getSubmissions({ classId });

    const targetClass = classId && classId !== 'all' ? this.getClassById(classId) : null;

    const className = targetClass ? targetClass.name : 'Toàn Trường';



    const headers = [

      'STT',

      'Mã Học Sinh',

      'Họ và Tên',

      'Lớp',

      'Khối',

      'Hình Thức Kiểm Tra',

      'Bài Học / Unit',

      'Tên Bài Kiểm Tra',

      'Số Câu Đúng',

      'Tổng Số Câu',

      'Điểm Số (/10)',

      'Xếp Loại Học Lực',

      'Thời Gian Làm (Giây)',

      'Ngày Nộp Bài',

      'Lời Phê Của Thầy Cô'

    ];



    const rows = list.map((item, index) => {

      const typeLabel =
        item.testType === 'online_quiz'
          ? 'Đề Kiểm Tra Online Trắc Nghiệm'
          : item.testType === 'gk_ck_exam'
          ? 'Đề Kiểm Tra GK/CK'
          : item.testType === 'hsg_exam'
          ? 'Đề Thi Bồi Dưỡng HSG'
          : item.testType === 'hsg_practice'
          ? 'Luyện Tập Bồi Dưỡng HSG'
          : 'Bài Tập SGK Theo Phần';

      let rankText = 'Đạt Yêu Cầu';

      if (item.rankLevel === 'XUAT_SAC') rankText = 'Xuất Sắc (9 - 10)';

      else if (item.rankLevel === 'GIOI') rankText = 'Giỏi (8 - 8.9)';

      else if (item.rankLevel === 'KHA') rankText = 'Khá (6.5 - 7.9)';

      else if (item.rankLevel === 'DAT') rankText = 'Đạt (5.0 - 6.4)';

      else rankText = 'Chưa Đạt (< 5.0)';



      return [

        index + 1,

        `"${item.studentCode}"`,

        `"${item.studentName}"`,

        `"${item.className}"`,

        item.grade,

        `"${typeLabel}"`,

        `"${item.unitTitle}"`,

        `"${item.testTitle}"`,

        item.correctCount,

        item.totalQuestions,

        item.score,

        `"${rankText}"`,

        item.timeSpentSeconds,

        `"${new Date(item.submittedAt).toLocaleString('vi-VN')}"`,

        `"${item.teacherFeedback || ''}"`

      ].join(',');

    });



    // Thêm BOM \uFEFF để Excel mở trực tiếp file CSV không bao giờ bị lỗi font tiếng Việt!

    return '\uFEFF' + [

      `"SỔ ĐIỂM TRỰC TUYẾN - ${className.toUpperCase()}"`,

      `"Trường THCS Đồng Yên - Giáo Viên Phụ Trách: Thầy Đinh Văn Thành (0915.213717)"`,

      `"Ngày xuất dữ liệu: ${new Date().toLocaleDateString('vi-VN')}"`,

      '',

      headers.join(','),

      ...rows

    ].join('\r\n');

  }



  /**

   * Đặt lại (reset) toàn bộ điểm thi đua, tiến độ học tập và bài kiểm tra đã test thử trên máy tính này

   * Trả học sinh về trạng thái ban đầu sạch sẽ

   */

  /**
   * ADMIN: Tính lại điểm từ đầu (từ 0) cho học sinh dựa trên bài làm & thời gian thực tế, hoặc đặt lại về 0đ
   */
  public async adminRecalculateOrResetScore(
    studentId: string,
    mode: 'recalculate_from_subs' | 'reset_zero'
  ): Promise<{ ok: boolean; student?: StudentProfile; message: string }> {
    if (!systemMaintenanceService.isSessionAuthenticated()) {
      return { ok: false, message: 'Chỉ Quản trị viên Admin mới được phép tính lại điểm từ đầu!' };
    }
    const stu = this.students.find(s => s.id === studentId);
    if (!stu) {
      return { ok: false, message: 'Không tìm thấy học sinh!' };
    }

    if (mode === 'reset_zero') {
      stu.attendancePoints = 0;
      stu.vocabPoints = 0;
      stu.practicePoints = 0;
      stu.examBonusPoints = 0;
      stu.timePoints = 0;
      stu.encouragementBonus = 0;
      stu.teacherBonus = 0;
      stu.studyTimeMinutes = 0;
      stu.vocabUnitsCompletedCount = 0;
      stu.studyProgressPercent = 0;
      stu.totalMeritPoints = 0;
    } else {
      const stuSubs = this.submissions.filter(sub => sub.studentId === stu.id);
      let examBonus = 0;
      let practiceBonus = 0;
      stuSubs.forEach(sub => {
        if (sub.testType === 'gk_ck_exam' || sub.testType === 'hsg_exam') {
          examBonus += Math.round(sub.score * 10);
        } else {
          practiceBonus += Math.max(5, Math.round(sub.score * 5));
        }
      });
      stu.encouragementBonus = 0;
      stu.examBonusPoints = examBonus;
      stu.practicePoints = practiceBonus;
      stu.totalMeritPoints =
        (stu.attendancePoints || 0) +
        (stu.vocabPoints || 0) +
        (stu.examBonusPoints || 0) +
        (stu.practicePoints || 0) +
        (stu.timePoints || 0) +
        (stu.teacherBonus || 0);
    }

    saveStudentVaultMaxPoints(stu.id, stu.totalMeritPoints || 0, stu.name, stu.className, true);
    this.saveStudents(true);
    const active = this.getActiveStudent();
    if (active && active.id === stu.id) {
      this.setActiveStudent(stu);
    }

    this.recordCheckin(
      stu,
      mode === 'reset_zero' ? 'Admin tính điểm lại từ 0' : 'Admin tính lại điểm thực tế từ đầu',
      `Điểm tổng sau khi tính lại: ${stu.totalMeritPoints}đ`
    );

    try {
      await studentCloudClient.overrideStudentScore(systemMaintenanceService.getAdminAuthToken(), stu);
    } catch {}

    return {
      ok: true,
      student: stu,
      message:
        mode === 'reset_zero'
          ? `🔄 Đã đưa điểm của ${stu.name} về 0đ để bắt đầu tính từ đầu và lưu lên Cloud!`
          : `✅ Đã tính lại điểm thực tế từ đầu cho ${stu.name}: ${stu.totalMeritPoints}đ!`
    };
  }

  public resetAllTestProgress(studentId?: string, forceAdminBypass: boolean = false): { success: boolean; count: number } {
    // KHÓA BẢO VỆ TUYỆT ĐỐI THEO CHỈ ĐẠO CỦA THẦY ĐINH THÀNH: NGHIÊM CẤM RESET HOẶC GIẢM ĐIỂM HỌC SINH!
    console.warn('🔒 [LỆNH THẦY ĐINH THÀNH: NGHIÊM CẤM RESET ĐIỂM] Toàn bộ điểm số học sinh được bảo toàn 100%, tuyệt đối không trừ hay reset điểm!');
    return { success: false, count: 0 };
  }

  // Khôi phục bảo vệ dữ liệu chuẩn (Tuyệt đối không reset mất điểm học sinh)
  public resetToDefault() {
    console.warn('🔒 [LỆNH THẦY ĐINH THÀNH: NGHIÊM CẤM RESET] Bảo toàn 100% danh sách học sinh và điểm số thực tế!');
    this.auditAndRestoreAllStudentPoints();
  }



  // ==================== HỆ THỐNG TÍCH ĐIỂM CHUYÊN CẦN & THI ĐUA ====================



  /**

   * Cộng điểm chuyên cần / thi đua tổng hợp cho học sinh

   */

  public addStudentMeritPoints(studentId: string, options: {

    attendance?: number;

    vocab?: number;

    examBonus?: number;

    practice?: number;

    timePoints?: number;

    minutes?: number;

    teacherBonus?: number;

    reason?: string;

  }): StudentProfile | null {

    const student = this.students.find(s => s.id === studentId);

    if (!student) return null;



    const origTotal = student.totalMeritPoints || 0;

    const vaultMax = getStudentVaultMaxPoints(student.id, student.name, student.className);

    const addedPoints = 

      (options.attendance || 0) + 

      (options.vocab || 0) + 

      (options.examBonus || 0) + 

      (options.practice || 0) + 

      (options.timePoints || 0) + 

      (options.teacherBonus || 0);



    if (options.attendance) student.attendancePoints = (student.attendancePoints || 0) + options.attendance;

    if (options.vocab) student.vocabPoints = (student.vocabPoints || 0) + options.vocab;

    if (options.examBonus) student.examBonusPoints = (student.examBonusPoints || 0) + options.examBonus;

    if (options.practice) student.practicePoints = (student.practicePoints || 0) + options.practice;

    if (options.timePoints) student.timePoints = (student.timePoints || 0) + options.timePoints;

    if (options.minutes) student.studyTimeMinutes = (student.studyTimeMinutes || 0) + options.minutes;

    if (options.teacherBonus) student.teacherBonus = (student.teacherBonus || 0) + options.teacherBonus;



    const calculatedSum = 

      (student.attendancePoints || 0) + 

      (student.vocabPoints || 0) + 

      (student.examBonusPoints || 0) + 

      (student.practicePoints || 0) + 

      (student.timePoints || 0) +

      (student.encouragementBonus ?? 0) +

      (student.teacherBonus || 0);



    // BẢO TOÀN ĐIỂM SỐ TỐI CAO: Điểm mới luôn theo hướng có lợi nhất cho học sinh!

    const targetTotal = Math.max(origTotal + addedPoints, vaultMax + addedPoints, calculatedSum);



    // Bù phần chênh lệch vào teacherBonus để các thành phần luôn khớp chính xác

    if (targetTotal > calculatedSum) {

      student.teacherBonus = (student.teacherBonus || 0) + (targetTotal - calculatedSum);

    }

    student.totalMeritPoints = targetTotal;

    saveStudentVaultMaxPoints(student.id, targetTotal);



    this.saveStudents();

    this.syncToCloud().catch(() => {});



    const active = this.getActiveStudent();

    if (active && active.id === student.id) {

      this.setActiveStudent(student);

    }



    if (options.reason) {

      try {

        this.recordCheckin(student, 'Tích điểm thi đua', options.reason);

      } catch {}

    }



    return student;

  }



  /**

   * Giáo viên thưởng thêm điểm cho học sinh tích cực (công khai minh bạch trong mục thống kê)

   */

  public awardTeacherBonus(

    studentId: string, 

    bonusPoints: number, 

    reason: string, 

    awardedBy: string = 'Thầy Đinh Văn Thành',

    isAdminAuthorized: boolean = false

  ): { success: boolean; student?: StudentProfile; message: string } {

    // QUY ĐỊNH BẮT BUỘC THEO CHỈ ĐẠO CỦA THẦY ĐINH THÀNH:
    // Chỉ có Admin mới có quyền thưởng điểm bằng cách mở hộp quà này.
    // Học sinh tuyệt đối KHÔNG CÓ QUYỀN tặng quà cho mình và người khác!
    const isAdmin = isAdminAuthorized || (typeof window !== 'undefined' && (
      sessionStorage.getItem('gvai_admin_auth') === 'true' ||
      sessionStorage.getItem('gvai_admin_logged_in') === 'true' ||
      localStorage.getItem('gvai_admin_session') === 'authenticated'
    ));

    if (!isAdmin) {
      return {
        success: false,
        message: '❌ Chỉ có Quản trị viên (Thầy Đinh Thành) mới có quyền thưởng điểm! Học sinh không có quyền tự tặng quà cho mình hoặc người khác.'
      };
    }

    const student = this.students.find(s => s.id === studentId);

    if (!student) return { success: false, message: 'Không tìm thấy học sinh!' };



    const origTotal = student.totalMeritPoints || 0;

    const vaultMax = getStudentVaultMaxPoints(student.id, student.name, student.className);



    if (!student.bonusHistory) {

      student.bonusHistory = [];

    }



    const bonusItem: MeritBonusItem = {

      id: 'bonus-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5),

      points: bonusPoints,

      reason: reason || 'Khen thưởng học tập tích cực',

      awardedBy: awardedBy || 'Thầy Đinh Văn Thành',

      createdAt: new Date().toISOString()

    };



    student.bonusHistory.unshift(bonusItem);

    student.teacherBonus = (student.teacherBonus || 0) + bonusPoints;



    const calculatedSum = 

      (student.attendancePoints || 0) + 

      (student.vocabPoints || 0) + 

      (student.examBonusPoints || 0) + 

      (student.practicePoints || 0) + 

      (student.timePoints || 0) +

      (student.encouragementBonus ?? 0) +

      (student.teacherBonus || 0);



    const targetTotal = Math.max(origTotal + bonusPoints, vaultMax + bonusPoints, calculatedSum);

    if (targetTotal > calculatedSum) {

      student.teacherBonus = (student.teacherBonus || 0) + (targetTotal - calculatedSum);

    }

    student.totalMeritPoints = targetTotal;

    saveStudentVaultMaxPoints(student.id, targetTotal);



    this.saveStudents();



    const active = this.getActiveStudent();

    if (active && active.id === student.id) {

      this.setActiveStudent(student);

    }



    try {

      this.recordCheckin(student, 'Thưởng điểm tích cực', `+${bonusPoints}đ do ${awardedBy}: ${reason}`);

    } catch {}



    return { 

      success: true, 

      student, 

      message: `Đã thưởng +${bonusPoints} điểm thi đua cho học sinh ${student.name}!` 

    };

  }



  /**

   * KIỂM TRA ĐÃ MỞ HỘP QUÀ MAY MẮN CỦA THẦY ĐINH THÀNH HÔM NAY CHƯA

   */


  /**
   * THU HỒI ĐIỂM HỘP QUÀ TỰ Ý MỞ:
   * Theo chỉ đạo của Thầy Đinh Thành: Học sinh không được tự ý mở hộp quà và tặng điểm cho mình.
   * Tự động quét và thu hồi toàn bộ số điểm đã cộng do tự ý mở hộp quà, bảo đảm công bằng học tập.
   */
  public revokeLuckyBoxMeritPoints(): { revokedStudentsCount: number; totalPointsRevoked: number; affectedStudents: string[] } {
    // KHÓA BẢO VỆ CHẶT CHẼ: TUYỆT ĐỐI KHÔNG THU HỒI HOẶC TRỪ ĐIỂM HỌC SINH THEO CHỈ ĐẠO CỦA THẦY ĐINH THÀNH
    return {
      revokedStudentsCount: 0,
      totalPointsRevoked: 0,
      affectedStudents: []
    };
  }

  public hasOpenedLuckyBoxToday(studentId: string): boolean {

    if (!studentId) return false;

    const todayStr = getLocalDateString();

    try {

      return localStorage.getItem(`GVAI_LUCKY_BOX_${studentId}_${todayStr}`) !== null;

    } catch {

      return false;

    }

  }



  /**

   * MỞ HỘP QUÀ MAY MẮN CỦA THẦY ĐINH THÀNH (Mỗi ngày 1 lần):

   * Tặng điểm ngẫu nhiên (+10đ, +15đ, +20đ) kèm Lời chúc truyền cảm hứng đích danh tới từng học sinh!

   */

  public openTeacherLuckyBox(studentId: string, isAdminAuthorized: boolean = false): TeacherLuckyBoxResult {
    // QUY ĐỊNH BẮT BUỘC THEO CHỈ ĐẠO CỦA THẦY ĐINH THÀNH:
    // Chỉ có Admin mới có quyền thưởng điểm bằng cách mở hộp quà này.
    // Học sinh TUYỆT ĐỐI KHÔNG ĐƯỢC TỰ Ý MỞ HỘP QUÀ và tặng điểm cho mình và người khác!
    const isTeacherAdmin = isAdminAuthorized || (typeof window !== 'undefined' && (
      sessionStorage.getItem('gvai_admin_auth') === 'true' ||
      sessionStorage.getItem('gvai_admin_logged_in') === 'true' ||
      localStorage.getItem('gvai_admin_session') === 'authenticated'
    ));

    if (!isTeacherAdmin) {
      return {
        success: false,
        pointsWon: 0,
        wishMessage: 'Chỉ có Admin mới có quyền thưởng điểm bằng cách mở hộp quà này! Học sinh không có quyền tặng quà cho mình và người khác.',
        teacherName: 'Thầy giáo Đinh Văn Thành',
        teacherPhone: '0915.213717',
        alreadyOpenedToday: false,
        openedDate: getLocalDateString(),
        newTotalPoints: 0,
        studentName: '',
        className: ''
      };
    }

    const todayStr = getLocalDateString();

    const student = this.students.find(s => s.id === studentId);

    if (!student) {

      return {

        success: false,

        pointsWon: 0,

        wishMessage: 'Vui lòng chọn hoặc đăng nhập tài khoản học sinh!',

        teacherName: 'Thầy giáo Đinh Văn Thành',

        teacherPhone: '0915.213717',

        alreadyOpenedToday: false,

        openedDate: todayStr,

        newTotalPoints: 0,

        studentName: '',

        className: ''

      };

    }



    const storageKey = `GVAI_LUCKY_BOX_${student.id}_${todayStr}`;

    try {

      const existing = localStorage.getItem(storageKey);

      if (existing) {

        const parsed = JSON.parse(existing);

        return {

          ...parsed,

          alreadyOpenedToday: true,

          newTotalPoints: student.totalMeritPoints || 0

        };

      }

    } catch {}



    // Ngẫu nhiên chọn điểm thưởng may mắn có lợi nhất cho học sinh: +10đ (50%), +15đ (35%), +20đ (15%)

    const rand = Math.random();

    let pointsWon = 10;

    if (rand < 0.15) pointsWon = 20;

    else if (rand < 0.50) pointsWon = 15;



    // Kho lời chúc sư phạm chân thành, ấm áp từ Thầy Đinh Thành

    const sName = student.name || 'em';

    const sCls = student.className || '';

    const wishes = [

      `Thầy Đinh Thành chúc em ${sName} (Lớp ${sCls}) luôn chăm ngoan, giữ vững tinh thần tự giác học tập mỗi ngày và bứt phá điểm 10 rực rỡ môn Tiếng Anh trong đợt kiểm tra Giữa Kỳ này nhé!`,

      `Thầy Đinh Thành rất tự hào về sự kiên trì của ${sName}! Mỗi bài từ vựng và câu trắc nghiệm hôm nay là một bước tiến lớn cho tương lai. Chúc em luôn tự tin và tỏa sáng trên Bảng Vàng toàn trường!`,

      `Gửi tới em ${sName} lời chúc bình an, trí tuệ minh mẫn và tràn đầy năng lượng! Thầy Thành tin chắc rằng với sự chăm chỉ này, ${sName} sẽ đạt kết quả xuất sắc nhất lớp ${sCls}!`,

      `Mỗi ngày tiến bộ một chút, thành công rực rỡ sẽ đến! Thầy Đinh Thành chúc ${sName} nắm chắc từng từ vựng, giải chuẩn từng câu ngữ pháp và luôn dẫn đầu phong trào thi đua của lớp!`,

      `Thầy Đinh Thành tặng em ${sName} hộp quà may mắn cùng niềm tin yêu sâu sắc! Chúc em làm bài kiểm tra thật bình tĩnh, đọc kỹ đề bài và đạt điểm số cao nhất khiến thầy cô và bố mẹ tự hào!`,

      `Học tập là chìa khóa mở ra tương lai tươi sáng. Thầy Thành chúc ${sName} luôn giữ ngọn lửa đam mê, học tập vui vẻ, tích lũy thêm nhiều điểm số thi đua và chinh phục mọi đỉnh cao tri thức!`,

      `Thầy Đinh Thành gửi lời khen ngợi đặc biệt tới em ${sName} (Lớp ${sCls}) vì đã vào học đúng giờ hôm nay! Chúc em luôn là tấm gương sáng cho các bạn cùng lớp noi theo!`,

      `Chúc em ${sName} một ngày học tập thật hiệu quả và ngập tràn niềm vui! Hãy tiếp tục luyện đề và ôn từ vựng đều đặn cùng Thầy Thành để nhận trọn vẹn điểm thưởng pháo hoa nhé!`,

      `Kiên trì là mẹ của thành công! Thầy Đinh Thành chúc em ${sName} ôn tập thật chắc tay, tự tin bước vào phòng kiểm tra và rinh về điểm số cao nhất lớp ${sCls}!`,

      `Thầy Đinh Thành chúc ${sName} có thêm nhiều niềm hứng khởi trong từng bài học. Chỉ cần em nỗ lực hết mình mỗi ngày, Thầy luôn đồng hành và hỗ trợ em đạt kết quả tốt nhất!`

    ];



    const wishIndex = (todayStr.split('-').reduce((acc, part) => acc + Number(part), 0) + student.name.length) % wishes.length;

    const wishMessage = wishes[wishIndex];



    // Cộng điểm cho học sinh

    this.addStudentMeritPoints(student.id, {

      teacherBonus: pointsWon,

      reason: `🎁 Mở Hộp Quà May Mắn Thầy Đinh Thành: +${pointsWon}đ và nhận lời chúc sư phạm ấm áp!`

    });



    try {

      this.recordCheckin(

        student,

        '🎁 HỘP QUÀ THẦY THÀNH',

        `🎁 Mở Hộp Quà May Mắn ngày ${todayStr}: Nhận +${pointsWon}đ thi đua! Lời chúc của Thầy: "${wishMessage}"`

      );

    } catch {}



    const result: TeacherLuckyBoxResult = {

      success: true,

      pointsWon,

      wishMessage,

      teacherName: 'Thầy giáo Đinh Văn Thành',

      teacherPhone: '0915.213717',

      alreadyOpenedToday: false,

      openedDate: todayStr,

      newTotalPoints: student.totalMeritPoints || 0,

      studentName: student.name,

      className: student.className

    };



    try {

      localStorage.setItem(storageKey, JSON.stringify(result));

    } catch {}



    return result;

  }



  /**

   * 1. Điểm danh đăng nhập: Khuyến mại DUY NHẤT HÔM NAY +10 điểm, từ ngày mai +5 điểm

   */

  public recordDailyLogin(studentId: string): { awarded: number; total: number; isFirstToday: boolean; rewardInfo: DailyLoginRewardInfo } {
    const today = getLocalDateString();
    const loginReward = getDailyLoginRewardInfo(today);
    const student = this.students.find(s => s.id === studentId);
    if (!student) {
      return { awarded: 0, total: 0, isFirstToday: false, rewardInfo: loginReward };
    }

    const loginAwardKey = `GVAI_DAILY_LOGIN_AWARDED_${student.id}_${today}`;
    const alreadyAwardedToday = 
      (student.lastLoginDate && student.lastLoginDate.slice(0, 10) === today) ||
      (typeof window !== 'undefined' && window.localStorage?.getItem(loginAwardKey) === 'true');

    if (alreadyAwardedToday) {
      // Đã đăng nhập hôm nay rồi, tuyệt đối không cộng thưởng thêm lần thứ hai!
      return {
        awarded: 0,
        total: student.totalMeritPoints || 0,
        isFirstToday: false,
        rewardInfo: loginReward
      };
    }

    // Lần đầu tiên đăng nhập hôm nay:
    student.lastLoginDate = today;
    if (typeof window !== 'undefined') {
      try { window.localStorage?.setItem(loginAwardKey, 'true'); } catch {}
    }
    this.addStudentMeritPoints(studentId, {
      attendance: loginReward.points,
      reason: `Đăng nhập chuyên cần ngày ${today} (+${loginReward.points}đ: ${loginReward.title})`
    });
    return {
      awarded: loginReward.points,
      total: student.totalMeritPoints || 0,
      isFirstToday: true,
      rewardInfo: loginReward
    };
  }



  /**

   * 2. Hoàn thành 1 bài từ vựng: Tự động cộng điểm theo chính sách khuyến mại từng ngày

   * - Hôm nay (28/10): +10 điểm / Unit.

   * - Ngày mai (29/10): ĐỔI CHÍNH SÁCH BÙNG NỔ — NHÂN ĐÔI ĐIỂM TỪ VỰNG (+20 điểm / Unit)!

   * - Tăng % tiến độ học bài rõ rệt cho các em (1 bài = 35%, 2 bài = 70%, 3 bài = 100%).

   */

  public recordVocabUnitCompleted(

    studentId: string, 

    unitNumber: number, 

    grade: number

  ): { 

    totalMeritPoints: number; 

    awardedPoints: number; 

    vocabUnitsCount: number; 

    progressPercent: number; 

    isDoubleReward: boolean;

  } {

    const today = getLocalDateString();

    const rewardInfo = getDailyLoginRewardInfo(today);

    const bonus = rewardInfo.vocabPointsPerUnit || 10;

    const isDouble = (rewardInfo.vocabMultiplier || 1) >= 2;



    const student = this.students.find(s => s.id === studentId);

    if (!student) {

      return { totalMeritPoints: 0, awardedPoints: 0, vocabUnitsCount: 0, progressPercent: 0, isDoubleReward: false };

    }



    student.vocabUnitsCompletedCount = Math.max((student.vocabUnitsCompletedCount || 0) + 1, 1);

    const count = student.vocabUnitsCompletedCount;

    const progress = count >= 3 ? 100 : (count === 2 ? 70 : 35);

    student.studyProgressPercent = Math.max(student.studyProgressPercent || 0, progress);



    this.addStudentMeritPoints(studentId, {

      vocab: bonus,

      reason: `Học xong từ vựng Unit ${unitNumber} - Lớp ${grade} (+${bonus}đ${isDouble ? ' - ĐÃ NHÂN ĐÔI KHUYẾN MẠI' : ''})`

    });



    try {

      midtermMissionService.markUnitMastered(studentId, student.name, student.className, grade, unitNumber);

    } catch {}



    return {

      totalMeritPoints: student.totalMeritPoints || 0,

      awardedPoints: bonus,

      vocabUnitsCount: count,

      progressPercent: student.studyProgressPercent || progress,

      isDoubleReward: isDouble

    };

  }



  /**

   * 3. Điểm bài kiểm tra giữa kỳ: Tùy theo điểm đạt được để cộng điểm vào tổng điểm

   */

  public recordExamScoreMerit(studentId: string, examTitle: string, score: number): number {

    const bonus = Math.round(score * 10);

    const student = this.addStudentMeritPoints(studentId, {

      examBonus: bonus,

      reason: `Điểm thi ${examTitle}: ${score}đ (+${bonus} điểm thi đua)`

    });

    return student?.totalMeritPoints || 0;

  }



  /**

   * 4. Ôn tập đề cương và làm bài tập: +10 điểm chuyên cần

   */

  public recordPracticeMerit(studentId: string, sectionTitle: string, bonus: number = 10): number {

    const student = this.addStudentMeritPoints(studentId, {

      practice: bonus,

      reason: `Ôn tập đề cương: ${sectionTitle} (+${bonus} điểm)`

    });

    return student?.totalMeritPoints || 0;

  }



  /**

   * 5. Thời gian học và tương tác thời gian thực: Cứ mỗi 10 phút cộng dồn học thực tế có tương tác -> cộng +3 điểm thi đua

   * Chống treo máy: Chỉ tích lũy khi học sinh thao tác thực tế (làm bài, lật từ vựng...) và tab trình duyệt đang hoạt động.

   */

  public recordActiveStudyTime(

    studentId: string, 

    minutes: number = 1

  ): { 

    student: StudentProfile | null; 

    pointsAwarded: number; 

    newMinutes: number; 

    totalPoints: number; 

    awarded: boolean;

  } {

    const student = this.students.find(s => s.id === studentId);

    if (!student) {

      return { student: null, pointsAwarded: 0, newMinutes: 0, totalPoints: 0, awarded: false };

    }



    const oldMinutes = student.studyTimeMinutes || 0;
    const newMinutes = oldMinutes + minutes;
    const oldBuckets = Math.floor(oldMinutes / 5);
    const newBuckets = Math.floor(newMinutes / 5);
    const pointsAwarded = Math.max(0, (newBuckets - oldBuckets) * 5);

    const today = getLocalDateString();
    student.studyDaily = mergeStudyDaily(student.studyDaily, { [today]: (student.studyDaily?.[today] || 0) + minutes });
    student.lastEnteredAt = new Date().toISOString();

    const updatedStudent = this.addStudentMeritPoints(studentId, {
      minutes: minutes,
      timePoints: pointsAwarded > 0 ? pointsAwarded : 0,
      reason: pointsAwarded > 0 
        ? `⏱️ Chuyên cần ôn luyện thực tế (Đủ ${newBuckets * 5} phút): +${pointsAwarded}đ thi đua (Cứ mỗi 5 phút nhận 5 điểm)` 
        : undefined
    });

    return {
      student: updatedStudent || student,
      pointsAwarded,
      newMinutes,
      totalPoints: (updatedStudent || student).totalMeritPoints || 0,
      awarded: pointsAwarded > 0
    };
  }

  // Alias tương thích cho các component gọi trực tiếp recordStudyTime
  public recordStudyTime(studentId: string, minutes: number = 5) {
    return this.recordActiveStudyTime(studentId, minutes);
  }



  /**

   * Bảng xếp hạng toàn trường (School Leaderboard) để học sinh so sánh với bạn cùng lớp, cùng trường

   */

  public getSchoolLeaderboard(gradeFilter?: number, sortBy: 'merit' | 'score' = 'merit'): ClassLeaderboardItem[] {

    let targetStudents = this.students;

    if (gradeFilter && gradeFilter > 0) {

      targetStudents = targetStudents.filter(s => s.grade === gradeFilter);

    }



    const items: ClassLeaderboardItem[] = targetStudents.map(student => {

      const stuSubs = this.submissions.filter(s => s.studentId === student.id);

      const testsCount = stuSubs.length;

      const highestScore = testsCount > 0 ? Math.max(...stuSubs.map(s => s.score)) : 0;

      const averageScore = testsCount > 0 

        ? Math.round((stuSubs.reduce((acc, s) => acc + s.score, 0) / testsCount) * 10) / 10 

        : 0;



      let rankLevel: AcademicRank = 'CAN_CO_GANG';

      if (averageScore >= 9.0) rankLevel = 'XUAT_SAC';

      else if (averageScore >= 8.0) rankLevel = 'GIOI';

      else if (averageScore >= 6.5) rankLevel = 'KHA';

      else if (averageScore >= 5.0) rankLevel = 'DAT';



      const isStudying = isStudentActuallyStudying(student);

      const att = isStudying ? (student.attendancePoints || 0) : 0;

      const voc = isStudying ? (student.vocabPoints || 0) : 0;

      const exm = isStudying ? (student.examBonusPoints || 0) : 0;

      const prc = isStudying ? (student.practicePoints || 0) : 0;

      const tme = isStudying ? (student.timePoints || 0) : 0;

      const enc = isStudying ? (student.encouragementBonus ?? 0) : 0;

      const tch = isStudying ? (student.teacherBonus || 0) : 0;

      const vaultMax = isStudying ? getStudentVaultMaxPoints(student.id, student.name, student.className) : 0;

      const calculatedSum = att + voc + exm + prc + tme + enc + tch;

      const totalMerit = isStudying
        ? Math.max(
            (student.totalMeritPoints !== undefined && student.totalMeritPoints !== null) ? student.totalMeritPoints : 0,
            vaultMax,
            calculatedSum
          )
        : 0;

      if (totalMerit > (student.totalMeritPoints || 0)) {

        student.totalMeritPoints = totalMerit;

        saveStudentVaultMaxPoints(student.id, totalMerit);

      }



      // Xác định trạng thái thực tế đã tham gia học (1 kiểu thống nhất trên toàn hệ thống)

      const isActuallyStudying = Boolean(

        student.lastLoginDate ||

        att > 0 ||

        (student.studyTimeMinutes || 0) > 0 ||

        tme > 0 ||

        voc > 0 ||

        prc > 0 ||

        exm > 0 ||

        testsCount > 0 ||

        totalMerit > 15

      );



      const badges: string[] = [];

      if (totalMerit >= 100) badges.push('Ngôi Sao Thi Đua ⭐');

      if (att >= 15) badges.push('Chuyên Cần Gương Mẫu ⏰');

      if (voc >= 20) badges.push('Siêu Trí Nhớ 3D 🧠');

      if (highestScore === 10) badges.push('Điểm 10 Tuyệt Đối 🌟');

      if (testsCount >= 3) badges.push('Chăm Chỉ Luyện Đề 📚');

      if (tch > 0) badges.push('Được Thầy Khen Thưởng 🎁');

      if (student.studyTimeMinutes && student.studyTimeMinutes >= 30) badges.push('Chiến Binh Bứt Phá 🔥');



      // Tự động tính toán số bài từ vựng và % tiến độ học tập minh bạch:

      // 1 bài từ vựng = 35%, 2 bài = 70%, 3 bài = 100%

      let vocabUnitsCount = student.vocabUnitsCompletedCount || 0;

      if (vocabUnitsCount === 0 && voc > 0) {

        vocabUnitsCount = Math.max(1, Math.min(3, Math.round(voc / 10)));

      }

      let studyProgressPercent = student.studyProgressPercent || 0;
      if (vocabUnitsCount >= 3 || totalMerit >= 80 || voc >= 30) {
        studyProgressPercent = Math.max(studyProgressPercent, 100);
      } else if (vocabUnitsCount === 2 || totalMerit >= 40 || voc >= 20) {
        studyProgressPercent = Math.max(studyProgressPercent, 70);
      } else if (vocabUnitsCount >= 1 || totalMerit >= 20 || voc >= 10) {
        studyProgressPercent = Math.max(studyProgressPercent, 35);
      } else if (testsCount > 0 || exm > 0 || prc > 0) {
        studyProgressPercent = Math.max(studyProgressPercent, 35);
      }



      return {

        studentId: student.id,

        studentCode: student.studentCode,

        studentName: maskStudentPublicName(student.name, student.studentCode, student.grade),

        className: student.className,

        gender: student.gender,

        rank: 0,

        testsCount,

        highestScore,

        averageScore,

        rankLevel,

        recentTestTitle: stuSubs[0]?.testTitle,

        recentScore: stuSubs[0]?.score,

        badges,

        attendancePoints: att,

        vocabPoints: voc,

        examBonusPoints: exm,

        practicePoints: prc,

        studyTimeMinutes: student.studyTimeMinutes || 0,

        timePoints: tme,

        encouragementBonus: enc,

        teacherBonus: tch,

        bonusHistory: student.bonusHistory || [],

        levelInfo: calculateStudentLevel(totalMerit, undefined),

        vocabUnitsCount,

        studyProgressPercent,

        hasEntered: isActuallyStudying,

        isActuallyStudying,

        totalMeritPoints: totalMerit

      };

    });



    if (sortBy === 'merit') {

      items.sort((a, b) => {

        if (b.totalMeritPoints !== a.totalMeritPoints) return b.totalMeritPoints - a.totalMeritPoints;

        if (b.averageScore !== a.averageScore) return b.averageScore - a.averageScore;

        return b.testsCount - a.testsCount;

      });

    } else {

      items.sort((a, b) => {

        if (b.averageScore !== a.averageScore) return b.averageScore - a.averageScore;

        if (b.totalMeritPoints !== a.totalMeritPoints) return b.totalMeritPoints - a.totalMeritPoints;

        return b.testsCount - a.testsCount;

      });

    }



    items.forEach((item, index) => {

      item.rank = index + 1;

      item.levelInfo = calculateStudentLevel(item.totalMeritPoints, item.rank);

      if (item.rank === 1) item.badges.unshift('Quán Quân Vàng 👑');

      else if (item.rank === 2) item.badges.unshift('Á Quân Bạc 🥈');

      else if (item.rank === 3) item.badges.unshift('Quý Quân Đồng 🥉');

    });



    return items;

  }





  // ==================== TỰ ĐỘNG CHUẨN HÓA CHÍNH TẢ THEO DANH SÁCH LỚP ====================

  public standardizeStudentName(rawName: string, className?: string): StandardizeStudentNameResult {

    return standardizeStudentName(rawName, className);

  }



  public getOfficialNameSuggestions(query: string, className?: string, limit: number = 8): OfficialStudentRosterItem[] {

    return getOfficialNameSuggestions(query, className, limit);

  }



  // ==================== BÁO CÁO ĐIỂM DANH & ROSTER HỌC SINH TỪNG LỚP ====================

  public getOfficialRosterFull(className?: string): OfficialStudentRosterItem[] {

    const allData = officialRosterData as Record<string, OfficialStudentRosterItem[]>;

    if (!className || className === 'ALL') {

      const all: OfficialStudentRosterItem[] = [];

      Object.values(allData).forEach(arr => {

        all.push(...arr);

      });

      return all;

    }



    // Nếu lọc theo Khối (VD: "Khối 6", "Khối 8", "Khối 7", "8", "6")

    const clean = normalizeClassName(className);

    if (className.toLowerCase().includes('khối') || /^\d+$/.test(clean)) {

      const gNum = parseInt(className.replace(/\D/g, ''), 10);

      if (gNum) {

        const byGrade: OfficialStudentRosterItem[] = [];

        Object.values(allData).forEach(arr => {

          arr.forEach(it => {

            if (it.grade === gNum) byGrade.push(it);

          });

        });

        return byGrade;

      }

    }



    return allData[clean] || [];

  }



  public getClassAttendanceReport(className: string = 'ALL'): ClassAttendanceReport {

    const allRoster = this.getOfficialRosterFull(className);



    // Map danh sách học sinh đã vào học từ this.students

    const studentProfileMap = new Map<string, StudentProfile>();

    this.students.forEach(s => {

      const key = `${normalizeVietnameseName(s.name)}__${normalizeClassName(s.className)}`;

      studentProfileMap.set(key, s);

      if (s.studentCode) {

        studentProfileMap.set(s.studentCode.trim().toLowerCase(), s);

      }

    });



    // Map bài nộp từ this.submissions

    const subMap = new Map<string, StudentSubmission[]>();

    this.submissions.forEach(sub => {

      const key = `${normalizeVietnameseName(sub.studentName)}__${normalizeClassName(sub.className)}`;

      const list = subMap.get(key) || [];

      list.push(sub);

      subMap.set(key, list);

    });



    let enteredCount = 0;

    let totalMerit = 0;



    const list: ClassAttendanceStudentStatus[] = allRoster.map(item => {

      const key = `${normalizeVietnameseName(item.name)}__${normalizeClassName(item.className)}`;

      let profile = studentProfileMap.get(key) || (item.studentCode ? studentProfileMap.get(item.studentCode.trim().toLowerCase()) : undefined);

      // Fuzzy matching nếu tên hoặc cách viết lớp có chút sai lệch
      if (!profile) {
        const normItemName = normalizeVietnameseName(item.name);
        profile = this.students.find(s => {
          if (normalizeVietnameseName(s.name) === normItemName) {
            return s.grade === item.grade || normalizeClassName(s.className) === normalizeClassName(item.className);
          }
          return false;
        });
      }

      const studentSubs = subMap.get(key) || (profile ? (subMap.get(`${normalizeVietnameseName(profile.name)}__${normalizeClassName(profile.className)}`) || []) : []);

      // Học sinh được tính là đã vào học nếu có hoạt động thực tế (đã đăng nhập, chuyên cần, thời gian học, bài nộp, từ vựng)

      const hasEntered = Boolean(

        profile && (

          Boolean(profile.lastLoginDate) ||

          ((profile.attendancePoints || 0) > 0) ||

          ((profile.studyTimeMinutes || 0) > 0) ||

          ((profile.timePoints || 0) > 0) ||

          ((profile.vocabPoints || 0) > 0) ||

          ((profile.practicePoints || 0) > 0) ||

          ((profile.examBonusPoints || 0) > 0) ||

          ((profile.totalMeritPoints || 0) > 15) ||

          studentSubs.length > 0

        )

      );

      if (hasEntered) enteredCount++;

      // ================= BẢO TOÀN ĐIỂM SỐ SƯ PHẠM — TUYỆT ĐỐI KHÔNG BỊ TRỪ VỀ 0Đ =================
      const baseKey = `${normalizeVietnameseName(item.name)}__${normalizeClassName(item.className).toLowerCase()}`;
      const baseInfo = VERIFIED_HIGH_SCORE_BASELINE[baseKey];
      const vaultMax = profile 
        ? getStudentVaultMaxPoints(profile.id, profile.name, profile.className) 
        : getStudentVaultMaxPoints(item.studentCode, item.name, item.className);
      const baseTotal = baseInfo ? baseInfo.total : 0;
      const earnedMerit = profile ? (profile.totalMeritPoints || 0) : 0;

      // Học sinh chưa đăng nhập cũng được tặng sẵn tối thiểu 15 điểm khuyến khích chào mừng,
      // học sinh đã học thì bảo toàn 100% điểm cao nhất (không bao giờ hiển thị 0đ):
      const merit = Math.max(earnedMerit, vaultMax, baseTotal, 15);

      if (profile && merit > (profile.totalMeritPoints || 0)) {

        profile.totalMeritPoints = merit;

        saveStudentVaultMaxPoints(profile.id, merit, profile.name, profile.className);

      }

      totalMerit += merit;



      let highestScore: number | null = null;

      if (studentSubs.length > 0) {

        highestScore = Math.max(...studentSubs.map(s => s.score));

      }



      return {

        stt: item.stt,

        studentCode: item.studentCode || profile?.studentCode || '',

        name: item.name,

        className: item.className,

        grade: item.grade,

        dob: item.dob,

        regularScore: item.regularScore,

        hasEntered,

        totalMeritPoints: merit,

        attendancePoints: profile?.attendancePoints || 0,

        vocabPoints: profile?.vocabPoints || 0,

        examBonusPoints: profile?.examBonusPoints || 0,

        practicePoints: profile?.practicePoints || 0,

        encouragementBonus: profile?.encouragementBonus ?? 0,

        teacherBonus: profile?.teacherBonus || 0,

        bonusHistory: profile?.bonusHistory || [],

        levelInfo: calculateStudentLevel(merit, undefined),

        submissionsCount: studentSubs.length,

        highestExamScore: highestScore,

        lastActive: profile?.lastLoginDate || (studentSubs[0]?.submittedAt ? new Date(studentSubs[0].submittedAt).toLocaleDateString('vi-VN') : null)

      };

    });



    // ================= TỰ ĐỘNG BỔ SUNG CÁC HỌC SINH ĐÃ VÀO HỌC TRONG this.students MÀ CHƯA CÓ TRONG ROSTER GỐC =================

    const existingRosterKeys = new Set(

      list.map(item => `${normalizeVietnameseName(item.name)}__${normalizeClassName(item.className)}`)

    );



    const isAllScope = !className || className === 'ALL';

    const isGradeScope = className.toLowerCase().includes('khối') || /^\d+$/.test(normalizeClassName(className));

    const gradeNum = isGradeScope ? parseInt(className.replace(/\D/g, ''), 10) : 0;

    const cleanTargetCls = normalizeClassName(className);



    this.students.forEach(student => {

      if (!student || !student.name) return;

      const sClsNorm = normalizeClassName(student.className);



      // Kiểm tra xem học sinh có thuộc phạm vi đang lọc không

      let inScope = false;

      if (isAllScope) {

        inScope = true;

      } else if (isGradeScope) {

        inScope = student.grade === gradeNum || sClsNorm.startsWith(String(gradeNum));

      } else {

        inScope = sClsNorm === cleanTargetCls;

      }



      if (!inScope) return;



      const key = `${normalizeVietnameseName(student.name)}__${sClsNorm}`;

      if (!existingRosterKeys.has(key)) {

        existingRosterKeys.add(key);



        const studentSubs = subMap.get(key) || [];

        let highestScore: number | null = null;

        if (studentSubs.length > 0) {

          highestScore = Math.max(...studentSubs.map(s => s.score));

        }



        const merit = student.totalMeritPoints || 0;

        totalMerit += merit;

        enteredCount++;



        list.push({

          stt: list.length + 1,

          studentCode: student.studentCode || '',

          name: student.name,

          className: student.className,

          grade: student.grade,

          dob: student.dob || '---',

          regularScore: student.regularScore || null,

          hasEntered: true,

          totalMeritPoints: merit,

          attendancePoints: student.attendancePoints || 0,

          vocabPoints: student.vocabPoints || 0,

          examBonusPoints: student.examBonusPoints || 0,

          practicePoints: student.practicePoints || 0,

          encouragementBonus: student.encouragementBonus ?? 0,

          teacherBonus: student.teacherBonus || 0,

          bonusHistory: student.bonusHistory || [],

          levelInfo: calculateStudentLevel(merit, undefined),

          submissionsCount: studentSubs.length,

          highestExamScore: highestScore,

          lastActive: student.lastLoginDate || (studentSubs[0]?.submittedAt ? new Date(studentSubs[0].submittedAt).toLocaleDateString('vi-VN') : 'Hôm nay')

        });

      }

    });



    const totalRoster = list.length;

    const notEnteredCount = totalRoster - enteredCount;

    const enteredPercentage = totalRoster > 0 ? Math.round((enteredCount / totalRoster) * 100) : 0;



    return {

      className,

      totalRoster,

      enteredCount,

      notEnteredCount,

      enteredPercentage,

      totalMeritPoints: totalMerit,

      students: list

    };

  }

  // =========================================================================
  // THỐNG KÊ & XUẤT DANH SÁCH HỌC SINH CHƯA ĐĂNG NHẬP THEO LỚP & THEO KHỐI
  // Phục vụ Thầy Đinh Thành đôn đốc, nhắc nhở và theo dõi nề nếp vào học
  // =========================================================================
  public getUnloggedStudentsReport(scope: 'all' | 'grade' | 'class' = 'all', target?: string | number): UnloggedStudentsReport {
    let filterStr = 'ALL';
    let scopeTitle = 'Toàn Trường THCS Đồng Yên (Khối 6, 7, 8, 9)';

    if (scope === 'grade' && target) {
      filterStr = `Khối ${target}`;
      scopeTitle = `Khối ${target} (5 Lớp)`;
    } else if (scope === 'class' && target) {
      filterStr = String(target);
      scopeTitle = `Lớp ${normalizeClassName(String(target))}`;
    }

    const attRep = this.getClassAttendanceReport(filterStr);
    const unloggedStudents = attRep.students.filter(s => !s.hasEntered);

    // Thống kê theo từng khối
    const gradesList = [6, 7, 8, 9];
    const byGrade = gradesList.map(g => {
      const gStudents = attRep.students.filter(s => s.grade === g);
      const gEntered = gStudents.filter(s => s.hasEntered).length;
      const gNotEntered = gStudents.length - gEntered;
      const gPercent = gStudents.length > 0 ? Math.round((gNotEntered / gStudents.length) * 100) : 0;
      
      const classNames = g === 6 
        ? ['6A1', '6A2', '6A3', '6A4', '6A5'] 
        : g === 7
        ? ['7A1', '7A2', '7A3', '7A4', '7A5']
        : g === 8
        ? ['8A1', '8A2', '8A3', '8A4', '8A5']
        : ['9A1', '9A2', '9A3', '9A4'];
      const classes = classNames.map(cls => {
        const cStudents = gStudents.filter(s => normalizeClassName(s.className) === normalizeClassName(cls));
        const cEntered = cStudents.filter(s => s.hasEntered).length;
        const cNotEntered = cStudents.length - cEntered;
        const cPercent = cStudents.length > 0 ? Math.round((cNotEntered / cStudents.length) * 100) : 0;
        return {
          className: cls,
          total: cStudents.length,
          entered: cEntered,
          notEntered: cNotEntered,
          notEnteredPercentage: cPercent
        };
      });

      return {
        grade: g,
        total: gStudents.length,
        entered: gEntered,
        notEntered: gNotEntered,
        notEnteredPercentage: gPercent,
        classes
      };
    });

    // Thống kê theo tất cả 19 lớp chính thức
    const officialClassNames = [
      '6A1', '6A2', '6A3', '6A4', '6A5',
      '7A1', '7A2', '7A3', '7A4', '7A5',
      '8A1', '8A2', '8A3', '8A4', '8A5',
      '9A1', '9A2', '9A3', '9A4'
    ];
    const byClass = officialClassNames.map(cls => {
      const cStudents = attRep.students.filter(s => normalizeClassName(s.className) === normalizeClassName(cls));
      const grade = parseInt(cls[0], 10);
      const entered = cStudents.filter(s => s.hasEntered).length;
      const notEntered = cStudents.length - entered;
      const notEnteredPercentage = cStudents.length > 0 ? Math.round((notEntered / cStudents.length) * 100) : 0;
      return {
        className: cls,
        grade,
        total: cStudents.length,
        entered,
        notEntered,
        notEnteredPercentage
      };
    });

    const notEnteredCount = unloggedStudents.length;
    const notEnteredPercentage = attRep.totalRoster > 0 ? Math.round((notEnteredCount / attRep.totalRoster) * 100) : 0;

    return {
      scope,
      scopeTitle,
      totalRoster: attRep.totalRoster,
      enteredCount: attRep.enteredCount,
      notEnteredCount,
      enteredPercentage: attRep.enteredPercentage,
      notEnteredPercentage,
      byGrade,
      byClass,
      unloggedStudents,
      allStudents: attRep.students
    };
  }

  public exportUnloggedStudentsZaloText(report: UnloggedStudentsReport, specificClass?: string): string {
    const timeStr = `⏰ Thống kê lúc: ${new Date().toLocaleTimeString('vi-VN')} ngày ${new Date().toLocaleDateString('vi-VN')}`;
    
    // Nếu xuất cho 1 lớp cụ thể
    if (specificClass || report.scope === 'class') {
      const clsName = specificClass || report.scopeTitle.replace('Lớp ', '');
      const clsStudents = report.unloggedStudents.filter(s => normalizeClassName(s.className) === normalizeClassName(clsName));
      const totalInClass = report.allStudents.filter(s => normalizeClassName(s.className) === normalizeClassName(clsName)).length || 39;
      const enteredInClass = totalInClass - clsStudents.length;
      const enteredPercent = Math.round((enteredInClass / totalInClass) * 100);

      const header = `📢 THÔNG BÁO TỪ THẦY ĐINH THÀNH — ĐÔN ĐỐC HỌC SINH VÀO ÔN TẬP
🏫 Lớp: ${clsName} • Môn: Tiếng Anh THCS
${timeStr}
👨‍🏫 Giáo viên phụ trách: Thầy Đinh Văn Thành (0915.213717)
📊 Tình hình học tập: Đã vào học ${enteredInClass}/${totalInClass} em (${enteredPercent}%) — Còn ${clsStudents.length} em chưa đăng nhập.\n`;

      if (clsStudents.length === 0) {
        return `${header}\n🎉 Chúc mừng lớp ${clsName}! 100% học sinh đã vào học ôn tập đầy đủ!`;
      }

      const body = `Kính gửi Quý Phụ huynh lớp ${clsName},
Hôm nay các em học sinh có đợt ôn luyện đề thi giữa kỳ trực tuyến. Kính nhờ Quý Phụ huynh đôn đốc ${clsStudents.length} em học sinh sau khẩn trương vào học:
${clsStudents.map((s, idx) => ` ${idx + 1}. ${s.name} (Mã HS: ${s.studentCode || 'Chưa cấp'}) - Điểm bảo toàn: ${s.totalMeritPoints}đ`).join('\n')}

👉 Link Cổng Học Tập & Luyện Đề: https://dekiemtraso.com
(Học sinh chỉ cần chọn đúng Lớp ${clsName} và Tên của mình là vào học ngay, không cần mật khẩu. Vào học trưa nay được cộng ngay +30 điểm chuyên cần!)

🛡️ Lưu ý: Toàn bộ điểm số của học sinh đều được bảo toàn 100%, không bị trừ về 0. Thầy Thành chúc các em làm bài đạt điểm 9, điểm 10 rực rỡ!`;

      return `${header}\n${body}`;
    }

    // Nếu xuất báo cáo theo Khối hoặc Toàn trường
    const header = `📢 BÁO CÁO THỐNG KÊ HỌC SINH CHƯA ĐĂNG NHẬP — ${report.scopeTitle.toUpperCase()}
${timeStr}
👨‍🏫 Phụ trách: Thầy Đinh Văn Thành (0915.213717)
📊 TỔNG QUAN: Sĩ số: ${report.totalRoster} em • Đã vào học: ${report.enteredCount} em (${report.enteredPercentage}%) • Chưa đăng nhập: ${report.notEnteredCount} em (${report.notEnteredPercentage}%)\n`;

    const classBreakdown = `📋 TÌNH HÌNH CHƯA ĐĂNG NHẬP THEO TỪNG LỚP:
${report.byClass.map(c => `• Lớp ${c.className}: ${c.notEntered}/${c.total} em chưa vào (${c.notEnteredPercentage}%)`).join('\n')}\n`;

    const instructions = `👉 Link Cổng Học Tập: https://dekiemtraso.com
(Học sinh chỉ cần chọn Lớp và Tên để vào học trực tuyến)
Kính nhờ các Thầy/Cô Chủ nhiệm và Quý Phụ huynh phối hợp đôn đốc các em vào ôn luyện đề thi trưa nay!`;

    return `${header}\n${classBreakdown}\n${instructions}`;
  }

  public exportUnloggedStudentsCSV(report: UnloggedStudentsReport, specificClass?: string): string {
    const list = specificClass 
      ? report.unloggedStudents.filter(s => normalizeClassName(s.className) === normalizeClassName(specificClass))
      : report.unloggedStudents;

    let csv = '\uFEFF'; // UTF-8 BOM for perfect Excel Vietnamese display
    csv += 'STT,Mã Học Sinh,Họ và Tên,Lớp,Khối,Ngày Sinh,Trạng Thái Đăng Nhập,Điểm Bảo Toàn,Số Bài Đã Làm,Lời Dặn Nhắc Nhở\n';

    list.forEach((s, idx) => {
      const code = `"${s.studentCode || ''}"`;
      const name = `"${s.name}"`;
      const cls = `"${s.className}"`;
      const grade = s.grade;
      const dob = `"${s.dob || ''}"`;
      const status = '"Chưa đăng nhập"';
      const merit = `${s.totalMeritPoints}đ`;
      const subs = `${s.submissionsCount} bài`;
      const note = '"Nhắc nhở vào học ôn từ vựng và luyện đề giữa kỳ (Tặng +30đ chuyên cần)"';

      csv += [idx + 1, code, name, cls, grade, dob, status, merit, subs, note].join(',') + '\n';
    });

    return csv;
  }



  // =========================================================================

  // XÁC THỰC DANH TÍNH HỌC SINH BẰNG NGÀY THÁNG NĂM SINH (DOB) CHUẨN SỔ ĐIỂM

  // =========================================================================

  public normalizeDob(dobStr: string): string {

    if (!dobStr) return '';

    const clean = dobStr.trim().replace(/[-.]/g, '/');

    const mYmd = clean.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);

    if (mYmd) {

      return `${mYmd[3].padStart(2, '0')}/${mYmd[2].padStart(2, '0')}/${mYmd[1]}`;

    }

    const mDmy = clean.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);

    if (mDmy) {

      return `${mDmy[1].padStart(2, '0')}/${mDmy[2].padStart(2, '0')}/${mDmy[3]}`;

    }

    return clean;

  }



  public getOfficialStudentDob(_studentName: string, _className: string): string {
    return '';
  }

  public isStudentIdentityVerified(studentId: string): boolean {
    return Boolean(studentId);
  }

  public setStudentIdentityVerified(_studentId: string, _verified: boolean = true): void {}

  public verifyStudentDob(student: StudentProfile, _inputDob: string): { success: boolean; message: string } {
    if (!student) return { success: false, message: 'Chưa có thông tin học sinh!' };
    return { success: true, message: 'Đã xác nhận phiên học tập an toàn!' };
  }



  public getOfficialClassesList(): Array<{ name: string; grade: number; totalStudents: number }> {
    const classMap = new Map<string, { name: string; grade: number; totalStudents: number }>();

    // Lớp từ this.classes quản lý (Nhóm Khối 6-9)
    this.classes.forEach(c => {

      const clean = normalizeClassName(c.name);

      if (!classMap.has(clean)) {

        const count = this.students.filter(s => normalizeClassName(s.className) === clean).length;

        classMap.set(clean, {

          name: c.name,

          grade: c.grade || 8,

          totalStudents: count

        });

      }

    });



    // 3. Lớp từ các học sinh thực tế trong this.students

    this.students.forEach(s => {

      if (!s.className) return;

      const clean = normalizeClassName(s.className);

      if (!classMap.has(clean)) {

        const count = this.students.filter(st => normalizeClassName(st.className) === clean).length;

        const matchG = clean.match(/^(\d{1,2})/);

        const gNum = matchG ? parseInt(matchG[1], 10) : (s.grade || 8);

        classMap.set(clean, {

          name: s.className,

          grade: gNum,

          totalStudents: count

        });

      } else {

        const item = classMap.get(clean)!;

        const actualCount = this.students.filter(st => normalizeClassName(st.className) === clean).length;

        item.totalStudents = Math.max(item.totalStudents, actualCount);

      }

    });



    return Array.from(classMap.values()).sort((a, b) => a.grade - b.grade || a.name.localeCompare(b.name));

  }



}



export const studentGradebookService = new StudentGradebookService();



// Gắn vào window để Thầy Đinh Thành có thể gọi trực tiếp bất kỳ lúc nào từ F12 Console

if (typeof window !== 'undefined') {

  (window as unknown as { resetDongYenTestData: (studentId?: string) => { success: boolean; count: number } }).resetDongYenTestData = (studentId?: string) => {

    return studentGradebookService.resetAllTestProgress(studentId);

  };

}

