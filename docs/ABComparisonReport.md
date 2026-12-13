# Báo cáo Tổng hợp So sánh Phương án A vs Phương án B (Task 23)

## 1. Kết quả kiểm thử hồi quy Phương án B (nhánh `team-B`)

| Hạng mục kiểm thử | Lệnh thực thi | Kết quả |
| --- | --- | --- |
| Kiểm tra tài nguyên Landing | `npm run check` | **PASS** — hợp lệ tài nguyên cục bộ, anchor, ID duy nhất |
| ESLint | `npm run lint` | **PASS** — 0 lỗi, 0 cảnh báo |
| TypeScript & Next Typegen | `npm run typecheck` | **PASS** — 0 lỗi kiểu dữ liệu |
| Unit & Component Tests | `npm test` | **PASS** — 23/23 file test, **62/62** test case đạt |
| Production Build | `npm run build` | **PASS** — biên dịch thành công toàn bộ 16 route UI & API |
| Prisma Migration & Seed | `npm run db:setup` | **PASS** — đã áp dụng migration `20261203000000_plan_b_foundation` lên Neon PostgreSQL và nạp thành công 5 JD mẫu dùng chung |

## 2. So sánh Phương án A vs Phương án B trên cùng thước đo

| Tiêu chí so sánh | Phương án A (nhánh `main` — ~42h) | Phương án B (nhánh `team-B` — ~59h) |
| --- | --- | --- |
| **Cách ly dữ liệu & Reset test** | Một hồ sơ mặc định (`student`), chưa có công cụ reset nhanh theo phiên. | Hồ sơ tách biệt (`student-plan-b`), khóa lưu trình duyệt `michii_plan_b:`, có `POST /api/plan-b/reset` giữ nguyên 5 JD mẫu. |
| **Hồ sơ & Trích xuất CV** | Nhập tay + lưu PDF gốc (chưa trích xuất nội dung), chưa tách lịch học cố định & số buổi/tuần. | Nhập tay đầy đủ (kèm lịch học cố định, giờ rảnh, số buổi 0–7, bước xác nhận) + trích xuất PDF (có text) & DOCX, chuẩn hóa từ điển kỹ năng, cảnh báo PDF scan. |
| **Mốc xuất phát ban đầu** | `ProgressRecord` có thể tạo thêm mốc `BASELINE` thứ 2 khi tải CV lần đầu sau khi đã nhập tay. | Bảng `BaselineProfile` có ràng buộc duy nhất (`@unique`) và bất biến, không bị ghi đè khi cập nhật hồ sơ/tải CV sau này. |
| **Quản lý JD & Trích xuất** | 3 JD mẫu, trích xuất trên trình duyệt, form dọc. | 5 JD mẫu dùng chung, `GET/POST /api/jobs` chống trùng lặp + kiểm tra URL, `POST /api/jobs/extract`, màn hình xác nhận điều kiện **song song 2 cột** với JD gốc. |
| **Chuẩn hóa & Đối chiếu** | Khớp chính xác theo chuỗi viết thường, chưa xử lý từ đồng nghĩa (`ReactJS` vs `React`), chưa tách cảnh báo trùng lịch học. | Chuẩn hóa từ điển alias kỹ năng & ngành, tách bạch `UNKNOWN` (thiếu dữ liệu) với `GAP`, kiểm tra trùng lịch học + ca sát giờ + số buổi tách riêng khỏi điểm tổng. |
| **Khám phá JD (Luồng 1)** | Danh sách phẳng theo bộ lọc, người dùng tự chọn từng JD để đánh giá. | Gợi ý xếp hạng theo `%` phù hợp tham khảo kèm lý do & cảnh báo lịch; tách riêng nhóm `"Chưa xác định"` (không ép về `0%`), vẫn tự do chọn bất kỳ JD nào. |
| **Kết quả & Lịch sử** | Hiển thị 3 nhóm kết quả, lưu lịch sử theo revision nhưng chưa có giao diện so sánh 2 lần đối chiếu. | Nêu rõ `%` **không phải xác suất trúng tuyển**, nút Xem thêm/Thu gọn trích dẫn JD trên mobile, lưu bản đối chiếu theo ngày không ghi đè + bảng so sánh 2 bản bất kỳ. |
| **Mục tiêu & Tiến bộ (Luồng 2)** | Tạo từng cột mốc thủ công hoặc điền sẵn tiêu đề đơn lẻ; thống kê tiến độ gộp trong mục đóng mở. | Tự động gợi ý cột mốc (Học kỹ năng / Dự án / Sửa CV / Làm rõ) kèm lý do & tiêu chí đo lường; chọn/điều chỉnh chống trùng, không tự hoàn thành; Form thành quả có URL minh chứng + Growth Timeline theo ngày + Bảng tiến bộ cá nhân so với mốc gốc. |

### Thước đo từ buổi User Test A/B (Chờ điền số liệu thực tế từ `docs/ABTestProtocol.md`)

| Thước đo | Phương án A | Phương án B | Ghi chú diễn giải |
| --- | --- | --- | --- |
| Cỡ mẫu thực tế (`n`) | _[Chờ buổi test]_ | _[Chờ buổi test]_ | Cùng nhóm người dùng, có đảo thứ tự A→B / B→A |
| Tỷ lệ hoàn thành kịch bản (%) | _[Chờ buổi test]_ | _[Chờ buổi test]_ | Tính trên 5 bước T1–T5 |
| Thời gian thao tác trung bình (giây) | _[Chờ buổi test]_ | _[Chờ buổi test]_ | Cần tách thời gian đọc thêm thông tin gợi ý |
| Số lần phải quay lại chỉnh sửa | _[Chờ buổi test]_ | _[Chờ buổi test]_ | — |
| Điểm Độ dễ hiểu (1–5) | _[Chờ buổi test]_ | _[Chờ buổi test]_ | — |
| Điểm Mức độ tự tin (1–5) | _[Chờ buổi test]_ | _[Chờ buổi test]_ | — |
| Điểm Động lực phát triển (1–5) | _[Chờ buổi test]_ | _[Chờ buổi test]_ | — |

## 3. Lưu ý phương pháp luận khi đánh giá A/B

1. **Chênh lệch nhân lực phát triển (42h vs 59h)**: Phương án B có tổng khối lượng ước lượng cao hơn ~40% so với Phương án A (59h so với 42h). Do đó, nếu Phương án B đạt điểm cảm nhận cao hơn ở một số khía cạnh (như gợi ý mục tiêu hoặc trực quan hóa tiến bộ), cần tách bạch đâu là hiệu quả đến từ **ý tưởng thiết kế trải nghiệm** và đâu là hiệu quả đến từ **mức độ đầu tư tính năng nhiều hơn**.
2. **Cỡ mẫu nhỏ**: Trong khuôn khổ MVP môn học, số lượng người tham gia thử nghiệm có giới hạn nên kết quả định lượng chỉ mang tính tham khảo định hướng, cần kết hợp chặt chẽ với quan sát định tính (phản hồi bằng lời, điểm người dùng lúng túng, thao tác nhầm).

## 4. Nhận xét điểm mạnh và điểm yếu của từng phương án

### Phương án A
- **Điểm mạnh**:
  - Giao diện tinh gọn, ít bước thiết lập ban đầu; phù hợp với người dùng đã biết rõ công việc muốn đối chiếu.
  - Chi phí xây dựng và bảo trì thấp hơn (42h), tập trung nhanh vào luồng cốt lõi đối chiếu JD + theo dõi đơn ứng tuyển.
- **Điểm yếu**:
  - Chưa hỗ trợ trích xuất CV hay chuẩn hóa tên kỹ năng đồng nghĩa, dễ gây đánh giá sai lệch khi cách viết khác nhau (`ReactJS` vs `React`).
  - Không có gợi ý xếp hạng JD và gợi ý cột mốc có tiêu chí đo lường nên sinh viên mới dễ lúng túng ở bước "chọn việc gì làm tiếp theo".
  - Thiếu kiểm tra xung đột lịch học riêng biệt và chưa có so sánh trực tiếp giữa hai lần đối chiếu.

### Phương án B
- **Điểm mạnh**:
  - Dẫn dắt xuyên suốt hai luồng rõ ràng: từ **khám phá JD phù hợp có cảnh báo lịch** đến **chuyển hóa kỹ năng thiếu thành cột mốc + Timeline thành quả + Tiến bộ so với mốc gốc**.
  - Minh bạch cao: tách riêng nhóm `"Chưa xác định"` khỏi `0%`, nhấn mạnh `%` không phải xác suất trúng tuyển và số mục tiêu không đồng nghĩa năng lực tuyển dụng.
  - Chuẩn hóa từ điển kỹ năng, xử lý ca sát giờ chính xác, bảo toàn mốc gốc bất biến và hỗ trợ reset sạch cho kiểm thử.
- **Điểm yếu / Đánh đổi**:
  - Mật độ thông tin và số bước thao tác trên mỗi màn hình nhiều hơn (xác nhận hồ sơ, xem song song JD, chọn mục tiêu, ghi nhận thành quả) — có thể tạo cảm giác dài hơn với người dùng chỉ muốn kiểm tra nhanh một JD.
  - Chi phí phát triển và kiểm thử cao hơn (59h), đòi hỏi duy trì từ điển kỹ năng và bộ quy tắc trích xuất để không bị lỗi thời.
