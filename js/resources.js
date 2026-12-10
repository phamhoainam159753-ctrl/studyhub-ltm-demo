/**
 * resources.js - Quản lý Kho Tài nguyên Học tập (resources.html)
 * Phụ trách: Thành viên B (Nam) - Phần C: Chia sẻ, tìm kiếm, lọc, sắp xếp, lưu (savedBy) & báo cáo tài liệu
 */

(function () {
  "use strict";

  const params = new URLSearchParams(window.location.search);
  const state = {
    keyword: params.get("q") || "",
    topic: params.get("topic") || "all",
    type: "all",
    sort: "newest",
    scope: "all"
  };

  function requireAuth(actionMsg) {
    const user = StudyHub.getCurrentUser();
    if (!user) {
      StudyHub.showToast(`Vui lòng đăng nhập để ${actionMsg}.`, "error");
      setTimeout(() => (window.location.href = "auth.html?mode=login"), 700);
      return null;
    }
    return user;
  }

  function renderResources() {
    const user = StudyHub.getCurrentUser();
    const grid = document.getElementById("resourcesGrid");
    const q = state.keyword.trim().toLowerCase();

    document.getElementById("resKeywordInput").value = state.keyword;
    document.getElementById("resTopicSelect").value = state.topic;

    let list = StudyHub.getResources().filter((r) => StudyHub.canViewItem(r, user));

    if (state.topic !== "all") list = list.filter((r) => r.topic === state.topic);
    if (state.type !== "all") list = list.filter((r) => r.type === state.type);
    if (state.scope !== "all") list = list.filter((r) => r.scope === state.scope);
    if (q) {
      list = list.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.topic.toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => {
      if (state.sort === "most_saved") return (b.savedBy || []).length - (a.savedBy || []).length;
      if (state.sort === "most_helpful") return (b.helpfulBy || []).length - (a.helpfulBy || []).length;
      if (state.sort === "az") return a.title.localeCompare(b.title, "vi");
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    if (list.length === 0) {
      grid.innerHTML = `<div class="card empty-state" style="grid-column:1/-1;">Chưa có tài liệu nào khớp với bộ lọc.</div>`;
      return;
    }

    grid.innerHTML = list
      .map((res) => {
        const author = StudyHub.findUser(res.authorId);
        const savedBy = res.savedBy || [];
        const helpfulBy = res.helpfulBy || [];
        const isSaved = user && savedBy.includes(user.id);
        const isHelpful = user && helpfulBy.includes(user.id);
        const isAuthor = user && user.id === res.authorId;

        return `
          <article class="c-card">
            <div class="c-card-cover cover-${StudyHub.escapeHTML(res.type)}">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="resource-type-pill">${StudyHub.escapeHTML(res.type)}</span>
                <span class="badge badge-${res.scope}">${StudyHub.scopeLabel(res.scope)}</span>
              </div>
              <span style="font-size:0.8rem;opacity:0.95;">${StudyHub.escapeHTML(res.topic)}</span>
            </div>

            <div class="c-card-body">
              <h3 class="c-card-title">${StudyHub.escapeHTML(res.title)}</h3>
              <p class="c-card-desc">${StudyHub.escapeHTML(res.description)}</p>
              ${res.localPath ? `<div class="post-time" style="word-break:break-all;">📁 <code>${StudyHub.escapeHTML(res.localPath)}</code></div>` : ""}
              <div class="post-time">Chia sẻ bởi: <strong>${StudyHub.escapeHTML(author.fullName)}</strong></div>
              ${res.status !== "approved" ? `<span class="badge badge-${res.status}" style="width:fit-content;">${StudyHub.statusLabel(res.status)}</span>` : ""}
            </div>

            <div class="c-card-footer" style="flex-direction:column;align-items:stretch;">
              <div style="display:flex;justify-content:space-between;margin-bottom:8px;">
                <span>⭐ ${helpfulBy.length} hữu ích</span>
                <span>🔖 ${savedBy.length} lượt lưu</span>
              </div>
              <div class="action-group">
                <button type="button" class="btn btn-primary btn-xs" data-action="open-resource" data-id="${res.id}">📖 Mở xem</button>
                <button type="button" class="btn btn-outline btn-xs" data-action="save-resource" data-id="${res.id}">${isSaved ? "🔖 Đã lưu" : "🔖 Lưu"}</button>
                <button type="button" class="btn btn-outline btn-xs" data-action="helpful-resource" data-id="${res.id}">${isHelpful ? "⭐ Đã thích" : "⭐ Hữu ích"}</button>
                <button type="button" class="btn btn-ghost btn-xs" data-action="share-friend" data-id="${res.id}" title="Gửi bạn bè">📤</button>
                <button type="button" class="btn btn-ghost btn-xs" data-action="report-resource" data-id="${res.id}" title="Báo cáo">🚩</button>
                ${isAuthor ? `<button type="button" class="btn btn-danger btn-xs" data-action="delete-resource" data-id="${res.id}" title="Xóa">🗑️</button>` : ""}
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function openResourceModal(resId) {
    const res = StudyHub.getResources().find((r) => r.id === resId);
    if (!res) return;
    const author = StudyHub.findUser(res.authorId);
    document.getElementById("viewResourceTitle").textContent = res.title;
    document.getElementById("viewResourceBody").innerHTML = `
      <div class="stack-form">
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <span class="badge badge-topic">${StudyHub.escapeHTML(res.type)}</span>
          <span class="badge badge-topic">${StudyHub.escapeHTML(res.topic)}</span>
          <span class="badge badge-${res.scope}">${StudyHub.scopeLabel(res.scope)}</span>
        </div>
        <p>${StudyHub.escapeHTML(res.description)}</p>
        <p class="post-time">Chia sẻ bởi: <strong>${StudyHub.escapeHTML(author.fullName)}</strong> • ${StudyHub.formatDate(res.createdAt)}</p>
        ${res.localPath ? `<p><strong>Đường dẫn học liệu:</strong> <code>${StudyHub.escapeHTML(res.localPath)}</code></p>` : ""}
        <div class="modal-footer">
          <a href="${StudyHub.escapeHTML(res.url)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">🔗 Mở tài liệu gốc</a>
        </div>
      </div>
    `;
    document.getElementById("viewResourceModal").classList.remove("hidden");
  }

  document.addEventListener("DOMContentLoaded", () => {
    StudyHub.renderSharedHeader("resources");

    document.getElementById("resKeywordInput").addEventListener("input", (e) => {
      state.keyword = e.target.value;
      renderResources();
    });
    document.getElementById("resTopicSelect").addEventListener("change", (e) => {
      state.topic = e.target.value;
      renderResources();
    });
    document.getElementById("resourceTypeFilter").addEventListener("change", (e) => {
      state.type = e.target.value;
      renderResources();
    });
    document.getElementById("resourceSortSelect").addEventListener("change", (e) => {
      state.sort = e.target.value;
      renderResources();
    });
    document.getElementById("resourceScopeFilter").addEventListener("change", (e) => {
      state.scope = e.target.value;
      renderResources();
    });

    window.addEventListener("studyhub:search", (e) => {
      state.keyword = e.detail || "";
      renderResources();
    });

    // Modal Chia sẻ tài liệu
    const resModal = document.getElementById("resourceModal");
    const closeResModal = () => resModal.classList.add("hidden");
    document.getElementById("btnOpenShareResource").addEventListener("click", () => {
      if (!requireAuth("chia sẻ tài liệu")) return;
      document.getElementById("resourceForm").reset();
      resModal.classList.remove("hidden");
    });
    document.getElementById("resModalBackdrop").addEventListener("click", closeResModal);
    document.getElementById("resModalClose").addEventListener("click", closeResModal);
    document.getElementById("resModalCancel").addEventListener("click", closeResModal);

    document.getElementById("resourceForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const user = requireAuth("chia sẻ tài liệu");
      if (!user) return;
      const list = StudyHub.getResources();
      const urlVal = document.getElementById("resUrl").value.trim();

      list.unshift({
        id: "r_" + Date.now(),
        authorId: user.id,
        title: document.getElementById("resTitle").value.trim(),
        topic: document.getElementById("resTopic").value,
        type: document.getElementById("resType").value,
        scope: document.getElementById("resScope").value,
        status: StudyHub.isModerator(user) ? "approved" : "pending",
        modNote: "",
        url: urlVal,
        localPath: urlVal.startsWith("D:") ? urlVal : "",
        description: document.getElementById("resDesc").value.trim(),
        helpfulBy: [],
        savedBy: [],
        createdAt: new Date().toISOString()
      });

      StudyHub.saveResources(list);
      closeResModal();
      StudyHub.showToast(
        StudyHub.isModerator(user) ? "Đã chia sẻ tài liệu!" : "Đã gửi tài liệu! Đang chờ Kiểm duyệt viên duyệt.",
        "success"
      );
      StudyHub.renderSharedHeader("resources");
      renderResources();
    });

    // Modal Xem & Gửi bạn bè
    const viewModal = document.getElementById("viewResourceModal");
    document.getElementById("viewResBackdrop").addEventListener("click", () => viewModal.classList.add("hidden"));
    document.getElementById("viewResClose").addEventListener("click", () => viewModal.classList.add("hidden"));

    const shareModal = document.getElementById("shareToFriendModal");
    document.getElementById("shareFriendBackdrop").addEventListener("click", () => shareModal.classList.add("hidden"));
    document.getElementById("shareFriendClose").addEventListener("click", () => shareModal.classList.add("hidden"));

    document.getElementById("resourcesGrid").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;
      const id = btn.dataset.id;

      if (action === "open-resource") {
        openResourceModal(id);
        return;
      }
      if (action === "report-resource") {
        const res = StudyHub.getResources().find((r) => r.id === id);
        if (res) StudyHub.openReportModal("resource", res.id, res.title);
        return;
      }

      const user = requireAuth("thao tác trên tài liệu");
      if (!user) return;
      const list = StudyHub.getResources();
      const res = list.find((r) => r.id === id);
      if (!res) return;

      if (action === "save-resource") {
        res.savedBy = res.savedBy || [];
        const idx = res.savedBy.indexOf(user.id);
        if (idx >= 0) {
          res.savedBy.splice(idx, 1);
          StudyHub.showToast("Đã bỏ lưu tài liệu.");
        } else {
          res.savedBy.push(user.id);
          StudyHub.showToast("Đã lưu tài liệu vào hồ sơ cá nhân!", "success");
        }
        StudyHub.saveResources(list);
        renderResources();
      } else if (action === "helpful-resource") {
        res.helpfulBy = res.helpfulBy || [];
        const idx = res.helpfulBy.indexOf(user.id);
        if (idx >= 0) res.helpfulBy.splice(idx, 1);
        else res.helpfulBy.push(user.id);
        StudyHub.saveResources(list);
        renderResources();
      } else if (action === "delete-resource") {
        if (!confirm("Xóa tài liệu này?")) return;
        StudyHub.saveResources(list.filter((r) => !(r.id === id && r.authorId === user.id)));
        StudyHub.showToast("Đã xóa tài liệu.");
        renderResources();
      } else if (action === "share-friend") {
        const friends = StudyHub.getUsers().filter((u) => (user.friends || []).includes(u.id));
        if (friends.length === 0) {
          StudyHub.showToast("Bạn cần kết bạn trong trang Cá nhân trước khi gửi tài liệu.", "error");
          return;
        }
        document.getElementById("shareToFriendBody").innerHTML = `
          <form class="stack-form" id="shareFriendForm" data-id="${id}">
            <div class="form-group">
              <label for="shareFriendSelect">Chọn người bạn nhận:</label>
              <select id="shareFriendSelect" required>
                ${friends.map((f) => `<option value="${f.id}">${StudyHub.escapeHTML(f.fullName)}</option>`).join("")}
              </select>
            </div>
            <div class="form-group">
              <label for="shareFriendNote">Lời nhắn:</label>
              <input type="text" id="shareFriendNote" placeholder="VD: Tài liệu ôn thi cuối kỳ rất hay!" />
            </div>
            <button type="submit" class="btn btn-primary">Gửi ngay</button>
          </form>
        `;
        shareModal.classList.remove("hidden");

        document.getElementById("shareFriendForm").addEventListener("submit", (ev) => {
          ev.preventDefault();
          const users = StudyHub.getUsers();
          const friend = users.find((u) => u.id === document.getElementById("shareFriendSelect").value);
          if (!friend) return;
          friend.sharedNotifications = friend.sharedNotifications || [];
          friend.sharedNotifications.unshift({
            id: "sn_" + Date.now(),
            fromUserId: user.id,
            resourceId: id,
            note: document.getElementById("shareFriendNote").value.trim(),
            createdAt: new Date().toISOString()
          });
          StudyHub.saveUsers(users);
          shareModal.classList.add("hidden");
          StudyHub.showToast(`Đã gửi tài liệu cho ${friend.fullName}!`, "success");
        });
      }
    });

    renderResources();

    const openId = params.get("open");
    if (openId) openResourceModal(openId);
  });
})();
