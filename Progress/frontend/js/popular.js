import { header, setupSidebar } from "./header.js";
import { getAllComics, syncComicsFromServer } from "./comicData.js";
import { comicCard } from "./comicsCard.js";
import { updateThemeButton } from "./theme.js";

export function frontPopular() {
    const app = document.getElementById("app");
    if (!app) return;

    function renderPopular() {
        const popularComics = getAllComics()
            .filter(comic => comic.isPopular === true)
            .sort((first, second) =>
                (Number(second.rating) || 0) - (Number(first.rating) || 0)
            );

        app.innerHTML = `
            ${header()}
            <main class="trending-main">
                <section aria-labelledby="popular-title">
                    <div class="trending-heading">
                        <span class="trending-heading-icon" aria-hidden="true">
                            <svg viewBox="0 0 24 24">
                                <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"></path>
                            </svg>
                        </span>
                        <div class="trending-heading-copy">
                            <h1 id="popular-title">Komik Populer</h1>
                            <p class="trending-description">
                                Daftar komik dengan rating tertinggi dan paling banyak dibaca di ComicID.
                            </p>
                        </div>
                    </div>
                    ${popularComics.length
                        ? `<div class="comic-grid">${popularComics
                            .map((comic, index) => comicCard(comic, `Top ${index + 1}`))
                            .join("")}</div>`
                        : `<p class="trending-empty">Belum ada komik populer saat ini.</p>`
                    }
                </section>
            </main>
        `;
    }

    renderPopular();
    syncComicsFromServer().then(changed => {
        if (changed) {
            renderPopular();
            setupSidebar();
            updateThemeButton();
        }
    });
}
