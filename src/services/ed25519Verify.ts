// Kiểm tra chữ ký Ed25519 (RFC 8032) bằng JavaScript thuần, chạy được cả trên trình duyệt cũ.
// Tệp này chỉ KIỂM TRA, không có khoá bí mật và không tạo được key.
const P = 2n ** 255n - 19n;
const L = 2n ** 252n + 27742317777372353535851937790883648493n;
const mod = (a: bigint, m = P) => ((a % m) + m) % m;
const pow = (b: bigint, e: bigint): bigint => {
  let r = 1n;
  for (b = mod(b); e > 0n; e >>= 1n, b = (b * b) % P) if (e & 1n) r = (r * b) % P;
  return r;
};
const D = mod(-121665n * pow(121666n, P - 2n));
const I = pow(2n, (P - 1n) / 4n);
type Pt = [bigint, bigint, bigint, bigint];
const add = (a: Pt, b: Pt): Pt => {
  const A = mod((a[1] - a[0]) * (b[1] - b[0]));
  const B = mod((a[1] + a[0]) * (b[1] + b[0]));
  const C = mod(2n * a[3] * b[3] * D);
  const Z = mod(2n * a[2] * b[2]);
  const e = B - A, f = Z - C, g = Z + C, h = B + A;
  return [mod(e * f), mod(g * h), mod(f * g), mod(e * h)];
};
const mul = (p: Pt, n: bigint): Pt => {
  let r: Pt = [0n, 1n, 1n, 0n];
  for (; n > 0n; n >>= 1n, p = add(p, p)) if (n & 1n) r = add(r, p);
  return r;
};
const le = (b: Uint8Array): bigint => {
  let r = 0n;
  for (let i = b.length - 1; i >= 0; i--) r = (r << 8n) | BigInt(b[i]);
  return r;
};
const decode = (b: Uint8Array): Pt | null => {
  const c = b.slice();
  const sign = c[31] >> 7;
  c[31] &= 127;
  const y = le(c);
  if (y >= P) return null;
  const u = mod(y * y - 1n), v = mod(D * y * y + 1n);
  let x = mod(u * pow(v, 3n) * pow(u * pow(v, 7n), (P - 5n) / 8n));
  const t = mod(v * x * x);
  if (t !== u) {
    if (t !== mod(-u)) return null;
    x = mod(x * I);
  }
  if (x === 0n && sign) return null;
  if (Number(x & 1n) !== sign) x = P - x;
  return [x, y, 1n, mod(x * y)];
};
const By = mod(4n * pow(5n, P - 2n));
const byBytes = (() => {
  const o = new Uint8Array(32);
  let n = By;
  for (let i = 0; i < 32; i++, n >>= 8n) o[i] = Number(n & 255n);
  return o;
})();
const G = decode(byBytes) as Pt;

export async function ed25519Verify(sig: Uint8Array, msg: Uint8Array, pub: Uint8Array): Promise<boolean> {
  try {
    if (sig.length !== 64 || pub.length !== 32) return false;
    const A = decode(pub), R = decode(sig.slice(0, 32)), s = le(sig.slice(32));
    if (!A || !R || s >= L) return false;
    const buf = new Uint8Array(64 + msg.length);
    buf.set(sig.slice(0, 32)); buf.set(pub, 32); buf.set(msg, 64);
    const k = le(new Uint8Array(await crypto.subtle.digest('SHA-512', buf))) % L;
    const l = mul(G, s), r = add(R, mul(A, k));
    return mod(l[0] * r[2]) === mod(r[0] * l[2]) && mod(l[1] * r[2]) === mod(r[1] * l[2]);
  } catch {
    return false;
  }
}

const MASTER_PUBLIC_KEY = 'A171FCD66F6485934CD74ECBDEE47D7B21FA999E8657ABCC7D974240062AD376';
const hex = (h: string) => Uint8Array.from((h.match(/../g) || []).map((x) => parseInt(x, 16)));
const base32 = (s: string): Uint8Array => {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const out: number[] = [];
  let v = 0, n = 0;
  for (const ch of s) {
    const i = A.indexOf(ch);
    if (i < 0) return new Uint8Array();
    v = ((v << 5) | i) & 0xffff;
    n += 5;
    if (n >= 8) { out.push((v >>> (n - 8)) & 255); n -= 8; }
  }
  return new Uint8Array(out);
};

/** Kiểm tra key dạng KEY-[NHÃN]-YYYYMMDD-[chữ ký]: đúng nhãn, còn hạn, đúng máy, đúng chữ ký. */
export async function verifySignedKey(
  keyInput: string,
  machineId: string,
  allowedTags: string[],
  products: string[]
): Promise<{ isValid: boolean; message: string; expDate?: string; daysRemaining?: number }> {
  const key = keyInput.trim().toUpperCase().replace(/\s+/g, '');
  const mid = machineId.trim().toUpperCase();
  const m = key.match(/^KEY-([A-Z][A-Z0-9_]*)-(\d{4})(\d{2})(\d{2})-([A-Z2-7-]+)$/);
  if (!m) return { isValid: false, message: 'Mã kích hoạt không đúng định dạng.' };
  if (!allowedTags.includes(m[1])) return { isValid: false, message: `Mã này là của phần mềm khác (${m[1]}).` };
  const expDate = `${m[2]}-${m[3]}-${m[4]}`;
  const end = new Date(`${expDate}T23:59:59`).getTime();
  if (isNaN(end)) return { isValid: false, message: 'Ngày hết hạn trong mã không hợp lệ.' };
  if (end < Date.now()) return { isValid: false, message: `Mã đã hết hạn ngày ${expDate}.` };
  const sig = base32(m[5].replace(/-/g, ''));
  const core = (mid.match(/[0-9A-F]{4}-[0-9A-F]{4}(-[0-9A-F]{4})?$/) || [''])[0];
  const mids = [...new Set([mid, core && `DVT-${core}`].filter(Boolean))];
  const pub = hex(MASTER_PUBLIC_KEY);
  for (const id of mids) {
    for (const p of [...products.map((x) => `PRODUCT:${x}#${id}#${expDate}`), `PRODUCT:ALL#${id}#${expDate}`, `MASTER#${id}#${expDate}`]) {
      if (await ed25519Verify(sig, new TextEncoder().encode(p), pub)) {
        return { isValid: true, message: `Kích hoạt thành công. Hạn dùng đến ${expDate}.`, expDate, daysRemaining: Math.ceil((end - Date.now()) / 86400000) };
      }
    }
  }
  return { isValid: false, message: `Mã không khớp với máy này (${mid}). Thầy/Cô gửi đúng mã máy đang hiện ở đây cho Thầy Thành (Zalo 0915.213717) để được cấp mã.` };
}
