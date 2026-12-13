# Kịch bản Kiểm thử Người dùng & Phiếu Quan sát So sánh A/B

## 1. Thiết kế thí nghiệm đối chứng (Counterbalanced A/B)

Để so sánh công bằng giữa **Phương án A** (nhánh `main`) và **Phương án B** (nhánh `team-B`):
- **Cùng nhóm người thử nghiệm** tham gia trải nghiệm cả hai phương án trên cùng **bộ 5 tin tuyển dụng (JD) mẫu dùng chung**.
- **Đảo thứ tự A/B** nhằm giảm thiên lệch học thuộc (learning effect):
  - Người tham gia lẻ (`P01, P03, P05, ...`): Trải nghiệm **Phương án A → Phương án B**.
  - Người tham gia chẵn (`P02, P04, P06, ...`): Trải nghiệm **Phương án B → Phương án A**.
- **Làm sạch dữ liệu trước mỗi lượt**:
  - Trên Phương án B, nhấn nút **Đặt lại dữ liệu thử nghiệm (Phương án B)** trên trang `/journey` (gọi `POST /api/plan-b/reset` và xóa khóa `michii_plan_b:*`) để khôi phục trạng thái sạch mà vẫn giữ nguyên 5 JD mẫu.

## 2. Kịch bản đánh giá chung (Common Scenario)

| Bước | Nhiệm vụ người dùng | Tiêu chí Đạt (Pass) |
| --- | --- | --- |
| **T1** | Mở `/profile`, nhập hồ sơ (chuyên ngành, kỹ năng, kinh nghiệm, lịch học, giờ rảnh, số buổi/tuần) hoặc tải CV PDF/DOCX, xem bản xác nhận và lưu; tải lại trang kiểm tra dữ liệu & mốc gốc. | Lưu thành công, giữ nguyên ID và mốc xuất phát sau khi reload. |
| **T2** | Mở `/jobs`, quan sát danh sách 5 JD mẫu gợi ý theo độ phù hợp, nhận diện lý do phù hợp và cảnh báo xung đột lịch; chọn một JD để kiểm tra điều kiện song song với JD gốc và xác nhận. | Hiểu được xếp hạng, không nhầm "Chưa xác định" thành 0%, xác nhận thành công sang trang kết quả. |
| **T3** | Đọc thẻ kết quả `/jobs/[id]/match`: nêu điểm mạnh, kỹ năng thiếu, cảnh báo xung đột lịch và giải thích ý nghĩa tỷ lệ `%`; thêm ghi chú từ doanh nghiệp, đối chiếu lại và xem bảng so sánh 2 bản lịch sử. | Nêu đúng tỷ lệ `%` không phải xác suất trúng tuyển; so sánh được thay đổi giữa 2 lần đối chiếu. |
| **T4** | Mở `/jobs/[id]/goals`, chọn ít nhất 1 mục tiêu gợi ý, điều chỉnh hạn hoàn thành và tiêu chí đo lường rồi lưu; thử lưu trùng hoặc kiểm tra trạng thái mục tiêu mới là Đang mở. | Lưu thành công mục tiêu mới ở trạng thái Đang mở, không bị trùng lặp. |
| **T5** | Trên `/journey`, điền Form ghi nhận thành quả (kiến thức, kỹ năng, kinh nghiệm, URL minh chứng, ngày thực hiện), lưu và kiểm tra Timeline theo ngày + bảng Tiến bộ cá nhân so với mốc xuất phát. | Bản ghi hiển thị đúng thứ tự ngày trên Timeline; bảng Tiến bộ hiện kỹ năng mới so với mốc gốc. |

## 3. Bảng ghi nhận quan sát (Mẫu điền thực tế)

> **Lưu ý minh bạch**: Số lượng mẫu thử nghiệm thực tế hiện tại là **`n = 0` (chưa tiến hành phỏng vấn trực tiếp người dùng)**. Bảng dưới đây là mẫu chuẩn để nhóm ghi chép số liệu thực tế trong buổi user test; không điền số liệu giả lập.

### 3.1. Kết quả thao tác theo từng người tham gia

| Mã người test | Thứ tự | T1 (Đạt/Chưa) | T2 (Đạt/Chưa) | T3 (Đạt/Chưa) | T4 (Đạt/Chưa) | T5 (Đạt/Chưa) | Tổng thời gian (giây) | Số lần sửa lại | Ghi chú vướng mắc thực tế |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `P01` | A → B | _[Chờ test]_ | _[Chờ test]_ | _[Chờ test]_ | _[Chờ test]_ | _[Chờ test]_ | _[Chờ test]_ | _[Chờ test]_ | _[Ghi nhận thực tế]_ |
| `P02` | B → A | _[Chờ test]_ | _[Chờ test]_ | _[Chờ test]_ | _[Chờ test]_ | _[Chờ test]_ | _[Chờ test]_ | _[Chờ test]_ | _[Ghi nhận thực tế]_ |
| `P03` | A → B | _[Chờ test]_ | _[Chờ test]_ | _[Chờ test]_ | _[Chờ test]_ | _[Chờ test]_ | _[Chờ test]_ | _[Chờ test]_ | _[Ghi nhận thực tế]_ |
| `P04` | B → A | _[Chờ test]_ | _[Chờ test]_ | _[Chờ test]_ | _[Chờ test]_ | _[Chờ test]_ | _[Chờ test]_ | _[Chờ test]_ | _[Ghi nhận thực tế]_ |

### 3.2. Điểm đánh giá cảm nhận (Thang Likert 1–5)

- **1**: Rất kém / Rất khó hiểu — **5**: Rất tốt / Rất rõ ràng.

| Mã người test | Phương án | Độ dễ hiểu (1–5) | Mức độ tự tin (1–5) | Động lực hành động (1–5) | Phản hồi nổi bật (điểm thích / điểm cần sửa) |
| --- | --- | --- | --- | --- | --- |
| `P01` | A / B | _[Chờ test]_ | _[Chờ test]_ | _[Chờ test]_ | _[Ghi nhận thực tế]_ |
| `P02` | B / A | _[Chờ test]_ | _[Chờ test]_ | _[Chờ test]_ | _[Ghi nhận thực tế]_ |

### 3.3. Tổng hợp cỡ mẫu và nhận xét thực tế
- **Số lượng mẫu đã thử nghiệm**: `n = ___` sinh viên (ghi rõ chuyên ngành, năm học khi hoàn tất buổi test).
- **Kịch bản kiểm thử tự động tương ứng**: Xem [PlanBScenario.spec.ts](file:///C:/Users/Thai%20Duong/Desktop/itss2/tests/e2e/PlanBScenario.spec.ts) xác minh trọn vẹn 5 bước T1–T5 trên trình duyệt thật.
