import { header, setupSidebar } from "./header.js";
import { getApiBase, getAllComics, mapApiComicToLocal } from "./comicData.js";
import { comicCard } from "./comicsCard.js";
import { updateThemeButton } from "./theme.js";

export async function frontBookmark() {
    const app = document.getElementById("app");

    if (!app) return;

    const isLoggedIn =
        localStorage.getItem("comicid_logged_in") === "true";

    const role = localStorage.getItem("comicid_logged_in_role");

    if (!isLoggedIn || !["Pembaca", "Kreator"].includes(role)) {
        window.location.href = "login.html";
        return;
    }

    const userId = localStorage.getItem("comicid_user_id");

    if (!userId) {
        window.location.href = "login.html";
        return;
    }

    const apiBase = getApiBase();
    const bookmarkKey = `comicid_bookmarks_${userId}`;

    let localBookmarkIds = [];
    try {
        const parsed = JSON.parse(localStorage.getItem(bookmarkKey) || "[]");
        localBookmarkIds = Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        console.error("Gagal membaca bookmark:", error);
    }

    const cachedComics = getAllComics({ includeUnverified: true });
    const cachedById = new Map(cachedComics.map(comic => [String(comic.id), comic]));

    let serverBookmarks = null;
    try {
        const res = await fetch(`${apiBase}/api/bookmarks?user_id=${encodeURIComponent(userId)}`);
        if (res.ok) {
            const json = await res.json();
            if (json && json.success && Array.isArray(json.data)) {
                serverBookmarks = json.data;
            }
        }
    } catch (error) {
        console.warn("Gagal memuat bookmark dari backend:", error);
    }

    let bookmarkedComics = [];
    if (serverBookmarks !== null) {
        const mergedIds = [];
        for (const item of serverBookmarks) {
            const idStr = String(item.comic_id);
            if (!mergedIds.includes(idStr)) mergedIds.push(idStr);

            const cached = cachedById.get(idStr);
            if (cached) {
                bookmarkedComics.push({
                    ...cached,
                    isActive: item.is_active !== false
                });
            } else {
                bookmarkedComics.push(mapApiComicToLocal({
                    id: item.comic_id,
                    title: item.comic_name || "Komik",
                    studio: item.studio || "-",
                    rating: item.rating ?? 0,
                    is_active: item.is_active !== false
                }));
            }
        }

        // Sertakan bookmark lokal jika belum tersinkron ke server
        for (const localId of localBookmarkIds) {
            const idStr = String(localId);
            if (mergedIds.includes(idStr)) continue;
            const cached = cachedById.get(idStr);
            if (cached) {
                bookmarkedComics.push(cached);
            }
        }
    } else {
        bookmarkedComics = cachedComics.filter(comic =>
            localBookmarkIds.some(id => String(id) === String(comic.id))
        );
    }

    app.innerHTML = `
        ${header()}

        <main class="trending-main">
            <section aria-labelledby="bookmark-title">

                <div class="trending-heading">
                    <span class="trending-heading-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24">
                            <path d="M6 3h12v18l-6-4-6 4z"></path>
                        </svg>
                    </span>

                    <div class="trending-heading-copy">
                        <h1 id="bookmark-title">Bookmark Saya</h1>

                        <p class="trending-description">
                            Kumpulan komik yang kamu simpan. Komik yang sedang dinonaktifkan tetap tampil dengan label Nonaktif.
                        </p>
                    </div>
                </div>

                ${
                    bookmarkedComics.length
                        ? `
                            <div class="comic-grid">
                                ${bookmarkedComics
                                    .map(comic => comicCard(comic))
                                    .join("")}
                            </div>
                        `
                        : `
                            <p class="trending-empty">
                                Kamu belum menyimpan komik apa pun.
                                Yuk, cari komik dan tambahkan ke Bookmark!
                            </p>
                        `
                }

            </section>
        </main>
    `;

    setupSidebar();
    updateThemeButton();
}