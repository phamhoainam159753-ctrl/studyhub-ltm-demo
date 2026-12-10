/**
 * app.js - Logic điều khiển chính của nền tảng StudyHub (JavaScript thuần)
 * Bao gồm:
 *  - Điều hướng tab & lọc theo chủ đề / tìm kiếm
 *  - Quản lý Bài thảo luận (Tạo, Sửa, Xóa, Phạm vi hiển thị, Like/Dislike, Bình luận + Media + Reply)
 *  - Quản lý Chia sẻ tài liệu (Chia sẻ, Lọc, Sắp xếp, Lưu, Mở xem, Đánh dấu hữu ích, Gửi cho bạn bè)
 *  - Quản lý Kết nối bạn bè (Gửi/Chấp nhận/Từ chối lời mời, Nhắn tin trao đổi)
 *  - Quản lý Hồ sơ & Thống kê cá nhân
 *  - Trung tâm Kiểm duyệt & Theo dõi hệ thống (dành cho Moderator)
 */

(function () {
  "use strict";

  // Trạng thái giao diện hiện tại
  const state = {
    activeTab: "feed",
    selectedTopic: "all",
    searchQuery: "",
    postSort: "newest",
    postScope: "all",
    resType: "all",
    resSort: "newest",
    resScope: "all",
    activeChatFriendId: null
  };

  const TOPICS = [
    "HTML & Form",
    "CSS & Responsive",
    "JavaScript & DOM",
    "LocalStorage & API",
    "Hỏi đáp Đồ án"
  ];

  // ================= TIỆN ÍCH CHUNG =================
  function $(id) {
    return document.getElementById(id);
  }

  function escapeHTML(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatDate(isoStr) {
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
  }

  function showToast(message, type = "info") {
    const container = $("toastContainer");
    const toast = document.createElement("div");
    toast.className = `toast ${type === "success" ? "toast-success" : type === "error" ? "toast-error" : ""}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3200);
  }

  function openModal(id) {
    $(id).classList.remove("hidden");
  }

  function closeModal(id) {
    $(id).classList.add("hidden");
  }

  function scopeLabel(scope) {
    if (scope === "public") return "🌐 Public";
    if (scope === "friends") return "👥 Friends";
    return "🔒 Only Me";
  }

  function statusLabel(status) {
    if (status === "approved") return "Đã duyệt";
    if (status === "pending") return "Chờ kiểm duyệt";
    return "Yêu cầu chỉnh sửa";
  }

  function findUser(db, userId) {
    return db.users.find((u) => u.id === userId) || { fullName: "Người dùng ẩn", username: "unknown", role: "user" };
  }

  /**
   * Kiểm tra người dùng hiện tại có được phép xem một bài viết / tài liệu hay không.
   */
  function canViewItem(item, currentUser, db) {
    const isAuthor = currentUser && item.authorId === currentUser.id;
    const isMod = Auth.isModerator(currentUser);

    // Nếu chưa duyệt hoặc cần sửa: chỉ tác giả hoặc người kiểm duyệt mới thấy
    if (item.status !== "approved") {
      return isAuthor || isMod;
    }

    if (item.scope === "public") return true;
    if (!currentUser) return false;
    if (isAuthor) return true;

    if (item.scope === "friends") {
      const author = findUser(db, item.authorId);
      return Array.isArray(author.friends) && author.friends.includes(currentUser.id);
    }

    // only_me
    return false;
  }

  /**
   * Bắt buộc đăng nhập trước khi thực hiện tương tác của thành viên.
   */
  function requireLogin(actionText) {
    const db = Storage.getDB();
    const user = Auth.getCurrentUser(db);
    if (!user) {
      showToast(`Vui lòng đăng nhập để ${actionText}.`, "error");
      openModal("authModal");
      return null;
    }
    return { db, user };
  }

  /**
   * Render thẻ media (ảnh, video MP4 hoặc iframe YouTube) an toàn.
   */
  function renderMediaHTML(mediaType, mediaUrl, isComment = false) {
    if (!mediaType || mediaType === "none" || !mediaUrl) return "";
    const safeUrl = escapeHTML(mediaUrl.trim());
    const wrapperClass = isComment ? "comment-media" : "post-media";

    if (mediaType === "image") {
      return `<div class="${wrapperClass}"><img src="${safeUrl}" alt="Hình ảnh đính kèm" loading="lazy" /></div>`;
    }

    if (mediaType === "video") {
      // Hỗ trợ link YouTube (chuyển sang embed) hoặc video mp4 trực tiếp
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
            Trình duyệt không hỗ trợ phát video này.
          </video>
        </div>
      `;
    }
    return "";
  }

  // ================= RENDER HEADER & SIDEBARS =================
  function renderHeaderAndNav() {
    const db = Storage.getDB();
    const user = Auth.getCurrentUser(db);
    const authArea = $("headerAuthArea");
    const roleChip = $("roleIndicator");
    const navModItem = $("navModItem");
    const guestBanner = $("guestBanner");

    if (!user) {
      authArea.innerHTML = `
        <button class="btn btn-outline btn-sm" id="btnHeaderLogin">Đăng nhập</button>
        <button class="btn btn-primary btn-sm" id="btnHeaderRegister">Đăng ký</button>
      `;
      $("btnHeaderLogin").addEventListener("click", () => {
        switchAuthTab("login");
        openModal("authModal");
      });
      $("btnHeaderRegister").addEventListener("click", () => {
        switchAuthTab("register");
        openModal("authModal");
      });

      roleChip.className = "role-chip role-guest";
      roleChip.textContent = "Khách thăm (Chỉ xem Public)";
      navModItem.classList.add("hidden");
      guestBanner.classList.remove("hidden");
      $("navFriendBadge").classList.add("hidden");
    } else {
      const isMod = Auth.isModerator(user);
      authArea.innerHTML = `
        <div class="user-pill">
          <span class="avatar">${Auth.getInitials(user.fullName)}</span>
          <span style="font-size:0.86rem;font-weight:600;">${escapeHTML(user.fullName)}</span>
        </div>
        <button class="btn btn-outline btn-sm" id="btnLogout">Đăng xuất</button>
      `;
      $("btnLogout").addEventListener("click", () => {
        Auth.logout();
        if (state.activeTab === "moderator") state.activeTab = "feed";
        showToast("Đã đăng xuất về chế độ Khách thăm.");
        renderAll();
      });

      roleChip.className = isMod ? "role-chip role-mod" : "role-chip role-user";
      roleChip.textContent = isMod ? "🛡️ Người kiểm duyệt" : "✍️ Người đăng bài";
      guestBanner.classList.add("hidden");

      // Badge lời mời kết bạn
      const reqCount = (user.friendRequestsReceived || []).length + (user.sharedNotifications || []).length;
      const friendBadge = $("navFriendBadge");
      if (reqCount > 0) {
        friendBadge.textContent = reqCount;
        friendBadge.classList.remove("hidden");
      } else {
        friendBadge.classList.add("hidden");
      }

      // Hiển thị tab Kiểm duyệt nếu là Moderator
      if (isMod) {
        navModItem.classList.remove("hidden");
        const pendingPosts = db.posts.filter((p) => p.status !== "approved").length;
        const pendingRes = db.resources.filter((r) => r.status !== "approved").length;
        const pendingReports = db.reports.filter((rp) => rp.status === "pending").length;
        const totalMod = pendingPosts + pendingRes + pendingReports;
        const modBadge = $("navModBadge");
        if (totalMod > 0) {
          modBadge.textContent = totalMod;
          modBadge.classList.remove("hidden");
        } else {
          modBadge.classList.add("hidden");
        }
      } else {
        navModItem.classList.add("hidden");
      }
    }

    // Cập nhật active tab trên thanh nav
    document.querySelectorAll(".nav-link").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === state.activeTab);
    });
    document.querySelectorAll(".tab-panel").forEach((panel) => {
      panel.classList.toggle("hidden", panel.id !== `tab-${state.activeTab}`);
    });
  }

  function renderSidebars() {
    const db = Storage.getDB();

    // 1. Bộ lọc chủ đề bên trái
    const topicList = $("topicFilterList");
    const counts = {};
    TOPICS.forEach((t) => (counts[t] = 0));
    db.posts.forEach((p) => {
      if (counts[p.topic] !== undefined) counts[p.topic]++;
    });
    db.resources.forEach((r) => {
      if (counts[r.topic] !== undefined) counts[r.topic]++;
    });

    let topicHtml = `
      <li>
        <button class="topic-btn ${state.selectedTopic === "all" ? "active" : ""}" data-topic="all">
          <span>🌐 Tất cả chủ đề</span>
          <span>${db.posts.length + db.resources.length}</span>
        </button>
      </li>
    `;
    TOPICS.forEach((topic) => {
      topicHtml += `
        <li>
          <button class="topic-btn ${state.selectedTopic === topic ? "active" : ""}" data-topic="${escapeHTML(topic)}">
            <span># ${escapeHTML(topic)}</span>
            <span>${counts[topic]}</span>
          </button>
        </li>
      `;
    });
    topicList.innerHTML = topicHtml;

    topicList.querySelectorAll(".topic-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedTopic = btn.dataset.topic;
        renderAll();
      });
    });

    // 2. Chủ đề được quan tâm bên phải (tính theo lượt tương tác)
    const topicScore = {};
    TOPICS.forEach((t) => (topicScore[t] = 0));
    db.posts.forEach((p) => {
      if (topicScore[p.topic] !== undefined) {
        topicScore[p.topic] += p.likes.length + p.comments.length + 1;
      }
    });
    db.resources.forEach((r) => {
      if (topicScore[r.topic] !== undefined) {
        topicScore[r.topic] += r.helpfulCount + r.savedCount;
      }
    });
    const maxScore = Math.max(1, ...Object.values(topicScore));
    const sortedTopics = Object.entries(topicScore).sort((a, b) => b[1] - a[1]);

    $("trendingTopicsBox").innerHTML = sortedTopics
      .map(([name, score]) => {
        const pct = Math.round((score / maxScore) * 100);
        return `
          <div class="trending-item">
            <div class="trending-row">
              <span>${escapeHTML(name)}</span>
              <span>${score} điểm</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join("");

    // 3. Nội dung hữu ích nhất
    const topPosts = [...db.posts]
      .filter((p) => p.status === "approved" && p.scope === "public")
      .sort((a, b) => b.likes.length - a.likes.length)
      .slice(0, 3);
    const topRes = [...db.resources]
      .filter((r) => r.status === "approved" && r.scope === "public")
      .sort((a, b) => b.helpfulCount - a.helpfulCount)
      .slice(0, 2);

    const helpfulHtml = [
      ...topPosts.map(
        (p) => `<li>💬 <strong>${escapeHTML(p.title)}</strong> <br/><span class="post-time">👍 ${p.likes.length} thích • ${p.comments.length} bình luận</span></li>`
      ),
      ...topRes.map(
        (r) => `<li>📚 <strong>${escapeHTML(r.title)}</strong> <br/><span class="post-time">⭐ ${r.helpfulCount} hữu ích • 🔖 ${r.savedCount} lưu</span></li>`
      )
    ].join("");
    $("helpfulContentList").innerHTML = helpfulHtml || "<li>Chưa có nội dung nổi bật.</li>";

    // 4. Bảng thống kê cộng đồng
    $("communityStatsBody").innerHTML = `
      <tr><td>Thành viên</td><td><strong>${db.users.length}</strong></td></tr>
      <tr><td>Bài thảo luận</td><td><strong>${db.posts.length}</strong></td></tr>
      <tr><td>Tài liệu học tập</td><td><strong>${db.resources.length}</strong></td></tr>
      <tr><td>Chờ kiểm duyệt</td><td><strong>${db.posts.filter((p) => p.status !== "approved").length + db.resources.filter((r) => r.status !== "approved").length}</strong></td></tr>
    `;
  }

  // ================= TAB 1: DIỄN ĐÀN THẢO LUẬN =================
  function renderPosts() {
    const db = Storage.getDB();
    const currentUser = Auth.getCurrentUser(db);
    const container = $("postsContainer");
    const query = state.searchQuery.trim().toLowerCase();

    let list = db.posts.filter((p) => canViewItem(p, currentUser, db));

    // Lọc theo chủ đề
    if (state.selectedTopic !== "all") {
      list = list.filter((p) => p.topic === state.selectedTopic);
    }

    // Lọc theo phạm vi
    if (state.postScope !== "all") {
      list = list.filter((p) => p.scope === state.postScope);
    }

    // Lọc theo từ khóa tìm kiếm
    if (query) {
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(query) ||
          p.content.toLowerCase().includes(query) ||
          p.topic.toLowerCase().includes(query)
      );
    }

    // Sắp xếp
    list.sort((a, b) => {
      if (state.postSort === "helpful") return b.likes.length - a.likes.length;
      if (state.postSort === "discussed") return b.comments.length - a.comments.length;
      if (state.postSort === "popular") {
        const scoreB = b.likes.length * 2 + b.comments.length * 3;
        const scoreA = a.likes.length * 2 + a.comments.length * 3;
        return scoreB - scoreA;
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    if (list.length === 0) {
      container.innerHTML = `<div class="card empty-state">Không tìm thấy bài thảo luận phù hợp với bộ lọc hiện tại.</div>`;
      return;
    }

    container.innerHTML = list
      .map((post) => {
        const author = findUser(db, post.authorId);
        const isAuthor = currentUser && currentUser.id === post.authorId;
        const isLiked = currentUser && post.likes.includes(currentUser.id);
        const isDisliked = currentUser && post.dislikes.includes(currentUser.id);
        const isSaved = currentUser && (currentUser.savedPosts || []).includes(post.id);

        return `
          <article class="card post-card" data-post-id="${post.id}">
            <div class="post-header">
              <div class="post-author">
                <span class="avatar">${Auth.getInitials(author.fullName)}</span>
                <div>
                  <div class="author-name">${escapeHTML(author.fullName)} ${author.role === "moderator" ? "🛡️" : ""}</div>
                  <div class="post-time">${formatDate(post.createdAt)}</div>
                </div>
              </div>
              <div class="post-badges">
                <span class="badge badge-topic">${escapeHTML(post.topic)}</span>
                <span class="badge badge-${post.scope}">${scopeLabel(post.scope)}</span>
                ${post.status !== "approved" ? `<span class="badge badge-${post.status}">${statusLabel(post.status)}</span>` : ""}
              </div>
            </div>

            <h3 class="post-title">${escapeHTML(post.title)}</h3>
            <p class="post-body">${escapeHTML(post.content)}</p>

            ${
              post.modNote
                ? `<div class="mod-feedback-note"><strong>Ghi chú từ Kiểm duyệt viên:</strong> ${escapeHTML(post.modNote)}</div>`
                : ""
            }

            ${renderMediaHTML(post.mediaType, post.mediaUrl, false)}

            <div class="post-actions">
              <div class="action-group">
                <button class="reaction-btn ${isLiked ? "active-like" : ""}" data-action="like-post" data-id="${post.id}">
                  👍 Thích (${post.likes.length})
                </button>
                <button class="reaction-btn ${isDisliked ? "active-dislike" : ""}" data-action="dislike-post" data-id="${post.id}">
                  👎 (${post.dislikes.length})
                </button>
                <button class="reaction-btn" data-action="save-post" data-id="${post.id}">
                  ${isSaved ? "🔖 Đã lưu" : "🔖 Lưu bài"}
                </button>
                <button class="reaction-btn" data-action="report-post" data-id="${post.id}">
                  🚩 Báo cáo
                </button>
              </div>

              ${
                isAuthor
                  ? `
                <div class="action-group">
                  <select class="scope-inline-select" data-action="change-post-scope" data-id="${post.id}" title="Đổi phạm vi hiển thị">
                    <option value="public" ${post.scope === "public" ? "selected" : ""}>🌐 Public</option>
                    <option value="friends" ${post.scope === "friends" ? "selected" : ""}>👥 Friends</option>
                    <option value="only_me" ${post.scope === "only_me" ? "selected" : ""}>🔒 Only Me</option>
                  </select>
                  <button class="btn btn-outline btn-xs" data-action="edit-post" data-id="${post.id}">✏️ Sửa</button>
                  <button class="btn btn-danger btn-xs" data-action="delete-post" data-id="${post.id}">🗑️ Xóa</button>
                </div>
              `
                  : ""
              }
            </div>

            <!-- Khu vực Bình luận & Trả lời -->
            <div class="comments-section">
              <strong>💬 Bình luận (${post.comments.length})</strong>
              ${post.comments
                .map((cmt) => {
                  const cAuthor = findUser(db, cmt.authorId);
                  return `
                    <div class="comment-item">
                      <div class="comment-meta">
                        <strong>${escapeHTML(cAuthor.fullName)}</strong>
                        <span class="post-time">${formatDate(cmt.createdAt)}</span>
                      </div>
                      <p class="comment-text">${escapeHTML(cmt.content)}</p>
                      ${renderMediaHTML(cmt.mediaType, cmt.mediaUrl, true)}
                      <div class="comment-actions">
                        <button class="btn-ghost btn-xs" data-action="toggle-reply" data-post="${post.id}" data-comment="${cmt.id}">↩️ Trả lời</button>
                      </div>

                      ${
                        cmt.replies && cmt.replies.length > 0
                          ? `<div class="reply-list">
                              ${cmt.replies
                                .map((rep) => {
                                  const rAuthor = findUser(db, rep.authorId);
                                  return `
                                    <div>
                                      <div class="comment-meta">
                                        <strong>${escapeHTML(rAuthor.fullName)}</strong>
                                        <span class="post-time">${formatDate(rep.createdAt)}</span>
                                      </div>
                                      <p class="comment-text">${escapeHTML(rep.content)}</p>
                                    </div>
                                  `;
                                })
                                .join("")}
                            </div>`
                          : ""
                      }

                      <form class="comment-form hidden" id="replyForm-${cmt.id}" data-action="submit-reply" data-post="${post.id}" data-comment="${cmt.id}" style="margin-top:8px;">
                        <div class="comment-form-row">
                          <input type="text" name="replyText" placeholder="Viết câu trả lời cho ${escapeHTML(cAuthor.fullName)}..." required />
                          <button type="submit" class="btn btn-primary btn-xs">Gửi</button>
                        </div>
                      </form>
                    </div>
                  `;
                })
                .join("")}

              <form class="comment-form" data-action="submit-comment" data-post="${post.id}">
                <div class="comment-form-row">
                  <input type="text" name="commentText" placeholder="Viết bình luận thảo luận..." required />
                  <button type="submit" class="btn btn-primary btn-sm">Gửi</button>
                </div>
                <div class="comment-form-row">
                  <select name="mediaType" style="padding:6px;border-radius:6px;border:1px solid var(--border);font-size:0.82rem;">
                    <option value="none">Không đính kèm</option>
                    <option value="image">Kèm link ảnh</option>
                    <option value="video">Kèm link video</option>
                  </select>
                  <input type="url" name="mediaUrl" placeholder="Dán liên kết ảnh hoặc video (tùy chọn)..." />
                </div>
              </form>
            </div>
          </article>
        `;
      })
      .join("");
  }

  // ================= TAB 2: KHO TÀI LIỆU =================
  function renderResources() {
    const db = Storage.getDB();
    const currentUser = Auth.getCurrentUser(db);
    const grid = $("resourcesGrid");
    const query = state.searchQuery.trim().toLowerCase();

    let list = db.resources.filter((r) => canViewItem(r, currentUser, db));

    if (state.selectedTopic !== "all") {
      list = list.filter((r) => r.topic === state.selectedTopic);
    }
    if (state.resType !== "all") {
      list = list.filter((r) => r.type === state.resType);
    }
    if (state.resScope !== "all") {
      list = list.filter((r) => r.scope === state.resScope);
    }
    if (query) {
      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(query) ||
          r.description.toLowerCase().includes(query) ||
          r.topic.toLowerCase().includes(query)
      );
    }

    list.sort((a, b) => {
      if (state.resSort === "most_saved") return b.savedCount - a.savedCount;
      if (state.resSort === "most_helpful") return b.helpfulCount - a.helpfulCount;
      if (state.resSort === "az") return a.title.localeCompare(b.title, "vi");
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    if (list.length === 0) {
      grid.innerHTML = `<div class="card empty-state" style="grid-column:1/-1;">Chưa có tài liệu nào khớp với bộ lọc.</div>`;
      return;
    }

    grid.innerHTML = list
      .map((res) => {
        const author = findUser(db, res.authorId);
        const isSaved = currentUser && (currentUser.savedResources || []).includes(res.id);
        const isHelpful = currentUser && (res.helpfulBy || []).includes(currentUser.id);
        const isAuthor = currentUser && currentUser.id === res.authorId;

        return `
          <article class="card resource-card">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
                <span class="resource-type-pill">${escapeHTML(res.type)}</span>
                <div style="display:flex;gap:4px;flex-wrap:wrap;">
                  <span class="badge badge-topic">${escapeHTML(res.topic)}</span>
                  <span class="badge badge-${res.scope}">${scopeLabel(res.scope)}</span>
                  ${res.status !== "approved" ? `<span class="badge badge-${res.status}">${statusLabel(res.status)}</span>` : ""}
                </div>
              </div>
              <h3 style="margin:0 0 6px;font-size:1.05rem;">${escapeHTML(res.title)}</h3>
              <p class="resource-desc">${escapeHTML(res.description)}</p>
              ${res.localPath ? `<p class="post-time" style="word-break:break-all;">📁 Học liệu: <code>${escapeHTML(res.localPath)}</code></p>` : ""}
            </div>

            <div>
              <div class="resource-meta" style="margin-bottom:10px;">
                <span>Đăng bởi: <strong>${escapeHTML(author.fullName)}</strong></span>
                <span>⭐ ${res.helpfulCount} • 🔖 ${res.savedCount}</span>
              </div>
              <div class="action-group">
                <button class="btn btn-primary btn-xs" data-action="open-resource" data-id="${res.id}">📖 Mở xem</button>
                <button class="btn btn-outline btn-xs" data-action="save-resource" data-id="${res.id}">${isSaved ? "🔖 Đã lưu" : "🔖 Lưu"}</button>
                <button class="btn btn-outline btn-xs" data-action="helpful-resource" data-id="${res.id}">${isHelpful ? "⭐ Đã thích" : "⭐ Hữu ích"}</button>
                <button class="btn btn-outline btn-xs" data-action="share-res-friend" data-id="${res.id}">📤 Gửi bạn</button>
                <button class="btn btn-ghost btn-xs" data-action="report-resource" data-id="${res.id}">🚩</button>
                ${isAuthor ? `<button class="btn btn-danger btn-xs" data-action="delete-resource" data-id="${res.id}">🗑️</button>` : ""}
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  // ================= TAB 3: KẾT NỐI BẠN BÈ =================
  function renderFriends() {
    const db = Storage.getDB();
    const currentUser = Auth.getCurrentUser(db);
    const container = $("friendsContainer");

    if (!currentUser) {
      container.innerHTML = `
        <div class="card empty-state">
          <h3>Kết nối với bạn học trên StudyHub</h3>
          <p>Vui lòng đăng nhập để kết bạn, trò chuyện thảo luận và chia sẻ tài liệu riêng tư cho bạn bè.</p>
          <button class="btn btn-primary" onclick="document.getElementById('btnHeaderLogin').click()">Đăng nhập ngay</button>
        </div>
      `;
      return;
    }

    const friends = db.users.filter((u) => currentUser.friends.includes(u.id));
    const incomingReqs = db.users.filter((u) => currentUser.friendRequestsReceived.includes(u.id));
    const others = db.users.filter(
      (u) => u.id !== currentUser.id && !currentUser.friends.includes(u.id) && !currentUser.friendRequestsReceived.includes(u.id)
    );

    if (!state.activeChatFriendId && friends.length > 0) {
      state.activeChatFriendId = friends[0].id;
    }

    const activeFriend = friends.find((f) => f.id === state.activeChatFriendId) || null;
    const chatMessages = activeFriend
      ? db.messages.filter(
          (m) =>
            (m.fromId === currentUser.id && m.toId === activeFriend.id) ||
            (m.fromId === activeFriend.id && m.toId === currentUser.id)
        )
      : [];

    container.innerHTML = `
      <div class="grid-2">
        <div class="stack-list">
          ${
            incomingReqs.length > 0
              ? `
            <section class="card">
              <h2 class="card-title">📩 Lời mời kết bạn (${incomingReqs.length})</h2>
              <div class="stack-list">
                ${incomingReqs
                  .map(
                    (u) => `
                  <div class="friend-card">
                    <div>
                      <strong>${escapeHTML(u.fullName)}</strong>
                      <div class="post-time">${escapeHTML(u.major)}</div>
                    </div>
                    <div class="action-group">
                      <button class="btn btn-success btn-xs" data-action="accept-friend" data-id="${u.id}">Chấp nhận</button>
                      <button class="btn btn-outline btn-xs" data-action="reject-friend" data-id="${u.id}">Từ chối</button>
                    </div>
                  </div>
                `
                  )
                  .join("")}
              </div>
            </section>
          `
              : ""
          }

          <section class="card">
            <h2 class="card-title">👥 Bạn bè của tôi (${friends.length})</h2>
            <div class="stack-list">
              ${
                friends.length === 0
                  ? `<p class="post-time">Bạn chưa kết bạn với ai. Hãy gửi lời mời ở danh sách bên dưới!</p>`
                  : friends
                      .map(
                        (f) => `
                    <div class="friend-card">
                      <div class="post-author">
                        <span class="avatar">${Auth.getInitials(f.fullName)}</span>
                        <div>
                          <strong>${escapeHTML(f.fullName)}</strong>
                          <div class="post-time">${escapeHTML(f.major)}</div>
                        </div>
                      </div>
                      <div class="action-group">
                        <button class="btn btn-primary btn-xs" data-action="select-chat" data-id="${f.id}">💬 Nhắn tin</button>
                        <button class="btn btn-outline btn-xs" data-action="unfriend" data-id="${f.id}">Hủy kết bạn</button>
                      </div>
                    </div>
                  `
                      )
                      .join("")
              }
            </div>
          </section>

          <section class="card">
            <h2 class="card-title">🔍 Gợi ý kết nối</h2>
            <div class="stack-list">
              ${others
                .map((u) => {
                  const isSent = currentUser.friendRequestsSent.includes(u.id);
                  return `
                    <div class="friend-card">
                      <div class="post-author">
                        <span class="avatar">${Auth.getInitials(u.fullName)}</span>
                        <div>
                          <strong>${escapeHTML(u.fullName)}</strong>
                          <div class="post-time">${escapeHTML(u.major)}</div>
                        </div>
                      </div>
                      <button class="btn ${isSent ? "btn-outline" : "btn-primary"} btn-xs" data-action="add-friend" data-id="${u.id}" ${isSent ? "disabled" : ""}>
                        ${isSent ? "Đã gửi lời mời" : "+ Kết bạn"}
                      </button>
                    </div>
                  `;
                })
                .join("")}
            </div>
          </section>
        </div>

        <div class="stack-list">
          <section class="card">
            <h2 class="card-title">💬 Thảo luận cùng bạn bè ${activeFriend ? `(${escapeHTML(activeFriend.fullName)})` : ""}</h2>
            ${
              !activeFriend
                ? `<p class="post-time">Chọn một người bạn để bắt đầu trao đổi học tập.</p>`
                : `
              <div class="chat-box" id="friendChatBox">
                ${
                  chatMessages.length === 0
                    ? `<p class="post-time">Hãy gửi lời chào đầu tiên!</p>`
                    : chatMessages
                        .map(
                          (m) => `
                        <div class="chat-msg ${m.fromId === currentUser.id ? "mine" : "theirs"}">
                          <div>${escapeHTML(m.text)}</div>
                          <div style="font-size:0.7rem;opacity:0.75;margin-top:2px;">${formatDate(m.createdAt)}</div>
                        </div>
                      `
                        )
                        .join("")
                }
              </div>
              <form id="friendChatForm" class="comment-form-row" style="margin-top:10px;">
                <input type="text" id="friendChatInput" placeholder="Nhập tin nhắn trao đổi với ${escapeHTML(activeFriend.fullName)}..." required />
                <button type="submit" class="btn btn-primary btn-sm">Gửi</button>
              </form>
            `
            }
          </section>

          <section class="card">
            <h2 class="card-title">🎁 Tài liệu bạn bè chia sẻ cho bạn (${(currentUser.sharedNotifications || []).length})</h2>
            ${
              (currentUser.sharedNotifications || []).length === 0
                ? `<p class="post-time">Chưa có tài liệu nào được gửi riêng cho bạn.</p>`
                : `<ul class="compact-list">
                    ${currentUser.sharedNotifications
                      .map((sn) => {
                        const sender = findUser(db, sn.fromUserId);
                        const res = db.resources.find((r) => r.id === sn.resourceId);
                        return `
                          <li>
                            <strong>${escapeHTML(sender.fullName)}</strong> đã chia sẻ:
                            ${res ? `<button class="btn-ghost btn-xs" data-action="open-resource" data-id="${res.id}" style="padding:0;color:var(--primary);font-weight:700;">${escapeHTML(res.title)}</button>` : "Tài liệu"}
                            ${sn.note ? `<div class="post-time">"${escapeHTML(sn.note)}"</div>` : ""}
                          </li>
                        `;
                      })
                      .join("")}
                  </ul>`
            }
          </section>
        </div>
      </div>
    `;
  }

  // ================= TAB 4: CÁ NHÂN & THỐNG KÊ =================
  function renderProfile() {
    const db = Storage.getDB();
    const currentUser = Auth.getCurrentUser(db);
    const container = $("profileContainer");

    if (!currentUser) {
      container.innerHTML = `
        <div class="card empty-state">
          <h3>Hồ sơ & Thống kê cá nhân</h3>
          <p>Bạn cần đăng nhập để xem và chỉnh sửa thông tin cá nhân, cũng như thống kê bài viết và tài liệu đã lưu.</p>
          <button class="btn btn-primary" onclick="document.getElementById('btnHeaderLogin').click()">Đăng nhập ngay</button>
        </div>
      `;
      return;
    }

    const myPosts = db.posts.filter((p) => p.authorId === currentUser.id);
    const myResources = db.resources.filter((r) => r.authorId === currentUser.id);
    const savedResources = db.resources.filter((r) => (currentUser.savedResources || []).includes(r.id));
    const savedPosts = db.posts.filter((p) => (currentUser.savedPosts || []).includes(p.id));
    const totalLikesReceived = myPosts.reduce((sum, p) => sum + p.likes.length, 0);

    container.innerHTML = `
      <div class="stats-cards">
        <div class="stat-box"><div class="stat-number">${myPosts.length}</div><div class="stat-label">Bài thảo luận</div></div>
        <div class="stat-box"><div class="stat-number">${myResources.length}</div><div class="stat-label">Tài liệu đã chia sẻ</div></div>
        <div class="stat-box"><div class="stat-number">${savedResources.length + savedPosts.length}</div><div class="stat-label">Nội dung đã lưu</div></div>
        <div class="stat-box"><div class="stat-number">${totalLikesReceived}</div><div class="stat-label">Lượt thích nhận được</div></div>
      </div>

      <div class="grid-2">
        <section class="card">
          <h2 class="card-title">✏️ Chỉnh sửa thông tin cá nhân</h2>
          <form id="profileForm" class="stack-form">
            <div class="form-group">
              <label for="profFullName">Họ và tên</label>
              <input type="text" id="profFullName" value="${escapeHTML(currentUser.fullName)}" required />
            </div>
            <div class="form-group">
              <label for="profEmail">Email</label>
              <input type="email" id="profEmail" value="${escapeHTML(currentUser.email)}" required />
            </div>
            <div class="form-group">
              <label for="profMajor">Chuyên ngành</label>
              <input type="text" id="profMajor" value="${escapeHTML(currentUser.major)}" />
            </div>
            <div class="form-group">
              <label for="profBio">Giới thiệu bản thân</label>
              <textarea id="profBio" rows="3">${escapeHTML(currentUser.bio || "")}</textarea>
            </div>
            <button type="submit" class="btn btn-primary">Lưu thông tin</button>
          </form>
        </section>

        <section class="card">
          <h2 class="card-title">📊 Bảng thống kê hoạt động</h2>
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Hạng mục</th>
                  <th>Chi tiết</th>
                  <th>Số lượng</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>Bài thảo luận đã đăng</td><td>Public / Friends / Only Me</td><td><strong>${myPosts.length}</strong></td></tr>
                <tr><td>Tài liệu đã chia sẻ</td><td>PDF, Slide, Code, Video</td><td><strong>${myResources.length}</strong></td></tr>
                <tr><td>Tài liệu đã lưu</td><td>Kho cá nhân</td><td><strong>${savedResources.length}</strong></td></tr>
                <tr><td>Bài thảo luận đã lưu</td><td>Đánh dấu theo dõi</td><td><strong>${savedPosts.length}</strong></td></tr>
                <tr><td>Bạn bè kết nối</td><td>Đã xác nhận</td><td><strong>${currentUser.friends.length}</strong></td></tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section class="card" style="margin-top:16px;">
        <h2 class="card-title">🔖 Nội dung đã lưu (${savedResources.length} tài liệu • ${savedPosts.length} bài viết)</h2>
        <ul class="compact-list">
          ${savedResources.map((r) => `<li>📚 <strong>${escapeHTML(r.title)}</strong> (${escapeHTML(r.type)}) — <button class="btn-ghost btn-xs" data-action="open-resource" data-id="${r.id}">Mở xem</button></li>`).join("")}
          ${savedPosts.map((p) => `<li>💬 <strong>${escapeHTML(p.title)}</strong> (${escapeHTML(p.topic)})</li>`).join("")}
          ${savedResources.length + savedPosts.length === 0 ? `<li class="post-time">Chưa có nội dung nào được lưu.</li>` : ""}
        </ul>
      </section>
    `;
  }

  // ================= TAB 5: KIỂM DUYỆT & THỐNG KÊ HỆ THỐNG =================
  function renderModerator() {
    const db = Storage.getDB();
    const currentUser = Auth.getCurrentUser(db);
    const container = $("moderatorContainer");

    if (!Auth.isModerator(currentUser)) {
      container.innerHTML = `<div class="card empty-state">Chỉ tài khoản Người kiểm duyệt mới có quyền truy cập khu vực này.</div>`;
      return;
    }

    const queuePosts = db.posts.filter((p) => p.status !== "approved");
    const queueRes = db.resources.filter((r) => r.status !== "approved");
    const pendingReports = db.reports.filter((rp) => rp.status === "pending");

    const priorityMap = { high: "🔴 Cao", medium: "🟠 Trung bình", low: "🟢 Thấp" };

    container.innerHTML = `
      <div class="stats-cards">
        <div class="stat-box"><div class="stat-number">${queuePosts.length + queueRes.length}</div><div class="stat-label">Hàng chờ kiểm duyệt</div></div>
        <div class="stat-box"><div class="stat-number">${pendingReports.length}</div><div class="stat-label">Báo cáo chưa xử lý</div></div>
        <div class="stat-box"><div class="stat-number">${db.posts.filter((p) => p.status === "approved").length}</div><div class="stat-label">Bài viết đã duyệt</div></div>
        <div class="stat-box"><div class="stat-number">${db.modLogs.length}</div><div class="stat-label">Lượt xử lý kiểm duyệt</div></div>
      </div>

      <!-- 1. Hàng chờ kiểm duyệt nội dung -->
      <section class="card" style="margin-bottom:16px;">
        <h2 class="card-title">🛂 Hàng chờ kiểm duyệt nội dung (${queuePosts.length + queueRes.length})</h2>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Loại</th>
                <th>Tiêu đề & Nội dung tóm tắt</th>
                <th>Tác giả</th>
                <th>Trạng thái</th>
                <th>Thao tác kiểm duyệt</th>
              </tr>
            </thead>
            <tbody>
              ${
                queuePosts.length + queueRes.length === 0
                  ? `<tr><td colspan="5" style="text-align:center;color:var(--text-muted);">Hàng chờ trống — tất cả nội dung đã được xử lý!</td></tr>`
                  : ""
              }
              ${queuePosts
                .map((p) => {
                  const author = findUser(db, p.authorId);
                  return `
                    <tr>
                      <td>💬 Bài viết</td>
                      <td>
                        <strong>${escapeHTML(p.title)}</strong>
                        <div class="post-time">${escapeHTML(p.content.slice(0, 110))}...</div>
                      </td>
                      <td>${escapeHTML(author.fullName)}</td>
                      <td><span class="badge badge-${p.status}">${statusLabel(p.status)}</span></td>
                      <td>
                        <div class="action-group">
                          <button class="btn btn-success btn-xs" data-action="mod-approve-post" data-id="${p.id}">✔ Duyệt</button>
                          <button class="btn btn-warning btn-xs" data-action="mod-edit-post" data-id="${p.id}">✎ Yêu cầu sửa</button>
                          <button class="btn btn-danger btn-xs" data-action="mod-delete-post" data-id="${p.id}">✖ Loại bỏ</button>
                        </div>
                      </td>
                    </tr>
                  `;
                })
                .join("")}
              ${queueRes
                .map((r) => {
                  const author = findUser(db, r.authorId);
                  return `
                    <tr>
                      <td>📚 Tài liệu</td>
                      <td>
                        <strong>${escapeHTML(r.title)}</strong>
                        <div class="post-time">${escapeHTML(r.description)}</div>
                      </td>
                      <td>${escapeHTML(author.fullName)}</td>
                      <td><span class="badge badge-${r.status}">${statusLabel(r.status)}</span></td>
                      <td>
                        <div class="action-group">
                          <button class="btn btn-success btn-xs" data-action="mod-approve-res" data-id="${r.id}">✔ Duyệt</button>
                          <button class="btn btn-danger btn-xs" data-action="mod-delete-res" data-id="${r.id}">✖ Loại bỏ</button>
                        </div>
                      </td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </section>

      <!-- 2. Xử lý báo cáo vi phạm -->
      <section class="card" style="margin-bottom:16px;">
        <h2 class="card-title">🚩 Tiếp nhận & Xử lý báo cáo (${db.reports.length})</h2>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Ưu tiên</th>
                <th>Đối tượng bị báo cáo</th>
                <th>Lý do & Ghi chú</th>
                <th>Trạng thái</th>
                <th>Quyết định xử lý</th>
              </tr>
            </thead>
            <tbody>
              ${db.reports
                .map((rp) => {
                  const target =
                    rp.targetType === "post"
                      ? db.posts.find((p) => p.id === rp.targetId)
                      : db.resources.find((r) => r.id === rp.targetId);
                  const reporter = findUser(db, rp.reporterId);
                  return `
                    <tr>
                      <td class="priority-${rp.priority}">${priorityMap[rp.priority] || rp.priority}</td>
                      <td>
                        <strong>${target ? escapeHTML(target.title) : "(Nội dung đã bị gỡ)"}</strong>
                        <div class="post-time">Báo cáo bởi: ${escapeHTML(reporter.fullName)}</div>
                      </td>
                      <td>
                        <strong>${escapeHTML(rp.reason)}</strong>
                        <div class="post-time">${escapeHTML(rp.note || "")}</div>
                      </td>
                      <td>${rp.status === "pending" ? "⏳ Chờ xử lý" : rp.status === "resolved" ? "✅ Đã xử lý" : "➖ Đã bỏ qua"}</td>
                      <td>
                        ${
                          rp.status === "pending"
                            ? `
                          <div class="action-group">
                            <button class="btn btn-outline btn-xs" data-action="report-dismiss" data-id="${rp.id}">Giữ lại</button>
                            <button class="btn btn-warning btn-xs" data-action="report-need-edit" data-id="${rp.id}">Yêu cầu sửa</button>
                            <button class="btn btn-danger btn-xs" data-action="report-remove-target" data-id="${rp.id}">Gỡ nội dung</button>
                          </div>
                        `
                            : `<span class="post-time">${escapeHTML(rp.resolutionNote || "Hoàn tất")}</span>`
                        }
                      </td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </section>

      <!-- 3. Nhật ký theo dõi hoạt động hệ thống -->
      <section class="card">
        <h2 class="card-title">📋 Nhật ký hoạt động kiểm duyệt gần đây</h2>
        <ul class="compact-list">
          ${[...db.modLogs]
            .reverse()
            .slice(0, 8)
            .map((log) => {
              const mod = findUser(db, log.modId);
              return `<li><strong>${escapeHTML(mod.fullName)}</strong> — ${escapeHTML(log.action)}: <em>${escapeHTML(log.targetTitle)}</em> <span class="post-time">(${formatDate(log.createdAt)})</span></li>`;
            })
            .join("")}
        </ul>
      </section>
    `;
  }

  function renderAll() {
    renderHeaderAndNav();
    renderSidebars();
    renderPosts();
    renderResources();
    renderFriends();
    renderProfile();
    renderModerator();
  }

  // ================= SỰ KIỆN TƯƠNG TÁC =================
  function switchAuthTab(mode) {
    const isLogin = mode === "login";
    $("tabBtnLogin").classList.toggle("active", isLogin);
    $("tabBtnRegister").classList.toggle("active", !isLogin);
    $("loginForm").classList.toggle("hidden", !isLogin);
    $("registerForm").classList.toggle("hidden", isLogin);
    $("loginError").classList.add("hidden");
    $("registerError").classList.add("hidden");
  }

  function bindGlobalEvents() {
    // Điều hướng tab
    $("mainNavList").addEventListener("click", (e) => {
      const btn = e.target.closest(".nav-link");
      if (!btn) return;
      state.activeTab = btn.dataset.tab;
      renderAll();
    });

    // Đóng modal bằng backdrop hoặc nút X
    document.addEventListener("click", (e) => {
      const closeTarget = e.target.dataset.closeModal;
      if (closeTarget) closeModal(closeTarget);
    });

    // Mobile menu toggle
    $("btnMobileMenu").addEventListener("click", () => {
      $("sidebarLeft").classList.toggle("mobile-open");
    });

    // Reset dữ liệu mẫu
    $("btnResetDemoData").addEventListener("click", () => {
      if (confirm("Khôi phục toàn bộ dữ liệu mẫu ban đầu? Các thay đổi hiện tại sẽ được đặt lại.")) {
        Storage.resetDB();
        state.activeTab = "feed";
        state.selectedTopic = "all";
        state.searchQuery = "";
        showToast("Đã khôi phục dữ liệu mẫu ban đầu.", "success");
        renderAll();
      }
    });

    // Banner Guest buttons
    $("btnBannerLogin").addEventListener("click", () => {
      switchAuthTab("login");
      openModal("authModal");
    });
    $("btnBannerRegister").addEventListener("click", () => {
      switchAuthTab("register");
      openModal("authModal");
    });

    // Auth Modal tabs & forms
    $("tabBtnLogin").addEventListener("click", () => switchAuthTab("login"));
    $("tabBtnRegister").addEventListener("click", () => switchAuthTab("register"));

    $("loginForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const res = Auth.login($("loginUsername").value, $("loginPassword").value);
      if (!res.ok) {
        $("loginError").textContent = res.message;
        $("loginError").classList.remove("hidden");
        return;
      }
      closeModal("authModal");
      showToast(`Chào mừng ${res.user.fullName}!`, "success");
      renderAll();
    });

    document.querySelectorAll(".quick-login-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const res = Auth.quickLogin(btn.dataset.user);
        if (res.ok) {
          closeModal("authModal");
          showToast(`Đã đăng nhập nhanh: ${res.user.fullName}`, "success");
          renderAll();
        }
      });
    });

    $("registerForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const res = Auth.register({
        fullName: $("regFullName").value,
        username: $("regUsername").value,
        email: $("regEmail").value,
        major: $("regMajor").value,
        password: $("regPassword").value
      });
      if (!res.ok) {
        $("registerError").textContent = res.message;
        $("registerError").classList.remove("hidden");
        return;
      }
      closeModal("authModal");
      showToast("Đăng ký tài khoản thành công!", "success");
      renderAll();
    });

    // Tìm kiếm & Bộ lọc
    $("globalSearchForm").addEventListener("submit", (e) => {
      e.preventDefault();
      state.searchQuery = $("globalSearchInput").value;
      renderAll();
    });
    $("globalSearchInput").addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderPosts();
      renderResources();
    });

    $("postSortSelect").addEventListener("change", (e) => {
      state.postSort = e.target.value;
      renderPosts();
    });
    $("postScopeFilter").addEventListener("change", (e) => {
      state.postScope = e.target.value;
      renderPosts();
    });
    $("btnClearFilters").addEventListener("click", () => {
      state.selectedTopic = "all";
      state.searchQuery = "";
      state.postSort = "newest";
      state.postScope = "all";
      $("globalSearchInput").value = "";
      $("postSortSelect").value = "newest";
      $("postScopeFilter").value = "all";
      renderAll();
    });

    $("resourceTypeFilter").addEventListener("change", (e) => {
      state.resType = e.target.value;
      renderResources();
    });
    $("resourceSortSelect").addEventListener("change", (e) => {
      state.resSort = e.target.value;
      renderResources();
    });
    $("resourceScopeFilter").addEventListener("change", (e) => {
      state.resScope = e.target.value;
      renderResources();
    });

    // Mở Modal Tạo bài thảo luận
    $("btnOpenCreatePost").addEventListener("click", () => {
      const ctx = requireLogin("tạo bài thảo luận");
      if (!ctx) return;
      $("postModalTitle").textContent = "Tạo bài thảo luận mới";
      $("btnSavePost").textContent = "Đăng bài thảo luận";
      $("editPostId").value = "";
      $("postForm").reset();
      openModal("postModal");
    });

    // Lưu Bài thảo luận (Tạo mới hoặc Chỉnh sửa)
    $("postForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const ctx = requireLogin("đăng bài thảo luận");
      if (!ctx) return;
      const { db, user } = ctx;
      const editId = $("editPostId").value;

      if (editId) {
        const post = db.posts.find((p) => p.id === editId && p.authorId === user.id);
        if (post) {
          post.title = $("postTitle").value.trim();
          post.topic = $("postTopic").value;
          post.scope = $("postScope").value;
          post.content = $("postContent").value.trim();
          post.mediaType = $("postMediaType").value;
          post.mediaUrl = $("postMediaUrl").value.trim();
          post.status = Auth.isModerator(user) ? "approved" : "pending";
          post.modNote = "";
          Storage.saveDB(db);
          showToast("Đã cập nhật bài thảo luận!", "success");
        }
      } else {
        db.posts.unshift({
          id: "p_" + Date.now(),
          authorId: user.id,
          title: $("postTitle").value.trim(),
          topic: $("postTopic").value,
          content: $("postContent").value.trim(),
          scope: $("postScope").value,
          status: Auth.isModerator(user) ? "approved" : "pending",
          modNote: "",
          mediaType: $("postMediaType").value,
          mediaUrl: $("postMediaUrl").value.trim(),
          likes: [],
          dislikes: [],
          createdAt: new Date().toISOString(),
          comments: []
        });
        Storage.saveDB(db);
        showToast(
          Auth.isModerator(user)
            ? "Đã đăng bài thảo luận thành công!"
            : "Đã gửi bài! Bài viết đang ở trạng thái Chờ kiểm duyệt (bạn vẫn xem/sửa được).",
          "success"
        );
      }

      closeModal("postModal");
      renderAll();
    });

    // Mở & Lưu Chia sẻ tài liệu
    $("btnOpenShareResource").addEventListener("click", () => {
      const ctx = requireLogin("chia sẻ tài liệu");
      if (!ctx) return;
      $("resourceForm").reset();
      openModal("resourceModal");
    });

    $("resourceForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const ctx = requireLogin("chia sẻ tài liệu");
      if (!ctx) return;
      const { db, user } = ctx;

      db.resources.unshift({
        id: "r_" + Date.now(),
        authorId: user.id,
        title: $("resTitle").value.trim(),
        topic: $("resTopic").value,
        type: $("resType").value,
        scope: $("resScope").value,
        status: Auth.isModerator(user) ? "approved" : "pending",
        modNote: "",
        url: $("resUrl").value.trim(),
        localPath: $("resUrl").value.trim().startsWith("D:") ? $("resUrl").value.trim() : "",
        description: $("resDesc").value.trim(),
        helpfulCount: 0,
        helpfulBy: [],
        savedCount: 0,
        createdAt: new Date().toISOString()
      });

      Storage.saveDB(db);
      closeModal("resourceModal");
      showToast("Đã chia sẻ tài liệu thành công!", "success");
      renderAll();
    });

    // Gửi báo cáo nội dung
    $("reportForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const ctx = requireLogin("báo cáo nội dung");
      if (!ctx) return;
      const { db, user } = ctx;

      const targetType = $("reportTargetType").value;
      const targetId = $("reportTargetId").value;
      const existingCount = db.reports.filter((rp) => rp.targetId === targetId && rp.status === "pending").length;

      db.reports.unshift({
        id: "rp_" + Date.now(),
        targetType,
        targetId,
        reporterId: user.id,
        reason: $("reportReason").value,
        note: $("reportNote").value.trim(),
        priority: existingCount >= 1 ? "high" : "medium",
        status: "pending",
        resolutionNote: "",
        createdAt: new Date().toISOString()
      });

      Storage.saveDB(db);
      closeModal("reportModal");
      showToast("Đã gửi báo cáo tới Người kiểm duyệt.", "success");
      renderAll();
    });

    // Event Delegation cho toàn bộ nút hành động trong #mainContent & Modal
    document.addEventListener("click", handleActionClick);
    document.addEventListener("change", handleActionChange);
    document.addEventListener("submit", handleDynamicFormSubmit);
  }

  function handleActionClick(e) {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;
    const id = btn.dataset.id;

    // Mở xem chi tiết tài liệu (Guest cũng xem được tài liệu Public)
    if (action === "open-resource") {
      const db = Storage.getDB();
      const res = db.resources.find((r) => r.id === id);
      if (!res) return;
      const author = findUser(db, res.authorId);
      $("viewResourceTitle").textContent = res.title;
      $("viewResourceBody").innerHTML = `
        <div class="stack-form">
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <span class="resource-type-pill">${escapeHTML(res.type)}</span>
            <span class="badge badge-topic">${escapeHTML(res.topic)}</span>
            <span class="badge badge-${res.scope}">${scopeLabel(res.scope)}</span>
          </div>
          <p>${escapeHTML(res.description)}</p>
          <p class="post-time">Chia sẻ bởi: <strong>${escapeHTML(author.fullName)}</strong> • ${formatDate(res.createdAt)}</p>
          ${res.localPath ? `<p><strong>Đường dẫn học liệu:</strong> <code>${escapeHTML(res.localPath)}</code></p>` : ""}
          <div class="modal-footer">
            <a href="${escapeHTML(res.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">🔗 Mở tài liệu gốc</a>
          </div>
        </div>
      `;
      openModal("viewResourceModal");
      return;
    }

    // Các hành động dưới đây yêu cầu đăng nhập
    if (action === "like-post" || action === "dislike-post") {
      const ctx = requireLogin("tương tác bài viết");
      if (!ctx) return;
      const { db, user } = ctx;
      const post = db.posts.find((p) => p.id === id);
      if (!post) return;

      if (action === "like-post") {
        const idx = post.likes.indexOf(user.id);
        if (idx >= 0) post.likes.splice(idx, 1);
        else {
          post.likes.push(user.id);
          post.dislikes = post.dislikes.filter((uid) => uid !== user.id);
        }
      } else {
        const idx = post.dislikes.indexOf(user.id);
        if (idx >= 0) post.dislikes.splice(idx, 1);
        else {
          post.dislikes.push(user.id);
          post.likes = post.likes.filter((uid) => uid !== user.id);
        }
      }
      Storage.saveDB(db);
      renderAll();
      return;
    }

    if (action === "save-post") {
      const ctx = requireLogin("lưu bài viết");
      if (!ctx) return;
      const { db, user } = ctx;
      user.savedPosts = user.savedPosts || [];
      const idx = user.savedPosts.indexOf(id);
      if (idx >= 0) {
        user.savedPosts.splice(idx, 1);
        showToast("Đã bỏ lưu bài viết.");
      } else {
        user.savedPosts.push(id);
        showToast("Đã lưu bài viết vào hồ sơ cá nhân.", "success");
      }
      Storage.saveDB(db);
      renderAll();
      return;
    }

    if (action === "edit-post") {
      const ctx = requireLogin("chỉnh sửa bài viết");
      if (!ctx) return;
      const { db, user } = ctx;
      const post = db.posts.find((p) => p.id === id && p.authorId === user.id);
      if (!post) return;
      $("postModalTitle").textContent = "Chỉnh sửa bài thảo luận";
      $("btnSavePost").textContent = "Lưu thay đổi";
      $("editPostId").value = post.id;
      $("postTitle").value = post.title;
      $("postTopic").value = post.topic;
      $("postScope").value = post.scope;
      $("postContent").value = post.content;
      $("postMediaType").value = post.mediaType || "none";
      $("postMediaUrl").value = post.mediaUrl || "";
      openModal("postModal");
      return;
    }

    if (action === "delete-post") {
      const ctx = requireLogin("xóa bài viết");
      if (!ctx) return;
      const { db, user } = ctx;
      if (!confirm("Bạn chắc chắn muốn xóa bài thảo luận này?")) return;
      db.posts = db.posts.filter((p) => !(p.id === id && p.authorId === user.id));
      Storage.saveDB(db);
      showToast("Đã xóa bài thảo luận.");
      renderAll();
      return;
    }

    if (action === "toggle-reply") {
      const ctx = requireLogin("trả lời bình luận");
      if (!ctx) return;
      const form = $("replyForm-" + btn.dataset.comment);
      if (form) form.classList.toggle("hidden");
      return;
    }

    if (action === "report-post" || action === "report-resource") {
      const ctx = requireLogin("báo cáo nội dung");
      if (!ctx) return;
      const { db } = ctx;
      const type = action === "report-post" ? "post" : "resource";
      const target = type === "post" ? db.posts.find((p) => p.id === id) : db.resources.find((r) => r.id === id);
      $("reportTargetType").value = type;
      $("reportTargetId").value = id;
      $("reportTargetPreview").textContent = `Nội dung bị báo cáo: "${target ? target.title : id}"`;
      $("reportNote").value = "";
      openModal("reportModal");
      return;
    }

    // Tài liệu actions
    if (action === "save-resource") {
      const ctx = requireLogin("lưu tài liệu");
      if (!ctx) return;
      const { db, user } = ctx;
      const res = db.resources.find((r) => r.id === id);
      if (!res) return;
      const idx = user.savedResources.indexOf(id);
      if (idx >= 0) {
        user.savedResources.splice(idx, 1);
        res.savedCount = Math.max(0, res.savedCount - 1);
        showToast("Đã bỏ lưu tài liệu.");
      } else {
        user.savedResources.push(id);
        res.savedCount++;
        showToast("Đã lưu tài liệu!", "success");
      }
      Storage.saveDB(db);
      renderAll();
      return;
    }

    if (action === "helpful-resource") {
      const ctx = requireLogin("đánh dấu hữu ích");
      if (!ctx) return;
      const { db, user } = ctx;
      const res = db.resources.find((r) => r.id === id);
      if (!res) return;
      res.helpfulBy = res.helpfulBy || [];
      const idx = res.helpfulBy.indexOf(user.id);
      if (idx >= 0) {
        res.helpfulBy.splice(idx, 1);
        res.helpfulCount = Math.max(0, res.helpfulCount - 1);
      } else {
        res.helpfulBy.push(user.id);
        res.helpfulCount++;
      }
      Storage.saveDB(db);
      renderAll();
      return;
    }

    if (action === "delete-resource") {
      const ctx = requireLogin("xóa tài liệu");
      if (!ctx) return;
      const { db, user } = ctx;
      if (!confirm("Xóa tài liệu này?")) return;
      db.resources = db.resources.filter((r) => !(r.id === id && r.authorId === user.id));
      Storage.saveDB(db);
      showToast("Đã xóa tài liệu.");
      renderAll();
      return;
    }

    if (action === "share-res-friend") {
      const ctx = requireLogin("gửi tài liệu cho bạn bè");
      if (!ctx) return;
      const { db, user } = ctx;
      const friends = db.users.filter((u) => user.friends.includes(u.id));
      if (friends.length === 0) {
        showToast("Bạn cần kết bạn trước khi gửi tài liệu riêng cho bạn bè.", "error");
        return;
      }
      $("shareToFriendBody").innerHTML = `
        <form class="stack-form" data-action="submit-share-friend" data-id="${id}">
          <div class="form-group">
            <label for="shareFriendSelect">Chọn người bạn nhận tài liệu:</label>
            <select id="shareFriendSelect" required>
              ${friends.map((f) => `<option value="${f.id}">${escapeHTML(f.fullName)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label for="shareFriendNote">Lời nhắn:</label>
            <input type="text" id="shareFriendNote" placeholder="VD: Tài liệu ôn thi cuối kỳ rất hay!" />
          </div>
          <button type="submit" class="btn btn-primary">Gửi ngay</button>
        </form>
      `;
      openModal("shareToFriendModal");
      return;
    }

    // Kết bạn actions
    if (action === "add-friend") {
      const ctx = requireLogin("kết bạn");
      if (!ctx) return;
      const { db, user } = ctx;
      const target = findUser(db, id);
      if (!user.friendRequestsSent.includes(id)) user.friendRequestsSent.push(id);
      if (!target.friendRequestsReceived.includes(user.id)) target.friendRequestsReceived.push(user.id);
      Storage.saveDB(db);
      showToast(`Đã gửi lời mời kết bạn tới ${target.fullName}.`, "success");
      renderAll();
      return;
    }

    if (action === "accept-friend") {
      const ctx = requireLogin("chấp nhận kết bạn");
      if (!ctx) return;
      const { db, user } = ctx;
      const target = findUser(db, id);
      user.friendRequestsReceived = user.friendRequestsReceived.filter((uid) => uid !== id);
      target.friendRequestsSent = target.friendRequestsSent.filter((uid) => uid !== user.id);
      if (!user.friends.includes(id)) user.friends.push(id);
      if (!target.friends.includes(user.id)) target.friends.push(user.id);
      Storage.saveDB(db);
      showToast(`Bạn và ${target.fullName} đã trở thành bạn bè!`, "success");
      renderAll();
      return;
    }

    if (action === "reject-friend") {
      const ctx = requireLogin("từ chối lời mời");
      if (!ctx) return;
      const { db, user } = ctx;
      const target = findUser(db, id);
      user.friendRequestsReceived = user.friendRequestsReceived.filter((uid) => uid !== id);
      target.friendRequestsSent = target.friendRequestsSent.filter((uid) => uid !== user.id);
      Storage.saveDB(db);
      renderAll();
      return;
    }

    if (action === "unfriend") {
      const ctx = requireLogin("hủy kết bạn");
      if (!ctx) return;
      const { db, user } = ctx;
      const target = findUser(db, id);
      user.friends = user.friends.filter((uid) => uid !== id);
      target.friends = target.friends.filter((uid) => uid !== user.id);
      if (state.activeChatFriendId === id) state.activeChatFriendId = null;
      Storage.saveDB(db);
      showToast("Đã hủy kết bạn.");
      renderAll();
      return;
    }

    if (action === "select-chat") {
      state.activeChatFriendId = id;
      renderFriends();
      return;
    }

    // Kiểm duyệt viên actions
    if (action.startsWith("mod-") || action.startsWith("report-")) {
      const ctx = requireLogin("kiểm duyệt nội dung");
      if (!ctx || !Auth.isModerator(ctx.user)) return;
      const { db, user } = ctx;

      if (action === "mod-approve-post") {
        const p = db.posts.find((x) => x.id === id);
        if (p) {
          p.status = "approved";
          p.modNote = "";
          db.modLogs.push({ id: "l_" + Date.now(), modId: user.id, action: "Duyệt bài viết", targetTitle: p.title, createdAt: new Date().toISOString() });
          showToast("Đã duyệt bài viết!", "success");
        }
      } else if (action === "mod-edit-post") {
        const p = db.posts.find((x) => x.id === id);
        if (p) {
          const reason = prompt("Nhập yêu cầu chỉnh sửa gửi tác giả:", "Vui lòng bổ sung mô tả chi tiết hơn.");
          if (reason === null) return;
          p.status = "needs_edit";
          p.modNote = reason;
          db.modLogs.push({ id: "l_" + Date.now(), modId: user.id, action: "Yêu cầu sửa bài", targetTitle: p.title, createdAt: new Date().toISOString() });
          showToast("Đã gửi yêu cầu chỉnh sửa tới tác giả.");
        }
      } else if (action === "mod-delete-post") {
        const p = db.posts.find((x) => x.id === id);
        db.posts = db.posts.filter((x) => x.id !== id);
        db.modLogs.push({ id: "l_" + Date.now(), modId: user.id, action: "Loại bỏ bài viết", targetTitle: p ? p.title : id, createdAt: new Date().toISOString() });
        showToast("Đã loại bỏ bài viết.");
      } else if (action === "mod-approve-res") {
        const r = db.resources.find((x) => x.id === id);
        if (r) {
          r.status = "approved";
          db.modLogs.push({ id: "l_" + Date.now(), modId: user.id, action: "Duyệt tài liệu", targetTitle: r.title, createdAt: new Date().toISOString() });
          showToast("Đã duyệt tài liệu!", "success");
        }
      } else if (action === "mod-delete-res") {
        const r = db.resources.find((x) => x.id === id);
        db.resources = db.resources.filter((x) => x.id !== id);
        db.modLogs.push({ id: "l_" + Date.now(), modId: user.id, action: "Loại bỏ tài liệu", targetTitle: r ? r.title : id, createdAt: new Date().toISOString() });
        showToast("Đã loại bỏ tài liệu.");
      } else if (action === "report-dismiss") {
        const rp = db.reports.find((x) => x.id === id);
        if (rp) {
          rp.status = "dismissed";
          rp.resolutionNote = "Nội dung hợp lệ, giữ nguyên.";
        }
      } else if (action === "report-need-edit") {
        const rp = db.reports.find((x) => x.id === id);
        if (rp) {
          const target = rp.targetType === "post" ? db.posts.find((p) => p.id === rp.targetId) : db.resources.find((r) => r.id === rp.targetId);
          if (target) {
            target.status = "needs_edit";
            target.modNote = "Kiểm duyệt viên yêu cầu chỉnh sửa theo báo cáo: " + rp.reason;
          }
          rp.status = "resolved";
          rp.resolutionNote = "Đã yêu cầu tác giả chỉnh sửa.";
          db.modLogs.push({ id: "l_" + Date.now(), modId: user.id, action: "Xử lý báo cáo (yêu cầu sửa)", targetTitle: target ? target.title : rp.targetId, createdAt: new Date().toISOString() });
        }
      } else if (action === "report-remove-target") {
        const rp = db.reports.find((x) => x.id === id);
        if (rp) {
          if (rp.targetType === "post") db.posts = db.posts.filter((p) => p.id !== rp.targetId);
          else db.resources = db.resources.filter((r) => r.id !== rp.targetId);
          rp.status = "resolved";
          rp.resolutionNote = "Đã gỡ nội dung vi phạm.";
          db.modLogs.push({ id: "l_" + Date.now(), modId: user.id, action: "Gỡ nội dung vi phạm", targetTitle: rp.reason, createdAt: new Date().toISOString() });
        }
      }

      Storage.saveDB(db);
      renderAll();
    }
  }

  function handleActionChange(e) {
    const el = e.target;
    if (el.dataset.action === "change-post-scope") {
      const ctx = requireLogin("đổi phạm vi bài viết");
      if (!ctx) return;
      const { db, user } = ctx;
      const post = db.posts.find((p) => p.id === el.dataset.id && p.authorId === user.id);
      if (post) {
        post.scope = el.value;
        Storage.saveDB(db);
        showToast(`Đã đổi phạm vi hiển thị sang ${scopeLabel(el.value)}`, "success");
        renderAll();
      }
    }
  }

  function handleDynamicFormSubmit(e) {
    const form = e.target;
    const action = form.dataset.action;

    if (action === "submit-comment") {
      e.preventDefault();
      const ctx = requireLogin("gửi bình luận");
      if (!ctx) return;
      const { db, user } = ctx;
      const post = db.posts.find((p) => p.id === form.dataset.post);
      if (!post) return;

      post.comments.push({
        id: "c_" + Date.now(),
        authorId: user.id,
        content: form.commentText.value.trim(),
        mediaType: form.mediaType.value,
        mediaUrl: form.mediaUrl.value.trim(),
        createdAt: new Date().toISOString(),
        replies: []
      });
      Storage.saveDB(db);
      showToast("Đã gửi bình luận!", "success");
      renderAll();
      return;
    }

    if (action === "submit-reply") {
      e.preventDefault();
      const ctx = requireLogin("trả lời bình luận");
      if (!ctx) return;
      const { db, user } = ctx;
      const post = db.posts.find((p) => p.id === form.dataset.post);
      const comment = post && post.comments.find((c) => c.id === form.dataset.comment);
      if (!comment) return;

      comment.replies = comment.replies || [];
      comment.replies.push({
        id: "rep_" + Date.now(),
        authorId: user.id,
        content: form.replyText.value.trim(),
        createdAt: new Date().toISOString()
      });
      Storage.saveDB(db);
      showToast("Đã gửi trả lời!", "success");
      renderAll();
      return;
    }

    if (action === "submit-share-friend") {
      e.preventDefault();
      const ctx = requireLogin("chia sẻ tài liệu cho bạn bè");
      if (!ctx) return;
      const { db, user } = ctx;
      const friendId = $("shareFriendSelect").value;
      const friend = findUser(db, friendId);
      friend.sharedNotifications = friend.sharedNotifications || [];
      friend.sharedNotifications.unshift({
        id: "sn_" + Date.now(),
        fromUserId: user.id,
        resourceId: form.dataset.id,
        note: $("shareFriendNote").value.trim(),
        createdAt: new Date().toISOString()
      });
      Storage.saveDB(db);
      closeModal("shareToFriendModal");
      showToast(`Đã gửi tài liệu cho ${friend.fullName}!`, "success");
      renderAll();
      return;
    }

    if (form.id === "friendChatForm") {
      e.preventDefault();
      const ctx = requireLogin("nhắn tin");
      if (!ctx || !state.activeChatFriendId) return;
      const { db, user } = ctx;
      const input = $("friendChatInput");
      db.messages.push({
        id: "m_" + Date.now(),
        fromId: user.id,
        toId: state.activeChatFriendId,
        text: input.value.trim(),
        createdAt: new Date().toISOString()
      });
      Storage.saveDB(db);
      renderFriends();
      return;
    }

    if (form.id === "profileForm") {
      e.preventDefault();
      const ctx = requireLogin("cập nhật hồ sơ");
      if (!ctx) return;
      const { db, user } = ctx;
      user.fullName = $("profFullName").value.trim();
      user.email = $("profEmail").value.trim();
      user.major = $("profMajor").value.trim();
      user.bio = $("profBio").value.trim();
      Storage.saveDB(db);
      showToast("Đã cập nhật thông tin cá nhân!", "success");
      renderAll();
    }
  }

  // Khởi chạy ứng dụng khi DOM sẵn sàng
  document.addEventListener("DOMContentLoaded", () => {
    bindGlobalEvents();
    renderAll();
  });
})();
