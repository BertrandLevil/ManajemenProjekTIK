const escapeHTML = value =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);

const RATING_LABELS = {
    1: "Kurang",
    2: "Cukup",
    3: "Bagus",
    4: "Sangat Bagus",
    5: "Luar Biasa"
};

function renderStarSvg(size = 16, filled = false) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${filled ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
}

function getInitials(name) {
    const clean = String(name || "P").trim();
    if (!clean) return "P";
    const parts = clean.split(/\s+/);
    if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
}

export function frontReview(comic, chapter = null) {
    const ratingKey = `comicid_ratings_${comic.id}`;
    const commentKey = `comicid_comments_${comic.id}`;

    const commentsContainerId = chapter === null
        ? "detail-comments"
        : "reader-comments";

    let currentCommentSort = "newest";
    let ratingNotice = null;
    let commentNotice = null;

    let ratings = JSON.parse(
        localStorage.getItem(ratingKey) || "[]"
    );

    let comments = JSON.parse(
        localStorage.getItem(commentKey) || "[]"
    );

    comments = comments.map((comment, index) => ({
        ...comment,
        id: comment.id || `comment-${Date.now()}-${index}`,
        createdAt: comment.createdAt || (Date.now() + index),
        chapter: Number.isInteger(comment.chapter)
            ? comment.chapter
            : null
    }));

    localStorage.setItem(commentKey, JSON.stringify(comments));

    function frontRatings() {
        const average = ratings.length
            ? ratings.reduce((sum, item) => sum + item.score, 0) / ratings.length
            : 0;
        const clampedAvg = Math.min(5, Math.max(0, average));
        const fillPct = ratings.length ? (clampedAvg / 5) * 100 : 0;

        const currentEmail = localStorage.getItem("comicid_logged_in_email") || "";
        const userRating = currentEmail
            ? Number(ratings.find(item => item.email === currentEmail)?.score || 0)
            : 0;

        const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        ratings.forEach(item => {
            const s = Math.round(Number(item.score));
            if (s >= 1 && s <= 5) counts[s] += 1;
        });

        return `
            <div class="rating-panel">
                <div class="rating-board">
                    <div class="rating-score-card">
                        <div class="rating-score-value">
                            <strong>${clampedAvg.toFixed(1)}</strong>
                            <span>/ 5</span>
                        </div>
                        <div class="rating-avg-stars" aria-label="${ratings.length ? `Rata-rata ${clampedAvg.toFixed(1)} dari 5 bintang` : "Belum ada penilaian pembaca"}">
                            <div class="rating-stars-track">
                                ${Array.from({ length: 5 }, () => renderStarSvg(16, false)).join("")}
                            </div>
                            <div class="rating-stars-fill" style="width: ${fillPct.toFixed(1)}%">
                                ${Array.from({ length: 5 }, () => renderStarSvg(16, true)).join("")}
                            </div>
                        </div>
                        <p class="rating-score-meta">
                            ${ratings.length
                                ? `${ratings.length} penilaian pembaca`
                                : "Belum ada penilaian"}
                        </p>
                    </div>

                    <div class="rating-breakdown" aria-label="Distribusi rating bintang">
                        ${[5, 4, 3, 2, 1].map(star => {
                            const count = counts[star];
                            const barPct = ratings.length ? (count / ratings.length) * 100 : 0;
                            return `
                                <div class="rating-bar-row">
                                    <span class="rating-bar-label">
                                        ${star}
                                        ${renderStarSvg(12, true)}
                                    </span>
                                    <div class="rating-bar-track">
                                        <div class="rating-bar-fill" style="width: ${barPct.toFixed(1)}%"></div>
                                    </div>
                                    <span class="rating-bar-count">${count}</span>
                                </div>
                            `;
                        }).join("")}
                    </div>
                </div>

                <form id="comic-rating-form" class="rating-form" novalidate>
                    <input type="hidden" id="comic-rating" value="${userRating > 0 ? userRating : ""}">
                    <div class="rating-input-group">
                        <span class="rating-input-label">
                            ${userRating > 0 ? "Rating kamu:" : "Beri rating komik ini:"}
                        </span>
                        <div class="rating-star-picker" role="radiogroup" aria-label="Pilih rating komik">
                            ${[1, 2, 3, 4, 5].map(score => `
                                <button type="button"
                                        class="rating-star-btn ${score <= userRating ? "is-active" : ""}"
                                        data-rating-value="${score}"
                                        role="radio"
                                        aria-checked="${score === userRating ? "true" : "false"}"
                                        aria-label="${score} bintang - ${RATING_LABELS[score]}">
                                    ${renderStarSvg(20, score <= userRating)}
                                </button>
                            `).join("")}
                        </div>
                        <span id="rating-selected-label" class="rating-selected-label">
                            ${userRating > 0 ? `${userRating}/5 · ${RATING_LABELS[userRating]}` : "Pilih bintang"}
                        </span>
                    </div>

                    <button type="submit" class="rating-submit-btn">
                        ${userRating > 0 ? "Perbarui Rating" : "Kirim Rating"}
                    </button>
                </form>

                <p id="rating-feedback"
                   class="rating-feedback ${ratingNotice ? `is-${ratingNotice.type}` : ""}"
                   role="status"
                   ${ratingNotice ? "" : "hidden"}>${ratingNotice ? escapeHTML(ratingNotice.text) : ""}</p>
            </div>
        `;
    }

    function frontComments() {
        const sortedComments = comments
            .filter(comment =>
                chapter === null || comment.chapter === chapter
            )
            .slice()
            .sort((a, b) => {
                if (currentCommentSort === "oldest") {
                    return a.createdAt - b.createdAt;
                }

                return b.createdAt - a.createdAt;
            });

        const placeholderText = chapter === null
            ? "Bagaimana pendapatmu tentang komik ini?"
            : `Bagaimana pendapatmu tentang Chapter ${chapter}?`;

        return `
            <form id="comic-comment-form" class="comment-form" novalidate>
                <div class="comment-composer">
                    <label for="comic-comment" class="comment-sr-label">Tulis komentar</label>
                    <textarea
                        id="comic-comment"
                        rows="3"
                        maxlength="1000"
                        placeholder="${escapeHTML(placeholderText)}"
                        required
                    ></textarea>
                    <div class="comment-composer-footer">
                        <span id="comment-char-count" class="comment-char-count">0 / 1000</span>
                        <button type="submit" class="comment-submit-btn">Kirim Komentar</button>
                    </div>
                </div>
                <p id="comment-feedback"
                   class="comment-feedback ${commentNotice ? `is-${commentNotice.type}` : ""}"
                   role="status"
                   ${commentNotice ? "" : "hidden"}>${commentNotice ? escapeHTML(commentNotice.text) : ""}</p>
            </form>

            <div class="comment-toolbar">
                <div class="comment-count">
                    <strong>${sortedComments.length}</strong>
                    <span>Komentar</span>
                </div>

                <div class="comment-sort-group" role="group" aria-label="Urutkan komentar">
                    <button type="button"
                            class="comment-sort-btn ${currentCommentSort === "newest" ? "is-active" : ""}"
                            data-comment-sort="newest"
                            aria-pressed="${currentCommentSort === "newest" ? "true" : "false"}">
                        Terbaru
                    </button>
                    <button type="button"
                            class="comment-sort-btn ${currentCommentSort === "oldest" ? "is-active" : ""}"
                            data-comment-sort="oldest"
                            aria-pressed="${currentCommentSort === "oldest" ? "true" : "false"}">
                        Terlama
                    </button>
                </div>
            </div>

            <div class="comment-list">
                ${sortedComments.length
                    ? sortedComments.map(comment => `
                        <article class="comment-item"
                            data-comment-id="${escapeHTML(comment.id)}">
                            <div class="comment-avatar" aria-hidden="true">${escapeHTML(getInitials(comment.username))}</div>
                            <div class="comment-body">
                                <div class="comment-header">
                                    <strong>${escapeHTML(comment.username)}</strong>
                                    <span class="comment-scope-badge">
                                        ${comment.chapter !== null
                                            ? `Chapter ${comment.chapter}`
                                            : "Detail Komik"}
                                    </span>
                                    <span class="comment-date">${escapeHTML(comment.date)}</span>
                                </div>
                                <p class="comment-text">${escapeHTML(comment.text)}</p>
                            </div>
                        </article>
                    `).join("")
                    : `
                        <div class="comment-empty">
                            <p class="comment-empty-title">Belum ada komentar</p>
                            <p class="comment-empty-sub">Jadilah yang pertama membagikan pendapatmu.</p>
                        </div>
                    `
                }
            </div>
        `;
    }

    function refreshReviews() {
        const commentsContainer =
            document.getElementById(commentsContainerId);

        if (!commentsContainer) return;

        commentsContainer.innerHTML = frontComments();

        if (chapter === null) {
            const ratingsContainer =
                document.getElementById("detail-ratings");

            if (ratingsContainer) {
                ratingsContainer.innerHTML = frontRatings();
            }

            bindRatingEvents();
        }

        bindCommentForm();
        bindCommentEvents();
    }

    function bindRatingEvents() {
        const ratingForm =
            document.getElementById("comic-rating-form");

        if (!ratingForm) return;

        const ratingInput = document.getElementById("comic-rating");
        const picker = ratingForm.querySelector(".rating-star-picker");
        const starBtns = Array.from(ratingForm.querySelectorAll(".rating-star-btn"));
        const labelEl = document.getElementById("rating-selected-label");
        const feedbackEl = document.getElementById("rating-feedback");

        const paintStars = (previewScore, committedScore) => {
            const activeScore = previewScore > 0 ? previewScore : committedScore;
            starBtns.forEach(btn => {
                const val = Number(btn.dataset.ratingValue);
                const lit = val <= activeScore;
                btn.classList.toggle("is-active", lit);
                btn.classList.toggle("is-preview", previewScore > 0 && val <= previewScore);
                btn.setAttribute("aria-checked", val === committedScore ? "true" : "false");
                const svg = btn.querySelector("svg");
                if (svg) svg.setAttribute("fill", lit ? "currentColor" : "none");
            });
            if (labelEl) {
                labelEl.textContent = activeScore > 0
                    ? `${activeScore}/5 · ${RATING_LABELS[activeScore]}`
                    : "Pilih bintang";
            }
        };

        const showInlineFeedback = (text, type = "error") => {
            if (!feedbackEl) return;
            feedbackEl.textContent = text;
            feedbackEl.className = `rating-feedback is-${type}`;
            feedbackEl.hidden = false;
        };

        starBtns.forEach(btn => {
            const val = Number(btn.dataset.ratingValue);
            btn.addEventListener("mouseenter", () => {
                paintStars(val, Number(ratingInput.value || 0));
            });
            btn.addEventListener("click", () => {
                ratingInput.value = String(val);
                ratingNotice = null;
                if (feedbackEl) feedbackEl.hidden = true;
                paintStars(0, val);
            });
        });

        picker?.addEventListener("mouseleave", () => {
            paintStars(0, Number(ratingInput.value || 0));
        });

        ratingForm.addEventListener("submit", event => {
            event.preventDefault();

            const email = localStorage.getItem(
                "comicid_logged_in_email"
            );

            if (!email) {
                showInlineFeedback("Silakan login terlebih dahulu untuk memberi rating.", "error");
                return;
            }

            const score = Number(ratingInput.value);

            if (score < 1 || score > 5) {
                showInlineFeedback("Pilih 1 hingga 5 bintang terlebih dahulu.", "error");
                return;
            }

            const alreadyRated = ratings.some(rating => rating.email === email);
            ratings = ratings.filter(
                rating => rating.email !== email
            );

            ratings.push({ email, score });

            localStorage.setItem(
                ratingKey,
                JSON.stringify(ratings)
            );

            const userId = parseInt(localStorage.getItem("comicid_user_id") || "0", 10);
            const comicId = parseInt(comic.id || "0", 10);
            if (userId > 0 && comicId > 0) {
                const apiBase = window.location.origin.startsWith("http") ? "" : "http://localhost:8080";
                fetch(`${apiBase}/api/reviews`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        user_id: userId,
                        comic_id: comicId,
                        comment: `Rating ${score} bintang`,
                        rating: score
                    })
                }).catch(err => console.warn("Sync rating ke server:", err));
            }

            ratingNotice = {
                type: "success",
                text: alreadyRated ? "Rating kamu berhasil diperbarui." : "Terima kasih! Rating kamu berhasil disimpan."
            };
            refreshReviews();
        });
    }

    function bindCommentForm() {
        const commentForm =
            document.getElementById("comic-comment-form");

        if (!commentForm) return;

        const commentInput = document.getElementById("comic-comment");
        const charCountEl = document.getElementById("comment-char-count");
        const feedbackEl = document.getElementById("comment-feedback");

        const showInlineCommentFeedback = (text, type = "error") => {
            if (!feedbackEl) return;
            feedbackEl.textContent = text;
            feedbackEl.className = `comment-feedback is-${type}`;
            feedbackEl.hidden = false;
        };

        commentInput?.addEventListener("input", () => {
            const len = commentInput.value.length;
            if (charCountEl) {
                charCountEl.textContent = `${len} / 1000`;
            }
            if (feedbackEl && !feedbackEl.hidden) {
                feedbackEl.hidden = true;
            }
            commentNotice = null;
        });

        commentForm.addEventListener("submit", event => {
            event.preventDefault();

            const email = localStorage.getItem(
                "comicid_logged_in_email"
            );

            if (!email) {
                showInlineCommentFeedback("Silakan login terlebih dahulu untuk mengirim komentar.", "error");
                return;
            }

            const commentText = (commentInput?.value || "").trim();

            if (!commentText) {
                showInlineCommentFeedback("Tulis komentar terlebih dahulu sebelum mengirim.", "error");
                commentInput?.focus();
                return;
            }

            const username = email
                ? localStorage.getItem(`comicid_username_${email}`) || "Pembaca"
                : "Pembaca";

            comments.push({
                id: `comment-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
                username,
                text: commentText,
                chapter: chapter === null ? null : chapter,
                date: new Date().toLocaleString("id-ID"),
                createdAt: Date.now()
            });

            localStorage.setItem(
                commentKey,
                JSON.stringify(comments)
            );

            const userId = parseInt(localStorage.getItem("comicid_user_id") || "0", 10);
            const comicId = parseInt(comic.id || "0", 10);
            if (userId > 0 && comicId > 0) {
                const apiBase = window.location.origin.startsWith("http") ? "" : "http://localhost:8080";
                fetch(`${apiBase}/api/reviews`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        user_id: userId,
                        comic_id: comicId,
                        comment: commentText,
                        rating: 5
                    })
                }).catch(err => console.warn("Sync komentar ke server:", err));
            }

            commentNotice = {
                type: "success",
                text: "Komentar berhasil dikirim."
            };
            refreshReviews();
        });
    }

    function bindCommentEvents() {
        const commentContainer =
            document.getElementById(commentsContainerId);

        if (!commentContainer) return;

        commentContainer.querySelectorAll("[data-comment-sort]").forEach(btn => {
            btn.addEventListener("click", () => {
                const nextSort = btn.dataset.commentSort || "newest";
                if (nextSort === currentCommentSort) return;
                currentCommentSort = nextSort;
                commentContainer.innerHTML = frontComments();
                bindCommentForm();
                bindCommentEvents();
            });
        });
    }

    refreshReviews();
}