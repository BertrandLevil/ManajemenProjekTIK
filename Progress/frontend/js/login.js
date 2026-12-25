export function frontLogin() {
  const app = document.getElementById("app");

  if (!app) return;

  if (!document.getElementById("login-form")) {
    app.innerHTML = `
            <main class="auth-page">
                    <button
                        type="button"
                        class="theme-toggle"
                        id="theme-toggle"
                        aria-label="Ganti tema"
                        title="Ganti tema"
                    >
                        <span class="theme-icon"></span>
                    </button>

                <section class="auth-card">
                    <a class="brand auth-brand" href="home.html">
                        <svg
                            class="auth-brand-logo"
                            viewBox="0 0 128 36"
                            role="img"
                            aria-label="ComicID"
                            xmlns="http://www.w3.org/2000/svg"
                        >
                            <rect x="0" y="2" width="32" height="32" rx="10" fill="#8b5cf6"/>
                            <text x="16" y="26" text-anchor="middle" fill="#fff" font-family="Arial, sans-serif" font-size="23" font-weight="700">C</text>
                            <text x="40" y="25" fill="var(--text)" font-family="Arial, sans-serif" font-size="19" font-weight="800" letter-spacing="-0.7">Comic<tspan fill="var(--accent)">ID</tspan></text>
                        </svg>
                    </a>

                    <h1>Masuk ke akunmu</h1>
                    <p class="auth-description">
                        Masuk dan lanjutkan membaca komik favoritmu.
                    </p>

                    <form id="login-form" class="auth-form" novalidate>
                        <label for="login-email">Email atau Username</label>
                        <input
                            id="login-email"
                            name="email"
                            type="text"
                            placeholder="Masukkan Email atau Username"
                            autocomplete="username"
                            required
                        >

                        <label for="login-password">Password</label>
                        <div class="password-wrapper">
                          <input
                              id="login-password"
                              name="password"
                              type="password"
                              placeholder="Masukkan password Anda"
                              autocomplete="current-password"
                              required
                          >
                          <button type="button" class="toggle-password" data-target="login-password">
                              <svg class="eye-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                  <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0z"/>
                                  <circle cx="12" cy="12" r="3"/>
                              </svg>
                          </button>
                      </div>

                        <p
                            id="login-message"
                            class="auth-message"
                            role="alert"
                            hidden
                        ></p>

                        <button
                            type="submit"
                            class="signup-button auth-submit"
                        >
                            Masuk
                        </button>
                    </form>

                    <p class="auth-switch">
                        Belum punya akun?
                        <a href="register.html">Daftar</a>
                    </p>
                </section>
            </main>
        `;
  }

  const form = document.getElementById("login-form");
  const message = document.getElementById("login-message");

  if (!form || form.dataset.attached === "true") return;
  form.dataset.attached = "true";

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("login-email").value.trim();

    const password = document.getElementById("login-password").value;
    const submitBtn = form.querySelector("button[type='submit']");

    function showMessage(text, isError = true) {
      message.textContent = text;
      message.hidden = false;
      message.style.color = isError
        ? "var(--color-danger, #ef4444)"
        : "var(--color-success, #22c55e)";
    }

    message.hidden = true;

    if (email === "" && password === "") {
      showMessage("Form login wajib diisi.");
      return;
    }

    if (!email) {
      showMessage("Email atau username wajib diisi.");
      return;
    }

    if (email.includes("@")) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showMessage("Format email tidak valid.");
        return;
      }
    } else if (email.length < 3) {
      showMessage("Username minimal 3 karakter.");
      return;
    }

    if (!password) {
      showMessage("Password wajib diisi.");
      return;
    }

    if (password.length < 8) {
      showMessage("Password minimal 8 karakter.");
      return;
    }

    try {
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Memverifikasi...";
      }

      const apiBase = window.location.port === "8080" ? "" : "http://localhost:8080";
      const response = await fetch(`${apiBase}/api/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      let result = {};
      try {
        result = await response.json();
      } catch (e) {
        // response was not valid JSON
      }

      if (!response.ok || !result.success) {
        if (result.account_suspended) {
          const reasonLine = result.reason
            ? ` Alasan: ${result.reason}.`
            : "";
          showMessage(
            `Akun Anda sedang dinonaktifkan sementara oleh Admin.${reasonLine} Silakan hubungi admin jika ini adalah kekeliruan.`
          );
          return;
        }
        showMessage(result.message || "Gagal masuk ke akun.");
        return;
      }

      if (result.id) {
        localStorage.setItem("comicid_user_id", String(result.id));
      }
      localStorage.setItem("comicid_logged_in_email", result.email);
      localStorage.setItem("comicid_logged_in", "true");

      const savedRole = localStorage.getItem(`comicid_role_${result.email}`);

      const effectiveRole =
        result.role === "Admin" ? "Admin" : savedRole || result.role;

      localStorage.setItem("comicid_logged_in_role", effectiveRole);
      localStorage.setItem(`comicid_username_${result.email}`, result.username);

      showMessage("Login berhasil! Mengalihkan ke beranda...", false);

      setTimeout(() => {
        window.location.href = "home.html";
      }, 800);
    } catch (error) {
      showMessage(
        "Gagal terhubung ke server backend ComicID. Pastikan backend Java sudah berjalan.",
      );
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Masuk";
      }
    }
  });

  const toggleButtonsLogin = form.querySelectorAll(".toggle-password");

  const eyeOpenSvg = `<svg class="eye-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0z"/><circle cx="12" cy="12" r="3"/></svg>`;
  const eyeOffSvg = `<svg class="eye-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.52 13.52 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/></svg>`;

  toggleButtonsLogin.forEach((button) => {
    button.addEventListener("click", () => {
      const targetId = button.getAttribute("data-target");
      const passwordInput = document.getElementById(targetId);

      if (!passwordInput) return;

      if (passwordInput.type === "password") {
        passwordInput.type = "text";
        button.innerHTML = eyeOffSvg;
        button.setAttribute("aria-label", "Sembunyikan password");
      } else {
        passwordInput.type = "password";
        button.innerHTML = eyeOpenSvg;
        button.setAttribute("aria-label", "Tampilkan password");
      }
    });
  });
}
