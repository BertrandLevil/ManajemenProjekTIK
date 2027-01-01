import { comics as defaultComics } from "./data.js";
import { header, setupSidebar } from "./header.js";
import { showActionNotice } from "./actionStatus.js";
import { frontReview } from "./review.js";
import { getApiBase, getAllComics, mapApiComicToLocal, normalizeVerificationStatus } from "./comicData.js";
import { updateThemeButton } from "./theme.js";
import { mountSimilarRecommendations } from "./recommendations.js";
import {
    getViewerAccessState,
    isChapterPremiumTier,
    isChapterLockedForViewer,
    getPremiumRuleLabel,
    renderAdBanner,
    syncAdSlots
} from "./premiumAccess.js";

const DETAIL_ICONS = {
    arrowLeft: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/>',
    studio: '<path d="M12 2 2 7l10 5 10-5-10-5Z"/><path d="m2 17 10 5 10-5"/><path d="m2 12 10 5 10-5"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    chapters: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    bookOpen: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    bookmark: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1Z"/>',
    tag: '<path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/>',
    synopsis: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    chevronLeft: '<path d="m15 18-6-6 6-6"/>',
    chevronRight: '<path d="m9 18 6-6-6-6"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    sort: '<path d="m3 16 4 4 4-4"/><path d="M7 20V4"/><path d="m21 8-4-4-4 4"/><path d="M17 4v16"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    crown: '<path d="M3 18h18"/><path d="m5 15-2-8 5 4 4-6 4 6 5-4-2 8H5Z"/>'
};

function renderIcon(name, size = 16, filled = false, extraClass = "") {
    const paths = DETAIL_ICONS[name] || "";
    return `<svg class="${extraClass}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${filled ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

const escapeHTML = value =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);

export async function frontComicDetail() {
    const app = document.getElementById("app");
    if (!app) return;

    const params = new URLSearchParams(window.location.search);
    const comicId = params.get("id");
    const apiBase = getApiBase();

    const fallbackList = getAllComics({ includeUnverified: true });
    let comic = fallbackList.find(item => String(item.id) === String(comicId)) || null;

    if (comicId) {
        try {
            const res = await fetch(`${apiBase}/api/comics/detail?id=${encodeURIComponent(comicId)}`);
            if (res.status === 404) {
                comic = null;
            } else if (res.ok) {
                const json = await res.json();
                if (json && json.success && json.data) {
                    const defaultMatch = defaultComics.find(c => Number(c.id) === Number(comicId)) || {};
                    comic = mapApiComicToLocal(json.data, comic || defaultMatch);
                }
            }
        } catch (err) {
            console.warn("Sync detail komik (offline fallback):", err);
        }
    }

    if (!comic) {
        app.innerHTML = `
            ${header()}
            <main class="comic-detail-container">
                <h1>Komik tidak ditemukan</h1>
                <a href="home.html">Kembali ke beranda</a>
            </main>
        `;
        setupSidebar();
        updateThemeButton();
        return;
    }

    if (comic.isActive === false) {
        app.innerHTML = `
            ${header()}
            <main class="comic-detail-container">
                <section class="detail-section" style="text-align:center; padding:2.5rem 1.5rem;">
                    <p class="detail-eyebrow" style="color:#fca5a5;">STATUS NONAKTIF</p>
                    <h1>${escapeHTML(comic.title)} Sedang Dinonaktifkan</h1>
                    <p style="color:var(--muted); max-width:520px; margin:0.65rem auto 1.35rem;">
                        Komik ini sedang dinonaktifkan sementara sehingga tidak dapat dibaca saat ini (termasuk untuk anggota Premium). Bookmark dan riwayat bacamu tetap aman tersimpan.
                    </p>
                    <a href="home.html" class="detail-read-btn" style="display:inline-flex;">Kembali ke Beranda</a>
                </section>
            </main>
        `;
        setupSidebar();
        updateThemeButton();
        return;
    }

    const isLoggedIn = localStorage.getItem("comicid_logged_in") === "true";
    const viewerRole = localStorage.getItem("comicid_logged_in_role");
    const viewerId = Number(localStorage.getItem("comicid_user_id") || 0);
    const accessState = await getViewerAccessState({ refresh: true });
    const verificationStatus = normalizeVerificationStatus(comic.verificationStatus);
    const canPreviewUnverified = isLoggedIn && (
        viewerRole === "Admin" ||
        (viewerRole === "Kreator" && Number(comic.creatorId) === viewerId)
    );

    if (verificationStatus !== "Approved" && !canPreviewUnverified) {
        app.innerHTML = `
            ${header()}
            <main class="comic-detail-container">
                <section class="detail-section" style="text-align:center; padding:2.5rem 1.5rem;">
                    <p class="detail-eyebrow">VERIFIKASI KELAYAKAN</p>
                    <h1>Komik Belum Tersedia untuk Publik</h1>
                    <p style="color:var(--muted); max-width:520px; margin:0.65rem auto 1.35rem;">
                        Komik ini masih dalam proses peninjauan kelayakan oleh Admin atau sedang direvisi oleh kreator.
                    </p>
                    <a href="home.html" class="detail-read-btn" style="display:inline-flex;">Kembali ke Beranda</a>
                </section>
            </main>
        `;
        setupSidebar();
        updateThemeButton();
        return;
    }

    function getBookmarkUserId() {
        const isLoggedIn =
            localStorage.getItem("comicid_logged_in") === "true";

        const userId = localStorage.getItem("comicid_user_id");

        if (!isLoggedIn || !userId) {
            return null;
        }

        return userId;
    }

    function getBookmarkKey() {
        const userId = getBookmarkUserId();

        if (!userId) return null;

        return `comicid_bookmarks_${userId}`;
    }

    function getBookmarks() {
        const key = getBookmarkKey();

        if (!key) return [];

        try {
            const bookmarks = JSON.parse(
                localStorage.getItem(key) || "[]"
            );

            return Array.isArray(bookmarks) ? bookmarks : [];
        } catch (error) {
            console.error("Gagal membaca bookmark:", error);
            return [];
        }
    }

    function isBookmarked() {
        return getBookmarks().some(
            id => String(id) === String(comic.id)
        );
    }

    function updateBookmarkButton() {
        const button = document.getElementById("comic-bookmark-btn");

        if (!button) return;

        const saved = isBookmarked();

        button.classList.toggle("bookmarked", saved);
        button.setAttribute("aria-pressed", String(saved));

        button.innerHTML = saved
            ? `${renderIcon("bookmark", 16, true)}<span>Tersimpan</span>`
            : `${renderIcon("bookmark", 16, false)}<span>Bookmark</span>`;
    }

    function toggleBookmark() {
        const key = getBookmarkKey();

        if (!key) {
            showActionNotice("Login diperlukan", "Silakan login terlebih dahulu untuk menggunakan bookmark.", "warning", 2500);
            window.setTimeout(() => {
                window.location.href = "login.html";
            }, 900);
            return;
        }

        let bookmarks = getBookmarks();
        const wasBookmarked = isBookmarked();

        if (wasBookmarked) {
            bookmarks = bookmarks.filter(
                id => String(id) !== String(comic.id)
            );
        } else {
            bookmarks.push(comic.id);
        }

        localStorage.setItem(key, JSON.stringify(bookmarks));
        updateBookmarkButton();

        // Sinkronisasi bookmark ke backend API ComicID
        const uid = getBookmarkUserId();
        if (uid) {
            if (wasBookmarked) {
                fetch(`/api/bookmarks?user_id=${uid}&comic_id=${comic.id}`, {
                    method: "DELETE"
                }).catch(e => console.warn("Sync delete bookmark:", e));
            } else {
                fetch("/api/bookmarks", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ user_id: Number(uid), comic_id: Number(comic.id) })
                }).catch(e => console.warn("Sync add bookmark:", e));
            }
        }
    }


    let localChapters = [];

    try {
        localChapters = JSON.parse(
            localStorage.getItem("comicid_creator_chapters") || "[]"
        );

        if (!Array.isArray(localChapters)) {
            localChapters = [];
        }
    } catch (error) {
        console.error("Gagal membaca chapter lokal:", error);
    }

    const comicDescription = comic.description || comic.desc || "Belum ada deskripsi.";
    const genreList = Array.isArray(comic.genre)
        ? comic.genre.map(item => String(item).trim()).filter(Boolean)
        : String(comic.genre || "")
            .split(",")
            .map(item => item.trim())
            .filter(Boolean);
    const studioText = Array.isArray(comic.studio)
        ? comic.studio.join(", ")
        : comic.studio || "-";
    const statusText = String(comic.status || "-");
    const isOngoing = /ongoing|lanjut/i.test(statusText);

    const localComicChapters = localChapters.filter(
        chapter => Number(chapter.comicId) === Number(comic.id)
    );
    
    const highestLocalChapter = Math.max(
        0,
        ...localComicChapters.map(
            chapter => Number(chapter.number) || 0
        )
    );
    
    const totalChapters = Math.max(
        0,
        Number.parseInt(comic.chapter ?? comic.episodes ?? 0, 10) || 0,
        highestLocalChapter
    );

    let currentPage = 1;
    let sortOrder = "desc";
    let chapterQuery = "";

    const chaptersPerPage = 30;

    function getFilteredChapters() {
        const list = [];
        if (sortOrder === "desc") {
            for (let chapter = totalChapters; chapter >= 1; chapter--) {
                list.push(chapter);
            }
        } else {
            for (let chapter = 1; chapter <= totalChapters; chapter++) {
                list.push(chapter);
            }
        }

        const q = chapterQuery.trim().toLowerCase();
        if (!q) return list;

        const numericQuery = q.replace(/[^\d]/g, "");
        return list.filter(chapter => {
            const label = `ch. ${chapter} chapter ${chapter}`;
            return numericQuery
                ? String(chapter).includes(numericQuery)
                : label.includes(q);
        });
    }

    function frontChapters() {
        const filteredChapters = getFilteredChapters();
        const filteredTotalPages = Math.max(
            1,
            Math.ceil(filteredChapters.length / chaptersPerPage)
        );
        if (currentPage > filteredTotalPages) {
            currentPage = filteredTotalPages;
        }

        const startIndex = (currentPage - 1) * chaptersPerPage;
        const pageChapters = filteredChapters.slice(
            startIndex,
            startIndex + chaptersPerPage
        );

        const chapterItems = pageChapters.map(chapter => {
            const isLatest = totalChapters > 0 && chapter === totalChapters;
            const isPremiumCh = isChapterPremiumTier(comic, chapter);
            const isLocked = isChapterLockedForViewer(comic, chapter, accessState);
            const badgeHtml = isLocked
                ? `<span class="chapter-premium-badge is-locked" title="Khusus anggota Premium">${renderIcon("lock", 12)}<span>Premium</span></span>`
                : isPremiumCh
                    ? `<span class="chapter-premium-badge is-unlocked" title="Terbuka untuk akun Anda">${renderIcon("crown", 12)}<span>Premium</span></span>`
                    : isLatest
                        ? `<span class="chapter-latest-badge">BARU</span>`
                        : renderIcon("chevronRight", 14, false, "chapter-arrow");

            return `
                <a class="detail-chapter-item ${isLatest ? "is-latest" : ""} ${isLocked ? "is-premium-locked" : ""}"
                    href="reader.html?id=${encodeURIComponent(comic.id)}&ep=${chapter}">
                    <span class="chapter-number">Ch. ${chapter}</span>
                    ${badgeHtml}
                </a>
            `;
        });

        let paginationHtml = "";
        if (filteredTotalPages > 1) {
            const pageButtons = [];
            for (let page = 1; page <= filteredTotalPages; page++) {
                pageButtons.push(`
                    <button
                        type="button"
                        class="chapter-page ${page === currentPage ? "active" : ""}"
                        data-page="${page}"
                        aria-current="${page === currentPage ? "page" : "false"}">
                        ${page}
                    </button>
                `);
            }

            paginationHtml = `
                <nav class="chapter-pagination" aria-label="Halaman chapter">
                    <button type="button"
                        class="chapter-page"
                        data-page="${currentPage - 1}"
                        aria-label="Halaman sebelumnya"
                        ${currentPage === 1 ? "disabled" : ""}>
                        ${renderIcon("chevronLeft", 15)}
                    </button>

                    ${pageButtons.join("")}

                    <button type="button"
                        class="chapter-page"
                        data-page="${currentPage + 1}"
                        aria-label="Halaman berikutnya"
                        ${currentPage === filteredTotalPages ? "disabled" : ""}>
                        ${renderIcon("chevronRight", 15)}
                    </button>
                </nav>
            `;
        }

        const emptyMessage = totalChapters === 0
            ? "<p class=\"chapter-empty\">Belum ada chapter.</p>"
            : `<p class="chapter-empty">Chapter "${escapeHTML(chapterQuery)}" tidak ditemukan.</p>`;

        return `
            ${chapterItems.length
                ? `<div class="detail-chapter-grid">${chapterItems.join("")}</div>`
                : emptyMessage}
            ${paginationHtml}
        `;
    }

    function bindPagination() {
        const filteredTotalPages = Math.max(
            1,
            Math.ceil(getFilteredChapters().length / chaptersPerPage)
        );
        document.querySelectorAll(".chapter-page[data-page]").forEach(button => {
            button.onclick = () => {
                const page = Number(button.dataset.page);
                if (page < 1 || page > filteredTotalPages) return;

                currentPage = page;
                renderChaptersView();
            };
        });
    }

    function renderChaptersView() {
        const container = document.getElementById("detail-chapters");
        if (!container) return;
        container.innerHTML = frontChapters();
        bindPagination();
    }

    function frontPage() {
        const previewBannerHtml = verificationStatus !== "Approved" ? `
            <div class="detail-section" style="margin-bottom:1rem; padding:0.9rem 1.15rem; border-color:${verificationStatus === "Rejected" ? "rgba(239,68,68,0.45)" : "rgba(245,158,11,0.45)"}; background:${verificationStatus === "Rejected" ? "rgba(239,68,68,0.08)" : "rgba(245,158,11,0.08)"};">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:0.75rem; flex-wrap:wrap;">
                    <div>
                        <strong style="color:${verificationStatus === "Rejected" ? "#ef4444" : "#f59e0b"};">
                            Mode Pratinjau (${verificationStatus === "Rejected" ? "Ditolak / Perlu Revisi" : "Menunggu Verifikasi Admin"})
                        </strong>
                        <p style="margin:0.25rem 0 0; font-size:0.84rem; color:var(--muted);">
                            ${comic.verificationNote
                                ? `Catatan Admin: ${escapeHTML(comic.verificationNote)}`
                                : "Komik ini belum tampil di katalog publik sebelum disetujui Admin."}
                        </p>
                    </div>
                    <a href="${viewerRole === "Admin" ? "verifikasiKomik.html" : "manajemenDataKomik.html"}" class="detail-back" style="margin:0;">
                        ${viewerRole === "Admin" ? "Kembali ke Verifikasi Komik →" : "Kembali ke Studio Kreator →"}
                    </a>
                </div>
            </div>
        ` : "";

        app.innerHTML = `
            ${header()}

            <main class="comic-detail-container">
                <a href="home.html" class="detail-back">
                    ${renderIcon("arrowLeft", 15)}
                    <span>Kembali ke beranda</span>
                </a>
                ${previewBannerHtml}

                <section class="comic-detail-hero">
                    <div class="detail-hero-banner">
                        ${comic.cover
                            ? `<img class="detail-hero-backdrop" src="${escapeHTML(comic.cover)}" alt="" aria-hidden="true">`
                            : ""}
                        <div class="detail-hero-scrim"></div>

                        <div class="detail-hero-top">
                            <div class="detail-cover">
                                ${comic.cover
                                    ? `<img src="${escapeHTML(comic.cover)}"
                                            alt="Cover ${escapeHTML(comic.title)}">`
                                    : `<div class="detail-cover-placeholder">
                                            ${escapeHTML(comic.title?.charAt(0) || "?")}
                                        </div>`}
                            </div>

                            <div class="detail-information">
                                <p class="detail-eyebrow">DETAIL KOMIK • ${escapeHTML(comic.category || "-")}</p>
                                <h1>${escapeHTML(comic.title)}</h1>

                                <div class="detail-creators">
                                    <span class="detail-creator-item">
                                        ${renderIcon("user", 15)}
                                        <span>${escapeHTML(comic.author || "-")}</span>
                                    </span>
                                    <span class="detail-creator-dot" aria-hidden="true">•</span>
                                    <span class="detail-creator-item">
                                        ${renderIcon("studio", 15)}
                                        <span>${escapeHTML(studioText)}</span>
                                    </span>
                                </div>

                                <div class="detail-stats">
                                    <span class="detail-rating" title="Rating komik">
                                        ${renderIcon("star", 14, true)}
                                        <strong>${(Number(comic.rating) || 0).toFixed(1)}</strong>
                                    </span>
                                    <span class="detail-badge ${isOngoing ? "is-ongoing" : "is-ended"}">
                                        <span class="status-dot" aria-hidden="true"></span>
                                        <span>${escapeHTML(statusText)}</span>
                                    </span>
                                    <span class="detail-badge">
                                        ${renderIcon("chapters", 14)}
                                        <span>${totalChapters} Chapter</span>
                                    </span>
                                    <span class="detail-badge detail-views" title="Total Views">
                                        ${renderIcon("eye", 14)}
                                        <span id="comic-views-count">- views</span>
                                    </span>
                                    ${comic.isPremium ? `
                                        <span class="detail-badge is-premium" title="${escapeHTML(getPremiumRuleLabel(comic))}">
                                            ${renderIcon("crown", 14)}
                                            <span>${escapeHTML(getPremiumRuleLabel(comic))}</span>
                                        </span>
                                    ` : ""}
                                </div>

                                <div class="detail-actions">
                                    ${totalChapters > 0 ? `
                                        <a class="detail-read-btn ${isChapterLockedForViewer(comic, 1, accessState) ? "is-locked" : ""}" href="reader.html?id=${encodeURIComponent(comic.id)}&ep=1">
                                            ${renderIcon(isChapterLockedForViewer(comic, 1, accessState) ? "lock" : "bookOpen", 16)}
                                            <span>${isChapterLockedForViewer(comic, 1, accessState) ? "Baca Ch. 1 (Premium)" : "Mulai Baca Ch. 1"}</span>
                                        </a>
                                    ` : ""}

                                    <button
                                        type="button"
                                        class="comic-bookmark-btn"
                                        id="comic-bookmark-btn"
                                        aria-pressed="false"
                                    >
                                        ${renderIcon("bookmark", 16, false)}
                                        <span>Bookmark</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="detail-hero-body">
                        <div class="detail-genres">
                            <div class="detail-body-label">
                                ${renderIcon("tag", 14)}
                                <span>Genre</span>
                            </div>
                            <div class="detail-genre-list">
                                ${genreList.length
                                    ? genreList.map(g => `<span class="detail-genre-tag">${escapeHTML(g)}</span>`).join("")
                                    : `<span class="detail-genre-tag">-</span>`}
                            </div>
                        </div>

                        <div class="detail-description">
                            <h2 class="detail-body-heading">
                                ${renderIcon("synopsis", 17)}
                                <span>Sinopsis</span>
                            </h2>
                            <p class="description-text collapsed" id="comic-description">${escapeHTML(comicDescription)}</p>

                            <button
                                type="button"
                                class="description-toggle"
                                id="description-toggle"
                                aria-expanded="false"
                                aria-controls="comic-description"
                                hidden
                            >
                                ${renderIcon("chevronDown", 15, false, "description-arrow")}
                                <span class="description-toggle-text">Selengkapnya</span>
                            </button>
                        </div>
                    </div>
                </section>

                <div data-ad-slot-container="detail" ${accessState.hasAdFreeAccess ? "hidden" : ""}>
                    ${renderAdBanner("detail", accessState)}
                </div>

                <section class="detail-section">
                    <div class="detail-section-heading">
                        <div class="chapter-heading-left">
                            <p class="detail-eyebrow">MULAI MEMBACA</p>
                            <h2>Daftar Chapter</h2>
                        </div>

                        <div class="chapter-toolbar">
                            <label class="chapter-search-box">
                                ${renderIcon("search", 15)}
                                <input
                                    type="search"
                                    id="chapter-search-input"
                                    placeholder="Cari ch..."
                                    inputmode="numeric"
                                    aria-label="Cari nomor chapter"
                                >
                            </label>

                            <button
                                type="button"
                                class="chapter-sort-btn"
                                id="chapter-sort-btn"
                                aria-pressed="false"
                                title="Ubah urutan chapter"
                            >
                                ${renderIcon("sort", 15)}
                                <span id="chapter-sort-label">Terbaru</span>
                            </button>
                        </div>
                    </div>
                    <div id="detail-chapters"></div>
                </section>

                <div data-ad-slot-container="detail" ${accessState.hasAdFreeAccess ? "hidden" : ""}>
                    ${renderAdBanner("detail", accessState)}
                </div>

                <section class="detail-section">
                    <p class="detail-eyebrow">PENILAIAN PEMBACA</p>
                    <h2>Rating Komik</h2>
                    <div id="detail-ratings"></div>
                </section>

                <div data-ad-slot-container="detail" ${accessState.hasAdFreeAccess ? "hidden" : ""}>
                    ${renderAdBanner("detail", accessState)}
                </div>

                <section class="detail-section">
                    <p class="detail-eyebrow">DISKUSI PEMBACA</p>
                    <h2>Komentar</h2>
                    <div id="detail-comments"></div>
                </section>

                <section class="detail-section detail-similar-section" id="similar-comics-section" hidden></section>
            </main>
        `;
        
        setupSidebar();
        updateThemeButton();
        updateBookmarkButton();
        syncAdSlots(accessState);

        document
            .getElementById("comic-bookmark-btn")
            .addEventListener("click", toggleBookmark);

        const descriptionEl = document.getElementById("comic-description");
        const toggleButton = document.getElementById("description-toggle");

        if (descriptionEl && toggleButton) {
            requestAnimationFrame(() => {
                const isLong =
                    descriptionEl.scrollHeight > descriptionEl.clientHeight + 1;
            
                toggleButton.hidden = !isLong;
            });
        
            toggleButton.addEventListener("click", () => {
                const isExpanded =
                    toggleButton.getAttribute("aria-expanded") === "true";
            
                descriptionEl.classList.toggle("collapsed", isExpanded);
            
                toggleButton.setAttribute("aria-expanded", String(!isExpanded));
            
                toggleButton.querySelector(".description-toggle-text").textContent =
                    isExpanded ? "Selengkapnya" : "Lebih sedikit";
            });
        }

        renderChaptersView();

        const chapterSearchInput = document.getElementById("chapter-search-input");
        if (chapterSearchInput) {
            chapterSearchInput.addEventListener("input", event => {
                chapterQuery = event.target.value;
                currentPage = 1;
                renderChaptersView();
            });
        }

        const chapterSortBtn = document.getElementById("chapter-sort-btn");
        const chapterSortLabel = document.getElementById("chapter-sort-label");
        if (chapterSortBtn && chapterSortLabel) {
            chapterSortBtn.addEventListener("click", () => {
                sortOrder = sortOrder === "desc" ? "asc" : "desc";
                currentPage = 1;
                const isAsc = sortOrder === "asc";
                chapterSortLabel.textContent = isAsc ? "Terlama" : "Terbaru";
                chapterSortBtn.setAttribute("aria-pressed", String(isAsc));
                renderChaptersView();
            });
        }

        frontReview(comic);
        mountSimilarRecommendations(comic, "similar-comics-section");

        // Catat dan tampilkan jumlah views komik dari database (tabel comic_views)
        const currentUserId = getBookmarkUserId();
        if (verificationStatus === "Approved") {
            const payload = {
                comic_id: Number(comic.id),
                user_id: currentUserId ? Number(currentUserId) : null
            };

            fetch(`${apiBase}/api/comics/view`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            }).catch(err => console.warn("Pencatatan view komik:", err));
        }

        fetch(`${apiBase}/api/comics/views?comic_id=${comic.id}`)
            .then(res => res.json())
            .then(data => {
                if (data && data.success && typeof data.views === "number") {
                    const viewsEl = document.getElementById("comic-views-count");
                    if (viewsEl) {
                        viewsEl.textContent = `${data.views.toLocaleString()} views`;
                    }
                }
            })
            .catch(err => console.warn("Gagal memuat total view komik:", err));
    }
    frontPage();    
}