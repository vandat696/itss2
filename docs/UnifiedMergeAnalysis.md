# Phân tích Hợp nhất Phase 2 — `teamA-dev` + `team-B` → `phase2-unified`

## 1. Bối cảnh và Chiến lược Hợp nhất

Hai nhóm phát triển song song Phase 2 từ cùng điểm xuất phát `origin/main` (`6ea4ae2`):

- **`origin/teamA-dev` (`02646e7`):** ~56 file thay đổi (+1.200 / -218 dòng). Mạnh về **kiến trúc backend sạch, chuẩn hoá REST API/HTTP, kỷ luật bảo mật và UX tinh gọn ít bước**.
- **`origin/team-B` (`1dc7871`):** ~90 file thay đổi (+7.463 / -491 dòng). Mạnh về **giá trị sản phẩm, domain logic thông minh (chuẩn hoá kỹ năng, đối chiếu lịch học, gợi ý JD, gợi ý mục tiêu, so sánh diff lịch sử, timeline thành quả) và độ phủ unit test cao**.

> **Lưu ý:** File `docs/ABComparisonReport.md` trên nhánh `team-B` thực tế đối chiếu `team-B` với `main` (Phase 1), chưa phản ánh các phần `teamA-dev` đã hoàn thiện ở Phase 2 (trích xuất PDF, lọc lịch rảnh, REST API, `ProfileService`, `MilestoneService`, lịch sử đối chiếu). Tài liệu này đánh giá trực tiếp trên mã nguồn thực tế của cả hai nhánh Phase 2.

### Chiến lược thực hiện trên nhánh `phase2-unified`
Thay vì `git merge` trực tiếp (gây xung đột diện rộng ở ~17 file lõi và mang theo mã cách ly thử nghiệm A/B), chúng ta khởi tạo nhánh `phase2-unified` từ `origin/teamA-dev` để kế thừa **xương sống kiến trúc backend & giao diện gọn**, sau đó **hợp nhất Prisma schema**, **chuyển toàn bộ các pure domain engine & unit test giá trị cao của `team-B`**, và **tích hợp các màn hình UX nổi bật** theo chuẩn component tinh gọn.

---

## 2. Những điểm ĐÃ GIỮ LẠI từ `teamA-dev` (và lý do)

| # | Điểm giữ lại | Vị trí mã nguồn | Tại sao giữ lại? |
| :--- | :--- | :--- | :--- |
| 1 | **Chuẩn HTTP & xử lý lỗi tập trung (`JsonApi.ts`)** | `backend/http/JsonApi.ts` | Tập trung hoá mapping lỗi Prisma (`P2025 → 404`, `P2002 → 409`, `P2003 → 409`), gắn `Cache-Control: no-store`, và dùng `readBytes()` giới hạn luồng byte tránh quá tải bộ nhớ (an toàn hơn xử lý `try/catch` rải rác ở `team-B`). |
| 2 | **Kiến trúc Service Layer dùng chung** | `backend/profile/ProfileService.ts`, `backend/milestones/MilestoneService.ts` | Tách nghiệp vụ khỏi Server Actions để cả giao diện Web và JSON REST API dùng chung đúng một nguồn chân lý (single source of truth), giảm trùng lặp logic. |
| 3 | **Hệ thống REST API RESTful đầy đủ** | `src/app/api/profile/**`, `src/app/api/milestones/**`, `src/app/api/jobs/[id]/assessments/route.ts` | Đảm bảo cấu trúc endpoint rõ ràng theo tài nguyên, dễ tích hợp kiểm thử tự động và mở rộng cho ứng dụng khách về sau. |
| 4 | **Cơ chế bảo vệ tài nguyên khi đọc PDF** | `backend/profile/CvExtractor.ts` (kế thừa từ `extract-cv` của A) | Giới hạn tối đa **12 trang**, tắt font hệ thống (`disableFontFace: true, useSystemFonts: false`), và luôn giải phóng `pdf.loadingTask.destroy()` trong `finally` để tránh rò rỉ bộ nhớ trên server. |
| 5 | **Component `CvImport` tách gọn & quy tắc "chỉ điền ô trống"** | `frontend/features/profile/CvImport.tsx`, `frontend/features/profile/ProfileForm.tsx` | Giữ `ProfileForm` gọn nhẹ (~180 dòng thay vì ~600 dòng ở `team-B`), có `AbortController` huỷ request cũ khi đổi tệp, và tuyệt đối không ghi đè dữ liệu người dùng đã tự nhập. |
| 6 | **Chỉ lưu URL nguồn JD, trích xuất từ văn bản người dùng dán** | `src/app/api/jobs/extract/route.ts`, `frontend/features/jobs/JobDescriptionImporter.tsx` | Loại bỏ hoàn toàn nguy cơ SSRF và lỗi bị chặn bot (403/SPA rỗng) từ các trang tuyển dụng thật. |
| 7 | **Tiêu chí `SESSIONS` & bộ lọc nhanh "Phù hợp lịch rảnh"** | `backend/prisma/schema.prisma`, `backend/jobs/JobScheduleFilter.ts`, `frontend/features/jobs/JobsPage.tsx` | Cho phép người dùng lọc tức thì những JD có lịch bắt buộc phù hợp với lịch rảnh & số buổi/tuần đã khai báo, đồng thời hỗ trợ trích xuất/chấm điểm tiêu chí số buổi ngay trong danh sách tiêu chí JD. |
| 8 | **Tách riêng kỹ năng luyện qua cột mốc vs kỹ năng trong hồ sơ + lưu nháp thành quả** | `backend/milestones/MilestoneService.ts`, `shared/journey/GrowthComparison.ts`, `frontend/features/journey/GrowthProgressPanel.tsx` | Sinh viên tự quyết định khi nào đủ tự tin mới thêm kỹ năng đã luyện vào hồ sơ đối chiếu (tránh "thổi phồng" độ khớp ảo); đồng thời giữ lại trường `career` và `learningDraft` để không mất dữ liệu đang soạn dở. |
| 9 | **Cấu trúc thư mục cấu hình kiểm thử gọn** | `tests/vitest.config.mts`, `tests/playwright.config.ts` | Giữ thư mục gốc dự án sạch sẽ, gom cấu hình test vào chung thư mục `tests/`. |

---

## 3. Những điểm ĐÃ GIỮ LẠI từ `team-B` (và lý do)

| # | Điểm giữ lại | Vị trí mã nguồn | Tại sao giữ lại? |
| :--- | :--- | :--- | :--- |
| 1 | **Từ điển & chuẩn hoá kỹ năng/chuyên ngành** | `shared/matching/SkillDictionary.ts`, `shared/matching/SkillNormalizer.ts`, `shared/matching/JobMatchingRules.ts` | Khắc phục hạn chế lớn nhất của `teamA-dev` (so khớp chuỗi thuần khiến `ReactJS` ≠ `React`, `CNTT` ≠ `Công nghệ thông tin`, `TS` ≠ `TypeScript`). |
| 2 | **Trích xuất CV hỗ trợ cả PDF lẫn DOCX** | `backend/profile/CvExtractor.ts`, `shared/profile/CvUploadRules.ts`, `backend/profile/DownloadCv.ts` | Phủ đúng nhu cầu sinh viên thường dùng cả Word (`.docx`) và PDF; trích xuất theo từ điển hoạt động ngay cả khi CV không đặt đúng tên tiêu đề mục, đi kèm danh sách `warnings[]` rõ ràng và không bao giờ tự bịa dữ liệu. |
| 3 | **Bảng `BaselineProfile` bất biến có ràng buộc `@unique`** | `backend/prisma/schema.prisma`, `shared/profile/BaselineProfileRules.ts` | Đảm bảo mốc xuất phát ban đầu bất biến ở **cấp cơ sở dữ liệu** (không chỉ ở logic ứng dụng), hoạt động đồng nhất dù người dùng có tải CV hay chỉ nhập tay. |
| 4 | **Tách `classSchedule` (lịch học cố định) & `ScheduleConflictBanner`** | `shared/matching/ScheduleMatcher.ts`, `frontend/features/matching/ScheduleConflictBanner.tsx` | Cảnh báo chính xác trùng giờ học, xử lý đúng ca sát giờ (`07:00–09:00` sát `09:00–12:00` không bị báo trùng nhầm), và **tách cảnh báo lịch khỏi `%` phù hợp kỹ năng** để sinh viên dễ trao đổi đổi ca với doanh nghiệp. |
| 5 | **Bộ 5 JD mẫu dùng chung & Gợi ý xếp hạng JD** | `shared/jobs/CommonDemoJobs.ts`, `backend/prisma/SeedDemoJobs.ts`, `shared/matching/JobRecommendation.ts`, `frontend/features/jobs/JobsPage.tsx` | Tăng dữ liệu mẫu đa ngành (Frontend, IT Support, Tự động hóa, Backend Node.js, Phân tích dữ liệu), xếp hạng sẵn theo `%` tham khảo kèm lý do và **tách riêng nhóm "Chưa xác định"** (không bao giờ gán về `0%`). Kết hợp chung với bộ lọc của `teamA-dev`. |
| 6 | **Màn hình duyệt điều kiện JD song song 2 cột & chống tạo trùng JD** | `frontend/features/jobs/JobPostingForm.tsx`, `backend/jobs/JobPostingActions.ts`, `src/app/api/jobs/route.ts` | Cho phép đối chiếu trực tiếp từng tiêu chí ở cột phải với văn bản JD gốc cố định ở cột trái; tự động chặn lưu trùng theo tên+doanh nghiệp hoặc URL nguồn. |
| 7 | **Bản vá các lỗi biên trích xuất JD & Matching** | `shared/jobs/JobRequirementExtraction.ts`, `shared/matching/JobMatchingRules.ts`, `tests/unit/UnifiedEdgeCases.test.ts` | Giữ bản vá không đánh dấu nhầm `3 buổi/tuần` là `UNCLEAR`, xử lý mảng kỹ năng chỉ có khoảng trắng không bị quy về `GAP`/`0%`, và nhận diện đúng `C++`, `C#`, `.NET`. |
| 8 | **So sánh diff 2 lần đối chiếu bất kỳ & `CollapsibleJdQuote`** | `shared/matching/AssessmentComparison.ts`, `frontend/features/matching/AssessmentHistoryCompare.tsx`, `frontend/features/matching/CollapsibleJdQuote.tsx` | Mạnh hơn nhiều so với chỉ xem 2 thẻ tổng quan liên tiếp của `teamA-dev`: chỉ rõ tiêu chí nào mới đạt, mới làm rõ, mới phát sinh thiếu, cho phép ghi chú thông tin mới từ doanh nghiệp; rút gọn trích dẫn JD dài trên màn hình nhỏ. |
| 9 | **Engine gợi ý mục tiêu tự động từ skill gap** | `shared/milestones/GoalSuggestionEngine.ts`, `backend/milestones/GoalSuggestionActions.ts`, `frontend/features/milestones/GoalSuggestionsPage.tsx`, `src/app/jobs/[id]/goals/page.tsx` | Chuyển trực tiếp kỹ năng còn thiếu & câu hỏi chưa rõ thành các đề xuất cột mốc (Kỹ năng / Dự án / CV / Làm rõ) có sẵn lý do, tiêu chí đo lường, hạn gợi ý và chống tạo trùng (luôn tạo ở trạng thái `OPEN`). |
| 10 | **`GrowthRecord`, Timeline theo ngày, link minh chứng & thông điệp minh bạch** | `backend/journey/GrowthRecordActions.ts`, `frontend/features/journey/GrowthRecordForm.tsx`, `frontend/features/journey/GrowthTimeline.tsx`, `frontend/features/journey/GrowthProgressPanel.tsx` | Trực quan hoá hành trình phát triển theo ngày thực hiện (`achievedOn`), cho phép gắn link minh chứng thực tế (GitHub/demo), đồng thời nhấn mạnh `%` không phải xác suất trúng tuyển và số mục tiêu không đồng nghĩa năng lực tuyển dụng. |
| 11 | **Bộ 14 file unit test bổ sung** | `tests/unit/*.test.ts(x)` | Nâng tổng độ phủ kiểm thử tự động từ 6 file lên **20 file test (58 test case)**, khoá chặt các quy tắc biên quan trọng. |

---

## 4. Những điểm ĐÃ BỎ (và lý do)

| # | Điểm đã bỏ | Thuộc nhánh gốc | Tại sao bỏ? |
| :--- | :--- | :--- | :--- |
| 1 | **Tầng cách ly A/B (`planVariant`, `PLAN_B_PROFILE_ID`, `PlanBBrowserStorage`, `PlanBResetButton`, `/api/plan-b/reset`)** | `team-B` | Khi hai hướng đi đã hợp nhất thành **1 sản phẩm duy nhất**, việc giữ cột `planVariant` trên mọi bảng, ID giả `student-plan-b`, tiền tố `michii_plan_b:` trong `localStorage` và nút reset trên UI sản phẩm chỉ gây rác dữ liệu, phức tạp hoá mọi câu truy vấn và dễ gây lỗi xóa nhầm dữ liệu người dùng. |
| 2 | **Tự động `fetch(url)` trang tuyển dụng từ server trong `/api/jobs/extract`** | `team-B` | Hàm kiểm tra `isSafePublicHost` bằng regex hostname không ngăn được **SSRF qua DNS rebinding, HTTP redirect sang mạng nội bộ hoặc địa chỉ IPv6/IP dạng số**, đồng thời đa số trang tuyển dụng thật (TopCV, ITViec, LinkedIn) chặn server fetch (403 hoặc trả vỏ HTML rỗng). Giữ cách lưu `sourceUrl` tham chiếu + dán text của `teamA-dev` an toàn và ổn định hơn. |
| 3 | **Thanh `PlanBFlowStepper` cố định mang nhãn "Phương án B"** | `team-B` | Mang nặng ngữ cảnh thử nghiệm A/B và chiếm diện tích đầu trang `/journey`. Luồng định hướng đã được đảm nhiệm gọn gàng bởi khối `Bước tiếp theo` động trên trang Hành trình. |
| 4 | **Biểu mẫu hồ sơ nguyên khối ~600 dòng + bắt buộc xác nhận 2 bước** | `team-B` | Tạo ma sát không cần thiết khi sinh viên chỉ muốn sửa nhanh 1 kỹ năng hoặc 1 khung giờ. Bản gộp tách riêng `CvImport` như `teamA-dev` và giữ lưu 1 bước mượt mà kèm kiểm tra dữ liệu đầy đủ. |
| 5 | **So khớp chuỗi kỹ năng/chuyên ngành thuần không từ điển** | `teamA-dev` | Dễ đánh trượt oan người dùng khi khác cách viết (`ReactJS` vs `React`, `CNTT` vs `Công nghệ thông tin`). Đã thay bằng `SkillNormalizer` của `team-B`. |
| 6 | **Trích xuất CV chỉ đọc PDF theo tiêu đề cứng (`extractCvDraft`)** | `teamA-dev` | Bỏ sót kỹ năng trong các CV bố cục tự do hoặc định dạng `.docx`. Đã nâng cấp bằng `CvExtractor` (PDF + DOCX + từ điển) kết hợp giới hạn 12 trang & dọn bộ nhớ của `teamA-dev`. |
| 7 | **Ràng buộc `@@unique([jobId, jobRevision, profileRevision])` cứng trên `MatchAssessment`** | `teamA-dev` | Ngăn người dùng lưu thêm bản đối chiếu mới kèm ghi chú trao đổi với doanh nghiệp khi chưa sửa hồ sơ/JD. Đã thay bằng index `(jobId, createdAt)`: mặc định mở trang không tạo trùng, nhưng cho phép bấm **"Lưu bản đối chiếu mới theo ngày"** kèm ghi chú. |
| 8 | **2 component giao diện bị trùng vai trò (`MatchHistory.tsx`, `JourneyGrowth.tsx`)** | `teamA-dev` | Đã được thay thế hoàn toàn bằng `AssessmentHistoryCompare.tsx` (có cả danh sách xem lại từng lần của A lẫn bảng so sánh diff 2 bản bất kỳ của B) và `GrowthProgressPanel.tsx` (kết hợp cả thống kê tiến bộ của B lẫn mục kỹ năng đang luyện tách biệt của A) để tránh hiển thị lặp thông tin trên cùng trang. |

---

## 5. Các quyết định hợp nhất dữ liệu & kiến trúc ở vùng giao nhau

1. **Chuẩn hóa tên trường thống nhất:**
   - Dùng một tên duy nhất `weeklySessions` trên `StudentProfile` và `BaselineProfile` (thay vì song song `weeklySessions` của A và `sessionsPerWeek` của B).
   - Dùng một tên duy nhất `successCriteria` trên `Milestone` (phục vụ cả tiêu chí thủ công của A lẫn tiêu chí tự động gợi ý từ `GoalSuggestionEngine` của B).
   - Mở rộng `GrowthRecord` thêm trường `projectsGained` để không mất dữ liệu kết quả dự án từ mô hình thành quả của A; khi hoàn thành cột mốc qua `MilestoneService`, hệ thống tự động đồng bộ sang `GrowthRecord` để xuất hiện liền mạch trên Timeline.
2. **An toàn dữ liệu chuyển đổi (Migration):**
   - Bổ sung migration cộng thêm [20261214000000_unified_phase2/migration.sql](../backend/prisma/migrations/20261214000000_unified_phase2/migration.sql) sử dụng `IF NOT EXISTS` / `IF EXISTS` để áp dụng an toàn mà không làm mất dữ liệu hiện có.
3. **Tương thích API trích xuất CV:**
   - `POST /api/profile/extract-cv` hỗ trợ cả `multipart/form-data` (PDF & DOCX) lẫn `application/pdf` thuần, trả về đồng thời cấu trúc đầy đủ (`status`, `extracted`, `warnings`) lẫn `draft` + `hasText`.

---

## 6. Kết quả xác minh sau khi hợp nhất

Toàn bộ kiểm tra tự động trên nhánh `phase2-unified`:

| Hạng mục | Lệnh thực thi | Kết quả |
| :--- | :--- | :--- |
| Prisma Client | `npx prisma generate` | **PASS** — sinh Prisma Client khớp schema hợp nhất |
| ESLint | `npm run lint` | **PASS** — 0 lỗi, 0 cảnh báo |
| TypeScript & Next Typegen | `npm run typecheck` | **PASS** — 0 lỗi kiểu dữ liệu |
| Kiểm tra Landing Page | `npm run check` | **PASS** — tài nguyên cục bộ, anchor, ID hợp lệ |
| Unit & Component Tests | `npm test` | **PASS** — **20/20 file test, 58/58 test case đạt** |
| Production Build | `npm run build` | **PASS** — biên dịch thành công toàn bộ route UI & API |

### Hướng dẫn áp dụng DB & chạy thử bản hợp nhất
```bash
npm install
npm run db:setup
npm run dev
```
*(Lệnh `npm run db:setup` sẽ kiểm tra cấu hình DB, sinh Prisma Client, áp dụng migration `20261214000000_unified_phase2` và nạp đủ 5 tin tuyển dụng mẫu dùng chung.)*
