import { header } from "./header.js";
import { syncComicsFromServer } from "./comicData.js";

const ICONS = {
    book: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"></path></svg>`,
    clock: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>`,
    check: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`,
    xCircle: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`,
    search: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>`,
    refresh: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>`,
    shield: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>`,
    user: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`,
    eye: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`,
    checkSm: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`,
    xSm: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`,
    close: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`
};

const REJECT_PRESETS = [
    "Komik belum memiliki chapter atau halaman gambar masih kosong.",
    "Cover tidak sesuai, buram, atau terpotong.",
    "Sinopsis terlalu singkat atau tidak menjelaskan alur cerita.",
    "Konten terindikasi melanggar pedoman komunitas / hak cipta."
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
    const raw = String(path || "").trim().replace(/\\/g, "/");
    if (!raw) return "";
    if (/^(https?:|data:|blob:|\.\.\/)/i.test(raw)) return raw;
    const apiBase = getApiBase();
    if (raw.startsWith("/storage/")) return `${apiBase}${encodeURI(raw)}`;
    if (raw.startsWith("storage/")) return `${apiBase}/${encodeURI(raw)}`;
    const storageIdx = raw.lastIndexOf("/storage/");
    if (storageIdx !== -1) return `${apiBase}${encodeURI(raw.slice(storageIdx))}`;
    if (raw.startsWith("comics/") || raw.startsWith("covers/")) return `${apiBase}/storage/${encodeURI(raw)}`;
    return raw;
}

function parseStudioList(raw) {
    if (Array.isArray(raw)) return raw.filter(Boolean).join(", ") || "-";
    const str = String(raw || "").trim();
    if (!str || str === "-") return "-";
    try {
        const parsed = JSON.parse(str);
        if (Array.isArray(parsed)) return parsed.filter(Boolean).join(", ") || "-";
    } catch {
        // plain string fallback
    }
    return str;
}

function showToast(message, type = "success") {
    const existing = document.querySelector(".vk-toast");
    if (existing) existing.remove();

    const toast = document.createElement("div");
    toast.className = `vk-toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateY(10px)";
        setTimeout(() => toast.remove(), 250);
    }, 3200);
}

function normalizeStatus(raw) {
    const val = String(raw || "Pending").toLowerCase().trim();
    if (val === "approved") return "Approved";
    if (val === "rejected") return "Rejected";
    return "Pending";
}

function getStatusMeta(status) {
    const norm = normalizeStatus(status);
    if (norm === "Approved") {
        return { key: "Approved", label: "Layak Tayang", cls: "is-approved", icon: ICONS.checkSm };
    }
    if (norm === "Rejected") {
        return { key: "Rejected", label: "Ditolak", cls: "is-rejected", icon: ICONS.xSm };
    }
    return { key: "Pending", label: "Menunggu", cls: "is-pending", icon: ICONS.clock };
}

function renderCoverThumb(comic, className = "vk-cover-thumb") {
    const coverSrc = resolveAssetUrl(comic.cover);
    const initial = String(comic.title || "K").trim().charAt(0).toUpperCase() || "K";
    const bgColor = escapeHTML(comic.color || "#6d28d9");

    if (coverSrc) {
        return `
            <div class="${className}" style="background:${bgColor};">
                <img src="${escapeHTML(coverSrc)}" alt="${escapeHTML(comic.title)}" onerror="this.remove()">
            </div>
        `;
    }
    return `<div class="${className}" style="background:${bgColor};">${escapeHTML(initial)}</div>`;
}

export function frontVerifikasiKomik() {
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
                        Halaman Verifikasi Kelayakan Komik hanya dapat diakses oleh Admin.
                    </p>
                    <a href="home.html" class="profile-back">Kembali ke Beranda</a>
                </section>
            </main>
        `;
        return;
    }

    const apiBase = getApiBase();
    const state = {
        comics: [],
        loading: true,
        search: "",
        statusFilter: "Pending",
        categoryFilter: "all",
        inspectingComicId: null,
        chapters: [],
        pages: [],
        selectedChapterId: 0,
        submitting: false
    };

    app.innerHTML = `
        ${header()}
        <main class="vk-page">
            <section class="vk-container">
                <div class="vk-header-top">
                    <div>
                        <p class="vk-eyebrow">ADMIN MODERATION PANEL</p>
                        <h1 class="vk-title">Verifikasi Kelayakan Komik</h1>
                        <p class="vk-subtitle">
                            Tinjau metadata, kesiapan chapter, dan isi halaman komik sebelum ditayangkan ke pembaca.
                        </p>
                    </div>
                    <div class="vk-header-actions">
                        <span class="vk-role-pill">${ICONS.shield} Admin</span>
                        <a href="profile.html" class="vk-profile-btn" title="Profil Admin">${ICONS.user}</a>
                    </div>
                </div>

                <div class="vk-stats-grid">
                    <article class="vk-stat-card">
                        <div class="vk-stat-icon">${ICONS.book}</div>
                        <div>
                            <div class="vk-stat-label">Total Komik</div>
                            <div class="vk-stat-value" id="vk-stat-total">0</div>
                        </div>
                    </article>
                    <article class="vk-stat-card">
                        <div class="vk-stat-icon is-pending">${ICONS.clock}</div>
                        <div>
                            <div class="vk-stat-label">Menunggu Verifikasi</div>
                            <div class="vk-stat-value" id="vk-stat-pending">0</div>
                        </div>
                    </article>
                    <article class="vk-stat-card">
                        <div class="vk-stat-icon is-approved">${ICONS.check}</div>
                        <div>
                            <div class="vk-stat-label">Layak Tayang</div>
                            <div class="vk-stat-value" id="vk-stat-approved">0</div>
                        </div>
                    </article>
                    <article class="vk-stat-card">
                        <div class="vk-stat-icon is-rejected">${ICONS.xCircle}</div>
                        <div>
                            <div class="vk-stat-label">Ditolak / Revisi</div>
                            <div class="vk-stat-value" id="vk-stat-rejected">0</div>
                        </div>
                    </article>
                </div>

                <div class="vk-toolbar">
                    <div class="vk-toolbar-left">
                        <div class="vk-search-wrap">
                            <span class="vk-search-icon">${ICONS.search}</span>
                            <input
                                type="search"
                                id="vk-search"
                                class="vk-search-input"
                                placeholder="Cari judul, kreator, atau studio..."
                            >
                        </div>

                        <div class="vk-filter-tabs" id="vk-status-tabs" role="tablist" aria-label="Filter status verifikasi">
                            <button type="button" class="vk-filter-tab" data-status="all">Semua</button>
                            <button type="button" class="vk-filter-tab active" data-status="Pending">Menunggu</button>
                            <button type="button" class="vk-filter-tab" data-status="Approved">Disetujui</button>
                            <button type="button" class="vk-filter-tab" data-status="Rejected">Ditolak</button>
                        </div>

                        <select id="vk-category-filter" class="vk-select" aria-label="Filter format kategori">
                            <option value="all">Semua Format</option>
                            <option value="Komik">Komik</option>
                            <option value="Manga">Manga</option>
                            <option value="Manhwa">Manhwa</option>
                            <option value="Manhua">Manhua</option>
                            <option value="Comic">Comic</option>
                        </select>
                    </div>

                    <button type="button" id="vk-refresh" class="vk-btn">
                        ${ICONS.refresh}
                        <span>Muat Ulang</span>
                    </button>
                </div>

                <div class="vk-board" id="vk-board"></div>
            </section>
        </main>

        <div class="vk-modal-overlay" id="vk-modal-overlay" hidden>
            <div class="vk-modal" role="dialog" aria-modal="true" aria-labelledby="vk-modal-title">
                <div id="vk-modal-body"></div>
            </div>
        </div>
    `;

    const boardEl = document.getElementById("vk-board");
    const searchEl = document.getElementById("vk-search");
    const tabsEl = document.getElementById("vk-status-tabs");
    const categoryEl = document.getElementById("vk-category-filter");
    const refreshBtn = document.getElementById("vk-refresh");
    const modalOverlay = document.getElementById("vk-modal-overlay");
    const modalBody = document.getElementById("vk-modal-body");

    function updateStats() {
        const total = state.comics.length;
        const pending = state.comics.filter(c => normalizeStatus(c.verification_status) === "Pending").length;
        const approved = state.comics.filter(c => normalizeStatus(c.verification_status) === "Approved").length;
        const rejected = state.comics.filter(c => normalizeStatus(c.verification_status) === "Rejected").length;

        document.getElementById("vk-stat-total").textContent = String(total);
        document.getElementById("vk-stat-pending").textContent = String(pending);
        document.getElementById("vk-stat-approved").textContent = String(approved);
        document.getElementById("vk-stat-rejected").textContent = String(rejected);
    }

    function getFilteredComics() {
        const kw = state.search.trim().toLowerCase();
        const cat = state.categoryFilter.toLowerCase();

        return state.comics.filter(comic => {
            const normStatus = normalizeStatus(comic.verification_status);
            if (state.statusFilter !== "all" && normStatus !== state.statusFilter) return false;

            const comicCat = String(comic.category || "").toLowerCase();
            if (cat !== "all" && comicCat !== cat) return false;

            if (!kw) return true;
            const hay = [
                comic.title,
                comic.author,
                comic.creator_name,
                parseStudioList(comic.studio),
                comic.category
            ].join(" ").toLowerCase();
            return hay.includes(kw);
        });
    }

    function renderBoard() {
        updateStats();

        if (state.loading) {
            boardEl.innerHTML = `
                <div class="vk-empty-state">
                    <div class="vk-empty-icon">${ICONS.clock}</div>
                    <h3>Memuat Daftar Komik...</h3>
                    <p>Mengambil data pengajuan dan status verifikasi dari server.</p>
                </div>
            `;
            return;
        }

        const list = getFilteredComics();
        if (list.length === 0) {
            boardEl.innerHTML = `
                <div class="vk-empty-state">
                    <div class="vk-empty-icon">${ICONS.book}</div>
                    <h3>Tidak Ada Komik Ditemukan</h3>
                    <p>Tidak ada komik yang cocok dengan filter status atau kata kunci pencarian saat ini.</p>
                </div>
            `;
            return;
        }

        boardEl.innerHTML = `
            <div class="vk-cards-grid">
                ${list.map(comic => {
                    const meta = getStatusMeta(comic.verification_status);
                    const genres = Array.isArray(comic.genre) && comic.genre.length
                        ? comic.genre
                        : (Array.isArray(comic.categories) ? comic.categories : []);
                    const studio = parseStudioList(comic.studio);
                    const chCount = Number(comic.total_chapters || 0);
                    const noteText = String(comic.verification_note || "").trim();

                    return `
                        <article class="vk-card" data-comic-id="${escapeHTML(comic.id)}">
                            <div class="vk-card-top">
                                ${renderCoverThumb(comic)}
                                <div class="vk-card-main">
                                    <div class="vk-card-head">
                                        <div>
                                            <h3 class="vk-comic-title">${escapeHTML(comic.title)}</h3>
                                            <p class="vk-comic-meta">
                                                Kreator: <strong>${escapeHTML(comic.creator_name || comic.author || "-")}</strong>
                                                &bull; Studio: ${escapeHTML(studio)}
                                            </p>
                                        </div>
                                        <span class="vk-status-badge ${meta.cls}">${meta.icon} ${meta.label}</span>
                                    </div>

                                    <div class="vk-badges-row">
                                        <span class="vk-chip">${escapeHTML(comic.category || "Komik")}</span>
                                        <span class="vk-chip">${escapeHTML(comic.status || "On-going")}</span>
                                        <span class="vk-chip">${chCount} Chapter terunggah</span>
                                        ${genres.slice(0, 2).map(g => `<span class="vk-chip">${escapeHTML(g)}</span>`).join("")}
                                    </div>
                                </div>
                            </div>

                            <div class="vk-desc-box">${escapeHTML(comic.description || "Belum ada sinopsis.")}</div>

                            ${noteText ? `
                                <div class="vk-note-box ${meta.key === "Approved" ? "is-approved-note" : ""}">
                                    <strong>Catatan Admin:</strong> ${escapeHTML(noteText)}
                                </div>
                            ` : ""}

                            <div class="vk-card-foot">
                                <span class="vk-audit-info">
                                    ${comic.verified_at
                                        ? `Ditinjau oleh ${escapeHTML(comic.verified_by_name || "Admin")} (${escapeHTML(comic.verified_at)})`
                                        : "Belum pernah ditinjau"}
                                </span>
                                <div class="vk-card-actions">
                                    <button type="button" class="vk-btn vk-btn-sm vk-btn-primary" data-action="inspect" data-comic-id="${escapeHTML(comic.id)}">
                                        ${ICONS.eye} Tinjau
                                    </button>
                                    ${meta.key !== "Approved" ? `
                                        <button type="button" class="vk-btn vk-btn-sm vk-btn-approve" data-action="quick-approve" data-comic-id="${escapeHTML(comic.id)}">
                                            ${ICONS.checkSm} Setujui
                                        </button>
                                    ` : ""}
                                    ${meta.key !== "Rejected" ? `
                                        <button type="button" class="vk-btn vk-btn-sm vk-btn-reject" data-action="quick-reject" data-comic-id="${escapeHTML(comic.id)}">
                                            ${ICONS.xSm} Tolak
                                        </button>
                                    ` : ""}
                                </div>
                            </div>
                        </article>
                    `;
                }).join("")}
            </div>
        `;
    }

    async function loadComics(showFeedback = false) {
        state.loading = true;
        renderBoard();
        try {
            const res = await fetch(`${apiBase}/api/comics`);
            const json = await res.json();
            if (!res.ok || !json.success || !Array.isArray(json.data)) {
                throw new Error(json.message || "Gagal mengambil daftar komik.");
            }
            state.comics = json.data;
            state.loading = false;
            renderBoard();
            if (showFeedback) showToast("Daftar komik diperbarui.", "success");
        } catch (err) {
            state.loading = false;
            boardEl.innerHTML = `
                <div class="vk-empty-state">
                    <div class="vk-empty-icon">${ICONS.xCircle}</div>
                    <h3>Gagal Memuat Data</h3>
                    <p>${escapeHTML(err.message)}</p>
                </div>
            `;
            showToast(err.message || "Gagal memuat komik.", "error");
        }
    }

    async function submitVerification(comicId, status, note, triggerBtn = null) {
        if (state.submitting) return;
        const cleanNote = String(note || "").trim();
        if (status === "Rejected" && !cleanNote) {
            showToast("Alasan penolakan wajib diisi agar kreator tahu bagian yang perlu diperbaiki.", "error");
            return;
        }

        state.submitting = true;
        const prevHtml = triggerBtn ? triggerBtn.innerHTML : "";
        if (triggerBtn) {
            triggerBtn.disabled = true;
            triggerBtn.textContent = "Memproses...";
        }
        try {
            const res = await fetch(`${apiBase}/api/comics/verify`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    comic_id: Number(comicId),
                    admin_id: adminId,
                    verification_status: status,
                    verification_note: cleanNote
                })
            });
            const json = await res.json();
            if (!res.ok || !json.success) {
                throw new Error(json.message || "Gagal menyimpan keputusan verifikasi.");
            }
            showToast(json.message || "Status verifikasi berhasil diperbarui.", "success");
            closeModal();
            await Promise.all([loadComics(false), syncComicsFromServer()]);
        } catch (err) {
            showToast(err.message || "Gagal memverifikasi komik.", "error");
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
        state.inspectingComicId = null;
        state.chapters = [];
        state.pages = [];
        state.selectedChapterId = 0;
    }

    function renderModal(comic, focusReject = false) {
        const meta = getStatusMeta(comic.verification_status);
        const genres = Array.isArray(comic.genre) && comic.genre.length
            ? comic.genre
            : (Array.isArray(comic.categories) ? comic.categories : []);
        const hasCover = Boolean(resolveAssetUrl(comic.cover));
        const hasDesc = String(comic.description || "").trim().length >= 20;
        const hasChapters = state.chapters.length > 0 || Number(comic.total_chapters || 0) > 0;
        const hasGenres = genres.length > 0;

        modalBody.innerHTML = `
            <div class="vk-modal-header">
                <div>
                    <h2 id="vk-modal-title">${escapeHTML(comic.title)}</h2>
                    <span class="vk-status-badge ${meta.cls}" style="margin-top:0.35rem;">${meta.icon} ${meta.label}</span>
                </div>
                <div style="display:flex; align-items:center; gap:0.5rem;">
                    <a href="comic.html?id=${encodeURIComponent(comic.id)}" target="_blank" class="vk-btn vk-btn-sm" style="text-decoration:none;">
                        ${ICONS.eye} Pratinjau Publik
                    </a>
                    <button type="button" class="vk-btn vk-btn-sm" id="vk-modal-close" aria-label="Tutup modal">${ICONS.close}</button>
                </div>
            </div>

            <div class="vk-modal-grid">
                <div>${renderCoverThumb(comic, "vk-modal-cover")}</div>
                <div>
                    <div class="vk-meta-table">
                        <div class="vk-meta-item"><span>Kreator Akun</span><strong>${escapeHTML(comic.creator_name || "-")}</strong></div>
                        <div class="vk-meta-item"><span>Author</span><strong>${escapeHTML(comic.author || "-")}</strong></div>
                        <div class="vk-meta-item"><span>Studio</span><strong>${escapeHTML(parseStudioList(comic.studio))}</strong></div>
                        <div class="vk-meta-item"><span>Format & Status Rilis</span><strong>${escapeHTML(comic.category || "-")} &bull; ${escapeHTML(comic.status || "-")}</strong></div>
                        <div class="vk-meta-item"><span>Genre</span><strong>${escapeHTML(genres.join(", ") || "-")}</strong></div>
                        <div class="vk-meta-item"><span>Rating & Chapter</span><strong>${Number(comic.rating || 0).toFixed(2)} &bull; ${Number(comic.total_chapters || 0)} ch</strong></div>
                    </div>

                    <div class="vk-checklist">
                        <div class="vk-check-item ${hasCover ? "is-pass" : "is-warn"}">${hasCover ? ICONS.checkSm : ICONS.clock} Cover ${hasCover ? "Tersedia" : "Belum Ada"}</div>
                        <div class="vk-check-item ${hasDesc ? "is-pass" : "is-warn"}">${hasDesc ? ICONS.checkSm : ICONS.clock} Sinopsis ${hasDesc ? "Memadai" : "Terlalu Singkat"}</div>
                        <div class="vk-check-item ${hasGenres ? "is-pass" : "is-warn"}">${hasGenres ? ICONS.checkSm : ICONS.clock} Genre ${hasGenres ? "Terisi" : "Kosong"}</div>
                        <div class="vk-check-item ${hasChapters ? "is-pass" : "is-warn"}">${hasChapters ? ICONS.checkSm : ICONS.clock} Chapter ${hasChapters ? "Tersedia" : "Belum Diunggah"}</div>
                    </div>

                    <div class="vk-section-box" style="margin-bottom:0;">
                        <h3>Sinopsis</h3>
                        <p style="margin:0; font-size:0.84rem; line-height:1.5; color:var(--text);">${escapeHTML(comic.description || "Belum ada sinopsis.")}</p>
                    </div>
                </div>
            </div>

            <div class="vk-section-box">
                <h3>Inspeksi Konten Chapter & Halaman</h3>
                ${state.chapters.length > 0 ? `
                    <div class="vk-chapter-controls">
                        <select id="vk-chapter-select" class="vk-select" aria-label="Pilih chapter untuk pratinjau">
                            ${state.chapters.map(ch => `
                                <option value="${escapeHTML(ch.id)}" ${Number(ch.id) === Number(state.selectedChapterId) ? "selected" : ""}>
                                    Chapter ${escapeHTML(ch.chapter_number)} ${ch.release_date ? `(${escapeHTML(ch.release_date)})` : ""}
                                </option>
                            `).join("")}
                        </select>
                        <span style="font-size:0.8rem; color:var(--muted);">Total ${state.pages.length} halaman pada chapter ini</span>
                    </div>
                    <div class="vk-pages-strip">
                        ${state.pages.length > 0
                            ? state.pages.map(pg => `
                                <div class="vk-page-card">
                                    <img src="${escapeHTML(resolveAssetUrl(pg.file_path))}" alt="Halaman ${escapeHTML(pg.page_number)}">
                                    <span>Hal. ${escapeHTML(pg.page_number)}</span>
                                </div>
                            `).join("")
                            : `<p style="margin:0; font-size:0.82rem; color:var(--muted);">Chapter ini belum memiliki gambar halaman.</p>`}
                    </div>
                ` : `<p style="margin:0; font-size:0.82rem; color:var(--muted);">Belum ada chapter yang diunggah ke database untuk komik ini.</p>`}
            </div>

            <div class="vk-section-box" style="margin-bottom:0;">
                <h3>Keputusan Verifikasi Admin</h3>
                <div class="vk-preset-row">
                    ${REJECT_PRESETS.map(preset => `
                        <button type="button" class="vk-preset-chip" data-preset="${escapeHTML(preset)}">${escapeHTML(preset)}</button>
                    `).join("")}
                </div>
                <textarea
                    id="vk-note-input"
                    class="vk-textarea"
                    maxlength="500"
                    placeholder="Tulis catatan verifikasi (wajib diisi jika menolak komik agar kreator tahu bagian yang perlu direvisi)..."
                >${escapeHTML(comic.verification_note || "")}</textarea>
                <div class="vk-modal-actions">
                    ${meta.key !== "Pending" ? `
                        <button type="button" class="vk-btn" id="vk-btn-reset">Kembalikan ke Menunggu</button>
                    ` : ""}
                    <button type="button" class="vk-btn vk-btn-reject" id="vk-btn-reject">${ICONS.xSm} Tolak / Minta Revisi</button>
                    <button type="button" class="vk-btn vk-btn-approve" id="vk-btn-approve">${ICONS.checkSm} Setujui (Layak Tayang)</button>
                </div>
            </div>
        `;

        document.getElementById("vk-modal-close")?.addEventListener("click", closeModal);
        document.getElementById("vk-chapter-select")?.addEventListener("change", async (event) => {
            state.selectedChapterId = Number(event.target.value);
            await loadChapterPages(state.selectedChapterId);
            renderModal(comic, false);
        });

        modalBody.querySelectorAll("[data-preset]").forEach(btn => {
            btn.addEventListener("click", () => {
                const input = document.getElementById("vk-note-input");
                if (input) {
                    input.value = btn.dataset.preset || "";
                    input.focus();
                }
            });
        });

        document.getElementById("vk-btn-approve")?.addEventListener("click", e => {
            const note = document.getElementById("vk-note-input")?.value || "";
            submitVerification(comic.id, "Approved", note, e.currentTarget);
        });
        document.getElementById("vk-btn-reject")?.addEventListener("click", e => {
            const note = document.getElementById("vk-note-input")?.value || "";
            submitVerification(comic.id, "Rejected", note, e.currentTarget);
        });
        document.getElementById("vk-btn-reset")?.addEventListener("click", e => {
            const note = document.getElementById("vk-note-input")?.value || "";
            submitVerification(comic.id, "Pending", note, e.currentTarget);
        });

        if (focusReject) {
            document.getElementById("vk-note-input")?.focus();
        }
    }

    async function loadChapterPages(chapterId) {
        if (!chapterId) {
            state.pages = [];
            return;
        }
        try {
            const res = await fetch(`${apiBase}/api/chapter-pages?chapter_id=${encodeURIComponent(chapterId)}&user_id=${encodeURIComponent(adminId)}`);
            const json = await res.json();
            state.pages = res.ok && json.success && Array.isArray(json.data) ? json.data : [];
        } catch {
            state.pages = [];
        }
    }

    async function openInspectModal(comicId, focusReject = false) {
        const comic = state.comics.find(c => Number(c.id) === Number(comicId));
        if (!comic) return;

        state.inspectingComicId = Number(comic.id);
        state.chapters = [];
        state.pages = [];
        state.selectedChapterId = 0;

        modalOverlay.hidden = false;
        renderModal(comic, focusReject);

        try {
            const res = await fetch(`${apiBase}/api/chapters?comic_id=${encodeURIComponent(comic.id)}`);
            const json = await res.json();
            state.chapters = res.ok && json.success && Array.isArray(json.data) ? json.data : [];
            if (state.chapters.length > 0) {
                state.selectedChapterId = Number(state.chapters[0].id);
                await loadChapterPages(state.selectedChapterId);
            }
            if (state.inspectingComicId === Number(comic.id)) {
                renderModal(comic, focusReject);
            }
        } catch {
            // Keep modal open even if chapter lookup fails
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
        tabsEl.querySelectorAll(".vk-filter-tab").forEach(tab => {
            tab.classList.toggle("active", tab === btn);
        });
        renderBoard();
    });

    categoryEl.addEventListener("change", () => {
        state.categoryFilter = categoryEl.value;
        renderBoard();
    });

    refreshBtn.addEventListener("click", () => loadComics(true));

    boardEl.addEventListener("click", event => {
        const btn = event.target.closest("button[data-action]");
        if (!btn) return;
        const comicId = Number(btn.dataset.comicId);
        const action = btn.dataset.action;

        if (action === "inspect") openInspectModal(comicId, false);
        if (action === "quick-reject") openInspectModal(comicId, true);
        if (action === "quick-approve") submitVerification(comicId, "Approved", "", btn);
    });

    modalOverlay.addEventListener("click", event => {
        if (event.target === modalOverlay) closeModal();
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !modalOverlay.hidden) closeModal();
    });

    async function loadCategoryOptions() {
        try {
            const res = await fetch(`${apiBase}/api/categories?active_only=true&type=format`);
            if (!res.ok) return;
            const json = await res.json();
            if (!json.success || !Array.isArray(json.data) || json.data.length === 0) return;

            const prev = categoryEl.value || "all";
            categoryEl.innerHTML = `
                <option value="all">Semua Format</option>
                ${json.data.filter(c => c.name).map(c => `<option value="${escapeHTML(c.name)}">${escapeHTML(c.name)}</option>`).join("")}
            `;
            categoryEl.value = Array.from(categoryEl.options).some(o => o.value === prev) ? prev : "all";
        } catch {
            // Keep default static format options if offline
        }
    }

    loadCategoryOptions();
    loadComics(false);
}
