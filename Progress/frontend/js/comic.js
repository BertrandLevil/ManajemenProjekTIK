import { comics as defaultComics  } from "./data.js";
import { header } from "./header.js";
import { frontReview } from "./review.js";

const escapeHTML = value =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);

function getAllComics() {
    let savedComics = [];

    try {
        savedComics = JSON.parse(
            localStorage.getItem("comicid_creator_comics") || "[]"
        );

        if (!Array.isArray(savedComics)) {
            savedComics = [];
        }
    } catch (error) {
        console.error("Gagal membaca komik kreator:", error);
    }

    const savedMap = new Map(
        savedComics.map(comic => [Number(comic.id), comic])
    );

    const allComics = defaultComics.map(comic => {
        return savedMap.get(Number(comic.id)) || { ...comic };
    });

    savedComics.forEach(savedComic => {
        const alreadyExists = allComics.some(
            comic => Number(comic.id) === Number(savedComic.id)
        );

        if (!alreadyExists) {
            allComics.push(savedComic);
        }
    });

    return allComics;
}

export function frontComicDetail() {
    const app = document.getElementById("app");
    if (!app) return;

    const params = new URLSearchParams(window.location.search);
    const comicId = params.get("id");

    const allComics = getAllComics();

    const comic = allComics.find(
        item => String(item.id) === String(comicId)
    );

    if (!comic) {
        app.innerHTML = `
            ${header()}
            <main class="comic-detail-container">
                <h1>Komik tidak ditemukan</h1>
                <a href="home.html">Kembali ke beranda</a>
            </main>
        `;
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
            ? `<span>🔖</span> Tersimpan`
            : `<span>♧</span> Bookmark`;
    }

    function toggleBookmark() {
        const key = getBookmarkKey();

        if (!key) {
            alert("Silakan login terlebih dahulu untuk menggunakan bookmark.");
            window.location.href = "login.html";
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

    const description = comic.description || comic.desc || "Belum ada deskripsi.";
    const genres = Array.isArray(comic.genre)
        ? comic.genre.join(", ")
        : comic.genre || "-";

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

    const chaptersPerPage = 24;
    const totalPages = Math.max(
        1,
        Math.ceil(totalChapters / chaptersPerPage)
    );

    function frontChapters() {
        const end = totalChapters - (currentPage - 1) * chaptersPerPage;
        const start = Math.max(1, end - chaptersPerPage + 1);

        const chapterItems = [];

        for (let chapter = end; chapter >= start; chapter--) {
            chapterItems.push(`
                <a class="detail-chapter-item"
                    href="reader.html?id=${encodeURIComponent(comic.id)}&ep=${chapter}">
                    <span>Chapter ${chapter}</span>
                    <span class="chapter-arrow">→</span>
                </a>
            `);
        }

        const pageButtons = [];

        for (let page = 1; page <= totalPages; page++) {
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

        return `
            <div class="detail-chapter-grid">
                ${chapterItems.length
                    ? chapterItems.join("")
                    : "<p>Belum ada chapter.</p>"}
            </div>

            <nav class="chapter-pagination" aria-label="Halaman chapter">
                <button type="button"
                    class="chapter-page"
                    data-page="${currentPage - 1}"
                    ${currentPage === 1 ? "disabled" : ""}>
                    ‹
                </button>

                ${pageButtons.join("")}

                <button type="button"
                    class="chapter-page"
                    data-page="${currentPage + 1}"
                    ${currentPage === totalPages ? "disabled" : ""}>
                    ›
                </button>
            </nav>
        `;
    }

    function bindPagination() {
        document.querySelectorAll(".chapter-page[data-page]").forEach(button => {
            button.onclick = () => {
                const page = Number(button.dataset.page);
                if (page < 1 || page > totalPages) return;

                currentPage = page;
                document.getElementById("detail-chapters").innerHTML =
                    frontChapters();

                bindPagination();
            };
        });
    }

    function frontPage() {
        app.innerHTML = `
            ${header()}

            <main class="comic-detail-container">
                <a href="home.html" class="detail-back">← Kembali ke beranda</a>

                <section class="comic-detail-hero">
                    <div class="detail-cover">
                        ${comic.cover
                            ? `<img src="${escapeHTML(comic.cover)}"
                                    alt="Cover ${escapeHTML(comic.title)}">`
                            : `<div class="detail-cover-placeholder">
                                    ${escapeHTML(comic.title?.charAt(0) || "?")}
                                </div>`}
                    </div>

                    <div class="detail-information">
                        <p class="detail-eyebrow">DETAIL KOMIK</p>
                        <h1>${escapeHTML(comic.title)}</h1>

                        <button
                            type="button"
                            class="comic-bookmark-btn"
                            id="comic-bookmark-btn"
                            aria-pressed="false"
                        >
                            <span>♧</span> Bookmark
                        </button>

                        <div class="detail-rating">
                            <span>★</span>
                            <strong>${(Number(comic.rating) || 0).toFixed(1)}</strong>
                        </div>

                        <div class="detail-metadata">
                            <p><strong>Author:</strong> ${escapeHTML(comic.author || "-")}</p>
                            <p><strong>Studio:</strong> ${escapeHTML(Array.isArray(comic.studio) ? comic.studio.join(", ") : comic.studio || "-")}
                            <p><strong>Kategori:</strong> ${escapeHTML(comic.category || "-")}</p>
                            <p><strong>Genre:</strong> ${escapeHTML(genres)}</p>
                            <p><strong>Status:</strong> ${escapeHTML(comic.status || "-")}</p>
                            <p><strong>Jumlah chapter:</strong> ${totalChapters}</p>
                            <p><strong>Total Views:</strong> <span id="comic-views-count">-</span></p>
                        </div>

                        <div class="comic-description">
                            <h2>Sinopsis</h2>
                            <p class="description-text collapsed" id="comic-description">
                                ${escapeHTML(comic.description || "Belum ada deskripsi.")}
                            </p>

                            <button
                                type="button"
                                class="description-toggle"
                                id="description-toggle"
                                aria-expanded="false"
                                aria-controls="comic-description"
                                hidden
                            >
                                <span class="description-arrow">⌄</span>
                                <span class="description-toggle-text">Selengkapnya</span>
                            </button>
                        </div>
                    </div>
                </section>

                <section class="detail-section">
                    <div class="detail-section-heading">
                        <div>
                            <p class="detail-eyebrow">MULAI MEMBACA</p>
                            <h2>Daftar Chapter</h2>
                        </div>
                        <span>${totalChapters} chapter</span>
                    </div>
                    <div id="detail-chapters"></div>
                </section>

                <section class="detail-section">
                    <p class="detail-eyebrow">PENILAIAN PEMBACA</p>
                    <h2>Rating Komik</h2>
                    <div id="detail-ratings"></div>
                </section>

                <section class="detail-section">
                    <p class="detail-eyebrow">DISKUSI PEMBACA</p>
                    <h2>Komentar</h2>
                    <div id="detail-comments"></div>
                </section>
            </main>
        `;
        
        updateBookmarkButton();

        if (comicId) {
            fetch(`/api/comics/detail?id=${comicId}`)
                .then(res => res.json())
                .then(res => {
                    if (res && res.success && res.data) {
                        console.log("[Backend Sync] Detail komik termuat:", res.data.title);
                    }
                }).catch(e => console.warn("Sync detail komik:", e));
        }

        document
            .getElementById("comic-bookmark-btn")
            .addEventListener("click", toggleBookmark);

        const description = document.getElementById("comic-description");
        const toggleButton = document.getElementById("description-toggle");

        if (description && toggleButton) {
            requestAnimationFrame(() => {
                const isLong =
                    description.scrollHeight > description.clientHeight + 1;
            
                toggleButton.hidden = !isLong;
            });
        
            toggleButton.addEventListener("click", () => {
                const isExpanded =
                    toggleButton.getAttribute("aria-expanded") === "true";
            
                description.classList.toggle("collapsed", isExpanded);
            
                toggleButton.setAttribute("aria-expanded", String(!isExpanded));
            
                toggleButton.querySelector(".description-toggle-text").textContent =
                    isExpanded ? "Selengkapnya" : "Lebih sedikit";
            });
        }

        document.getElementById("detail-chapters").innerHTML =
            frontChapters();
        
        bindPagination();
        frontReview(comic);

        // Catat dan tampilkan jumlah views komik dari database (tabel comic_views)
        const apiBase = window.location.origin.startsWith("http") ? "" : "http://localhost:8080";
        const currentUserId = getBookmarkUserId();
        const payload = {
            comic_id: Number(comic.id),
            user_id: currentUserId ? Number(currentUserId) : null
        };

        fetch(`${apiBase}/api/comics/view`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        }).catch(err => console.warn("Pencatatan view komik:", err));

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