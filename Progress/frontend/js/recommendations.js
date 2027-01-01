import { getApiBase, getAllComics, mapApiComicToLocal, syncComicsFromServer } from "./comicData.js";
import { comicCard } from "./comicsCard.js";
import { header, setupSidebar } from "./header.js";
import { showActionNotice } from "./actionStatus.js";
import { updateThemeButton } from "./theme.js";

const REC_CLICKS_PREFIX = "comicid_rec_clicks_";
const DEFAULT_HOME_LIMIT = 4;
const DEFAULT_PAGE_LIMIT = 20;
const DEFAULT_SIMILAR_LIMIT = 4;

const GENRE_SYNONYMS = {
    aksi: "action",
    petualangan: "adventure",
    fantasi: "fantasy",
    komedi: "comedy",
    romansa: "romance",
    "fiksi ilmiah": "sci-fi",
    misteri: "mystery",
    horor: "horror",
    kehidupan: "slice of life",
    sejarah: "historical",
    tragedi: "tragedy",
    supranatural: "supernatural",
    dewasa: "mature",
    kerajaan: "kingdom"
};

const STOPWORDS = new Set([
    "yang", "dan", "di", "ke", "dari", "untuk", "dengan", "pada", "ini", "itu",
    "dalam", "adalah", "akan", "tidak", "atau", "juga", "oleh", "karena", "sebagai",
    "tentang", "mereka", "saya", "aku", "dia", "nya", "saat", "setelah", "ketika",
    "the", "and", "of", "to", "in", "a", "is", "that", "for", "with"
]);

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function renderAiSparkleIcon(size = 14) {
    return `
        <svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z"></path>
            <path d="m19 14 .9 2.6L22 17.5l-2.1.9L19 21l-.9-2.6-2.1-.9 2.1-.9L19 14Z"></path>
        </svg>
    `;
}

function normalizeToken(raw) {
    const clean = String(raw || "").trim().toLowerCase();
    if (!clean) return "";
    return GENRE_SYNONYMS[clean] || clean;
}

function getNormalizedGenres(comic) {
    const raw = Array.isArray(comic?.genre)
        ? comic.genre
        : typeof comic?.genre === "string"
            ? comic.genre.split(",")
            : [];
    const set = new Set();
    raw.forEach(item => {
        const norm = normalizeToken(item);
        if (norm) set.add(norm);
    });
    return Array.from(set);
}

function tokenizeDescription(comic) {
    const text = [comic?.title, comic?.author, comic?.description]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
    const tokens = text.match(/[a-z0-9]{4,}/g) || [];
    const unique = new Set();
    tokens.forEach(tok => {
        if (!STOPWORDS.has(tok)) unique.add(tok);
    });
    return unique;
}

function getViewerSession() {
    const isLoggedIn = localStorage.getItem("comicid_logged_in") === "true";
    const userId = Number.parseInt(localStorage.getItem("comicid_user_id") || "0", 10);
    const email = localStorage.getItem("comicid_logged_in_email") || "";
    const role = localStorage.getItem("comicid_logged_in_role") || "";
    return {
        isLoggedIn: isLoggedIn && userId > 0,
        userId: isLoggedIn && userId > 0 ? userId : 0,
        email,
        role
    };
}

function getLocalBookmarks(userId) {
    if (!userId) return [];
    try {
        const list = JSON.parse(localStorage.getItem(`comicid_bookmarks_${userId}`) || "[]");
        return Array.isArray(list) ? list.map(Number).filter(n => n > 0) : [];
    } catch {
        return [];
    }
}

function getLocalRecentClicks(userId) {
    const key = `${REC_CLICKS_PREFIX}${userId || "guest"}`;
    try {
        const list = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(list) ? list : [];
    } catch {
        return [];
    }
}

function recordRecommendationClick(userId, comic) {
    if (!comic || !comic.id) return;
    const key = `${REC_CLICKS_PREFIX}${userId || "guest"}`;
    const existing = getLocalRecentClicks(userId).filter(
        entry => Number(entry.id) !== Number(comic.id)
    );
    existing.unshift({
        id: Number(comic.id),
        category: comic.category || "",
        genres: Array.isArray(comic.genre) ? comic.genre : [],
        ts: Date.now()
    });
    try {
        localStorage.setItem(key, JSON.stringify(existing.slice(0, 15)));
    } catch {
        // ignore storage quota errors
    }
}

async function fetchUserHistoryIds(userId) {
    if (!userId) return [];
    try {
        const res = await fetch(`${getApiBase()}/api/history?user_id=${encodeURIComponent(userId)}`);
        if (!res.ok) return [];
        const json = await res.json();
        if (!json?.success || !Array.isArray(json.data)) return [];
        return json.data.map(item => Number(item.comic_id)).filter(n => n > 0);
    } catch {
        return [];
    }
}

function collectLocalUserSignals(session, allComics, serverHistoryIds = []) {
    const genreWeights = new Map();
    const formatWeights = new Map();
    const interactedIds = new Set(serverHistoryIds);
    const dislikedIds = new Set();
    const referenceTitles = [];

    const addWeight = (comic, weight) => {
        if (!comic) return;
        if (weight > 0 && comic.title) {
            referenceTitles.push({ title: comic.title, weight });
        }
        const cat = normalizeToken(comic.category);
        if (cat) {
            formatWeights.set(cat, (formatWeights.get(cat) || 0) + weight * 0.7);
        }
        getNormalizedGenres(comic).forEach(g => {
            genreWeights.set(g, (genreWeights.get(g) || 0) + weight);
        });
    };

    const comicMap = new Map(allComics.map(c => [Number(c.id), c]));

    serverHistoryIds.forEach((cid, idx) => {
        const decay = Math.max(0.4, 1 - idx * 0.08);
        addWeight(comicMap.get(cid), 2.2 * decay);
    });

    const bookmarks = getLocalBookmarks(session.userId);
    bookmarks.forEach(cid => {
        interactedIds.add(cid);
        addWeight(comicMap.get(cid), 3.0);
    });

    if (session.email) {
        allComics.forEach(comic => {
            try {
                const ratings = JSON.parse(localStorage.getItem(`comicid_ratings_${comic.id}`) || "[]");
                if (!Array.isArray(ratings)) return;
                const mine = ratings.find(r => r.email === session.email);
                if (!mine) return;
                const score = Number(mine.score) || 0;
                if (score >= 4) {
                    interactedIds.add(Number(comic.id));
                    addWeight(comic, score === 5 ? 3.2 : 2.0);
                } else if (score > 0 && score <= 2) {
                    dislikedIds.add(Number(comic.id));
                    addWeight(comic, -1.5);
                }
            } catch {
                // ignore malformed storage
            }
        });
    }

    const recentClicks = getLocalRecentClicks(session.userId);
    recentClicks.forEach((entry, idx) => {
        const decay = Math.max(0.35, 1 - idx * 0.1);
        const matched = comicMap.get(Number(entry.id));
        if (matched) {
            addWeight(matched, 1.2 * decay);
        } else {
            (entry.genres || []).forEach(g => {
                const norm = normalizeToken(g);
                if (norm) genreWeights.set(norm, (genreWeights.get(norm) || 0) + 1.2 * decay);
            });
        }
    });

    referenceTitles.sort((a, b) => b.weight - a.weight);

    return {
        genreWeights,
        formatWeights,
        interactedIds,
        dislikedIds,
        hasSignals: genreWeights.size > 0 || interactedIds.size > 0,
        topReferenceTitle: referenceTitles[0]?.title || ""
    };
}

function formatGenreLabel(normGenre) {
    return String(normGenre || "")
        .split(" ")
        .map(part => part ? part[0].toUpperCase() + part.slice(1) : "")
        .join(" ");
}

function scoreCandidateForUser(comic, signals, allComics) {
    const genres = getNormalizedGenres(comic);
    const cat = normalizeToken(comic.category);
    const ratingNorm = Math.min(1, Math.max(0, (Number(comic.rating) || 0) / 10));

    if (!signals.hasSignals) {
        const popBoost = comic.isTrending ? 0.08 : comic.isPopular ? 0.04 : 0;
        const score = Math.min(0.99, Math.max(0.6, ratingNorm * 0.88 + popBoost));
        const reason = comic.isTrending
            ? "Sedang trending dengan rating tinggi"
            : `Rating tinggi ${(Number(comic.rating) || 0).toFixed(1)}/10`;
        return { score, reason, matchedGenres: [] };
    }

    let maxPossible = 0;
    for (const val of signals.genreWeights.values()) {
        if (val > 0) maxPossible += val;
    }

    let genreOverlap = 0;
    const matchedGenres = [];
    genres.forEach(g => {
        const w = signals.genreWeights.get(g) || 0;
        if (w > 0) {
            genreOverlap += w;
            matchedGenres.push({ name: g, weight: w });
        } else if (w < 0) {
            genreOverlap += w * 0.5;
        }
    });

    matchedGenres.sort((a, b) => b.weight - a.weight);

    const formatScore = cat && (signals.formatWeights.get(cat) || 0) > 0 ? 0.14 : 0;
    const cbfScore = maxPossible > 0 ? Math.min(1, Math.max(0, genreOverlap / Math.max(3, maxPossible * 0.45))) : 0;

    // Collaborative / reference similarity boost against interacted comics
    let bestRefTitle = signals.topReferenceTitle;
    let bestRefSim = 0;
    if (signals.interactedIds.size > 0) {
        const comicMap = new Map(allComics.map(c => [Number(c.id), c]));
        signals.interactedIds.forEach(refId => {
            const refComic = comicMap.get(refId);
            if (!refComic || Number(refComic.id) === Number(comic.id)) return;
            const sim = computeContentSimilarity(refComic, comic).similarity;
            if (sim > bestRefSim) {
                bestRefSim = sim;
                bestRefTitle = refComic.title;
            }
        });
    }

    const totalScore = Math.min(
        0.99,
        Math.max(0.45, cbfScore * 0.55 + bestRefSim * 0.22 + formatScore + ratingNorm * 0.23)
    );

    let reason = `Pilihan rating ${(Number(comic.rating) || 0).toFixed(1)}/10`;
    if (matchedGenres.length > 0) {
        const topLabels = matchedGenres.slice(0, 2).map(m => formatGenreLabel(m.name));
        reason = `Cocok minat ${topLabels.join(" & ")}`;
    } else if (bestRefSim >= 0.3 && bestRefTitle) {
        reason = `Mirip ${bestRefTitle}`;
    } else if (cat && (signals.formatWeights.get(cat) || 0) > 0) {
        reason = `Format ${comic.category} favoritmu`;
    }

    return { score: totalScore, reason, matchedGenres };
}

function computeContentSimilarity(sourceComic, candidateComic) {
    const sourceGenres = new Set(getNormalizedGenres(sourceComic));
    const candGenres = new Set(getNormalizedGenres(candidateComic));

    let genreIntersect = 0;
    const sharedGenres = [];
    candGenres.forEach(g => {
        if (sourceGenres.has(g)) {
            genreIntersect += 1;
            sharedGenres.push(g);
        }
    });
    const genreUnion = new Set([...sourceGenres, ...candGenres]).size;
    const genreJaccard = genreUnion > 0 ? genreIntersect / genreUnion : 0;

    const sameCategory =
        normalizeToken(sourceComic.category) &&
        normalizeToken(sourceComic.category) === normalizeToken(candidateComic.category)
            ? 1
            : 0;

    const sameAuthor =
        sourceComic.author &&
        candidateComic.author &&
        String(sourceComic.author).trim().toLowerCase() === String(candidateComic.author).trim().toLowerCase()
            ? 1
            : 0;

    const sourceTokens = tokenizeDescription(sourceComic);
    const candTokens = tokenizeDescription(candidateComic);
    let tokenOverlap = 0;
    candTokens.forEach(tok => {
        if (sourceTokens.has(tok)) tokenOverlap += 1;
    });
    const tokenDenom = Math.sqrt(Math.max(1, sourceTokens.size) * Math.max(1, candTokens.size));
    const textCosine = tokenDenom > 0 ? Math.min(1, tokenOverlap / tokenDenom) : 0;

    const ratingPrior = Math.min(1, Math.max(0, (Number(candidateComic.rating) || 0) / 10));

    const similarity = Math.min(
        0.99,
        genreJaccard * 0.58 + sameCategory * 0.16 + textCosine * 0.14 + sameAuthor * 0.06 + ratingPrior * 0.06
    );

    let reason = `Sama-sama ${candidateComic.category || "komik"} populer`;
    if (sharedGenres.length > 0) {
        const labels = sharedGenres.slice(0, 2).map(formatGenreLabel);
        reason = `Genre serupa: ${labels.join(", ")}`;
    } else if (sameAuthor) {
        reason = `Kreator sama: ${candidateComic.author}`;
    } else if (sameCategory) {
        reason = `Format ${candidateComic.category} & tema senada`;
    }

    return { similarity, reason, sharedGenres };
}

function buildDiversifiedRotation(scoredList, limit, offsetSeed = 0) {
    if (scoredList.length <= limit) return scoredList;
    if (offsetSeed === 0) return scoredList.slice(0, limit);

    // Keep top anchor item, then rotate within top pool for refresh variety
    const poolSize = Math.min(scoredList.length, limit + 4);
    const pool = scoredList.slice(0, poolSize);
    const shift = offsetSeed % pool.length;
    const rotated = [...pool.slice(shift), ...pool.slice(0, shift)];
    return rotated.slice(0, limit);
}

export async function fetchPersonalRecommendations({ limit = DEFAULT_HOME_LIMIT, rotation = 0 } = {}) {
    const allComics = getAllComics();
    const catalogMap = new Map(allComics.map(c => [Number(c.id), c]));
    const session = getViewerSession();

    const [backendResult, serverHistoryIds] = await Promise.all([
        (async () => {
            try {
                const params = new URLSearchParams({ limit: String(limit) });
                if (session.userId > 0) {
                    params.set("user_id", String(session.userId));
                }
                const res = await fetch(`${getApiBase()}/api/recommendations?${params.toString()}`);
                if (!res.ok) return null;
                const json = await res.json();
                if (json?.success && Array.isArray(json.data)) {
                    return json;
                }
            } catch {
                // Backend offline -> fallback handled below
            }
            return null;
        })(),
        fetchUserHistoryIds(session.userId)
    ]);

    const signals = collectLocalUserSignals(session, allComics, serverHistoryIds);

    // Backend responded successfully
    if (backendResult !== null) {
        const backendMode = String(backendResult.mode || "").toLowerCase();

        // Histori baca kosong -> rekomendasi komik kosong (jangan tampilkan fallback)
        if (backendResult.data.length === 0) {
            return {
                items: [],
                mode: backendMode || "empty",
                isPersonalized: false,
                isLoggedIn: session.isLoggedIn,
                fromBackend: true,
                isFallback: false
            };
        }

        const enriched = backendResult.data
            .map(raw => {
                const id = Number(raw.id || raw.id_komik);
                const fallback = catalogMap.get(id);
                if (!fallback && !raw.title) return null;
                const merged = mapApiComicToLocal(raw, fallback || {});
                const computed = scoreCandidateForUser(merged, signals, allComics);

                const rawScore = Number(raw.ai_score ?? raw.match_score ?? raw.score);
                const matchScore = Number.isFinite(rawScore) && rawScore > 0
                    ? Math.min(99, Math.max(50, Math.round(rawScore <= 1 ? rawScore * 100 : rawScore)))
                    : Math.round(computed.score * 100);

                const reason = String(raw.reason || "").trim() || computed.reason;
                return {
                    ...merged,
                    recScore: matchScore,
                    recReason: reason
                };
            })
            .filter(Boolean);

        // If user clicked refresh or backend items lack personalization while local signals exist,
        // re-rank gently by hybrid score while preserving backend pool
        const ordered = signals.hasSignals || rotation > 0
            ? [...enriched].sort((a, b) => b.recScore - a.recScore)
            : enriched;

        const items = buildDiversifiedRotation(ordered, limit, rotation);
        const mode = backendMode || (signals.hasSignals ? "personalized" : "popular");
        return {
            items,
            mode,
            isPersonalized: signals.hasSignals || backendMode === "hybrid" || backendMode === "personalized",
            isLoggedIn: session.isLoggedIn,
            fromBackend: true,
            isFallback: false
        };
    }

    // Fallback when system cannot fetch recommendation data from backend
    showActionNotice(
        "Menampilkan rekomendasi fallback",
        "Sistem tidak dapat mengambil data rekomendasi dari server. Menampilkan rekomendasi cadangan.",
        "warning",
        4500
    );

    const candidates = allComics.filter(c => {
        const cid = Number(c.id);
        if (signals.dislikedIds.has(cid)) return false;
        if (signals.hasSignals && signals.interactedIds.has(cid) && allComics.length > limit) {
            return false;
        }
        return true;
    });

    const pool = candidates.length >= 2 ? candidates : allComics;
    const scored = pool
        .map(comic => {
            const { score, reason } = scoreCandidateForUser(comic, signals, allComics);
            return {
                ...comic,
                recScore: Math.round(score * 100),
                recReason: reason
            };
        })
        .sort((a, b) => b.recScore - a.recScore || (Number(b.rating) || 0) - (Number(a.rating) || 0));

    return {
        items: buildDiversifiedRotation(scored, limit, rotation),
        mode: "fallback",
        isPersonalized: signals.hasSignals,
        isLoggedIn: session.isLoggedIn,
        fromBackend: false,
        isFallback: true
    };
}

export async function fetchSimilarComics(targetComic, limit = DEFAULT_SIMILAR_LIMIT) {
    if (!targetComic || !targetComic.id) return [];
    const allComics = getAllComics();
    const catalogMap = new Map(allComics.map(c => [Number(c.id), c]));

    // Check if backend supports explicit similar-comic mode (?comic_id=)
    try {
        const res = await fetch(
            `${getApiBase()}/api/recommendations?comic_id=${encodeURIComponent(targetComic.id)}&limit=${limit}`
        );
        if (res.ok) {
            const json = await res.json();
            const isExplicitSimilar =
                json?.mode === "similar" ||
                Number(json?.source_comic_id || json?.comic_id) === Number(targetComic.id);

            if (isExplicitSimilar && json?.success && Array.isArray(json.data) && json.data.length > 0) {
                return json.data
                    .filter(item => Number(item.id || item.id_komik) !== Number(targetComic.id))
                    .slice(0, limit)
                    .map(raw => {
                        const fallback = catalogMap.get(Number(raw.id || raw.id_komik)) || {};
                        const merged = mapApiComicToLocal(raw, fallback);
                        const sim = computeContentSimilarity(targetComic, merged);
                        const rawScore = Number(raw.ai_score ?? raw.match_score ?? raw.score);
                        const matchScore = Number.isFinite(rawScore) && rawScore > 0
                            ? Math.min(99, Math.max(50, Math.round(rawScore <= 1 ? rawScore * 100 : rawScore)))
                            : Math.round(sim.similarity * 100);
                        return {
                            ...merged,
                            recScore: matchScore,
                            recReason: String(raw.reason || "").trim() || sim.reason
                        };
                    });
            }
        }
    } catch {
        // Offline fallback below
    }

    return allComics
        .filter(c => Number(c.id) !== Number(targetComic.id))
        .map(candidate => {
            const { similarity, reason } = computeContentSimilarity(targetComic, candidate);
            return {
                ...candidate,
                _rawSimilarity: similarity,
                recScore: Math.min(99, Math.max(58, Math.round(50 + similarity * 70))),
                recReason: reason
            };
        })
        .sort((a, b) => b._rawSimilarity - a._rawSimilarity || (Number(b.rating) || 0) - (Number(a.rating) || 0))
        .slice(0, limit);
}

function getMatchLabel(score) {
    const numeric = Number(score);
    if (!Number.isFinite(numeric) || numeric <= 0) return "Pilihan Untukmu";
    if (numeric >= 85) return "Sangat Cocok";
    if (numeric >= 70) return "Cocok Untukmu";
    return "Patut Dicoba";
}

function renderRecommendationCard(comic) {
    const baseHtml = comicCard(comic);
    const reasonText = escapeHTML(comic.recReason || "Direkomendasikan untukmu");
    const matchText = getMatchLabel(comic.recScore);

    const reasonFooter = `
        <div class="rec-card-reason" title="${reasonText}">
            <span class="rec-card-match">${renderAiSparkleIcon(12)} ${escapeHTML(matchText)}</span>
            <span class="rec-card-reason-text">${reasonText}</span>
        </div>
    `;

    const injected = baseHtml.replace("</article>", `${reasonFooter}</article>`);
    return `<div class="rec-card-slot" data-rec-comic-id="${escapeHTML(comic.id)}">${injected}</div>`;
}

function renderSkeletonGrid(count = 4) {
    return `
        <div class="rec-skeleton-grid" aria-busy="true" aria-label="Memuat rekomendasi komik">
            ${Array.from({ length: count }, () => `
                <div class="rec-skeleton-card">
                    <div class="rec-skeleton-cover"></div>
                    <div class="rec-skeleton-lines">
                        <span class="rec-skeleton-line is-title"></span>
                        <span class="rec-skeleton-line is-meta"></span>
                        <span class="rec-skeleton-line is-pill"></span>
                    </div>
                </div>
            `).join("")}
        </div>
    `;
}

function bindRecommendationCardClicks(rootEl, comics) {
    const { userId } = getViewerSession();
    const map = new Map(comics.map(c => [String(c.id), c]));
    rootEl.querySelectorAll(".rec-card-slot").forEach(slot => {
        slot.addEventListener("click", () => {
            const c = map.get(String(slot.dataset.recComicId || ""));
            if (c) recordRecommendationClick(userId, c);
        });
    });
}

let homeMountVersion = 0;

export async function mountHomeRecommendations(containerId = "home-recommendations-slot") {
    const container = document.getElementById(containerId);
    if (!container) return;

    const currentVersion = ++homeMountVersion;

    const renderShell = (bodyHtml, meta = {}) => {
        const eyebrowText = meta.isFallback
            ? "REKOMENDASI FALLBACK"
            : meta.isPersonalized
                ? "SESUAI MINATMU"
                : meta.mode === "empty"
                    ? "BELUM ADA RIWAYAT BACA"
                    : meta.isLoggedIn
                        ? "PILIHAN UNTUKMU"
                        : "PILIHAN TERBAIK";

        container.innerHTML = `
            <section class="content-section rec-section" id="recommendations" aria-labelledby="rec-home-title">
                <div class="section-heading">
                    <div>
                        <p class="section-eyebrow">${escapeHTML(eyebrowText)}</p>
                        <h2 id="rec-home-title">Rekomendasi untuk mu</h2>
                    </div>

                    <a class="see-all" href="recommendations.html">
                        Lihat Semua <span>→</span>
                    </a>
                </div>

                ${bodyHtml}
            </section>
        `;
    };

    const loadAndRender = async () => {
        renderShell(renderSkeletonGrid(4), { isLoggedIn: getViewerSession().isLoggedIn });

        const result = await fetchPersonalRecommendations({
            limit: DEFAULT_HOME_LIMIT
        });

        if (currentVersion !== homeMountVersion || !document.getElementById(containerId)) {
            return;
        }

        if (!result.items.length) {
            const emptyMsg = result.mode === "empty"
                ? "Belum ada rekomendasi komik. Baca komik terlebih dahulu untuk mendapatkan rekomendasi yang sesuai minatmu."
                : "Belum ada rekomendasi komik yang tersedia saat ini.";
            renderShell(
                `<p class="empty-results">${escapeHTML(emptyMsg)}</p>`,
                result
            );
            return;
        }

        renderShell(
            `<div class="comic-grid rec-comic-grid">${result.items.map(renderRecommendationCard).join("")}</div>`,
            result
        );
        bindRecommendationCardClicks(container, result.items);
    };

    await loadAndRender();
}

export async function frontRecommendations() {
    const app = document.getElementById("app");
    if (!app) return;

    const renderPage = async () => {
        app.innerHTML = `
            ${header()}
            <main class="trending-main">
                <section aria-labelledby="recommendations-page-title">
                    <div class="trending-heading">
                        <span class="trending-heading-icon" aria-hidden="true">
                            ${renderAiSparkleIcon(24)}
                        </span>
                        <div class="trending-heading-copy">
                            <h1 id="recommendations-page-title">Rekomendasi untuk mu</h1>
                            <p class="trending-description">
                                Kumpulan komik pilihan yang disesuaikan dengan minat dan riwayat bacamu.
                            </p>
                        </div>
                    </div>
                    <div id="recommendations-page-content">
                        ${renderSkeletonGrid(4)}
                    </div>
                </section>
            </main>
        `;
        setupSidebar();
        updateThemeButton();

        const contentEl = document.getElementById("recommendations-page-content");
        if (!contentEl) return;

        const result = await fetchPersonalRecommendations({ limit: DEFAULT_PAGE_LIMIT });
        if (!document.getElementById("recommendations-page-content")) return;

        if (!result.items.length) {
            const emptyMsg = result.mode === "empty"
                ? "Belum ada rekomendasi komik. Baca komik terlebih dahulu untuk mendapatkan rekomendasi yang sesuai minatmu."
                : "Belum ada rekomendasi komik yang tersedia saat ini.";
            contentEl.innerHTML = `<p class="trending-empty">${escapeHTML(emptyMsg)}</p>`;
            return;
        }

        contentEl.innerHTML = `<div class="comic-grid rec-comic-grid">${result.items.map(renderRecommendationCard).join("")}</div>`;
        bindRecommendationCardClicks(contentEl, result.items);
    };

    await renderPage();
    syncComicsFromServer().then(changed => {
        if (changed) {
            renderPage();
        }
    });
}

export async function mountSimilarRecommendations(targetComic, containerId = "similar-comics-section") {
    const section = document.getElementById(containerId);
    if (!section || !targetComic) return;

    section.hidden = false;
    section.innerHTML = `
        <div class="rec-detail-heading">
            <div>
                <p class="detail-eyebrow">REKOMENDASI SERUPA</p>
                <h2>Mungkin Kamu Juga Suka</h2>
            </div>
        </div>
        ${renderSkeletonGrid(4)}
    `;

    const similar = await fetchSimilarComics(targetComic, DEFAULT_SIMILAR_LIMIT);
    if (!document.getElementById(containerId)) return;

    if (!similar.length) {
        section.hidden = true;
        section.innerHTML = "";
        return;
    }

    section.innerHTML = `
        <div class="rec-detail-heading">
            <div>
                <p class="detail-eyebrow">REKOMENDASI SERUPA</p>
                <h2>Mungkin Kamu Juga Suka</h2>
            </div>
        </div>
        <div class="comic-grid rec-comic-grid rec-detail-grid">
            ${similar.map(renderRecommendationCard).join("")}
        </div>
    `;
    bindRecommendationCardClicks(section, similar);
}
