# StudyHub — Website Thảo luận & Chia sẻ Tài nguyên Học tập

🌐 **Link chạy Demo trực tiếp (GitHub Pages):** https://phamhoainam159753-ctrl.github.io/studyhub-ltm-demo/

Dự án cuối kỳ môn **Lập trình mạng**, xây dựng hoàn toàn bằng **HTML5, CSS3 và JavaScript thuần (Vanilla JS)**, lưu trữ dữ liệu phía client qua `localStorage`.

## 1. Cấu trúc thư mục

- `index.html` — Cấu trúc HTML5 ngữ nghĩa (`header`, `nav`, `main`, `aside`, `section`, `article`, `table`, `form`, `video`, `figure`, `details`, `footer`).
- `css/style.css` — Giao diện hiện đại dùng CSS Grid, Flexbox, biến CSS và `@media` responsive cho Desktop, Tablet, Mobile.
- `js/data.js` — Dữ liệu mẫu ban đầu (tài khoản, bài thảo luận, tài liệu môn Lập trình mạng, báo cáo, tin nhắn).
- `js/storage.js` — Các hàm đọc/ghi/khôi phục dữ liệu với `localStorage`.
- `js/auth.js` — Xử lý Đăng ký, Đăng nhập, Đăng xuất và phân quyền 3 tác nhân.
- `js/app.js` — Logic điều khiển toàn bộ chức năng: Thảo luận, Tài liệu, Kết nối bạn bè, Cá nhân, Kiểm duyệt.

## 2. Tài khoản mẫu (Mật khẩu mặc định: `123456`)

| Vai trò | Tên đăng nhập | Mật khẩu | Ghi chú |
| :--- | :--- | :--- | :--- |
| Người đăng bài | `minhanh` | `123456` | Đã kết bạn với `hoangnam` |
| Người đăng bài | `hoangnam` | `123456` | Đã kết bạn với `minhanh` |
| Người đăng bài | `thuha` | `123456` | Có lời mời kết bạn đang chờ |
| Người kiểm duyệt | `mod_thayhung` | `123456` | Có quyền duyệt bài, xử lý báo cáo |
| Khách thăm | *(Chưa đăng nhập)* | - | Xem bài viết & tài liệu `Public` |

## 3. Hướng dẫn gắn Tên miền riêng (Custom Domain)

1. Đăng ký tên miền (sinh viên Việt Nam có thể đăng ký miễn phí tên miền `.id.vn` tại các nhà đăng ký như Nhân Hòa, Tenten, P.A Việt Nam với CCCD/thẻ sinh viên, hoặc mua `.com`/`.vn`).
2. Vào **Settings → Pages** của repository GitHub này, nhập tên miền vào mục **Custom domain**.
3. Tại trang quản lý DNS của tên miền (hoặc Cloudflare), trỏ bản ghi:
   - `CNAME` (`www`) → `<username>.github.io`
   - 4 bản ghi `A` (`@`) → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`.
4. Bật **Enforce HTTPS** trong GitHub Pages sau khi DNS cập nhật xong.
