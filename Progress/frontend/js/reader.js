import { comics as defaultComics } from "./data.js";
import { header, setupSidebar } from "./header.js";
import { frontReview } from "./review.js";
import { getApiBase, getAllComics, mapApiComicToLocal, normalizeVerificationStatus } from "./comicData.js";
import { updateThemeButton } from "./theme.js";
import {
    getViewerAccessState,
    isChapterLockedForViewer,
    renderAdBanner,
    renderPremiumPaywall,
    syncAdSlots
} from "./premiumAccess.js";

export async function frontReader() {
    const app = document.getElementById("app");
    if (!app) return;

    const params = new URLSearchParams(window.location.search);
    const comicId = Number(params.get("id"));
    const chapterNumber = Number(params.get("ep"));
    const apiBase = getApiBase();

    const fallbackList = getAllComics({ includeUnverified: true });
    let comic = fallbackList.find(item => Number(item.id) === comicId) || null;

    if (comicId > 0) {
        try {
            const res = await fetch(`${apiBase}/api/comics/detail?id=${encodeURIComponent(comicId)}`);
            if (res.status === 404) {
                comic = null;
            } else if (res.ok) {
                const json = await res.json();
                if (json && json.success && json.data) {
                    const defaultMatch = defaultComics.find(c => Number(c.id) === comicId) || {};
                    comic = mapApiComicToLocal(json.data, comic || defaultMatch);
                }
            }
        } catch (err) {
            console.warn("Reader sync komik (offline fallback):", err);
        }
    }

    if (!comic || !Number.isInteger(chapterNumber) || chapterNumber < 1) {
        showError(app, "Komik atau nomor chapter tidak valid.");
        updateThemeButton();
        return;
    }

    if (comic.isActive === false) {
        showError(app, `Komik "${comic.title}" sedang dinonaktifkan sementara dan tidak dapat dibaca saat ini.`);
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
        showError(app, "Komik ini belum lulus verifikasi kelayakan oleh Admin atau sedang dalam revisi kreator.");
        updateThemeButton();
        return;
    }

    try {
        const localChapters = getLocalChapters();

        const localComicChapters = localChapters.filter(
            chapter => Number(chapter.comicId) === comicId
        );

        const localChapter = localComicChapters.find(
            chapter => Number(chapter.number) === chapterNumber
        );

        let backendChapters = [];
        let currentChapter = null;
        let chapterSource = null;

        if (localChapter) {
            currentChapter = localChapter;
            chapterSource = "local";
        } else {
            try {
                const response = await fetch(
                    `${apiBase}/api/chapters?comic_id=${comicId}`
                );

                if (response.ok) {
                    const result = await response.json();

                    if (result.success && Array.isArray(result.data)) {
                        backendChapters = result.data;

                        currentChapter = backendChapters.find(
                            chapter =>
                                Number(chapter.chapter_number) === chapterNumber
                        );

                        if (currentChapter) {
                            chapterSource = "backend";
                        }
                    }
                }
            } catch (error) {
                console.warn("Chapter backend tidak dapat diakses:", error);
            }
        }

        const highestLocalChapter = Math.max(
            0,
            ...localComicChapters.map(
                chapter => Number(chapter.number) || 0
            )
        );

        const highestBackendChapter = Math.max(
            0,
            ...backendChapters.map(
                chapter => Number(chapter.chapter_number) || 0
            )
        );

        const totalChapters = Math.max(
            Number(comic.chapter) || 0,
            Number(comic.episodes) || 0,
            highestLocalChapter,
            highestBackendChapter
        );

        if (chapterNumber > totalChapters) {
            showError(app, "Nomor chapter tidak tersedia.");
            return;
        }

        const previousChapter = chapterNumber > 1
            ? { chapter_number: chapterNumber - 1 }
            : null;

        const nextChapter = chapterNumber < totalChapters
            ? { chapter_number: chapterNumber + 1 }
            : null;
        const chapterLocked = isChapterLockedForViewer(comic, chapterNumber, accessState);

        app.innerHTML = `
            ${header()}

            <main class="reader-page">

                <nav class="reader-breadcrumb">
                    <a href="home.html">Beranda</a>
                    <span>/</span>
                    <a href="comic.html?id=${comic.id}">
                        ${comic.title}
                    </a>
                </nav>

                <section class="reader-heading">
                    <h1>${comic.title}</h1>
                    <h2>Chapter ${chapterNumber}</h2>
                    ${verificationStatus !== "Approved" ? `
                        <p style="margin:0.4rem 0 0; font-size:0.82rem; color:#f59e0b; font-weight:600;">
                            Mode Pratinjau (${verificationStatus === "Rejected" ? "Ditolak / Perlu Revisi" : "Menunggu Verifikasi Admin"})
                        </p>
                    ` : ""}
                </section>

                ${createNavigation(
                    comic.id,
                    previousChapter,
                    nextChapter
                )}

                <div data-ad-slot-container="reader" ${chapterLocked || accessState.hasAdFreeAccess ? "hidden" : ""}>
                    ${!chapterLocked ? renderAdBanner("reader", accessState) : ""}
                </div>

                <section class="reader-content" id="reader-pdf-content">
                    <p class="reader-loading">
                        Memuat halaman chapter...
                    </p>
                </section>

                <div data-ad-slot-container="reader" ${chapterLocked || accessState.hasAdFreeAccess ? "hidden" : ""}>
                    ${!chapterLocked ? renderAdBanner("reader", accessState) : ""}
                </div>

                ${createNavigation(
                    comic.id,
                    previousChapter,
                    nextChapter,
                    "reader-bottom-nav"
                )}

                <section class="reader-comments-section">
                    <h2>Komentar Chapter ${chapterNumber}</h2>
                    <div id="reader-comments"></div>
                </section>

            </main>
        `;
        
        setupSidebar();

        frontReview(comic, chapterNumber);
        updateThemeButtonIfAvailable();
        if (!chapterLocked) {
            syncAdSlots(accessState);
        }

        const readerContent = document.getElementById(
            "reader-pdf-content"
        );

        if (chapterLocked) {
            readerContent.innerHTML = renderPremiumPaywall(comic, chapterNumber, accessState);
            return;
        }

        const canManage = isLoggedIn && viewerRole === "Kreator" && Number(comic.creatorId) === viewerId;

        if (!currentChapter) {
            renderEmptyChapterState(readerContent, {
                comic,
                chapterNumber,
                title: `Chapter ${chapterNumber} belum memiliki konten`,
                description: "Kreator belum mengunggah halaman untuk chapter ini. Silakan periksa daftar chapter lain atau kembali lagi nanti.",
                canManage
            });
            return;
        }

        if (chapterSource === "local") {
            await renderLocalChapterImages(currentChapter, { comic, chapterNumber, canManage });
        } else if (chapterSource === "backend") {
            const chapterId = Number(currentChapter.id);

            if (chapterId > 0) {
                const loadedOk = await renderChapterImages(chapterId, comic, chapterNumber, accessState, canManage);

                const userId = parseInt(localStorage.getItem("comicid_user_id") || "0", 10);
                if (loadedOk && userId > 0 && verificationStatus === "Approved") {
                    fetch(`${apiBase}/api/history`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ user_id: userId, chapter_id: chapterId })
                    }).catch(err => console.warn("Record history ke server:", err));
                }
            } else {
                renderEmptyChapterState(readerContent, {
                    comic,
                    chapterNumber,
                    canManage
                });
            }
        }

    } catch (error) {
        console.error("Reader error:", error);
        showError(
            app,
            "Gagal memuat chapter. Periksa data chapter dan penyimpanan gambar."
        );
    }
}

function getLocalChapters() {
    try {
        const data = localStorage.getItem("comicid_creator_chapters");
        const chapters = JSON.parse(data || "[]");

        return Array.isArray(chapters) ? chapters : [];

    } catch (error) {
        console.error("Gagal membaca chapter lokal:", error);
        return [];
    }
}


const DB_NAME = "ComicIDDB";
const DB_VERSION = 1;
const STORE_NAME = "chapter_pages";

function openChapterDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onsuccess = () => {
            resolve(request.result);
        };

        request.onerror = () => {
            reject(request.error);
        };
    });
}

async function getChapterImage(imageId) {
    const db = await openChapterDB();

    return new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, "readonly");
        const store = transaction.objectStore(STORE_NAME);
        const request = store.get(imageId);

        request.onsuccess = () => {
            db.close();
            resolve(request.result);
        };

        request.onerror = () => {
            db.close();
            reject(request.error);
        };
    });
}

async function renderLocalChapterImages(chapter, options = {}) {
    const container = document.getElementById("reader-pdf-content");

    if (!container) return;

    if (!Array.isArray(chapter.pages) || chapter.pages.length === 0) {
        renderEmptyChapterState(container, options);
        return;
    }

    const pages = [...chapter.pages].sort(
        (a, b) => Number(a.pageNumber) - Number(b.pageNumber)
    );

    container.innerHTML = "";

    for (const page of pages) {
        const wrapper = document.createElement("div");
        wrapper.className = "reader-image-page-wrap";

        try {
            const imageData = await getChapterImage(page.imageId);

            if (!imageData || !imageData.blob) {
                throw new Error(`Gambar ${page.name} tidak ditemukan di IndexedDB.`);
            }

            const imageUrl = URL.createObjectURL(imageData.blob);

            const image = document.createElement("img");
            image.className = "reader-image-page";
            image.src = imageUrl;
            image.alt = `Halaman ${page.pageNumber}`;
            image.loading = "lazy";
            image.decoding = "async";

            image.onerror = () => {
                URL.revokeObjectURL(imageUrl);
                wrapper.innerHTML = `
                    <p class="reader-error">
                        Gambar halaman ${page.pageNumber} gagal dimuat.
                    </p>
                `;
            };

            wrapper.appendChild(image);

        } catch (error) {
            console.error("Gagal memuat gambar lokal:", error);

            wrapper.innerHTML = `
                <p class="reader-error">
                    Gambar halaman ${page.pageNumber} tidak dapat ditemukan.
                </p>
            `;
        }
        container.appendChild(wrapper);
    }
}

function createNavigation(comicId, previous, next, navId = "") {
    return `
        <nav class="reader-navigation"${navId ? ` id="${navId}"` : ""}>

            ${
                previous
                    ? `<a class="reader-button"
                            href="reader.html?id=${comicId}&ep=${previous.chapter_number}">
                            ← Chapter Sebelumnya
                        </a>`
                    : ""
            }

            <a class="reader-button"
                href="comic.html?id=${comicId}">
                Daftar Chapter
            </a>

            ${
                next
                    ? `<a class="reader-button"
                            href="reader.html?id=${comicId}&ep=${next.chapter_number}">
                            Chapter Selanjutnya →
                        </a>`
                    : ""
            }

        </nav>
    `;
}

async function renderChapterImages(chapterId, comic, chapterNumber, accessState, canManage = false) {
    const container = document.getElementById("reader-pdf-content");

    if (!container) return false;

    const apiBase = getApiBase();
    const userQuery = accessState?.userId ? `&user_id=${encodeURIComponent(accessState.userId)}` : "";
    const response = await fetch(
        `${apiBase}/api/chapter-pages?chapter_id=${chapterId}${userQuery}`
    );

    if (response.status === 403) {
        const forbidden = await response.json().catch(() => ({}));
        if (forbidden?.inactive) {
            container.innerHTML = `
                <section class="detail-section" style="text-align:center; padding:2.5rem 1.5rem;">
                    <p class="detail-eyebrow" style="color:#fca5a5;">STATUS NONAKTIF</p>
                    <h2>Komik Sedang Dinonaktifkan</h2>
                    <p style="color:var(--muted); max-width:520px; margin:0.65rem auto 1.35rem;">
                        ${escapeHTML(forbidden.message || "Komik ini sedang dinonaktifkan sementara dan tidak dapat dibaca saat ini.")}
                    </p>
                    <a href="home.html" class="detail-read-btn" style="display:inline-flex;">Kembali ke Beranda</a>
                </section>
            `;
            return false;
        }
        if (forbidden?.premium_required) {
            container.innerHTML = renderPremiumPaywall(comic, chapterNumber, accessState);
            return false;
        }
    }

    if (!response.ok) {
        throw new Error(`Gagal mengambil halaman: HTTP ${response.status}`);
    }

    const result = await response.json();

    if (!result.success || !Array.isArray(result.data)) {
        throw new Error("Format data halaman tidak valid.");
    }

    const pages = result.data.sort(
        (a, b) => Number(a.page_number) - Number(b.page_number)
    );

    if (pages.length === 0) {
        renderEmptyChapterState(container, { comic, chapterNumber, canManage });
        return true;
    }

    container.innerHTML = "";

    pages.forEach((page) => {
        const imageUrl = normalizeImageUrl(page.file_path);

        const wrapper = document.createElement("div");
        wrapper.className = "reader-image-page-wrap";

        const image = document.createElement("img");
        image.className = "reader-image-page";
        image.src = imageUrl;
        image.alt = `Halaman ${page.page_number}`;
        image.loading = "lazy";
        image.decoding = "async";

        image.onerror = () => {
            wrapper.innerHTML = `
                <p class="reader-error">
                    Gambar halaman ${page.page_number} gagal dimuat.
                </p>
            `;
        };

        wrapper.appendChild(image);
        container.appendChild(wrapper);
    });
    return true;
}

function normalizeImageUrl(filePath) {
    if (!filePath) {
        throw new Error("File path gambar kosong.");
    }

    let path = String(filePath).replace(/\\/g, "/");

    if (/^https?:\/\//i.test(path)) {
        return path;
    }

    if (path.startsWith("/storage/")) {
        return encodeURI(path);
    }

    if (path.startsWith("storage/")) {
        path = path.substring("storage/".length);
    }

    const storageIndex = path.lastIndexOf("/storage/");

    if (storageIndex !== -1) {
        path = path.substring(storageIndex + "/storage/".length);
    }

    path = path.replace(/^\/+/, "");

    return `${getApiBase()}/storage/` +
        path.split("/").map(segment => encodeURIComponent(segment)).join("/");
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function renderEmptyChapterState(container, {
    comic = null,
    chapterNumber = null,
    title = "",
    description = "",
    canManage = false
} = {}) {
    if (!container) return;

    const bottomNav = document.getElementById("reader-bottom-nav");
    if (bottomNav) {
        bottomNav.hidden = true;
    }

    const chapterLabel = Number.isInteger(Number(chapterNumber)) && Number(chapterNumber) > 0
        ? `Chapter ${Number(chapterNumber)}`
        : "Chapter ini";
    const headingText = title || `${chapterLabel} belum memiliki halaman`;
    const bodyText = description || "Kreator belum mengunggah halaman untuk chapter ini. Silakan kembali lagi nanti atau jelajahi chapter lainnya.";
    const comicDetailHref = comic?.id ? `comic.html?id=${encodeURIComponent(comic.id)}` : "comics.html";

    const primaryAction = canManage
        ? `<a class="reader-empty-btn reader-empty-btn--primary" href="manajemenDataKomik.html">Unggah Halaman di Studio</a>`
        : `<a class="reader-empty-btn reader-empty-btn--primary" href="${comicDetailHref}">Kembali ke Daftar Chapter</a>`;

    const secondaryAction = canManage
        ? `<a class="reader-empty-btn reader-empty-btn--ghost" href="${comicDetailHref}">Lihat Daftar Chapter</a>`
        : `<a class="reader-empty-btn reader-empty-btn--ghost" href="comics.html">Jelajahi Komik Lain</a>`;

    container.innerHTML = `
        <section class="reader-empty-card" aria-label="Status halaman chapter">
            <div class="reader-empty-icon" aria-hidden="true">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"/>
                    <path d="M9.5 9.5h5"/>
                    <path d="M9.5 13h3"/>
                </svg>
            </div>
            <p class="reader-empty-eyebrow">HALAMAN BELUM TERSEDIA</p>
            <h2>${escapeHTML(headingText)}</h2>
            <p class="reader-empty-desc">${escapeHTML(bodyText)}</p>
            <div class="reader-empty-actions">
                ${primaryAction}
                ${secondaryAction}
            </div>
        </section>
    `;
}

function showError(app, message) {
    app.innerHTML = `
        ${header()}

        <main class="reader-page">
            <section class="reader-error">
                <h2>${message}</h2>
                <a href="home.html">Kembali ke beranda</a>
            </section>
        </main>
    `;
    setupSidebar();
}

function updateThemeButtonIfAvailable() {
    const button = document.getElementById("theme-toggle");

    if (!button) return;

    button.setAttribute("aria-label", "Ganti tema");
}