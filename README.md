# StudyHub — Website Thảo luận & Chia sẻ Tài nguyên Học tập

🌐 **Link chạy Demo trực tiếp (GitHub Pages):** https://phamhoainam159753-ctrl.github.io/studyhub-ltm-demo/

Dự án xây dựng hoàn toàn bằng **HTML5, CSS3 và JavaScript thuần (Vanilla JS)**, lưu trữ dữ liệu phía trình duyệt thông qua `localStorage`.

## 1. Cấu trúc thư mục

- `css/style.css` — Giao diện phong cách Coursera, Header 2 tầng, menu Avatar thả xuống, Onboarding 5 bước và Responsive (`@media`).
- `js/data.js` — Dữ liệu mẫu & các hàm dùng chung trên 4 khóa `localStorage` (`studyhub_users`, `studyhub_current_user`, `studyhub_posts`, `studyhub_resources`).
- `auth.html`, `js/auth.js` — Đăng ký, Đăng nhập & phân quyền 3 tác nhân.
- `onboarding.html`, `js/onboarding.js` — Khảo sát định hướng học tập 5 bước sau khi đăng ký (hỗ trợ chọn hoặc **Bỏ qua / Skip**).
- `index.html`, `js/posts.js` — Trang chủ & Bảng tin thảo luận, lọc theo 3 phạm vi (`Public`, `Friends`, `Only Me`).
- `post-detail.html`, `js/posts.js` — Chi tiết bài viết: đăng/sửa/xóa bài, đính kèm ảnh/video, Like/Dislike, bình luận nhiều cấp.
- `resources.html`, `js/resources.js` — Kho tài nguyên: chia sẻ, tìm kiếm, lọc theo chủ đề/loại, sắp xếp, lưu (`savedBy`) & báo cáo.
- `profile.html`, `js/profile.js` — Hồ sơ cá nhân, định hướng học tập, kết bạn, nhắn tin & thống kê cá nhân.
- `admin.html`, `js/admin.js` — Trang Kiểm duyệt: duyệt nội dung (`Approve` / `Request Changes` / `Remove`), xử lý báo cáo & thống kê cộng đồng.

## 2. Tài khoản mẫu theo 3 tác nhân (Mật khẩu: `123456`)

- **Người kiểm duyệt (`role: 'mod'`):**
  - `hoainam` / `123456` (Hoài Nam)
  - `duymanh` / `123456` (Nguyễn Duy Mạnh)
  - `admin` / `123456` (Tài khoản kiểm duyệt dùng thử chung)
- **Người đăng bài (`role: 'user'`):** `minhanh`, `hoangnam`, `thuha` (mật khẩu `123456`)
- **Khách thăm:** Chưa đăng nhập (`studyhub_current_user === null`), xem tự do nội dung `Public`.
