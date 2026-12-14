import { header, setupSidebar } from "./header.js";
import { getAllComics, syncComicsFromServer } from "./comicData.js";
import { comicCard } from "./comicsCard.js";
import { updateThemeButton } from "./theme.js";

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

export function frontComics() {
    const app = document.getElementById("app");
    if (!app) return;

    let searchQuery = "";
    let selectedFormat = "All";
    let sortBy = "rating";

    function renderCatalog() {
        const allComics = getAllComics();
        const formats = [
            "All",
            ...Array.from(new Set(allComics.map(c => String(c.category || "").trim()).filter(Boolean)))
        ];

        const q = searchQuery.trim().toLowerCase();
        const filtered = allComics
            .filter(comic => {
                const matchesFormat =
                    selectedFormat === "All" ||
                    String(comic.category || "").toLowerCase() === selectedFormat.toLowerCase();
                if (!matchesFormat) return false;
                if (!q) return true;
                const genres = Array.isArray(comic.genre) ? comic.genre.join(" ") : String(comic.genre || "");
                const haystack = `${comic.title || ""} ${comic.author || ""} ${comic.category || ""} ${genres}`.toLowerCase();
                return haystack.includes(q);
            })
            .sort((a, b) => {
                if (sortBy === "az") {
                    return String(a.title || "").localeCompare(String(b.title || ""), "id");
                }
                if (sortBy === "chapters") {
                    return (Number(b.chapter) || 0) - (Number(a.chapter) || 0);
                }
                return (Number(b.rating) || 0) - (Number(a.rating) || 0);
            });

        app.innerHTML = `
            ${header()}
            <main class="trending-main">
                <section aria-labelledby="comics-catalog-title">
                    <div class="trending-heading">
                        <span class="trending-heading-icon" aria-hidden="true">
                            <svg viewBox="0 0 24 24">
                                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
                                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"></path>
                            </svg>
                        </span>
                        <div class="trending-heading-copy">
                            <h1 id="comics-catalog-title">Jelajahi Komik</h1>
                            <p class="trending-description">
                                Temukan semua komik, manga, manhwa, dan manhua pilihan di ComicID (${filtered.length} judul).
                            </p>
                        </div>
                    </div>

                    <div class="search-section" style="margin-top: 0; margin-bottom: 18px;">
                        <div class="category-list" id="catalog-format-list" style="margin: 0;">
                            ${formats.map(fmt => `
                                <button type="button"
                                        class="category-chip ${fmt.toLowerCase() === selectedFormat.toLowerCase() ? "active" : ""}"
                                        data-catalog-format="${escapeHTML(fmt)}">
                                    ${escapeHTML(fmt)}
                                </button>
                            `).join("")}
                        </div>

                        <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
                            <label class="search-box" style="min-width: 240px;">
                                <svg class="search-icon" viewBox="0 0 24 24" aria-hidden="true">
                                    <circle cx="10.8" cy="10.8" r="6.3"></circle>
                                    <path d="m15.5 15.5 4.2 4.2"></path>
                                </svg>
                                <input id="catalog-search-input"
                                       type="search"
                                       value="${escapeHTML(searchQuery)}"
                                       placeholder="Cari judul, author, atau genre..."
                                       autocomplete="off">
                            </label>
                            <select id="catalog-sort-select" class="category-chip" aria-label="Urutkan komik" style="cursor:pointer;">
                                <option value="rating" ${sortBy === "rating" ? "selected" : ""}>Rating Tertinggi</option>
                                <option value="chapters" ${sortBy === "chapters" ? "selected" : ""}>Chapter Terbanyak</option>
                                <option value="az" ${sortBy === "az" ? "selected" : ""}>Judul A–Z</option>
                            </select>
                        </div>
                    </div>

                    ${filtered.length
                        ? `<div class="comic-grid">${filtered.map(comic => comicCard(comic)).join("")}</div>`
                        : `<p class="trending-empty">Tidak ada komik yang cocok dengan pencarianmu.</p>`
                    }
                </section>
            </main>
        `;

        setupSidebar();
        updateThemeButton();

        const searchEl = document.getElementById("catalog-search-input");
        if (searchEl) {
            searchEl.addEventListener("input", event => {
                searchQuery = event.target.value;
                const pos = searchEl.selectionStart;
                renderCatalog();
                const nextSearchEl = document.getElementById("catalog-search-input");
                if (nextSearchEl) {
                    nextSearchEl.focus();
                    if (typeof pos === "number") {
                        nextSearchEl.setSelectionRange(pos, pos);
                    }
                }
            });
        }

        const formatListEl = document.getElementById("catalog-format-list");
        if (formatListEl) {
            formatListEl.addEventListener("click", event => {
                const btn = event.target.closest("[data-catalog-format]");
                if (!btn) return;
                selectedFormat = btn.dataset.catalogFormat || "All";
                renderCatalog();
            });
        }

        const sortEl = document.getElementById("catalog-sort-select");
        if (sortEl) {
            sortEl.addEventListener("change", event => {
                sortBy = event.target.value || "rating";
                renderCatalog();
            });
        }
    }

    renderCatalog();
    syncComicsFromServer().then(changed => {
        if (changed) {
            renderCatalog();
        }
    });
}
