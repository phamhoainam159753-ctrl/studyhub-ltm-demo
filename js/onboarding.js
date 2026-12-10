/**
 * onboarding.js - Quy trình 5 bước thiết lập định hướng học tập kiểu Coursera (có thể chọn hoặc Skip)
 */

(function () {
  "use strict";

  const GOALS = [
    { id: "Bắt đầu học lập trình web", icon: "🚀", label: "Bắt đầu học lập trình web" },
    { id: "Nâng cao kỹ năng làm đồ án", icon: "🔀", label: "Nâng cao kỹ năng làm đồ án" },
    { id: "Ôn tập thi & vấn đáp cuối kỳ", icon: "📈", label: "Ôn tập thi & vấn đáp cuối kỳ" },
    { id: "Khám phá chủ đề mở rộng", icon: "🔭", label: "Khám phá chủ đề mở rộng" }
  ];

  const ROLES = [
    { name: "Frontend Developer", icon: "💻", color: "#0056d2" },
    { name: "Backend / Mạng máy tính", icon: "⚙️", color: "#0f766e" },
    { name: "UI / UX Designer", icon: "🎨", color: "#7c3aed" },
    { name: "Fullstack Web", icon: "🌐", color: "#f59e0b" },
    { name: "Database & LocalStorage", icon: "🗄️", color: "#1d4ed8" },
    { name: "QA / Kiểm thử giao diện", icon: "🛡️", color: "#0f172a" },
    { name: "Mobile Web Responsive", icon: "📱", color: "#0284c7" },
    { name: "JavaScript & DOM", icon: "⚡", color: "#eab308" },
    { name: "Phân tích hệ thống", icon: "📊", color: "#4f46e5" }
  ];

  const SKILLS = [
    "HTML5 & Semantic",
    "CSS Flexbox & Grid",
    "Responsive Design",
    "JavaScript & DOM",
    "Xử lý Form & Validate",
    "LocalStorage & JSON",
    "Git & GitHub",
    "Kỹ năng Vấn đáp",
    "Chưa xác định"
  ];

  const TITLES = [
    "Sinh viên năm 1 - 2",
    "Sinh viên năm 3 - 4",
    "Sinh viên đang làm Đồ án cuối kỳ",
    "Thực tập sinh Web",
    "Người tự học lập trình"
  ];

  const EDUCATIONS = [
    "Học sinh THPT",
    "Trung cấp / Cao đẳng",
    "Đại học (Năm 1 - Năm 2)",
    "Đại học (Năm 3 - Năm 4)",
    "Đã tốt nghiệp Cử nhân",
    "Sau đại học (Thạc sĩ / Tiến sĩ)"
  ];

  const user = StudyHub.getCurrentUser();
  if (!user) {
    window.location.href = "auth.html?mode=login";
    return;
  }

  const existing = user.onboardingProfile || {};
  const state = {
    step: 1,
    roleFilter: "",
    skillFilter: "",
    titleQuery: existing.currentTitle || "",
    data: {
      goal: existing.goal || "",
      roles: Array.isArray(existing.roles) ? [...existing.roles] : [],
      skills: Array.isArray(existing.skills) ? [...existing.skills] : [],
      currentTitle: existing.currentTitle || "",
      educationLevel: existing.educationLevel || ""
    }
  };

  function saveOnboardingAndExit(skippedAll = false) {
    const users = StudyHub.getUsers();
    const me = users.find((u) => u.id === user.id);
    if (me) {
      const hasAnyData =
        state.data.goal ||
        state.data.roles.length > 0 ||
        state.data.skills.length > 0 ||
        state.data.currentTitle ||
        state.data.educationLevel;

      if (!skippedAll || hasAnyData) {
        me.onboardingProfile = hasAnyData ? state.data : null;
      }
      me.onboardingCompleted = true;
      StudyHub.saveUsers(users);
      StudyHub.setCurrentUser(me);
    }
    window.location.href = StudyHub.isModerator(user) ? "admin.html" : "index.html";
  }

  function renderStep() {
    const main = document.getElementById("onboardingMain");
    const btnBack = document.getElementById("btnObBack");
    const btnNext = document.getElementById("btnObNext");
    const btnStepSkip = document.getElementById("btnObStepSkip");

    btnBack.classList.toggle("hidden", state.step === 1);
    btnNext.textContent = state.step === 5 ? "Hoàn tất (Finish)" : "Tiếp theo →";
    btnStepSkip.classList.toggle("hidden", state.step === 5);

    if (state.step === 1) {
      main.innerHTML = `
        <h1 class="ob-title">Xin chào ${StudyHub.escapeHTML(user.fullName)}!</h1>
        <p class="ob-subtitle">Hãy chia sẻ một chút về bạn để StudyHub gợi ý chủ đề & tài liệu phù hợp (hoặc bấm Bỏ qua). Trước hết, mục tiêu của bạn là gì?</p>
        <div class="ob-goals-grid">
          ${GOALS.map(
            (g) => `
            <button type="button" class="ob-goal-card ${state.data.goal === g.id ? "selected" : ""}" data-goal="${StudyHub.escapeHTML(g.id)}">
              <div class="ob-goal-art">${g.icon}</div>
              <div class="ob-goal-text">${StudyHub.escapeHTML(g.label)}</div>
            </button>
          `
          ).join("")}
        </div>
      `;
      main.querySelectorAll("[data-goal]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.data.goal = state.data.goal === btn.dataset.goal ? "" : btn.dataset.goal;
          renderStep();
        });
      });
    } else if (state.step === 2) {
      const filtered = ROLES.filter((r) => r.name.toLowerCase().includes(state.roleFilter.toLowerCase()));
      main.innerHTML = `
        <div class="ob-step-label">Bước 2 / 5</div>
        <h1 class="ob-title">Bạn quan tâm đến vai trò / hướng học nào?</h1>
        <p class="ob-subtitle">Có thể chọn nhiều hướng học hoặc bỏ qua bước này.</p>
        <div class="ob-search-box">
          <span>🔍</span>
          <input type="text" id="obRoleSearch" placeholder="Tìm vai trò..." value="${StudyHub.escapeHTML(state.roleFilter)}" />
        </div>
        <div class="ob-roles-grid">
          ${filtered
            .map((r) => {
              const selected = state.data.roles.includes(r.name);
              return `
                <button type="button" class="ob-role-card ${selected ? "selected" : ""}" data-role="${StudyHub.escapeHTML(r.name)}">
                  <div class="ob-role-left">
                    <span class="ob-role-icon" style="background:${r.color};">${r.icon}</span>
                    <span class="ob-role-name">${StudyHub.escapeHTML(r.name)}</span>
                  </div>
                  <span>${selected ? "✓" : "+"}</span>
                </button>
              `;
            })
            .join("")}
        </div>
      `;
      document.getElementById("obRoleSearch").addEventListener("input", (e) => {
        state.roleFilter = e.target.value;
        renderStep();
        const inp = document.getElementById("obRoleSearch");
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      });
      main.querySelectorAll("[data-role]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const val = btn.dataset.role;
          const idx = state.data.roles.indexOf(val);
          if (idx >= 0) state.data.roles.splice(idx, 1);
          else state.data.roles.push(val);
          renderStep();
        });
      });
    } else if (state.step === 3) {
      const filtered = SKILLS.filter((s) => s.toLowerCase().includes(state.skillFilter.toLowerCase()));
      main.innerHTML = `
        <div class="ob-step-label">Bước 3 / 5</div>
        <h1 class="ob-title">Chọn các kỹ năng bạn muốn phát triển</h1>
        <p class="ob-subtitle">Các kỹ năng gợi ý dựa trên học phần Web & Lập trình mạng.</p>
        <div class="ob-search-box">
          <span>🔍</span>
          <input type="text" id="obSkillSearch" placeholder="Tìm kỹ năng..." value="${StudyHub.escapeHTML(state.skillFilter)}" />
        </div>
        <div class="ob-skills-grid">
          ${filtered
            .map((s) => {
              const selected = state.data.skills.includes(s);
              return `
                <button type="button" class="ob-skill-chip ${selected ? "selected" : ""}" data-skill="${StudyHub.escapeHTML(s)}">
                  <span>${StudyHub.escapeHTML(s)}</span>
                  <span>${selected ? "✓" : "+"}</span>
                </button>
              `;
            })
            .join("")}
        </div>
      `;
      document.getElementById("obSkillSearch").addEventListener("input", (e) => {
        state.skillFilter = e.target.value;
        renderStep();
        const inp = document.getElementById("obSkillSearch");
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      });
      main.querySelectorAll("[data-skill]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const val = btn.dataset.skill;
          const idx = state.data.skills.indexOf(val);
          if (idx >= 0) state.data.skills.splice(idx, 1);
          else state.data.skills.push(val);
          renderStep();
        });
      });
    } else if (state.step === 4) {
      main.innerHTML = `
        <div class="ob-step-label">Bước 4 / 5</div>
        <h1 class="ob-title">Vị trí / Trạng thái học tập hiện tại của bạn?</h1>
        <p class="ob-subtitle">Nhập tự do hoặc chọn nhanh bên dưới (có thể để trống).</p>
        <div class="ob-search-box">
          <span>🔍</span>
          <input type="text" id="obTitleInput" placeholder="VD: Sinh viên năm 3, Thực tập sinh..." value="${StudyHub.escapeHTML(state.data.currentTitle)}" />
        </div>
        <div class="ob-skills-grid">
          ${TITLES.map(
            (t) => `
            <button type="button" class="ob-skill-chip ${state.data.currentTitle === t ? "selected" : ""}" data-title="${StudyHub.escapeHTML(t)}">
              <span>${StudyHub.escapeHTML(t)}</span>
            </button>
          `
          ).join("")}
        </div>
      `;
      document.getElementById("obTitleInput").addEventListener("input", (e) => {
        state.data.currentTitle = e.target.value.trim();
      });
      main.querySelectorAll("[data-title]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.data.currentTitle = state.data.currentTitle === btn.dataset.title ? "" : btn.dataset.title;
          renderStep();
        });
      });
    } else if (state.step === 5) {
      main.innerHTML = `
        <div class="ob-step-label">Bước 5 / 5</div>
        <h1 class="ob-title">Trình độ học vấn hiện tại của bạn là gì?</h1>
        <p class="ob-subtitle">Chọn một mức phù hợp nhất hoặc bấm Hoàn tất để bỏ qua.</p>
        <div class="ob-edu-list">
          ${EDUCATIONS.map(
            (ed) => `
            <button type="button" class="ob-edu-pill ${state.data.educationLevel === ed ? "selected" : ""}" data-edu="${StudyHub.escapeHTML(ed)}">
              ${StudyHub.escapeHTML(ed)}
            </button>
          `
          ).join("")}
        </div>
      `;
      main.querySelectorAll("[data-edu]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.data.educationLevel = state.data.educationLevel === btn.dataset.edu ? "" : btn.dataset.edu;
          renderStep();
        });
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("btnSkipOnboarding").addEventListener("click", () => saveOnboardingAndExit(true));

    document.getElementById("btnObBack").addEventListener("click", () => {
      if (state.step > 1) {
        state.step--;
        renderStep();
      }
    });

    document.getElementById("btnObStepSkip").addEventListener("click", () => {
      if (state.step < 5) {
        state.step++;
        renderStep();
      } else {
        saveOnboardingAndExit(true);
      }
    });

    document.getElementById("btnObNext").addEventListener("click", () => {
      if (state.step < 5) {
        state.step++;
        renderStep();
      } else {
        saveOnboardingAndExit(false);
      }
    });

    renderStep();
  });
})();
