import { ADMIN_WHITELIST_MACHINES } from './activityTrackingService';

const GITHUB_REPO = 'quangcaodongyen-sketch/GiaoVienAIToanNang3';
const GITHUB_API_URL = `https://api.github.com/repos/${GITHUB_REPO}`;

const getCloudToken = (): string => {
  if (typeof window !== 'undefined') {
    const local = localStorage.getItem('gvai_cloud_sync_token') || localStorage.getItem('gvai_keytong_gh_token');
    if (local && local.trim().length > 10) return local.trim();
  }
  const envToken = (import.meta as any).env?.VITE_CLOUD_TOKEN;
  return envToken ? String(envToken).trim() : '';
};

const getHeaders = (): Record<string, string> => {
  const token = getCloudToken();
  const headers: Record<string, string> = {
    'Accept': 'application/vnd.github.v3+json',
    'Content-Type': 'application/json'
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

export const MAINTENANCE_STORAGE_KEY = 'gvai_web_maintenance_locked';
export const ADMIN_SESSION_STORAGE_KEY = 'gvai_admin_session';
export const ADMIN_SESSION_TEMP_KEY = 'gvai_admin_auth';
const ADMIN_TOKEN_STORAGE_KEY = 'gvai_admin_token_v1';

// SHA-256 chuẩn cho xác thực phía Client (tuyệt đối không lưu mật khẩu Admin dạng chữ rõ)
const ADMIN_USER_SHA256 = '8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918';
// [BẢO MẬT 14/12/2026] Không còn mã băm mật khẩu / token Admin cố định trong mã nguồn.
// Đặt trong Vercel > Settings > Environment Variables (tạo bằng scripts/tao-ma-bam-mat-khau.html):
//   VITE_ADMIN_PASS_SHA256    = mã băm mật khẩu Admin (nhiều mã cách nhau dấu phẩy)
//   VITE_SUBADMIN_PASS_SHA256 = mã băm mật khẩu Phó quản trị
// Token gọi API Admin được tính từ mật khẩu lúc đăng nhập, máy chủ so với ADMIN_API_SECRET.
const VITE_ENV: Record<string, any> = ((import.meta as any).env || {}) as Record<string, any>;
const parseHashList = (v: unknown): string[] =>
  String(v || '')
    .split(',')
    .map(s => s.trim().toLowerCase())
    .filter(s => /^[0-9a-f]{64}$/.test(s));
const ADMIN_PASS_SHA256_SET = new Set(parseHashList(VITE_ENV.VITE_ADMIN_PASS_SHA256));
const SUB_ADMIN_PASS_SHA256_SET = new Set(parseHashList(VITE_ENV.VITE_SUBADMIN_PASS_SHA256));
const deriveAdminApiToken = (pass: string): string => sha256Utf8('gvai-admin-api|' + pass);

function sha256Utf8(input: string): string {
  const bytes = Array.from(new TextEncoder().encode(input));
  const l = bytes.length * 8;
  bytes.push(0x80);
  while ((bytes.length * 8) % 512 !== 448) bytes.push(0);
  const hi = Math.floor(l / 0x100000000);
  for (let i = 3; i >= 0; i--) bytes.push((hi >>> (i * 8)) & 0xff);
  for (let i = 3; i >= 0; i--) bytes.push((l >>> (i * 8)) & 0xff);
  const w = new Array<number>(64);
  let [h0, h1, h2, h3, h4, h5, h6, h7] = [
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ];
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const rotr = (n: number, x: number) => (x >>> n) | (x << (32 - n));
  for (let i = 0; i < bytes.length; i += 64) {
    for (let t = 0; t < 16; t++) {
      w[t] = (bytes[i + t * 4] << 24) | (bytes[i + t * 4 + 1] << 16) | (bytes[i + t * 4 + 2] << 8) | bytes[i + t * 4 + 3];
    }
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(7, w[t - 15]) ^ rotr(18, w[t - 15]) ^ (w[t - 15] >>> 3);
      const s1 = rotr(17, w[t - 2]) ^ rotr(19, w[t - 2]) ^ (w[t - 2] >>> 10);
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = [h0, h1, h2, h3, h4, h5, h6, h7];
    for (let t = 0; t < 64; t++) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[t] + w[t]) | 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + temp1) | 0;
      d = c; c = b; b = a; a = (temp1 + temp2) | 0;
    }
    h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
}

class SystemMaintenanceService {
  /**
   * Kiểm tra nhanh trạng thái Khóa Web từ LocalStorage
   */
  public isMaintenanceLocked(): boolean {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(MAINTENANCE_STORAGE_KEY) === 'true';
  }

  /**
   * Kiểm tra người dùng hiện tại có phải là Admin đang đăng nhập hợp lệ không
   */
  public isSessionAuthenticated(): boolean {
    return this.isAdminSession();
  }

  public isAdminSession(): boolean {
    if (typeof window === 'undefined') return false;
    
    // Kiểm tra session đăng nhập Admin (chỉ chấp nhận phiên đăng nhập hợp lệ trong sessionStorage)
    const isAuthSession = 
      sessionStorage.getItem(ADMIN_SESSION_TEMP_KEY) === 'true' ||
      sessionStorage.getItem('gvai_admin_logged_in') === 'true';

    return isAuthSession;
  }

  /**
   * Xác thực tài khoản Quản trị viên bằng SHA-256 (không lưu mật khẩu chữ rõ)
   */
  public verifyAdminCredentials(username: string, password: string): boolean {
    const cleanUser = (username || '').trim().toLowerCase();
    const cleanPass = (password || '').trim();
    const normPass = cleanPass.toLowerCase();

    const isUserValid = sha256Utf8(cleanUser) === ADMIN_USER_SHA256;
    const matchedPass = ADMIN_PASS_SHA256_SET.has(sha256Utf8(cleanPass))
      ? cleanPass
      : ADMIN_PASS_SHA256_SET.has(sha256Utf8(normPass))
        ? normPass
        : '';
    const isPassValid = Boolean(matchedPass);

    if (isUserValid && isPassValid) {
      this.saveAdminSession(deriveAdminApiToken(matchedPass));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('gvai_admin_auth_changed', { detail: { isAuthenticated: true } }));
      }
      return true;
    }
    return false;
  }

  /**
   * Xác thực mật khẩu Quản trị viên bằng SHA-256
   */
  public verifyAdminPassword(password: string): boolean {
    const clean = (password || '').trim();
    const normalized = clean.toLowerCase();

    const matchedPass = ADMIN_PASS_SHA256_SET.has(sha256Utf8(clean))
      ? clean
      : ADMIN_PASS_SHA256_SET.has(sha256Utf8(normalized))
        ? normalized
        : '';

    if (matchedPass) {
      this.saveAdminSession(deriveAdminApiToken(matchedPass));
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('gvai_admin_auth_changed', { detail: { isAuthenticated: true } }));
      }
      return true;
    }
    return false;
  }

  public verifySubAdminPassword(password: string): boolean {
    const clean = (password || '').trim();
    const normalized = clean.toLowerCase();
    return (
      SUB_ADMIN_PASS_SHA256_SET.has(sha256Utf8(clean)) ||
      SUB_ADMIN_PASS_SHA256_SET.has(sha256Utf8(normalized))
    );
  }

  public getAdminAuthToken(): string {
    if (typeof window === 'undefined') return '';
    try {
      const saved = sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
      if (saved) return saved;
    } catch {}
    return '';
  }

  /**
   * Lưu phiên đăng nhập Admin an toàn vào sessionStorage
   */
  public saveAdminSession(token: string = ''): void {
    try {
      if (typeof window !== 'undefined') {
        sessionStorage.setItem(ADMIN_SESSION_TEMP_KEY, 'true');
        sessionStorage.setItem('gvai_admin_logged_in', 'true');
        // Chỉ ghi token khi có token thật (tính từ mật khẩu); lời gọi không tham số giữ token đã lưu
        if (token) sessionStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
        localStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
      }
    } catch (e) {}
  }

  public logoutAdminSession(): void {
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(ADMIN_SESSION_TEMP_KEY);
      sessionStorage.removeItem('gvai_admin_logged_in');
      sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
      localStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
      localStorage.removeItem('gvai_unlimited_machine');
      window.dispatchEvent(new CustomEvent('gvai_admin_auth_changed', { detail: { isAuthenticated: false } }));
    }
  }

  /**
   * Bật hoặc Tắt chế độ Khóa Web (Bảo trì nâng cấp)
   */
  public async setMaintenanceLock(locked: boolean, note: string = 'Nâng cấp hệ thống'): Promise<boolean> {
    if (typeof window !== 'undefined') {
      localStorage.setItem(MAINTENANCE_STORAGE_KEY, locked ? 'true' : 'false');
      window.dispatchEvent(new CustomEvent('gvai_maintenance_status_changed', { 
        detail: { locked, note, timestamp: new Date().toISOString() } 
      }));
    }

    // Đồng bộ lên Cloud GitHub Issues (nếu có kết nối)
    try {
      await this.syncMaintenanceStatusToCloud(locked, note);
      return true;
    } catch (err) {
      console.warn('Lỗi đồng bộ Cloud trạng thái bảo trì:', err);
      return true; // Vẫn thành công ở mức local
    }
  }

  /**
   * Kiểm tra trạng thái Khóa Web từ Cloud (Toàn cầu)
   */
  public async checkCloudMaintenanceStatus(): Promise<boolean> {
    try {
      const resp = await fetch(`${GITHUB_API_URL}/issues?labels=system:maintenance&state=open&per_page=1`, {
        headers: getHeaders()
      });
      if (resp.ok) {
        const issues = await resp.json();
        const isLockedOnCloud = Array.isArray(issues) && issues.length > 0;
        if (typeof window !== 'undefined') {
          const currentLocal = localStorage.getItem(MAINTENANCE_STORAGE_KEY) === 'true';
          if (currentLocal !== isLockedOnCloud) {
            localStorage.setItem(MAINTENANCE_STORAGE_KEY, isLockedOnCloud ? 'true' : 'false');
            window.dispatchEvent(new CustomEvent('gvai_maintenance_status_changed', { 
              detail: { locked: isLockedOnCloud, fromCloud: true } 
            }));
          }
        }
        return isLockedOnCloud;
      }
    } catch (err) {
      console.warn('Không thể kiểm tra Cloud maintenance status:', err);
    }
    return this.isMaintenanceLocked();
  }

  /**
   * Đồng bộ lên Cloud GitHub
   */
  private async syncMaintenanceStatusToCloud(locked: boolean, note: string): Promise<void> {
    try {
      // 1. Quét tìm issue bảo trì hiện tại
      const listResp = await fetch(`${GITHUB_API_URL}/issues?labels=system:maintenance&state=all&per_page=5`, {
        headers: getHeaders()
      });
      
      let existingOpenIssue: any = null;
      if (listResp.ok) {
        const issues = await listResp.json();
        existingOpenIssue = issues.find((i: any) => i.state === 'open');
      }

      const now = new Date().toLocaleString('vi-VN');

      if (locked) {
        // Cần KHÓA WEB: Tạo hoặc giữ open issue
        if (!existingOpenIssue) {
          await fetch(`${GITHUB_API_URL}/issues`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({
              title: `[HỆ THỐNG] KHÓA BẢO TRÌ NÂNG CẤP WEBSITE - ${now}`,
              body: `### 🔒 CHẾ ĐỘ BẢO TRÌ NÂNG CẤP ĐANG KÍCH HOẠT\n\n- **Thời gian khóa:** ${now}\n- **Lý do / Ghi chú:** ${note}\n- **Người kích hoạt:** Tác giả Đinh Thành, ĐT: 0915.213717 (Admin)\n\nKhi issue này còn MỞ (OPEN), toàn bộ giáo viên vào web sẽ thấy thông báo: "Web đang nâng cấp, vui lòng ghé thăm sau!"`,
              labels: ['system:maintenance', 'status:locked']
            })
          });
        }
      } else {
        // Cần MỞ KHÓA WEB: Đóng tất cả issue bảo trì đang mở
        if (existingOpenIssue) {
          await fetch(`${GITHUB_API_URL}/issues/${existingOpenIssue.number}`, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify({
              state: 'closed',
              state_reason: 'completed'
            })
          });
        }
      }
    } catch (err) {
      console.warn('Lỗi API đồng bộ Cloud bảo trì:', err);
    }
  }
}

export const systemMaintenanceService = new SystemMaintenanceService();
