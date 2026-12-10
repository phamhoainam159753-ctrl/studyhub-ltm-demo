# StudyHub — Website Thảo luận & Chia sẻ Tài nguyên Học tập

🌐 **Link chạy Demo trực tiếp (GitHub Pages):** https://phamhoainam159753-ctrl.github.io/studyhub-ltm-demo/

Dự án cuối kỳ môn **Lập trình mạng**, xây dựng hoàn toàn bằng **HTML5, CSS3 và JavaScript thuần (Vanilla JS)**, tổ chức theo **Khung chia báo cáo đồ án (Nhóm 2 người: Mạnh - A, Nam - B)**.

## 1. Cấu trúc thư mục & Phân công theo khung báo cáo

| File / Thư mục | Vai trò chức năng | Phân công |
| :--- | :--- | :--- |
| `css/style.css` | Khung giao diện chung phong cách Coursera, Header 2 tầng, Responsive (`@media`) | Thành viên A |
| `js/data.js` | Khởi tạo dữ liệu mẫu & quản lý 4 khóa `localStorage` dùng chung (`studyhub_users`, `studyhub_current_user`, `studyhub_posts`, `studyhub_resources`) + báo cáo/nhật ký | Thành viên B |
| `auth.html`, `js/auth.js` | Đăng ký, Đăng nhập & phân quyền điều hướng 3 tác nhân (Khách thăm, Người đăng bài, Người kiểm duyệt) | Thành viên A |
| `index.html`, `js/posts.js` | Trang chủ & Bảng tin thảo luận, lọc hiển thị theo 3 phạm vi (`Public`, `Friends`, `Only Me`) | Thành viên B |
| `post-detail.html`, `js/posts.js` | Chi tiết bài viết: đăng/sửa bài, đính kèm ảnh/video, Like/Dislike, bình luận nhiều cấp | Thành viên A |
| `resources.html`, `js/resources.js` | Kho tài nguyên: chia sẻ, tìm kiếm, lọc theo chủ đề/loại, sắp xếp, lưu (`savedBy`) & báo cáo | Thành viên B |
| `profile.html`, `js/profile.js` | Trang Cá nhân: cập nhật hồ sơ, gửi/chấp nhận lời mời kết bạn, nhắn tin, thống kê hoạt động | Thành viên A |
| `admin.html`, `js/admin.js` | Trang Kiểm duyệt: duyệt nội dung (`Approve` / `Request Changes` / `Remove`), xử lý Report & thống kê cộng đồng | Thành viên B |

## 2. Tài khoản mẫu theo 3 tác nhân (Mật khẩu: `123456`)

- **Người đăng bài (`role: 'user'`):** `minhanh`, `hoangnam`, `thuha`
- **Người kiểm duyệt (`role: 'mod'`):** `mod_thayhung`
- **Khách thăm:** Chưa đăng nhập (`studyhub_current_user === null`), chỉ xem nội dung `Public`.
