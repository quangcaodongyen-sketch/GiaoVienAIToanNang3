# BÁO CÁO HOÀN THÀNH: ÔN LUYỆN NÓI CUỐI HK1 (LỚP 6, LỚP 8)

Ngày hoàn thành: 29/12/2026

## 1. Các hạng mục đã thực hiện

### A. Giao diện Học sinh & Lộ trình cuối kỳ
- **Mục "Ôn luyện Nói cuối HK1"** hiển thị cho học sinh **Lớp 6** và **Lớp 8** chương trình Phổ thông (ẩn với học sinh Ôn thi HSG và khối 7, 9; Admin vẫn xem và chuyển được cả 2 khối).
- **Đầu trang**: có 2 nút **Tải đề Word về học (Lớp 6)** (`/exams_ck1/grade6/On_Noi_CK1_Anh6_2de_co_dap_an.docx`) và **Tải đề Word về học (Lớp 8)** (`/exams_ck1/grade8/On_Noi_CK1_Anh8_2de_co_dap_an.docx`), làm nổi bật đúng khối của học sinh.
- **Danh sách 2 đề của mỗi khối**: mỗi thẻ hiển thị ảnh minh họa, chủ điểm, tên đề, thanh tiến độ `%` (theo 4 bước) và 2 nút mở nhanh **Ôn luyện nói** / **Kiểm tra nói**.
- **Banner nổi bật ngay đầu trang chủ Học sinh (Lớp 6, 8) (`StudentLmsOverview.tsx`)**: thẻ màu vàng cam (`#fef3c7` / viền `#ea580c`), biểu tượng micro, tiêu đề **"🎤 Ôn luyện Nói cuối HK1 – MỚI"** kèm dòng phụ *"Đọc theo gợi ý • Tự kiểm tra nói • Tải đề Word"*, bấm vào mở thẳng mục Ôn luyện Nói CK1.
- **Nhãn "MỚI" nhấp nháy nhẹ (`mau.css` `.nhan-moi`, `StudentPortal.tsx`)**: hiển thị ở nút **Học bài** (khi HS thuộc lớp 6, 8 Phổ thông) và tab **Ôn Nói CK1**, không hiện cho lớp 7, 9 hoặc HS Ôn thi HSG.
- **Tích hợp vào Lộ trình ôn cuối kỳ (`loTrinh.ts`, `LoTrinh.tsx`)**: bổ sung nhiệm vụ **Ôn luyện Nói cuối HK1** vào kỳ `ck1` cho cả 4 mức mục tiêu (5, 6–7, 8, 9–10 điểm); tiến độ `%` tăng theo số bước đã đạt (`0/8` → `8/8` bước trên 2 đề) và đồng bộ về **Báo cáo học tập Admin**.

### A2. Chia 2 TAB trong mỗi đề
- **Tab 1 – Ôn luyện nói** (*Đọc theo câu mẫu và gợi ý*, mặc định mở): gồm Bước 1–3, mặc định mở Bước 1 và mở dần Bước 2, 3 khi đạt bước trước (có nút **Thử bước sau** cho HS khá).
- **Tab 2 – Kiểm tra nói** (*Tự nói và chấm điểm ngay*, **không khóa**): là Bước 4 thi thử; nếu HS chưa xong Bước 1 sẽ hiển thị nhắc nhẹ *"Em nên ôn ở tab Ôn luyện nói trước nhé"*. Lưu lịch sử các lần làm (ngày giờ, điểm `/2`) để HS theo dõi tiến bộ và Admin xem trong thống kê.

### B. Lộ trình 4 bước chi tiết
1. **Bước 1 – Nghe và đọc theo**: hiện câu hỏi + câu trả lời cơ bản; ngay dưới mỗi câu tiếng Anh có dòng tiếng Việt *in nghiêng, chữ nhỏ, màu xám*. Có nút loa đọc mẫu Web Speech API (`en-US` / `en-GB`, tốc độ `0.85` và nút **Chậm `0.6`**) cùng nút micro đọc theo đếm đủ **3 lần/câu** (tận dụng `chamPhatAm` từ `LuyenNoi.tsx` tô xanh từ đọc đúng).
2. **Bước 2 – Đọc có gợi ý**: tự động che 2–3 từ khóa (danh từ/động từ/tính từ dài nhất) thành `____`; có nút **Xem gợi ý** mở dần từng từ và giữ dòng tiếng Việt bên dưới.
3. **Bước 3 – Trả lời bằng khung câu**: chỉ hiện câu hỏi (+ tiếng Việt) và khung câu gợi ý; HS nói tự do, chấm bằng `chamNoi.ts` (đạt ≥ 60%); có nút **Xem câu mẫu (cơ bản + mở rộng)**.
4. **Bước 4 – Thi thử**: chạy đúng trình tự **Opening → Phase 1 (30 giây chuẩn bị) → Phase 2 (lớp 8 hiện thẻ 3 lựa chọn A/B/C) → Closing**. Giám khảo ảo đọc câu hỏi bằng TTS; im lặng **8 giây** tự động đọc câu Back-up (`goiY`). Cuối bài chấm và hiển thị điểm tham khảo theo **4 tiêu chí × 0,5 = 2 điểm** (Task achievement, Language, Pronunciation, Interaction) kèm đối chiếu từ nói đúng/sai.
- Hỗ trợ nút **Câu mẫu khá – giỏi** (`moRong` + `moRongVN`) trên từng câu.
- Làm bài ở chế độ toàn màn hình (`PhongLamBai`), ẩn các tab khác, có cỡ chữ `A− / A+` và nút **Thoát**.

## 2. Danh sách file thêm mới / cập nhật
- Thêm mới: `src/components/OnNoiCk1.tsx`
- Cập nhật:
  - `src/services/loTrinh.ts` (thêm `DAU_NOI_CK1`, `tienDoNoiCk1`, tính phần trăm nhiệm vụ Ôn Nói CK1 vào `tinhLoTrinh` và `viecTiep`)
  - `src/components/LoTrinh.tsx` (hiển thị thẻ Ôn luyện Nói cuối HK1 trong lộ trình cuối kỳ 1)
  - `src/components/StudentLmsOverview.tsx` (thêm banner vàng cam nổi bật ở đầu trang chủ HS lớp 6, 8 và truyền callback `onNoiCk1`)
  - `src/components/StudentPortal.tsx` (thêm tab `on_noi_ck1` cho lớp 6 & 8 phổ thông và nhãn `MỚI` ở menu/tab)
  - `src/mau.css` (thêm lớp `.nhan-moi` nhấp nháy nhẹ tôn trọng `prefers-reduced-motion`)
  - `src/components/AdminLearningReport.tsx` (phân loại `[Ôn nói CK1]` thành `Ôn nói cuối HK1` trong thống kê Admin)
- Dữ liệu & file Word giữ nguyên nội dung gốc (đưa kèm lên repo để deploy):
  - `public/kiem-tra-noi/on-tap-ck1.json`
  - `public/exams_ck1/grade6/On_Noi_CK1_Anh6_2de_co_dap_an.docx`
  - `public/exams_ck1/grade8/On_Noi_CK1_Anh8_2de_co_dap_an.docx`

## 3. Kết quả kiểm tra local
- `npm run typecheck` (`tsc --noEmit -p tsconfig.app.json`): đạt, 0 lỗi.
- `npm run build` (`vite build`): đạt, đóng gói `dist/` thành công.
- Chạy thử local (`npm run dev` tại `http://localhost:5173/hocsinh`) trên khung điện thoại **390×844** cho cả tài khoản thử **Lớp 6 (6A1)** và **Lớp 8 (8A1)**:
  - Hai file Word tải về trả HTTP 200.
  - Thẻ đề, 2 tab, Bước 1–3, tab Kiểm tra nói (Bước 4), câu tiếng Việt in nghiêng màu xám, Topic Card & 3 lựa chọn A/B/C lớp 8 đều hiển thị chuẩn, không tràn ngang ở 390px và không có lỗi runtime trong luồng tính năng.
