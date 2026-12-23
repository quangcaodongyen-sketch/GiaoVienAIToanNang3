// Chấm bài kiểm tra nói theo bảng 4 tiêu chí của Phụ lục 2, quy ra thang 20 (mỗi tiêu chí 5 điểm).
// Máy dựa trên lời nghe nhận ra được, độ rõ do bộ nhận giọng nói báo về, và cách em trả lời (tự nói hay phải gợi ý).
import { norm } from '../components/hsg/hsgCore';

export interface CauNoi { p: 1 | 2; s: string; m: string; b: string[]; d?: string; dai?: 1 }
export interface DeNoi { ten: string; t1: string; c1: string; g1: string[]; canh: string; t2: string; g2: string[]; a1?: string; a2?: string; q: CauNoi[] }
export interface TraLoi { nghe: string; ro: number | null; cho: number; goiY: boolean }
export interface TieuChi { ten: string; diem: number; nhanXet: string }
export interface KetQuaNoi { tong: number; tieuChi: TieuChi[]; cau: { dat: number; loi: string[] }[]; muc: string }

const HU = new Set('a an the and or but so because of in on at to for from with by is are am was were be been do does did have has had can could will would should may might must i you he she it we they my your his her its our their me him them us this that these those there here what where when who why how which not no yes very too also as if than then about into up down out look one some any'.split(' '));
const goc = (w: string) => w.replace(/(ing|ies|ed|es|s)$/, '').replace(/(.)\1$/, '$1');
const tuKhoa = (s: string) => new Set(norm(s).split(' ').filter(w => w.length > 2 && !HU.has(w)).map(goc));
const DONG_TU = /\b(is|are|am|was|were|be|do|does|did|have|has|had|can|could|will|would|should|might|may|must|like|likes|love|think|want|see|go|goes|play|plays|help|helps|make|makes|choose|prefer|use|learn|read|eat|drink|get|live|visit|need|enjoy|want|wants|looks?|\w+ing|\w+ed)\b/;
/** Lỗi ngữ pháp hay gặp của học sinh, chỉ bắt các lỗi chắc chắn sai */
const LOI: [RegExp, string][] = [
  [/\b(he|she|it) (go|play|like|want|have|do|make|read|eat|drink|live|love|need|help|watch|study|work)\b/, 'Chủ ngữ he, she, it: động từ thêm s hoặc es'],
  [/\b(he|she|it) do not\b/, "He, she, it dùng doesn't"], [/\b(they|we|you|people|boys|girls|students|children) (is|was|has)\b/, 'Chủ ngữ số nhiều đi với are, were, have'],
  [/\bi (is|are|has)\b/, 'I đi với am, have'], [/\b(am|is|are) (play|go|read|eat|run|ride|swim|sing|write)\b/, 'Hiện tại tiếp diễn: am, is, are + V-ing'],
  [/\b(can|will|should|must|might|would) to\b/, 'Sau can, will, should không có to'], [/\b(can|will|should|must) (?!bring|sing|ring|swing)\w+ing\b/, 'Sau can, will, should dùng động từ nguyên thể'],
  [/\bmore (better|bigger|smaller|cheaper|easier|taller)\b/, 'Không dùng more với tính từ đã thêm er'], [/\balthough\b.*\bbut\b/, 'Đã có although thì không dùng but'],
];
const kep = (v: number) => Math.max(0, Math.min(1, v));
const nua = (v: number) => Math.round(v * 2) / 2;

/** Câu trả lời có đúng ý không: 0 = không trả lời hoặc lạc đề, 1 = đủ ý */
export function datYeuCau(de: DeNoi, c: CauNoi, nghe: string, khoi: number): number {
  const tu = norm(nghe).split(' ').filter(Boolean); if (!tu.length) return 0;
  const hoi = tuKhoa(c.s), k = tuKhoa(nghe), rieng = [...k].filter(w => !hoi.has(w)); // chỉ nhắc lại câu hỏi thì không tính
  const rong = tuKhoa([c.m, c.b.join(' '), c.p === 1 ? de.canh + ' ' + de.g1.join(' ') : de.g2.join(' ')].join(' '));
  const trung = [...k].filter(w => rong.has(w)).length, mau = tuKhoa(c.m);
  if (c.dai) { const can = khoi === 7 ? 22 : 32; return kep(tu.length / can) * kep(trung / (khoi === 7 ? 4 : 5)); }
  const co = /^(yes|no)\b/.exec(norm(c.m))?.[1]; // câu hỏi Yes/No, câu mẫu chỉ là "Yes, it is."
  if (co && norm(c.m).split(' ').length <= 4 && norm(nghe).startsWith(co)) return tu.length >= 3 ? 1 : 0.7;
  const yes = /^(yes|no)\b/.test(norm(nghe)) && tu.length <= 3 ? 0.4 : 1;
  if (c.p === 1) { const dung = [...k].filter(w => mau.has(w)).length; return yes * kep(Math.max(dung / Math.max(1, Math.min(2, mau.size)), (trung / 3) * 0.8)) * (tu.length < 2 ? 0.6 : 1); }
  // Phần nói về bản thân, nêu lựa chọn: mỗi em một ý nên chỉ cần nói thành câu, có nội dung riêng
  const dungDe = trung > 0 || [...k].some(w => hoi.has(w));
  return yes * kep(rieng.length / 2) * kep(tu.length / 4) * (dungDe ? 1 : 0.25) * (DONG_TU.test(tu.join(' ')) ? 1 : 0.5);
}

/** Thang chính thức của Phụ lục 2 (năm học 2026-2027): mỗi tiêu chí 0,5 (trên 2/3), 0,25 (từ 1/3) hoặc 0, tổng 2 điểm */
export const diemPhuLuc = (d: number) => (d / 5 > 2 / 3 ? 0.5 : d / 5 >= 1 / 3 ? 0.25 : 0);

export function chamBaiNoi(de: DeNoi, tl: (TraLoi | undefined)[], khoi: number): KetQuaNoi {
  const cau = de.q.map((c, i) => { const n = tl[i]?.nghe || '', t = norm(n); return { dat: datYeuCau(de, c, n, khoi), loi: LOI.filter(l => l[0].test(t)).map(l => l[1]) }; });
  const he = de.q.map(c => (c.dai ? 2 : 1)), H = he.reduce((a, b) => a + b, 0);
  const tb = (f: (i: number) => number) => de.q.reduce((a, _, i) => a + f(i) * he[i], 0) / H;
  const noi = de.q.map((_, i) => norm(tl[i]?.nghe || '').split(' ').filter(Boolean)), co = tb(i => (noi[i].length ? 1 : 0));
  const nhiemVu = tb(i => cau[i].dat);
  // Ngôn ngữ: nói đủ dài so với câu mẫu, thành câu có động từ, biết nối ý, ít lỗi
  const dai = tb(i => kep(noi[i].length / Math.max(4, norm(de.q[i].m.split(' / ')[0]).split(' ').length * (de.q[i].dai ? 0.75 : 0.7)))), cauDu = tb(i => (DONG_TU.test(noi[i].join(' ')) && noi[i].length >= 3 ? 1 : 0));
  const tat = noi.flat().join(' '), noiY = kep(new Set(tat.match(/\b(and|but|because|so|also|or|when|if|although|than|however)\b/g) || []).size / (khoi === 6 ? 2 : khoi === 7 ? 3 : 4)), soLoi = cau.reduce((a, c) => a + c.loi.length, 0);
  const ngonNgu = kep(dai * 0.4 + cauDu * 0.35 * co + noiY * 0.25) * kep(1 - soLoi * 0.07) * kep(nhiemVu * 1.6 + 0.15);
  // Phát âm: độ chắc chắn của bộ nhận giọng nói; máy không báo thì dùng tỉ lệ từ khớp nội dung đề
  const coRo = tl.filter((t): t is TraLoi => !!t?.nghe && !!t.ro && t.ro > 0), khop = tb(i => kep(cau[i].dat * 1.1));
  const ro = coRo.length ? kep((coRo.reduce((a, t) => a + t.ro! * norm(t.nghe).split(' ').length, 0) / coRo.reduce((a, t) => a + norm(t.nghe).split(' ').length, 0) - 0.45) / 0.47) : khop;
  const phatAm = kep(ro * 0.7 + khop * 0.3) * co;
  // Tương tác: tự trả lời được ngay thì trọn điểm, cần gợi ý hoặc im lặng lâu thì giảm
  const tuongTac = tb(i => (!noi[i].length ? 0 : (tl[i]!.goiY ? 0.55 : 1) * (tl[i]!.cho > 8 ? 0.85 : 1) * (0.4 + 0.6 * cau[i].dat)));
  const xep = (v: number, a: string, b: string, c: string) => (v >= 4 ? a : v >= 2 ? b : c);
  const mk = (ten: string, v: number, a: string, b: string, c: string): TieuChi => { const diem = nua(v * 5); return { ten, diem, nhanXet: xep(diem, a, b, c) }; };
  const tieuChi = [
    mk('Hoàn thành nhiệm vụ', nhiemVu, 'Trả lời đủ các ý chính.', 'Mới đủ một phần, ý còn ngắn hoặc thiếu.', 'Hầu như chưa trả lời được câu hỏi.'),
    mk('Ngôn ngữ', ngonNgu, 'Câu đủ ý, biết nối ý, lỗi không đáng kể.', 'Câu còn ngắn, rời rạc. Em tập thêm and, because, so.', 'Vốn từ và mẫu câu còn ít, khó hiểu ý.'),
    mk('Phát âm', phatAm, 'Rõ ràng, máy nhận ra gần hết.', 'Có chỗ chưa rõ nhưng vẫn hiểu ý chính.', 'Nhiều từ chưa rõ. Em luyện nói từng Unit trước.'),
    mk('Tương tác', tuongTac, 'Hiểu câu hỏi và trả lời ngay.', 'Trả lời được nhưng còn chậm hoặc cần gợi ý.', 'Chưa theo được hỏi đáp.'),
  ];
  const tong = tieuChi.reduce((a, t) => a + t.diem, 0);
  return { tong, tieuChi, cau, muc: tong >= 18 ? 'Xuất sắc' : tong >= 16 ? 'Giỏi' : tong >= 13 ? 'Khá' : tong >= 10 ? 'Đạt' : 'Cần cố gắng' };
}
