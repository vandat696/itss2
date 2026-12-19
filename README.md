# Michii — ITSS2

Ứng dụng hướng nghiệp cho sinh viên. Bạn có thể đối chiếu hồ sơ với yêu cầu tuyển dụng, chọn một việc cần cải thiện và ghi lại tiến bộ theo thời gian.

Danh sách việc làm ở `/`. Trang tổng quan ở `/home` hiển thị nút tải CV, các hành trình gần đây, kết quả đối chiếu gần nhất và tiến độ. Nút **Tải CV lên** hướng dẫn người dùng mới chọn CV hoặc nhập tay, xác nhận hồ sơ năng lực và lưu điểm xuất phát. Trang giới thiệu và nút **Xem bản mẫu nhanh** ở `/gioi-thieu`.

Chọn **Tiếng Việt**, **English** hoặc **日本語** ở đầu trang. Michii lưu ngôn ngữ trong cookie và mặc định dùng tiếng Việt. Mã nguồn giao diện dùng chuỗi tiếng Việt làm khóa. Các bản dịch nằm trong `shared/i18n/messages/`, với `{0}`, `{1}` để chèn dữ liệu vào câu. Giữ nguyên mã kỹ năng, dữ liệu nhập trong biểu mẫu và nội dung gốc từ nguồn tuyển dụng.

Ở kết quả đối chiếu, chọn **Thêm vào hành trình** để đưa một yêu cầu cần cải thiện vào bản đồ cột mốc. Sau khi hoàn thành và ghi nhận thành quả, bạn có thể mở kết quả gốc hoặc đối chiếu lại với hồ sơ hiện tại. Các cột mốc đã có trước đây và lịch sử chung xem ở `/journey`.

## MVP Phase 2 · Team A

Bản này bổ sung gợi ý hồ sơ từ CV PDF, lọc theo lịch rảnh và số buổi, so sánh lịch sử đối chiếu, cột mốc theo mẫu và nhật ký thành quả. Xem [phạm vi A01–A20 và hợp đồng API](docs/TeamAPhase2.md).

Nếu đang dùng bản PostgreSQL cũ, chạy `npm run db:setup` để áp dụng migration Phase 2 trước khi khởi động.

Nếu cập nhật từ bản PostgreSQL cũ, chạy `npm run db:setup` trước khi khởi động để áp dụng các migration còn thiếu, gồm bảng hành trình và liên kết cột mốc. Dữ liệu PostgreSQL hiện có được giữ lại. Dữ liệu SQLite từ bản demo trước cần quy trình chuyển riêng.

## Gợi ý yêu cầu từ JD và giải thích đánh giá

Khi nhập JD riêng để đối chiếu, dán **Nội dung JD gốc** rồi chọn **Gợi ý yêu cầu từ JD**. Bộ quy tắc trên máy chủ nhận diện một số kỹ năng phổ biến, chuyên ngành, số tháng/năm kinh nghiệm, ca làm rõ ngày giờ và số buổi mỗi tuần. Đề mục hoặc từ khóa bắt buộc/ưu tiên được dùng để gợi ý mức độ. Không gọi AI, tải URL hoặc gửi JD ra dịch vụ ngoài.

Chọn các gợi ý muốn thêm, sửa cách diễn đạt/mức độ nếu cần và đánh dấu **Đã kiểm tra nội dung và mức độ với JD gốc** cho từng mục. Có thể chỉnh sửa bản nháp riêng trước khi xác nhận. Tin mẫu và JD đã xác nhận chỉ có thể xem và đối chiếu. Trước khi xác nhận bản nháp, bạn cần kiểm tra các mục gợi ý sau mỗi lần sửa nội dung, loại, mức độ hoặc JD gốc. Nếu đoạn trích không còn nằm trong JD mới, cần xóa mục cũ và gợi ý lại. JD gốc và đoạn trích được lưu cùng yêu cầu.

Các câu lựa chọn/phủ định, mức độ hỗn hợp, lịch linh hoạt, lịch chưa xác định cặp ngày/giờ và kinh nghiệm theo khoảng được giữ ở mức **Chưa rõ**. Nội dung chưa nhận diện có danh sách để đọc thủ công; tối đa 20.000 ký tự JD và 30 tiêu chí. Bộ quy tắc chỉ hỗ trợ một số cách viết tiếng Việt/Anh, không bảo đảm hiểu đầy đủ JD. Các ngành và kỹ năng tương đương cần người dùng xác nhận.

Kết quả chia thành **Điểm mạnh**, **Điều có thể cải thiện** và **Thông tin cần hỏi thêm**. Tỷ lệ chỉ tính các tiêu chí đủ thông tin theo trọng số; số mục chưa xác định hiển thị riêng. Mỗi mục có giải thích, bằng chứng hồ sơ tại lần đối chiếu và đoạn JD gốc nếu có. Tự đổi mức đáp ứng được ghi là **Bạn tự xác nhận**. Có thể tạo mục tiêu cải thiện hoặc ghi lại câu cần hỏi ngay từ từng mục. Bản đánh giá cũ giữ nguyên bằng chứng/đoạn trích dù hồ sơ hoặc JD đã đổi; các bản lưu từ trước tính năng này có thể chưa có giải thích chi tiết.

## Cấu trúc thư mục

| Thư mục | Nội dung |
| --- | --- |
| `frontend/features/` | Màn hình và biểu mẫu theo chức năng, gồm hồ sơ, tuyển dụng, đối chiếu, hành trình và cột mốc. |
| `frontend/components/`, `frontend/styles/`, `frontend/routing/` | Component dùng chung, CSS và hàm đọc tham số URL. |
| `frontend/landing/` | HTML, CSS, JavaScript và tài nguyên của trang giới thiệu. |
| `backend/` | Server Actions, truy vấn theo chức năng, lưu và tải CV. `database/` tạo Prisma Client. `prisma/` chứa schema, migration và dữ liệu mẫu. |
| `shared/` | Quy tắc đối chiếu, trạng thái ứng tuyển, hạn cột mốc và kiểm tra dữ liệu dùng chung. |
| `src/app/` | Điểm vào của Next.js, gồm trang, layout, trạng thái tải, lỗi và các endpoint API. |
| `scripts/` | Các lệnh chuẩn bị và kiểm tra trang giới thiệu, build trang tĩnh và kiểm tra cấu hình database. |
| `tests/` | Unit test trong `unit/`, kiểm thử trình duyệt trong `e2e/` và cấu hình Vitest, Playwright. |

Frontend và backend chạy trong cùng ứng dụng Next.js. Tài liệu Phase 2 liệt kê các endpoint và dữ liệu đầu vào. Các lệnh npm bên dưới chạy từ thư mục gốc.

### Tệp cấu hình ở thư mục gốc

| Tệp | Vai trò |
| --- | --- |
| `package.json`, `package-lock.json` | Khai báo lệnh npm và thư viện, đồng thời khóa phiên bản chính xác để `npm ci` cài đặt nhất quán. |
| `next.config.ts` | Cấu hình Next.js, gồm đường dẫn tới trang giới thiệu và giới hạn dữ liệu của Server Actions. |
| `tsconfig.json` | Cấu hình kiểm tra kiểu TypeScript và đường dẫn import `@/`. |
| `postcss.config.mjs` | Nạp plugin Tailwind CSS khi xử lý CSS. |
| `eslint.config.mjs` | Cấu hình các quy tắc kiểm tra mã nguồn của ESLint. |
| `prisma.config.ts` | Chỉ vị trí schema cơ sở dữ liệu và thư mục migration cho Prisma. |
| `.env.example`, `.gitignore` | Mẫu biến môi trường và danh sách tệp Git bỏ qua. |

## Chạy trên máy cá nhân

Cần Node.js 22.13+ hoặc Node.js 24, npm và một database PostgreSQL (khuyến nghị Neon).

Khi cập nhật từ bản SQLite, giữ lại tệp `.db` và sao lưu `.env` trước khi thay cấu hình. Nếu `DATABASE_URL` còn bắt đầu bằng `file:`, hãy đổi sang PostgreSQL. Chạy lại `npm ci` để cài các thư viện đọc CV và `npm run db:setup` để cập nhật cơ sở dữ liệu. Dữ liệu SQLite cũ không tự chuyển sang PostgreSQL.

```powershell
npm ci
Copy-Item .env.example .env
# Điền DATABASE_URL và DIRECT_URL trong .env
npm run db:setup
npm run dev
```

Trên macOS/Linux, dùng `cp .env.example .env`. Mở [Michii](http://127.0.0.1:3000). Lệnh `db:setup` kiểm tra kết nối PostgreSQL, tạo Prisma Client, chạy migration và thêm tin mẫu. Có thể chạy lại mà không nhân bản hoặc ghi đè các tin mẫu đã sửa.

`npm run check:merge` liệt kê tệp và dòng còn dấu xung đột Git. Kiểm tra này cũng chạy trước khi tạo Prisma Client, khởi động dev server và build. Trên Windows, nếu Prisma báo `EPERM` với `query_engine-windows.dll.node` sau khi cập nhật schema, dừng phiên dev/start hiện tại bằng Ctrl+C, chạy lại `npm run db:setup`, rồi khởi động ứng dụng.

`npm run dev` và `npm run build` sao chép trang giới thiệu từ `frontend/landing/` vào `public/landing/`. Sau khi sửa nguồn, khởi động lại dev server để cập nhật bản sao. `npm run check` kiểm tra nguồn landing. `npm run build:landing` tạo bản tĩnh ở `dist/`. Các liên kết từ bản tĩnh đến ứng dụng cần Next.js. Xem [hướng dẫn landing](docs/LandingPageGuide.md).

### Đồng bộ tin tuyển dụng thật

Chạy sau khi cấu hình `.env` và thực hiện `npm run db:setup` để áp dụng migration.

```powershell
npm run jobs:sync
npm run jobs:sync -- --source bosch
npm run --silent jobs:sync -- --dry-run
```

Lệnh đầu lấy tin thực tập và bán thời gian từ [Bosch Careers qua SmartRecruiters](https://developers.smartrecruiters.com/reference/v1listpostings) và [Jobicy](https://jobicy.com/jobs-rss-feed). Bosch giới hạn ở Việt Nam. Jobicy lấy tối đa 100 tin mới nhất và lọc theo khu vực có thể nhận ứng viên từ Việt Nam. Để xuất JSON mà không cần PostgreSQL, dùng `--dry-run`. Có thể thêm `--source bosch` hoặc `--source jobicy` để lấy riêng từng nguồn. Với Jobicy, chỉ chạy định kỳ vài lần mỗi ngày.

Tin xuất hiện ở `/jobs` cùng địa điểm, ngày đăng và liên kết ứng tuyển. Trang chi tiết có liên kết website công ty khi địa chỉ đã được cung cấp. Với Bosch, lệnh đồng bộ cũng đọc trang chi tiết để hiển thị trích đoạn ngắn về công việc, yêu cầu và các kỹ năng nhận diện trong JD. Mở tin gốc để đọc đầy đủ. Đồng bộ lại dùng mã tin của từng nguồn để cập nhật. Nếu không tải được chi tiết, Michii giữ dữ liệu đã lưu trước đó. Tin rời danh sách của nguồn được ẩn khỏi kết quả tìm kiếm và vẫn mở được từ lịch sử.

TopCV hiện trả HTTP 403 khi tải trang danh sách từ môi trường này. Để tích hợp nguồn TopCV, cần feed hoặc API dành cho việc lấy và hiển thị tin ngoài TopCV. [Điều khoản dịch vụ TopCV](https://www.topcv.vn/terms-of-service)

Để chạy bản production trên máy cá nhân, dùng `npm run build` rồi `npm start`.

Nếu đã có bộ PostgreSQL cục bộ dạng đóng gói, có thể đặt `MICHII_LOCAL_POSTGRES` trong `.env` trỏ đến thư mục chứa `package/native/bin/pg_ctl` và cụm dữ liệu `cluster/` đã khởi tạo. Khi `DATABASE_URL` trỏ tới `127.0.0.1`, các lệnh `npm run db:setup`, `npm run dev` và `npm start` sẽ khởi động cụm này nếu cần. Bỏ trống biến đó nếu dùng dịch vụ PostgreSQL đã chạy sẵn hoặc Neon.

## Deploy lên Vercel với Neon

1. Tạo một project PostgreSQL trên Neon và lấy hai connection string:
   - `DATABASE_URL`: connection string pooled của Neon, thường có `-pooler`.
   - `DIRECT_URL`: connection string trực tiếp, dùng cho migration.
2. Điền hai biến này vào `.env` local theo mẫu `.env.example`.
3. Khởi tạo database và dữ liệu mẫu:

```powershell
npm run db:setup
```

4. Trên Vercel, import repository với thư mục gốc hiện tại và thêm `DATABASE_URL`, `DIRECT_URL` trong **Settings → Environment Variables** cho môi trường cần deploy.
5. Dùng build command mặc định `npm run build`. Không đặt `npm start` làm lệnh deploy trên Vercel.

CV tải lên được lưu trong PostgreSQL. Với bản deploy đang dùng database hiện có, chạy `prisma migrate deploy` trước khi cập nhật ứng dụng để thêm cột lưu nội dung CV.

## Kiểm thử

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Có thể dùng Chrome đã cài bằng cách đặt `PLAYWRIGHT_CHANNEL=chrome`. Với PowerShell, dùng `$env:PLAYWRIGHT_CHANNEL = "chrome"`. Playwright dùng bản build production, cổng 3011 và cần một database PostgreSQL riêng cho test qua `E2E_DATABASE_URL` và `E2E_DIRECT_URL`. CV test nằm trong `data/e2e-*`, được Git bỏ qua.

## Dữ liệu và phạm vi

- Database dùng PostgreSQL qua `DATABASE_URL`; `DIRECT_URL` là kết nối trực tiếp dùng cho migration. CV mới nằm trong PostgreSQL và chỉ chủ tài khoản có quyền tải xuống. Thư mục `data/cv/` phục vụ tải lại những tệp đã lưu theo cách cũ.
- Ứng dụng hỗ trợ đăng ký (`/register`) và đăng nhập (`/login`) bằng email/mật khẩu (băm bằng `scrypt`, quản lý phiên qua bảng `Session` và cookie `HttpOnly`). Mỗi tài khoản có hồ sơ năng lực, CV, cột mốc, kết quả đối chiếu, tin tuyển dụng tự thêm và đơn ứng tuyển riêng biệt; chỉ các tin mẫu (`Tin mẫu`) được hiển thị chung và sẽ tự nhân bản sang bản riêng nếu người dùng chỉnh sửa.
- CV là PDF hoặc DOCX tối đa 5 MB. Phần gợi ý đọc văn bản của PDF tối đa 12 trang. Bạn duyệt và áp dụng gợi ý cho các trường còn trống trước khi lưu. Đối chiếu dùng dữ liệu hồ sơ đã lưu. Trang hồ sơ hiển thị 5 CV gần nhất và cho phép tải lại.
- Cột mốc có hạn hoàn thành tùy chọn. Hành trình đánh dấu đến hạn hôm nay, quá hạn và có bộ lọc đang mở / quá hạn / hoàn thành. Các mục đang mở được xếp theo hạn gần nhất. Ngày hạn được giữ nguyên theo lịch; trạng thái hôm nay dùng múi giờ Việt Nam (UTC+7).
- Tin có nhãn **Tin mẫu** là dữ liệu giả lập. Không có liên kết ứng tuyển giả.

Xem thêm [Kiến trúc](docs/ApplicationArchitecture.md), [Luồng màn hình](docs/ScreenFlow.md) và [Phạm vi MVP](docs/MvpScope.md).
