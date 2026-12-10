/**
 * storage.js - Quản lý lưu trữ dữ liệu bằng localStorage của trình duyệt
 * Giúp toàn bộ thay đổi (bài viết, bình luận, kết bạn, kiểm duyệt) được giữ nguyên khi tải lại trang.
 */

const STORAGE_KEY = "studyhub_ltm_db_v1";
const SESSION_KEY = "studyhub_ltm_current_user_id";

const Storage = {
  /**
   * Đọc toàn bộ cơ sở dữ liệu từ localStorage.
   * Nếu chưa có, khởi tạo từ INITIAL_DATA trong data.js.
   */
  getDB() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const cloned = JSON.parse(JSON.stringify(INITIAL_DATA));
      this.saveDB(cloned);
      return cloned;
    }
    try {
      return JSON.parse(raw);
    } catch (err) {
      console.error("Lỗi đọc dữ liệu localStorage, khôi phục mặc định:", err);
      const cloned = JSON.parse(JSON.stringify(INITIAL_DATA));
      this.saveDB(cloned);
      return cloned;
    }
  },

  /**
   * Lưu toàn bộ cơ sở dữ liệu xuống localStorage.
   */
  saveDB(db) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  },

  /**
   * Khôi phục lại dữ liệu mẫu ban đầu.
   */
  resetDB() {
    const cloned = JSON.parse(JSON.stringify(INITIAL_DATA));
    this.saveDB(cloned);
    localStorage.removeItem(SESSION_KEY);
    return cloned;
  },

  /**
   * Lấy ID người dùng đang đăng nhập (null nếu là Khách thăm).
   */
  getCurrentUserId() {
    return localStorage.getItem(SESSION_KEY);
  },

  /**
   * Lưu ID người dùng đang đăng nhập.
   */
  setCurrentUserId(userId) {
    if (userId) {
      localStorage.setItem(SESSION_KEY, userId);
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }
};
