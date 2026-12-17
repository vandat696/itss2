# Kiến trúc Michii

```mermaid
flowchart LR
  UI[App Router và biểu mẫu] --> UseCases[Actions và truy vấn theo module]
  UseCases --> Domain[Quy tắc đánh giá và cột mốc]
  UseCases --> Repository[Prisma và kho CV cục bộ]
  Repository --> PostgreSQL
```

Các module hồ sơ, tuyển dụng, đánh giá, hành trình và cột mốc dùng chung một tiến trình Next.js. Các trang điều phối dữ liệu và giao diện. Server Actions và Route Handlers dùng chung phần kiểm tra và ghi dữ liệu theo từng chức năng.

`CareerJourney` nhóm các cột mốc theo mục tiêu. `Milestone.journeyId` để trống với cột mốc cũ hoặc cột mốc tạo từ nhật ký chung. Cột mốc tạo từ kết quả có thể lưu thêm `assessmentId` để mở bản đối chiếu tương ứng. Khi ghi nhận hoàn thành, trạng thái cột mốc và bản ghi trong nhật ký được lưu trong cùng transaction.

Module `applications` bổ sung quản lý đơn ứng tuyển. `JobApplication` lưu thông tin công việc, trạng thái, lịch hẹn và ghi chú; liên kết tùy chọn một-một với `JobPosting`. `ApplicationEvent` lưu bản chụp trạng thái và ghi chú lúc tạo/đổi trạng thái trong cùng transaction. Xóa đơn cascade các sự kiện; xóa JD chỉ bỏ liên kết, giữ đơn. Ngày nộp/theo dõi là chuỗi lịch; lịch phỏng vấn chuyển từ UTC+7 sang UTC khi lưu và đổi lại khi hiển thị. Không có tác vụ gửi hồ sơ, email hay thông báo nền.

MatchingService đóng gói chính sách đối chiếu. Hàm tính điểm và quy tắc chuyển trạng thái cột mốc là logic thuần, kiểm thử được mà không cần SQLite. Cấu trúc này giữ trách nhiệm riêng và cho phép thay thuật toán qua hợp đồng đầu vào và đầu ra. Các thao tác CRUD dùng Prisma trực tiếp trong lớp hạ tầng/thao tác máy chủ để giảm số lớp phải duy trì.

Kỹ năng và lịch rảnh là JSON có cấu trúc, thuộc hồ sơ duy nhất của bản demo. Điểm xuất phát lưu riêng tại sự kiện `BASELINE`, cùng bản chụp của lần xác nhận đầu tiên. Thành quả cột mốc liên kết một-một với cột mốc, lưu trong transaction và được giữ lại sau khi xóa cột mốc. Kết quả lưu cả bản chụp tiêu chí để có thể xem lại sau khi sửa JD. Bản ghi tiến độ lưu lịch sử, kể cả khi cột mốc đã bị xóa. CV có mã lưu trữ riêng và metadata trong PostgreSQL.

`backend/jobs/JobRequirementExtraction.ts` là bộ quy tắc thuần được dùng bởi `POST /api/jobs/extract`. Nó xử lý văn bản do người dùng dán. Gợi ý giữ đoạn trích và yêu cầu kiểm tra; Server Action xác minh cờ `reviewed` của mọi yêu cầu có `sourceText` trước khi xác nhận JD. `JobPosting.jdText` giữ nội dung gốc. Thay đổi nội dung hoặc nguồn tạo phiên bản JD mới. JSON `MatchAssessment.items` lưu giải thích, bằng chứng hồ sơ, cách xác nhận tự động/thủ công và đoạn trích tại thời điểm đánh giá. Các trường mới là tùy chọn khi đọc bản lưu cũ để giữ tương thích.
