// Lõi khu Ôn thi HSG 8–9: kiểu dữ liệu, nạp dữ liệu, chấm bài, lưu tiến độ.
// Dữ liệu nằm ở public/hsg-on-thi/ (sinh tự động từ bộ Word gốc của Thầy Đinh Thành).

export const HSG_BASE = '/hsg-on-thi/';

export interface HsgFile { u: string; n: string; k: number; l: string; x: string; gv?: number }
export type HsgSetInfo = [title: string, total: number, graded: number];
export interface HsgUnit { id: string; t: string; th?: number; s: HsgSetInfo[]; f: HsgFile[] }
export interface HsgExamInfo {
  id: string; g: number; n: number; t: string; lv: 'truong' | 'huyen' | 'tinh' | 'luyen'; y: string;
  tm: number; q: number; c: number; nghe: number; pdf: number;
  f: { de?: HsgFile[]; da?: HsgFile[]; ln?: HsgFile[] };
}
export interface HsgWeek { w: number; t: string; de: string[]; bt: string[] }
export interface HsgIndex {
  v: string; exams: HsgExamInfo[]; plan: HsgWeek[]; decuong: HsgFile[]; phieu: HsgFile[];
  cd: HsgUnit[]; np: HsgUnit[]; wf: HsgUnit[];
}
export interface HsgItem { n: number; q: string; o?: [string, string][]; a?: string; e?: string; h?: string }
export interface HsgUnitData { title: string; theory?: string; sets: { title: string; intro?: string; items: HsgItem[] }[] }
export interface HsgAnswer { n: number; t: 'mc' | 'tf' | 'l' | 'x'; a?: string; m?: string; ng?: number }
export type HsgNode =
  | ['h' | 'p' | 't', string]
  | ['q', string, string, [string, string][]]
  | ['i', string, string]
  | ['s', string[]];
export interface HsgExamData {
  id: string; time: number; nodes: HsgNode[]; ans: Record<string, HsgAnswer>;
  pages?: string[]; key?: string; tape?: string;
}
/** public/hsg-on-thi/audio.json – do scripts/hsg-chuan-bi-file-nghe.mjs tạo ra */
export interface HsgAudio { base: string; files: Record<string, string[]> }

const cache = new Map<string, Promise<unknown>>();
export function loadJson<T>(path: string): Promise<T> {
  const hit = cache.get(path);
  if (hit) return hit as Promise<T>;
  const p = fetch(HSG_BASE + path).then(async r => {
    const type = r.headers.get('content-type') || '';
    if (!r.ok || type.includes('text/html')) throw new Error('Không tải được dữ liệu');
    return r.json();
  });
  cache.set(path, p);
  p.catch(() => cache.delete(path));
  return p as Promise<T>;
}

/* ================= CHẤM BÀI ================= */

const CONTRACT: [RegExp, string][] = [
  [/\bcan't\b/g, 'can not'], [/\bcannot\b/g, 'can not'], [/\bwon't\b/g, 'will not'], [/\bshan't\b/g, 'shall not'],
  [/n't\b/g, ' not'], [/\b(i)'m\b/g, '$1 am'], [/'re\b/g, ' are'], [/'ve\b/g, ' have'], [/'ll\b/g, ' will'],
];
export function norm(s: string): string {
  let t = s.toLowerCase().replace(/[’‘`´]/g, "'").replace(/[“”"]/g, '');
  for (const [re, to] of CONTRACT) t = t.replace(re, to);
  return t.replace(/[^\p{L}\p{N}'£$€%]+/gu, ' ').replace(/\s+/g, ' ').trim();
}
export function stripHtml(h: string): string {
  return h.replace(/<br>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
}

/** Mọi cách viết được chấp nhận của một đáp án: "ill / sick", "(eating) grapes", "on → at", "the small/early hours" */
export function variants(key: string): Set<string> {
  const out = new Set<string>();
  const add = (s: string) => { const v = norm(s); if (v) out.add(v); };
  const parens = (s: string) => { add(s); add(s.replace(/[()]/g, '')); add(s.replace(/\([^)]*\)/g, ' ')); };
  const expand = (s: string, depth = 0) => {
    parens(s);
    const m = /(\S+?)\s*\/\s*(\S+)/.exec(s);
    if (m && depth < 4) {
      const pre = s.slice(0, m.index), suf = s.slice(m.index + m[0].length);
      expand(pre + m[1] + suf, depth + 1);
      expand(pre + m[2] + suf, depth + 1);
    }
  };
  const parts = [key, ...key.split(/\s\/\s|\/\/|;|\s+or\s+/)];
  for (const p of parts) {
    if (!p.trim()) continue;
    if (p.length < 160) expand(p); else add(p);
    const arrow = p.split(/→|->|=>|–>|-->/);
    if (arrow.length > 1) expand(arrow[arrow.length - 1]);
    const lettered = /^([A-D])\s*[.:)\t ]\s*(.{2,})$/.exec(p.trim());
    if (lettered) { expand(lettered[2]); if (/^[A-D]\s*[.)]/.test(p.trim())) add(lettered[1]); }
  }
  if (!/\s/.test(key.trim())) key.split('/').forEach(add);
  return out;
}

export type Verdict = 'ok' | 'no' | 'soat' | 'trong' | 'chua';
/** ok = đúng, no = sai, soat = câu viết dài, em tự đối chiếu, trong = bỏ trống, chua = chưa có đáp án máy chấm */
export function grade(ans: { t: string; a?: string }, user: string | undefined): Verdict {
  if (!ans.a) return 'chua';
  const u = (user || '').trim();
  if (!u) return 'trong';
  if (ans.t !== 'x') return u.toUpperCase() === ans.a.toUpperCase() ? 'ok' : 'no';
  if (variants(ans.a).has(norm(u))) return 'ok';
  const words = norm(ans.a.split(/\s\/\s/)[0]).split(' ').length;
  return words > 3 ? 'soat' : 'no';
}

/* ================= TIẾN ĐỘ (lưu trên máy, theo từng học sinh) ================= */

export interface SetProgress { d: Record<string, [user: string, ok: 0 | 1 | 2]>; done?: number }
export interface ExamProgress { best: number; last: number; times: number; at: number; c: number; t: number }
export interface Mistake { id: string; src: string; link: string; n: number; q: string; u: string; a: string; e?: string; at: number }
export interface HsgStore {
  sets: Record<string, SetProgress>;
  exams: Record<string, ExamProgress>;
  draft: Record<string, { v: Record<string, string>; sec: number }>;
  read: Record<string, number>;
  err: Mistake[];
}
const EMPTY = (): HsgStore => ({ sets: {}, exams: {}, draft: {}, read: {}, err: [] });

export class HsgProgress {
  data: HsgStore;
  private key: string;
  private subs = new Set<() => void>();
  constructor(studentId?: string) {
    this.key = `gvai_hsg_onthi_v1_${studentId || 'guest'}`;
    this.data = EMPTY();
    try {
      const raw = localStorage.getItem(this.key);
      if (raw) this.data = { ...EMPTY(), ...JSON.parse(raw) };
    } catch { /* máy chặn lưu trữ: vẫn học được, chỉ không nhớ tiến độ */ }
  }
  subscribe(fn: () => void) { this.subs.add(fn); return () => { this.subs.delete(fn); }; }
  save(notify = true) {
    try { localStorage.setItem(this.key, JSON.stringify(this.data)); } catch { /* bỏ qua */ }
    if (notify) this.subs.forEach(f => f());
  }
  addMistakes(list: Mistake[]) {
    if (!list.length) return;
    const ids = new Set(list.map(m => m.id));
    this.data.err = [...list, ...this.data.err.filter(m => !ids.has(m.id))].slice(0, 400);
  }
  setScore(id: string): { done: number; ok: number } {
    const d = Object.values(this.data.sets[id]?.d || {});
    return { done: d.length, ok: d.filter(x => x[1] === 1).length };
  }
}

export const score10 = (c: number, t: number) => (t ? Math.round((c / t) * 100) / 10 : 0);
export const fmtClock = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = Math.floor(s % 60);
  return (h ? h + ':' : '') + String(m).padStart(2, '0') + ':' + String(x).padStart(2, '0');
};
export const vn = (x: number) => x.toLocaleString('vi-VN');
export const shareLink = (bai: string) => `${window.location.origin}/hocsinh?tab=hsg&bai=${bai}`;
export const ZALO = 'https://zalo.me/0915213717';
