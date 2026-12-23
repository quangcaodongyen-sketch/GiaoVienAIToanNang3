import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { stripHtml } from './hsgCore';
import type { ArcadeQuestion } from './StudyArcade';

export const TRO_3D = [
  { id: 'dao', t: 'Đảo sinh tồn', d: 'Nhảy dù xuống đảo, chạy đến thùng tiếp tế có đáp án đúng, bắn hạ rô-bốt.', c: '#c2410c' },
  { id: 'ban', t: 'Bắn hạ thiết bị bay', d: 'Bốn thiết bị bay mang bốn đáp án. Ngắm trúng chiếc đúng.', c: '#6d28d9' },
  { id: 'dua', t: 'Đua xe về đích', d: 'Lái qua cổng có đáp án đúng để tăng tốc, nhặt sao vàng.', c: '#1d4ed8' },
] as const;
export type Tro3D = typeof TRO_3D[number]['id'];
export interface Kq3D { tro: string; dung: number; tong: number; diem: number; giay: number; sai: string[] }

/** Mở trò chơi 3D (public/tro-choi-3d) toàn màn hình, gửi câu hỏi sang và nhận kết quả về */
export const TroChoi3D: React.FC<{ tro: Tro3D; cau: ArcadeQuestion[]; onKet: (k: Kq3D) => void; onDong: () => void }> = ({ tro, cau, onKet, onDong }) => {
  const khung = useRef<HTMLIFrameElement>(null), ket = useRef(onKet), dong = useRef(onDong);
  ket.current = onKet; dong.current = onDong;
  useEffect(() => {
    const f = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== khung.current?.contentWindow || e.data?.nguon !== 'gvai3d') return;
      if (e.data.loai === 'san-sang') {
        const chu = (s: string) => stripHtml(s).replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
        const ds = cau.map(c => ({ id: c.id, q: chu(c.q), o: c.o.map(o => chu(o[1])), a: c.o.findIndex(o => o[0] === c.a), e: c.e ? chu(c.e) : '' })).filter(c => c.a >= 0 && c.q.length <= 130 && c.o.every(o => o.length <= 34) && new Set(c.o).size === c.o.length && !/underlined|gạch chân|passage|đoạn văn/i.test(c.q));
        for (let i = ds.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ds[i], ds[j]] = [ds[j], ds[i]]; }
        khung.current?.contentWindow?.postMessage({ nguon: 'gvai3d-cau', ds: ds.slice(0, 120) }, window.location.origin);
      }
      if (e.data.loai === 'ket') ket.current({ tro: String(e.data.tro), dung: +e.data.dung || 0, tong: +e.data.tong || 0, diem: +e.data.diem || 0, giay: +e.data.giay || 0, sai: Array.isArray(e.data.sai) ? e.data.sai : [] });
      if (e.data.loai === 'thoat') dong.current();
    };
    window.addEventListener('message', f);
    const cu = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('message', f); document.body.style.overflow = cu; };
  }, [cau]);
  return createPortal(<iframe ref={khung} src={`/tro-choi-3d/index.html?m=${tro}&v=20261223`} title="Trò chơi 3D" allow="autoplay; fullscreen" className="fixed inset-0 z-[60] w-full h-full border-0 bg-[#0d1d4f]" />, document.body);
};
