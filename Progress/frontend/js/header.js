import { getTheme } from "./theme.js";

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function renderBrandLogo(gradientId, size = 32) {
    return `
        <svg width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect width="32" height="32" rx="9" fill="url(#${gradientId})"/>
            <path d="M 19.65 17.54 L 24.23 18.92 Q 23.76 20.85 22.77 22.14 Q 21.78 23.43 20.31 24.09 Q 18.84 24.75 16.57 24.75 Q 13.81 24.75 12.06 23.95 Q 10.31 23.15 9.04 21.13 Q 7.77 19.11 7.77 15.96 Q 7.77 11.76 10.01 9.51 Q 12.24 7.25 16.32 7.25 Q 19.52 7.25 21.35 8.54 Q 23.18 9.83 24.06 12.51 L 19.45 13.54 Q 19.21 12.76 18.94 12.41 Q 18.5 11.81 17.87 11.48 Q 17.23 11.16 16.45 11.16 Q 14.67 11.16 13.73 12.59 Q 13.01 13.65 13.01 15.93 Q 13.01 18.74 13.87 19.78 Q 14.72 20.83 16.27 20.83 Q 17.76 20.83 18.53 19.99 Q 19.3 19.14 19.65 17.54 Z" fill="#ffffff"/>
            <defs>
                <linearGradient id="${gradientId}" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                    <stop stop-color="#a78bfa"/>
                    <stop offset="1" stop-color="#6d28d9"/>
                </linearGradient>
            </defs>
        </svg>
    `;
}

const NAV_ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>',
    trending: '<path d="M12 2c.6 3.2-1.8 5-1.8 7.5 0 1.4 1 2.5 2.3 2.5 1.7 0 2.7-1.6 2.3-3.7 2.5 1.6 4.2 4.3 4.2 7.2a7 7 0 1 1-14 0c0-4.6 3.2-8.4 7-13.5Z"/>',
    latest: '<path d="M12 3v3"/><path d="M12 18v3"/><path d="m4.9 4.9 2.1 2.1"/><path d="m17 17 2.1 2.1"/><path d="M3 12h3"/><path d="M18 12h3"/><path d="m4.9 19.1 2.1-2.1"/><path d="m17 7 2.1-2.1"/>',
    upgrade: '<path d="m12 3 2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L4.8 8.2l5-.7L12 3Z"/>',
    comics: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>',
    analytics: '<path d="M3 3v18h18"/><path d="M7 16v-4"/><path d="M12 16V8"/><path d="M17 16v-6"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    submissions: '<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m9 14 2 2 4-4"/>',
    verifyComic: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    payment: '<rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>',
    categories: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7.5" cy="7.5" r="1.2"/>',
    premium: '<path d="M3 18h18"/><path d="m5 15-2-8 5 4 4-6 4 6 5-4-2 8H5Z"/>',
    bookmark: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"/>'
};

function renderNavLink(href, pageKey, currentPage, iconName, label) {
    const isActive = currentPage === pageKey;
    const iconPaths = NAV_ICONS[iconName] || "";
    return `
        <a
            class="nav-link ${isActive ? "active" : ""}"
            href="${href}"
            ${isActive ? 'aria-current="page"' : ""}
        >
            <svg class="nav-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                ${iconPaths}
            </svg>
            <span class="nav-label">${label}</span>
        </a>
    `;
}

export function header() {
    const isLoggedIn =
        localStorage.getItem("comicid_logged_in") === "true";

    const currentPage = document.body.dataset.page;
    const role = localStorage.getItem("comicid_logged_in_role");
    const isReader = isLoggedIn && role === "Pembaca";
    const isCreator = isLoggedIn && role === "Kreator";
    const isAdmin = isLoggedIn && role === "Admin";
    const hasAccountMenu = isReader || isCreator || isAdmin;
    const accountSectionTitle = isAdmin
        ? "Panel Admin"
        : isCreator
            ? "Studio & Akun"
            : "Akun & Fitur";

    return `
        <header class="site-header">
            <button
                type="button"
                class="menu-toggle"
                id="menu-toggle"
                aria-label="Buka menu"
                aria-expanded="false"
                aria-controls="sidebar"
            >
                ☰
            </button>

            <a class="brand" href="home.html">
                <span class="brand-icon" aria-label="Logo ComicID">
                    ${renderBrandLogo("comicIdLogoGrad", 32)}
                </span>
                <span>Comic<span class="brand-accent">ID</span></span>
            </a>

            <button
                type="button"
                class="theme-toggle"
                id="theme-toggle"
                aria-label="Ganti tema"
                title="Ganti tema"
            >
                <span class="theme-icon">
                    ${getTheme() === "light" ? "☀" : "☾"}
                </span>
            </button>
        </header>

        <div class="sidebar-overlay" id="sidebar-overlay"></div>

        <aside class="sidebar" id="sidebar" aria-hidden="true">
            <div class="sidebar-header">
                <a class="sidebar-brand" href="home.html">
                    <span class="brand-icon" aria-hidden="true">
                        ${renderBrandLogo("comicIdSidebarLogoGrad", 28)}
                    </span>
                    <span>Comic<span class="brand-accent">ID</span></span>
                </a>

                <button
                    type="button"
                    class="sidebar-close"
                    id="sidebar-close"
                    aria-label="Tutup menu"
                >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M18 6 6 18"/><path d="m6 6 12 12"/>
                    </svg>
                </button>
            </div>

            <nav class="sidebar-nav" aria-label="Navigasi utama">
                <div class="sidebar-section">
                    <span class="sidebar-section-label">Jelajah</span>
                    ${renderNavLink("home.html", "home", currentPage, "home", "Beranda")}
                    ${renderNavLink("trending.html", "trending", currentPage, "trending", "Trending")}
                    ${renderNavLink("latest.html", "latest", currentPage, "latest", "Terbaru")}
                </div>

                ${hasAccountMenu ? `
                    <div class="sidebar-divider" role="separator"></div>
                    <div class="sidebar-section">
                        <span class="sidebar-section-label">${accountSectionTitle}</span>
                        ${isReader ? renderNavLink("upgradeCreator.html", "upgrade-creator", currentPage, "upgrade", "Upgrade Creator") : ""}
                        ${isCreator ? renderNavLink("manajemenDataKomik.html", "manajemen-data-komik", currentPage, "comics", "Manajemen Data Komik") : ""}
                        ${isCreator ? renderNavLink("analisisKreator.html", "analisis-kreator", currentPage, "analytics", "Analisis Kreator") : ""}
                        ${isAdmin ? renderNavLink("manajemenUser.html", "manajemen-user", currentPage, "users", "Manajemen User") : ""}
                        ${isAdmin ? renderNavLink("manajemenKategori.html", "manajemen-kategori", currentPage, "categories", "Manajemen Kategori") : ""}
                        ${isAdmin ? renderNavLink("manajemenAnalisis.html", "manajemen-analisis", currentPage, "analytics", "Manajemen Analisis") : ""}
                        ${isAdmin ? renderNavLink("pengajuanCreator.html", "pengajuan-creator", currentPage, "submissions", "Pengajuan Creator") : ""}
                        ${isAdmin ? renderNavLink("verifikasiKomik.html", "verifikasi-komik", currentPage, "verifyComic", "Verifikasi Komik") : ""}
                        ${isAdmin ? renderNavLink("manajemenPembayaran.html", "manajemen-pembayaran", currentPage, "payment", "Manajemen Pembayaran") : ""}
                        ${(isReader || isCreator) ? renderNavLink("premium.html", "premium", currentPage, "premium", "Upgrade Premium") : ""}
                        ${(isReader || isCreator) ? renderNavLink("bookmark.html", "bookmark", currentPage, "bookmark", "Bookmark Saya") : ""}
                    </div>
                ` : ""}
            </nav>

            <div class="sidebar-actions">
                ${
                    isLoggedIn
                        ? `
                            <a class="sidebar-profile" href="profile.html" title="Buka profil">
                                <img
                                    class="profile-avatar"
                                    src="../assets/coverComic/default-avatar.png"
                                    alt="Foto profil"
                                >
                                <div class="sidebar-profile-info">
                                    <span class="sidebar-username">
                                        ${escapeHTML(
                                            localStorage.getItem(
                                                `comicid_username_${localStorage.getItem("comicid_logged_in_email")}`
                                            ) || "Pengguna ComicID"
                                        )}
                                    </span>
                                    <span class="sidebar-role">${escapeHTML(role || "Pembaca")}</span>
                                </div>
                                <span class="sidebar-profile-arrow" aria-hidden="true">›</span>
                            </a>
                        `
                        : `
                            <a class="signup-button" href="register.html">Daftar</a>
                            <a class="login-link" href="login.html">Masuk</a>
                        `
                }
            </div>
        </aside>
    `;
}

export function setupSidebar() {
    const menuToggle = document.getElementById("menu-toggle");
    const sidebar = document.getElementById("sidebar");
    const sidebarClose = document.getElementById("sidebar-close");
    const overlay = document.getElementById("sidebar-overlay");

    if (!menuToggle || !sidebar || !sidebarClose || !overlay) {
        return;
    }

    if (menuToggle.dataset.sidebarReady === "true") {
        return;
    }

    menuToggle.dataset.sidebarReady = "true";

    function openSidebar() {
        sidebar.classList.add("open");
        overlay.classList.add("show");
        sidebar.setAttribute("aria-hidden", "false");
        menuToggle.setAttribute("aria-expanded", "true");
    }

    function closeSidebar() {
        if (sidebar.contains(document.activeElement)) {
            menuToggle.focus();
        }
        sidebar.classList.remove("open");
        overlay.classList.remove("show");
        sidebar.setAttribute("aria-hidden", "true");
        menuToggle.setAttribute("aria-expanded", "false");
    }

    menuToggle.addEventListener("click", openSidebar);
    sidebarClose.addEventListener("click", closeSidebar);
    overlay.addEventListener("click", closeSidebar);

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeSidebar();
        }
    });

    refreshSidebarProfile();
    startActiveAccountMonitor();
}

function showSuspendedAccountModal(reason = "") {
    if (document.getElementById("comicid-suspended-overlay")) return;

    localStorage.removeItem("comicid_logged_in");
    localStorage.removeItem("comicid_logged_in_email");
    localStorage.removeItem("comicid_logged_in_role");
    localStorage.removeItem("comicid_user_id");

    const overlay = document.createElement("div");
    overlay.id = "comicid-suspended-overlay";
    overlay.style.cssText = [
        "position:fixed",
        "inset:0",
        "z-index:99999",
        "display:flex",
        "align-items:center",
        "justify-content:center",
        "padding:20px",
        "background:rgba(10,12,20,0.82)",
        "backdrop-filter:blur(6px)"
    ].join(";");

    const cleanReason = String(reason || "").trim();
    overlay.innerHTML = `
        <div role="alertdialog" aria-modal="true" style="max-width:440px;width:100%;background:#181b28;border:1px solid rgba(239,68,68,0.45);border-radius:12px;padding:24px;color:#f8fafc;box-shadow:0 20px 50px rgba(0,0,0,0.45);text-align:center;">
            <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.08em;color:#fca5a5;">AKUN DINONAKTIFKAN</p>
            <h2 style="margin:0 0 10px;font-size:20px;">Sesi Anda Dihentikan</h2>
            <p style="margin:0 0 16px;font-size:14px;line-height:1.55;color:#cbd5e1;">
                Akun Anda telah dinonaktifkan sementara oleh Admin.${cleanReason ? `<br><br><strong style="color:#fca5a5;">Alasan:</strong> ${escapeHTML(cleanReason)}` : ""}
                <br><br>Silakan hubungi admin jika Anda merasa ini adalah kekeliruan.
            </p>
            <button type="button" id="comicid-suspended-ok" style="padding:10px 20px;border:0;border-radius:8px;background:#ef4444;color:#fff;font-size:14px;font-weight:600;cursor:pointer;">
                Mengerti & Kembali ke Login
            </button>
        </div>
    `;
    document.body.appendChild(overlay);
    document.getElementById("comicid-suspended-ok")?.addEventListener("click", () => {
        window.location.href = "login.html";
    });
}

if (typeof window !== "undefined") {
    window.comicidHandleSuspended = showSuspendedAccountModal;
}

async function checkActiveAccountStatus() {
    if (localStorage.getItem("comicid_logged_in") !== "true") return;
    const userId = Number.parseInt(localStorage.getItem("comicid_user_id") || "0", 10);
    if (!userId) return;

    const apiBase = window.location.protocol === "file:" || (window.location.port && window.location.port !== "8080")
        ? "http://localhost:8080"
        : "";

    try {
        const res = await fetch(`${apiBase}/api/user/status?user_id=${encodeURIComponent(userId)}`);
        if (!res.ok) return;
        const json = await res.json();
        if (json && json.success && (json.account_suspended || json.is_active === false)) {
            showSuspendedAccountModal(json.reason || "");
        }
    } catch {
        // Offline / backend belum aktif; abaikan agar tidak mengganggu navigasi
    }
}

function startActiveAccountMonitor() {
    if (typeof window === "undefined") return;
    if (localStorage.getItem("comicid_logged_in") !== "true") return;

    checkActiveAccountStatus();

    if (window.__comicidStatusMonitorStarted) return;
    window.__comicidStatusMonitorStarted = true;

    document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
            checkActiveAccountStatus();
        }
    });
    window.setInterval(checkActiveAccountStatus, 30000);
}

async function refreshSidebarProfile() {
    if (localStorage.getItem("comicid_logged_in") !== "true") return;

    const userId = Number.parseInt(localStorage.getItem("comicid_user_id") || "0", 10);
    const email = localStorage.getItem("comicid_logged_in_email") || "";
    const usernameElement = document.querySelector(".sidebar-username");
    const avatarElement = document.querySelector(".sidebar-profile .profile-avatar");
    if (!userId) return;

    const apiBase = window.location.protocol === "file:" ? "http://localhost:8080" : "";

    try {
        const response = await fetch(`${apiBase}/api/user/profile?id=${userId}`);
        const result = await response.json();
        if (response.ok && result.success && result.data) {
            if (result.data.is_active === false) {
                showSuspendedAccountModal(result.data.suspend_reason || "");
                return;
            }
            const username = result.data.username || "";
            if (usernameElement && username) usernameElement.textContent = username;
            if (email && username) {
                localStorage.setItem(`comicid_username_${email}`, username);
            }
        }
    } catch (error) {
        console.warn("Gagal menyinkronkan nama profil di menu:", error);
    }

    try {
        const response = await fetch(`${apiBase}/api/user/avatar?user_id=${userId}`);
        const result = await response.json();
        if (response.ok && result.success && avatarElement) {
            if (result.is_custom && result.photo_data && result.mime_type) {
                avatarElement.src = `data:${result.mime_type};base64,${result.photo_data}`;
            } else {
                const path = result.path_file || "/assets/coverComic/default-avatar.png";
                avatarElement.src = path.startsWith("/") ? `${apiBase}${path}` : path;
            }
        }
    } catch (error) {
        console.warn("Gagal menyinkronkan foto profil di menu:", error);
    }
}