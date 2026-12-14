function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

export function heroSlide(comic, index, allSlides = []) {
    const genres = Array.isArray(comic.genre)
        ? comic.genre.slice(0, 3)
        : String(comic.genre || "")
            .split(",")
            .map(s => s.trim())
            .filter(Boolean)
            .slice(0, 3);

    const chapterCount = Number(comic.chapter) || 0;
    const ratingValue = (Number(comic.rating) || 0).toFixed(1);
    const formatLabel = comic.category || "Komik";
    const metaLine = [formatLabel, ...genres].filter(Boolean).join(" · ");
    const readHref = chapterCount > 0
        ? `reader.html?id=${encodeURIComponent(comic.id)}&ep=1`
        : `comic.html?id=${encodeURIComponent(comic.id)}`;

    const pool = Array.isArray(allSlides) && allSlides.length > 0 ? allSlides : [comic];
    const otherSlides = pool.filter(item => item && String(item.id) !== String(comic.id) && item.cover);
    const pickOther = offset => (otherSlides.length ? otherSlides[offset % otherSlides.length] : comic);

    const panelItems = [
        { item: pickOther(0), featured: false },
        { item: comic, featured: true },
        { item: pickOther(1), featured: false },
        { item: pickOther(2), featured: false }
    ];

    return `
        <article class="hero-slide cover-${escapeHTML(comic.color || "purple")} ${comic.cover ? "has-cover" : ""}"
                 data-slide="${index}">
            <div class="hero-panels" aria-hidden="true">
                ${panelItems.map(({ item, featured }) => `
                    <div class="hero-panel ${featured ? "is-featured" : ""}">
                        ${item && item.cover
                            ? `<img class="hero-panel-img" src="${escapeHTML(item.cover)}" alt="">`
                            : `<span class="hero-panel-fallback">${escapeHTML((item?.title || "?").charAt(0))}</span>`}
                    </div>
                `).join("")}
            </div>

            <div class="hero-overlay" aria-hidden="true"></div>

            <div class="hero-content">
                <p class="hero-eyebrow">PILIHAN COMICID</p>

                <h1>${escapeHTML(comic.title)}</h1>

                <p class="hero-meta-line">${escapeHTML(metaLine)}</p>

                <p class="hero-description">
                    ${escapeHTML(comic.description || "")}
                </p>

                <div class="hero-buttons">
                    <a class="button-primary hero-play-btn" href="${readHref}">
                        <svg class="hero-btn-icon" viewBox="0 0 24 24" aria-hidden="true">
                            <polygon points="6 4 20 12 6 20 6 4"></polygon>
                        </svg>
                        <span>Baca sekarang</span>
                    </a>

                    <a class="button-outline" href="comic.html?id=${encodeURIComponent(comic.id)}">
                        Lihat detail
                    </a>
                </div>

                <div class="hero-stats-line">
                    <span class="hero-rating" title="Rating ${ratingValue}">
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"></path>
                        </svg>
                        <span>${ratingValue}</span>
                    </span>
                    <span class="hero-stats-dot" aria-hidden="true">•</span>
                    <span>${chapterCount > 0 ? `${chapterCount} Chapter` : "Segera hadir"}</span>
                </div>
            </div>
        </article>
    `;
}

let carouselTimerId = null;

export function setupCarousel() {
    if (carouselTimerId) {
        window.clearInterval(carouselTimerId);
        carouselTimerId = null;
    }

    let currentSlide = 0;

    const carousel = document.querySelector(".hero-carousel");
    const slides = document.querySelectorAll(".hero-slide");
    const dots = document.querySelectorAll(".carousel-dot");
    const prevBtn = document.getElementById("hero-prev");
    const nextBtn = document.getElementById("hero-next");

    if (slides.length === 0) return;

    function showSlide(index) {
        currentSlide = (index + slides.length) % slides.length;

        slides.forEach((slide, i) => {
            slide.classList.toggle("active", i === currentSlide);
        });

        dots.forEach((dot, i) => {
            dot.classList.toggle("active", i === currentSlide);
        });
    }

    const startAutoPlay = () => {
        if (carouselTimerId) window.clearInterval(carouselTimerId);
        carouselTimerId = window.setInterval(() => {
            showSlide(currentSlide + 1);
        }, 5500);
    };

    const stopAutoPlay = () => {
        if (carouselTimerId) {
            window.clearInterval(carouselTimerId);
            carouselTimerId = null;
        }
    };

    if (prevBtn) {
        prevBtn.addEventListener("click", () => {
            showSlide(currentSlide - 1);
            startAutoPlay();
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener("click", () => {
            showSlide(currentSlide + 1);
            startAutoPlay();
        });
    }

    dots.forEach(dot => {
        dot.addEventListener("click", () => {
            showSlide(Number(dot.dataset.goSlide));
            startAutoPlay();
        });
    });

    if (carousel) {
        carousel.addEventListener("mouseenter", stopAutoPlay);
        carousel.addEventListener("mouseleave", startAutoPlay);
    }

    showSlide(0);
    startAutoPlay();
}
