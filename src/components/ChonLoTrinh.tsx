import React, { useState } from 'react';
import { MUC_TIEU, type MucId } from '../services/loTrinh';

export type ChuongTrinh = 'standard' | 'hsg';
export const TEN_CT: Record<ChuongTrinh, string> = { standard: 'Học Phổ thông', hsg: 'Ôn thi HSG' };

interface Props { track: ChuongTrinh | ''; muc: MucId | 0; onTrack: (t: ChuongTrinh) => void; onMuc: (m: MucId) => void }

/** Hai câu hỏi khi đăng ký: học chương trình nào, muốn đạt mấy điểm */
export const ChonLoTrinh: React.FC<Props> = ({ track, muc, onTrack, onMuc }) => {
  const the = (on: boolean, mau: string) => ({ borderColor: on ? mau : '#cddcf6', background: on ? mau : '#fff', color: on ? '#fff' : '#10245c' });
  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="font-bold text-[#10245c] mb-1.5">Em đăng ký chương trình nào?</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {([['standard', 'Theo sách Global Success, thi giữa kì và cuối kì', '#1d4ed8'], ['hsg', 'Chuyên đề nâng cao và đề thi học sinh giỏi', '#b91c1c']] as [ChuongTrinh, string, string][]).map(([id, mo, mau]) => (
            <button key={id} type="button" aria-pressed={track === id} onClick={() => onTrack(id)} style={the(track === id, mau)} className="min-h-[64px] rounded-xl border-2 px-3 py-2 text-left cursor-pointer">
              <span className="block text-lg font-extrabold">{TEN_CT[id]}</span>
              <span className="block text-sm">{mo}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="font-bold text-[#10245c] mb-1.5">Em muốn đạt mấy điểm?</legend>
        <div className="grid grid-cols-2 gap-2">
          {MUC_TIEU.map(m => (
            <button key={m.id} type="button" aria-pressed={muc === m.id} onClick={() => onMuc(m.id)} style={the(muc === m.id, '#c2410c')} className="min-h-[60px] rounded-xl border-2 px-3 py-2 text-left cursor-pointer">
              <span className="block text-lg font-extrabold">{m.ten}</span>
              <span className="block text-sm">{m.mo}</span>
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
};

/** Bảng chọn dùng cho tài khoản cũ chưa có chỉ tiêu và khi em muốn đổi chương trình */
export const BangChonLoTrinh: React.FC<{ ten: string; track?: ChuongTrinh; muc?: number; batBuoc?: boolean; onLuu: (t: ChuongTrinh, m: MucId) => void; onDong?: () => void }> = ({ ten, track, muc, batBuoc, onLuu, onDong }) => {
  const [t, setT] = useState<ChuongTrinh | ''>(batBuoc ? '' : track || '');
  const [m, setM] = useState<MucId | 0>((MUC_TIEU.find(x => x.id === muc)?.id as MucId) || 0);
  const doi = !batBuoc && !!t && t !== (track || 'standard');
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-3" role="dialog" aria-modal="true" aria-label="Chọn chương trình và chỉ tiêu">
      <div className="bg-white text-slate-900 w-full max-w-lg rounded-2xl p-5 space-y-4 max-h-[92vh] overflow-y-auto">
        <div>
          <h3 className="text-xl font-extrabold text-[#10245c]">{batBuoc ? `Chào ${ten}, em chọn lộ trình của mình` : 'Đổi chương trình hoặc chỉ tiêu'}</h3>
          <p className="text-slate-700">{batBuoc ? 'Em đăng ký chương trình nào thì web chỉ hiện bài của chương trình đó.' : 'Điểm và bài đã làm vẫn được giữ.'}</p>
        </div>
        <ChonLoTrinh track={t} muc={m} onTrack={setT} onMuc={setM} />
        {doi && <p className="rounded-xl border border-amber-500 bg-amber-50 px-3 py-2 font-semibold text-amber-900">Sau khi đổi, em sẽ chỉ thấy bài của chương trình {TEN_CT[t as ChuongTrinh]}.</p>}
        <div className="flex gap-2">
          {onDong && <button type="button" onClick={onDong} className="min-h-[50px] px-5 rounded-xl border-2 border-slate-300 font-bold cursor-pointer">Đóng</button>}
          <button type="button" disabled={!t || !m} onClick={() => t && m && onLuu(t, m)} className="flex-1 min-h-[50px] rounded-xl bg-[#047857] text-white text-lg font-extrabold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed">{!t || !m ? 'Chọn đủ hai mục ở trên' : batBuoc ? 'Bắt đầu học' : 'Lưu'}</button>
        </div>
      </div>
    </div>
  );
};
