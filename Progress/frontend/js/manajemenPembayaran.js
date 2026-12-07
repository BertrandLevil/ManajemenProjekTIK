import { header } from "./header.js";
import { renderAdBannerCard } from "./premiumAccess.js";

const ICONS = {
    wallet: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12V7H5a2 2 0 0 1 0-4h14v4"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg>`,
    clock: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    check: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
    xCircle: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
    search: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    refresh: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>`,
    download: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    shield: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    user: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    eye: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
    checkSm: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
    xSm: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    close: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`,
    plus: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    edit: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
    trash: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>`
};

const REJECT_PRESETS = [
    "Bukti transfer belum diterima atau tidak ditemukan.",
    "Nominal pembayaran tidak sesuai dengan tagihan Rp30.000 (mode demo).",
    "Batas waktu pembayaran telah kedaluwarsa.",
    "Transaksi terindikasi duplikat / dibatalkan pengguna."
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

function formatCurrencyIDR(amount) {
    return `Rp${Math.round(Number(amount) || 0).toLocaleString("id-ID")}`;
}

function formatDateTime(raw) {
    if (!raw) return "-";
    const normalized = String(raw).replace(" ", "T");
    const d = new Date(normalized);
    if (Number.isNaN(d.getTime())) return String(raw);
    return d.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function normalizeStatus(raw) {
    const val = String(raw || "Menunggu").toLowerCase().trim();
    if (val === "berhasil" || val === "success" || val === "approved") return "Berhasil";
    if (val === "gagal" || val === "failed" || val === "rejected") return "Gagal";
    return "Menunggu";
}

function getStatusMeta(status) {
    const norm = normalizeStatus(status);
    if (norm === "Berhasil") {
        return { key: "Berhasil", label: "Berhasil", cls: "is-success", icon: ICONS.checkSm };
    }
    if (norm === "Gagal") {
        return { key: "Gagal", label: "Gagal", cls: "is-failed", icon: ICONS.xSm };
    }
    return { key: "Menunggu", label: "Menunggu", cls: "is-pending", icon: ICONS.clock };
}

function showToast(message, type = "success") {
    const existing = document.querySelector(".mp-toast");
    if (existing) existing.remove();

    const toast = document.createElement("div");
    toast.className = `mp-toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateY(10px)";
        setTimeout(() => toast.remove(), 250);
    }, 3200);
}

export function frontManajemenPembayaran() {
    const app = document.getElementById("app");
    if (!app) return;

    const isLoggedIn = localStorage.getItem("comicid_logged_in") === "true";
    const role = localStorage.getItem("comicid_logged_in_role");
    const adminId = Number.parseInt(localStorage.getItem("comicid_user_id") || "0", 10);

    if (!isLoggedIn || role !== "Admin" || !adminId) {
        app.innerHTML = `
            ${header()}
            <main class="profile-page">
                <section class="profile-card">
                    <h1>Akses Ditolak</h1>
                    <p class="auth-description">
                        Halaman Manajemen Pembayaran hanya dapat diakses oleh Admin.
                    </p>
                    <a href="home.html" class="profile-back">Kembali ke Beranda</a>
                </section>
            </main>
        `;
        return;
    }

    const apiBase = getApiBase();
    const state = {
        transactions: [],
        loading: true,
        search: "",
        statusFilter: "all",
        methodFilter: "all",
        submitting: false,
        royaltyHistory: [],
        royaltyCurrent: null,
        royaltyLatest: null,
        royaltyLoading: false,
        royaltyLoaded: false,
        royaltySaving: false,
        ads: [],
        adsLoading: false,
        adsLoaded: false,
        adsSaving: false,
        editingAdId: null
    };

    app.innerHTML = `
        ${header()}
        <main class="mp-page">
            <section class="mp-container">
                <div class="mp-header-top">
                    <div>
                        <p class="mp-eyebrow">ADMIN PAYMENT PANEL</p>
                        <h1 class="mp-title">Manajemen Pembayaran</h1>
                        <p class="mp-subtitle">
                            Kelola transaksi Premium dan tarif royalti kreator. Verifikasi transaksi Premium masih mode demo dan bukan bukti penerimaan uang.
                        </p>
                    </div>
                    <div class="mp-header-actions">
                        <span class="mp-role-pill">${ICONS.shield} Admin</span>
                        <a href="profile.html" class="mp-profile-btn" title="Profil Admin">${ICONS.user}</a>
                    </div>
                </div>

                <div class="mp-section-tabs" role="tablist" aria-label="Bagian manajemen pembayaran">
                    <button type="button" class="mp-section-tab active" role="tab" aria-selected="true" aria-controls="mp-transactions-panel" data-panel="transactions">Transaksi Premium</button>
                    <button type="button" class="mp-section-tab" role="tab" aria-selected="false" aria-controls="mp-royalty-panel" data-panel="royalty">Royalti Kreator</button>
                    <button type="button" class="mp-section-tab" role="tab" aria-selected="false" aria-controls="mp-ads-panel" data-panel="ads">Banner Iklan</button>
                </div>

                <section id="mp-transactions-panel" class="mp-tab-panel" role="tabpanel">
                <div class="mp-stats-grid">
                    <article class="mp-stat-card">
                        <div class="mp-stat-icon">${ICONS.wallet}</div>
                        <div>
                            <div class="mp-stat-label">Nominal Berstatus Berhasil (Demo)</div>
                            <div class="mp-stat-value" id="mp-stat-revenue">Rp0</div>
                            <div class="mp-stat-sub" id="mp-stat-total">0 total transaksi</div>
                        </div>
                    </article>
                    <article class="mp-stat-card">
                        <div class="mp-stat-icon is-pending">${ICONS.clock}</div>
                        <div>
                            <div class="mp-stat-label">Menunggu Verifikasi</div>
                            <div class="mp-stat-value" id="mp-stat-pending">0</div>
                            <div class="mp-stat-sub">Perlu tindakan Admin</div>
                        </div>
                    </article>
                    <article class="mp-stat-card">
                        <div class="mp-stat-icon is-success">${ICONS.check}</div>
                        <div>
                            <div class="mp-stat-label">Transaksi Berhasil</div>
                            <div class="mp-stat-value" id="mp-stat-success">0</div>
                            <div class="mp-stat-sub">Bukan pendapatan aktual</div>
                        </div>
                    </article>
                    <article class="mp-stat-card">
                        <div class="mp-stat-icon is-failed">${ICONS.xCircle}</div>
                        <div>
                            <div class="mp-stat-label">Transaksi Gagal</div>
                            <div class="mp-stat-value" id="mp-stat-failed">0</div>
                            <div class="mp-stat-sub">Ditolak / dibatalkan</div>
                        </div>
                    </article>
                </div>

                <div class="mp-toolbar">
                    <div class="mp-toolbar-left">
                        <div class="mp-search-wrap">
                            <span class="mp-search-icon">${ICONS.search}</span>
                            <input
                                type="search"
                                id="mp-search"
                                class="mp-search-input"
                                placeholder="Cari ID, username, email, metode..."
                            >
                        </div>

                        <div class="mp-filter-tabs" id="mp-status-tabs" role="tablist" aria-label="Filter status transaksi">
                            <button type="button" class="mp-filter-tab active" data-status="all">Semua</button>
                            <button type="button" class="mp-filter-tab" data-status="Menunggu">Menunggu</button>
                            <button type="button" class="mp-filter-tab" data-status="Berhasil">Berhasil</button>
                            <button type="button" class="mp-filter-tab" data-status="Gagal">Gagal</button>
                        </div>

                        <select id="mp-method-filter" class="mp-select" aria-label="Filter metode pembayaran">
                            <option value="all">Semua Metode</option>
                            <option value="qris">QRIS</option>
                            <option value="e-wallet">E-Wallet</option>
                            <option value="transfer">Transfer Bank</option>
                            <option value="debit">Kartu Debit</option>
                        </select>
                    </div>

                    <div class="mp-toolbar-right">
                        <button type="button" id="mp-export-csv" class="mp-btn">
                            ${ICONS.download}
                            <span>Export CSV</span>
                        </button>
                        <button type="button" id="mp-refresh" class="mp-btn">
                            ${ICONS.refresh}
                            <span>Muat Ulang</span>
                        </button>
                    </div>
                </div>

                <div id="mp-board"></div>
                </section>

                <section id="mp-royalty-panel" class="mp-tab-panel" role="tabpanel" hidden>
                    <div class="mp-royalty-header">
                        <div>
                            <h2 class="mp-royalty-title">Pengaturan Royalti Kreator</h2>
                            <p class="mp-royalty-description">Atur tarif yang digunakan untuk menghitung estimasi pendapatan kreator. Setiap perubahan disimpan sebagai riwayat dengan tanggal mulai berlaku.</p>
                        </div>
                    </div>

                    <div id="mp-royalty-current" class="mp-royalty-current">
                        <div class="mp-empty-state">
                            <div class="mp-empty-icon">${ICONS.clock}</div>
                            <h3>Memuat Konfigurasi Royalti...</h3>
                        </div>
                    </div>

                    <form id="mp-royalty-form" class="mp-royalty-form">
                        <h3>Jadwalkan Tarif</h3>
                        <p class="mp-royalty-form-note">Tanggal berlaku tidak boleh mundur. Tarif yang sudah dicatat tidak ditimpa; perubahan berikutnya menjadi baris riwayat baru.</p>
                        <div class="mp-royalty-fields">
                            <label class="mp-royalty-field">
                                <span>RPM per 1.000 Views (Rp)</span>
                                <input id="mp-royalty-rpm" name="rpm" type="number" min="0" max="1000000000" step="1" required>
                            </label>
                            <label class="mp-royalty-field">
                                <span>Bonus per Bookmark (Rp)</span>
                                <input id="mp-royalty-bookmark" name="bookmark_bonus" type="number" min="0" max="1000000000" step="1" required>
                            </label>
                            <label class="mp-royalty-field">
                                <span>Bagi Hasil Kreator (%)</span>
                                <input id="mp-royalty-share" name="share_pct" type="number" min="1" max="100" step="1" required>
                            </label>
                            <label class="mp-royalty-field">
                                <span>Mulai Berlaku</span>
                                <input id="mp-royalty-effective" name="effective_from" type="date" required>
                            </label>
                        </div>
                        <div class="mp-royalty-form-actions">
                            <span id="mp-royalty-form-status" class="mp-royalty-form-status" role="status"></span>
                            <button type="submit" id="mp-royalty-save" class="mp-btn mp-btn-primary">Simpan Tarif</button>
                        </div>
                    </form>

                    <div class="mp-royalty-history-section">
                        <div class="mp-royalty-history-header">
                            <h3>Riwayat Perubahan Tarif</h3>
                            <button type="button" id="mp-royalty-refresh" class="mp-btn">${ICONS.refresh}<span>Muat Ulang</span></button>
                        </div>
                        <div id="mp-royalty-history"></div>
                    </div>
                </section>

                <section id="mp-ads-panel" class="mp-tab-panel" role="tabpanel" hidden>
                    <div class="mp-royalty-header">
                        <div>
                            <h2 class="mp-royalty-title">Manajemen Banner Iklan (Non-Premium)</h2>
                            <p class="mp-royalty-description">
                                Atur banner promosi & sponsor yang tampil bagi pengunjung maupun pembaca reguler. Banner otomatis disembunyikan untuk akun Premium dan Admin.
                            </p>
                        </div>
                        <div class="mp-toolbar-right">
                            <button type="button" id="mp-ads-new" class="mp-btn mp-btn-primary">${ICONS.plus}<span>Banner Baru</span></button>
                            <button type="button" id="mp-ads-refresh" class="mp-btn">${ICONS.refresh}<span>Muat Ulang</span></button>
                        </div>
                    </div>

                    <div class="mp-ads-stats" id="mp-ads-stats">
                        <article class="mp-stat-card">
                            <div class="mp-stat-icon is-success">${ICONS.check}</div>
                            <div>
                                <div class="mp-stat-label">Banner Aktif</div>
                                <div class="mp-stat-value" id="mp-ads-active-count">0</div>
                                <div class="mp-stat-sub" id="mp-ads-total-count">0 total banner</div>
                            </div>
                        </article>
                        <article class="mp-stat-card">
                            <div class="mp-stat-icon">${ICONS.eye}</div>
                            <div>
                                <div class="mp-stat-label">Total Tayangan</div>
                                <div class="mp-stat-value" id="mp-ads-impressions">0</div>
                                <div class="mp-stat-sub">Untuk pembaca non-Premium</div>
                            </div>
                        </article>
                        <article class="mp-stat-card">
                            <div class="mp-stat-icon is-pending">${ICONS.wallet}</div>
                            <div>
                                <div class="mp-stat-label">Total Klik CTA</div>
                                <div class="mp-stat-value" id="mp-ads-clicks">0</div>
                                <div class="mp-stat-sub" id="mp-ads-ctr">CTR 0%</div>
                            </div>
                        </article>
                    </div>

                    <form id="mp-ad-form" class="mp-royalty-form mp-ad-form">
                        <div class="mp-ad-form-head">
                            <h3 id="mp-ad-form-title">Tambah Banner Iklan</h3>
                            <button type="button" id="mp-ad-reset" class="mp-btn mp-btn-sm" hidden>Batal Edit</button>
                        </div>

                        <div class="mp-ad-live-preview-box">
                            <span class="mp-ad-preview-label">LIVE PREVIEW BANNER</span>
                            <div id="mp-ad-live-preview"></div>
                        </div>

                        <div class="mp-ad-fields">
                            <label class="mp-royalty-field">
                                <span>Label / Badge Iklan</span>
                                <input id="mp-ad-badge" type="text" maxlength="60" placeholder="IKLAN COMICID PREMIUM" value="IKLAN COMICID PREMIUM">
                            </label>
                            <label class="mp-royalty-field">
                                <span>Judul Utama Banner</span>
                                <input id="mp-ad-title" type="text" maxlength="180" placeholder="Baca Tanpa Iklan & Buka Semua Chapter" required>
                            </label>
                            <label class="mp-royalty-field mp-ad-field-wide">
                                <span>Deskripsi Singkat</span>
                                <input id="mp-ad-desc" type="text" maxlength="400" placeholder="Jelaskan promo atau ajakan singkat untuk pembaca...">
                            </label>
                            <label class="mp-royalty-field">
                                <span>Teks Tombol CTA</span>
                                <input id="mp-ad-cta" type="text" maxlength="60" placeholder="Aktifkan Premium" value="Aktifkan Premium">
                            </label>
                            <label class="mp-royalty-field">
                                <span>Link Tujuan (Internal / URL)</span>
                                <input id="mp-ad-url" type="text" maxlength="500" placeholder="premium.html" value="premium.html">
                            </label>
                            <label class="mp-royalty-field">
                                <span>Tema Warna Aksen</span>
                                <select id="mp-ad-theme" class="mp-select">
                                    <option value="gold">Gold (Premium)</option>
                                    <option value="violet">Violet (Komik / Studio)</option>
                                    <option value="cyan">Cyan (Event / Tech)</option>
                                    <option value="rose">Rose (Highlight)</option>
                                </select>
                            </label>
                            <label class="mp-royalty-field">
                                <span>Urutan Tampil</span>
                                <input id="mp-ad-order" type="number" min="0" max="999" value="1">
                            </label>
                            <label class="mp-royalty-field mp-ad-field-wide">
                                <span>URL Gambar / Artwork Banner</span>
                                <div class="mp-ad-image-inputs">
                                    <input id="mp-ad-image-url" type="text" maxlength="500" placeholder="../assets/ads/banner-premium.svg atau https://..." value="../assets/ads/banner-premium.svg">
                                    <label class="mp-btn mp-ad-upload-btn" for="mp-ad-image-file">Upload Gambar</label>
                                    <input id="mp-ad-image-file" type="file" accept="image/png,image/jpeg,image/webp,image/avif" hidden>
                                </div>
                                <div class="mp-ad-presets">
                                    <button type="button" class="mp-preset-chip" data-ad-preset-img="../assets/ads/banner-premium.svg">Preset: Artwork Premium</button>
                                    <button type="button" class="mp-preset-chip" data-ad-preset-img="../assets/ads/banner-festival.svg">Preset: Artwork Festival</button>
                                </div>
                            </label>
                        </div>

                        <div class="mp-ad-options-row">
                            <div class="mp-ad-slots-group">
                                <span class="mp-ad-group-label">Tampilkan di Slot:</span>
                                <label class="mp-ad-check"><input type="checkbox" name="mp-ad-slot" value="home" checked> Beranda</label>
                                <label class="mp-ad-check"><input type="checkbox" name="mp-ad-slot" value="detail" checked> Detail Komik</label>
                                <label class="mp-ad-check"><input type="checkbox" name="mp-ad-slot" value="reader" checked> Halaman Baca</label>
                            </div>
                            <label class="mp-ad-check mp-ad-active-toggle">
                                <input type="checkbox" id="mp-ad-active" checked>
                                <span>Banner Aktif Ditayangkan</span>
                            </label>
                        </div>

                        <div class="mp-royalty-form-actions">
                            <span id="mp-ad-form-status" class="mp-royalty-form-status" role="status"></span>
                            <button type="submit" id="mp-ad-save" class="mp-btn mp-btn-primary">Simpan Banner</button>
                        </div>
                    </form>

                    <div id="mp-ads-list" class="mp-ads-list"></div>
                </section>
            </section>
        </main>

        <div class="mp-modal-overlay" id="mp-modal-overlay" hidden>
            <div class="mp-modal" role="dialog" aria-modal="true" aria-labelledby="mp-modal-title">
                <div id="mp-modal-body"></div>
            </div>
        </div>
    `;

    const boardEl = document.getElementById("mp-board");
    const searchEl = document.getElementById("mp-search");
    const tabsEl = document.getElementById("mp-status-tabs");
    const methodEl = document.getElementById("mp-method-filter");
    const refreshBtn = document.getElementById("mp-refresh");
    const exportBtn = document.getElementById("mp-export-csv");
    const modalOverlay = document.getElementById("mp-modal-overlay");
    const modalBody = document.getElementById("mp-modal-body");
    const sectionTabsEl = document.querySelector(".mp-section-tabs");
    const transactionsPanel = document.getElementById("mp-transactions-panel");
    const royaltyPanel = document.getElementById("mp-royalty-panel");
    const adsPanel = document.getElementById("mp-ads-panel");
    const royaltyCurrentEl = document.getElementById("mp-royalty-current");
    const royaltyForm = document.getElementById("mp-royalty-form");
    const royaltyFormStatus = document.getElementById("mp-royalty-form-status");
    const royaltyHistoryEl = document.getElementById("mp-royalty-history");
    const adForm = document.getElementById("mp-ad-form");
    const adFormTitle = document.getElementById("mp-ad-form-title");
    const adResetBtn = document.getElementById("mp-ad-reset");
    const adFormStatus = document.getElementById("mp-ad-form-status");
    const adLivePreviewEl = document.getElementById("mp-ad-live-preview");
    const adsListEl = document.getElementById("mp-ads-list");

    function formatDateOnly(raw) {
        if (!raw) return "-";
        const date = new Date(`${raw}T00:00:00`);
        if (Number.isNaN(date.getTime())) return String(raw);
        return date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
    }

    function todayDateInputValue() {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    }

    function updateStats() {
        const list = state.transactions;
        const pending = list.filter(t => normalizeStatus(t.status) === "Menunggu").length;
        const successList = list.filter(t => normalizeStatus(t.status) === "Berhasil");
        const failed = list.filter(t => normalizeStatus(t.status) === "Gagal").length;
        const revenue = successList.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

        document.getElementById("mp-stat-revenue").textContent = formatCurrencyIDR(revenue);
        document.getElementById("mp-stat-total").textContent = `${list.length} total transaksi`;
        document.getElementById("mp-stat-pending").textContent = String(pending);
        document.getElementById("mp-stat-success").textContent = String(successList.length);
        document.getElementById("mp-stat-failed").textContent = String(failed);
    }

    function getFilteredTransactions() {
        const kw = state.search.trim().toLowerCase();
        const mFilter = state.methodFilter.toLowerCase();

        return state.transactions.filter(tx => {
            const norm = normalizeStatus(tx.status);
            if (state.statusFilter !== "all" && norm !== state.statusFilter) return false;

            const methodStr = String(tx.method || "").toLowerCase();
            if (mFilter !== "all") {
                if (mFilter === "e-wallet") {
                    if (!/(e-?wallet|gopay|ovo|dana|shopeepay)/i.test(methodStr)) return false;
                } else if (mFilter === "transfer") {
                    if (!/(transfer|bca|bni|bri|mandiri)/i.test(methodStr)) return false;
                } else if (!methodStr.includes(mFilter)) {
                    return false;
                }
            }

            if (!kw) return true;
            const hay = [
                `#${tx.id}`,
                tx.id,
                tx.username,
                tx.email,
                tx.method,
                tx.status,
                tx.admin_note
            ].join(" ").toLowerCase();
            return hay.includes(kw);
        });
    }

    function renderBoard() {
        updateStats();

        if (state.loading) {
            boardEl.innerHTML = `
                <div class="mp-empty-state">
                    <div class="mp-empty-icon">${ICONS.clock}</div>
                    <h3>Memuat Daftar Transaksi...</h3>
                    <p>Mengambil riwayat transaksi pembayaran dari server.</p>
                </div>
            `;
            return;
        }

        const list = getFilteredTransactions();
        if (list.length === 0) {
            boardEl.innerHTML = `
                <div class="mp-empty-state">
                    <div class="mp-empty-icon">${ICONS.wallet}</div>
                    <h3>Tidak Ada Transaksi Ditemukan</h3>
                    <p>Tidak ada transaksi yang cocok dengan filter status atau kata kunci saat ini.</p>
                </div>
            `;
            return;
        }

        boardEl.innerHTML = `
            <div class="mp-table-wrap">
                <table class="mp-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Pengguna</th>
                            <th>Metode</th>
                            <th>Nominal</th>
                            <th>Tanggal</th>
                            <th>Status</th>
                            <th>Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${list.map(tx => {
                            const meta = getStatusMeta(tx.status);
                            const note = String(tx.admin_note || "").trim();
                            return `
                                <tr>
                                    <td><strong>#${escapeHTML(tx.id)}</strong></td>
                                    <td>
                                        <div class="mp-user-name">
                                            <span>${escapeHTML(tx.username || "-")}</span>
                                            ${tx.is_premium ? `<span class="mp-premium-tag">PREMIUM</span>` : ""}
                                        </div>
                                        <div class="mp-user-email">${escapeHTML(tx.email || "-")}</div>
                                    </td>
                                    <td><span class="mp-method-chip">${escapeHTML(tx.method || "-")}</span></td>
                                    <td><strong>${formatCurrencyIDR(tx.amount)}</strong></td>
                                    <td>${escapeHTML(formatDateTime(tx.date))}</td>
                                    <td>
                                        <span class="mp-status-badge ${meta.cls}">${meta.icon} ${meta.label}</span>
                                        ${note ? `<div class="mp-note-sub">${escapeHTML(note)}</div>` : ""}
                                    </td>
                                    <td>
                                        <div class="mp-actions">
                                            ${meta.key === "Menunggu" ? `
                                                <button type="button" class="mp-btn mp-btn-sm mp-btn-approve" data-action="quick-approve" data-tx-id="${escapeHTML(tx.id)}">
                                                    ${ICONS.checkSm} Setujui
                                                </button>
                                                <button type="button" class="mp-btn mp-btn-sm mp-btn-reject" data-action="quick-reject" data-tx-id="${escapeHTML(tx.id)}">
                                                    ${ICONS.xSm} Tolak
                                                </button>
                                            ` : ""}
                                            <button type="button" class="mp-btn mp-btn-sm mp-btn-primary" data-action="detail" data-tx-id="${escapeHTML(tx.id)}">
                                                ${ICONS.eye} Detail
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
    }

    function renderRoyaltyConfig() {
        const current = state.royaltyCurrent;
        const latest = state.royaltyLatest || current;
        if (!current || !latest) {
            throw new Error("Konfigurasi royalti belum tersedia.");
        }

        royaltyCurrentEl.innerHTML = `
            <div class="mp-royalty-current-card">
                <div>
                    <span class="mp-royalty-current-label">Tarif yang sedang berlaku</span>
                    <strong>Berlaku sejak ${escapeHTML(formatDateOnly(current.effective_from))}</strong>
                </div>
                <div class="mp-royalty-current-values">
                    <span><small>RPM</small><strong>${formatCurrencyIDR(current.rpm)}</strong></span>
                    <span><small>Bonus bookmark</small><strong>${formatCurrencyIDR(current.bookmark_bonus)}</strong></span>
                    <span><small>Bagi hasil kreator</small><strong>${escapeHTML(current.share_pct)}%</strong></span>
                </div>
            </div>
        `;

        document.getElementById("mp-royalty-rpm").value = String(latest.rpm);
        document.getElementById("mp-royalty-bookmark").value = String(latest.bookmark_bonus);
        document.getElementById("mp-royalty-share").value = String(latest.share_pct);
        const effectiveInput = document.getElementById("mp-royalty-effective");
        effectiveInput.min = todayDateInputValue();
        if (!effectiveInput.value) {
            effectiveInput.value = latest.effective_from >= effectiveInput.min
                ? latest.effective_from
                : effectiveInput.min;
        } else if (effectiveInput.value < effectiveInput.min) {
            effectiveInput.value = effectiveInput.min;
        }

        royaltyHistoryEl.innerHTML = state.royaltyHistory.length
            ? `
                <div class="mp-table-wrap">
                    <table class="mp-table mp-royalty-table">
                        <thead>
                            <tr>
                                <th>Mulai Berlaku</th>
                                <th>RPM</th>
                                <th>Bonus Bookmark</th>
                                <th>Bagi Hasil</th>
                                <th>Dicatat Oleh</th>
                                <th>Waktu Dicatat</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${state.royaltyHistory.map(item => `
                                <tr>
                                    <td><strong>${escapeHTML(formatDateOnly(item.effective_from))}</strong></td>
                                    <td>${formatCurrencyIDR(item.rpm)}</td>
                                    <td>${formatCurrencyIDR(item.bookmark_bonus)}</td>
                                    <td>${escapeHTML(item.share_pct)}%</td>
                                    <td>${item.created_by ? `Admin #${escapeHTML(item.created_by)}` : "Konfigurasi awal"}</td>
                                    <td>${escapeHTML(formatDateTime(item.created_at))}</td>
                                </tr>
                            `).join("")}
                        </tbody>
                    </table>
                </div>
            `
            : `<div class="mp-empty-state"><h3>Belum Ada Riwayat Tarif</h3></div>`;
    }

    async function loadRoyaltyConfig(showFeedback = false) {
        if (state.royaltyLoading) return;
        state.royaltyLoading = true;
        royaltyCurrentEl.innerHTML = `
            <div class="mp-empty-state">
                <div class="mp-empty-icon">${ICONS.clock}</div>
                <h3>Memuat Konfigurasi Royalti...</h3>
            </div>
        `;
        royaltyHistoryEl.innerHTML = "";

        try {
            const res = await fetch(`${apiBase}/api/admin/royalty-config?admin_id=${encodeURIComponent(adminId)}`);
            const json = await res.json();
            if (!res.ok || !json.success || !json.current || !Array.isArray(json.history)) {
                throw new Error(json.message || "Gagal memuat konfigurasi royalti.");
            }
            state.royaltyCurrent = json.current;
            state.royaltyLatest = json.latest || json.current;
            state.royaltyHistory = json.history;
            state.royaltyLoaded = true;
            renderRoyaltyConfig();
            if (showFeedback) showToast("Konfigurasi royalti diperbarui.", "success");
        } catch (err) {
            state.royaltyLoaded = false;
            royaltyCurrentEl.innerHTML = `
                <div class="mp-empty-state">
                    <div class="mp-empty-icon">${ICONS.xCircle}</div>
                    <h3>Gagal Memuat Konfigurasi</h3>
                    <p>${escapeHTML(err.message || "Terjadi kesalahan saat memuat konfigurasi.")}</p>
                </div>
            `;
            royaltyHistoryEl.innerHTML = "";
            showToast(err.message || "Gagal memuat konfigurasi royalti.", "error");
        } finally {
            state.royaltyLoading = false;
        }
    }

    async function saveRoyaltyConfig(event) {
        event.preventDefault();
        if (state.royaltySaving || !royaltyForm.reportValidity()) return;

        const saveButton = document.getElementById("mp-royalty-save");
        state.royaltySaving = true;
        saveButton.disabled = true;
        saveButton.textContent = "Menyimpan...";
        royaltyFormStatus.textContent = "";

        try {
            const res = await fetch(`${apiBase}/api/admin/royalty-config`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    admin_id: adminId,
                    rpm: Number(document.getElementById("mp-royalty-rpm").value),
                    bookmark_bonus: Number(document.getElementById("mp-royalty-bookmark").value),
                    share_pct: Number(document.getElementById("mp-royalty-share").value),
                    effective_from: document.getElementById("mp-royalty-effective").value
                })
            });
            const json = await res.json();
            if (!res.ok || !json.success) {
                throw new Error(json.message || "Gagal menyimpan konfigurasi royalti.");
            }
            royaltyFormStatus.textContent = `Tarif dicatat, mulai berlaku ${formatDateOnly(json.data.effective_from)}.`;
            showToast(json.message || "Tarif royalti berhasil disimpan.", "success");
            state.royaltyLoaded = false;
            await loadRoyaltyConfig(false);
        } catch (err) {
            royaltyFormStatus.textContent = err.message || "Gagal menyimpan konfigurasi royalti.";
            showToast(royaltyFormStatus.textContent, "error");
        } finally {
            state.royaltySaving = false;
            saveButton.disabled = false;
            saveButton.textContent = "Simpan Tarif";
        }
    }

    async function loadTransactions(showFeedback = false) {
        state.loading = true;
        renderBoard();
        try {
            const res = await fetch(`${apiBase}/api/admin/transactions`);
            const json = await res.json();
            if (!res.ok || !json.success || !Array.isArray(json.data)) {
                throw new Error(json.message || "Gagal mengambil daftar transaksi.");
            }
            state.transactions = json.data;
            state.loading = false;
            renderBoard();
            if (showFeedback) showToast("Daftar transaksi diperbarui.", "success");
        } catch (err) {
            state.loading = false;
            boardEl.innerHTML = `
                <div class="mp-empty-state">
                    <div class="mp-empty-icon">${ICONS.xCircle}</div>
                    <h3>Gagal Memuat Data</h3>
                    <p>${escapeHTML(err.message)}</p>
                </div>
            `;
            showToast(err.message || "Gagal memuat transaksi.", "error");
        }
    }

    async function submitTransactionDecision(txId, status, note, triggerBtn = null) {
        if (state.submitting) return;
        const cleanNote = String(note || "").trim();
        if (status === "Gagal" && !cleanNote) {
            showToast("Alasan penolakan wajib diisi agar pengguna mengetahui penyebabnya.", "error");
            return;
        }

        state.submitting = true;
        const prevHtml = triggerBtn ? triggerBtn.innerHTML : "";
        if (triggerBtn) {
            triggerBtn.disabled = true;
            triggerBtn.textContent = "Memproses...";
        }

        try {
            const res = await fetch(`${apiBase}/api/admin/transactions`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    transaction_id: Number(txId),
                    admin_id: adminId,
                    status,
                    admin_note: cleanNote
                })
            });
            const json = await res.json();
            if (!res.ok || !json.success) {
                throw new Error(json.message || "Gagal memperbarui status transaksi.");
            }
            showToast(json.message || "Status transaksi diperbarui.", "success");
            closeModal();
            await loadTransactions(false);
        } catch (err) {
            showToast(err.message || "Gagal memproses transaksi.", "error");
            if (triggerBtn && triggerBtn.isConnected) {
                triggerBtn.disabled = false;
                triggerBtn.innerHTML = prevHtml;
            }
        } finally {
            state.submitting = false;
        }
    }

    function closeModal() {
        modalOverlay.hidden = true;
        modalBody.innerHTML = "";
    }

    function openDetailModal(txId, focusReject = false) {
        const tx = state.transactions.find(t => Number(t.id) === Number(txId));
        if (!tx) return;

        const meta = getStatusMeta(tx.status);
        modalBody.innerHTML = `
            <div class="mp-modal-header">
                <div>
                    <h2 id="mp-modal-title">Detail Transaksi #${escapeHTML(tx.id)}</h2>
                    <span class="mp-status-badge ${meta.cls}" style="margin-top:0.35rem;">${meta.icon} ${meta.label}</span>
                </div>
                <button type="button" class="mp-btn mp-btn-sm" id="mp-modal-close" aria-label="Tutup modal">${ICONS.close}</button>
            </div>

            <div class="mp-meta-grid">
                <div class="mp-meta-item"><span>Pengguna</span><strong>${escapeHTML(tx.username || "-")} (${tx.is_premium ? "Premium" : "Reguler"})</strong></div>
                <div class="mp-meta-item"><span>Email</span><strong>${escapeHTML(tx.email || "-")}</strong></div>
                <div class="mp-meta-item"><span>Metode Pembayaran</span><strong>${escapeHTML(tx.method || "-")}</strong></div>
                <div class="mp-meta-item"><span>Nominal Tagihan</span><strong>${formatCurrencyIDR(tx.amount)}</strong></div>
                <div class="mp-meta-item"><span>Tanggal Transaksi</span><strong>${escapeHTML(formatDateTime(tx.date))}</strong></div>
                <div class="mp-meta-item">
                    <span>Audit Verifikasi</span>
                    <strong>${tx.verified_at ? `${escapeHTML(tx.verified_by_name || "Admin")} (${escapeHTML(formatDateTime(tx.verified_at))})` : "Belum diverifikasi"}</strong>
                </div>
            </div>

            <div class="mp-section-box">
                <h3>Keputusan Admin (mode demo)</h3>
                ${meta.key === "Menunggu" ? `
                    <div class="mp-preset-row">
                        ${REJECT_PRESETS.map(preset => `
                            <button type="button" class="mp-preset-chip" data-preset="${escapeHTML(preset)}">${escapeHTML(preset)}</button>
                        `).join("")}
                    </div>
                    <textarea
                        id="mp-note-input"
                        class="mp-textarea"
                        maxlength="500"
                        placeholder="Catatan Admin (wajib diisi jika menolak; opsional saat menyetujui)..."
                    >${escapeHTML(tx.admin_note || "")}</textarea>
                    <div class="mp-modal-actions">
                        <button type="button" class="mp-btn mp-btn-reject" id="mp-btn-reject">${ICONS.xSm} Tolak (Gagal)</button>
                        <button type="button" class="mp-btn mp-btn-approve" id="mp-btn-approve">${ICONS.checkSm} Setujui (Aktifkan Premium)</button>
                    </div>
                ` : `
                    <p class="mp-note-sub">Status ini sudah final. Perubahan keputusan tidak tersedia di panel demo.</p>
                `}
            </div>
        `;

        modalOverlay.hidden = false;

        document.getElementById("mp-modal-close")?.addEventListener("click", closeModal);
        modalBody.querySelectorAll("[data-preset]").forEach(btn => {
            btn.addEventListener("click", () => {
                const input = document.getElementById("mp-note-input");
                if (input) {
                    input.value = btn.dataset.preset || "";
                    input.focus();
                }
            });
        });

        document.getElementById("mp-btn-approve")?.addEventListener("click", e => {
            const note = document.getElementById("mp-note-input")?.value || "";
            submitTransactionDecision(tx.id, "Berhasil", note, e.currentTarget);
        });
        document.getElementById("mp-btn-reject")?.addEventListener("click", e => {
            const note = document.getElementById("mp-note-input")?.value || "";
            submitTransactionDecision(tx.id, "Gagal", note, e.currentTarget);
        });
        if (focusReject) {
            document.getElementById("mp-note-input")?.focus();
        }
    }

    function exportCSV() {
        const list = getFilteredTransactions();
        if (list.length === 0) {
            showToast("Tidak ada data transaksi untuk diekspor.", "error");
            return;
        }
        const rows = [
            ["id", "username", "email", "method", "amount", "status", "date", "admin_note", "verified_by", "verified_at"],
            ...list.map(t => [
                t.id,
                t.username || "",
                t.email || "",
                t.method || "",
                t.amount || 0,
                normalizeStatus(t.status),
                t.date || "",
                t.admin_note || "",
                t.verified_by_name || "",
                t.verified_at || ""
            ])
        ];
        const csvContent = rows.map(row =>
            row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(",")
        ).join("\n");

        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `comicid-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        showToast("Laporan transaksi CSV diunduh.", "success");
    }

    function collectAdFormPayload() {
        const slots = Array.from(document.querySelectorAll('input[name="mp-ad-slot"]:checked'))
            .map(el => el.value);
        return {
            badge_text: document.getElementById("mp-ad-badge")?.value.trim() || "IKLAN COMICID",
            title: document.getElementById("mp-ad-title")?.value.trim() || "",
            description: document.getElementById("mp-ad-desc")?.value.trim() || "",
            cta_text: document.getElementById("mp-ad-cta")?.value.trim() || "Aktifkan Premium",
            target_url: document.getElementById("mp-ad-url")?.value.trim() || "premium.html",
            image_url: document.getElementById("mp-ad-image-url")?.value.trim() || "../assets/ads/banner-premium.svg",
            accent_theme: document.getElementById("mp-ad-theme")?.value || "gold",
            sort_order: Number.parseInt(document.getElementById("mp-ad-order")?.value || "1", 10) || 0,
            slots: slots.length > 0 ? slots : ["home", "detail", "reader"],
            is_active: Boolean(document.getElementById("mp-ad-active")?.checked)
        };
    }

    function updateAdLivePreview() {
        if (!adLivePreviewEl) return;
        const draft = collectAdFormPayload();
        adLivePreviewEl.innerHTML = renderAdBannerCard(
            {
                ...draft,
                title: draft.title || "Judul Banner Iklan Anda Akan Tampil di Sini",
                description: draft.description || "Deskripsi singkat promosi atau sponsor untuk pembaca non-Premium."
            },
            { slotName: "preview", isPreview: true }
        );
    }

    function resetAdForm() {
        state.editingAdId = null;
        if (adForm) adForm.reset();
        document.getElementById("mp-ad-badge").value = "IKLAN COMICID PREMIUM";
        document.getElementById("mp-ad-cta").value = "Aktifkan Premium";
        document.getElementById("mp-ad-url").value = "premium.html";
        document.getElementById("mp-ad-theme").value = "gold";
        document.getElementById("mp-ad-order").value = String((state.ads?.length || 0) + 1);
        document.getElementById("mp-ad-image-url").value = "../assets/ads/banner-premium.svg";
        document.getElementById("mp-ad-active").checked = true;
        document.querySelectorAll('input[name="mp-ad-slot"]').forEach(cb => { cb.checked = true; });
        if (adFormTitle) adFormTitle.textContent = "Tambah Banner Iklan";
        if (adResetBtn) adResetBtn.hidden = true;
        if (adFormStatus) adFormStatus.textContent = "";
        updateAdLivePreview();
    }

    function startEditAdBanner(bannerId) {
        const banner = state.ads.find(b => Number(b.id) === Number(bannerId));
        if (!banner) return;
        state.editingAdId = Number(banner.id);
        document.getElementById("mp-ad-badge").value = banner.badge_text || "";
        document.getElementById("mp-ad-title").value = banner.title || "";
        document.getElementById("mp-ad-desc").value = banner.description || "";
        document.getElementById("mp-ad-cta").value = banner.cta_text || "";
        document.getElementById("mp-ad-url").value = banner.target_url || "premium.html";
        document.getElementById("mp-ad-theme").value = banner.accent_theme || "gold";
        document.getElementById("mp-ad-order").value = String(banner.sort_order ?? 1);
        document.getElementById("mp-ad-image-url").value = banner.image_url || "";
        document.getElementById("mp-ad-active").checked = Boolean(banner.is_active);
        const slotSet = new Set(Array.isArray(banner.slots) ? banner.slots : []);
        document.querySelectorAll('input[name="mp-ad-slot"]').forEach(cb => {
            cb.checked = slotSet.has(cb.value);
        });
        if (adFormTitle) adFormTitle.textContent = `Edit Banner #${banner.id}`;
        if (adResetBtn) adResetBtn.hidden = false;
        if (adFormStatus) adFormStatus.textContent = "";
        updateAdLivePreview();
        adForm?.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function renderAdsBoard() {
        const list = state.ads || [];
        const activeCount = list.filter(b => b.is_active).length;
        const totalImpressions = list.reduce((sum, b) => sum + (Number(b.impressions) || 0), 0);
        const totalClicks = list.reduce((sum, b) => sum + (Number(b.clicks) || 0), 0);
        const ctr = totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(1) : "0";

        document.getElementById("mp-ads-active-count").textContent = String(activeCount);
        document.getElementById("mp-ads-total-count").textContent = `${list.length} total banner`;
        document.getElementById("mp-ads-impressions").textContent = totalImpressions.toLocaleString("id-ID");
        document.getElementById("mp-ads-clicks").textContent = totalClicks.toLocaleString("id-ID");
        document.getElementById("mp-ads-ctr").textContent = `CTR ${ctr}%`;

        if (state.adsLoading) {
            adsListEl.innerHTML = `<div class="mp-empty-state"><div class="mp-empty-icon">${ICONS.clock}</div><h3>Memuat Banner Iklan...</h3></div>`;
            return;
        }
        if (list.length === 0) {
            adsListEl.innerHTML = `<div class="mp-empty-state"><h3>Belum Ada Banner Iklan</h3><p>Tambahkan banner iklan pertama melalui formulir di atas.</p></div>`;
            return;
        }

        adsListEl.innerHTML = list.map(banner => {
            const slotsLabel = (Array.isArray(banner.slots) ? banner.slots : []).join(", ") || "-";
            return `
                <article class="mp-ad-item-card ${banner.is_active ? "" : "is-inactive"}">
                    <div class="mp-ad-item-preview">
                        ${renderAdBannerCard(banner, { slotName: "admin", isPreview: true })}
                    </div>
                    <div class="mp-ad-item-footer">
                        <div class="mp-ad-item-meta">
                            <span class="mp-status-badge ${banner.is_active ? "is-success" : "is-failed"}">
                                ${banner.is_active ? "Aktif" : "Nonaktif"}
                            </span>
                            <span>Slot: <strong>${escapeHTML(slotsLabel)}</strong></span>
                            <span>Urutan: <strong>#${Number(banner.sort_order) || 0}</strong></span>
                            <span>Tayang: <strong>${(Number(banner.impressions) || 0).toLocaleString("id-ID")}</strong></span>
                            <span>Klik: <strong>${(Number(banner.clicks) || 0).toLocaleString("id-ID")}</strong></span>
                        </div>
                        <div class="mp-ad-item-actions">
                            <button type="button" class="mp-btn mp-btn-sm" data-ad-action="toggle" data-ad-id="${banner.id}">
                                ${banner.is_active ? "Nonaktifkan" : "Aktifkan"}
                            </button>
                            <button type="button" class="mp-btn mp-btn-sm" data-ad-action="edit" data-ad-id="${banner.id}">
                                ${ICONS.edit} Edit
                            </button>
                            <button type="button" class="mp-btn mp-btn-sm mp-btn-reject" data-ad-action="delete" data-ad-id="${banner.id}">
                                ${ICONS.trash} Hapus
                            </button>
                        </div>
                    </div>
                </article>
            `;
        }).join("");
    }

    async function loadAdBanners(showFeedback = false) {
        if (state.adsLoading) return;
        state.adsLoading = true;
        renderAdsBoard();
        try {
            const res = await fetch(`${apiBase}/api/admin/ads?admin_id=${encodeURIComponent(adminId)}`);
            const json = await res.json();
            if (!res.ok || !json.success || !Array.isArray(json.data)) {
                throw new Error(json.message || "Gagal memuat banner iklan.");
            }
            state.ads = json.data;
            state.adsLoaded = true;
            if (showFeedback) showToast("Daftar banner iklan diperbarui.", "success");
        } catch (err) {
            state.adsLoaded = false;
            showToast(err.message || "Gagal memuat banner iklan.", "error");
        } finally {
            state.adsLoading = false;
            renderAdsBoard();
        }
    }

    async function saveAdBanner(event) {
        event.preventDefault();
        if (state.adsSaving || !adForm.reportValidity()) return;

        const payload = collectAdFormPayload();
        if (!payload.title) {
            showToast("Judul banner iklan wajib diisi.", "error");
            return;
        }

        const isEdit = state.editingAdId !== null;
        const saveBtn = document.getElementById("mp-ad-save");
        state.adsSaving = true;
        saveBtn.disabled = true;
        saveBtn.textContent = "Menyimpan...";
        adFormStatus.textContent = "";

        try {
            const res = await fetch(`${apiBase}/api/admin/ads`, {
                method: isEdit ? "PUT" : "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: isEdit ? state.editingAdId : undefined,
                    admin_id: adminId,
                    ...payload
                })
            });
            const json = await res.json();
            if (!res.ok || !json.success) {
                throw new Error(json.message || "Gagal menyimpan banner iklan.");
            }
            showToast(json.message || "Banner iklan disimpan.", "success");
            resetAdForm();
            await loadAdBanners(false);
        } catch (err) {
            adFormStatus.textContent = err.message || "Gagal menyimpan banner iklan.";
            showToast(adFormStatus.textContent, "error");
        } finally {
            state.adsSaving = false;
            saveBtn.disabled = false;
            saveBtn.textContent = "Simpan Banner";
        }
    }

    async function toggleAdBannerStatus(bannerId) {
        const banner = state.ads.find(b => Number(b.id) === Number(bannerId));
        if (!banner || state.adsSaving) return;
        state.adsSaving = true;
        try {
            const res = await fetch(`${apiBase}/api/admin/ads`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: banner.id,
                    admin_id: adminId,
                    badge_text: banner.badge_text,
                    title: banner.title,
                    description: banner.description,
                    cta_text: banner.cta_text,
                    target_url: banner.target_url,
                    image_url: banner.image_url,
                    slots: banner.slots,
                    accent_theme: banner.accent_theme,
                    sort_order: banner.sort_order,
                    is_active: !banner.is_active
                })
            });
            const json = await res.json();
            if (!res.ok || !json.success) {
                throw new Error(json.message || "Gagal memperbarui status banner.");
            }
            showToast(!banner.is_active ? "Banner diaktifkan." : "Banner dinonaktifkan.", "success");
            await loadAdBanners(false);
        } catch (err) {
            showToast(err.message || "Gagal mengubah status banner.", "error");
        } finally {
            state.adsSaving = false;
        }
    }

    async function deleteAdBanner(bannerId) {
        if (state.adsSaving) return;
        if (!window.confirm("Hapus banner iklan ini secara permanen?")) return;
        state.adsSaving = true;
        try {
            const res = await fetch(`${apiBase}/api/admin/ads?id=${encodeURIComponent(bannerId)}&admin_id=${encodeURIComponent(adminId)}`, {
                method: "DELETE"
            });
            const json = await res.json();
            if (!res.ok || !json.success) {
                throw new Error(json.message || "Gagal menghapus banner.");
            }
            if (state.editingAdId === Number(bannerId)) {
                resetAdForm();
            }
            showToast("Banner iklan dihapus.", "success");
            await loadAdBanners(false);
        } catch (err) {
            showToast(err.message || "Gagal menghapus banner.", "error");
        } finally {
            state.adsSaving = false;
        }
    }

    searchEl.addEventListener("input", () => {
        state.search = searchEl.value;
        renderBoard();
    });

    tabsEl.addEventListener("click", event => {
        const btn = event.target.closest("button[data-status]");
        if (!btn) return;
        state.statusFilter = btn.dataset.status || "all";
        tabsEl.querySelectorAll(".mp-filter-tab").forEach(tab => {
            tab.classList.toggle("active", tab === btn);
        });
        renderBoard();
    });

    methodEl.addEventListener("change", () => {
        state.methodFilter = methodEl.value;
        renderBoard();
    });

    refreshBtn.addEventListener("click", () => loadTransactions(true));
    exportBtn.addEventListener("click", exportCSV);
    sectionTabsEl.addEventListener("click", event => {
        const tab = event.target.closest("button[data-panel]");
        if (!tab) return;
        const panel = tab.dataset.panel || "transactions";
        transactionsPanel.hidden = panel !== "transactions";
        royaltyPanel.hidden = panel !== "royalty";
        if (adsPanel) adsPanel.hidden = panel !== "ads";

        sectionTabsEl.querySelectorAll(".mp-section-tab").forEach(button => {
            const active = button === tab;
            button.classList.toggle("active", active);
            button.setAttribute("aria-selected", String(active));
        });
        if (panel === "royalty" && !state.royaltyLoaded) {
            loadRoyaltyConfig();
        }
        if (panel === "ads") {
            updateAdLivePreview();
            if (!state.adsLoaded) {
                loadAdBanners();
            }
        }
    });
    royaltyForm.addEventListener("submit", saveRoyaltyConfig);
    document.getElementById("mp-royalty-refresh").addEventListener("click", () => {
        state.royaltyLoaded = false;
        loadRoyaltyConfig(true);
    });

    adForm?.addEventListener("input", updateAdLivePreview);
    adForm?.addEventListener("change", updateAdLivePreview);
    adForm?.addEventListener("submit", saveAdBanner);
    adResetBtn?.addEventListener("click", resetAdForm);
    document.getElementById("mp-ads-new")?.addEventListener("click", () => {
        resetAdForm();
        document.getElementById("mp-ad-title")?.focus();
    });
    document.getElementById("mp-ads-refresh")?.addEventListener("click", () => {
        state.adsLoaded = false;
        loadAdBanners(true);
    });
    document.querySelectorAll("[data-ad-preset-img]").forEach(btn => {
        btn.addEventListener("click", () => {
            const input = document.getElementById("mp-ad-image-url");
            if (input) {
                input.value = btn.dataset.adPresetImg || "";
                updateAdLivePreview();
            }
        });
    });
    document.getElementById("mp-ad-image-file")?.addEventListener("change", event => {
        const file = event.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith("image/")) {
            showToast("File harus berupa gambar (PNG, JPG, WEBP, AVIF).", "error");
            event.target.value = "";
            return;
        }
        if (file.size > 4 * 1024 * 1024) {
            showToast("Ukuran gambar maksimal 4 MB.", "error");
            event.target.value = "";
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            const input = document.getElementById("mp-ad-image-url");
            if (input && typeof reader.result === "string") {
                input.value = reader.result;
                updateAdLivePreview();
            }
        };
        reader.readAsDataURL(file);
    });
    adsListEl?.addEventListener("click", event => {
        const btn = event.target.closest("button[data-ad-action]");
        if (!btn) return;
        const adId = Number(btn.dataset.adId);
        const action = btn.dataset.adAction;
        if (action === "edit") startEditAdBanner(adId);
        if (action === "toggle") toggleAdBannerStatus(adId);
        if (action === "delete") deleteAdBanner(adId);
    });

    boardEl.addEventListener("click", event => {
        const btn = event.target.closest("button[data-action]");
        if (!btn) return;
        const txId = Number(btn.dataset.txId);
        const action = btn.dataset.action;

        if (action === "detail") openDetailModal(txId, false);
        if (action === "quick-reject") openDetailModal(txId, true);
        if (action === "quick-approve") submitTransactionDecision(txId, "Berhasil", "Diverifikasi oleh Admin", btn);
    });

    modalOverlay.addEventListener("click", event => {
        if (event.target === modalOverlay) closeModal();
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !modalOverlay.hidden) closeModal();
    });

    loadTransactions(false);
}
