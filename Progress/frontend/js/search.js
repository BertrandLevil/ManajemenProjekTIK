import { comicCard } from "./comicsCard.js";

export function setupSearch(allComics) {
    const searchInput = document.getElementById("comic-search");
    const results = document.getElementById("search-results");
    const categoryList = document.getElementById("category-list");
    const genreList = document.getElementById("genre-list");

    if (!searchInput || !results) return;

    let selectedCategory = "All";
    let selectedGenre = "All";

    function filterComics() {
        const query = searchInput.value.trim().toLowerCase();

        const filtered = allComics.filter(comic => {
            const category = comic.category || "";

            const genres = Array.isArray(comic.genre)
                ? comic.genre
                : comic.genre
                    ? [comic.genre]
                    : [];

            const searchableText = [
                comic.title,
                category,
                ...genres
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();

            const matchesQuery = searchableText.includes(query);

            const matchesCategory =
                selectedCategory === "All" ||
                category.toLowerCase() ===
                    selectedCategory.toLowerCase();

            const matchesGenre =
                selectedGenre === "All" ||
                genres.some(genre =>
                    genre.trim().toLowerCase() ===
                    selectedGenre.toLowerCase()
                );

            return matchesQuery && matchesCategory && matchesGenre;
        });

        if (
            !query &&
            selectedCategory === "All" &&
            selectedGenre === "All"
        ) {
            results.hidden = true;
            results.innerHTML = "";
            return;
        }

        results.hidden = false;

        results.innerHTML = `
            <div class="section-heading">
                <div>
                    <p class="section-eyebrow">HASIL PENCARIAN</p>
                    <h2>${filtered.length} komik ditemukan</h2>
                </div>
            </div>

            ${
                filtered.length
                    ? `<div class="comic-grid">
                        ${filtered.map(comic => comicCard(comic)).join("")}
                    </div>`
                    : `<p class="empty-results">
                        Tidak ada komik yang cocok. Coba kata kunci lain.
                    </p>`
            }
        `;
    }

    searchInput.addEventListener("input", filterComics);

    if (categoryList) {
        categoryList.addEventListener("click", event => {
            const button = event.target.closest(".category-chip");
            if (!button) return;

            selectedCategory = button.dataset.category || "All";

            categoryList.querySelectorAll(".category-chip").forEach(item => {
                item.classList.toggle("active", item === button);
            });

            filterComics();

            if (selectedCategory !== "All") {
                results.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }
        });
    }

    if (genreList) {
        genreList.addEventListener("click", event => {
            const button = event.target.closest(".genre-chip");
            if (!button) return;

            selectedGenre = button.dataset.genre || "All";

            genreList.querySelectorAll(".genre-chip").forEach(item => {
                item.classList.toggle("active", item === button);
            });

            filterComics();

            if (selectedGenre !== "All") {
                results.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }
        });
    }
}