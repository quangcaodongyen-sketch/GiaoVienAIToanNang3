// Giọng đọc mẫu cho bài nói: tệp thu sẵn, giọng Anh Anh, đọc chậm và rõ, độ lớn đều nhau trên mọi máy.
// Câu nào chưa có tệp thì dùng giọng tiếng Anh của máy; máy không có giọng tiếng Anh thì báo, không đọc bằng giọng tiếng Việt.
import audioPronunciationService from './audioPronunciationService';

const THU_MUC = '/giong-mau/';
const BAN = '1';
/** mã câu -> địa chỉ tiếng trong máy */
const kho = new Map<string, string>(), goi = new Map<string, Promise<void>>();
let loa: HTMLAudioElement | null = null, luot = 0;

const khoa = (t: string) => t.toLowerCase().replace(/[’‘`´]/g, "'").replace(/[^a-z0-9']+/g, ' ').trim();
/** FNV-1a 32 bit của câu đã rút gọn, trùng với mã khi thu */
const ma = (t: string) => { let h = 2166136261; for (const c of khoa(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h.toString(16).padStart(8, '0'); };

/** Tải gói tiếng của một Unit (ví dụ "6-1") hoặc một đề nói ("kt-6_CK1-0", "cd-6-0", "chung"). Gói: 4 byte độ dài mục lục, mục lục JSON, rồi các đoạn mp3 */
export const napGiong = (id: string): Promise<void> => {
  const cu = goi.get(id); if (cu) return cu;
  const p = fetch(`${THU_MUC}${id}.bin?v=${BAN}`).then(r => (r.ok && !/html/.test(r.headers.get('content-type') || '') ? r.arrayBuffer() : Promise.reject())).then(b => {
    const n = new DataView(b).getUint32(0, true), ml = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as Record<string, [number, number]>;
    for (const [k, [o, l]] of Object.entries(ml)) if (!kho.has(k)) kho.set(k, URL.createObjectURL(new Blob([new Uint8Array(b, 4 + n + o, l)], { type: 'audio/mpeg' })));
  }).catch(() => { goi.delete(id); });
  goi.set(id, p); return p;
};
export const coGiong = (t: string) => kho.has(ma(t));

export const dungDoc = () => { luot++; try { loa?.pause(); } catch { /* chưa đọc */ } try { window.speechSynthesis?.cancel(); } catch { /* bỏ qua */ } };

const mayDoc = (t: string, cham: boolean) => new Promise<boolean>(xong => {
  try {
    const s = window.speechSynthesis, g = s.getVoices().filter(v => /^en[-_]/i.test(v.lang));
    // Danh sách giọng có thể chưa tải xong: khi đó vẫn đọc với ngôn ngữ en-GB. Đã có danh sách mà không có giọng tiếng Anh thì thôi.
    if (!g.length && s.getVoices().length) return xong(false);
    const u = new SpeechSynthesisUtterance(t), v = audioPronunciationService.getBestVoice('UK');
    if (v && /^en/i.test(v.lang)) u.voice = v;
    u.lang = v?.lang || 'en-GB'; u.rate = cham ? 0.6 : 0.8; u.volume = 1; u.onend = () => xong(true); u.onerror = () => xong(false); s.speak(u);
  } catch { xong(false); }
});

/** Đọc một câu mẫu. Trả về false nếu máy không đọc được. */
export async function docMau(t: string, cham = false): Promise<boolean> {
  dungDoc(); const l = luot;
  // Gói tiếng đang tải dở thì chờ tối đa 4 giây
  if (!coGiong(t) && goi.size) { await Promise.race([Promise.all(goi.values()), new Promise(r => window.setTimeout(r, 4000))]); if (l !== luot) return true; }
  if (coGiong(t)) {
    const a = loa || (loa = new Audio());
    const ok = await new Promise<boolean>(xong => {
      const canh = window.setInterval(() => { if (l !== luot) { window.clearInterval(canh); xong(true); } }, 150);
      const ket = (v: boolean) => { window.clearInterval(canh); xong(v); };
      a.onended = () => ket(true); a.onerror = () => ket(false);
      a.src = kho.get(ma(t))!; a.volume = 1; a.preload = 'auto';
      (a as any).preservesPitch = true; (a as any).webkitPreservesPitch = true; a.defaultPlaybackRate = a.playbackRate = cham ? 0.72 : 1;
      a.play().catch(() => ket(l !== luot));
    });
    if (ok || l !== luot) return true;
  }
  return mayDoc(t, cham);
}
