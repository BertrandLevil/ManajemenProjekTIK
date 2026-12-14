import { header } from "./header.js";
import { cacheUserPremiumState } from "./premiumAccess.js";
import { clearActionStatuses } from "./actionStatus.js";

const API_BASE =
    window.location.protocol === "file:"
        ? "http://localhost:8080"
        : "";

const DEFAULT_AVATAR = "../assets/coverComic/default-avatar.png";

const ICONS = {
    arrowLeft: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>`,
    bookmark: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"/></svg>`,
    clock: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    book: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/></svg>`,
    chart: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"/><path d="M7 16v-4"/><path d="M12 16V8"/><path d="M17 16v-6"/></svg>`,
    crown: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 18h18"/><path d="m5 15-2-8 5 4 4-6 4 6 5-4-2 8H5Z"/></svg>`,
    star: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L4.8 8.2l5-.7L12 3Z"/></svg>`,
    users: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    shieldCheck: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`,
    wallet: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>`,
    camera: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
    trash: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
    logout: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`
};

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

export function frontProfile() {
    const app = document.getElementById("app");
    if (!app) return;

    const email = localStorage.getItem("comicid_logged_in_email") || "";
    const role = localStorage.getItem("comicid_logged_in_role") || "Pembaca";
    const userId = Number.parseInt(
        localStorage.getItem("comicid_user_id") || "0",
        10
    );

    if (!userId || userId <= 0) {
        window.location.href = "login.html";
        return;
    }

    const usernameStorageKey = `comicid_username_${email}`;
    const initialUsername = localStorage.getItem(usernameStorageKey) || "Pengguna ComicID";

    const isCreator = role === "Kreator";
    const isAdmin = role === "Admin";
    const isReader = role === "Pembaca";

    const shortcuts = [
        ...(isCreator ? [
            { href: "manajemenDataKomik.html", icon: ICONS.book, label: "Manajemen Data Komik" },
            { href: "analisisKreator.html", icon: ICONS.chart, label: "Dashboard Analisis Kreator" }
        ] : []),
        ...(isAdmin ? [
            { href: "manajemenUser.html", icon: ICONS.users, label: "Manajemen User" },
            { href: "manajemenKategori.html", icon: ICONS.book, label: "Manajemen Kategori" },
            { href: "manajemenAnalisis.html", icon: ICONS.chart, label: "Manajemen Analisis" },
            { href: "pengajuanCreator.html", icon: ICONS.star, label: "Pengajuan Creator" },
            { href: "verifikasiKomik.html", icon: ICONS.shieldCheck, label: "Verifikasi Komik" },
            { href: "manajemenPembayaran.html", icon: ICONS.wallet, label: "Manajemen Pembayaran" }
        ] : []),
        ...(isReader ? [
            { href: "upgradeCreator.html", icon: ICONS.star, label: "Ajukan Upgrade Creator" }
        ] : []),
        ...(!isAdmin ? [
            { href: "bookmark.html", icon: ICONS.bookmark, label: "Bookmark Saya" },
            { href: "premium.html", icon: ICONS.crown, label: "Keanggotaan Premium" }
        ] : [])
    ];

    app.innerHTML = `
        ${header()}
        <main class="pf-page">
            <section class="pf-container">
                <div class="pf-banner">
                    <a class="pf-banner-back" href="home.html">
                        ${ICONS.arrowLeft} Kembali ke Beranda
                    </a>

                    <div class="pf-banner-actions">
                        ${isCreator ? `
                            <a class="pf-banner-back" href="manajemenDataKomik.html">
                                ${ICONS.book} Studio Komik
                            </a>
                        ` : ""}
                        ${isAdmin ? `
                            <a class="pf-banner-back" href="manajemenUser.html">
                                ${ICONS.users} Panel Admin
                            </a>
                        ` : ""}
                    </div>
                </div>

                <div class="pf-identity">
                    <div class="pf-identity-left">
                        <div class="pf-avatar-wrap">
                            <img
                                id="profile-preview"
                                class="profile-page-avatar"
                                src="${DEFAULT_AVATAR}"
                                alt="Foto profil"
                            >
                        </div>

                        <div class="pf-identity-info">
                            <div class="pf-name-row">
                                <h1 id="pf-display-name">${escapeHTML(initialUsername)}</h1>
                                <div class="pf-badge-showcase" id="pf-badge-showcase" aria-label="Lencana akun" hidden></div>
                            </div>
                            <p class="pf-email" id="pf-display-email">${escapeHTML(email || "Memuat email...")}</p>
                        </div>
                    </div>
                </div>

                <div class="pf-grid">
                    <!-- Kolom Kiri: Ringkasan & Pintasan Akun -->
                    <aside class="pf-col-side">
                        <section class="pf-panel">
                            <div class="pf-panel-header">
                                <p class="pf-panel-eyebrow">RINGKASAN</p>
                                <h2>Aktivitas Akun</h2>
                            </div>

                            <div class="pf-stats-list">
                                <div class="pf-stat-item">
                                    <span class="pf-stat-label">${ICONS.bookmark} Bookmark Tersimpan</span>
                                    <strong class="pf-stat-val" id="pf-stat-bookmarks">0</strong>
                                </div>
                                <div class="pf-stat-item">
                                    <span class="pf-stat-label">${ICONS.clock} Riwayat Baca</span>
                                    <strong class="pf-stat-val" id="pf-stat-history">0</strong>
                                </div>
                                ${isCreator ? `
                                    <div class="pf-stat-item">
                                        <span class="pf-stat-label">${ICONS.book} Komik Diterbitkan</span>
                                        <strong class="pf-stat-val" id="pf-stat-comics">0</strong>
                                    </div>
                                ` : ""}
                            </div>
                        </section>

                        <section class="pf-panel">
                            <div class="pf-panel-header">
                                <p class="pf-panel-eyebrow">NAVIGASI CEPAT</p>
                                <h2>Pintasan Akun</h2>
                            </div>

                            <nav class="pf-shortcut-list" aria-label="Pintasan akun">
                                ${shortcuts.map(item => `
                                    <a class="pf-shortcut-link" href="${item.href}">
                                        <span class="pf-shortcut-left">
                                            ${item.icon}
                                            <span>${escapeHTML(item.label)}</span>
                                        </span>
                                        <span class="pf-shortcut-arrow" aria-hidden="true">&rsaquo;</span>
                                    </a>
                                `).join("")}
                            </nav>
                        </section>
                    </aside>

                    <!-- Kolom Kanan: Pengaturan Profil & Sesi -->
                    <div class="pf-col-main">
                        <section class="pf-panel">
                            <div class="pf-panel-header">
                                <p class="pf-panel-eyebrow">AVATAR</p>
                                <h2>Foto Profil</h2>
                                <p>Perbarui foto tampilan akunmu di komentar, ulasan, dan sidebar.</p>
                            </div>

                            <div class="pf-photo-row">
                                <div class="pf-photo-meta">
                                    <img
                                        id="pf-photo-thumb"
                                        class="pf-photo-thumb"
                                        src="${DEFAULT_AVATAR}"
                                        alt="Thumbnail foto profil"
                                    >
                                    <div>
                                        <p class="pf-photo-title">Unggah Avatar Baru</p>
                                        <p class="pf-photo-hint">Format JPG, PNG, atau WEBP. Maksimal 1 MB.</p>
                                    </div>
                                </div>

                                <div class="pf-photo-actions">
                                    <label for="profile-photo-input" class="pf-btn pf-btn-primary">
                                        ${ICONS.camera}
                                        <span>Ganti Foto</span>
                                    </label>
                                    <button type="button" id="remove-profile-photo" class="pf-btn pf-btn-danger" disabled title="Belum ada foto profil kustom">
                                        ${ICONS.trash}
                                        <span>Hapus</span>
                                    </button>
                                </div>
                            </div>

                            <input
                                id="profile-photo-input"
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                hidden
                            >
                        </section>

                        <section class="pf-panel">
                            <div class="pf-panel-header">
                                <p class="pf-panel-eyebrow">PENGATURAN AKUN</p>
                                <h2>Informasi Profil</h2>
                                <p>Ubah nama pengguna yang ditampilkan di seluruh platform ComicID.</p>
                            </div>

                            <form id="profile-form" class="pf-form" novalidate>
                                <div class="pf-form-row">
                                    <div class="pf-field">
                                        <label for="profile-username">Nama Pengguna</label>
                                        <input
                                            id="profile-username"
                                            type="text"
                                            minlength="3"
                                            maxlength="30"
                                            placeholder="Memuat nama pengguna..."
                                            required
                                            disabled
                                        >
                                        <small>3–30 karakter.</small>
                                    </div>

                                    <div class="pf-field">
                                        <label for="profile-email-display">Email Terdaftar</label>
                                        <input
                                            id="profile-email-display"
                                            type="email"
                                            value="${escapeHTML(email)}"
                                            disabled
                                            title="Email adalah identitas akun dan tidak dapat diubah"
                                        >
                                        <small>Identitas akun permanen; email tidak dapat diubah.</small>
                                    </div>
                                </div>

                                <div class="pf-form-footer">
                                    <button
                                        type="submit"
                                        class="pf-btn pf-btn-primary"
                                        id="profile-save"
                                        disabled
                                    >
                                        Simpan Perubahan
                                    </button>
                                </div>
                            </form>
                        </section>

                        ${!isAdmin ? `
                            <section class="pf-panel">
                                <div class="pf-panel-header pf-tx-header">
                                    <div>
                                        <p class="pf-panel-eyebrow">PEMBAYARAN &amp; PREMIUM</p>
                                        <h2>Riwayat Transaksi</h2>
                                        <p>Pantau status pengajuan langganan Premium Anda.</p>
                                    </div>
                                    <a href="premium.html" class="pf-btn pf-btn-primary">
                                        ${ICONS.crown}
                                        <span>Kelola Premium</span>
                                    </a>
                                </div>
                                <div id="pf-tx-list" class="pf-tx-list">
                                    <p class="pf-photo-hint">Memuat riwayat transaksi...</p>
                                </div>
                            </section>
                        ` : ""}

                        <section class="pf-panel pf-danger-panel">
                            <div class="pf-panel-header">
                                <p class="pf-panel-eyebrow">SESI AKUN</p>
                                <h2>Keluar dari Akun</h2>
                            </div>

                            <div class="pf-session-row">
                                <p>Mengakhiri sesi login ComicID pada browser ini.</p>
                                <button type="button" id="profile-logout" class="pf-btn pf-btn-danger">
                                    ${ICONS.logout}
                                    <span>Logout</span>
                                </button>
                            </div>
                        </section>
                    </div>
                </div>
            </section>
        </main>

        <div class="pf-confirm-overlay" id="profile-confirm-overlay" hidden>
            <section
                class="pf-confirm-dialog"
                role="dialog"
                aria-modal="true"
                aria-labelledby="profile-confirm-title"
                aria-describedby="profile-confirm-message"
            >
                <div class="pf-confirm-icon" aria-hidden="true">!</div>
                <h2 id="profile-confirm-title">Konfirmasi</h2>
                <p id="profile-confirm-message"></p>
                <div class="pf-confirm-actions">
                    <button type="button" class="pf-btn" id="profile-confirm-cancel">Batal</button>
                    <button type="button" class="pf-btn pf-btn-primary" id="profile-confirm-accept">Lanjutkan</button>
                </div>
            </section>
        </div>
    `;

    const form = document.getElementById("profile-form");
    const usernameInput = document.getElementById("profile-username");
    const emailDisplayInput = document.getElementById("profile-email-display");
    const displayNameEl = document.getElementById("pf-display-name");
    const displayEmailEl = document.getElementById("pf-display-email");
    const badgeShowcaseEl = document.getElementById("pf-badge-showcase");
    const saveButton = document.getElementById("profile-save");
    const photoInput = document.getElementById("profile-photo-input");
    const preview = document.getElementById("profile-preview");
    const photoThumb = document.getElementById("pf-photo-thumb");
    const removePhotoButton = document.getElementById("remove-profile-photo");
    const confirmOverlay = document.getElementById("profile-confirm-overlay");
    const confirmTitle = document.getElementById("profile-confirm-title");
    const confirmMessage = document.getElementById("profile-confirm-message");
    const confirmCancelButton = document.getElementById("profile-confirm-cancel");
    const confirmAcceptButton = document.getElementById("profile-confirm-accept");
    let hasCustomAvatar = false;
    let savedUsername = "";
    let isSavingProfile = false;

    function updateProfileSaveState() {
        saveButton.disabled =
            isSavingProfile ||
            usernameInput.disabled ||
            usernameInput.value.trim() === savedUsername;
    }

    function updateAvatarActionState(isCustom) {
        hasCustomAvatar = Boolean(isCustom);
        removePhotoButton.disabled = !hasCustomAvatar;
        removePhotoButton.title = hasCustomAvatar
            ? "Hapus foto profil kustom"
            : "Tidak ada foto profil untuk dihapus";
    }

    function showToast(text, type = "success") {
        const existing = document.querySelector(".pf-toast");
        if (existing) existing.remove();

        const toast = document.createElement("div");
        toast.className = `pf-toast ${type}`;
        toast.setAttribute("role", type === "error" ? "alert" : "status");
        toast.textContent = text;
        document.body.appendChild(toast);

        window.setTimeout(() => {
            toast.classList.add("is-hiding");
            window.setTimeout(() => toast.remove(), 250);
        }, type === "error" ? 5000 : 3200);
    }

    function confirmProfileAction(title, text, confirmLabel, isDanger = false) {
        confirmTitle.textContent = title;
        confirmMessage.textContent = text;
        confirmAcceptButton.textContent = confirmLabel;
        confirmAcceptButton.className = `pf-btn ${isDanger ? "pf-btn-danger" : "pf-btn-primary"}`;
        confirmOverlay.hidden = false;
        confirmCancelButton.focus();

        return new Promise(resolve => {
            function finish(confirmed) {
                confirmOverlay.hidden = true;
                confirmCancelButton.removeEventListener("click", cancel);
                confirmAcceptButton.removeEventListener("click", accept);
                confirmOverlay.removeEventListener("click", clickBackdrop);
                document.removeEventListener("keydown", handleKeydown);
                resolve(confirmed);
            }

            function cancel() {
                finish(false);
            }

            function accept() {
                finish(true);
            }

            function clickBackdrop(event) {
                if (event.target === confirmOverlay) finish(false);
            }

            function handleKeydown(event) {
                if (event.key === "Escape") finish(false);
            }

            confirmCancelButton.addEventListener("click", cancel);
            confirmAcceptButton.addEventListener("click", accept);
            confirmOverlay.addEventListener("click", clickBackdrop);
            document.addEventListener("keydown", handleKeydown);
        });
    }

    function syncAvatarImages(src) {
        preview.src = src;
        if (photoThumb) photoThumb.src = src;
        const sidebarAvatar = document.querySelector(".sidebar-profile .profile-avatar");
        if (sidebarAvatar) sidebarAvatar.src = src;
    }

    function syncUsernameDisplay(username) {
        if (displayNameEl && username) displayNameEl.textContent = username;
        const sidebarUsername = document.querySelector(".sidebar-username");
        if (sidebarUsername && username) sidebarUsername.textContent = username;
    }

    function resolveAvatarPath(path) {
        if (!path) return DEFAULT_AVATAR;
        if (/^https?:\/\//i.test(path)) return path;
        if (path.startsWith("/")) return `${API_BASE}${path}`;
        return path;
    }

    async function getJSON(url, options = {}) {
        const response = await fetch(url, options);
        let data;

        try {
            data = await response.json();
        } catch {
            throw new Error("Respons server tidak valid.");
        }

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Permintaan ke server gagal.");
        }

        return data;
    }

    function renderBadgeShowcase(currentRole, isPremium) {
        if (!badgeShowcaseEl) return;

        const earnedBadges = [];
        if (currentRole === "Admin") {
            earnedBadges.push({
                src: "../assets/badge/ADMIN%20BADGE.png",
                label: "Admin",
                title: "Lencana Administrator ComicID",
                variant: "admin"
            });
        } else if (currentRole === "Kreator") {
            earnedBadges.push({
                src: "../assets/badge/CREATOR%20BADGE.png",
                label: "Kreator",
                title: "Lencana Kreator Terverifikasi",
                variant: "creator"
            });
        }

        if (isPremium) {
            earnedBadges.push({
                src: "../assets/badge/PREMIUM%20BADGE.png",
                label: "Premium",
                title: "Lencana Keanggotaan Premium",
                variant: "premium"
            });
        }

        if (earnedBadges.length === 0) {
            badgeShowcaseEl.innerHTML = "";
            badgeShowcaseEl.hidden = true;
            return;
        }

        badgeShowcaseEl.hidden = false;
        badgeShowcaseEl.innerHTML = `
            <div class="pf-showcase-list">
                ${earnedBadges.map(badge => `
                    <div class="pf-showcase-item pf-showcase-${badge.variant}" title="${escapeHTML(badge.title)}">
                        <img
                            class="pf-showcase-img"
                            src="${badge.src}"
                            alt="Lencana ${escapeHTML(badge.label)}"
                        >
                        <span class="pf-showcase-label">${escapeHTML(badge.label)}</span>
                    </div>
                `).join("")}
            </div>
        `;
    }

    renderBadgeShowcase(role, false);

    async function loadUserProfile() {
        try {
            const data = await getJSON(`${API_BASE}/api/user/profile?id=${userId}`);
            if (!data.data) {
                throw new Error("Data profil tidak ditemukan.");
            }

            const username = data.data.username || "";
            const userEmail = data.data.email || email;
            const userRole = data.data.role || role;
            const isPremium = Boolean(data.data.is_premium);
            cacheUserPremiumState(userId, isPremium);

            savedUsername = username;
            usernameInput.value = username;
            usernameInput.disabled = false;
            updateProfileSaveState();

            if (userEmail) {
                emailDisplayInput.value = userEmail;
                displayEmailEl.textContent = userEmail;
            }
            renderBadgeShowcase(userRole, isPremium);

            syncUsernameDisplay(username);

            if (email && username) {
                localStorage.setItem(usernameStorageKey, username);
            }
        } catch (error) {
            console.error("Gagal mengambil profil:", error);
            showToast(error.message || "Gagal mengambil data profil.", "error");
        }
    }

    async function loadProfileAvatar() {
        try {
            const data = await getJSON(`${API_BASE}/api/user/avatar?user_id=${userId}`);

            if (data.is_custom && data.photo_data && data.mime_type) {
                syncAvatarImages(`data:${data.mime_type};base64,${data.photo_data}`);
                updateAvatarActionState(true);
            } else {
                syncAvatarImages(resolveAvatarPath(data.path_file || DEFAULT_AVATAR));
                updateAvatarActionState(Boolean(data.is_custom));
            }
        } catch (error) {
            console.error("Gagal mengambil avatar:", error);
            syncAvatarImages(DEFAULT_AVATAR);
            updateAvatarActionState(false);
        }
    }

    async function loadAccountStats() {
        const bmEl = document.getElementById("pf-stat-bookmarks");
        const histEl = document.getElementById("pf-stat-history");
        const comicsEl = document.getElementById("pf-stat-comics");

        try {
            const bmRes = await getJSON(`${API_BASE}/api/bookmarks?user_id=${userId}`);
            if (bmEl) bmEl.textContent = Array.isArray(bmRes.data) ? bmRes.data.length : (bmRes.total ?? 0);
        } catch {
            if (bmEl) bmEl.textContent = "0";
        }

        try {
            const histRes = await getJSON(`${API_BASE}/api/history?user_id=${userId}`);
            if (histEl) histEl.textContent = Array.isArray(histRes.data) ? histRes.data.length : (histRes.total ?? 0);
        } catch {
            if (histEl) histEl.textContent = "0";
        }

        if (isCreator && comicsEl) {
            try {
                const comicRes = await getJSON(`${API_BASE}/api/comics`);
                const list = Array.isArray(comicRes.data) ? comicRes.data : [];
                const mine = list.filter(c => Number(c.creator_id ?? c.id_kreator) === userId);
                comicsEl.textContent = mine.length;
            } catch {
                comicsEl.textContent = "0";
            }
        }

        if (!isAdmin) {
            const txListEl = document.getElementById("pf-tx-list");
            if (txListEl) {
                try {
                    const txRes = await getJSON(`${API_BASE}/api/payment/history?user_id=${userId}`);
                    const txs = Array.isArray(txRes.data) ? txRes.data.slice(0, 5) : [];
                    if (txs.length === 0) {
                        txListEl.innerHTML = `<p class="pf-photo-hint">Belum ada transaksi pembayaran pada akun ini.</p>`;
                    } else {
                        txListEl.innerHTML = txs.map(tx => {
                            const status = String(tx.status || "Menunggu");
                            const norm = status.toLowerCase();
                            const cls = norm === "berhasil" ? "is-success" : norm === "gagal" ? "is-failed" : "is-pending";
                            const amount = `Rp${Math.round(Number(tx.amount) || 0).toLocaleString("id-ID")}`;
                            return `
                                <div class="pf-tx-item">
                                    <div>
                                        <strong>#${escapeHTML(tx.id)} &bull; ${escapeHTML(tx.method || "-")}</strong>
                                        <div class="pf-photo-hint">${escapeHTML(tx.date || "-")} &bull; ${amount}</div>
                                        ${tx.admin_note ? `<div class="pf-tx-note">Catatan: ${escapeHTML(tx.admin_note)}</div>` : ""}
                                    </div>
                                    <span class="pf-tx-badge ${cls}">${escapeHTML(status)}</span>
                                </div>
                            `;
                        }).join("");
                    }
                } catch {
                    txListEl.innerHTML = `<p class="pf-photo-hint">Gagal memuat riwayat transaksi.</p>`;
                }
            }
        }
    }

    removePhotoButton.addEventListener("click", async () => {
        if (!hasCustomAvatar) {
            showToast("Tidak ada foto profil kustom untuk dihapus.", "error");
            return;
        }
        if (!await confirmProfileAction(
            "Hapus foto profil?",
            "Foto profil saat ini akan dihapus dan tidak dapat dipulihkan.",
            "Ya, hapus foto",
            true
        )) {
            return;
        }

        removePhotoButton.disabled = true;
        photoInput.disabled = true;

        try {
            await getJSON(
                `${API_BASE}/api/user/avatar?user_id=${userId}`,
                { method: "DELETE" }
            );

            syncAvatarImages(DEFAULT_AVATAR);
            updateAvatarActionState(false);
            photoInput.value = "";
        } catch (error) {
            console.error("Gagal menghapus avatar:", error);
        } finally {
            removePhotoButton.disabled = !hasCustomAvatar;
            photoInput.disabled = false;
        }
    });

    photoInput.addEventListener("change", async () => {
        const file = photoInput.files?.[0];
        if (!file) return;

        const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
        if (!allowedTypes.includes(file.type)) {
            showToast("Format foto harus JPG, PNG, atau WEBP.", "error");
            photoInput.value = "";
            return;
        }

        if (file.size <= 0 || file.size > 1024 * 1024) {
            showToast("Ukuran foto maksimal 1 MB.", "error");
            photoInput.value = "";
            return;
        }

        if (!await confirmProfileAction(
            "Ganti foto profil?",
            "Foto profil saat ini akan diganti dengan foto yang dipilih. Lanjutkan?",
            "Ya, ganti foto"
        )) {
            photoInput.value = "";
            return;
        }

        photoInput.disabled = true;
        removePhotoButton.disabled = true;

        try {
            const formData = new FormData();
            formData.append("user_id", String(userId));
            formData.append("photo", file, file.name);

            const data = await getJSON(`${API_BASE}/api/user/avatar`, {
                method: "POST",
                body: formData
            });

            if (data.photo_data && data.mime_type) {
                syncAvatarImages(`data:${data.mime_type};base64,${data.photo_data}`);
                updateAvatarActionState(true);
            } else {
                await loadProfileAvatar();
            }
        } catch (error) {
            console.error("Gagal mengunggah foto profil:", error);
            await loadProfileAvatar();
        } finally {
            photoInput.value = "";
            photoInput.disabled = false;
            removePhotoButton.disabled = !hasCustomAvatar;
        }
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const newUsername = usernameInput.value.trim();
        if (newUsername.length < 3) {
            showToast("Username minimal 3 karakter.", "error");
            return;
        }
        if (newUsername.length > 30) {
            showToast("Username maksimal 30 karakter.", "error");
            return;
        }
        if (newUsername === savedUsername) {
            showToast("Tidak ada perubahan untuk disimpan.", "info");
            return;
        }
        if (!await confirmProfileAction(
            "Ganti nama pengguna?",
            `Nama pengguna akan diubah menjadi "${newUsername}". Lanjutkan?`,
            "Ya, ganti nama"
        )) {
            return;
        }

        isSavingProfile = true;
        updateProfileSaveState();
        saveButton.textContent = "Menyimpan...";
        try {
            await getJSON(`${API_BASE}/api/user/profile`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: userId,
                    username: newUsername
                })
            });

            if (email) {
                localStorage.setItem(usernameStorageKey, newUsername);
            }
            savedUsername = newUsername;
            usernameInput.value = newUsername;
            syncUsernameDisplay(newUsername);
            updateProfileSaveState();
            showToast("Nama pengguna berhasil diperbarui.");
        } catch (error) {
            console.error("Gagal memperbarui profil:", error);
            showToast(error.message || "Gagal memperbarui nama pengguna.", "error");
        } finally {
            isSavingProfile = false;
            updateProfileSaveState();
            saveButton.textContent = "Simpan Perubahan";
        }
    });

    usernameInput.addEventListener("input", updateProfileSaveState);

    document.getElementById("profile-logout").addEventListener("click", async () => {
        clearActionStatuses();
        try {
            await fetch(`${API_BASE}/api/logout`, { method: "POST" });
        } catch (error) {
            console.warn("Request logout gagal:", error);
        }

        localStorage.removeItem("comicid_logged_in");
        localStorage.removeItem("comicid_logged_in_email");
        localStorage.removeItem("comicid_user_id");
        localStorage.removeItem("comicid_logged_in_role");
        sessionStorage.setItem("comicid_logout_notice_pending", "1");
        window.location.href = "home.html";
    });

    loadUserProfile();
    loadProfileAvatar();
    loadAccountStats();
}
