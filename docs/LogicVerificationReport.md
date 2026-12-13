# Báo cáo Kiểm thử & Khắc phục Logic (Task 21)

## 1. Các lỗi biên đã phát hiện và khắc phục

| # | Phạm vi | Vấn đề phát hiện khi rà soát / kiểm thử | Nguyên nhân | Cách khắc phục | Trạng thái |
| --- | --- | --- | --- | --- | --- |
| 1 | Trích xuất điều kiện JD (`JobRequirementExtraction.ts`) | Dòng lịch có đơn vị tần suất như `3 buổi/tuần` bị đánh dấu nhầm là câu lựa chọn mơ hồ (`UNCLEAR`). | Regex dấu `/` (`[a-z]\s*\/\s*[a-z]`) khớp chuỗi `buoi/tuan`. | Loại trừ các cụm đơn vị `buoi/tuan`, `ca/tuan`, `ngay/tuan`, `gio/tuan` trước khi kiểm tra lựa chọn mơ hồ; vẫn giữ `Java/Python` là `UNCLEAR`. | Đã khắc phục & có unit test |
| 2 | Kiểm tra lịch làm việc (`ScheduleMatcher.ts`) | Hồ sơ đã có `classSchedule` ở ngày khác nhưng để trống `availability` lại trả về `COMPATIBLE` thay vì `NEEDS_CONFIRMATION`. | Điều kiện `missingAvailabilityCheck` yêu cầu đồng thời `classSchedule.length === 0`. | Bỏ ràng buộc `classSchedule.length === 0`; khi JD có ca cụ thể mà `availability` trống thì luôn trả về `NEEDS_CONFIRMATION` kèm lý do rõ ràng. | Đã khắc phục & có unit test |
| 3 | Kiểm tra lịch sát giờ (`ScheduleMatcher.ts`) | Ca làm việc kết thúc đúng giờ bắt đầu ca học (ví dụ `07:00–09:00` và `09:00–12:00`) không được báo trùng lịch. | Đảm bảo dùng phép so sánh chặt `a.start < b.end && b.start < a.end`. | Xác minh đầy đủ các trường hợp biên ca sát giờ đầu/cuối và nhiều khoảng rảnh liền kề. | Đã xác minh & có unit test |
| 4 | Chống trùng lặp mục tiêu (`GoalSuggestionEngine.ts`) | Hai mục tiêu trùng tên nhưng có nhiều khoảng trắng liên tiếp bên trong (ví dụ `"Học  React"` và `"Học React"`) không bị bắt trùng. | `plainText()` chỉ trim hai đầu mà không gộp nhiều khoảng trắng nội bộ. | Thêm chuẩn hóa `.replace(/\s+/g, " ")` trong `isDuplicateMilestone()`. | Đã khắc phục & có unit test |

## 2. Kết quả kiểm thử trường hợp biên

Tất cả các trường hợp biên đều được khóa bằng bộ test tự động trong [PlanBEdgeCases.test.ts](file:///C:/Users/Thai%20Duong/Desktop/itss2/tests/unit/PlanBEdgeCases.test.ts) cùng toàn bộ 22 test suite Vitest:
- **Thiếu dữ liệu / hồ sơ rỗng / chuỗi chỉ gồm khoảng trắng**: `percent = null` (`"Chưa xác định"`), không biến thành `0%` hoặc `GAP`.
- **Ca sát giờ nhau**: không báo trùng lịch; lịch lệch 1 phút (`09:01` vs `09:00`) báo `CONFLICT` kèm lý do cụ thể.
- **Tách nhóm JD `"Chưa xác định"`**: tách riêng hoàn toàn khỏi danh sách đã xếp hạng.
- **Mục tiêu trùng lặp**: phát hiện chính xác theo tên chuẩn hóa (bỏ dấu, không phân biệt hoa thường, gộp khoảng trắng) và theo cặp `targetSkill + type + jobId` đã chuẩn hóa alias.

## 3. Hạn chế / Lỗi tồn đọng đã ghi nhận
- Trích xuất PDF không hỗ trợ OCR ảnh cho file PDF scan (đã có cảnh báo rõ ràng hướng dẫn người dùng nhập/chỉnh sửa thủ công).
- Trích xuất JD qua URL phụ thuộc việc trang tuyển dụng đích không chặn truy cập máy chủ; nếu bị chặn hệ thống sẽ báo người dùng dán trực tiếp nội dung JD gốc.
- Từ điển kỹ năng hiện bao phủ các kỹ năng phổ biến ngành CNTT/ICT/Tự động hóa/Dữ liệu; kỹ năng đặc thù ngoài từ điển vẫn được giữ nguyên để đối chiếu chính xác theo tên chuẩn hóa không phân biệt hoa thường.
