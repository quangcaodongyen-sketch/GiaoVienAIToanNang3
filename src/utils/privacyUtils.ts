// ============================================================================
// Tiện ích An toàn mạng & Bảo mật thông tin học sinh (Privacy & Safety Guard)
// ============================================================================

const SAFE_ADJECTIVES = [
  'Thông Minh', 'Chăm Chỉ', 'Bản Lĩnh', 'Tỏa Sáng', 'Kiên Trì',
  'Năng Động', 'Sáng Tạo', 'Tự Tin', 'Vượt Khó', 'Xuất Sắc'
];

const SAFE_ANIMALS = [
  'Cú Mèo', 'Sóc Nâu', 'Đại Bàng', 'Ong Vàng', 'Cá Heo',
  'Sư Tử', 'Thỏ Trắng', 'Chim Én', 'Rồng Lửa', 'Hổ Con'
];

export function generateSafeNickname(grade: number = 8): string {
  const adj = SAFE_ADJECTIVES[Math.floor(Math.random() * SAFE_ADJECTIVES.length)];
  const ani = SAFE_ANIMALS[Math.floor(Math.random() * SAFE_ANIMALS.length)];
  const num = Math.floor(100 + Math.random() * 900);
  return `${ani} ${adj} K${grade}-${num}`;
}

export function generateAnonymousStudentCode(grade: number = 8): string {
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `HS${grade}-${rand}`;
}

export function hashStudentPin(pin: string): string {
  const clean = (pin || '').trim();
  if (!clean) return '';
  let h = 2166136261;
  for (let i = 0; i < clean.length; i++) {
    h ^= clean.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 'pin_' + (h >>> 0).toString(16);
}

/**
 * Kiểm tra chuỗi có giống Họ & Tên đầy đủ tiếng Việt không (2-5 từ viết hoa chữ cái đầu,
 * không chứa chữ số hay ký hiệu biệt danh ẩn danh).
 */
export function isLikelyRealFullName(raw?: string): boolean {
  if (!raw) return false;
  const s = raw.trim();
  if (!s) return false;
  if (s.startsWith('Học viên') || s.startsWith('Bạn ẩn danh') || s.startsWith('HS')) return false;
  if (/[0-9#@_\-]/.test(s)) return false;
  const words = s.split(/\s+/).filter(Boolean);
  return words.length >= 2 && words.length <= 5;
}

/**
 * Ẩn/che công khai họ và tên học sinh để đảm bảo An toàn mạng trên web.
 * - Biệt danh tự chọn không chứa họ tên thật (VD: "Sóc Nâu K8-102", "EnglishStar9") được giữ nguyên.
 * - Họ tên thật nhiều từ (VD: "Nguyễn Văn An") được ẩn thành mã học viên ẩn danh (VD: "Học viên K8 ••••142").
 */
export function maskStudentPublicName(
  name?: string,
  studentCode?: string,
  grade?: number,
  isSelfRegisteredAnonymous?: boolean
): string {
  if (isSelfRegisteredAnonymous && name && !isLikelyRealFullName(name)) {
    return name.trim();
  }
  const codeDigits = (studentCode || '').replace(/\D/g, '');
  const suffix = codeDigits
    ? codeDigits.slice(-4)
    : String(Math.abs(hashString(name || 'anon')) % 9000 + 1000);
  const gLabel = grade && [6, 7, 8, 9].includes(grade) ? `K${grade}` : 'THCS';

  if (name && !isLikelyRealFullName(name)) {
    return name.trim();
  }
  return `Học viên ${gLabel} #${suffix}`;
}

function hashString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) | 0;
  }
  return h;
}
