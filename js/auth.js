/**
 * auth.js - Xử lý Đăng ký, Đăng nhập và Phân quyền điều hướng theo 3 tác nhân
 * Phụ trách: Thành viên A (Mạnh) - Phần B
 */

const Auth = {
  login(username, password) {
    const users = StudyHub.getUsers();
    const user = users.find(
      (u) => u.username.toLowerCase() === username.trim().toLowerCase() && u.password === password
    );
    if (!user) {
      return { ok: false, message: "Tên đăng nhập hoặc mật khẩu không đúng." };
    }
    StudyHub.setCurrentUser(user);
    return { ok: true, user };
  },

  quickLogin(username) {
    const users = StudyHub.getUsers();
    const user = users.find((u) => u.username === username);
    if (!user) return { ok: false, message: "Không tìm thấy tài khoản mẫu." };
    StudyHub.setCurrentUser(user);
    return { ok: true, user };
  },

  register({ fullName, username, email, major, password }) {
    const users = StudyHub.getUsers();
    const cleanUser = username.trim().toLowerCase();

    if (cleanUser.length < 3) {
      return { ok: false, message: "Tên đăng nhập phải có ít nhất 3 ký tự." };
    }
    if (users.some((u) => u.username.toLowerCase() === cleanUser)) {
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
      role: "user", // Tài khoản mới luôn là Người đăng bài
      friends: [],
      friendRequests: [],
      friendRequestsSent: [],
      savedPosts: [],
      sharedNotifications: [],
      onboardingCompleted: false,
      onboardingProfile: null
    };

    users.push(newUser);
    StudyHub.saveUsers(users);
    StudyHub.setCurrentUser(newUser);
    return { ok: true, user: newUser };
  }
};

document.addEventListener("DOMContentLoaded", () => {
  StudyHub.renderSharedHeader("auth");

  const tabBtnLogin = document.getElementById("tabBtnLogin");
  const tabBtnRegister = document.getElementById("tabBtnRegister");
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");
  const loginError = document.getElementById("loginError");
  const registerError = document.getElementById("registerError");

  function switchTab(mode) {
    const isLogin = mode !== "register";
    tabBtnLogin.classList.toggle("active", isLogin);
    tabBtnRegister.classList.toggle("active", !isLogin);
    loginForm.classList.toggle("hidden", !isLogin);
    registerForm.classList.toggle("hidden", isLogin);
    loginError.classList.add("hidden");
    registerError.classList.add("hidden");
  }

  const params = new URLSearchParams(window.location.search);
  switchTab(params.get("mode"));

  tabBtnLogin.addEventListener("click", () => switchTab("login"));
  tabBtnRegister.addEventListener("click", () => switchTab("register"));

  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const res = Auth.login(
      document.getElementById("loginUsername").value,
      document.getElementById("loginPassword").value
    );
    if (!res.ok) {
      loginError.textContent = res.message;
      loginError.classList.remove("hidden");
      return;
    }
    window.location.href = StudyHub.isModerator(res.user) ? "admin.html" : "index.html";
  });

  document.querySelectorAll(".quick-login-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const res = Auth.quickLogin(btn.dataset.user);
      if (res.ok) {
        window.location.href = StudyHub.isModerator(res.user) ? "admin.html" : "index.html";
      }
    });
  });

  registerForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const res = Auth.register({
      fullName: document.getElementById("regFullName").value,
      username: document.getElementById("regUsername").value,
      email: document.getElementById("regEmail").value,
      major: document.getElementById("regMajor").value,
      password: document.getElementById("regPassword").value
    });
    if (!res.ok) {
      registerError.textContent = res.message;
      registerError.classList.remove("hidden");
      return;
    }
    // Chuyển sang bước hỏi định hướng học tập giống Coursera (người dùng có thể chọn hoặc Skip)
    window.location.href = "onboarding.html";
  });
});
