/**
 * auth.js - Quản lý Đăng ký, Đăng nhập, Đăng xuất và Phân quyền 3 tác nhân
 * Tác nhân: Guest (Khách thăm), User (Người đăng bài), Moderator (Người kiểm duyệt)
 */

const Auth = {
  /**
   * Trả về object người dùng đang đăng nhập, hoặc null nếu là Khách thăm.
   */
  getCurrentUser(db) {
    const id = Storage.getCurrentUserId();
    if (!id) return null;
    return db.users.find((u) => u.id === id) || null;
  },

  /**
   * Kiểm tra người dùng có phải Người kiểm duyệt hay không.
   */
  isModerator(user) {
    return Boolean(user && user.role === "moderator");
  },

  /**
   * Đăng nhập bằng username & password.
   */
  login(username, password) {
    const db = Storage.getDB();
    const user = db.users.find(
      (u) => u.username.toLowerCase() === username.trim().toLowerCase() && u.password === password
    );
    if (!user) {
      return { ok: false, message: "Tên đăng nhập hoặc mật khẩu không đúng." };
    }
    Storage.setCurrentUserId(user.id);
    return { ok: true, user };
  },

  /**
   * Đăng nhập nhanh cho tài khoản demo (dùng khi kiểm thử & vấn đáp).
   */
  quickLogin(username) {
    const db = Storage.getDB();
    const user = db.users.find((u) => u.username === username);
    if (!user) return { ok: false, message: "Không tìm thấy tài khoản mẫu." };
    Storage.setCurrentUserId(user.id);
    return { ok: true, user };
  },

  /**
   * Đăng ký tài khoản Người đăng bài mới.
   */
  register({ fullName, username, email, major, password }) {
    const db = Storage.getDB();
    const cleanUser = username.trim().toLowerCase();

    if (cleanUser.length < 3) {
      return { ok: false, message: "Tên đăng nhập phải có ít nhất 3 ký tự." };
    }
    if (db.users.some((u) => u.username.toLowerCase() === cleanUser)) {
      return { ok: false, message: "Tên đăng nhập này đã tồn tại." };
    }

    const newUser = {
      id: "u_" + Date.now(),
      username: cleanUser,
      password,
      fullName: fullName.trim(),
      email: email.trim(),
      major: major.trim() || "Công nghệ thông tin",
      bio: "Thành viên mới của cộng đồng StudyHub.",
      role: "user",
      friends: [],
      friendRequestsSent: [],
      friendRequestsReceived: [],
      savedResources: [],
      savedPosts: [],
      sharedNotifications: []
    };

    db.users.push(newUser);
    Storage.saveDB(db);
    Storage.setCurrentUserId(newUser.id);
    return { ok: true, user: newUser };
  },

  /**
   * Đăng xuất về chế độ Khách thăm.
   */
  logout() {
    Storage.setCurrentUserId(null);
  },

  /**
   * Lấy chữ cái đầu làm avatar hiển thị.
   */
  getInitials(fullName) {
    if (!fullName) return "?";
    const parts = fullName.trim().split(/\s+/);
    return parts[parts.length - 1][0].toUpperCase();
  }
};
