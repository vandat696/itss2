# Đặc tả Phương án B (MVP Phase 2) — Michii

## 1. Mục tiêu và đồng bộ với Phương án A

Phương án B được xây dựng trên cùng nền tảng dữ liệu, **bộ 5 tin tuyển dụng (JD) mẫu dùng chung**, và **công thức đánh giá độ phù hợp chung** với Phương án A nhằm đảm bảo so sánh A/B công bằng:

- **Công thức tính tỷ lệ phù hợp chung**:
  - Trọng số: `REQUIRED = 2`, `PREFERRED = 1`, `UNCLEAR = 0`.
  - Tiêu chí ở trạng thái `UNKNOWN` (thiếu dữ liệu hoặc chưa rõ) bị loại khỏi mẫu số — tuyệt đối không bị quy về "không đạt".
  - `percent = totalWeight > 0 ? Math.round((100 * earnedWeight) / totalWeight) : null`.
  - Khi mẫu số bằng `0`, trả về `null` (`"Chưa xác định"`), không bao giờ hiển thị `0%` giả.
  - Tỷ lệ phần trăm là **mức độ khớp điều kiện tham khảo**, **không phải xác suất trúng tuyển**.
- **Cách ly hoàn toàn dữ liệu**:
  - Phương án B dùng mã hồ sơ riêng (`student-plan-b`), phân tách bản ghi người dùng bằng `planVariant = "B"` và khóa lưu trữ trình duyệt có tiền tố `michii_plan_b:`.
  - Dữ liệu mẫu dùng chung được gắn nhãn `planVariant = "SHARED"`, `sample = true` để cả hai phương án cùng đọc bộ 5 JD giống nhau mà không ghi đè dữ liệu người dùng lẫn nhau.

## 2. Giả thuyết và Luồng trải nghiệm riêng của Phương án B

### Giả thuyết kiểm chứng
1. **Giả thuyết 1 (Gợi ý JD chủ động)**: Khi người dùng xem danh sách 5 JD mẫu được sắp xếp sẵn theo mức độ phù hợp tham khảo kèm lý do và cảnh báo xung đột lịch riêng biệt, họ hiểu nhanh hơn đâu là vị trí gần nhất với hồ sơ hiện tại mà vẫn giữ quyền tự do chọn bất kỳ JD nào.
2. **Giả thuyết 2 (Gợi ý mục tiêu & Timeline phát triển)**: Khi các kỹ năng còn thiếu được chuyển thành gợi ý cột mốc có lý do + tiêu chí hoàn thành đo lường được, sau đó ghi nhận thành quả theo timeline ngày thực hiện và so sánh với mốc xuất phát ban đầu, người dùng có động lực cải thiện cao hơn và nhận thức rõ tiến bộ cá nhân.

### Hai luồng trải nghiệm chính
- **Luồng 1 — Khám phá & Đối chiếu**:
  `Hồ sơ (nhập tay / CV PDF & DOCX + xác nhận + mốc gốc)` → `Gợi ý 5 JD mẫu xếp hạng phù hợp (tách nhóm Chưa xác định)` → `Kiểm tra điều kiện JD song song` → `Thẻ kết quả (điểm mạnh / thiếu / câu hỏi / cảnh báo lịch riêng)` → `Cập nhật điều kiện & So sánh lịch sử đối chiếu`.
- **Luồng 2 — Lập mục tiêu & Tăng trưởng**:
  `Từ kết quả đánh giá → Gợi ý cột mốc theo kỹ năng thiếu` → `Chọn & chỉnh sửa hạn/tiêu chí (chống trùng, không tự hoàn thành)` → `Form ghi nhận thành quả (kiến thức, kỹ năng, kinh nghiệm, URL minh chứng)` → `Timeline theo ngày` → `So sánh tiến bộ cá nhân với mốc xuất phát`.

## 3. Chuẩn dữ liệu đầu vào / đầu ra

| Thực thể | Trường chính | Quy tắc kiểm tra |
| --- | --- | --- |
| `StudentProfile` | `id`, `major`, `year`, `skills[]`, `experience`, `months`, `projects`, `classSchedule[]`, `availability[]`, `sessionsPerWeek` | Chuyên ngành bắt buộc khi xác nhận; `sessionsPerWeek` nguyên `0–7`; khung giờ `HH:MM`, `start < end`. |
| `BaselineProfile` | `id`, `profileId` (unique), `major`, `skills[]`, `experience`, `months`, `projects`, `hasCv`, `createdAt` | Lưu duy nhất 1 lần khi xác nhận hồ sơ đầu tiên (có hoặc không có CV); bất biến khi cập nhật hồ sơ về sau. |
| `JobPosting` | `id`, `title`, `company`, `major`, `type`, `schedule`, `sessionsPerWeek`, `sourceUrl`, `applyUrl`, `jdText`, `planVariant`, `requirements[]` | Bắt buộc tiêu đề & doanh nghiệp; URL hợp lệ `http/https`; ngăn trùng lặp theo tiêu đề+doanh nghiệp hoặc URL nguồn. |
| `MatchAssessment` | `id`, `jobId`, `percent` (`number \| null`), `items[]`, `scheduleReport`, `note`, `createdAt` | Không ghi đè bản đánh giá cũ; lưu kèm bằng chứng hồ sơ & trích đoạn JD gốc tại thời điểm đối chiếu. |
| `Milestone` | `id`, `title`, `type`, `status`, `dueDate`, `completionCriteria`, `rationale`, `targetSkill`, `jobId` | Ngăn lưu trùng mục tiêu đang có; luôn tạo ở trạng thái `OPEN`. |
| `GrowthRecord` | `id`, `title`, `knowledge`, `skillsGained[]`, `experienceGained`, `evidenceUrl`, `achievedOn`, `milestoneId`, `jobId` | Bắt buộc kiến thức & ngày thực hiện (`YYYY-MM-DD`); `evidenceUrl` hợp lệ `http/https` nếu có. |

## 4. Thang đo so sánh A/B thống nhất

- **Hiệu quả thao tác**: Tỷ lệ hoàn thành kịch bản (Đạt / Chưa đạt), thời gian thao tác từng bước (giây), số lần phải quay lại chỉnh sửa.
- **Cảm nhận người dùng (thang Likert 1–5)**:
  1. **Độ dễ hiểu**: Mức độ hiểu rõ điểm mạnh, thiếu sót, cảnh báo lịch và cách tính tỷ lệ `%`.
  2. **Sự tự tin**: Mức độ tự tin ra quyết định ứng tuyển hoặc đặt câu hỏi cho doanh nghiệp.
  3. **Động lực phát triển**: Mức độ sẵn sàng thực hiện cột mốc nhỏ và ghi nhận tiến bộ tiếp theo.
- **Lưu ý phương pháp luận**: Khi tổng hợp kết quả phải cân nhắc chênh lệch công số phát triển giữa Phương án A (42h) và Phương án B (59h) cũng như cỡ mẫu thử nghiệm nhỏ.
