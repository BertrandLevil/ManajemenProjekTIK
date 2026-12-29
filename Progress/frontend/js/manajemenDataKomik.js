import { header } from "./header.js";

const ICONS = {
    book: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"></path></svg>`,
    layers: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>`,
    star: `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`,
    starSm: `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`,
    pulse: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>`,
    search: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>`,
    plus: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>`,
    refresh: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>`,
    chart: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3v18h18"></path><path d="M7 16v-4"></path><path d="M12 16V8"></path><path d="M17 16v-6"></path></svg>`,
    grid: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>`,
    list: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>`,
    edit: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>`,
    trash: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>`,
    eye: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`,
    eyeOff: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 3 18 18"></path><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"></path><path d="M9.9 5.2A11 11 0 0 1 12 5c7 0 11 7 11 7a17 17 0 0 1-3.1 3.9"></path><path d="M6.6 6.6C3.6 8.3 1 12 1 12s4 7 11 7c1 0 2-.2 2.9-.5"></path></svg>`,
    pen: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>`,
    lock: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`,
    shieldCheck: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`,
    clockSm: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    alertSm: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`
};

const GENRE_SUGGESTIONS = [
    "Action",
    "Adventure",
    "Fantasy",
    "Drama",
    "Romance",
    "Comedy",
    "Mystery",
    "Horror",
    "Sci-Fi"
];

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function getApiBase() {
    if (window.location.protocol === "file:") return "http://localhost:8080";
    if (window.location.port && window.location.port !== "8080") return "http://localhost:8080";
    return "";
}

function resolveAssetUrl(path) {
    const raw = String(path || "").trim();
    if (!raw) return "";
    if (/^(https?:|data:|blob:)/i.test(raw)) return raw;
    if (raw.startsWith("/storage/")) return `${getApiBase()}${raw}`;
    return raw;
}

function normalizeVerificationStatus(raw) {
    const val = String(raw || "Pending").toLowerCase().trim();
    if (val === "approved") return "Approved";
    if (val === "rejected") return "Rejected";
    return "Pending";
}

function getVerificationMeta(status) {
    const norm = normalizeVerificationStatus(status);
    if (norm === "Approved") {
        return { key: "Approved", label: "Layak Tayang", cls: "mk-verif-approved", icon: ICONS.shieldCheck };
    }
    if (norm === "Rejected") {
        return { key: "Rejected", label: "Ditolak / Revisi", cls: "mk-verif-rejected", icon: ICONS.alertSm };
    }
    return { key: "Pending", label: "Menunggu Verifikasi", cls: "mk-verif-pending", icon: ICONS.clockSm };
}

function showToast(message, type = "info") {
    const existing = document.querySelector(".mk-toast");
    if (existing) existing.remove();

    const toast = document.createElement("div");
    toast.className = `mk-toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateY(10px)";
        setTimeout(() => toast.remove(), 260);
    }, 3200);
}

function normalizeStatusKey(status) {
    const clean = String(status || "On-going").toLowerCase().trim().replace(/\s+/g, "-");
    if (clean === "new") return "new";
    if (clean === "hiatus") return "hiatus";
    if (clean === "end" || clean === "completed") return "end";
    return "ongoing";
}

function getStatusBadgeClass(status) {
    return `mk-status-${normalizeStatusKey(status)}`;
}

function parseList(value) {
    return String(value || "")
        .split(",")
        .map(item => item.trim())
        .filter(item => item !== "");
}

function parseStoredList(value) {
    if (Array.isArray(value)) return value.filter(Boolean);
    if (typeof value !== "string" || !value.trim()) return [];
    try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) return parsed.filter(Boolean);
        return [String(parsed)];
    } catch {
        return parseList(value);
    }
}

export function frontManajemenDataKomik() {
    const app = document.getElementById("app");
    if (!app) return;

    const isLoggedIn = localStorage.getItem("comicid_logged_in") === "true";
    const role = localStorage.getItem("comicid_logged_in_role");

    if (!isLoggedIn || role !== "Kreator") {
        app.innerHTML = `
            ${header()}
            <main class="mk-page">
                <section class="mk-access-card">
                    <div class="mk-access-icon">${ICONS.lock}</div>
                    <h1>Akses Ditolak</h1>
                    <p>Halaman Manajemen Data Komik hanya dapat diakses oleh akun Kreator ComicID.</p>
                    <a href="home.html" class="mk-btn mk-btn-primary">Kembali ke Beranda</a>
                </section>
            </main>
        `;
        return;
    }

    const creatorId = Number(localStorage.getItem("comicid_user_id"));

    if (!Number.isFinite(creatorId) || creatorId <= 0) {
        app.innerHTML = `
            ${header()}
            <main class="mk-page">
                <section class="mk-access-card">
                    <div class="mk-access-icon">${ICONS.lock}</div>
                    <h1>ID Kreator Tidak Ditemukan</h1>
                    <p>Sesi akun tidak lengkap. Silakan masuk kembali untuk mengelola komikmu.</p>
                    <a href="login.html" class="mk-btn mk-btn-primary">Masuk ke Akun</a>
                </section>
            </main>
        `;
        return;
    }

    const META_CACHE_KEY = `comicid_creator_comic_meta_${creatorId}`;
    const VIEW_MODE_KEY = `comicid_creator_view_mode_${creatorId}`;

    function readMetaCache() {
        try {
            const parsed = JSON.parse(localStorage.getItem(META_CACHE_KEY) || "{}");
            return parsed && typeof parsed === "object" ? parsed : {};
        } catch {
            return {};
        }
    }

    function saveMetaCache(comicId, meta) {
        if (!comicId) return;
        try {
            const cache = readMetaCache();
            cache[String(comicId)] = {
                ...(cache[String(comicId)] || {}),
                ...meta
            };
            localStorage.setItem(META_CACHE_KEY, JSON.stringify(cache));
        } catch {
            // Abaikan jika melebihi kuota localStorage
        }
    }

    const apiBase = getApiBase();

    let allComics = [];
    let myComics = [];
    let allChapters = [];
    let isLoading = true;
    let statusFilterValue = "all";
    let verificationFilterValue = "all";
    let categoryFilterValue = "all";
    let sortValue = "newest";
    let viewMode = localStorage.getItem(VIEW_MODE_KEY) === "table" ? "table" : "grid";

    let selectedComicId = null;
    let pendingPages = [];
    let pendingUploadChapterId = null;
    let editingComicId = null;
    let selectedCover = "";
    let serverCategories = [];
    let editingChapterId = null;
    let existingPages = [];
    let removedPageIds = [];
    let replacedPages = new Map();
    let selectedPageToReplace = null;

    app.innerHTML = `
        ${header()}
        <main class="mk-page">
            <section class="mk-container">
                <header class="mk-header-top">
                    <div>
                        <p class="mk-eyebrow">CREATOR STUDIO</p>
                        <h1 class="mk-title">Manajemen Data Komik</h1>
                        <p class="mk-subtitle">
                            Kelola katalog komik, metadata publikasi, dan chapter yang kamu terbitkan di ComicID.
                        </p>
                    </div>

                    <div class="mk-header-actions">
                        <span class="mk-role-pill">
                            ${ICONS.pen} Kreator
                        </span>

                        <a href="analisisKreator.html" class="mk-btn">
                            ${ICONS.chart}
                            <span>Analisis Kreator</span>
                        </a>

                        <button type="button" class="mk-btn" id="refresh-comics-button" title="Muat ulang data">
                            ${ICONS.refresh}
                            <span>Muat Ulang</span>
                        </button>

                        <button type="button" class="mk-btn mk-btn-primary" id="add-comic-button">
                            ${ICONS.plus}
                            <span>Tambah Komik</span>
                        </button>
                    </div>
                </header>

                <section class="mk-kpi-grid" aria-label="Ringkasan statistik kreator">
                    <article class="mk-kpi-card">
                        <div class="mk-kpi-icon">${ICONS.book}</div>
                        <div class="mk-kpi-body">
                            <div class="mk-kpi-label">Total Komik</div>
                            <div class="mk-kpi-value" id="total-comics">0</div>
                            <div class="mk-kpi-hint" id="total-comics-hint">Memuat katalog...</div>
                        </div>
                    </article>

                    <article class="mk-kpi-card">
                        <div class="mk-kpi-icon is-blue">${ICONS.layers}</div>
                        <div class="mk-kpi-body">
                            <div class="mk-kpi-label">Total Chapter Terbit</div>
                            <div class="mk-kpi-value" id="total-chapters-stat">0</div>
                            <div class="mk-kpi-hint" id="total-chapters-hint">Akumulasi seluruh judul</div>
                        </div>
                    </article>

                    <article class="mk-kpi-card">
                        <div class="mk-kpi-icon is-amber">${ICONS.star}</div>
                        <div class="mk-kpi-body">
                            <div class="mk-kpi-label">Rata-rata Rating</div>
                            <div class="mk-kpi-value" id="avg-rating-stat">0.00</div>
                            <div class="mk-kpi-hint" id="avg-rating-hint">Belum ada penilaian</div>
                        </div>
                    </article>

                    <article class="mk-kpi-card">
                        <div class="mk-kpi-icon is-green">${ICONS.pulse}</div>
                        <div class="mk-kpi-body">
                            <div class="mk-kpi-label">Status Katalog</div>
                            <div class="mk-kpi-value" id="active-status-stat">0 Aktif</div>
                            <div class="mk-kpi-hint" id="active-status-hint">New &amp; On-going</div>
                        </div>
                    </article>
                </section>

                <nav class="mk-status-tabs" id="status-tabs" aria-label="Filter status komik">
                    <button type="button" class="mk-tab-btn active" data-status="all">
                        Semua <span class="mk-tab-badge" id="tab-count-all">0</span>
                    </button>
                    <button type="button" class="mk-tab-btn" data-status="new">
                        New <span class="mk-tab-badge" id="tab-count-new">0</span>
                    </button>
                    <button type="button" class="mk-tab-btn" data-status="on-going">
                        On-going <span class="mk-tab-badge" id="tab-count-ongoing">0</span>
                    </button>
                    <button type="button" class="mk-tab-btn" data-status="hiatus">
                        Hiatus <span class="mk-tab-badge" id="tab-count-hiatus">0</span>
                    </button>
                    <button type="button" class="mk-tab-btn" data-status="end">
                        End <span class="mk-tab-badge" id="tab-count-end">0</span>
                    </button>
                    <button type="button" class="mk-tab-btn" data-status="inactive">
                        Nonaktif <span class="mk-tab-badge" id="tab-count-inactive">0</span>
                    </button>
                </nav>

                <div class="mk-toolbar">
                    <div class="mk-toolbar-left">
                        <div class="mk-search-wrap">
                            <span class="mk-search-icon">${ICONS.search}</span>
                            <input
                                type="search"
                                id="comic-search"
                                class="mk-search-input"
                                placeholder="Cari judul komik, penulis, atau genre..."
                                aria-label="Cari komik"
                            >
                        </div>

                        <select id="comic-category-filter" class="mk-select" aria-label="Filter format komik">
                            <option value="all">Semua Format</option>
                            <option value="Komik">Komik</option>
                            <option value="Manga">Manga</option>
                            <option value="Manhwa">Manhwa</option>
                            <option value="Manhua">Manhua</option>
                            <option value="Comic">Comic</option>
                        </select>

                        <select id="comic-verification-filter" class="mk-select" aria-label="Filter status verifikasi">
                            <option value="all">Semua Verifikasi</option>
                            <option value="Pending">Menunggu Verifikasi</option>
                            <option value="Approved">Layak Tayang</option>
                            <option value="Rejected">Ditolak / Revisi</option>
                        </select>

                        <select id="comic-sort" class="mk-select" aria-label="Urutkan komik">
                            <option value="newest">Urutkan: Terbaru</option>
                            <option value="title-asc">Judul (A–Z)</option>
                            <option value="chapters-desc">Chapter Terbanyak</option>
                            <option value="rating-desc">Rating Tertinggi</option>
                        </select>
                    </div>

                    <div class="mk-toolbar-right">
                        <span class="mk-count-pill" id="comic-count">0 Komik</span>
                        <div class="mk-view-switch" role="group" aria-label="Mode tampilan">
                            <button
                                type="button"
                                class="mk-view-btn ${viewMode === "grid" ? "active" : ""}"
                                id="view-grid-btn"
                                title="Tampilan Kartu"
                                aria-label="Tampilan Kartu"
                            >
                                ${ICONS.grid}
                            </button>
                            <button
                                type="button"
                                class="mk-view-btn ${viewMode === "table" ? "active" : ""}"
                                id="view-table-btn"
                                title="Tampilan Tabel"
                                aria-label="Tampilan Tabel"
                            >
                                ${ICONS.list}
                            </button>
                        </div>
                    </div>
                </div>

                <div id="management-comic-container"></div>
            </section>

            <!-- Modal Form Komik -->
            <div class="comic-form-overlay" id="comic-form-overlay" hidden>
                <section
                    class="comic-form-modal"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="comic-form-title"
                >
                    <div class="comic-form-header">
                        <div>
                            <p class="mk-eyebrow">CREATOR STUDIO</p>
                            <h2 id="comic-form-title">Tambah Komik</h2>
                        </div>
                        <button
                            type="button"
                            id="close-comic-form"
                            class="comic-form-close"
                            aria-label="Tutup form"
                        >
                            &times;
                        </button>
                    </div>

                    <form id="comic-form">
                        <div class="comic-form-body">
                            <div id="comic-verif-banner" class="mk-form-verif-banner" hidden></div>
                            <div class="comic-form-group">
                                <label for="comic-title">Judul Komik</label>
                                <input
                                    type="text"
                                    id="comic-title"
                                    name="title"
                                    placeholder="Masukkan judul komik"
                                    required
                                >
                            </div>

                            <div class="comic-form-row">
                                <div class="comic-form-group">
                                    <label for="comic-author">Penulis</label>
                                    <input
                                        type="text"
                                        id="comic-author"
                                        name="author"
                                        placeholder="Nama penulis"
                                        required
                                    >
                                </div>

                                <div class="comic-form-group">
                                    <label for="comic-studio">Studio</label>
                                    <input
                                        type="text"
                                        id="comic-studio"
                                        name="studio"
                                        placeholder="Contoh: Redice Studio (pisahkan koma)"
                                        required
                                    >
                                </div>
                            </div>

                            <div class="comic-form-row">
                                <div class="comic-form-group">
                                    <label for="comic-category">Format / Kategori</label>
                                    <input
                                        type="text"
                                        id="comic-category"
                                        name="category"
                                        list="comic-category-list"
                                        placeholder="Contoh: Manhwa, Manga, Komik"
                                        required
                                    >
                                    <datalist id="comic-category-list">
                                        <option value="Komik"></option>
                                        <option value="Manga"></option>
                                        <option value="Manhwa"></option>
                                        <option value="Manhua"></option>
                                        <option value="Comic"></option>
                                    </datalist>
                                </div>

                                <div class="comic-form-group">
                                    <label for="comic-status">Status Publikasi</label>
                                    <select id="comic-status" name="status" required>
                                        <option value="New">New</option>
                                        <option value="On-going">On-going</option>
                                        <option value="Hiatus">Hiatus</option>
                                        <option value="End">End</option>
                                    </select>
                                </div>
                            </div>

                            <div class="comic-form-group">
                                <label for="comic-genre">Genre</label>
                                <input
                                    type="text"
                                    id="comic-genre"
                                    name="genre"
                                    placeholder="Action, Adventure, Fantasy"
                                    required
                                >
                                <div class="mk-genre-suggestions" id="genre-suggestions">
                                    ${GENRE_SUGGESTIONS.map(g => `
                                        <button type="button" class="mk-genre-suggest-btn" data-genre="${g}">+ ${g}</button>
                                    `).join("")}
                                </div>
                                <small>Pisahkan setiap genre dengan koma atau klik tag di atas.</small>
                            </div>

                            <div class="comic-form-group">
                                <label for="comic-description">Sinopsis / Deskripsi</label>
                                <textarea
                                    id="comic-description"
                                    name="description"
                                    rows="4"
                                    placeholder="Tuliskan deskripsi singkat dan premis komik..."
                                    required
                                ></textarea>
                            </div>

                            <div class="comic-form-group mk-premium-box">
                                <label class="mk-premium-toggle">
                                    <input type="checkbox" id="comic-is-premium" name="is_premium">
                                    <span>Aktifkan Pembatasan Konten Premium</span>
                                </label>
                                <div class="mk-premium-chapters-row" id="comic-free-chapters-row" hidden>
                                    <label for="comic-free-chapters">Jumlah Chapter Gratis Awal</label>
                                    <input
                                        type="number"
                                        id="comic-free-chapters"
                                        name="free_chapters"
                                        min="0"
                                        max="9999"
                                        value="3"
                                    >
                                    <small>Contoh: isi 3 agar Chapter 1–3 gratis dan Chapter 4+ terkunci khusus anggota Premium (isi 0 untuk mengunci semua chapter).</small>
                                </div>
                            </div>

                            <div class="comic-form-row">
                                <div class="comic-form-group">
                                    <label for="comic-color">Warna Identitas</label>
                                    <div class="mk-color-wrap">
                                        <input type="color" id="comic-color" name="color" value="#8b5cf6">
                                        <span class="mk-color-hex" id="comic-color-hex">#8b5cf6</span>
                                    </div>
                                </div>

                                <div class="comic-form-group">
                                    <label for="comic-cover">Cover Komik</label>
                                    <input
                                        type="file"
                                        id="comic-cover"
                                        name="cover"
                                        accept="image/png,image/jpeg,image/webp,image/avif"
                                    >
                                </div>
                            </div>

                            <div class="comic-cover-preview">
                                <img id="comic-cover-preview" alt="Preview cover komik" hidden>
                                <p id="comic-cover-placeholder">
                                    Preview cover akan ditampilkan di sini (PNG, JPG, WEBP, atau AVIF).
                                </p>
                            </div>
                        </div>

                        <div class="comic-form-footer">
                            <button type="button" id="cancel-comic-form" class="mk-btn">Batal</button>
                            <button type="submit" id="save-comic-btn" class="mk-btn mk-btn-primary">Simpan Komik</button>
                        </div>
                    </form>
                </section>
            </div>

            <!-- Modal 2-Kolom Chapter Manager -->
            <div class="chapter-manager-overlay" id="chapter-manager-overlay" hidden>
                <section class="chapter-manager-modal" role="dialog" aria-modal="true" aria-labelledby="chapter-manager-title">
                    <div class="chapter-manager-header">
                        <div>
                            <p class="mk-eyebrow">MANAJEMEN CHAPTER</p>
                            <h2 id="chapter-manager-title">Kelola Chapter</h2>
                        </div>
                        <button type="button" id="close-chapter-manager" class="comic-form-close" aria-label="Tutup">&times;</button>
                    </div>

                    <div class="chapter-manager-body">
                        <section class="chapter-list-section">
                            <div class="chapter-list-header">
                                <h3>Daftar Chapter</h3>
                                <span class="mk-count-pill" id="chapter-modal-count">0 Chapter</span>
                            </div>
                            <div id="chapter-list"></div>
                        </section>

                        <section class="chapter-form-panel">
                            <form id="chapter-form">
                                <h3 id="chapter-form-title">Tambah Chapter Baru</h3>

                                <div class="comic-form-group">
                                    <label for="chapter-number">Nomor Chapter</label>
                                    <input type="text" id="chapter-number" readonly value="Chapter 1">
                                </div>

                                <div class="comic-form-group">
                                    <label for="chapter-pages">Upload Halaman Komik</label>
                                    <input
                                        type="file"
                                        id="chapter-pages"
                                        accept="image/png,image/jpeg,image/webp,image/avif"
                                        multiple
                                        required
                                    >
                                    <small>
                                        Pilih beberapa gambar sekaligus. Kamu dapat mengatur ulang urutan sebelum menyimpan.
                                    </small>
                                </div>

                                <div id="existing-chapter-pages"></div>

                                <input
                                    type="file"
                                    id="replace-chapter-page-input"
                                    accept="image/png,image/jpeg,image/webp,image/avif"
                                    hidden
                                >

                                <div id="chapter-page-preview"></div>

                                <div class="comic-form-footer">
                                    <button type="button" id="cancel-chapter-form" class="mk-btn">Reset Form</button>
                                    <button type="submit" id="save-chapter-btn" class="mk-btn mk-btn-primary">Simpan Chapter</button>
                                </div>
                            </form>
                        </section>
                    </div>
                </section>
            </div>

            <!-- Modal Konfirmasi Kustom -->
            <div class="mk-confirm-overlay" id="mk-confirm-overlay" hidden>
                <div class="mk-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="mk-confirm-title">
                    <h3 id="mk-confirm-title">Konfirmasi</h3>
                    <p id="mk-confirm-message"></p>
                    <div class="mk-confirm-actions">
                        <button type="button" class="mk-btn" id="mk-confirm-cancel">Batal</button>
                        <button type="button" class="mk-btn mk-btn-danger" id="mk-confirm-ok">Hapus</button>
                    </div>
                </div>
            </div>
        </main>
    `;

    const comicContainer = document.getElementById("management-comic-container");
    const searchInput = document.getElementById("comic-search");
    const categoryFilter = document.getElementById("comic-category-filter");
    const verificationFilter = document.getElementById("comic-verification-filter");
    const sortSelect = document.getElementById("comic-sort");
    const statusTabs = document.getElementById("status-tabs");
    const viewGridBtn = document.getElementById("view-grid-btn");
    const viewTableBtn = document.getElementById("view-table-btn");

    const formOverlay = document.getElementById("comic-form-overlay");
    const comicForm = document.getElementById("comic-form");
    const saveComicBtn = document.getElementById("save-comic-btn");
    const colorInput = document.getElementById("comic-color");
    const colorHexLabel = document.getElementById("comic-color-hex");
    const coverInput = document.getElementById("comic-cover");
    const coverPreview = document.getElementById("comic-cover-preview");
    const coverPlaceholder = document.getElementById("comic-cover-placeholder");

    const chapterOverlay = document.getElementById("chapter-manager-overlay");
    const chapterList = document.getElementById("chapter-list");
    const chapterForm = document.getElementById("chapter-form");
    const saveChapterBtn = document.getElementById("save-chapter-btn");
    const chapterNumberInput = document.getElementById("chapter-number");
    const chapterPagesInput = document.getElementById("chapter-pages");
    const chapterPagePreview = document.getElementById("chapter-page-preview");
    const replaceChapterPageInput = document.getElementById("replace-chapter-page-input");

    const confirmOverlay = document.getElementById("mk-confirm-overlay");
    const confirmTitleEl = document.getElementById("mk-confirm-title");
    const confirmMessageEl = document.getElementById("mk-confirm-message");
    const confirmCancelBtn = document.getElementById("mk-confirm-cancel");
    const confirmOkBtn = document.getElementById("mk-confirm-ok");

    function showConfirmModal(title, message, okLabel = "Hapus") {
        return new Promise(resolve => {
            confirmTitleEl.textContent = title;
            confirmMessageEl.textContent = message;
            confirmOkBtn.textContent = okLabel;
            confirmOverlay.hidden = false;

            function cleanup(result) {
                confirmOverlay.hidden = true;
                confirmCancelBtn.removeEventListener("click", onCancel);
                confirmOkBtn.removeEventListener("click", onConfirm);
                confirmOverlay.removeEventListener("click", onBackdrop);
                resolve(result);
            }

            const onCancel = () => cleanup(false);
            const onConfirm = () => cleanup(true);
            const onBackdrop = e => {
                if (e.target === confirmOverlay) cleanup(false);
            };

            confirmCancelBtn.addEventListener("click", onCancel);
            confirmOkBtn.addEventListener("click", onConfirm);
            confirmOverlay.addEventListener("click", onBackdrop);
        });
    }

    async function loadChapters(comicId) {
        const response = await fetch(`${apiBase}/api/chapters?comic_id=${encodeURIComponent(comicId)}&creator_id=${encodeURIComponent(creatorId)}`);
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Gagal mengambil data chapter.");
        }
        if (!Array.isArray(result.data)) {
            throw new Error("Format data chapter tidak valid.");
        }

        allChapters = result.data.map(chapter => ({
            id: Number(chapter.id),
            comicId: Number(chapter.comic_id),
            number: Number(chapter.chapter_number),
            releaseDate: chapter.release_date,
            comicName: chapter.comic_name
        }));

        return allChapters;
    }

    async function loadChapterPages(chapterId) {
        const response = await fetch(`${apiBase}/api/chapter-pages?chapter_id=${encodeURIComponent(chapterId)}&user_id=${encodeURIComponent(creatorId)}`);
        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Gagal mengambil halaman chapter.");
        }
        if (!Array.isArray(result.data)) {
            throw new Error("Format data halaman tidak valid.");
        }

        return result.data.map(page => ({
            id: Number(page.id),
            chapterId: Number(page.chapter_id),
            number: Number(page.page_number),
            filePath: page.file_path
        }));
    }

    function updateStatistics() {
        const total = myComics.length;
        const totalChapters = myComics.reduce((sum, c) => sum + (Number(c.chapter) || 0), 0);
        const rated = myComics.map(c => Number(c.rating) || 0).filter(r => r > 0);
        const avgRating = rated.length ? rated.reduce((a, b) => a + b, 0) / rated.length : 0;

        const counts = {
            all: total,
            new: 0,
            ongoing: 0,
            hiatus: 0,
            end: 0,
            inactive: 0
        };

        myComics.forEach(c => {
            if (!c.isActive) {
                counts.inactive += 1;
                return;
            }
            const key = normalizeStatusKey(c.status);
            counts[key] += 1;
        });

        document.getElementById("total-comics").textContent = total.toLocaleString("id-ID");
        document.getElementById("total-comics-hint").textContent =
            total > 0 ? `${counts.ongoing + counts.new} aktif · ${counts.end} selesai` : "Belum ada komik dibuat";

        document.getElementById("total-chapters-stat").textContent = totalChapters.toLocaleString("id-ID");
        document.getElementById("total-chapters-hint").textContent =
            total > 0 ? `Rata-rata ${(totalChapters / total).toFixed(1)} ch/judul` : "Akumulasi seluruh judul";

        document.getElementById("avg-rating-stat").textContent = avgRating.toFixed(2);
        document.getElementById("avg-rating-hint").textContent =
            rated.length > 0 ? `Dari ${rated.length} judul ber-rating` : "Belum ada penilaian";

        const activeCount = counts.new + counts.ongoing;
        const verifCounts = myComics.reduce((acc, c) => {
            const key = normalizeVerificationStatus(c.verificationStatus);
            acc[key] = (acc[key] || 0) + 1;
            return acc;
        }, { Pending: 0, Approved: 0, Rejected: 0 });
        document.getElementById("active-status-stat").textContent = `${verifCounts.Approved} Tayang`;
        document.getElementById("active-status-hint").textContent =
            `${verifCounts.Pending} Menunggu · ${verifCounts.Rejected} Ditolak · ${activeCount} Aktif`;

        document.getElementById("tab-count-all").textContent = counts.all;
        document.getElementById("tab-count-new").textContent = counts.new;
        document.getElementById("tab-count-ongoing").textContent = counts.ongoing;
        document.getElementById("tab-count-hiatus").textContent = counts.hiatus;
        document.getElementById("tab-count-end").textContent = counts.end;
        document.getElementById("tab-count-inactive").textContent = counts.inactive;
    }

    function renderLoadingSkeleton() {
        comicContainer.innerHTML = `
            <div class="mk-skeleton-grid">
                <div class="mk-skeleton-card"></div>
                <div class="mk-skeleton-card"></div>
                <div class="mk-skeleton-card"></div>
            </div>
        `;
    }

    function renderEmptyState() {
        if (myComics.length === 0) {
            comicContainer.innerHTML = `
                <div class="mk-empty">
                    <div class="mk-empty-icon">${ICONS.book}</div>
                    <h3>Belum Ada Komik Diterbitkan</h3>
                    <p>
                        Mulai bangun katalog komikmu di ComicID. Tambahkan judul komik pertama, lengkapi cover, lalu unggah chapter pertamamu.
                    </p>
                    <div class="mk-onboarding-steps">
                        <div class="mk-step-item">
                            <span class="mk-step-num">1</span>
                            <strong>Info &amp; Sinopsis</strong>
                            <span>Tulis judul, format, genre, dan premis cerita.</span>
                        </div>
                        <div class="mk-step-item">
                            <span class="mk-step-num">2</span>
                            <strong>Cover Komik</strong>
                            <span>Pasang sampul menarik agar mudah ditemukan pembaca.</span>
                        </div>
                        <div class="mk-step-item">
                            <span class="mk-step-num">3</span>
                            <strong>Rilis Chapter</strong>
                            <span>Unggah halaman gambar dan atur urutannya.</span>
                        </div>
                    </div>
                    <button type="button" class="mk-btn mk-btn-primary" id="empty-add-comic-btn">
                        ${ICONS.plus}
                        <span>Buat Komik Pertamamu</span>
                    </button>
                </div>
            `;
            document.getElementById("empty-add-comic-btn")?.addEventListener("click", openAddForm);
            return;
        }

        comicContainer.innerHTML = `
            <div class="mk-empty">
                <div class="mk-empty-icon">${ICONS.search}</div>
                <h3>Tidak Ada Komik yang Cocok</h3>
                <p>Coba ubah kata kunci pencarian, tab status, atau filter format komik.</p>
                <button type="button" class="mk-btn" id="reset-filters-btn">Reset Filter</button>
            </div>
        `;
        document.getElementById("reset-filters-btn")?.addEventListener("click", () => {
            searchInput.value = "";
            categoryFilter.value = "all";
            verificationFilterValue = "all";
            if (verificationFilter) verificationFilter.value = "all";
            sortValue = "newest";
            sortSelect.value = "newest";
            setStatusTab("all");
        });
    }

    function renderCoverVisual(comic, fallbackClass = "mk-cover-fallback") {
        const accent = escapeHTML(comic.color || "#7c3aed");
        const initial = escapeHTML(String(comic.title || "C").trim().slice(0, 1).toUpperCase());

        if (comic.cover) {
            return `
                <img
                    src="${escapeHTML(comic.cover)}"
                    alt="Cover ${escapeHTML(comic.title)}"
                    onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='flex';"
                >
                <div class="${fallbackClass}" style="display:none; --card-accent:${accent};">
                    ${ICONS.book}
                    <span>${escapeHTML(comic.title || initial)}</span>
                </div>
            `;
        }

        return `
            <div class="${fallbackClass}" style="--card-accent:${accent};">
                ${ICONS.book}
                <span>${escapeHTML(comic.title || initial)}</span>
            </div>
        `;
    }

    function renderComics(comicList) {
        updateStatistics();
        document.getElementById("comic-count").textContent = `${comicList.length} Komik`;

        if (isLoading) {
            renderLoadingSkeleton();
            return;
        }

        if (comicList.length === 0) {
            renderEmptyState();
            return;
        }

        if (viewMode === "table") {
            comicContainer.innerHTML = `
                <div class="mk-table-wrap">
                    <table class="mk-table">
                        <thead>
                            <tr>
                                <th>Komik</th>
                                <th>Format</th>
                                <th>Status</th>
                                <th>Verifikasi</th>
                                <th>Genre</th>
                                <th>Chapter</th>
                                <th>Rating</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${comicList.map(comic => {
                                const genres = Array.isArray(comic.genre) && comic.genre.length
                                    ? comic.genre.slice(0, 2).join(", ")
                                    : "-";
                                const verif = getVerificationMeta(comic.verificationStatus);
                                const verifNote = String(comic.verificationNote || "").trim();
                                const coverSrc = resolveAssetUrl(comic.cover);
                                return `
                                    <tr>
                                        <td>
                                            <div class="mk-table-comic">
                                                <div class="mk-table-thumb">
                                                    ${coverSrc
                                                        ? `<img src="${escapeHTML(coverSrc)}" alt="" onerror="this.style.display='none'">`
                                                        : ICONS.book}
                                                </div>
                                                <div>
                                                    <a href="comic.html?id=${encodeURIComponent(comic.id)}" class="mk-table-title">
                                                        ${escapeHTML(comic.title)}
                                                    </a>
                                                    <div class="mk-table-sub">
                                                        ${escapeHTML(comic.author)}
                                                        ${comic.isPremium ? `<span class="mk-premium-pill">Premium (${Number(comic.freeChapters) > 0 ? `Gratis 1–${Number(comic.freeChapters)}` : "Semua Terkunci"})</span>` : ""}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td><span class="mk-badge mk-badge-category">${escapeHTML(comic.category || "-")}</span></td>
                                        <td><span class="mk-badge ${comic.isActive ? `mk-badge-status ${getStatusBadgeClass(comic.status)}` : "mk-badge-inactive"}">${escapeHTML(comic.isActive ? comic.status : "Nonaktif")}</span></td>
                                        <td>
                                            <span class="mk-verif-badge ${verif.cls}" ${verifNote ? `title="${escapeHTML(verifNote)}"` : ""}>
                                                ${verif.icon} ${verif.label}
                                            </span>
                                            ${verif.key === "Rejected" && verifNote
                                                ? `<div class="mk-table-verif-note">${escapeHTML(verifNote)}</div>`
                                                : ""}
                                        </td>
                                        <td>${escapeHTML(genres)}</td>
                                        <td><strong>${Number(comic.chapter) || 0}</strong> ch</td>
                                        <td>
                                            <span class="mk-star">${ICONS.starSm}</span>
                                            ${Number(comic.rating || 0).toFixed(2)}
                                        </td>
                                        <td>
                                            <div class="mk-table-actions">
                                                ${verif.key === "Rejected" ? `
                                                    <button type="button" class="mk-btn mk-btn-sm mk-btn-resubmit" data-action="resubmit" data-comic-id="${escapeHTML(comic.id)}" title="Ajukan verifikasi ulang ke Admin">
                                                        ${ICONS.refresh} Ajukan Ulang
                                                    </button>
                                                ` : ""}
                                                <button type="button" class="mk-btn mk-btn-sm mk-btn-primary" data-action="chapter" data-comic-id="${escapeHTML(comic.id)}">
                                                    Chapter
                                                </button>
                                                <button type="button" class="mk-btn mk-btn-sm" data-action="edit" data-comic-id="${escapeHTML(comic.id)}" title="Edit komik">
                                                    ${ICONS.edit}
                                                </button>
                                                <a class="mk-btn mk-btn-sm" href="analisisKreator.html?comic_id=${encodeURIComponent(comic.id)}" title="Analisis komik">
                                                    ${ICONS.chart}
                                                </a>
                                                <button
                                                    type="button"
                                                    class="mk-btn mk-btn-sm ${comic.isActive ? "mk-btn-danger" : "mk-btn-success"}"
                                                    data-action="toggle-active"
                                                    data-comic-id="${escapeHTML(comic.id)}"
                                                    title="${comic.isActive ? "Nonaktifkan komik" : "Aktifkan komik"}"
                                                >
                                                    ${comic.isActive ? ICONS.eyeOff : ICONS.eye}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                `;
                            }).join("")}
                        </tbody>
                    </table>
                </div>
            `;
            return;
        }

        comicContainer.innerHTML = `
            <div class="mk-comic-grid">
                ${comicList.map(comic => {
                    const genreList = Array.isArray(comic.genre) ? comic.genre : parseList(comic.genre);
                    const visibleGenres = genreList.slice(0, 3);
                    const extraGenreCount = Math.max(0, genreList.length - 3);
                    const verif = getVerificationMeta(comic.verificationStatus);
                    const verifNote = String(comic.verificationNote || "").trim();
                    const visualComic = { ...comic, cover: resolveAssetUrl(comic.cover) };

                    return `
                        <article class="mk-comic-card">
                            <div class="mk-comic-cover">
                                ${renderCoverVisual(visualComic)}
                                <div class="mk-cover-badges">
                                    <span class="mk-badge mk-badge-category">${escapeHTML(comic.category || "Komik")}</span>
                                    <span class="mk-badge mk-badge-status ${getStatusBadgeClass(comic.status)}">${escapeHTML(comic.status)}</span>
                                    ${!comic.isActive ? `<span class="mk-badge mk-badge-inactive">Nonaktif</span>` : ""}
                                </div>
                            </div>

                            <div class="mk-comic-body">
                                <div class="mk-verif-row">
                                    <span class="mk-verif-badge ${verif.cls}">${verif.icon} ${verif.label}</span>
                                    ${comic.isPremium ? `<span class="mk-premium-pill">${Number(comic.freeChapters) > 0 ? `Premium · Gratis 1–${Number(comic.freeChapters)}` : "Eksklusif Premium"}</span>` : ""}
                                    ${comic.verifiedAt ? `<span class="mk-verif-date">${escapeHTML(comic.verifiedAt.slice(0, 10))}</span>` : ""}
                                </div>

                                <h3 class="mk-comic-title">
                                    <a href="comic.html?id=${encodeURIComponent(comic.id)}">${escapeHTML(comic.title)}</a>
                                </h3>
                                <p class="mk-comic-author">${escapeHTML(comic.author)}</p>

                                ${verif.key === "Rejected" ? `
                                    <div class="mk-verif-feedback is-rejected">
                                        <strong>Catatan Revisi Admin:</strong>
                                        <span>${escapeHTML(verifNote || "Periksa kembali kelengkapan cover, sinopsis, dan chapter.")}</span>
                                    </div>
                                ` : verif.key === "Pending" ? `
                                    <div class="mk-verif-feedback is-pending">
                                        <span>Menunggu peninjauan Admin sebelum tayang ke pembaca.</span>
                                    </div>
                                ` : ""}

                                <div class="mk-genre-row">
                                    ${visibleGenres.length > 0
                                        ? visibleGenres.map(g => `<span class="mk-genre-chip">${escapeHTML(g)}</span>`).join("") +
                                          (extraGenreCount > 0 ? `<span class="mk-genre-chip">+${extraGenreCount}</span>` : "")
                                        : `<span class="mk-genre-chip">Umum</span>`}
                                </div>

                                <div class="mk-comic-meta">
                                    <span>${ICONS.layers} ${Number(comic.chapter) || 0} Chapter</span>
                                    <span><span class="mk-star">${ICONS.starSm}</span> ${Number(comic.rating || 0).toFixed(2)}</span>
                                </div>

                                <div class="mk-card-actions">
                                    ${verif.key === "Rejected" ? `
                                        <button
                                            type="button"
                                            class="mk-btn mk-btn-resubmit mk-btn-sm"
                                            data-action="resubmit"
                                            data-comic-id="${escapeHTML(comic.id)}"
                                        >
                                            ${ICONS.refresh} Ajukan Verifikasi Ulang
                                        </button>
                                    ` : ""}
                                    <button
                                        type="button"
                                        class="mk-btn mk-btn-primary mk-btn-sm"
                                        data-action="chapter"
                                        data-comic-id="${escapeHTML(comic.id)}"
                                    >
                                        ${ICONS.layers} Kelola Chapter
                                    </button>
                                    <div class="mk-card-actions-row">
                                        <button
                                            type="button"
                                            class="mk-btn mk-btn-sm"
                                            data-action="edit"
                                            data-comic-id="${escapeHTML(comic.id)}"
                                        >
                                            ${ICONS.edit}<span>Edit</span>
                                        </button>
                                        <a
                                            class="mk-btn mk-btn-sm"
                                            href="analisisKreator.html?comic_id=${encodeURIComponent(comic.id)}"
                                        >
                                            ${ICONS.chart}<span>Analisis</span>
                                        </a>
                                    </div>
                                    <button
                                        type="button"
                                        class="mk-btn mk-btn-sm ${comic.isActive ? "mk-btn-danger" : "mk-btn-success"}"
                                        data-action="toggle-active"
                                        data-comic-id="${escapeHTML(comic.id)}"
                                    >
                                        ${comic.isActive ? `${ICONS.eyeOff}<span>Nonaktifkan Komik</span>` : `${ICONS.eye}<span>Aktifkan Komik</span>`}
                                    </button>
                                </div>
                            </div>
                        </article>
                    `;
                }).join("")}
            </div>
        `;
    }

    function filterComics() {
        const keyword = searchInput.value.toLowerCase().trim();
        const selectedCategory = categoryFilter.value.toLowerCase();

        const filtered = myComics.filter(comic => {
            const title = String(comic.title || "").toLowerCase();
            const author = String(comic.author || "").toLowerCase();
            const genres = (Array.isArray(comic.genre) ? comic.genre.join(" ") : String(comic.genre || "")).toLowerCase();
            const matchesSearch = !keyword || title.includes(keyword) || author.includes(keyword) || genres.includes(keyword);

            const statusKey = normalizeStatusKey(comic.status);
            const filterStatusKey = statusFilterValue === "all" ? "all" : normalizeStatusKey(statusFilterValue);
            const matchesStatus = filterStatusKey === "inactive"
                ? !comic.isActive
                : filterStatusKey === "all" || (comic.isActive && statusKey === filterStatusKey);

            const cat = String(comic.category || "").toLowerCase();
            const matchesCategory = selectedCategory === "all" || cat === selectedCategory;

            const verifKey = normalizeVerificationStatus(comic.verificationStatus);
            const matchesVerif = verificationFilterValue === "all" || verifKey === verificationFilterValue;

            return matchesSearch && matchesStatus && matchesCategory && matchesVerif;
        });

        filtered.sort((a, b) => {
            if (sortValue === "title-asc") {
                return String(a.title || "").localeCompare(String(b.title || ""), "id");
            }
            if (sortValue === "chapters-desc") {
                return (Number(b.chapter) || 0) - (Number(a.chapter) || 0);
            }
            if (sortValue === "rating-desc") {
                return (Number(b.rating) || 0) - (Number(a.rating) || 0);
            }
            return Number(b.id) - Number(a.id);
        });

        renderComics(filtered);
    }

    function setStatusTab(statusVal) {
        statusFilterValue = statusVal;
        statusTabs.querySelectorAll(".mk-tab-btn").forEach(btn => {
            btn.classList.toggle("active", btn.dataset.status === statusVal);
        });
        filterComics();
    }

    async function toggleComicActiveStatus(comicId) {
        comicId = Number(comicId);
        const comic = myComics.find(item => Number(item.id) === comicId && Number(item.creatorId) === Number(creatorId));

        if (!comic) {
            showToast("Komik tidak ditemukan atau bukan milikmu.", "error");
            return;
        }

        const nextIsActive = !comic.isActive;
        const confirmed = await showConfirmModal(
            nextIsActive ? "Aktifkan Komik?" : "Nonaktifkan Komik?",
            nextIsActive
                ? `Aktifkan kembali komik "${comic.title}" agar dapat ditampilkan dan dibaca kembali oleh pengguna?`
                : `Nonaktifkan komik "${comic.title}"? Komik akan disembunyikan dari katalog dan tidak dapat dibaca (termasuk oleh anggota Premium), tetapi bookmark, histori, dan chapter tetap tersimpan.`,
            nextIsActive ? "Aktifkan" : "Nonaktifkan"
        );

        if (!confirmed) return;

        try {
            const response = await fetch(`${apiBase}/api/comics/status`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: comicId,
                    creator_id: creatorId,
                    is_active: nextIsActive
                })
            });
            const apiResult = await response.json();

            if (!response.ok || !apiResult.success) {
                throw new Error(apiResult.message || "Gagal mengubah status komik.");
            }

            myComics = myComics.map(item =>
                Number(item.id) === comicId ? { ...item, isActive: nextIsActive } : item
            );
            allComics = allComics.map(item =>
                Number(item.id) === comicId ? { ...item, isActive: nextIsActive } : item
            );

            filterComics();
            showToast(`Komik "${comic.title}" berhasil ${nextIsActive ? "diaktifkan" : "dinonaktifkan"}.`, "success");
        } catch (error) {
            console.error("Gagal mengubah status komik:", error);
            showToast("Perubahan status komik gagal: " + error.message, "error");
        }
    }

    async function resubmitComic(comicId) {
        comicId = Number(comicId);
        const comic = myComics.find(item => Number(item.id) === comicId && Number(item.creatorId) === Number(creatorId));
        if (!comic) {
            showToast("Komik tidak ditemukan atau bukan milikmu.", "error");
            return;
        }

        const confirmed = await showConfirmModal(
            "Ajukan Verifikasi Ulang?",
            `Pastikan kamu sudah memperbaiki catatan revisi Admin pada komik "${comic.title}".\n\nKomik akan masuk kembali ke antrean verifikasi Admin (Menunggu Verifikasi).`,
            "Ajukan Ulang"
        );
        if (!confirmed) return;

        try {
            const payload = {
                id: comic.id,
                creator_id: creatorId,
                id_kreator: creatorId,
                title: comic.title,
                author: comic.author || "",
                description: comic.description || "",
                studio: JSON.stringify(Array.isArray(comic.studio) ? comic.studio : parseList(comic.studio)),
                category: comic.category || "Komik",
                genre: JSON.stringify(Array.isArray(comic.genre) ? comic.genre : parseList(comic.genre)),
                color: comic.color || "#8b5cf6",
                status: comic.status || "On-going",
                cover: comic.cover || "",
                category_ids: resolveCategoryIds(comic.genre),
                resubmit: true
            };

            const response = await fetch(`${apiBase}/api/comics/detail?id=${encodeURIComponent(comicId)}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            const apiResult = await response.json();
            if (!response.ok || !apiResult.success) {
                throw new Error(apiResult.message || "Gagal mengajukan verifikasi ulang.");
            }

            await loadComics();
            showToast(`Komik "${comic.title}" berhasil diajukan ulang untuk verifikasi Admin.`, "success");
        } catch (error) {
            console.error("Gagal mengajukan ulang komik:", error);
            showToast("Gagal mengajukan ulang: " + error.message, "error");
        }
    }

    function updateFormVerificationBanner(comic) {
        const banner = document.getElementById("comic-verif-banner");
        if (!banner) return;
        if (!comic) {
            banner.hidden = false;
            banner.className = "mk-form-verif-banner is-info";
            banner.innerHTML = `<strong>Info Verifikasi:</strong> Komik baru akan berstatus <em>Menunggu Verifikasi</em> dan otomatis tayang ke pembaca setelah disetujui Admin.`;
            saveComicBtn.textContent = "Simpan & Ajukan Verifikasi";
            return;
        }
        const verif = getVerificationMeta(comic.verificationStatus);
        if (verif.key === "Rejected") {
            banner.hidden = false;
            banner.className = "mk-form-verif-banner is-rejected";
            banner.innerHTML = `<strong>Ditolak Admin:</strong> ${escapeHTML(comic.verificationNote || "Periksa kembali kelengkapan komik.")}<br><small>Menyimpan perubahan akan otomatis mengajukan komik ini untuk verifikasi ulang.</small>`;
            saveComicBtn.textContent = "Simpan & Ajukan Ulang";
        } else if (verif.key === "Pending") {
            banner.hidden = false;
            banner.className = "mk-form-verif-banner is-pending";
            banner.innerHTML = `<strong>Menunggu Verifikasi:</strong> Komik ini sedang dalam antrean peninjauan Admin.`;
            saveComicBtn.textContent = "Simpan Perubahan";
        } else {
            banner.hidden = true;
            banner.innerHTML = "";
            saveComicBtn.textContent = "Simpan Perubahan";
        }
    }

    function syncPremiumFieldVisibility() {
        const premCheckbox = document.getElementById("comic-is-premium");
        const freeRow = document.getElementById("comic-free-chapters-row");
        const freeInput = document.getElementById("comic-free-chapters");
        if (!premCheckbox || !freeRow || !freeInput) return;
        const enabled = Boolean(premCheckbox.checked);
        freeRow.hidden = !enabled;
        freeInput.disabled = !enabled;
    }

    document.getElementById("comic-is-premium")?.addEventListener("change", syncPremiumFieldVisibility);

    function openAddForm() {
        editingComicId = null;
        selectedCover = "";
        comicForm.reset();

        const premCheckbox = document.getElementById("comic-is-premium");
        const freeInput = document.getElementById("comic-free-chapters");
        if (premCheckbox) premCheckbox.checked = false;
        if (freeInput) freeInput.value = "3";
        syncPremiumFieldVisibility();

        document.getElementById("comic-form-title").textContent = "Tambah Komik";
        colorInput.value = "#8b5cf6";
        colorHexLabel.textContent = "#8b5cf6";

        coverPreview.src = "";
        coverPreview.hidden = true;
        coverPlaceholder.hidden = false;
        updateFormVerificationBanner(null);
        formOverlay.hidden = false;
    }

    function openEditForm(comicId) {
        const comic = myComics.find(item => Number(item.id) === Number(comicId));
        if (!comic) return;

        editingComicId = Number(comic.id);
        selectedCover = comic.cover || "";

        document.getElementById("comic-form-title").textContent = "Edit Komik";
        document.getElementById("comic-title").value = comic.title || "";
        document.getElementById("comic-author").value = comic.author || "";
        document.getElementById("comic-studio").value = Array.isArray(comic.studio)
            ? comic.studio.join(", ")
            : comic.studio || "";
        document.getElementById("comic-category").value = comic.category === "-" ? "" : (comic.category || "");
        document.getElementById("comic-status").value = comic.status || "On-going";
        document.getElementById("comic-genre").value = Array.isArray(comic.genre)
            ? comic.genre.join(", ")
            : comic.genre || "";
        document.getElementById("comic-description").value = comic.description || "";

        const premCheckbox = document.getElementById("comic-is-premium");
        const freeInput = document.getElementById("comic-free-chapters");
        if (premCheckbox) premCheckbox.checked = Boolean(comic.isPremium);
        if (freeInput) freeInput.value = String(Math.max(0, Number(comic.freeChapters ?? 3) || 0));
        syncPremiumFieldVisibility();

        const validColor = /^#[0-9a-fA-F]{6}$/.test(comic.color || "") ? comic.color : "#8b5cf6";
        colorInput.value = validColor;
        colorHexLabel.textContent = validColor;

        const resolvedCover = resolveAssetUrl(selectedCover);
        if (resolvedCover) {
            coverPreview.src = resolvedCover;
            coverPreview.hidden = false;
            coverPlaceholder.hidden = true;
        } else {
            coverPreview.hidden = true;
            coverPlaceholder.hidden = false;
        }

        coverInput.value = "";
        updateFormVerificationBanner(comic);
        formOverlay.hidden = false;
    }

    function closeForm() {
        formOverlay.hidden = true;
        comicForm.reset();
        editingComicId = null;
        selectedCover = "";
        coverPreview.src = "";
        coverPreview.hidden = true;
        coverPlaceholder.hidden = false;
    }

    function fileToDataURL(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(file);
        });
    }

    async function openChapterManager(comicId) {
        const comic = myComics.find(item => Number(item.id) === Number(comicId));
        if (!comic) return;

        selectedComicId = Number(comic.id);
        document.getElementById("chapter-manager-title").textContent = `Chapter — ${comic.title}`;
        chapterOverlay.hidden = false;

        chapterList.innerHTML = `<div class="chapter-empty">Memuat daftar chapter...</div>`;
        resetChapterForm();

        try {
            await loadChapters(selectedComicId);
            renderChapterList();
            resetChapterForm();
        } catch (error) {
            chapterList.innerHTML = `<div class="chapter-empty">${escapeHTML(error.message)}</div>`;
            showToast(error.message, "error");
        }
    }

    function renderChapterList() {
        const chapters = allChapters
            .filter(chapter => Number(chapter.comicId) === selectedComicId)
            .sort((a, b) => a.number - b.number);

        document.getElementById("chapter-modal-count").textContent = `${chapters.length} Chapter`;

        if (chapters.length === 0) {
            chapterList.innerHTML = `<div class="chapter-empty">Belum ada chapter untuk komik ini.</div>`;
            return;
        }

        chapterList.innerHTML = chapters.map(chapter => {
            const releaseDate = chapter.releaseDate
                ? new Date(chapter.releaseDate).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "short",
                    year: "numeric"
                })
                : "-";

            return `
                <article class="chapter-list-item">
                    <div class="chapter-list-info">
                        <strong>Chapter ${escapeHTML(chapter.number)}</strong>
                        <span>Rilis: ${escapeHTML(releaseDate)}</span>
                    </div>

                    <div class="chapter-list-actions">
                        <a
                            class="mk-btn mk-btn-sm"
                            href="reader.html?id=${encodeURIComponent(selectedComicId)}&ep=${encodeURIComponent(chapter.number)}"
                            title="Buka di Reader"
                        >
                            ${ICONS.eye}
                        </a>
                        <button
                            type="button"
                            class="mk-btn mk-btn-sm"
                            data-action="edit-chapter"
                            data-chapter-id="${chapter.id}"
                            title="Edit halaman chapter"
                        >
                            ${ICONS.edit}
                        </button>
                        <button
                            type="button"
                            class="mk-btn mk-btn-sm mk-btn-danger"
                            data-action="delete-chapter"
                            data-chapter-id="${chapter.id}"
                            title="Hapus chapter"
                        >
                            ${ICONS.trash}
                        </button>
                    </div>
                </article>
            `;
        }).join("");
    }

    async function deleteChapter(chapterId) {
        const chapter = allChapters.find(item =>
            Number(item.id) === Number(chapterId) &&
            Number(item.comicId) === Number(selectedComicId)
        );
        if (!chapter) {
            showToast("Chapter tidak ditemukan.", "error");
            return;
        }

        const comic = myComics.find(item => Number(item.id) === Number(selectedComicId));
        if (!comic) {
            showToast("Komik tidak ditemukan.", "error");
            return;
        }

        const confirmed = await showConfirmModal(
            `Hapus Chapter ${chapter.number}?`,
            `Apakah kamu yakin ingin menghapus Chapter ${chapter.number} dari komik "${comic.title}"?`
        );
        if (!confirmed) return;

        try {
            const response = await fetch(`${apiBase}/api/chapters/detail?id=${encodeURIComponent(chapterId)}`, {
                method: "DELETE"
            });
            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Gagal menghapus chapter.");
            }

            await loadChapters(selectedComicId);

            const totalChapters = allChapters.filter(item => Number(item.comicId) === Number(selectedComicId)).length;
            myComics.forEach(item => {
                if (Number(item.id) === Number(selectedComicId)) {
                    item.chapter = totalChapters;
                }
            });
            allComics.forEach(item => {
                if (Number(item.id) === Number(selectedComicId)) {
                    item.chapter = totalChapters;
                }
            });

            renderChapterList();
            filterComics();
            showToast(result.message || `Chapter ${chapter.number} berhasil dihapus.`, "success");
        } catch (error) {
            console.error("Gagal menghapus chapter:", error);
            showToast(error.message || "Terjadi kesalahan saat menghapus chapter.", "error");
        }
    }

    async function editChapter(chapterId) {
        const chapter = allChapters.find(item => Number(item.id) === Number(chapterId));
        if (!chapter) {
            showToast("Chapter tidak ditemukan.", "error");
            return;
        }

        try {
            resetChapterForm();
            editingChapterId = Number(chapterId);
            existingPages = await loadChapterPages(chapterId);
            removedPageIds = [];
            replacedPages = new Map();

            document.getElementById("chapter-form-title").textContent = `Edit Chapter ${chapter.number}`;
            chapterNumberInput.value = `Chapter ${chapter.number}`;
            renderExistingPages();
            chapterForm.scrollIntoView({ behavior: "smooth", block: "start" });
        } catch (error) {
            console.error("Gagal membuka edit chapter:", error);
            showToast(error.message || "Gagal membuka edit chapter.", "error");
        }
    }

    chapterList.addEventListener("click", async event => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;

        const chapterId = Number(button.dataset.chapterId);
        if (button.dataset.action === "delete-chapter") {
            await deleteChapter(chapterId);
        }
        if (button.dataset.action === "edit-chapter") {
            await editChapter(chapterId);
        }
    });

    function resetChapterForm() {
        chapterForm.reset();
        pendingUploadChapterId = null;
        editingChapterId = null;

        pendingPages.forEach(page => URL.revokeObjectURL(page.previewUrl));
        pendingPages = [];

        replacedPages.forEach(page => URL.revokeObjectURL(page.previewUrl));
        replacedPages.clear();
        selectedPageToReplace = null;
        replaceChapterPageInput.value = "";

        existingPages = [];
        removedPageIds = [];

        chapterPagesInput.value = "";
        chapterPagePreview.innerHTML = "";

        const existingPageContainer = document.getElementById("existing-chapter-pages");
        if (existingPageContainer) existingPageContainer.innerHTML = "";

        document.getElementById("chapter-form-title").textContent = "Tambah Chapter Baru";

        const existingChapters = allChapters.filter(chapter => Number(chapter.comicId) === selectedComicId);
        const highestChapterNumber = existingChapters.reduce(
            (highest, chapter) => Math.max(highest, Number(chapter.number) || 0),
            0
        );
        chapterNumberInput.value = `Chapter ${highestChapterNumber + 1}`;
    }

    function closeChapterManager() {
        chapterOverlay.hidden = true;
        selectedComicId = null;
        resetChapterForm();
    }

    function renderPagePreview() {
        if (pendingPages.length === 0) {
            chapterPagePreview.innerHTML = "";
            return;
        }

        chapterPagePreview.innerHTML = pendingPages.map((page, index) => `
            <div class="chapter-page-item">
                <img src="${page.previewUrl}" alt="Halaman ${index + 1}">
                <div class="chapter-page-info">
                    <strong>Halaman ${index + 1}</strong>
                    <span>${escapeHTML(page.name)}</span>
                </div>
                <div class="chapter-page-actions">
                    <button type="button" data-page-action="up" data-index="${index}" ${index === 0 ? "disabled" : ""}>↑</button>
                    <button type="button" data-page-action="down" data-index="${index}" ${index === pendingPages.length - 1 ? "disabled" : ""}>↓</button>
                    <button type="button" data-page-action="remove" data-index="${index}">Hapus</button>
                </div>
            </div>
        `).join("");
    }

    function renderExistingPages() {
        const existingPageContainer = document.getElementById("existing-chapter-pages");
        if (!existingPageContainer) return;

        const visiblePages = existingPages.filter(page => !removedPageIds.includes(Number(page.id)));
        if (visiblePages.length === 0) {
            existingPageContainer.innerHTML = `<p class="chapter-empty">Belum ada halaman tersimpan.</p>`;
            return;
        }

        existingPageContainer.innerHTML = visiblePages.map(page => {
            const replacement = replacedPages.get(Number(page.id));
            const imageSource = replacement
                ? replacement.previewUrl
                : `${apiBase}/storage/${page.filePath.replace(/^\/?storage\//, "")}`;

            return `
                <div class="chapter-page-item">
                    <img src="${escapeHTML(imageSource)}" alt="Halaman ${page.number}">
                    <div class="chapter-page-info">
                        <strong>Halaman ${page.number}</strong>
                        <span>${replacement ? "Gambar pengganti dipilih" : "Tersimpan di server"}</span>
                    </div>
                    <div class="chapter-page-actions">
                        <button type="button" data-existing-action="replace" data-page-id="${page.id}">Ganti</button>
                        <button type="button" data-existing-action="remove" data-page-id="${page.id}">Hapus</button>
                    </div>
                </div>
            `;
        }).join("");
    }

    document.getElementById("existing-chapter-pages").addEventListener("click", event => {
        const button = event.target.closest("button[data-existing-action]");
        if (!button) return;

        const pageId = Number(button.dataset.pageId);
        const action = button.dataset.existingAction;

        if (action === "replace") {
            selectedPageToReplace = pageId;
            replaceChapterPageInput.click();
        }
        if (action === "remove") {
            const replacement = replacedPages.get(pageId);
            if (replacement) {
                URL.revokeObjectURL(replacement.previewUrl);
                replacedPages.delete(pageId);
            }
            if (!removedPageIds.includes(pageId)) removedPageIds.push(pageId);
            renderExistingPages();
        }
    });

    replaceChapterPageInput.addEventListener("change", () => {
        const file = replaceChapterPageInput.files[0];
        if (!file || selectedPageToReplace === null) return;

        const allowedTypes = ["image/png", "image/jpeg", "image/webp", "image/avif"];
        if (!allowedTypes.includes(file.type)) {
            showToast("Format gambar harus PNG, JPEG, WEBP, atau AVIF.", "error");
            replaceChapterPageInput.value = "";
            selectedPageToReplace = null;
            return;
        }

        const oldReplacement = replacedPages.get(selectedPageToReplace);
        if (oldReplacement) URL.revokeObjectURL(oldReplacement.previewUrl);

        replacedPages.set(selectedPageToReplace, {
            file,
            previewUrl: URL.createObjectURL(file)
        });
        removedPageIds = removedPageIds.filter(id => id !== selectedPageToReplace);
        renderExistingPages();

        replaceChapterPageInput.value = "";
        selectedPageToReplace = null;
    });

    chapterPagePreview.addEventListener("click", event => {
        const button = event.target.closest("[data-page-action]");
        if (!button) return;

        const action = button.getAttribute("data-page-action");
        const index = Number(button.getAttribute("data-index"));
        if (!Number.isInteger(index) || index < 0 || index >= pendingPages.length) return;

        if (action === "up" && index > 0) {
            [pendingPages[index - 1], pendingPages[index]] = [pendingPages[index], pendingPages[index - 1]];
        } else if (action === "down" && index < pendingPages.length - 1) {
            [pendingPages[index], pendingPages[index + 1]] = [pendingPages[index + 1], pendingPages[index]];
        } else if (action === "remove") {
            URL.revokeObjectURL(pendingPages[index].previewUrl);
            pendingPages.splice(index, 1);
        }

        renderPagePreview();
    });

    chapterPagesInput.addEventListener("change", () => {
        const files = Array.from(chapterPagesInput.files);
        if (files.length === 0) return;

        const invalidFile = files.find(file => !file.type.startsWith("image/"));
        if (invalidFile) {
            showToast("Semua file halaman harus berupa gambar.", "error");
            chapterPagesInput.value = "";
            return;
        }

        pendingPages.forEach(page => URL.revokeObjectURL(page.previewUrl));
        pendingPages = files.map(file => ({
            name: file.name,
            file,
            previewUrl: URL.createObjectURL(file)
        }));
        renderPagePreview();
    });

    chapterForm.addEventListener("submit", async event => {
        event.preventDefault();
        if (selectedComicId === null) return;

        if (pendingPages.length === 0) {
            showToast("Pilih minimal satu gambar halaman.", "error");
            return;
        }
        if (pendingPages.length > 100) {
            showToast("Maksimal 100 gambar dalam satu chapter.", "error");
            return;
        }

        saveChapterBtn.disabled = true;
        saveChapterBtn.textContent = "Mengunggah...";

        try {
            if (pendingUploadChapterId === null) {
                const existingChapters = allChapters.filter(chapter => Number(chapter.comicId) === Number(selectedComicId));
                const highestChapterNumber = existingChapters.reduce(
                    (highest, chapter) => Math.max(highest, Number(chapter.number) || 0),
                    0
                );
                const chapterNumber = highestChapterNumber + 1;

                const now = new Date();
                const releaseDate = [
                    now.getFullYear(),
                    String(now.getMonth() + 1).padStart(2, "0"),
                    String(now.getDate()).padStart(2, "0")
                ].join("-");

                const response = await fetch(`${apiBase}/api/chapters`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        comic_id: Number(selectedComicId),
                        chapter_number: chapterNumber,
                        release_date: releaseDate
                    })
                });
                const result = await response.json();

                if (!response.ok || !result.success) {
                    throw new Error(result.message || "Gagal membuat chapter.");
                }

                await loadChapters(selectedComicId);
                const createdChapter = allChapters.find(chapter =>
                    Number(chapter.comicId) === Number(selectedComicId) &&
                    Number(chapter.number) === chapterNumber
                );

                if (!createdChapter || !createdChapter.id) {
                    throw new Error("Chapter dibuat, tetapi ID chapter belum ditemukan.");
                }
                pendingUploadChapterId = Number(createdChapter.id);
            }

            const formData = new FormData();
            formData.append("user_id", String(creatorId));
            formData.append("chapter_id", String(pendingUploadChapterId));

            pendingPages.forEach((page, index) => {
                const pageNumber = String(index + 1).padStart(3, "0");
                formData.append("images", page.file, `${pageNumber}-${page.name}`);
            });

            const uploadResponse = await fetch(`${apiBase}/api/chapter-pages/upload`, {
                method: "POST",
                body: formData
            });
            const uploadResult = await uploadResponse.json();

            if (!uploadResponse.ok || !uploadResult.success) {
                throw new Error(uploadResult.message || "Gagal mengunggah gambar halaman.");
            }

            await loadChapters(selectedComicId);
            const comic = myComics.find(item => Number(item.id) === Number(selectedComicId));
            if (comic) {
                comic.chapter = allChapters.filter(ch => Number(ch.comicId) === Number(selectedComicId)).length;
            }

            pendingUploadChapterId = null;
            resetChapterForm();
            renderChapterList();
            filterComics();
            showToast(`Chapter berhasil ditambahkan (${uploadResult.total} halaman).`, "success");
        } catch (error) {
            console.error("Gagal menyimpan chapter:", error);
            showToast("Gagal menyimpan chapter: " + error.message, "error");
        } finally {
            saveChapterBtn.disabled = false;
            saveChapterBtn.textContent = "Simpan Chapter";
        }
    });

    document.getElementById("close-chapter-manager").addEventListener("click", closeChapterManager);
    document.getElementById("cancel-chapter-form").addEventListener("click", resetChapterForm);
    chapterOverlay.addEventListener("click", event => {
        if (event.target === chapterOverlay) closeChapterManager();
    });

    colorInput.addEventListener("input", () => {
        colorHexLabel.textContent = colorInput.value;
    });

    document.getElementById("genre-suggestions").addEventListener("click", event => {
        const btn = event.target.closest("button[data-genre]");
        if (!btn) return;
        const genreInput = document.getElementById("comic-genre");
        const current = parseList(genreInput.value);
        const tag = btn.dataset.genre;
        if (!current.some(item => item.toLowerCase() === tag.toLowerCase())) {
            current.push(tag);
            genreInput.value = current.join(", ");
        }
    });

    coverInput.addEventListener("change", async () => {
        const file = coverInput.files[0];
        if (!file) return;

        if (!file.type.startsWith("image/")) {
            showToast("File cover harus berupa gambar.", "error");
            coverInput.value = "";
            return;
        }

        try {
            selectedCover = await fileToDataURL(file);
            coverPreview.src = selectedCover;
            coverPreview.hidden = false;
            coverPlaceholder.hidden = true;
        } catch (error) {
            console.error("Gagal membaca gambar:", error);
            showToast("Gambar gagal dibaca.", "error");
        }
    });

    comicForm.addEventListener("submit", async event => {
        event.preventDefault();

        const title = document.getElementById("comic-title").value.trim();
        const author = document.getElementById("comic-author").value.trim();
        const studio = document.getElementById("comic-studio").value;
        const category = document.getElementById("comic-category").value.trim();
        const status = document.getElementById("comic-status").value;
        const genre = document.getElementById("comic-genre").value;
        const description = document.getElementById("comic-description").value.trim();
        const color = colorInput.value;
        const isPremiumComic = Boolean(document.getElementById("comic-is-premium")?.checked);
        const rawFreeCh = Number.parseInt(document.getElementById("comic-free-chapters")?.value || "0", 10);
        const freeChapters = isPremiumComic && Number.isFinite(rawFreeCh) && rawFreeCh >= 0 ? rawFreeCh : 0;

        if (!title || !author || !category || !description) {
            showToast("Mohon lengkapi semua field yang wajib diisi.", "error");
            return;
        }

        const isUpdate = editingComicId !== null;
        const existingComic = isUpdate
            ? myComics.find(comic => Number(comic.id) === editingComicId)
            : null;

        if (isUpdate && !existingComic) {
            showToast("Komik yang akan diedit tidak ditemukan.", "error");
            return;
        }

        const publicationTime = new Date().toISOString();
        const comicData = {
            ...(existingComic || {}),
            id: isUpdate ? editingComicId : null,
            createdAt: existingComic?.createdAt || publicationTime,
            updatedAt: publicationTime,
            creatorId,
            title,
            author,
            studio: parseList(studio),
            category,
            status,
            genre: parseList(genre),
            description,
            color,
            cover: selectedCover,
            chapter: existingComic?.chapter || 0,
            rating: existingComic?.rating || 0
        };

        const endpoint = isUpdate
            ? `${apiBase}/api/comics/detail?id=${encodeURIComponent(editingComicId)}`
            : `${apiBase}/api/comics`;
        const method = isUpdate ? "PUT" : "POST";

        const payload = {
            id: comicData.id,
            creator_id: creatorId,
            id_kreator: creatorId,
            title: comicData.title,
            author: comicData.author,
            description: comicData.description,
            studio: JSON.stringify(comicData.studio),
            category: comicData.category,
            genre: JSON.stringify(comicData.genre),
            chapter: comicData.chapter,
            rating: comicData.rating,
            color: comicData.color,
            status: comicData.status,
            is_premium: isPremiumComic,
            free_chapters: freeChapters,
            isTrending: false,
            cover: comicData.cover,
            createdAt: comicData.createdAt,
            updatedAt: comicData.updatedAt,
            category_ids: resolveCategoryIds(comicData.genre),
            resubmit: Boolean(isUpdate && normalizeVerificationStatus(existingComic?.verificationStatus) === "Rejected")
        };

        saveComicBtn.disabled = true;
        saveComicBtn.textContent = "Menyimpan...";

        try {
            const response = await fetch(endpoint, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
            const apiRes = await response.json();

            if (!response.ok || !apiRes.success) {
                throw new Error(apiRes.message || "Backend gagal menyimpan komik.");
            }

            const savedId = isUpdate ? editingComicId : Number(apiRes.id);
            if (savedId) {
                saveMetaCache(savedId, {
                    author: comicData.author,
                    category: comicData.category,
                    status: comicData.status,
                    genre: comicData.genre,
                    color: comicData.color,
                    cover: comicData.cover
                });
            }

            await loadComics();
            const wasRejected = Boolean(isUpdate && normalizeVerificationStatus(existingComic?.verificationStatus) === "Rejected");
            closeForm();
            showToast(
                isUpdate
                    ? (wasRejected ? "Komik diperbarui dan diajukan ulang untuk verifikasi Admin." : "Komik berhasil diperbarui.")
                    : "Komik berhasil ditambahkan dan masuk antrean verifikasi Admin.",
                "success"
            );
        } catch (error) {
            console.error("Gagal menyimpan komik:", error);
            showToast("Gagal menyimpan komik: " + error.message, "error");
        } finally {
            saveComicBtn.disabled = false;
            saveComicBtn.textContent = "Simpan Komik";
        }
    });

    document.getElementById("add-comic-button").addEventListener("click", openAddForm);
    document.getElementById("refresh-comics-button").addEventListener("click", () => loadComics(true));
    document.getElementById("close-comic-form").addEventListener("click", closeForm);
    document.getElementById("cancel-comic-form").addEventListener("click", closeForm);
    formOverlay.addEventListener("click", event => {
        if (event.target === formOverlay) closeForm();
    });

    statusTabs.addEventListener("click", event => {
        const tab = event.target.closest("button[data-status]");
        if (!tab) return;
        setStatusTab(tab.dataset.status);
    });

    viewGridBtn.addEventListener("click", () => {
        viewMode = "grid";
        localStorage.setItem(VIEW_MODE_KEY, "grid");
        viewGridBtn.classList.add("active");
        viewTableBtn.classList.remove("active");
        filterComics();
    });

    viewTableBtn.addEventListener("click", () => {
        viewMode = "table";
        localStorage.setItem(VIEW_MODE_KEY, "table");
        viewTableBtn.classList.add("active");
        viewGridBtn.classList.remove("active");
        filterComics();
    });

    comicContainer.addEventListener("click", event => {
        const button = event.target.closest("button[data-action]");
        if (!button) return;

        const comicId = Number(button.dataset.comicId);
        if (button.dataset.action === "edit") openEditForm(comicId);
        if (button.dataset.action === "chapter") openChapterManager(comicId);
        if (button.dataset.action === "toggle-active") toggleComicActiveStatus(comicId);
        if (button.dataset.action === "resubmit") resubmitComic(comicId);
    });

    searchInput.addEventListener("input", filterComics);
    categoryFilter.addEventListener("change", filterComics);
    if (verificationFilter) {
        verificationFilter.addEventListener("change", () => {
            verificationFilterValue = verificationFilter.value || "all";
            filterComics();
        });
    }
    sortSelect.addEventListener("change", () => {
        sortValue = sortSelect.value;
        filterComics();
    });

    document.addEventListener("keydown", event => {
        if (event.key !== "Escape") return;
        if (!confirmOverlay.hidden) {
            confirmCancelBtn.click();
        } else if (!chapterOverlay.hidden) {
            closeChapterManager();
        } else if (!formOverlay.hidden) {
            closeForm();
        }
    });

    async function loadComics(showFeedback = false) {
        isLoading = true;
        renderLoadingSkeleton();

        try {
            console.log("API Base:", apiBase);
            console.log("Creator ID:", creatorId);

            const response = await fetch(
                `${apiBase}/api/comics?creator_id=${encodeURIComponent(creatorId)}`
            );
        
            console.log("HTTP Status:", response.status);
        
            const responseText = await response.text();
            console.log("Respons Backend:", responseText);
        
            let apiRes;
        
            try {
                apiRes = JSON.parse(responseText);
            } catch (error) {
                throw new Error("Backend tidak mengirim JSON yang valid.");
            }
        
            console.log("JSON Backend:", apiRes);
        
            if (!response.ok) {
                throw new Error(apiRes.message || `HTTP Error ${response.status}`);
            }
        
            if (!apiRes.success || !Array.isArray(apiRes.data)) {
                throw new Error(apiRes.message || "Format respons backend tidak sesuai.");
            }
        
            const metaCache = readMetaCache();

            allComics = apiRes.data.map(apiComic => {
                const id = Number(apiComic.id_komik ?? apiComic.id);
                const cached = metaCache[String(id)] || {};
                const formatNames = new Set(
                    serverCategories
                        .filter(c => c.type === "format")
                        .map(c => String(c.name || "").trim().toLowerCase())
                );
                const apiGenres = parseStoredList(apiComic.categories)
                    .filter(item => !formatNames.has(String(item || "").trim().toLowerCase()));
                const dtoGenres = parseStoredList(apiComic.genre);
                const resolvedGenres = dtoGenres.length > 0
                    ? dtoGenres
                    : (apiGenres.length > 0 ? apiGenres : (Array.isArray(cached.genre) ? cached.genre : []));

                return {
                    id,
                    creatorId: Number(apiComic.id_kreator ?? apiComic.creator_id),
                    title: apiComic.nama_komik ?? apiComic.title ?? "",
                    author: apiComic.author || cached.author || apiComic.creator_name || apiComic.nama_kreator || "Kreator",
                    studio: parseStoredList(apiComic.studio ?? apiComic.nama_studio),
                    category: apiComic.category || cached.category || "Komik",
                    status: apiComic.status || cached.status || "On-going",
                    genre: resolvedGenres,
                    description: apiComic.deskripsi ?? apiComic.description ?? "",
                    cover: apiComic.cover || cached.cover || "",
                    color: apiComic.color || cached.color || "#8b5cf6",
                    isActive: apiComic.is_active !== false,
                    chapter: Number(apiComic.total_chapters ?? 0),
                    rating: Number(apiComic.rating_rata_rata ?? apiComic.rating ?? 0),
                    isPremium: Boolean(apiComic.is_premium),
                    freeChapters: Math.max(0, Number(apiComic.free_chapters ?? 0) || 0),
                    verificationStatus: normalizeVerificationStatus(apiComic.verification_status),
                    verificationNote: apiComic.verification_note || "",
                    verifiedByName: apiComic.verified_by_name || "",
                    verifiedAt: apiComic.verified_at || ""
                };
            });

            myComics = allComics.filter(comic => comic.creatorId === creatorId);
            isLoading = false;
            filterComics();

            if (showFeedback) {
                showToast("Daftar komik berhasil diperbarui.", "success");
            }
        } catch (error) {
            console.error("Gagal memuat komik:", error);
            isLoading = false;
            updateStatistics();
            comicContainer.innerHTML = `
                <div class="mk-empty">
                    <div class="mk-empty-icon">${ICONS.book}</div>
                    <h3>Gagal Memuat Data Komik</h3>
                    <p>${escapeHTML(error.message)}</p>
                    <button type="button" class="mk-btn mk-btn-primary" id="retry-load-comics">Coba Lagi</button>
                </div>
            `;
            document.getElementById("retry-load-comics")?.addEventListener("click", () => loadComics(true));
            showToast("Gagal mengambil daftar komik dari server.", "error");
        }
    }

    function resolveCategoryIds(genreList) {
        if (!Array.isArray(serverCategories) || serverCategories.length === 0) return [];
        const targets = (Array.isArray(genreList) ? genreList : [])
            .map(g => String(g || "").trim().toLowerCase())
            .filter(Boolean);

        const ids = new Set();
        serverCategories.forEach(cat => {
            if (cat.type !== "format" && targets.includes(String(cat.name || "").trim().toLowerCase())) {
                ids.add(Number(cat.id));
            }
        });
        return Array.from(ids).filter(id => Number.isFinite(id) && id > 0);
    }

    async function loadDynamicCategories() {
        try {
            const res = await fetch(`${apiBase}/api/categories?active_only=true`);
            if (!res.ok) return;
            const json = await res.json();
            if (!json.success || !Array.isArray(json.data) || json.data.length === 0) return;

            serverCategories = json.data;
            const formats = serverCategories.filter(c => c.type === "format" && c.name);
            const genres = serverCategories.filter(c => c.type !== "format" && c.name);

            const categoryDataList = document.getElementById("comic-category-list");
            if (categoryDataList && formats.length > 0) {
                categoryDataList.innerHTML = formats
                    .map(f => `<option value="${escapeHTML(f.name)}">${escapeHTML(f.description || "")}</option>`)
                    .join("");
            }

            if (categoryFilter && formats.length > 0) {
                const prev = categoryFilter.value || "all";
                categoryFilter.innerHTML = `
                    <option value="all">Semua Format</option>
                    ${formats.map(f => `<option value="${escapeHTML(f.name)}">${escapeHTML(f.name)}</option>`).join("")}
                `;
                categoryFilter.value = Array.from(categoryFilter.options).some(o => o.value === prev) ? prev : "all";
            }

            const genreSuggestWrap = document.getElementById("genre-suggestions");
            if (genreSuggestWrap && genres.length > 0) {
                genreSuggestWrap.innerHTML = genres
                    .map(g => `<button type="button" class="mk-genre-suggest-btn" data-genre="${escapeHTML(g.name)}" ${g.description ? `title="${escapeHTML(g.description)}"` : ""}>+ ${escapeHTML(g.name)}</button>`)
                    .join("");
            }
        } catch {
        }
    }

    loadDynamicCategories();
    loadComics();
}
