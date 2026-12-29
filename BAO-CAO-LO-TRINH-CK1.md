# BÁO CÁO TRIỂN KHAI LỘ TRÌNH ÔN TẬP CUỐI HK1 (CK1)

Ngày hoàn thành: 29/12/2026  
Phạm vi ưu tiên: **Tiếng Anh 6 & Tiếng Anh 8** (áp dụng đồng bộ tỉ trọng 75/25 & kiểm tra trùng cho cả **Khối 7 & Khối 9** ở các kho dữ liệu chung).

---

## 1. Cân đối lại tỉ trọng Lộ trình & Đề cương về ~75% Unit 4–6 / ~25% Unit 1–3

### 1.1. Tỉ trọng Lộ trình học tập (`src/services/loTrinh.ts` & `src/data/ck1LoTrinhMeta.ts`)

Ở chế độ `ck1`:
- Thứ tự học ưu tiên **Unit 4–6 trước, xen kẽ Unit 1–3**: `CK1_UNIT_ORDER = [4, 5, 1, 6, 2, 3]`, tiếp theo là **Ôn Nói cuối HK1** (Khối 6 & 8) và **Đề thi tổng hợp CK1**.
- Áp dụng `CK1_ACTIVE_STEPS` theo từng mức mục tiêu và chuẩn hóa trọng số (`units >= 4` = `225`, `units <= 3` = `75`) để đảm bảo đồng thời **đúng 75,0% số nhiệm vụ Unit 4–6 / 25,0% Unit 1–3** và **~75% trọng số điểm ôn tập Unit 4–6 / ~25% Unit 1–3**.

| Khối | Mục tiêu | TRƯỚC: Số NV (U4–6 / U1–3) | TRƯỚC: Tỉ trọng khối lượng (U4–6 / U1–3) | SAU: Số NV (U4–6 / U1–3) | SAU: Tỉ trọng chuẩn hóa (U4–6 / U1–3) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Khối 6 | 5 điểm | 18 / 18 (50,0% / 50,0%) | 50,0% / 50,0% | **9 / 3 (75,0% / 25,0%)** | **75,0% / 25,0%** (58,0% / 19,3% toàn kỳ) |
| Khối 6 | 6–7 điểm | 18 / 18 (50,0% / 50,0%) | 50,0% / 50,0% | **12 / 4 (75,0% / 25,0%)** | **74,9% / 25,1%** (52,3% / 17,5% toàn kỳ) |
| Khối 6 | 8 điểm | 18 / 18 (50,0% / 50,0%) | 50,0% / 50,0% | **15 / 5 (75,0% / 25,0%)** | **75,1% / 24,9%** (52,1% / 17,3% toàn kỳ) |
| Khối 6 | 9–10 điểm | 18 / 18 (50,0% / 50,0%) | 50,0% / 50,0% | **18 / 6 (75,0% / 25,0%)** | **75,1% / 24,9%** (47,4% / 15,7% toàn kỳ) |
| Khối 7 | 5 điểm | 18 / 18 (50,0% / 50,0%) | 50,0% / 50,0% | **9 / 3 (75,0% / 25,0%)** | **74,9% / 25,1%** (64,6% / 21,6% toàn kỳ) |
| Khối 7 | 6–7 điểm | 18 / 18 (50,0% / 50,0%) | 50,0% / 50,0% | **12 / 4 (75,0% / 25,0%)** | **75,1% / 24,9%** (57,7% / 19,1% toàn kỳ) |
| Khối 7 | 8 điểm | 18 / 18 (50,0% / 50,0%) | 50,0% / 50,0% | **15 / 5 (75,0% / 25,0%)** | **74,9% / 25,1%** (57,4% / 19,2% toàn kỳ) |
| Khối 7 | 9–10 điểm | 18 / 18 (50,0% / 50,0%) | 50,0% / 50,0% | **18 / 6 (75,0% / 25,0%)** | **75,1% / 24,9%** (51,6% / 17,1% toàn kỳ) |
| Khối 8 | 5 điểm | 18 / 18 (50,0% / 50,0%) | 52,4% / 47,6% | **9 / 3 (75,0% / 25,0%)** | **75,1% / 24,9%** (58,0% / 19,2% toàn kỳ) |
| Khối 8 | 6–7 điểm | 18 / 18 (50,0% / 50,0%) | 52,3% / 47,7% | **12 / 4 (75,0% / 25,0%)** | **74,9% / 25,1%** (52,2% / 17,5% toàn kỳ) |
| Khối 8 | 8 điểm | 18 / 18 (50,0% / 50,0%) | 52,1% / 47,9% | **15 / 5 (75,0% / 25,0%)** | **75,1% / 24,9%** (52,1% / 17,3% toàn kỳ) |
| Khối 8 | 9–10 điểm | 18 / 18 (50,0% / 50,0%) | 52,0% / 48,0% | **18 / 6 (75,0% / 25,0%)** | **74,9% / 25,1%** (47,4% / 15,9% toàn kỳ) |
| Khối 9 | 5 điểm | 18 / 18 (50,0% / 50,0%) | 50,1% / 49,9% | **9 / 3 (75,0% / 25,0%)** | **75,0% / 25,0%** (64,6% / 21,5% toàn kỳ) |
| Khối 9 | 6–7 điểm | 18 / 18 (50,0% / 50,0%) | 50,1% / 49,9% | **12 / 4 (75,0% / 25,0%)** | **75,0% / 25,0%** (57,7% / 19,2% toàn kỳ) |
| Khối 9 | 8 điểm | 18 / 18 (50,0% / 50,0%) | 50,1% / 49,9% | **15 / 5 (75,0% / 25,0%)** | **75,0% / 25,0%** (57,4% / 19,1% toàn kỳ) |
| Khối 9 | 9–10 điểm | 18 / 18 (50,0% / 50,0%) | 50,1% / 49,9% | **18 / 6 (75,0% / 25,0%)** | **74,9% / 25,1%** (51,7% / 17,3% toàn kỳ) |

*(Tỉ trọng các kỳ `gk1`, `gk2`, `ck2` giữ nguyên tương thích hoàn toàn).*

### 1.2. Tỉ trọng Đề cương online & Đề cương tải về (Khối 6 & Khối 8)

- **Đề cương online (`public/de-cuong/ck1-6.json`, `public/de-cuong/ck1-8.json`)**:
  - Tổng cộng **268 câu** mỗi khối (gồm `nghe`: 33 câu — **24 câu Unit 4–6 (72,7%) / 9 câu Unit 1–3 (27,3%)**, khớp 100% file âm thanh `/nghe15/g{6,8}u{1..6}.mp3` nhưng không trùng câu hỏi `nghe15/data.json`; `units bt`: 30 câu; `dang`: 88 câu gồm `d3`=24, `d4`=20, `d5`=20, `d6`=12, `d7`=12; `luyenThi`: 12 câu; `viet`: 8 chủ đề).
- **Đề cương tải về Word/PDF (`public/de-cuong/De-cuong-CK1-Tieng-Anh-{6,8}.{docx,pdf}` & `Dap-an-de-cuong-CK1-Tieng-Anh-{6,8}.{docx,pdf}`)**:
  - Biên soạn lại theo bố cục **5 phần**:
    - Trang đầu: Mục tiêu từng mức điểm, cách học (3 bước), bảng trọng tâm 75% Unit 4–6 / 25% Unit 1–3, lịch ôn mẫu theo ngày.
    - **Phần A – Trọng tâm Unit 4–6 (75% thời lượng)**: 78 câu luyện tập (75,0% của 104 câu phần A+B).
    - **Phần B – Ôn lại Unit 1–3 (25% thời lượng)**: 26 câu luyện tập (25,0% của 104 câu phần A+B).
    - **Phần C – Đề tổng hợp cuối HK1**: 30 câu trắc nghiệm + viết (25/30 câu thuộc Unit 4–6, 5/30 câu thuộc Unit 1–3; tổng 144 câu trong file), đáp án tách sang cuối file / file đáp án riêng.
    - **Phần D – Hướng dẫn luyện Nói hiệu quả** & dẫn chiếu tài liệu `On_Noi_CK1_Anh6_2de_co_dap_an.docx` / `On_Noi_CK1_Anh8_2de_co_dap_an.docx`.

---

## 2. Xử lý triệt để trùng lặp câu hỏi & Cơ chế chống lặp 30 lần gần nhất

### 2.1. Kết quả chạy script kiểm tra tự động (`python scripts/kiem-tra-trung-ck1.py`)

| Khối | Nguồn kiểm tra | TRƯỚC (tổng / duy nhất / trùng nội bộ) | SAU (tổng / duy nhất / trùng nội bộ) |
| :--- | :--- | :--- | :--- |
| **Khối 6** | `ly_thuyet` | 50 / 50 / 0 | **50 / 50 / 0** |
| **Khối 6** | `sgk_bt` | 210 / 128 / 82 | **210 / 210 / 0** |
| **Khối 6** | `quiz15m` | 324 / 324 / 0 | **324 / 324 / 0** |
| **Khối 6** | `decuong_online` | 318 / 318 / 0 | **268 / 268 / 0** |
| **Khối 6** | `official_ck1` | 420 / 244 / Bo1↔Bo2=21, Part3–7=13 | **420 / 320 / Bo1↔Bo2=0, Part3–7=0** |
| **Khối 6** | `decuong_docx` | 383 / 368 / 15 | **144 / 144 / 0** |
| **Khối 6** | **Trùng chéo giữa các nhiệm vụ / Online ↔ Tải về** | **390** | **0** |
| **Khối 7** | `ly_thuyet` / `sgk_bt` / `quiz15m` / **Chéo** | 30(0) / 210(83 trùng) / 324(0) / **105 chéo** | **30(0) / 210(0) / 324(0) / 0 chéo** |
| **Khối 8** | `ly_thuyet` | 40 / 40 / 0 | **40 / 40 / 0** |
| **Khối 8** | `sgk_bt` | 210 / 128 / 82 | **210 / 210 / 0** |
| **Khối 8** | `quiz15m` | 324 / 324 / 0 | **324 / 324 / 0** |
| **Khối 8** | `decuong_online` | 318 / 318 / 0 | **268 / 268 / 0** |
| **Khối 8** | `official_ck1` | 420 / 244 / Bo1↔Bo2=15, Part3–7=18 | **420 / 320 / Bo1↔Bo2=0, Part3–7=0** |
| **Khối 8** | `decuong_docx` | 335 / 320 / 15 | **144 / 144 / 0** |
| **Khối 8** | **Trùng chéo giữa các nhiệm vụ / Online ↔ Tải về** | **393** | **0** |
| **Khối 9** | `ly_thuyet` / `sgk_bt` / `quiz15m` / **Chéo** | 50(5 trùng) / 210(80 trùng) / 324(0) / **108 chéo** | **50(0) / 210(0) / 324(0) / 0 chéo** |

- Ngoài ra đã kiểm tra chéo phần Nghe `public/nghe15/data.json` ↔ `public/de-cuong/ck1-{6,8}.json`: **0 câu trùng** (30 câu nghe15 vs 33 câu đề cương CK1 mỗi khối 6, 8).

### 2.2. Mã hash & Chống lặp trong 30 lần làm gần nhất (`src/services/questionHistoryService.ts`)

- Mỗi câu hỏi được băm chuẩn hóa (`hashQuestionContent`).
- Lịch sử làm bài của từng học sinh (`localStorage`, tối đa **30 lượt gần nhất**) được ghi nhận tại:
  - `src/components/OnlineExamPortal.tsx` (kèm nút **"Sinh đề mới (không trùng)"** ghép đề CK1 mới ~75% Unit 4–6 / ~25% Unit 1–3 từ ngân hàng chưa gặp; hết pool ưu tiên câu ít gặp nhất).
  - `src/components/Quiz15PhutPortal.tsx` (`pickLeastSeenCode`).
  - `src/components/OnlineQuizPortal.tsx` & `src/components/TextbookExercisePortal.tsx` (ghi lịch sử và ưu tiên chọn lại câu chưa gặp trong 30 lượt khi làm lại).

---

## 3. Giao diện Lộ trình CK1, Hộp "Trọng tâm cuối kỳ 1", Thẻ 4 dòng & "Cách ôn Nói hiệu quả"

1. **Khối "Trọng tâm cuối kỳ 1" (`src/components/LoTrinh.tsx`)**:
   - Hiển thị ngay đầu lộ trình CK1 với tỉ trọng thực tế (`75% Unit 4–6` vs `25% Unit 1–3`), tóm tắt từ vựng – ngữ pháp – phát âm trọng tâm từng khối, và nút gập/mở **"Gợi ý lịch ôn theo ngày đến hết đợt thi"**.
2. **Thẻ nhiệm vụ 4 dòng rõ ràng (`src/components/LoTrinh.tsx`, `src/components/DeCuongKy.tsx`, `src/data/ck1LoTrinhMeta.ts`)**:
   - Mỗi thẻ nhiệm vụ đều hiển thị đủ 4 mục: **Mục tiêu**, **Cần làm**, **Gợi ý**, **Đạt khi**.
3. **Khối "Cách ôn Nói hiệu quả" (`src/components/OnNoiCk1.tsx`, `public/data/ck1StudyGuides.json`, và Phần D file `.docx/.pdf`)**:
   - Hướng dẫn lịch 10 phút/ngày, công thức trả lời **`Trả lời + 1 chi tiết + lý do (because…)`**, bộ câu *"mua thời gian"* (`"Let me think…"`, `"Well, …"`, `"Can you repeat, please?"`), ưu tiên nói chậm rõ, bám ảnh gợi ý trước, hướng tới mức đạt **≥ 1,5/2 điểm**.

---

## 4. Kiểm thử kỹ thuật & Giao diện Mobile 390px

- `npm.cmd run typecheck`: **0 lỗi** (`tsc --noEmit -p tsconfig.app.json`).
- `npm.cmd run build`: **Thành công** (1.670 modules transformed, build xong trong 53,40s).
- **Chạy thử local (`http://localhost:5173/hocsinh`) ở khổ điện thoại `390×844` px** cho tài khoản học sinh thử nghiệm **Khối 6 (`hs6test390`, lớp `6A1`, mục tiêu 8 điểm)** và **Khối 8 (`hs8test390`, lớp `8A1`, mục tiêu 8 điểm)**:
  - Không tràn ngang ở tất cả màn hình (`scrollWidth` 382px ≤ `innerWidth` 390px, 0 phần tử tràn).
  - Hiển thị đầy đủ hộp **"Trọng tâm cuối kỳ 1"**, tỉ trọng **75,1% Unit 4–6 / 24,9% Unit 1–3** (15 nhiệm vụ trọng tâm + 5 nhiệm vụ ôn lại), lịch ôn theo ngày, thứ tự Unit 4, 5, 1, 6, 2, 3 và đủ 4 dòng **Mục tiêu / Cần làm / Gợi ý / Đạt khi** trên thẻ nhiệm vụ.
  - Tab **Ôn nói CK1** hiển thị hộp **"Cách ôn Nói hiệu quả (10 phút mỗi ngày)"** đúng cả Lớp 6 và Lớp 8.
  - Tab **Đề cương** hiển thị 75% Unit 4–6 trước, 25% Unit 1–3 sau; tất cả 8 đường dẫn tải về (`.docx` & `.pdf` kèm `?v=4` cho Đề cương và Đáp án Lớp 6, Lớp 8) đều trả về **HTTP 200** với dung lượng khớp file đã tạo:
    - `public/de-cuong/De-cuong-CK1-Tieng-Anh-6.docx` (65.794 bytes) & `.pdf` (373.021 bytes)
    - `public/de-cuong/Dap-an-de-cuong-CK1-Tieng-Anh-6.docx` (41.242 bytes) & `.pdf` (174.230 bytes)
    - `public/de-cuong/De-cuong-CK1-Tieng-Anh-8.docx` (66.397 bytes) & `.pdf` (378.798 bytes)
    - `public/de-cuong/Dap-an-de-cuong-CK1-Tieng-Anh-8.docx` (41.680 bytes) & `.pdf` (177.939 bytes)
  - Tab **Kiểm tra** hiển thị nút **"Sinh đề mới (không trùng)"** (bấm sinh được `"ĐỀ TỔNG HỢP CK1 MỚI, 36 câu, 60 phút"`; ghi chú nhỏ: dòng tiêu đề phụ phía trên lưới mã vẫn giữ chữ `"Đang chọn: Mã 601"` sau khi sinh đề mới, thẻ đề bên dưới cập nhật đúng sang đề mới).

---

## 5. Danh sách các file liên quan đã sửa / thêm mới

### Mã nguồn & Dữ liệu ứng dụng
- `src/data/ck1LoTrinhMeta.ts` *(mới)*
- `src/services/questionHistoryService.ts` *(mới)*
- `src/services/loTrinh.ts`
- `src/components/LoTrinh.tsx`
- `src/components/DeCuongKy.tsx`
- `src/components/DeCuongCk1.tsx`
- `src/components/OnNoiCk1.tsx`
- `src/components/OnlineExamPortal.tsx`
- `src/components/OnlineQuizPortal.tsx`
- `src/components/Quiz15PhutPortal.tsx`
- `src/components/TextbookExercisePortal.tsx`
- `src/data/lyThuyet.ts`
- `src/data/textbookExercisesData.ts`
- `public/data/ck1StudyGuides.json`
- `public/data/officialExams_ck1.json`
- `public/de-cuong/ck1-6.json`
- `public/de-cuong/ck1-8.json`

### Đề cương tải về & Script kiểm tra & Báo cáo
- `public/de-cuong/De-cuong-CK1-Tieng-Anh-6.docx`, `public/de-cuong/De-cuong-CK1-Tieng-Anh-6.pdf`
- `public/de-cuong/Dap-an-de-cuong-CK1-Tieng-Anh-6.docx`, `public/de-cuong/Dap-an-de-cuong-CK1-Tieng-Anh-6.pdf`
- `public/de-cuong/De-cuong-CK1-Tieng-Anh-8.docx`, `public/de-cuong/De-cuong-CK1-Tieng-Anh-8.pdf`
- `public/de-cuong/Dap-an-de-cuong-CK1-Tieng-Anh-8.docx`, `public/de-cuong/Dap-an-de-cuong-CK1-Tieng-Anh-8.pdf`
- `scripts/kiem-tra-trung-ck1.py` *(mới)*
- `BAO-CAO-LO-TRINH-CK1.md` *(file báo cáo này)*
