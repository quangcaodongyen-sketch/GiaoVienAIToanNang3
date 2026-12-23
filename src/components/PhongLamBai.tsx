import React, { useEffect, useRef, useState } from 'react';
import { Clock, X } from 'lucide-react';
import './phongLamBai.css';

/** Cỡ chữ khi làm bài, nhớ trên máy và dùng chung cho mọi dạng bài */
const CO = [0.88, 1, 1.15, 1.32];
const docCo = () => { try { const v = Number(localStorage.getItem('gvai_co_chu_lam_bai')); return v >= 0 && v < CO.length && localStorage.getItem('gvai_co_chu_lam_bai') !== null ? v : 1; } catch { return 1; } };
/** Hết giờ mà làm tiếp thì hiện +phút:giây */
const dongHo = (s: number) => `${s < 0 ? '+' : ''}${String(Math.floor(Math.abs(s) / 60)).padStart(2, '0')}:${String(Math.abs(s) % 60).padStart(2, '0')}`;

interface Props {
  /** đang làm bài thì chiếm trọn màn hình, không thì hiện bình thường trong trang */
  mo: boolean;
  ten: string;
  daLam?: [xong: number, tong: number];
  conLai?: number | null;
  /** nút chính bên phải, ví dụ Nộp bài */
  nut?: { chu: string; bam: () => void } | null;
  /** nút phụ nhỏ, ví dụ bật bài nghe */
  phu?: React.ReactNode;
  /** có câu hỏi lại trước khi thoát (đang làm dở) */
  hoi?: string | null;
  /** hỏi lại khi bấm nút chính mà bài còn câu trống */
  hoiNop?: string | null;
  onThoat: () => void;
  /** đổi giá trị này thì cuộn về đầu bài (vừa nộp, sang trang câu khác) */
  dau?: unknown;
  /** bài có chữ to cố ý (thẻ từ, luyện nói): giữ thiết kế, A− A+ phóng cả khung */
  phongTo?: boolean;
  rong?: boolean;
  children: React.ReactNode;
}

let dangMo = 0;
/** Phòng làm bài: che hết thanh mục, tab của web; chỉ còn bài làm, đồng hồ, cỡ chữ, nút Nộp và nút Thoát */
export const PhongLamBai: React.FC<Props> = ({ mo, ten, daLam, conLai, nut, phu, hoi, hoiNop, onThoat, dau, phongTo, rong, children }) => {
  const [co, setCo] = useState(docCo);
  const [hoiThoat, setHoiThoat] = useState<false | 'thoat' | 'nop'>(false);
  const khung = useRef<HTMLDivElement>(null), cu = useRef(0);
  useEffect(() => {
    if (!mo) return;
    dangMo++; cu.current = window.scrollY; document.documentElement.classList.add('dang-lam-bai');
    // Ẩn luôn thanh địa chỉ nếu máy cho phép (iPhone không hỗ trợ thì vẫn che hết phần còn lại của web)
    const d = document.documentElement;
    if (!document.fullscreenElement) d.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => { /* không được phép thì thôi */ });
    khung.current?.focus({ preventScroll: true });
    return () => {
      dangMo--; setHoiThoat(false);
      window.setTimeout(() => {
        if (dangMo > 0) return;
        document.documentElement.classList.remove('dang-lam-bai');
        if (document.fullscreenElement) document.exitFullscreen?.().catch(() => { /* đã thoát */ });
      }, 0);
    };
  }, [mo]);
  useEffect(() => { if (mo) khung.current?.scrollTo({ top: 0 }); }, [mo, dau]);
  const doiCo = (d: number) => setCo(c => { const n = Math.max(0, Math.min(CO.length - 1, c + d)); try { localStorage.setItem('gvai_co_chu_lam_bai', String(n)); } catch { /* bỏ qua */ } return n; });
  const thoat = () => (hoi ? setHoiThoat('thoat') : onThoat());

  return (
    <div ref={khung} tabIndex={mo ? -1 : undefined} className={mo ? `phong-lam-bai ${phongTo ? '' : 'chu-gon'} ${rong ? 'rong' : ''}` : undefined} style={mo ? ({ '--co': CO[co] } as React.CSSProperties) : undefined}>
      {mo && (
        <div className="phong-thanh">
          <button type="button" onClick={thoat} className="phong-nut"><X className="w-5 h-5" /><span>Thoát</span></button>
          <p className="phong-ten"><b>{ten}</b>{daLam && <span><i>Đã làm </i>{daLam[0]}/{daLam[1]}</span>}</p>
          {phu}
          {conLai !== undefined && conLai !== null && <span className={`phong-gio ${conLai <= 120 ? 'gap' : ''}`} role="timer"><Clock className="w-4 h-4" />{dongHo(conLai)}</span>}
          <span className="phong-co" role="group" aria-label="Cỡ chữ"><button type="button" onClick={() => doiCo(-1)} disabled={co === 0} aria-label="Chữ nhỏ hơn">A−</button><button type="button" onClick={() => doiCo(1)} disabled={co === CO.length - 1} aria-label="Chữ to hơn">A+</button></span>
          {nut && <button type="button" onClick={() => (hoiNop ? setHoiThoat('nop') : nut.bam())} className="phong-nop">{nut.chu}</button>}
          {daLam && daLam[1] > 0 && <span className="phong-tien" aria-hidden="true"><i style={{ width: `${(daLam[0] / daLam[1]) * 100}%` }} /></span>}
        </div>
      )}
      <div className={mo ? 'phong-bai' : undefined} style={mo && phongTo ? ({ zoom: CO[co] } as React.CSSProperties) : undefined}>{children}</div>
      {mo && hoiThoat && (
        <div className="phong-hoi" role="alertdialog" aria-modal="true" aria-label={hoiThoat === 'nop' ? 'Xác nhận nộp bài' : 'Xác nhận thoát'}>
          <div>
            <p className="text-lg font-bold">{hoiThoat === 'nop' ? hoiNop : hoi}</p>
            <div className="mt-4 flex gap-2">
              <button type="button" autoFocus onClick={() => setHoiThoat(false)} className="flex-1 min-h-[48px] rounded-xl bg-[#1d4ed8] text-white font-bold cursor-pointer">Làm tiếp</button>
              <button type="button" onClick={() => { const nop = hoiThoat === 'nop'; setHoiThoat(false); if (nop) nut?.bam(); else onThoat(); }} className="flex-1 min-h-[48px] rounded-xl border-2 border-slate-400 bg-white font-bold cursor-pointer">{hoiThoat === 'nop' ? 'Nộp luôn' : 'Thoát'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
