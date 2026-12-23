// ============================================================================
// DỊCH VỤ QUẢN LÝ BẢN QUYỀN & MẬT MÃ SMART LISTENING PRO (CHUYỂN VB THÀNH BÀI NGHE)
// Tác giả Đinh Thành, ĐT: 0915.213717  – ĐT/Zalo: 0915.213717
// Thuật toán: Chữ ký số Ed25519 bất đối xứng + Fallback HMAC SHA-256
// Bảo mật: Tương thích 100% với Tao_Key_Ban_Quyen.py & Client Desktop Smart Listening Pro.exe
// ============================================================================

import { BRAND } from '../config/brand';
import { ed25519Verify } from './ed25519Verify';

// Khóa công khai Ed25519 của Smart Listening Pro
export const TTS_PUBLIC_KEY_B64 = "b3xb/uuEkjxwTxf73QaVNCPpxJ2696PADly6vUFSm6M=";


// Salt bí mật nội bộ
export const STORAGE_TTS_LICENSE = "gvai_smart_listening_license";
export const STORAGE_TTS_TRIALS = "gvai_smart_listening_trials";

export interface SmartListeningVerifyResult {
  isValid: boolean;
  packageType?: '1year' | '2year' | 'lifetime';
  packageName?: string;
  expiryDateStr?: string;
  daysRemaining?: number;
  message: string;
}

/**
 * Chuyển Base64 sang Uint8Array
 */
function base64ToBytes(b64: string): Uint8Array {
  const binaryString = atob(b64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

/**
 * Chuyển Uint8Array sang Base64 URL-safe (không padding)
 */
function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

/**
 * Sinh chữ ký Ed25519 chuẩn PKCS#8 bằng Web Crypto API hoặc Fallback
 */
async function signEd25519(_payloadBytes: Uint8Array): Promise<Uint8Array> {
  // Khoá bí mật KHÔNG được đặt trong mã web. Tạo key bằng Key Tổng trên máy tính.
  throw new Error('Web không còn giữ khoá tạo key. Mời Thầy tạo key bằng Key Tổng trên máy tính (KeyTong_PC).');
}

/**
 * Xác thực chữ ký Ed25519 bằng Web Crypto API
 */
async function verifyEd25519(sigBytes: Uint8Array, payloadBytes: Uint8Array, publicKeyB64: string): Promise<boolean> {
  return ed25519Verify(sigBytes, payloadBytes, base64ToBytes(publicKeyB64));
}

/**
 * Sinh chuỗi SHA-256 HMAC bằng Web Crypto API (Fallback tương thích)
 */

/**
 * Sinh Key Bản Quyền Smart Listening Pro (Chuẩn tương thích hoàn hảo với Desktop App)
 */
export async function generateSmartListeningLicenseKey(
  machineId: string,
  packageType: '1year' | '2year' | 'lifetime' | '1YEAR' | '2YEAR' | 'LIFETIME' = 'lifetime',
  customDays?: number
): Promise<{
  key: string;
  packageName: string;
  expiryDateStr: string;
  expHex: string;
  zaloMessage: string;
}> {
  const cleanMid = machineId.trim().toUpperCase().replace(/\s+/g, '');
  if (!cleanMid) {
    throw new Error('Vui lòng nhập Mã máy tính của giáo viên (MB-XXXX-XXXX)!');
  }

  const nowTs = Math.floor(Date.now() / 1000);
  const pkgNorm = packageType.toUpperCase();

  let prefix = 'LT';
  let expiryTs = 9999999999;
  let packageName = 'Gói VIP Trọn Đời (Khuyên Dùng)';
  let expiryDateStr = 'Vĩnh viễn (Trọn đời)';

  if (pkgNorm === '1YEAR') {
    prefix = 'Y1';
    expiryTs = nowTs + 365 * 86400;
    packageName = 'Gói Bản Quyền 1 Năm';
    const d = new Date(expiryTs * 1000);
    expiryDateStr = `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
  } else if (pkgNorm === '2YEAR') {
    prefix = 'Y2';
    expiryTs = nowTs + 730 * 86400;
    packageName = 'Gói Bản Quyền 2 Năm';
    const d = new Date(expiryTs * 1000);
    expiryDateStr = `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
  } else if (pkgNorm === '3YEAR') {
    prefix = 'Y3';
    expiryTs = nowTs + 1095 * 86400;
    packageName = 'Gói Bản Quyền 3 Năm';
    const d = new Date(expiryTs * 1000);
    expiryDateStr = `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
  } else if (customDays && customDays > 0) {
    prefix = 'CU';
    expiryTs = nowTs + customDays * 86400;
    packageName = `Gói Tùy Chỉnh (${customDays} ngày)`;
    const d = new Date(expiryTs * 1000);
    expiryDateStr = `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
  }

  const expHex = expiryTs.toString(16).toUpperCase();
  const payloadStr = `${cleanMid}|${prefix}|${expiryTs}`;
  const payloadBytes = new TextEncoder().encode(payloadStr);

  // Ký số Ed25519
  const sigBytes = await signEd25519(payloadBytes);
  const sigB64 = bytesToBase64Url(sigBytes);

  const key = `TTS-${prefix}-${expHex}-${sigB64}`;

  const zaloMessage = `KÍNH GỬI QUÝ THẦY/CÔ - MÃ KÍCH HOẠT SMART LISTENING PRO (TẠO BÀI NGHE SGK)
----------------------------------------
• Tác giả Đinh Thành, ĐT: 0915.213717
• Phần mềm: Smart Listening Pro (Tạo bài nghe SGK tiếng Anh)
• Mã máy nhận diện: ${cleanMid}
• Gói bản quyền: ${packageName}
• Hạn sử dụng đến: ${expiryDateStr}
----------------------------------------
🔑 MÃ KÍCH HOẠT CHÍNH THỨC:
${key}
----------------------------------------
👉 HƯỚNG DẪN KÍCH HOẠT:
1. Mở phần mềm Smart Listening Pro trên máy tính (hoặc trên Website).
2. Vào tab "Bản quyền & Kích hoạt", dán mã kích hoạt trên vào ô mã bản quyền.
3. Bấm "Kích Hoạt Pro" để sử dụng vĩnh viễn không giới hạn.

Chúc Quý Thầy/Cô có những tiết học tiếng Anh sôi động và hiệu quả!`;

  return {
    key,
    packageName,
    expiryDateStr,
    expHex,
    zaloMessage
  };
}

/**
 * Xác thực License Key cho Smart Listening Pro
 */
export async function verifySmartListeningLicenseKey(
  keyStr: string,
  machineId: string
): Promise<SmartListeningVerifyResult> {
  const cleanKey = keyStr.trim().replace(/["']/g, '');
  const cleanMid = machineId.trim().toUpperCase().replace(/\s+/g, '');

  if (!cleanKey || !cleanMid) {
    return {
      isValid: false,
      message: 'Vui lòng nhập đầy đủ Mã kích hoạt và Mã máy tính.'
    };
  }

  // Tự động trích xuất chuỗi key nếu người dùng dán cả cụm
  let finalKey = cleanKey;
  if (!finalKey.startsWith('TTS-')) {
    const match = finalKey.match(/TTS-[A-Za-z0-9]+-[A-Fa-f0-9]+-[A-Za-z0-9_-]+/);
    if (match) finalKey = match[0];
  }

  const parts = finalKey.split('-');
  if (parts.length < 4 || parts[0].toUpperCase() !== 'TTS') {
    return {
      isValid: false,
      message: 'Mã kích hoạt không đúng định dạng của Smart Listening Pro (Ví dụ: TTS-Y1-... hoặc TTS-LT-...)!'
    };
  }

  const prefix = parts[1].toUpperCase();
  const expHex = parts[2].toUpperCase();
  const sigStr = parts.slice(3).join('-');

  let expiryTs = 0;
  try {
    expiryTs = parseInt(expHex, 16);
  } catch {
    return {
      isValid: false,
      message: 'Thời hạn bản quyền trong mã kích hoạt không hợp lệ.'
    };
  }

  const nowTs = Math.floor(Date.now() / 1000);
  if (expiryTs < nowTs) {
    return {
      isValid: false,
      message: 'Mã bản quyền này đã hết hạn sử dụng. Quý Thầy/Cô vui lòng liên hệ Thầy Thành (0915.213717) để gia hạn.'
    };
  }

  const payloadStr = `${cleanMid}|${prefix}|${expiryTs}`;
  const payloadBytes = new TextEncoder().encode(payloadStr);

  // Chuẩn hóa signature bytes
  let sigBase64 = sigStr.replace(/-/g, '+').replace(/_/g, '/');
  const pad = sigBase64.length % 4;
  if (pad) sigBase64 += '='.repeat(4 - pad);

  let isSigValid = false;
  try {
    const sigBytes = base64ToBytes(sigBase64);
    isSigValid = await verifyEd25519(sigBytes, payloadBytes, TTS_PUBLIC_KEY_B64);
  } catch (e) {
    console.warn('Ed25519 verify attempt error:', e);
  }

  if (!isSigValid) {
    return {
      isValid: false,
      message: 'Mã kích hoạt không khớp với máy tính này hoặc chữ ký không hợp lệ!'
    };
  }

  let pkgType: '1year' | '2year' | 'lifetime' = '1year';
  let pkgName = 'Gói Bản Quyền 1 Năm';
  let expStr = '1 Năm';
  let daysRemaining = Math.max(1, Math.floor((expiryTs - nowTs) / 86400));

  if (prefix === 'LT' || prefix === 'LIFETIME' || expiryTs >= 9000000000) {
    pkgType = 'lifetime';
    pkgName = 'Gói VIP Trọn Đời (Khuyên Dùng)';
    expStr = 'Vĩnh viễn (Trọn đời)';
    daysRemaining = 99999;
  } else if (prefix === 'Y2' || prefix === '2YEAR') {
    pkgType = '2year';
    pkgName = 'Gói Bản Quyền 2 Năm';
    const d = new Date(expiryTs * 1000);
    expStr = `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
  } else {
    const d = new Date(expiryTs * 1000);
    expStr = `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
  }

  return {
    isValid: true,
    packageType: pkgType,
    packageName: pkgName,
    expiryDateStr: expStr,
    daysRemaining,
    message: `Kích hoạt thành công: ${pkgName} (Hạn dùng: ${expStr})`
  };
}

/**
 * Kiểm tra xem Smart Listening Pro đã được kích hoạt VIP trên trình duyệt chưa
 */
export function isSmartListeningVIPActivated(): boolean {
  if (typeof window === 'undefined') return false;
  const item = localStorage.getItem(STORAGE_TTS_LICENSE);
  if (!item) return false;
  try {
    const data = JSON.parse(item);
    return data && data.isActivated === true;
  } catch {
    return false;
  }
}

/**
 * Lưu trạng thái kích hoạt VIP vào LocalStorage
 */
export function saveSmartListeningVIPActivation(key: string, machineId: string, result: SmartListeningVerifyResult): void {
  if (typeof window === 'undefined') return;
  const data = {
    isActivated: true,
    key,
    machineId,
    packageName: result.packageName,
    packageType: result.packageType,
    expiryDateStr: result.expiryDateStr,
    activatedAt: new Date().toISOString()
  };
  localStorage.setItem(STORAGE_TTS_LICENSE, JSON.stringify(data));
  localStorage.setItem('gvai_web_pro_mid', machineId);
}

// Bản quyền đã lưu mà key không đúng chữ ký thì bỏ, đưa về dùng thử
if (typeof window !== 'undefined') {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_TTS_LICENSE) || 'null');
    if (saved?.key && saved?.machineId) {
      verifySmartListeningLicenseKey(saved.key, saved.machineId).then((r) => {
        if (!r.isValid) localStorage.removeItem(STORAGE_TTS_LICENSE);
      });
    }
  } catch { /* bỏ qua dữ liệu hỏng */ }
}
