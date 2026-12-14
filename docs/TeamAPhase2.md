# Michii · Bàn giao MVP Phase 2 team A

Mã nguồn dựa trên nhánh `main` tại commit `6ea4ae2`. Các thay đổi liên quan trên `HDuong` được đối chiếu với cấu trúc frontend/backend hiện tại. Mã và migration nằm trong gói bàn giao, cùng dữ liệu tuyển dụng mẫu có sẵn trong seed.

Bắt đầu từ [hướng dẫn chạy](../README.md). Hai luồng chính là **Hồ sơ → Tuyển dụng → Đối chiếu → Lịch sử** và **Hành trình → Cột mốc → Thành quả → Tiến bộ**. Có thể tạo mục tiêu hoặc ghi lại câu hỏi từ kết quả đối chiếu. Các màn hình dùng nhận diện Michii, bố cục tối giản, nhãn biểu mẫu rõ và điều hướng bàn phím theo hướng dẫn của [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/a1f412b).

## Đối chiếu với bảng công việc

| Mã | Tên thực hiện | Nội dung bàn giao |
| --- | --- | --- |
| A01 | Mô hình dữ liệu và giao diện API | Tách phần xử lý theo chức năng, bổ sung migration cho số buổi, bản chụp ban đầu, tiêu chí cột mốc và thành quả. |
| A02 | Điều hướng và thành phần giao diện dùng chung | Nối Hồ sơ, Tuyển dụng, Đối chiếu và Hành trình. Nhãn trường, thông báo lỗi, trạng thái chờ và bố cục co giãn. |
| A03 | Đọc, tạo và cập nhật hồ sơ | API hồ sơ có kiểm tra dữ liệu. Lưu chuyên ngành, kỹ năng, kinh nghiệm, ca rảnh và số buổi có thể làm. |
| A04 | Đọc CV PDF và duyệt dữ liệu gợi ý | Xem trước chuyên ngành, kỹ năng, kinh nghiệm và dự án từ PDF có chữ. Có thể điền vào các trường trống rồi sửa trước khi lưu. |
| A05 | Lưu và đọc điểm xuất phát | Giữ bản chụp của lần xác nhận đầu tiên khi sửa hồ sơ hoặc tải CV mới. Có API đọc riêng. |
| A06 | Tìm kiếm và lọc theo điều kiện lịch | Tìm vị trí và doanh nghiệp, lọc chuyên ngành, loại việc, kỹ năng, ngày làm và lịch rảnh trong hồ sơ. Hiển thị lịch và nguồn của tin. |
| A07 | Trích xuất điều kiện từ văn bản JD | API gợi ý tiêu chí và trích dẫn nguồn. Nhận diện kỹ năng, ngành, kinh nghiệm, ngày giờ và số buổi. |
| A08 | Nhập nguồn, duyệt và bổ sung JD | Lưu URL làm nguồn, dán nội dung cần phân tích, xác nhận hoặc sửa từng tiêu chí và chuyển đến đối chiếu. |
| A09 | API quản lý cột mốc | Đọc, tạo, sửa, xóa và hoàn thành cột mốc. Xác thực dữ liệu và ID liên kết. |
| A10 | Lập kế hoạch cột mốc | Có mẫu CV, học kỹ năng và làm dự án, cùng nghề nghiệp hướng tới, tiêu chí hoàn thành, hạn và trạng thái. |
| A11 | Đối chiếu hồ sơ và yêu cầu đã xác nhận | Kết quả theo từng tiêu chí, gồm đạt, còn thiếu và cần xác nhận. Tỷ lệ tham khảo dùng các tiêu chí đủ dữ liệu. |
| A12 | Lưu và chỉnh sửa thành quả | Lưu kiến thức, kỹ năng, kinh nghiệm, kết quả dự án và liên kết cột mốc. Sửa thành quả cập nhật bản ghi hiện có. |
| A13 | Lưu lịch sử theo phiên bản | Khi cập nhật JD hoặc hồ sơ, lần đối chiếu mới có bản ghi riêng. API lấy lịch sử theo tin. |
| A14 | Xem lý do và so sánh kết quả | Hiển thị ba nhóm kết quả, căn cứ, số tiêu chí đủ dữ liệu và hai lần đối chiếu liên tiếp. |
| A15 | Hiển thị tiến bộ từ điểm xuất phát | So sánh kỹ năng, kinh nghiệm và dự án trong hồ sơ, hiển thị kỹ năng luyện qua cột mốc và tỷ lệ cột mốc hoàn thành. |
| A16 | Kiểm thử quy tắc đối chiếu | Kiểm thử tỷ lệ theo trọng số, dữ liệu thiếu, số buổi chưa rõ và ca bị gián đoạn. |
| A17 | Kiểm thử thao tác và bố cục | Kiểm thử biểu mẫu, điều hướng, trạng thái lỗi, bàn phím và các độ rộng từ 375 đến 1440 px. |
| A18 | Kiểm thử cột mốc và thành quả | Kiểm tra bản nháp, tạo/sửa/xóa, hoàn thành, cập nhật thành quả và giữ nguyên điểm xuất phát. |
| A19 | Tích hợp và kiểm thử MVP | Chạy build, kiểm thử với PostgreSQL và Chromium, xác minh migration và dữ liệu tuyển dụng mẫu. |
| A20 | Nối hai luồng từ JD đến tiến bộ | Tạo cột mốc từ một yêu cầu cần bổ sung hoặc một câu hỏi cần làm rõ. Kiểm tra liên kết và dữ liệu khi tải lại. |

[Nguồn công việc team A](https://docs.google.com/spreadsheets/d/1kfGO5OzJI_aBhAogwVZKyxvwgjKw3Vl2Ob1EKngg9PU/edit?gid=349521862#gid=349521862)

## Quy tắc nghiệp vụ

- PDF được đọc cục bộ trên máy chủ, tối đa 5 MB và 12 trang cho phần gợi ý. PDF scan cần được nhập tay. Kinh nghiệm tính theo số tháng và lịch rảnh cần được sinh viên tự xác nhận.
- URL JD được lưu dưới dạng nguồn tham chiếu. Để phân tích, người dùng dán đoạn văn bản cần xử lý. Các cách diễn đạt còn mơ hồ giữ trạng thái **Cần xác nhận**.
- Bộ lọc **Phù hợp lịch rảnh trong hồ sơ** cần ít nhất một điều kiện lịch bắt buộc có thể đối chiếu. Ca cố định phải được phủ trọn, các khoảng rảnh liền kề có thể gộp. Số buổi dùng số sinh viên tự khai báo.
- Kết quả cũ dùng dữ liệu tại thời điểm đối chiếu. Tỷ lệ có thể thay đổi khi số tiêu chí đủ dữ liệu thay đổi. Lịch sử hiển thị cả tỷ lệ lẫn phạm vi đánh giá.
- Điểm xuất phát từ phiên bản cũ có thể chỉ có kỹ năng và ghi chú lịch sử. Giao diện báo thiếu dữ liệu ở các trường tương ứng.
- Thành quả có thể lưu nháp theo cột mốc và xuất hiện trong nhật ký sau khi hoàn thành. Nếu xóa cột mốc, thành quả đã hoàn thành được giữ trong nhật ký. Kỹ năng từ cột mốc được hiển thị riêng để sinh viên tự quyết định khi nào thêm vào hồ sơ dùng đối chiếu.

## API

Các yêu cầu có JSON dùng `Content-Type: application/json`. Lỗi có dạng `{"error":"..."}`. API dùng dữ liệu của một hồ sơ demo, cùng với giao diện web.

| Đường dẫn | Phương thức | Dữ liệu cần thiết |
| --- | --- | --- |
| `/api/profile` | GET, POST, PUT | `major`, `year`, `skills` (mảng), `experience`, `projects`, `months` (số hoặc null), `availability` (mảng `{day,start,end}`), `weeklySessions` (0–7 hoặc null). POST tạo mới, PUT cập nhật. |
| `/api/profile/baseline` | GET | Trả bản chụp đầu tiên hoặc phần dữ liệu có sẵn của hồ sơ cũ. |
| `/api/profile/extract-cv` | POST | Nội dung PDF, kiểu `application/pdf`. Trả `draft` và `hasText`. |
| `/api/jobs/extract` | POST | `{text}`. Trả gợi ý, đoạn trích và các dòng cần xem thủ công. |
| `/api/jobs/:id/assessments` | GET, POST | Đọc lịch sử hoặc đối chiếu bằng hồ sơ hiện tại và JD đã xác nhận. |
| `/api/milestones` | GET, POST | POST nhận `title`, `type`, `career`, `description`, `successCriteria`, `dueDate`, `jobId`, `complete`, `result`. Các trường bắt buộc là `title` và `type`. |
| `/api/milestones/:id` | GET, PUT, DELETE | PUT nhận cùng cấu trúc với POST cột mốc. |
| `/api/milestones/:id/result` | GET, PUT | PUT ghi `learned`, `skills` (mảng), `experience`, `projects` cho cột mốc đã hoàn thành. |
