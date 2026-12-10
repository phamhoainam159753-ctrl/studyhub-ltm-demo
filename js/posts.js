/**
 * posts.js - Xử lý Bảng tin Thảo luận (index.html) & Chi tiết Bài viết + Bình luận (post-detail.html)
 * Bám sát khung chia báo cáo:
 *  - Phần B (Nam - B): Bảng tin thảo luận, lọc phạm vi Public / Friends / Only Me
 *  - Phần C (Mạnh - A): Chi tiết bài viết, đăng/sửa bài, đính kèm media, Like/Dislike, bình luận nhiều cấp
 */

(function () {
  "use strict";

  const page = document.body.dataset.page;

  function requireAuth(actionMsg) {
    const user = StudyHub.getCurrentUser();
    if (!user) {
      StudyHub.showToast(`Vui lòng đăng nhập để ${actionMsg}.`, "error");
      setTimeout(() => (window.location.href = "auth.html?mode=login"), 700);
      return null;
    }
    return user;
  }

  // ==================== TRANG CHỦ & BẢNG TIN (index.html) ====================
  function initHomePage() {
    const state = {
      topic: "all",
      sort: "newest",
      scope: "all",
      query: new URLSearchParams(window.location.search).get("q") || ""
    };

    function renderHeroAndFeatured() {
      const user = StudyHub.getCurrentUser();
      const posts = StudyHub.getPosts();
      const resources = StudyHub.getResources();
      const users = StudyHub.getUsers();

      const heroBadge = document.getElementById("heroRoleBadge");
      const heroCta = document.getElementById("heroCtaArea");

      if (!user) {
        heroBadge.textContent = "KHÁM PHÁ TỰ DO • CHẾ ĐỘ KHÁCH THĂM";
        heroCta.innerHTML = `
          <a href="auth.html?mode=register" class="btn btn-primary btn-lg">Tham gia miễn phí</a>
          <a href="resources.html" class="btn btn-outline btn-lg">Khám phá tài liệu</a>
        `;
      } else if (StudyHub.isModerator(user)) {
        heroBadge.textContent = `🛡️ KIỂM DUYỆT VIÊN • ${user.fullName.toUpperCase()}`;
        heroCta.innerHTML = `
          <a href="admin.html" class="btn btn-primary btn-lg">Mở Trang Kiểm duyệt</a>
          <a href="#discussionsSection" class="btn btn-outline btn-lg">Xem Bảng tin</a>
        `;
      } else {
        const goalText = user.onboardingProfile && user.onboardingProfile.goal ? ` • 🎯 ${user.onboardingProfile.goal}` : "";
        heroBadge.textContent = `✍️ ${user.fullName.toUpperCase()}${goalText}`;
        heroCta.innerHTML = `
          <a href="#discussionsSection" class="btn btn-primary btn-lg">Thảo luận ngay</a>
          <a href="resources.html" class="btn btn-outline btn-lg">Kho Tài nguyên</a>
        `;
      }

      const publicPosts = posts.filter((p) => p.status === "approved" && p.scope === "public");
      const publicRes = resources.filter((r) => r.status === "approved" && r.scope === "public");
      document.getElementById("heroStatsInline").innerHTML = `
        <span><strong>${users.length}</strong> Thành viên</span>
        <span>•</span>
        <span><strong>${publicPosts.length}</strong> Thảo luận công khai</span>
        <span>•</span>
        <span><strong>${publicRes.length}</strong> Tài liệu công khai</span>
      `;

      document.getElementById("homeTopicPills").innerHTML = StudyHub.TOPICS.map(
        (t) => `<button type="button" class="cat-pill" data-filter-topic="${StudyHub.escapeHTML(t)}">${StudyHub.escapeHTML(t)}</button>`
      ).join("");

      const featuredRes = resources
        .filter((r) => StudyHub.canViewItem(r, user))
        .sort((a, b) => (b.helpfulBy || []).length - (a.helpfulBy || []).length)
        .slice(0, 4);

      document.getElementById("homeFeaturedResources").innerHTML = featuredRes
        .map((res) => {
          const author = StudyHub.findUser(res.authorId);
          return `
            <article class="c-card">
              <div class="c-card-cover cover-${StudyHub.escapeHTML(res.type)}">
                <span class="resource-type-pill">${StudyHub.escapeHTML(res.type)}</span>
                <span style="font-size:0.78rem;opacity:0.95;">${StudyHub.escapeHTML(res.topic)}</span>
              </div>
              <div class="c-card-body">
                <h3 class="c-card-title">${StudyHub.escapeHTML(res.title)}</h3>
                <p class="c-card-desc">${StudyHub.escapeHTML(res.description.slice(0, 88))}${res.description.length > 88 ? "..." : ""}</p>
                <div class="post-time">Tác giả: <strong>${StudyHub.escapeHTML(author.fullName)}</strong></div>
              </div>
              <div class="c-card-footer">
                <span>⭐ ${(res.helpfulBy || []).length} • 🔖 ${(res.savedBy || []).length}</span>
                <a href="resources.html?open=${encodeURIComponent(res.id)}" class="btn btn-primary btn-xs">Mở xem</a>
              </div>
            </article>
          `;
        })
        .join("");
    }

    function renderPostsList() {
      const user = StudyHub.getCurrentUser();
      const container = document.getElementById("postsContainer");
      const query = state.query.trim().toLowerCase();

      let list = StudyHub.getPosts().filter((p) => StudyHub.canViewItem(p, user));

      if (state.topic !== "all") list = list.filter((p) => p.topic === state.topic);
      if (state.scope !== "all") list = list.filter((p) => p.scope === state.scope);
      if (query) {
        list = list.filter(
          (p) =>
            p.title.toLowerCase().includes(query) ||
            p.content.toLowerCase().includes(query) ||
            p.topic.toLowerCase().includes(query)
        );
      }

      list.sort((a, b) => {
        if (state.sort === "helpful") return b.likes.length - a.likes.length;
        if (state.sort === "discussed") return b.comments.length - a.comments.length;
        if (state.sort === "popular") return b.likes.length * 2 + b.comments.length * 3 - (a.likes.length * 2 + a.comments.length * 3);
        return new Date(b.createdAt) - new Date(a.createdAt);
      });

      if (list.length === 0) {
        container.innerHTML = `<div class="card empty-state">Không có bài thảo luận nào khớp với bộ lọc (hoặc phạm vi hiển thị).</div>`;
        return;
      }

      container.innerHTML = list
        .map((post) => {
          const author = StudyHub.findUser(post.authorId);
          const isLiked = user && post.likes.includes(user.id);
          const isDisliked = user && post.dislikes.includes(user.id);

          return `
            <article class="card post-card">
              <div class="post-header">
                <div class="post-author">
                  <span class="avatar">${StudyHub.getInitials(author.fullName)}</span>
                  <div>
                    <div class="author-name">${StudyHub.escapeHTML(author.fullName)} ${author.role === "mod" ? "🛡️" : ""}</div>
                    <div class="post-time">${StudyHub.formatDate(post.createdAt)}</div>
                  </div>
                </div>
                <div class="post-badges">
                  <span class="badge badge-topic">${StudyHub.escapeHTML(post.topic)}</span>
                  <span class="badge badge-${post.scope}">${StudyHub.scopeLabel(post.scope)}</span>
                  ${post.status !== "approved" ? `<span class="badge badge-${post.status}">${StudyHub.statusLabel(post.status)}</span>` : ""}
                </div>
              </div>

              <h3 class="post-title">
                <a href="post-detail.html?id=${encodeURIComponent(post.id)}" style="color:inherit;">${StudyHub.escapeHTML(post.title)}</a>
              </h3>
              <p class="post-body">${StudyHub.escapeHTML(post.content.slice(0, 220))}${post.content.length > 220 ? "..." : ""}</p>

              ${post.modNote ? `<div class="mod-feedback-note"><strong>Ghi chú Kiểm duyệt viên:</strong> ${StudyHub.escapeHTML(post.modNote)}</div>` : ""}

              <div class="post-actions">
                <div class="action-group">
                  <button type="button" class="reaction-btn ${isLiked ? "active-like" : ""}" data-action="like-post" data-id="${post.id}">
                    👍 Thích (${post.likes.length})
                  </button>
                  <button type="button" class="reaction-btn ${isDisliked ? "active-dislike" : ""}" data-action="dislike-post" data-id="${post.id}">
                    👎 (${post.dislikes.length})
                  </button>
                  <a href="post-detail.html?id=${encodeURIComponent(post.id)}" class="btn btn-primary btn-sm">
                    💬 Xem chi tiết & Bình luận (${post.comments.length})
                  </a>
                </div>
                <button type="button" class="reaction-btn" data-action="report-post" data-id="${post.id}">🚩 Báo cáo</button>
              </div>
            </article>
          `;
        })
        .join("");
    }

    // Sự kiện bộ lọc & Modal tạo bài
    document.getElementById("homeTopicPills").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-filter-topic]");
      if (!btn) return;
      state.topic = btn.dataset.filterTopic;
      document.getElementById("postTopicSelect").value = state.topic;
      renderPostsList();
      document.getElementById("discussionsSection").scrollIntoView({ behavior: "smooth" });
    });

    document.getElementById("postTopicSelect").addEventListener("change", (e) => {
      state.topic = e.target.value;
      renderPostsList();
    });
    document.getElementById("postSortSelect").addEventListener("change", (e) => {
      state.sort = e.target.value;
      renderPostsList();
    });
    document.getElementById("postScopeFilter").addEventListener("change", (e) => {
      state.scope = e.target.value;
      renderPostsList();
    });
    document.getElementById("btnClearFilters").addEventListener("click", () => {
      state.topic = "all";
      state.sort = "newest";
      state.scope = "all";
      state.query = "";
      document.getElementById("postTopicSelect").value = "all";
      document.getElementById("postSortSelect").value = "newest";
      document.getElementById("postScopeFilter").value = "all";
      const searchInput = document.getElementById("globalSearchInput");
      if (searchInput) searchInput.value = "";
      renderPostsList();
    });

    window.addEventListener("studyhub:search", (e) => {
      state.query = e.detail || "";
      renderPostsList();
      document.getElementById("discussionsSection").scrollIntoView({ behavior: "smooth" });
    });

    // Modal Tạo bài thảo luận
    const postModal = document.getElementById("postModal");
    const closePostModal = () => postModal.classList.add("hidden");
    document.getElementById("btnOpenCreatePost").addEventListener("click", () => {
      if (!requireAuth("tạo bài thảo luận")) return;
      document.getElementById("postForm").reset();
      postModal.classList.remove("hidden");
    });
    document.getElementById("postModalBackdrop").addEventListener("click", closePostModal);
    document.getElementById("postModalClose").addEventListener("click", closePostModal);
    document.getElementById("postModalCancel").addEventListener("click", closePostModal);

    document.getElementById("postForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const user = requireAuth("đăng bài thảo luận");
      if (!user) return;
      const posts = StudyHub.getPosts();
      posts.unshift({
        id: "p_" + Date.now(),
        authorId: user.id,
        title: document.getElementById("postTitle").value.trim(),
        topic: document.getElementById("postTopic").value,
        content: document.getElementById("postContent").value.trim(),
        scope: document.getElementById("postScope").value,
        status: StudyHub.isModerator(user) ? "approved" : "pending",
        modNote: "",
        mediaType: document.getElementById("postMediaType").value,
        mediaUrl: document.getElementById("postMediaUrl").value.trim(),
        likes: [],
        dislikes: [],
        createdAt: new Date().toISOString(),
        comments: []
      });
      StudyHub.savePosts(posts);
      closePostModal();
      StudyHub.showToast(
        StudyHub.isModerator(user) ? "Đã đăng bài thành công!" : "Đã gửi bài! Đang chờ Kiểm duyệt viên duyệt.",
        "success"
      );
      StudyHub.renderSharedHeader("home");
      renderPostsList();
    });

    document.getElementById("btnResetDemoData").addEventListener("click", () => {
      if (confirm("Khôi phục toàn bộ dữ liệu mẫu ban đầu?")) {
        StudyHub.resetAllData();
        StudyHub.showToast("Đã khôi phục dữ liệu mẫu.", "success");
        StudyHub.renderSharedHeader("home");
        renderHeroAndFeatured();
        renderPostsList();
      }
    });

    // Like / Dislike / Report trên bảng tin
    document.getElementById("postsContainer").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;
      const id = btn.dataset.id;

      if (action === "report-post") {
        const post = StudyHub.getPosts().find((p) => p.id === id);
        if (post) StudyHub.openReportModal("post", post.id, post.title);
        return;
      }

      if (action === "like-post" || action === "dislike-post") {
        const user = requireAuth("tương tác bài viết");
        if (!user) return;
        const posts = StudyHub.getPosts();
        const post = posts.find((p) => p.id === id);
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
        StudyHub.savePosts(posts);
        renderPostsList();
      }
    });

    renderHeroAndFeatured();
    renderPostsList();
  }

  // ==================== TRANG CHI TIẾT BÀI VIẾT (post-detail.html) ====================
  function initDetailPage() {
    const params = new URLSearchParams(window.location.search);
    const postId = params.get("id");
    const container = document.getElementById("postDetailContainer");

    function renderDetail() {
      const user = StudyHub.getCurrentUser();
      const posts = StudyHub.getPosts();
      const post = posts.find((p) => p.id === postId);

      if (!post || !StudyHub.canViewItem(post, user)) {
        container.innerHTML = `
          <div class="card empty-state">
            <h2>Không thể hiển thị bài viết</h2>
            <p>Bài viết không tồn tại hoặc nằm ngoài phạm vi truy cập hiện tại của bạn.</p>
            <a href="index.html" class="btn btn-primary">Về trang chủ</a>
          </div>
        `;
        return;
      }

      const author = StudyHub.findUser(post.authorId);
      const isAuthor = user && user.id === post.authorId;
      const isLiked = user && post.likes.includes(user.id);
      const isDisliked = user && post.dislikes.includes(user.id);
      const isSaved = user && (user.savedPosts || []).includes(post.id);

      container.innerHTML = `
        <article class="card post-card">
          <div class="post-header">
            <div class="post-author">
              <span class="avatar">${StudyHub.getInitials(author.fullName)}</span>
              <div>
                <div class="author-name">${StudyHub.escapeHTML(author.fullName)} ${author.role === "mod" ? "🛡️" : ""}</div>
                <div class="post-time">${StudyHub.formatDate(post.createdAt)}</div>
              </div>
            </div>
            <div class="post-badges">
              <span class="badge badge-topic">${StudyHub.escapeHTML(post.topic)}</span>
              <span class="badge badge-${post.scope}">${StudyHub.scopeLabel(post.scope)}</span>
              ${post.status !== "approved" ? `<span class="badge badge-${post.status}">${StudyHub.statusLabel(post.status)}</span>` : ""}
            </div>
          </div>

          <h1 style="margin:6px 0;font-size:1.65rem;">${StudyHub.escapeHTML(post.title)}</h1>
          <p class="post-body" style="font-size:1rem;">${StudyHub.escapeHTML(post.content)}</p>

          ${post.modNote ? `<div class="mod-feedback-note"><strong>Yêu cầu chỉnh sửa từ Kiểm duyệt viên:</strong> ${StudyHub.escapeHTML(post.modNote)}</div>` : ""}

          ${StudyHub.renderMediaHTML(post.mediaType, post.mediaUrl, false)}

          <div class="post-actions">
            <div class="action-group">
              <button type="button" class="reaction-btn ${isLiked ? "active-like" : ""}" data-action="like-post">👍 Thích (${post.likes.length})</button>
              <button type="button" class="reaction-btn ${isDisliked ? "active-dislike" : ""}" data-action="dislike-post">👎 (${post.dislikes.length})</button>
              <button type="button" class="reaction-btn" data-action="save-post">${isSaved ? "🔖 Đã lưu" : "🔖 Lưu bài"}</button>
              <button type="button" class="reaction-btn" data-action="report-post">🚩 Báo cáo</button>
            </div>

            ${
              isAuthor
                ? `
              <div class="action-group">
                <select class="scope-inline-select" id="detailScopeSelect" title="Thay đổi phạm vi hiển thị">
                  <option value="public" ${post.scope === "public" ? "selected" : ""}>🌐 Public</option>
                  <option value="friends" ${post.scope === "friends" ? "selected" : ""}>👥 Friends</option>
                  <option value="only_me" ${post.scope === "only_me" ? "selected" : ""}>🔒 Only Me</option>
                </select>
                <button type="button" class="btn btn-outline btn-xs" data-action="open-edit">✏️ Sửa bài</button>
                <button type="button" class="btn btn-danger btn-xs" data-action="delete-post">🗑️ Xóa bài</button>
              </div>
            `
                : ""
            }
          </div>

          <!-- Khu vực Bình luận nhiều cấp & đính kèm ảnh/video -->
          <section class="comments-section" style="margin-top:16px;">
            <h2 style="margin:0 0 6px;font-size:1.05rem;">💬 Bình luận (${post.comments.length})</h2>
            ${
              post.comments.length === 0
                ? `<p class="post-time" style="margin:0;">Chưa có bình luận nào. Hãy tham gia thảo luận!</p>`
                : post.comments
                    .map((cmt) => {
                      const cAuthor = StudyHub.findUser(cmt.authorId);
                      return `
                        <div class="comment-item">
                          <div class="comment-meta">
                            <strong>${StudyHub.escapeHTML(cAuthor.fullName)}</strong>
                            <span class="post-time">${StudyHub.formatDate(cmt.createdAt)}</span>
                          </div>
                          <p class="comment-text">${StudyHub.escapeHTML(cmt.content)}</p>
                          ${StudyHub.renderMediaHTML(cmt.mediaType, cmt.mediaUrl, true)}
                          <div style="margin-top:6px;">
                            <button type="button" class="btn-ghost btn-xs" data-action="toggle-reply" data-comment="${cmt.id}">↩️ Trả lời</button>
                          </div>

                          ${
                            cmt.replies && cmt.replies.length > 0
                              ? `<div class="reply-list">
                                  ${cmt.replies
                                    .map((rep) => {
                                      const rAuthor = StudyHub.findUser(rep.authorId);
                                      return `
                                        <div>
                                          <div class="comment-meta">
                                            <strong>${StudyHub.escapeHTML(rAuthor.fullName)}</strong>
                                            <span class="post-time">${StudyHub.formatDate(rep.createdAt)}</span>
                                          </div>
                                          <p class="comment-text">${StudyHub.escapeHTML(rep.content)}</p>
                                        </div>
                                      `;
                                    })
                                    .join("")}
                                </div>`
                              : ""
                          }

                          <form class="comment-form hidden" id="replyForm-${cmt.id}" data-action="submit-reply" data-comment="${cmt.id}" style="margin-top:8px;">
                            <div class="comment-form-row">
                              <input type="text" name="replyText" placeholder="Viết câu trả lời cho ${StudyHub.escapeHTML(cAuthor.fullName)}..." required />
                              <button type="submit" class="btn btn-primary btn-xs">Gửi</button>
                            </div>
                          </form>
                        </div>
                      `;
                    })
                    .join("")
            }

            <form class="comment-form" id="mainCommentForm" style="margin-top:8px;">
              <div class="comment-form-row">
                <input type="text" id="commentTextInput" placeholder="Viết bình luận thảo luận..." required />
                <button type="submit" class="btn btn-primary btn-sm">Gửi bình luận</button>
              </div>
              <div class="comment-form-row">
                <select id="commentMediaType" style="padding:6px;border-radius:6px;border:1px solid var(--border);font-size:0.84rem;">
                  <option value="none">Không đính kèm</option>
                  <option value="image">Đính kèm liên kết ảnh</option>
                  <option value="video">Đính kèm liên kết video</option>
                </select>
                <input type="url" id="commentMediaUrl" placeholder="Dán URL ảnh hoặc video (tùy chọn)..." />
              </div>
            </form>
          </section>
        </article>
      `;

      // Đổi phạm vi trực tiếp
      const scopeSel = document.getElementById("detailScopeSelect");
      if (scopeSel) {
        scopeSel.addEventListener("change", (e) => {
          const allPosts = StudyHub.getPosts();
          const target = allPosts.find((p) => p.id === postId);
          if (target) {
            target.scope = e.target.value;
            StudyHub.savePosts(allPosts);
            StudyHub.showToast(`Đã đổi phạm vi thành ${StudyHub.scopeLabel(target.scope)}`, "success");
            renderDetail();
          }
        });
      }

      // Gửi bình luận chính
      const cmtForm = document.getElementById("mainCommentForm");
      if (cmtForm) {
        cmtForm.addEventListener("submit", (e) => {
          e.preventDefault();
          const currUser = requireAuth("gửi bình luận");
          if (!currUser) return;
          const allPosts = StudyHub.getPosts();
          const target = allPosts.find((p) => p.id === postId);
          if (!target) return;
          target.comments.push({
            id: "c_" + Date.now(),
            authorId: currUser.id,
            content: document.getElementById("commentTextInput").value.trim(),
            mediaType: document.getElementById("commentMediaType").value,
            mediaUrl: document.getElementById("commentMediaUrl").value.trim(),
            createdAt: new Date().toISOString(),
            replies: []
          });
          StudyHub.savePosts(allPosts);
          StudyHub.showToast("Đã gửi bình luận!", "success");
          renderDetail();
        });
      }
    }

    // Modal Chỉnh sửa bài viết
    const editModal = document.getElementById("editPostModal");
    const closeEdit = () => editModal.classList.add("hidden");
    document.getElementById("editPostBackdrop").addEventListener("click", closeEdit);
    document.getElementById("editPostClose").addEventListener("click", closeEdit);
    document.getElementById("editPostCancel").addEventListener("click", closeEdit);

    document.getElementById("editPostForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const currUser = requireAuth("chỉnh sửa bài viết");
      if (!currUser) return;
      const allPosts = StudyHub.getPosts();
      const target = allPosts.find((p) => p.id === postId && p.authorId === currUser.id);
      if (!target) return;

      target.title = document.getElementById("editPostTitle").value.trim();
      target.topic = document.getElementById("editPostTopic").value;
      target.scope = document.getElementById("editPostScope").value;
      target.content = document.getElementById("editPostContent").value.trim();
      target.mediaType = document.getElementById("editPostMediaType").value;
      target.mediaUrl = document.getElementById("editPostMediaUrl").value.trim();
      target.status = StudyHub.isModerator(currUser) ? "approved" : "pending";
      target.modNote = "";

      StudyHub.savePosts(allPosts);
      closeEdit();
      StudyHub.showToast("Đã cập nhật bài thảo luận!", "success");
      renderDetail();
    });

    container.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;

      if (action === "report-post") {
        const p = StudyHub.getPosts().find((x) => x.id === postId);
        if (p) StudyHub.openReportModal("post", p.id, p.title);
        return;
      }

      if (action === "toggle-reply") {
        if (!requireAuth("trả lời bình luận")) return;
        const form = document.getElementById("replyForm-" + btn.dataset.comment);
        if (form) form.classList.toggle("hidden");
        return;
      }

      const currUser = requireAuth("thực hiện thao tác này");
      if (!currUser) return;
      const allPosts = StudyHub.getPosts();
      const p = allPosts.find((x) => x.id === postId);
      if (!p) return;

      if (action === "like-post") {
        const idx = p.likes.indexOf(currUser.id);
        if (idx >= 0) p.likes.splice(idx, 1);
        else {
          p.likes.push(currUser.id);
          p.dislikes = p.dislikes.filter((u) => u !== currUser.id);
        }
        StudyHub.savePosts(allPosts);
        renderDetail();
      } else if (action === "dislike-post") {
        const idx = p.dislikes.indexOf(currUser.id);
        if (idx >= 0) p.dislikes.splice(idx, 1);
        else {
          p.dislikes.push(currUser.id);
          p.likes = p.likes.filter((u) => u !== currUser.id);
        }
        StudyHub.savePosts(allPosts);
        renderDetail();
      } else if (action === "save-post") {
        const users = StudyHub.getUsers();
        const me = users.find((u) => u.id === currUser.id);
        me.savedPosts = me.savedPosts || [];
        const idx = me.savedPosts.indexOf(postId);
        if (idx >= 0) {
          me.savedPosts.splice(idx, 1);
          StudyHub.showToast("Đã bỏ lưu bài viết.");
        } else {
          me.savedPosts.push(postId);
          StudyHub.showToast("Đã lưu bài viết vào hồ sơ!", "success");
        }
        StudyHub.saveUsers(users);
        renderDetail();
      } else if (action === "open-edit") {
        document.getElementById("editPostTitle").value = p.title;
        document.getElementById("editPostTopic").value = p.topic;
        document.getElementById("editPostScope").value = p.scope;
        document.getElementById("editPostContent").value = p.content;
        document.getElementById("editPostMediaType").value = p.mediaType || "none";
        document.getElementById("editPostMediaUrl").value = p.mediaUrl || "";
        editModal.classList.remove("hidden");
      } else if (action === "delete-post") {
        if (!confirm("Bạn chắc chắn muốn xóa bài thảo luận này?")) return;
        StudyHub.savePosts(allPosts.filter((x) => !(x.id === postId && x.authorId === currUser.id)));
        window.location.href = "index.html";
      }
    });

    container.addEventListener("submit", (e) => {
      const form = e.target;
      if (form.dataset.action === "submit-reply") {
        e.preventDefault();
        const currUser = requireAuth("trả lời bình luận");
        if (!currUser) return;
        const allPosts = StudyHub.getPosts();
        const p = allPosts.find((x) => x.id === postId);
        const cmt = p && p.comments.find((c) => c.id === form.dataset.comment);
        if (!cmt) return;
        cmt.replies = cmt.replies || [];
        cmt.replies.push({
          id: "rep_" + Date.now(),
          authorId: currUser.id,
          content: form.replyText.value.trim(),
          createdAt: new Date().toISOString()
        });
        StudyHub.savePosts(allPosts);
        StudyHub.showToast("Đã gửi câu trả lời!", "success");
        renderDetail();
      }
    });

    renderDetail();
  }

  document.addEventListener("DOMContentLoaded", () => {
    StudyHub.renderSharedHeader(page);
    if (page === "home") initHomePage();
    if (page === "detail") initDetailPage();
  });
})();
