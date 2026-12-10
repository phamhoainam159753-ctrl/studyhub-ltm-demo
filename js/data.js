/**
 * data.js - Quản lý cấu trúc dữ liệu mẫu & các hàm dùng chung trên localStorage
 * Phụ trách: Thành viên B (Nam) - Phần A: Khởi tạo hệ thống & Dữ liệu mẫu
 *
 * 4 khóa (key) chính trong localStorage theo thống nhất của nhóm:
 *  - studyhub_users        : Danh sách tài khoản (role: 'user' | 'mod')
 *  - studyhub_current_user : Tài khoản đang đăng nhập (null = Khách thăm)
 *  - studyhub_posts        : Danh sách bài thảo luận
 *  - studyhub_resources    : Danh sách tài liệu học tập
 * Khóa bổ sung cho Phần D (Báo cáo, Tin nhắn, Nhật ký kiểm duyệt):
 *  - studyhub_reports, studyhub_messages, studyhub_mod_logs
 */

const KEYS = {
  USERS: "studyhub_users",
  CURRENT_USER: "studyhub_current_user",
  POSTS: "studyhub_posts",
  RESOURCES: "studyhub_resources",
  REPORTS: "studyhub_reports",
  MESSAGES: "studyhub_messages",
  MOD_LOGS: "studyhub_mod_logs"
};

const TOPICS = [
  "HTML & Form",
  "CSS & Responsive",
  "JavaScript & DOM",
  "LocalStorage & API",
  "Hỏi đáp Đồ án"
];

const SEED_USERS = [
  {
    id: "u1",
    username: "minhanh",
    password: "123456",
    fullName: "Nguyễn Minh Anh",
    email: "minhanh@student.edu.vn",
    major: "Công nghệ thông tin",
    bio: "Sinh viên năm 3 yêu thích Web Frontend, Flexbox và JavaScript thuần.",
    role: "user",
    friends: ["u2"],
    friendRequests: ["u3"], // Lời mời kết bạn đang chờ nhận
    friendRequestsSent: [],
    savedPosts: ["p1"],
    sharedNotifications: []
  },
  {
    id: "u2",
    username: "hoangnam",
    password: "123456",
    fullName: "Phạm Hoàng Nam",
    email: "hoangnam@student.edu.vn",
    major: "Kỹ thuật phần mềm",
    bio: "Đang ôn tập DOM Event và LocalStorage cho đồ án cuối kỳ Lập trình mạng.",
    role: "user",
    friends: ["u1"],
    friendRequests: [],
    friendRequestsSent: [],
    savedPosts: [],
    sharedNotifications: [
      {
        id: "sn1",
        fromUserId: "u1",
        resourceId: "r1",
        note: "Nam xem slide CSS Flexbox này nhé, dễ hiểu lắm!",
        createdAt: "2026-12-08T10:00:00"
      }
    ]
  },
  {
    id: "u3",
    username: "thuha",
    password: "123456",
    fullName: "Lê Thu Hà",
    email: "thuha@student.edu.vn",
    major: "Hệ thống thông tin",
    bio: "Tìm bạn cùng nhóm trao đổi tài liệu HTML5 & Form.",
    role: "user",
    friends: [],
    friendRequests: [],
    friendRequestsSent: ["u1"],
    savedPosts: [],
    sharedNotifications: []
  },
  {
    id: "u4",
    username: "mod_thayhung",
    password: "123456",
    fullName: "TS. Lê Quang Hùng",
    email: "hunglq@university.edu.vn",
    major: "Giảng viên / Kiểm duyệt viên",
    bio: "Phụ trách kiểm duyệt nội dung học thuật và hỗ trợ sinh viên môn Lập trình mạng.",
    role: "mod", // Người kiểm duyệt
    friends: ["u1", "u2"],
    friendRequests: [],
    friendRequestsSent: [],
    savedPosts: [],
    sharedNotifications: []
  }
];

const SEED_POSTS = [
  {
    id: "p1",
    authorId: "u1",
    title: "Tổng hợp kinh nghiệm chia bố cục Responsive bằng CSS Flexbox & Grid",
    topic: "CSS & Responsive",
    content:
      "Chào mọi người, khi làm đồ án cuối kỳ môn Lập trình mạng, mình thấy kết hợp CSS Grid cho khung tổng thể và Flexbox cho thanh điều hướng + các thẻ bài viết rất gọn.\n\nLưu ý đặt @media (max-width: 768px) để chuyển sang 1 cột trên điện thoại cho khỏi bị tràn ngang nhé!",
    scope: "public",
    status: "approved",
    modNote: "",
    mediaType: "image",
    mediaUrl: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=900&q=70",
    likes: ["u2", "u3", "u4"],
    dislikes: [],
    createdAt: "2026-12-09T09:15:00",
    comments: [
      {
        id: "c1",
        authorId: "u2",
        content: "Chuẩn luôn! Mình áp dụng theo file Tuần 4 - Display, Position Flexbox.pdf thấy rất mượt.",
        mediaType: "none",
        mediaUrl: "",
        createdAt: "2026-12-09T09:30:00",
        replies: [
          {
            id: "rep1",
            authorId: "u1",
            content: "Đúng rồi Nam, nhớ thêm box-sizing: border-box nữa nha!",
            createdAt: "2026-12-09T09:45:00"
          }
        ]
      }
    ]
  },
  {
    id: "p2",
    authorId: "u2",
    title: "Cách lưu danh sách bài viết và tài khoản bằng LocalStorage không bị mất khi F5",
    topic: "LocalStorage & API",
    content:
      "Mọi người nhớ dùng JSON.stringify(data) trước khi gọi localStorage.setItem(), và dùng JSON.parse() khi lấy ra nhé. Nếu dữ liệu chưa có trong localStorage thì nạp dữ liệu mẫu ban đầu.",
    scope: "public",
    status: "approved",
    modNote: "",
    mediaType: "video",
    mediaUrl: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
    likes: ["u1", "u4"],
    dislikes: [],
    createdAt: "2026-12-09T14:20:00",
    comments: []
  },
  {
    id: "p3",
    authorId: "u1",
    title: "[Nhóm bạn thân] Lịch ôn tập vấn đáp HTML, CSS, JS thuần tuần này",
    topic: "Hỏi đáp Đồ án",
    content:
      "Bài này mình để chế độ Friends để chỉ bạn bè trong danh sách mới nhìn thấy. Tối thứ 5 lúc 20h mình và Nam cùng rà soát lại phần DOM Event và Form validation nhé!",
    scope: "friends",
    status: "approved",
    modNote: "",
    mediaType: "none",
    mediaUrl: "",
    likes: ["u2"],
    dislikes: [],
    createdAt: "2026-12-09T19:00:00",
    comments: []
  },
  {
    id: "p4",
    authorId: "u3",
    title: "Hỏi về sự khác nhau giữa event.target và event.currentTarget trong DOM Event",
    topic: "JavaScript & DOM",
    content:
      "Khi mình gắn sự kiện click lên thẻ cha <ul> bằng Event Delegation thì lấy nút <li> vừa bấm bằng event.target hay event.currentTarget vậy mọi người?",
    scope: "public",
    status: "pending",
    modNote: "",
    mediaType: "none",
    mediaUrl: "",
    likes: [],
    dislikes: [],
    createdAt: "2026-12-10T08:10:00",
    comments: []
  },
  {
    id: "p5",
    authorId: "u1",
    title: "Ghi chú nháp riêng tư: Các câu hỏi dễ bị hỏi khi vấn đáp",
    topic: "Hỏi đáp Đồ án",
    content: "Bài này đặt phạm vi Only Me để kiểm tra logic lọc: chỉ tác giả Nguyễn Minh Anh mới xem được.",
    scope: "only_me",
    status: "approved",
    modNote: "",
    mediaType: "none",
    mediaUrl: "",
    likes: [],
    dislikes: [],
    createdAt: "2026-12-10T08:30:00",
    comments: []
  }
];

const SEED_RESOURCES = [
  {
    id: "r1",
    authorId: "u1",
    title: "Tuần 4 - Display, Position & Flexbox.pdf",
    topic: "CSS & Responsive",
    type: "PDF",
    scope: "public",
    status: "approved",
    modNote: "",
    url: "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_flexible_box_layout",
    localPath: "D:\\Study\\Lập trình mạng\\Tuần 4 - Display, Position  Flexbox.pdf",
    description: "Tài liệu chính thức môn Lập trình mạng hướng dẫn Display, Position và Flexbox chia layout hiện đại.",
    helpfulBy: ["u2", "u4"],
    savedBy: ["u1", "u2", "u4"],
    createdAt: "2026-12-05T08:00:00"
  },
  {
    id: "r2",
    authorId: "u2",
    title: "Xử lý Form JS và LocalStorage (DOM_Event.pdf)",
    topic: "LocalStorage & API",
    type: "PDF",
    scope: "public",
    status: "approved",
    modNote: "",
    url: "https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage",
    localPath: "D:\\Study\\Lập trình mạng\\Xử lý form js và local.pdf",
    description: "Tổng hợp cách lấy dữ liệu Form HTML bằng JavaScript, kiểm tra hợp lệ và lưu trữ xuống LocalStorage.",
    helpfulBy: ["u1", "u3", "u4"],
    savedBy: ["u2"],
    createdAt: "2026-12-06T11:30:00"
  },
  {
    id: "r3",
    authorId: "u4",
    title: "Slide 03 CSS & 04 JS Update - Tài liệu ôn tập trọng tâm",
    topic: "JavaScript & DOM",
    type: "Slide",
    scope: "public",
    status: "approved",
    modNote: "",
    url: "https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model",
    localPath: "D:\\Study\\Lập trình mạng\\04 JS (update).pdf",
    description: "Slide bài giảng cập nhật về Hàm, Mảng, Vòng lặp, Đối tượng và thao tác DOM cơ bản đến nâng cao.",
    helpfulBy: ["u1", "u2"],
    savedBy: ["u1"],
    createdAt: "2026-12-07T15:00:00"
  },
  {
    id: "r4",
    authorId: "u1",
    title: "Bộ đề ôn tập HTML & Form (index.html + app.js)",
    topic: "HTML & Form",
    type: "Code",
    scope: "friends",
    status: "approved",
    modNote: "",
    url: "https://developer.mozilla.org/en-US/docs/Learn/Forms",
    localPath: "D:\\Study\\Lập trình mạng\\ôn tập\\app.js",
    description: "Mã nguồn ôn tập chia sẻ riêng cho bạn bè tham khảo trước buổi vấn đáp.",
    helpfulBy: ["u2"],
    savedBy: [],
    createdAt: "2026-12-09T20:15:00"
  }
];

const SEED_REPORTS = [
  {
    id: "rep_01",
    targetType: "post",
    targetId: "p2",
    reporterId: "u3",
    reason: "Thông tin sai lệch kiến thức",
    note: "Cần bổ sung lưu ý về giới hạn dung lượng 5MB của LocalStorage.",
    priority: "medium",
    status: "pending",
    resolutionNote: "",
    createdAt: "2026-12-09T18:00:00"
  }
];

const SEED_MESSAGES = [
  {
    id: "m1",
    fromId: "u2",
    toId: "u1",
    text: "Minh Anh ơi, phần kiểm duyệt bài viết mình test bằng tài khoản mod_thayhung nhé!",
    createdAt: "2026-12-09T21:00:00"
  },
  {
    id: "m2",
    fromId: "u1",
    toId: "u2",
    text: "Ok Nam, mình đã tạo sẵn bài pending của Thu Hà để thầy/mod bấm duyệt thử luôn rồi.",
    createdAt: "2026-12-09T21:05:00"
  }
];

const SEED_MOD_LOGS = [
  {
    id: "log1",
    modId: "u4",
    action: "Duyệt tài liệu",
    targetTitle: "Slide 03 CSS & 04 JS Update",
    createdAt: "2026-12-07T15:05:00"
  }
];

// ================= CÁC HÀM ĐỌC / GHI LOCALSTORAGE & UI CHUNG =================
const StudyHub = {
  KEYS,
  TOPICS,

  /**
   * Khởi tạo dữ liệu mẫu vào localStorage nếu chưa tồn tại.
   */
  initSeedData() {
    if (!localStorage.getItem(KEYS.USERS)) {
      localStorage.setItem(KEYS.USERS, JSON.stringify(SEED_USERS));
    }
    if (!localStorage.getItem(KEYS.POSTS)) {
      localStorage.setItem(KEYS.POSTS, JSON.stringify(SEED_POSTS));
    }
    if (!localStorage.getItem(KEYS.RESOURCES)) {
      localStorage.setItem(KEYS.RESOURCES, JSON.stringify(SEED_RESOURCES));
    }
    if (!localStorage.getItem(KEYS.REPORTS)) {
      localStorage.setItem(KEYS.REPORTS, JSON.stringify(SEED_REPORTS));
    }
    if (!localStorage.getItem(KEYS.MESSAGES)) {
      localStorage.setItem(KEYS.MESSAGES, JSON.stringify(SEED_MESSAGES));
    }
    if (!localStorage.getItem(KEYS.MOD_LOGS)) {
      localStorage.setItem(KEYS.MOD_LOGS, JSON.stringify(SEED_MOD_LOGS));
    }
  },

  resetAllData() {
    localStorage.setItem(KEYS.USERS, JSON.stringify(SEED_USERS));
    localStorage.setItem(KEYS.POSTS, JSON.stringify(SEED_POSTS));
    localStorage.setItem(KEYS.RESOURCES, JSON.stringify(SEED_RESOURCES));
    localStorage.setItem(KEYS.REPORTS, JSON.stringify(SEED_REPORTS));
    localStorage.setItem(KEYS.MESSAGES, JSON.stringify(SEED_MESSAGES));
    localStorage.setItem(KEYS.MOD_LOGS, JSON.stringify(SEED_MOD_LOGS));
    localStorage.removeItem(KEYS.CURRENT_USER);
  },

  getList(key) {
    this.initSeedData();
    try {
      return JSON.parse(localStorage.getItem(key)) || [];
    } catch {
      return [];
    }
  },

  saveList(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  },

  getUsers() {
    return this.getList(KEYS.USERS);
  },
  saveUsers(list) {
    this.saveList(KEYS.USERS, list);
  },

  getPosts() {
    return this.getList(KEYS.POSTS);
  },
  savePosts(list) {
    this.saveList(KEYS.POSTS, list);
  },

  getResources() {
    return this.getList(KEYS.RESOURCES);
  },
  saveResources(list) {
    this.saveList(KEYS.RESOURCES, list);
  },

  getReports() {
    return this.getList(KEYS.REPORTS);
  },
  saveReports(list) {
    this.saveList(KEYS.REPORTS, list);
  },

  getMessages() {
    return this.getList(KEYS.MESSAGES);
  },
  saveMessages(list) {
    this.saveList(KEYS.MESSAGES, list);
  },

  getModLogs() {
    return this.getList(KEYS.MOD_LOGS);
  },
  saveModLogs(list) {
    this.saveList(KEYS.MOD_LOGS, list);
  },

  /**
   * Lấy người dùng đang đăng nhập (luôn đồng bộ mới nhất từ studyhub_users).
   * Trả về null nếu là Khách thăm.
   */
  getCurrentUser() {
    this.initSeedData();
    const raw = localStorage.getItem(KEYS.CURRENT_USER);
    if (!raw) return null;
    try {
      const sessionUser = JSON.parse(raw);
      if (!sessionUser || !sessionUser.id) return null;
      const fresh = this.getUsers().find((u) => u.id === sessionUser.id) || null;
      if (fresh) {
        localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(fresh));
      }
      return fresh;
    } catch {
      return null;
    }
  },

  setCurrentUser(user) {
    if (user) {
      localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(KEYS.CURRENT_USER);
    }
  },

  isModerator(user) {
    return Boolean(user && user.role === "mod");
  },

  findUser(userId) {
    return (
      this.getUsers().find((u) => u.id === userId) || {
        id: userId,
        fullName: "Thành viên",
        username: "unknown",
        role: "user",
        friends: []
      }
    );
  },

  /**
   * Kiểm tra quyền xem một bài thảo luận hoặc tài liệu theo phạm vi & trạng thái duyệt.
   */
  canViewItem(item, currentUser) {
    const isAuthor = currentUser && item.authorId === currentUser.id;
    const isMod = this.isModerator(currentUser);

    if (item.status !== "approved") {
      return isAuthor || isMod;
    }
    if (item.scope === "public") return true;
    if (!currentUser) return false;
    if (isAuthor) return true;
    if (item.scope === "friends") {
      const author = this.findUser(item.authorId);
      return Array.isArray(author.friends) && author.friends.includes(currentUser.id);
    }
    return false;
  },

  escapeHTML(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  },

  formatDate(isoStr) {
    if (!isoStr) return "";
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return isoStr;
    return d.toLocaleString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  },

  getInitials(fullName) {
    if (!fullName) return "?";
    const parts = fullName.trim().split(/\s+/);
    return parts[parts.length - 1][0].toUpperCase();
  },

  scopeLabel(scope) {
    if (scope === "public") return "🌐 Public";
    if (scope === "friends") return "👥 Friends";
    return "🔒 Only Me";
  },

  statusLabel(status) {
    if (status === "approved") return "Đã duyệt";
    if (status === "pending") return "Chờ kiểm duyệt";
    return "Yêu cầu chỉnh sửa";
  },

  renderMediaHTML(mediaType, mediaUrl, isComment = false) {
    if (!mediaType || mediaType === "none" || !mediaUrl) return "";
    const safeUrl = this.escapeHTML(mediaUrl.trim());
    const wrapperClass = isComment ? "comment-media" : "post-media";

    if (mediaType === "image") {
      return `<div class="${wrapperClass}"><img src="${safeUrl}" alt="Hình ảnh đính kèm" loading="lazy" /></div>`;
    }
    if (mediaType === "video") {
      if (safeUrl.includes("youtube.com/watch?v=")) {
        const vidId = safeUrl.split("v=")[1].split("&")[0];
        return `<div class="${wrapperClass}"><iframe src="https://www.youtube.com/embed/${vidId}" allowfullscreen title="Video đính kèm"></iframe></div>`;
      }
      if (safeUrl.includes("youtu.be/")) {
        const vidId = safeUrl.split("youtu.be/")[1].split("?")[0];
        return `<div class="${wrapperClass}"><iframe src="https://www.youtube.com/embed/${vidId}" allowfullscreen title="Video đính kèm"></iframe></div>`;
      }
      return `
        <div class="${wrapperClass}">
          <video controls preload="metadata">
            <source src="${safeUrl}" type="video/mp4" />
          </video>
        </div>
      `;
    }
    return "";
  },

  showToast(message, type = "info") {
    let container = document.getElementById("toastContainer");
    if (!container) {
      container = document.createElement("div");
      container.id = "toastContainer";
      container.className = "toast-container";
      document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = `toast ${type === "success" ? "toast-success" : type === "error" ? "toast-error" : ""}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 3200);
  },

  /**
   * Render Header & Thanh điều hướng dùng chung cho tất cả các trang HTML.
   * @param {string} activePage - 'home' | 'detail' | 'resources' | 'profile' | 'admin' | 'auth'
   */
  renderSharedHeader(activePage) {
    const headerEl = document.getElementById("siteHeader");
    if (!headerEl) return;

    const user = this.getCurrentUser();
    const isMod = this.isModerator(user);
    const posts = this.getPosts();
    const resources = this.getResources();
    const reports = this.getReports();

    const friendBadgeCount = user ? (user.friendRequests || []).length + (user.sharedNotifications || []).length : 0;
    const modBadgeCount = isMod
      ? posts.filter((p) => p.status !== "approved").length +
        resources.filter((r) => r.status !== "approved").length +
        reports.filter((rp) => rp.status === "pending").length
      : 0;

    headerEl.innerHTML = `
      <div class="header-topbar">
        <div class="container header-inner">
          <div class="header-brand-group">
            <button id="btnMobileMenu" class="btn-icon mobile-only" aria-label="Mở menu">☰</button>
            <a href="index.html" class="logo">
              <span class="logo-text">Study<strong>Hub</strong></span>
            </a>

            <div class="explore-dropdown" id="exploreDropdown">
              <button type="button" class="btn btn-outline btn-sm" id="btnExploreMenu">Khám phá ▾</button>
              <div class="dropdown-menu hidden" id="exploreMenuList">
                <a class="dropdown-item" href="resources.html"><span>🌐 Tất cả chủ đề</span><span>→</span></a>
                ${TOPICS.map(
                  (t) =>
                    `<a class="dropdown-item" href="resources.html?topic=${encodeURIComponent(t)}"><span>${this.escapeHTML(t)}</span><span>→</span></a>`
                ).join("")}
              </div>
            </div>
          </div>

          <form class="search-bar" id="globalSearchForm" role="search">
            <label for="globalSearchInput" class="sr-only">Tìm kiếm nội dung</label>
            <input type="search" id="globalSearchInput" placeholder="Tìm bài thảo luận hoặc tài liệu..." autocomplete="off" />
            <button type="submit" class="search-submit-btn" aria-label="Tìm kiếm">🔍</button>
          </form>

          <div class="header-actions">
            ${
              !user
                ? `
                  <a href="auth.html?mode=login" class="btn btn-ghost btn-sm">Đăng nhập</a>
                  <a href="auth.html?mode=register" class="btn btn-primary btn-sm">Tham gia miễn phí</a>
                `
                : `
                  <a href="profile.html" class="user-pill" style="text-decoration:none;color:inherit;" title="${isMod ? "Người kiểm duyệt" : "Người đăng bài"}">
                    <span class="avatar">${this.getInitials(user.fullName)}</span>
                    <span style="font-size:0.84rem;font-weight:700;">${this.escapeHTML(user.fullName)}</span>
                  </a>
                  <button type="button" class="btn btn-ghost btn-sm" id="btnSharedLogout">Đăng xuất</button>
                `
            }
          </div>
        </div>
      </div>

      <div class="header-subnav">
        <div class="container">
          <nav class="top-nav" id="sharedTopNav" aria-label="Điều hướng chính">
            <ul class="nav-list">
              <li><a href="index.html" class="nav-link ${activePage === "home" ? "active" : ""}">Trang chủ & Thảo luận</a></li>
              <li><a href="resources.html" class="nav-link ${activePage === "resources" ? "active" : ""}">📚 Kho Tài nguyên</a></li>
              ${
                user
                  ? `
                    <li>
                      <a href="profile.html" class="nav-link ${activePage === "profile" ? "active" : ""}">
                        👤 Cá nhân & Kết nối ${friendBadgeCount > 0 ? `<span class="badge-pill">${friendBadgeCount}</span>` : ""}
                      </a>
                    </li>
                  `
                  : ""
              }
              ${
                isMod
                  ? `
                    <li>
                      <a href="admin.html" class="nav-link nav-mod ${activePage === "admin" ? "active" : ""}">
                        🛡️ Kiểm duyệt ${modBadgeCount > 0 ? `<span class="badge-pill badge-danger">${modBadgeCount}</span>` : ""}
                      </a>
                    </li>
                  `
                  : ""
              }
            </ul>
          </nav>
        </div>
      </div>
    `;

    // Gắn sự kiện cho Header dùng chung
    const btnExplore = document.getElementById("btnExploreMenu");
    const exploreMenu = document.getElementById("exploreMenuList");
    if (btnExplore && exploreMenu) {
      btnExplore.addEventListener("click", (e) => {
        e.stopPropagation();
        exploreMenu.classList.toggle("hidden");
      });
      document.addEventListener("click", (e) => {
        if (!e.target.closest("#exploreDropdown")) exploreMenu.classList.add("hidden");
      });
    }

    const btnMobile = document.getElementById("btnMobileMenu");
    const topNav = document.getElementById("sharedTopNav");
    if (btnMobile && topNav) {
      btnMobile.addEventListener("click", () => topNav.classList.toggle("mobile-open"));
    }

    const btnLogout = document.getElementById("btnSharedLogout");
    if (btnLogout) {
      btnLogout.addEventListener("click", () => {
        this.setCurrentUser(null);
        window.location.href = "index.html";
      });
    }

    // Tìm kiếm toàn cục: nếu không ở index/resources thì điều hướng kèm ?q=
    const searchForm = document.getElementById("globalSearchForm");
    const searchInput = document.getElementById("globalSearchInput");
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get("q") && searchInput) {
      searchInput.value = urlParams.get("q");
    }
    if (searchForm) {
      searchForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const q = searchInput.value.trim();
        if (activePage === "resources") {
          window.dispatchEvent(new CustomEvent("studyhub:search", { detail: q }));
        } else if (activePage === "home") {
          window.dispatchEvent(new CustomEvent("studyhub:search", { detail: q }));
        } else {
          window.location.href = `index.html?q=${encodeURIComponent(q)}`;
        }
      });
    }
  },

  /**
   * Tạo và mở Modal Báo cáo nội dung vi phạm dùng chung (Phần D).
   */
  openReportModal(targetType, targetId, targetTitle) {
    const user = this.getCurrentUser();
    if (!user) {
      this.showToast("Vui lòng đăng nhập để báo cáo nội dung vi phạm.", "error");
      setTimeout(() => (window.location.href = "auth.html?mode=login"), 700);
      return;
    }

    let modal = document.getElementById("sharedReportModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "sharedReportModal";
      modal.className = "modal hidden";
      modal.innerHTML = `
        <div class="modal-backdrop" id="sharedReportBackdrop"></div>
        <div class="modal-dialog">
          <div class="modal-header">
            <h2>🚩 Báo cáo nội dung không phù hợp</h2>
            <button class="btn-icon" id="sharedReportClose" aria-label="Đóng">✕</button>
          </div>
          <form id="sharedReportForm" class="modal-body stack-form">
            <input type="hidden" id="srTargetType" />
            <input type="hidden" id="srTargetId" />
            <p id="srPreview" class="preview-quote"></p>
            <div class="form-group">
              <label for="srReason">Lý do báo cáo *</label>
              <select id="srReason" required>
                <option value="Spam / Quảng cáo">Spam / Quảng cáo</option>
                <option value="Ngôn từ thiếu chuẩn mực">Ngôn từ thiếu chuẩn mực</option>
                <option value="Thông tin sai lệch kiến thức">Thông tin sai lệch kiến thức</option>
                <option value="Liên kết độc hại / Vi phạm bản quyền">Liên kết độc hại / Vi phạm bản quyền</option>
                <option value="Nội dung không liên quan học tập">Nội dung không liên quan học tập</option>
              </select>
            </div>
            <div class="form-group">
              <label for="srNote">Mô tả thêm (Tùy chọn)</label>
              <textarea id="srNote" rows="3" placeholder="Cung cấp thêm chi tiết giúp kiểm duyệt viên xử lý nhanh hơn..."></textarea>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline" id="sharedReportCancel">Hủy</button>
              <button type="submit" class="btn btn-danger">Gửi báo cáo</button>
            </div>
          </form>
        </div>
      `;
      document.body.appendChild(modal);

      const closeFn = () => modal.classList.add("hidden");
      document.getElementById("sharedReportBackdrop").addEventListener("click", closeFn);
      document.getElementById("sharedReportClose").addEventListener("click", closeFn);
      document.getElementById("sharedReportCancel").addEventListener("click", closeFn);

      document.getElementById("sharedReportForm").addEventListener("submit", (e) => {
        e.preventDefault();
        const currUser = this.getCurrentUser();
        if (!currUser) return;
        const reports = this.getReports();
        const tId = document.getElementById("srTargetId").value;
        const tType = document.getElementById("srTargetType").value;
        const existCount = reports.filter((r) => r.targetId === tId && r.status === "pending").length;

        reports.unshift({
          id: "rp_" + Date.now(),
          targetType: tType,
          targetId: tId,
          reporterId: currUser.id,
          reason: document.getElementById("srReason").value,
          note: document.getElementById("srNote").value.trim(),
          priority: existCount >= 1 ? "high" : "medium",
          status: "pending",
          resolutionNote: "",
          createdAt: new Date().toISOString()
        });
        this.saveReports(reports);
        closeFn();
        this.showToast("Đã gửi báo cáo tới Người kiểm duyệt!", "success");
        this.renderSharedHeader(document.body.dataset.page || "home");
      });
    }

    document.getElementById("srTargetType").value = targetType;
    document.getElementById("srTargetId").value = targetId;
    document.getElementById("srPreview").textContent = `Nội dung bị báo cáo: "${targetTitle}"`;
    document.getElementById("srNote").value = "";
    modal.classList.remove("hidden");
  }
};

window.StudyHub = StudyHub;
