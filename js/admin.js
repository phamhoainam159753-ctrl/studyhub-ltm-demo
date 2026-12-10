/**
 * admin.js - Trang Kiểm duyệt Nội dung, Xử lý Report & Thống kê Cộng đồng (admin.html)
 * Phụ trách: Thành viên B (Nam) - Phần D
 */

(function () {
  "use strict";

  function renderAdminDashboard() {
    const user = StudyHub.getCurrentUser();
    const container = document.getElementById("adminContainer");

    // Chặn truy cập trái phép nếu không phải Người kiểm duyệt (role === 'mod')
    if (!StudyHub.isModerator(user)) {
      container.innerHTML = `
        <div class="card empty-state">
          <h2>⛔ Không có quyền truy cập</h2>
          <p>Trang này chỉ dành riêng cho tác nhân <strong>Người kiểm duyệt (role: mod)</strong>.</p>
          <div class="action-group" style="justify-content:center;margin-top:12px;">
            <a href="auth.html?mode=login" class="btn btn-primary">Đăng nhập tài khoản Kiểm duyệt</a>
            <a href="index.html" class="btn btn-outline">Quay lại Trang chủ</a>
          </div>
        </div>
      `;
      return;
    }

    const posts = StudyHub.getPosts();
    const resources = StudyHub.getResources();
    const reports = StudyHub.getReports();
    const logs = StudyHub.getModLogs();

    const queuePosts = posts.filter((p) => p.status !== "approved");
    const queueRes = resources.filter((r) => r.status !== "approved");
    const pendingReports = reports.filter((rp) => rp.status === "pending");
    const priorityMap = { high: "🔴 Cao", medium: "🟠 Trung bình", low: "🟢 Thấp" };

    // Thống kê chủ đề được quan tâm
    const topicStats = StudyHub.TOPICS.map((topic) => {
      const tPosts = posts.filter((p) => p.topic === topic);
      const tRes = resources.filter((r) => r.topic === topic);
      const interactions =
        tPosts.reduce((s, p) => s + p.likes.length + p.comments.length, 0) +
        tRes.reduce((s, r) => s + (r.helpfulBy || []).length + (r.savedBy || []).length, 0);
      return { topic, count: tPosts.length + tRes.length, interactions };
    }).sort((a, b) => b.interactions - a.interactions);

    container.innerHTML = `
      <!-- 4 Thẻ thống kê tổng quan -->
      <div class="stats-cards">
        <div class="stat-box"><div class="stat-number">${queuePosts.length + queueRes.length}</div><div class="stat-label">Hàng chờ kiểm duyệt</div></div>
        <div class="stat-box"><div class="stat-number">${pendingReports.length}</div><div class="stat-label">Báo cáo chưa xử lý</div></div>
        <div class="stat-box"><div class="stat-number">${posts.filter((p) => p.status === "approved").length}</div><div class="stat-label">Bài viết đã duyệt</div></div>
        <div class="stat-box"><div class="stat-number">${logs.length}</div><div class="stat-label">Lượt xử lý kiểm duyệt</div></div>
      </div>

      <!-- 1. Hàng chờ kiểm duyệt nội dung -->
      <section class="card" style="margin-bottom:18px;">
        <h2 class="card-title">🛂 Hàng chờ kiểm duyệt nội dung (${queuePosts.length + queueRes.length})</h2>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Loại</th>
                <th>Tiêu đề & Nội dung</th>
                <th>Tác giả</th>
                <th>Trạng thái</th>
                <th>Thao tác (Approve / Request Changes / Remove)</th>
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
                  const author = StudyHub.findUser(p.authorId);
                  return `
                    <tr>
                      <td>💬 Bài viết</td>
                      <td>
                        <a href="post-detail.html?id=${encodeURIComponent(p.id)}" style="font-weight:700;">${StudyHub.escapeHTML(p.title)}</a>
                        <div class="post-time">${StudyHub.escapeHTML(p.content.slice(0, 105))}...</div>
                      </td>
                      <td>${StudyHub.escapeHTML(author.fullName)}</td>
                      <td><span class="badge badge-${p.status}">${StudyHub.statusLabel(p.status)}</span></td>
                      <td>
                        <div class="action-group">
                          <button type="button" class="btn btn-success btn-xs" data-action="approve-post" data-id="${p.id}">✔ Approve</button>
                          <button type="button" class="btn btn-warning btn-xs" data-action="request-edit-post" data-id="${p.id}">✎ Request Changes</button>
                          <button type="button" class="btn btn-danger btn-xs" data-action="remove-post" data-id="${p.id}">✖ Remove</button>
                        </div>
                      </td>
                    </tr>
                  `;
                })
                .join("")}
              ${queueRes
                .map((r) => {
                  const author = StudyHub.findUser(r.authorId);
                  return `
                    <tr>
                      <td>📚 Tài liệu</td>
                      <td>
                        <strong>${StudyHub.escapeHTML(r.title)}</strong>
                        <div class="post-time">${StudyHub.escapeHTML(r.description)}</div>
                      </td>
                      <td>${StudyHub.escapeHTML(author.fullName)}</td>
                      <td><span class="badge badge-${r.status}">${StudyHub.statusLabel(r.status)}</span></td>
                      <td>
                        <div class="action-group">
                          <button type="button" class="btn btn-success btn-xs" data-action="approve-res" data-id="${r.id}">✔ Approve</button>
                          <button type="button" class="btn btn-danger btn-xs" data-action="remove-res" data-id="${r.id}">✖ Remove</button>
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

      <!-- 2. Tiếp nhận & Xử lý báo cáo vi phạm (Report) -->
      <section class="card" style="margin-bottom:18px;">
        <h2 class="card-title">🚩 Tiếp nhận & Xử lý báo cáo (${reports.length})</h2>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Ưu tiên</th>
                <th>Nội dung bị báo cáo</th>
                <th>Lý do & Ghi chú</th>
                <th>Trạng thái</th>
                <th>Quyết định xử lý</th>
              </tr>
            </thead>
            <tbody>
              ${
                reports.length === 0
                  ? `<tr><td colspan="5" style="text-align:center;color:var(--text-muted);">Chưa có báo cáo vi phạm nào.</td></tr>`
                  : reports
                      .map((rp) => {
                        const target =
                          rp.targetType === "post"
                            ? posts.find((p) => p.id === rp.targetId)
                            : resources.find((r) => r.id === rp.targetId);
                        const reporter = StudyHub.findUser(rp.reporterId);
                        return `
                          <tr>
                            <td class="priority-${rp.priority}">${priorityMap[rp.priority] || rp.priority}</td>
                            <td>
                              <strong>${target ? StudyHub.escapeHTML(target.title) : "(Nội dung đã gỡ)"}</strong>
                              <div class="post-time">Người báo cáo: ${StudyHub.escapeHTML(reporter.fullName)}</div>
                            </td>
                            <td>
                              <strong>${StudyHub.escapeHTML(rp.reason)}</strong>
                              <div class="post-time">${StudyHub.escapeHTML(rp.note || "")}</div>
                            </td>
                            <td>${rp.status === "pending" ? "⏳ Chờ xử lý" : rp.status === "resolved" ? "✅ Đã xử lý" : "➖ Đã bỏ qua"}</td>
                            <td>
                              ${
                                rp.status === "pending"
                                  ? `
                                <div class="action-group">
                                  <button type="button" class="btn btn-outline btn-xs" data-action="report-dismiss" data-id="${rp.id}">Giữ lại</button>
                                  <button type="button" class="btn btn-warning btn-xs" data-action="report-need-edit" data-id="${rp.id}">Yêu cầu sửa</button>
                                  <button type="button" class="btn btn-danger btn-xs" data-action="report-remove" data-id="${rp.id}">Gỡ nội dung</button>
                                </div>
                              `
                                  : `<span class="post-time">${StudyHub.escapeHTML(rp.resolutionNote || "Hoàn tất")}</span>`
                              }
                            </td>
                          </tr>
                        `;
                      })
                      .join("")
              }
            </tbody>
          </table>
        </div>
      </section>

      <!-- 3. Thống kê chủ đề quan tâm & Nhật ký kiểm duyệt -->
      <div class="grid-2">
        <section class="card">
          <h2 class="card-title">📊 Thống kê chủ đề được quan tâm</h2>
          <div class="table-responsive">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Chủ đề</th>
                  <th>Số bài & tài liệu</th>
                  <th>Điểm tương tác</th>
                </tr>
              </thead>
              <tbody>
                ${topicStats
                  .map(
                    (s) => `
                  <tr>
                    <td><strong>${StudyHub.escapeHTML(s.topic)}</strong></td>
                    <td>${s.count}</td>
                    <td><strong>${s.interactions}</strong></td>
                  </tr>
                `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </section>

        <section class="card">
          <h2 class="card-title">📋 Nhật ký hoạt động kiểm duyệt</h2>
          <ul class="compact-list">
            ${[...logs]
              .reverse()
              .slice(0, 8)
              .map((log) => {
                const mod = StudyHub.findUser(log.modId);
                return `<li><strong>${StudyHub.escapeHTML(mod.fullName)}</strong> — ${StudyHub.escapeHTML(log.action)}: <em>${StudyHub.escapeHTML(log.targetTitle)}</em> <span class="post-time">(${StudyHub.formatDate(log.createdAt)})</span></li>`;
              })
              .join("")}
          </ul>
        </section>
      </div>
    `;
  }

  document.addEventListener("DOMContentLoaded", () => {
    StudyHub.renderSharedHeader("admin");
    renderAdminDashboard();

    document.getElementById("adminContainer").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const user = StudyHub.getCurrentUser();
      if (!StudyHub.isModerator(user)) return;

      const action = btn.dataset.action;
      const id = btn.dataset.id;
      const posts = StudyHub.getPosts();
      const resources = StudyHub.getResources();
      const reports = StudyHub.getReports();
      const logs = StudyHub.getModLogs();

      if (action === "approve-post") {
        const p = posts.find((x) => x.id === id);
        if (p) {
          p.status = "approved";
          p.modNote = "";
          logs.push({ id: "l_" + Date.now(), modId: user.id, action: "Duyệt bài viết", targetTitle: p.title, createdAt: new Date().toISOString() });
          StudyHub.showToast("Đã duyệt bài viết!", "success");
        }
      } else if (action === "request-edit-post") {
        const p = posts.find((x) => x.id === id);
        if (p) {
          const reason = prompt("Nhập lý do yêu cầu tác giả chỉnh sửa:", "Vui lòng bổ sung giải thích chi tiết hơn.");
          if (reason === null) return;
          p.status = "needs_edit";
          p.modNote = reason;
          logs.push({ id: "l_" + Date.now(), modId: user.id, action: "Yêu cầu sửa bài", targetTitle: p.title, createdAt: new Date().toISOString() });
          StudyHub.showToast("Đã gửi yêu cầu chỉnh sửa tới tác giả.");
        }
      } else if (action === "remove-post") {
        const p = posts.find((x) => x.id === id);
        StudyHub.savePosts(posts.filter((x) => x.id !== id));
        logs.push({ id: "l_" + Date.now(), modId: user.id, action: "Loại bỏ bài viết", targetTitle: p ? p.title : id, createdAt: new Date().toISOString() });
        StudyHub.saveModLogs(logs);
        StudyHub.showToast("Đã loại bỏ bài viết.");
        StudyHub.renderSharedHeader("admin");
        renderAdminDashboard();
        return;
      } else if (action === "approve-res") {
        const r = resources.find((x) => x.id === id);
        if (r) {
          r.status = "approved";
          logs.push({ id: "l_" + Date.now(), modId: user.id, action: "Duyệt tài liệu", targetTitle: r.title, createdAt: new Date().toISOString() });
          StudyHub.showToast("Đã duyệt tài liệu!", "success");
        }
      } else if (action === "remove-res") {
        const r = resources.find((x) => x.id === id);
        StudyHub.saveResources(resources.filter((x) => x.id !== id));
        logs.push({ id: "l_" + Date.now(), modId: user.id, action: "Loại bỏ tài liệu", targetTitle: r ? r.title : id, createdAt: new Date().toISOString() });
        StudyHub.saveModLogs(logs);
        StudyHub.showToast("Đã loại bỏ tài liệu.");
        StudyHub.renderSharedHeader("admin");
        renderAdminDashboard();
        return;
      } else if (action === "report-dismiss") {
        const rp = reports.find((x) => x.id === id);
        if (rp) {
          rp.status = "dismissed";
          rp.resolutionNote = "Nội dung hợp lệ, giữ nguyên.";
        }
      } else if (action === "report-need-edit") {
        const rp = reports.find((x) => x.id === id);
        if (rp) {
          const target = rp.targetType === "post" ? posts.find((p) => p.id === rp.targetId) : resources.find((r) => r.id === rp.targetId);
          if (target) {
            target.status = "needs_edit";
            target.modNote = "Kiểm duyệt viên yêu cầu chỉnh sửa theo báo cáo: " + rp.reason;
          }
          rp.status = "resolved";
          rp.resolutionNote = "Đã yêu cầu tác giả chỉnh sửa.";
          logs.push({ id: "l_" + Date.now(), modId: user.id, action: "Xử lý báo cáo (yêu cầu sửa)", targetTitle: target ? target.title : rp.targetId, createdAt: new Date().toISOString() });
        }
      } else if (action === "report-remove") {
        const rp = reports.find((x) => x.id === id);
        if (rp) {
          if (rp.targetType === "post") StudyHub.savePosts(posts.filter((p) => p.id !== rp.targetId));
          else StudyHub.saveResources(resources.filter((r) => r.id !== rp.targetId));
          rp.status = "resolved";
          rp.resolutionNote = "Đã gỡ nội dung vi phạm.";
          logs.push({ id: "l_" + Date.now(), modId: user.id, action: "Gỡ nội dung vi phạm", targetTitle: rp.reason, createdAt: new Date().toISOString() });
          StudyHub.saveReports(reports);
          StudyHub.saveModLogs(logs);
          StudyHub.showToast("Đã gỡ nội dung vi phạm.");
          StudyHub.renderSharedHeader("admin");
          renderAdminDashboard();
          return;
        }
      }

      StudyHub.savePosts(posts);
      StudyHub.saveResources(resources);
      StudyHub.saveReports(reports);
      StudyHub.saveModLogs(logs);
      StudyHub.renderSharedHeader("admin");
      renderAdminDashboard();
    });
  });
})();
