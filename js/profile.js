/**
 * profile.js - Quản lý Hồ sơ cá nhân, Kết bạn & Thống kê (profile.html)
 * Phụ trách: Thành viên A (Mạnh) - Phần D
 */

(function () {
  "use strict";

  let activeChatFriendId = null;

  function renderProfilePage() {
    const user = StudyHub.getCurrentUser();
    const container = document.getElementById("profileContainer");

    if (!user) {
      container.innerHTML = `
        <div class="card empty-state">
          <h2>Bạn chưa đăng nhập</h2>
          <p>Vui lòng đăng nhập để xem hồ sơ cá nhân, kết bạn và thống kê hoạt động.</p>
          <a href="auth.html?mode=login" class="btn btn-primary">Đăng nhập ngay</a>
        </div>
      `;
      return;
    }

    const users = StudyHub.getUsers();
    const posts = StudyHub.getPosts();
    const resources = StudyHub.getResources();
    const messages = StudyHub.getMessages();

    const myPosts = posts.filter((p) => p.authorId === user.id);
    const myResources = resources.filter((r) => r.authorId === user.id);
    const savedResources = resources.filter((r) => (r.savedBy || []).includes(user.id));
    const savedPosts = posts.filter((p) => (user.savedPosts || []).includes(p.id));
    const totalLikesReceived = myPosts.reduce((sum, p) => sum + p.likes.length, 0);

    const friends = users.filter((u) => (user.friends || []).includes(u.id));
    const incomingReqs = users.filter((u) => (user.friendRequests || []).includes(u.id));
    const suggestions = users.filter(
      (u) => u.id !== user.id && !(user.friends || []).includes(u.id) && !(user.friendRequests || []).includes(u.id)
    );

    if (!activeChatFriendId && friends.length > 0) {
      activeChatFriendId = friends[0].id;
    }
    const activeFriend = friends.find((f) => f.id === activeChatFriendId) || null;
    const chatMessages = activeFriend
      ? messages.filter(
          (m) =>
            (m.fromId === user.id && m.toId === activeFriend.id) ||
            (m.fromId === activeFriend.id && m.toId === user.id)
        )
      : [];

    container.innerHTML = `
      <!-- 4 Thẻ thống kê -->
      <div class="stats-cards">
        <div class="stat-box"><div class="stat-number">${myPosts.length}</div><div class="stat-label">Bài thảo luận</div></div>
        <div class="stat-box"><div class="stat-number">${myResources.length}</div><div class="stat-label">Tài liệu đã chia sẻ</div></div>
        <div class="stat-box"><div class="stat-number">${savedResources.length + savedPosts.length}</div><div class="stat-label">Nội dung đã lưu</div></div>
        <div class="stat-box"><div class="stat-number">${totalLikesReceived}</div><div class="stat-label">Lượt thích nhận được</div></div>
      </div>

      <!-- Hàng 1: Cập nhật hồ sơ & Bảng thống kê -->
      <div class="grid-2" style="margin-bottom:18px;">
        <section class="card">
          <h2 class="card-title">✏️ Cập nhật thông tin cá nhân</h2>
          <form id="profileForm" class="stack-form">
            <div class="form-group">
              <label for="profFullName">Họ và tên</label>
              <input type="text" id="profFullName" value="${StudyHub.escapeHTML(user.fullName)}" required />
            </div>
            <div class="form-group">
              <label for="profEmail">Email</label>
              <input type="email" id="profEmail" value="${StudyHub.escapeHTML(user.email || "")}" required />
            </div>
            <div class="form-group">
              <label for="profMajor">Chuyên ngành</label>
              <input type="text" id="profMajor" value="${StudyHub.escapeHTML(user.major || "")}" />
            </div>
            <div class="form-group">
              <label for="profBio">Giới thiệu bản thân</label>
              <textarea id="profBio" rows="3">${StudyHub.escapeHTML(user.bio || "")}</textarea>
            </div>
            <button type="submit" class="btn btn-primary">Lưu thông tin</button>
          </form>
        </section>

        <section class="card">
          <h2 class="card-title">📊 Bảng thống kê & Định hướng</h2>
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
                <tr><td>Tài liệu đã lưu</td><td>Theo danh sách savedBy</td><td><strong>${savedResources.length}</strong></td></tr>
                <tr><td>Bài thảo luận đã lưu</td><td>Đánh dấu theo dõi</td><td><strong>${savedPosts.length}</strong></td></tr>
                <tr><td>Bạn bè kết nối</td><td>Đã xác nhận</td><td><strong>${friends.length}</strong></td></tr>
              </tbody>
            </table>
          </div>

          <div style="margin-top:14px;padding:12px;border-radius:8px;background:var(--bg);border:1px solid var(--border);">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
              <strong>🎯 Định hướng học tập</strong>
              <a href="onboarding.html" class="btn btn-outline btn-xs">${user.onboardingProfile ? "Cập nhật" : "Thiết lập"}</a>
            </div>
            ${
              user.onboardingProfile
                ? `
              <div class="post-time">
                ${user.onboardingProfile.goal ? `<div>• Mục tiêu: <strong>${StudyHub.escapeHTML(user.onboardingProfile.goal)}</strong></div>` : ""}
                ${user.onboardingProfile.roles && user.onboardingProfile.roles.length ? `<div>• Hướng học: ${StudyHub.escapeHTML(user.onboardingProfile.roles.join(", "))}</div>` : ""}
                ${user.onboardingProfile.skills && user.onboardingProfile.skills.length ? `<div>• Kỹ năng: ${StudyHub.escapeHTML(user.onboardingProfile.skills.join(", "))}</div>` : ""}
                ${user.onboardingProfile.currentTitle ? `<div>• Vị trí hiện tại: ${StudyHub.escapeHTML(user.onboardingProfile.currentTitle)}</div>` : ""}
                ${user.onboardingProfile.educationLevel ? `<div>• Trình độ: ${StudyHub.escapeHTML(user.onboardingProfile.educationLevel)}</div>` : ""}
              </div>
            `
                : `<div class="post-time">Bạn đã bỏ qua bước thiết lập mục tiêu (có thể thiết lập bất cứ lúc nào).</div>`
            }
          </div>
        </section>
      </div>

      <!-- Hàng 2: Kết nối bạn bè & Nhắn tin -->
      <div class="grid-2" id="friendsSection" style="margin-bottom:18px;">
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
                      <strong>${StudyHub.escapeHTML(u.fullName)}</strong>
                      <div class="post-time">${StudyHub.escapeHTML(u.major || "")}</div>
                    </div>
                    <div class="action-group">
                      <button type="button" class="btn btn-success btn-xs" data-action="accept-friend" data-id="${u.id}">Chấp nhận</button>
                      <button type="button" class="btn btn-outline btn-xs" data-action="reject-friend" data-id="${u.id}">Từ chối</button>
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
                  ? `<p class="post-time">Bạn chưa kết bạn với ai.</p>`
                  : friends
                      .map(
                        (f) => `
                    <div class="friend-card">
                      <div class="post-author">
                        <span class="avatar">${StudyHub.getInitials(f.fullName)}</span>
                        <div>
                          <strong>${StudyHub.escapeHTML(f.fullName)}</strong>
                          <div class="post-time">${StudyHub.escapeHTML(f.major || "")}</div>
                        </div>
                      </div>
                      <div class="action-group">
                        <button type="button" class="btn btn-primary btn-xs" data-action="select-chat" data-id="${f.id}">💬 Nhắn tin</button>
                        <button type="button" class="btn btn-outline btn-xs" data-action="unfriend" data-id="${f.id}">Hủy kết bạn</button>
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
              ${suggestions
                .map((u) => {
                  const isSent = (user.friendRequestsSent || []).includes(u.id);
                  return `
                    <div class="friend-card">
                      <div class="post-author">
                        <span class="avatar">${StudyHub.getInitials(u.fullName)}</span>
                        <div>
                          <strong>${StudyHub.escapeHTML(u.fullName)}</strong>
                          <div class="post-time">${StudyHub.escapeHTML(u.major || "")}</div>
                        </div>
                      </div>
                      <button type="button" class="btn ${isSent ? "btn-outline" : "btn-primary"} btn-xs" data-action="add-friend" data-id="${u.id}" ${isSent ? "disabled" : ""}>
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
            <h2 class="card-title">💬 Thảo luận cùng bạn bè ${activeFriend ? `(${StudyHub.escapeHTML(activeFriend.fullName)})` : ""}</h2>
            ${
              !activeFriend
                ? `<p class="post-time">Chọn một người bạn để bắt đầu trao đổi.</p>`
                : `
              <div class="chat-box">
                ${
                  chatMessages.length === 0
                    ? `<p class="post-time">Hãy gửi lời chào đầu tiên!</p>`
                    : chatMessages
                        .map(
                          (m) => `
                        <div class="chat-msg ${m.fromId === user.id ? "mine" : "theirs"}">
                          <div>${StudyHub.escapeHTML(m.text)}</div>
                          <div style="font-size:0.7rem;opacity:0.75;margin-top:2px;">${StudyHub.formatDate(m.createdAt)}</div>
                        </div>
                      `
                        )
                        .join("")
                }
              </div>
              <form id="friendChatForm" class="comment-form-row" style="margin-top:10px;">
                <input type="text" id="friendChatInput" placeholder="Nhập tin nhắn gửi ${StudyHub.escapeHTML(activeFriend.fullName)}..." required />
                <button type="submit" class="btn btn-primary btn-sm">Gửi</button>
              </form>
            `
            }
          </section>

          <section class="card">
            <h2 class="card-title">🎁 Tài liệu bạn bè chia sẻ cho bạn (${(user.sharedNotifications || []).length})</h2>
            ${
              (user.sharedNotifications || []).length === 0
                ? `<p class="post-time">Chưa có tài liệu nào được gửi riêng cho bạn.</p>`
                : `<ul class="compact-list">
                    ${user.sharedNotifications
                      .map((sn) => {
                        const sender = StudyHub.findUser(sn.fromUserId);
                        const res = resources.find((r) => r.id === sn.resourceId);
                        return `
                          <li>
                            <strong>${StudyHub.escapeHTML(sender.fullName)}</strong> đã chia sẻ:
                            ${res ? `<a href="resources.html?open=${encodeURIComponent(res.id)}" style="font-weight:700;">${StudyHub.escapeHTML(res.title)}</a>` : "Tài liệu"}
                            ${sn.note ? `<div class="post-time">"${StudyHub.escapeHTML(sn.note)}"</div>` : ""}
                          </li>
                        `;
                      })
                      .join("")}
                  </ul>`
            }
          </section>
        </div>
      </div>

      <!-- Hàng 3: Bài viết của tôi & Nội dung đã lưu -->
      <div class="grid-2" id="myPostsSection">
        <section class="card">
          <h2 class="card-title">📝 Bài thảo luận của tôi (${myPosts.length})</h2>
          <ul class="compact-list">
            ${
              myPosts.length === 0
                ? `<li class="post-time">Bạn chưa đăng bài thảo luận nào.</li>`
                : myPosts
                    .map(
                      (p) => `
                  <li>
                    <a href="post-detail.html?id=${encodeURIComponent(p.id)}" style="font-weight:700;">${StudyHub.escapeHTML(p.title)}</a>
                    <div class="post-time">${StudyHub.scopeLabel(p.scope)} • ${StudyHub.statusLabel(p.status)}</div>
                  </li>
                `
                    )
                    .join("")
            }
          </ul>
        </section>

        <section class="card">
          <h2 class="card-title">🔖 Nội dung đã lưu (${savedResources.length + savedPosts.length})</h2>
          <ul class="compact-list">
            ${savedResources
              .map(
                (r) =>
                  `<li>📚 <a href="resources.html?open=${encodeURIComponent(r.id)}" style="font-weight:700;">${StudyHub.escapeHTML(r.title)}</a> (${StudyHub.escapeHTML(r.type)})</li>`
              )
              .join("")}
            ${savedPosts
              .map(
                (p) =>
                  `<li>💬 <a href="post-detail.html?id=${encodeURIComponent(p.id)}" style="font-weight:700;">${StudyHub.escapeHTML(p.title)}</a></li>`
              )
              .join("")}
            ${savedResources.length + savedPosts.length === 0 ? `<li class="post-time">Chưa có nội dung nào được lưu.</li>` : ""}
          </ul>
        </section>
      </div>
    `;

    // Form cập nhật thông tin cá nhân
    document.getElementById("profileForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const allUsers = StudyHub.getUsers();
      const me = allUsers.find((u) => u.id === user.id);
      if (!me) return;
      me.fullName = document.getElementById("profFullName").value.trim();
      me.email = document.getElementById("profEmail").value.trim();
      me.major = document.getElementById("profMajor").value.trim();
      me.bio = document.getElementById("profBio").value.trim();
      StudyHub.saveUsers(allUsers);
      StudyHub.setCurrentUser(me);
      StudyHub.showToast("Đã cập nhật thông tin cá nhân!", "success");
      StudyHub.renderSharedHeader("profile");
      renderProfilePage();
    });

    // Form nhắn tin bạn bè
    const chatForm = document.getElementById("friendChatForm");
    if (chatForm) {
      chatForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!activeChatFriendId) return;
        const msgs = StudyHub.getMessages();
        msgs.push({
          id: "m_" + Date.now(),
          fromId: user.id,
          toId: activeChatFriendId,
          text: document.getElementById("friendChatInput").value.trim(),
          createdAt: new Date().toISOString()
        });
        StudyHub.saveMessages(msgs);
        renderProfilePage();
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    StudyHub.renderSharedHeader("profile");
    renderProfilePage();

    document.getElementById("profileContainer").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;
      const targetId = btn.dataset.id;

      if (action === "select-chat") {
        activeChatFriendId = targetId;
        renderProfilePage();
        return;
      }

      const currUser = StudyHub.getCurrentUser();
      if (!currUser) return;
      const users = StudyHub.getUsers();
      const me = users.find((u) => u.id === currUser.id);
      const target = users.find((u) => u.id === targetId);
      if (!me || !target) return;

      if (action === "add-friend") {
        me.friendRequestsSent = me.friendRequestsSent || [];
        target.friendRequests = target.friendRequests || [];
        if (!me.friendRequestsSent.includes(targetId)) me.friendRequestsSent.push(targetId);
        if (!target.friendRequests.includes(me.id)) target.friendRequests.push(me.id);
        StudyHub.saveUsers(users);
        StudyHub.showToast(`Đã gửi lời mời kết bạn tới ${target.fullName}.`, "success");
      } else if (action === "accept-friend") {
        me.friendRequests = (me.friendRequests || []).filter((id) => id !== targetId);
        target.friendRequestsSent = (target.friendRequestsSent || []).filter((id) => id !== me.id);
        me.friends = me.friends || [];
        target.friends = target.friends || [];
        if (!me.friends.includes(targetId)) me.friends.push(targetId);
        if (!target.friends.includes(me.id)) target.friends.push(me.id);
        StudyHub.saveUsers(users);
        StudyHub.showToast(`Bạn và ${target.fullName} đã trở thành bạn bè!`, "success");
      } else if (action === "reject-friend") {
        me.friendRequests = (me.friendRequests || []).filter((id) => id !== targetId);
        target.friendRequestsSent = (target.friendRequestsSent || []).filter((id) => id !== me.id);
        StudyHub.saveUsers(users);
      } else if (action === "unfriend") {
        me.friends = (me.friends || []).filter((id) => id !== targetId);
        target.friends = (target.friends || []).filter((id) => id !== me.id);
        if (activeChatFriendId === targetId) activeChatFriendId = null;
        StudyHub.saveUsers(users);
        StudyHub.showToast("Đã hủy kết bạn.");
      }

      StudyHub.renderSharedHeader("profile");
      renderProfilePage();
    });
  });
})();
