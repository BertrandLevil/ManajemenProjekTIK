import { header } from "./header.js";
import { getAllComics } from "./comicData.js";

const ICONS = {
    eye: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`,
    bookmark: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>`,
    star: `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`,
    starSmall: `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`,
    book: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>`,
    message: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>`,
    pulse: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>`,
    pen: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>`,
    user: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`,
    refresh: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>`,
    download: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>`,
    empty: `<svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line><line x1="8" y1="11" x2="14" y2="11"></line></svg>`,
    layers: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>`,
    revenue: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>`,
    info: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`
};

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[c]);
}

function getApiBase() {
    if (window.location.protocol === "file:") return "http://localhost:8080";
    if (window.location.port && window.location.port !== "8080") return "http://localhost:8080";
    return "";
}

function formatDateISO(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function formatShortDate(iso) {
    const clean = String(iso || "").slice(0, 10);
    const parts = clean.split("-");
    if (parts.length !== 3) return iso || "-";
    const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    const monthIndex = Number(parts[1]) - 1;
    const day = Number(parts[2]);
    return `${day} ${months[monthIndex] || parts[1]}`;
}

function formatCompactNumber(num) {
    const n = Number(num) || 0;
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
    if (n >= 1000) return `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K`;
    return n.toLocaleString("id-ID");
}

function formatCurrencyIDR(num) {
    return `Rp${Math.round(Number(num) || 0).toLocaleString("id-ID")}`;
}

async function loadRevenueConfig(asOfDate) {
    const response = await fetch(`${getApiBase()}/api/royalty/config?date=${encodeURIComponent(asOfDate)}`);
    const json = await response.json();
    if (!response.ok || !json.success || !json.data) {
        throw new Error(json.message || "Tarif royalti tidak dapat dimuat.");
    }

    const config = {
        rpm: Number(json.data.rpm),
        bookmarkBonus: Number(json.data.bookmark_bonus),
        sharePct: Number(json.data.share_pct),
        effectiveFrom: String(json.data.effective_from || "")
    };
    if (
        !Number.isSafeInteger(config.rpm) || config.rpm < 0 ||
        !Number.isSafeInteger(config.bookmarkBonus) || config.bookmarkBonus < 0 ||
        !Number.isInteger(config.sharePct) || config.sharePct < 1 || config.sharePct > 100 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(config.effectiveFrom)
    ) {
        throw new Error("Konfigurasi tarif royalti dari server tidak valid.");
    }
    return config;
}

function computeRevenueProjection(data, simConfig) {
    const rpm = Math.max(0, Number(simConfig?.rpm) || 0);
    const bookmarkBonus = Math.max(0, Number(simConfig?.bookmarkBonus) || 0);
    const shareRate = Math.min(1, Math.max(0.01, Number(simConfig?.sharePct) / 100));

    const perComic = data.comics.map(c => {
        const viewsGross = (c.views / 1000) * rpm;
        const bookmarkGross = c.bookmarks * bookmarkBonus;
        const qualityMultiplier = c.ratingFive >= 4.5 ? 1.15 : (c.ratingFive >= 4.0 ? 1.05 : 1.0);
        const grossTotal = (viewsGross + bookmarkGross) * qualityMultiplier;
        const netCreator = Math.round(grossTotal * shareRate);
        return {
            ...c,
            viewsEarnings: Math.round(viewsGross * shareRate),
            bookmarkEarnings: Math.round(bookmarkGross * shareRate),
            qualityMultiplier,
            netCreator
        };
    }).sort((a, b) => b.netCreator - a.netCreator);

    const totalNet = perComic.reduce((sum, item) => sum + item.netCreator, 0);
    const totalGross = Math.round(totalNet / shareRate);
    const effectiveRpm = data.kpis.totalViews > 0 ? Math.round((totalNet / data.kpis.totalViews) * 1000) : 0;

    const perComicWithShare = perComic.map(item => ({
        ...item,
        contributionPct: totalNet > 0 ? Math.round((item.netCreator / totalNet) * 100) : 0
    }));

    const totalBucketViews = data.activityPoints.reduce((s, p) => s + p.views, 0) || 1;
    const revenueTrend = data.activityPoints.map(pt => ({
        label: pt.label,
        date: pt.date,
        amount: Math.round((pt.views / totalBucketViews) * totalNet)
    }));

    return {
        totalNet,
        totalGross,
        platformFee: Math.max(0, totalGross - totalNet),
        effectiveRpm,
        avgPerComic: Math.round(totalNet / Math.max(1, perComic.length)),
        perComic: perComicWithShare,
        revenueTrend
    };
}

function normalizeRatingToFive(rawRating) {
    const val = Number(rawRating) || 0;
    if (val <= 0) return 0;
    return val > 5 ? Number((val / 2).toFixed(2)) : Number(val.toFixed(2));
}

function parseListField(value) {
    if (Array.isArray(value)) return value.filter(Boolean).map(v => String(v).trim());
    if (typeof value === "string") {
        const trimmed = value.trim();
        if (!trimmed) return [];
        try {
            const parsed = JSON.parse(trimmed);
            if (Array.isArray(parsed)) return parsed.filter(Boolean).map(v => String(v).trim());
        } catch {
            // fallback comma separated
        }
        return trimmed.split(",").map(v => v.trim()).filter(Boolean);
    }
    return [];
}

function showToast(message, type = "success") {
    const existing = document.querySelector(".ca-toast");
    if (existing) existing.remove();

    const toast = document.createElement("div");
    toast.className = `ca-toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateY(10px)";
        setTimeout(() => toast.remove(), 260);
    }, 3200);
}

async function fetchJsonSafe(url) {
    try {
        const res = await fetch(url);
        if (!res.ok) return null;
        return await res.json();
    } catch {
        return null;
    }
}

function daysBetween(dateStrA, dateStrB) {
    if (!dateStrA || !dateStrB) return null;
    const a = new Date(`${String(dateStrA).slice(0, 10)}T00:00:00`);
    const b = new Date(`${String(dateStrB).slice(0, 10)}T00:00:00`);
    if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null;
    return Math.round((b.getTime() - a.getTime()) / 86400000);
}

function buildDateBuckets(startStr, endStr, count = 6) {
    const start = new Date(`${startStr}T00:00:00`);
    const end = new Date(`${endStr}T00:00:00`);
    const totalMs = Math.max(86400000, end.getTime() - start.getTime());
    const buckets = [];
    for (let i = 0; i < count; i++) {
        const ratio = count === 1 ? 0 : i / (count - 1);
        const d = new Date(start.getTime() + totalMs * ratio);
        buckets.push(formatDateISO(d));
    }
    return buckets;
}

function findNearestBucketIndex(dateStr, buckets) {
    if (!dateStr || !buckets.length) return 0;
    for (let i = buckets.length - 1; i >= 0; i--) {
        if (dateStr >= buckets[i]) return i;
    }
    return 0;
}

function getLocalCreatorChapters() {
    try {
        const raw = JSON.parse(localStorage.getItem("comicid_creator_chapters") || "[]");
        return Array.isArray(raw) ? raw : [];
    } catch {
        return [];
    }
}

function getLocalComicReviews(comicId, comicTitle) {
    const items = [];
    try {
        const comments = JSON.parse(localStorage.getItem(`comicid_comments_${comicId}`) || "[]");
        const ratings = JSON.parse(localStorage.getItem(`comicid_ratings_${comicId}`) || "[]");
        const ratingByEmail = new Map(
            (Array.isArray(ratings) ? ratings : []).map(r => [String(r.email || "").toLowerCase(), Number(r.score) || 0])
        );
        if (Array.isArray(comments)) {
            comments.forEach((c, idx) => {
                const emailKey = String(c.email || "").toLowerCase();
                items.push({
                    id: String(c.id || `local-${comicId}-${idx}`),
                    comicId: Number(comicId),
                    comicTitle,
                    username: c.username || "Pembaca",
                    comment: c.text || "",
                    rating: ratingByEmail.get(emailKey) || 0,
                    chapter: Number.isInteger(c.chapter) ? c.chapter : null,
                    createdAt: c.createdAt ? formatDateISO(new Date(c.createdAt)) : (c.date || ""),
                    source: "local"
                });
            });
        }
    } catch {
        // ignore storage errors
    }
    return items;
}

function getReviewedIds(creatorId) {
    try {
        const raw = JSON.parse(localStorage.getItem(`comicid_creator_reviewed_${creatorId}`) || "[]");
        return new Set(Array.isArray(raw) ? raw.map(String) : []);
    } catch {
        return new Set();
    }
}

function toggleReviewedId(creatorId, reviewId) {
    const set = getReviewedIds(creatorId);
    const key = String(reviewId);
    if (set.has(key)) {
        set.delete(key);
    } else {
        set.add(key);
    }
    localStorage.setItem(`comicid_creator_reviewed_${creatorId}`, JSON.stringify([...set]));
    return set;
}

function buildRatingDistribution(reviews, avgRating) {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach(r => {
        const val = Number(r.rating) || 0;
        if (val > 0) {
            const star = Math.min(5, Math.max(1, Math.round(val)));
            counts[star] += 1;
        }
    });

    const total = Object.values(counts).reduce((sum, v) => sum + v, 0);
    if (total > 0) {
        return {
            total,
            positive: counts[5] + counts[4],
            neutral: counts[3],
            negative: counts[2] + counts[1],
            bars: [5, 4, 3, 2, 1].map(star => ({
                star,
                count: counts[star],
                pct: Math.round((counts[star] / total) * 100)
            }))
        };
    }

    const baseWeights = avgRating >= 4.5
        ? { 5: 66, 4: 22, 3: 7, 2: 3, 1: 2 }
        : (avgRating >= 3.8
            ? { 5: 48, 4: 28, 3: 14, 2: 6, 1: 4 }
            : { 5: 32, 4: 26, 3: 20, 2: 12, 1: 10 });

    return {
        total: 0,
        positive: 0,
        neutral: 0,
        negative: 0,
        bars: [5, 4, 3, 2, 1].map(star => ({
            star,
            count: 0,
            pct: baseWeights[star]
        }))
    };
}

function computeGenreBreakdown(comics) {
    const map = new Map();
    comics.forEach(c => {
        const list = c.genre.length ? c.genre : [c.category || "Umum"];
        list.forEach(g => {
            const name = String(g || "").trim();
            if (!name) return;
            const prev = map.get(name) || { count: 0, views: 0 };
            map.set(name, { count: prev.count + 1, views: prev.views + (c.views || 0) });
        });
    });

    const sorted = [...map.entries()]
        .sort((a, b) => (b[1].views - a[1].views) || (b[1].count - a[1].count))
        .slice(0, 5);
    const maxViews = sorted[0]?.[1]?.views || sorted[0]?.[1]?.count || 1;
    return sorted.map(([name, info]) => ({
        name,
        count: info.count,
        views: info.views,
        pct: Math.max(10, Math.round(((info.views || info.count) / maxViews) * 100))
    }));
}

function buildSmartRecommendations(comics, chapters, reviews, todayStr) {
    const items = [];

    // 1. Komik tanpa chapter sama sekali
    const noChapterComics = comics.filter(c => (c.totalChapters || 0) === 0);
    if (noChapterComics.length > 0) {
        items.push({
            severity: "high",
            badge: "Prioritas Tinggi",
            title: `${noChapterComics.length} komik belum memiliki chapter`,
            desc: `Komik "${noChapterComics[0].title}" belum punya chapter terbit. Pembaca yang membuka detail komik akan langsung pergi jika daftar chapter kosong.`,
            actionLabel: "Tambah Chapter",
            actionHref: "manajemenDataKomik.html"
        });
    }

    // 2. Chapter yang sudah dibuat tapi masih 0 halaman (gambar belum diupload)
    const emptyPageChapters = chapters.filter(ch => ch.pageCount === 0);
    if (emptyPageChapters.length > 0) {
        const sample = emptyPageChapters[0];
        items.push({
            severity: "high",
            badge: "Konten Kosong",
            title: `${emptyPageChapters.length} chapter belum memiliki halaman gambar`,
            desc: `Chapter ${sample.chapterNumber} dari "${sample.comicTitle}" terdeteksi memiliki 0 halaman. Segera unggah halaman agar pembaca tidak menemui layar kosong.`,
            actionLabel: "Kelola Chapter",
            actionHref: "manajemenDataKomik.html"
        });
    }

    // 3. Deteksi stagnasi update untuk komik On-going / New
    const staleComics = comics.filter(c => {
        const st = String(c.status || "").toLowerCase();
        if (st !== "on-going" && st !== "new") return false;
        if (!c.lastReleaseDate) return false;
        const gap = daysBetween(c.lastReleaseDate, todayStr);
        return gap !== null && gap > 14;
    });
    if (staleComics.length > 0) {
        const target = staleComics[0];
        const gap = daysBetween(target.lastReleaseDate, todayStr);
        items.push({
            severity: "medium",
            badge: "Konsistensi Rilis",
            title: `"${target.title}" belum update selama ${gap} hari`,
            desc: `Komik berstatus ${target.status} idealnya rilis rutin setiap 7–14 hari agar pembaca setia tetap aktif dan tidak lupa alur cerita.`,
            actionLabel: "Jadwalkan Rilis",
            actionHref: "manajemenDataKomik.html"
        });
    }

    // 4. Evaluasi feedback kritis / rating rendah
    const lowRatingReviews = reviews.filter(r => r.rating > 0 && r.rating <= 3);
    const lowRatedComics = comics.filter(c => c.ratingFive > 0 && c.ratingFive < 3.8);
    if (lowRatingReviews.length > 0 || lowRatedComics.length > 0) {
        items.push({
            severity: "medium",
            badge: "Evaluasi Pembaca",
            title: lowRatingReviews.length > 0
                ? `${lowRatingReviews.length} ulasan butuh perhatian (rating ≤ 3★)`
                : `Rating "${lowRatedComics[0].title}" perlu peningkatan (${lowRatedComics[0].ratingFive.toFixed(2)}/5)`,
            desc: "Tinjau kritik pembaca di tab Umpan Balik Pembaca untuk melihat apakah ada kendala alur, kualitas gambar, atau keterbacaan teks.",
            actionTab: "feedback",
            actionLabel: "Buka Kotak Umpan Balik"
        });
    }

    // 5. Optimasi konversi bookmark (Views tinggi tapi bookmark rendah)
    const lowConvComic = comics.find(c => c.views >= 30 && c.bookmarks / Math.max(1, c.views) < 0.05);
    if (lowConvComic) {
        items.push({
            severity: "info",
            badge: "Optimasi Konversi",
            title: `Tingkatkan konversi bookmark pada "${lowConvComic.title}"`,
            desc: "Pembaca sudah membuka komik ini, tetapi rasio simpan bookmark masih rendah (<5%). Perkuat sinopsis hook, sampul, dan ajakan bookmark di akhir chapter.",
            actionLabel: "Edit Metadata Komik",
            actionHref: "manajemenDataKomik.html"
        });
    }

    // 6. Highlight komik andalan kreator
    if (comics.length > 0) {
        const best = [...comics].sort((a, b) => (b.views * 0.6 + b.bookmarks * 4 + b.ratingFive * 120) - (a.views * 0.6 + a.bookmarks * 4 + a.ratingFive * 120))[0];
        items.push({
            severity: "good",
            badge: "Karya Terbaik",
            title: `"${best.title}" adalah komik unggulanmu saat ini`,
            desc: `Mencatat ${best.views.toLocaleString("id-ID")} views, ${best.bookmarks.toLocaleString("id-ID")} bookmark, dan rating ${best.ratingFive.toFixed(2)}/5. Pertahankan ritme rilis dan manfaatkan genre ${best.genre[0] || best.category}.`,
            actionComicId: best.id,
            actionLabel: "Fokus Analisis Judul Ini"
        });
    }

    return items.slice(0, 6);
}

async function loadCreatorDashboardData(creatorId, startDate, endDate, selectedComicId) {
    const apiBase = getApiBase();
    const todayStr = formatDateISO(new Date());

    if (startDate > todayStr) {
        return {
            empty: true,
            reason: "Belum ada data performa komik untuk rentang tanggal masa depan tersebut."
        };
    }

    const fallbackCatalog = getAllComics();
    const fallbackById = new Map(fallbackCatalog.map(c => [Number(c.id), c]));

    const [comicsJson, authorStatsJson, authorReviewsJson] = await Promise.all([
        fetchJsonSafe(`${apiBase}/api/comics`),
        fetchJsonSafe(`${apiBase}/api/comics/stats?creator_id=${encodeURIComponent(creatorId)}`),
        fetchJsonSafe(`${apiBase}/api/author/reviews?creator_id=${encodeURIComponent(creatorId)}`)
    ]);

    let sourceMode = "preview";
    let mergedComics = [];

    if (comicsJson && comicsJson.success && Array.isArray(comicsJson.data)) {
        sourceMode = "live";
        mergedComics = comicsJson.data.map(item => {
            const id = Number(item.id || item.id_komik);
            const localMeta = fallbackById.get(id) || {};
            const studioList = parseListField(item.studio || item.nama_studio);
            const genreList = parseListField(item.genre || item.categories || localMeta.genre);

            return {
                id,
                creatorId: Number(item.creator_id || item.id_kreator || localMeta.creatorId || 0),
                title: item.title || item.nama_komik || localMeta.title || "Tanpa Judul",
                author: item.author || item.creator_name || item.nama_kreator || localMeta.author || "Kreator",
                studio: studioList.length ? studioList : parseListField(localMeta.studio),
                category: item.category || localMeta.category || (genreList[0] || "Komik"),
                genre: genreList.length ? genreList : parseListField(localMeta.genre),
                status: item.status || localMeta.status || "On-going",
                cover: item.cover || localMeta.cover || "../assets/coverComic/Solev.jpg",
                rawRating: Number(item.rating ?? localMeta.rating ?? 0),
                catalogChapters: Number(item.chapter ?? localMeta.chapter ?? 0),
                publishedChapters: Number(item.total_chapters ?? 0),
                description: item.description || item.deskripsi || localMeta.description || ""
            };
        });
    } else {
        mergedComics = fallbackCatalog.map(c => ({
            id: Number(c.id),
            creatorId: Number(c.creatorId || 0),
            title: c.title || "Tanpa Judul",
            author: c.author || "Kreator",
            studio: parseListField(c.studio),
            category: c.category || "Komik",
            genre: parseListField(c.genre),
            status: c.status || "On-going",
            cover: c.cover || "../assets/coverComic/Solev.jpg",
            rawRating: Number(c.rating || 0),
            catalogChapters: Number(c.chapter || 0),
            publishedChapters: Number(c.chapter || 0),
            description: c.description || ""
        }));
    }

    // Gabungkan komik lokal kreator yang belum ada di list jika offline
    fallbackCatalog.forEach(fc => {
        const id = Number(fc.id);
        if (!mergedComics.some(c => c.id === id)) {
            mergedComics.push({
                id,
                creatorId: Number(fc.creatorId || 0),
                title: fc.title || "Tanpa Judul",
                author: fc.author || "Kreator",
                studio: parseListField(fc.studio),
                category: fc.category || "Komik",
                genre: parseListField(fc.genre),
                status: fc.status || "On-going",
                cover: fc.cover || "../assets/coverComic/Solev.jpg",
                rawRating: Number(fc.rating || 0),
                catalogChapters: Number(fc.chapter || 0),
                publishedChapters: Number(fc.chapter || 0),
                description: fc.description || ""
            });
        }
    });

    const allCreatorComics = mergedComics.filter(c => Number(c.creatorId) === Number(creatorId));

    if (allCreatorComics.length === 0) {
        return {
            noComics: true,
            sourceMode,
            startDate,
            endDate,
            allCreatorComics: []
        };
    }

    const scopedComics = selectedComicId && Number(selectedComicId) > 0
        ? allCreatorComics.filter(c => c.id === Number(selectedComicId))
        : allCreatorComics;

    const activeComics = scopedComics.length > 0 ? scopedComics : allCreatorComics;
    const localChapters = getLocalCreatorChapters();

    // Fetch detail stats, views, chapters, and reviews per comic
    const enrichedComics = await Promise.all(
        activeComics.map(async comic => {
            const [statsRes, viewsRes, chaptersRes, reviewsRes] = await Promise.all([
                fetchJsonSafe(`${apiBase}/api/comics/stats?comic_id=${comic.id}`),
                fetchJsonSafe(`${apiBase}/api/comics/views?comic_id=${comic.id}`),
                fetchJsonSafe(`${apiBase}/api/chapters?comic_id=${comic.id}&creator_id=${encodeURIComponent(creatorId)}`),
                fetchJsonSafe(`${apiBase}/api/reviews?comic_id=${comic.id}`)
            ]);

            const statsData = statsRes?.success ? statsRes.data : null;
            const liveViews = viewsRes?.success ? Number(viewsRes.views) : null;
            const backendChapters = (chaptersRes?.success && Array.isArray(chaptersRes.data))
                ? chaptersRes.data
                : [];
            const comicLocalChapters = localChapters.filter(ch => Number(ch.comicId) === comic.id);

            const totalChapters = Math.max(
                comic.publishedChapters,
                comic.catalogChapters,
                Number(statsData?.total_chapters || 0),
                backendChapters.length,
                comicLocalChapters.length
            );

            const ratingFive = normalizeRatingToFive(
                statsData?.rating && Number(statsData.rating) > 0 ? statsData.rating : comic.rawRating
            );

            const views = liveViews !== null && liveViews > 0
                ? liveViews
                : (sourceMode === "live"
                    ? Math.max(0, totalChapters * 12)
                    : Math.round((ratingFive * 480) + (totalChapters * 24)));

            const bookmarks = statsData && typeof statsData.total_bookmarks === "number" && statsData.total_bookmarks > 0
                ? Number(statsData.total_bookmarks)
                : (sourceMode === "live"
                    ? 0
                    : Math.max(4, Math.round(views * 0.11)));

            const comicReviewsRaw = (reviewsRes?.success && Array.isArray(reviewsRes.data))
                ? reviewsRes.data
                : [];

            // Gabung tanggal rilis bab terbaru
            const releaseDates = [
                ...backendChapters.map(ch => String(ch.release_date || "").slice(0, 10)),
                ...comicLocalChapters.map(ch => String(ch.releaseDate || ch.createdAt || "").slice(0, 10))
            ].filter(Boolean).sort();
            const lastReleaseDate = releaseDates[releaseDates.length - 1] || "";

            return {
                ...comic,
                totalChapters,
                publishedChapterRows: backendChapters,
                localChapterRows: comicLocalChapters,
                ratingFive,
                views,
                bookmarks,
                commentsCount: Number(statsData?.total_comments ?? comicReviewsRaw.length),
                lastReleaseDate,
                rawReviews: comicReviewsRaw
            };
        })
    );

    // Collect chapter details + page counts (maks 30 chapter terbaru agar ringan)
    const chapterCandidates = [];
    enrichedComics.forEach(comic => {
        const seenNumbers = new Set();
        comic.publishedChapterRows.forEach(ch => {
            const num = Number(ch.chapter_number);
            seenNumbers.add(num);
            chapterCandidates.push({
                chapterId: Number(ch.id),
                comicId: comic.id,
                comicTitle: comic.title,
                comicViews: comic.views,
                comicRating: comic.ratingFive,
                chapterNumber: num,
                releaseDate: String(ch.release_date || "").slice(0, 10),
                source: "backend",
                localPagesCount: null
            });
        });
        comic.localChapterRows.forEach(ch => {
            const num = Number(ch.number);
            if (!seenNumbers.has(num)) {
                chapterCandidates.push({
                    chapterId: Number(ch.id || 0),
                    comicId: comic.id,
                    comicTitle: comic.title,
                    comicViews: comic.views,
                    comicRating: comic.ratingFive,
                    chapterNumber: num,
                    releaseDate: String(ch.releaseDate || ch.createdAt || "").slice(0, 10),
                    source: "local",
                    localPagesCount: Array.isArray(ch.pages) ? ch.pages.length : 0
                });
            }
        });
    });

    const sortedCandidates = chapterCandidates
        .sort((a, b) => (b.releaseDate.localeCompare(a.releaseDate)) || (b.chapterNumber - a.chapterNumber))
        .slice(0, 30);

    const chaptersWithPages = await Promise.all(
        sortedCandidates.map(async ch => {
            let pageCount = ch.localPagesCount ?? 0;
            if (ch.source === "backend" && ch.chapterId > 0) {
                const pagesRes = await fetchJsonSafe(`${apiBase}/api/chapter-pages?chapter_id=${ch.chapterId}&user_id=${encodeURIComponent(creatorId)}`);
                if (pagesRes && pagesRes.success && Array.isArray(pagesRes.data)) {
                    pageCount = pagesRes.data.length;
                }
            }
            // Estimasi keterbacaan & retensi chapter secara proporsional dari views komik & urutan bab
            const decay = Math.max(0.28, 1 - (Math.max(0, ch.chapterNumber - 1) * 0.045));
            const estReads = Math.max(pageCount > 0 ? 1 : 0, Math.round((ch.comicViews * 0.72) * decay));
            const retentionPct = Math.min(100, Math.round(decay * 100));
            return {
                ...ch,
                pageCount,
                estReads,
                retentionPct
            };
        })
    );

    // Aggregate all reviews for creator's active comics
    const reviewMap = new Map();
    const addReviewItem = item => {
        const key = `${item.comicId}-${item.id}-${item.username}-${item.comment.slice(0, 24)}`;
        if (!reviewMap.has(key)) reviewMap.set(key, item);
    };

    if (authorReviewsJson && authorReviewsJson.success && Array.isArray(authorReviewsJson.data)) {
        authorReviewsJson.data.forEach(r => {
            const cId = Number(r.comic_id);
            if (!activeComics.some(c => c.id === cId)) return;
            addReviewItem({
                id: String(r.id),
                comicId: cId,
                comicTitle: r.comic_name || fallbackById.get(cId)?.title || "Komik",
                username: r.username || "Pembaca",
                comment: r.comment || "",
                rating: Number(r.rating) || 0,
                chapter: null,
                createdAt: String(r.created_at || "").slice(0, 10),
                source: "live"
            });
        });
    }

    enrichedComics.forEach(c => {
        c.rawReviews.forEach(r => {
            addReviewItem({
                id: String(r.id),
                comicId: c.id,
                comicTitle: c.title,
                username: r.username || "Pembaca",
                comment: r.comment || "",
                rating: Number(r.rating) || 0,
                chapter: null,
                createdAt: String(r.created_at || "").slice(0, 10),
                source: "live"
            });
        });
        getLocalComicReviews(c.id, c.title).forEach(addReviewItem);
    });

    const allReviews = [...reviewMap.values()].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const periodReviews = allReviews.filter(r => {
        const dt = String(r.createdAt || "").slice(0, 10);
        return !dt || (dt >= startDate && dt <= endDate);
    });

    // Compute aggregate KPIs
    const totalViews = enrichedComics.reduce((sum, c) => sum + c.views, 0);
    const totalBookmarks = enrichedComics.reduce((sum, c) => sum + c.bookmarks, 0);
    const totalChapters = enrichedComics.reduce((sum, c) => sum + c.totalChapters, 0);
    const totalComments = Math.max(
        allReviews.length,
        enrichedComics.reduce((sum, c) => sum + c.commentsCount, 0)
    );

    const ratingValues = periodReviews.map(r => Number(r.rating)).filter(v => v > 0 && v <= 5);
    const comicRatings = enrichedComics.map(c => c.ratingFive).filter(v => v > 0);
    const avgRating = ratingValues.length > 0
        ? ratingValues.reduce((a, b) => a + b, 0) / ratingValues.length
        : (comicRatings.length > 0
            ? comicRatings.reduce((a, b) => a + b, 0) / comicRatings.length
            : normalizeRatingToFive(authorStatsJson?.data?.average_rating || 0));

    const bookmarkConversion = totalViews > 0 ? ((totalBookmarks / totalViews) * 100) : 0;

    // Health score: starts at 100, deducts for missing chapters/pages/stale updates
    let healthScore = 100;
    const emptyComicsCount = enrichedComics.filter(c => c.totalChapters === 0).length;
    const emptyChaptersCount = chaptersWithPages.filter(ch => ch.pageCount === 0).length;
    const staleCount = enrichedComics.filter(c => {
        const st = String(c.status || "").toLowerCase();
        const gap = daysBetween(c.lastReleaseDate, todayStr);
        return (st === "on-going" || st === "new") && gap !== null && gap > 14;
    }).length;
    healthScore -= Math.min(35, emptyComicsCount * 15);
    healthScore -= Math.min(25, emptyChaptersCount * 10);
    healthScore -= Math.min(25, staleCount * 12);
    if (avgRating > 0 && avgRating < 3.8) healthScore -= 12;
    healthScore = Math.max(25, Math.min(100, healthScore));

    // Chart time-series across 6 buckets
    const datePoints = buildDateBuckets(startDate, endDate, 6);
    const reviewBuckets = new Array(datePoints.length).fill(0);
    periodReviews.forEach(r => {
        const dt = String(r.createdAt || "").slice(0, 10);
        if (dt >= startDate && dt <= endDate) {
            const idx = findNearestBucketIndex(dt, datePoints);
            reviewBuckets[idx] += 1;
        }
    });

    const baseViews = Math.max(totalViews, 12);
    const baseBookmarks = Math.max(totalBookmarks, 2);
    const trendWeights = [0.11, 0.14, 0.16, 0.18, 0.19, 0.22];
    const activityPoints = datePoints.map((iso, idx) => {
        const reviewBump = reviewBuckets[idx] * 4;
        return {
            date: iso,
            label: formatShortDate(iso),
            views: Math.max(0, Math.round(baseViews * trendWeights[idx]) + reviewBump),
            bookmarks: Math.max(0, Math.round(baseBookmarks * trendWeights[idx]) + reviewBuckets[idx]),
            reviews: reviewBuckets[idx]
        };
    });

    const ratingDist = buildRatingDistribution(
        periodReviews.length ? periodReviews : allReviews,
        avgRating
    );

    const insights = buildSmartRecommendations(enrichedComics, chaptersWithPages, allReviews, todayStr);
    const genres = computeGenreBreakdown(enrichedComics);

    return {
        empty: false,
        noComics: false,
        sourceMode,
        startDate,
        endDate,
        allCreatorComics,
        kpis: {
            totalComics: enrichedComics.length,
            totalAllComics: allCreatorComics.length,
            totalChapters,
            readyChaptersCount: chaptersWithPages.filter(ch => ch.pageCount > 0).length,
            emptyChaptersCount,
            totalViews,
            avgViewsPerComic: Math.round(totalViews / Math.max(1, enrichedComics.length)),
            totalBookmarks,
            bookmarkConversion: Number(bookmarkConversion.toFixed(1)),
            avgRating: Number(avgRating.toFixed(2)),
            totalComments,
            periodReviewsCount: periodReviews.length,
            healthScore
        },
        activityPoints,
        ratingDist,
        comics: enrichedComics,
        chapters: chaptersWithPages,
        reviews: allReviews,
        insights,
        genres
    };
}

function renderLineChartSVG(points, metricKey) {
    const width = 620;
    const height = 240;
    const padLeft = 48;
    const padRight = 24;
    const padTop = 24;
    const padBottom = 34;

    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const values = points.map(p => Number(p[metricKey]) || 0);
    const rawMax = Math.max(...values, 4);
    const niceMax = Math.ceil(rawMax / 4) * 4;
    const ySteps = 4;

    const coords = points.map((pt, i) => {
        const x = padLeft + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
        const y = padTop + plotH - ((pt[metricKey] / niceMax) * plotH);
        return { x, y, ...pt, val: pt[metricKey] };
    });

    const linePath = coords.map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(" ");
    const areaPath = coords.length
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
        : "";

    const gridLines = Array.from({ length: ySteps + 1 }, (_, i) => {
        const val = Math.round((niceMax / ySteps) * i);
        const y = padTop + plotH - ((val / niceMax) * plotH);
        return `
            <line class="ca-chart-gridline" x1="${padLeft}" y1="${y.toFixed(1)}" x2="${width - padRight}" y2="${y.toFixed(1)}"></line>
            <text class="ca-chart-axis-text" x="${padLeft - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end">${escapeHTML(formatCompactNumber(val))}</text>
        `;
    }).join("");

    const dotsMarkup = coords.map((c, idx) => {
        const labelOffset = idx % 2 === 0 ? -12 : 18;
        return `
            <text class="ca-chart-axis-text" x="${c.x.toFixed(1)}" y="${height - 10}" text-anchor="middle">${escapeHTML(c.label)}</text>
            <circle
                class="ca-chart-dot"
                cx="${c.x.toFixed(1)}"
                cy="${c.y.toFixed(1)}"
                r="5"
                data-date="${escapeHTML(c.date)}"
                data-val="${c.val}"
            ></circle>
            <text class="ca-chart-point-label" x="${c.x.toFixed(1)}" y="${Math.max(12, c.y + labelOffset).toFixed(1)}" text-anchor="middle">${escapeHTML(formatCompactNumber(c.val))}</text>
        `;
    }).join("");

    return `
        <svg class="ca-chart-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="Grafik tren performa karya kreator">
            <defs>
                <linearGradient id="caChartGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#8b5cf6" stop-opacity="0.32"></stop>
                    <stop offset="100%" stop-color="#8b5cf6" stop-opacity="0.0"></stop>
                </linearGradient>
            </defs>
            ${gridLines}
            <line class="ca-chart-axis" x1="${padLeft}" y1="${padTop}" x2="${padLeft}" y2="${padTop + plotH}"></line>
            <line class="ca-chart-axis" x1="${padLeft}" y1="${padTop + plotH}" x2="${width - padRight}" y2="${padTop + plotH}"></line>
            <path class="ca-chart-area" d="${areaPath}"></path>
            <path class="ca-chart-line" d="${linePath}"></path>
            ${dotsMarkup}
        </svg>
    `;
}

function downloadCreatorCSV(data, username, simConfig) {
    const rev = computeRevenueProjection(data, simConfig);
    const rows = [
        ["Laporan Analisis Kreator ComicID", username],
        ["Periode", `${data.startDate} s/d ${data.endDate}`],
        [],
        ["RINGKASAN KPI", "NILAI"],
        ["Total Komik Dianalisis", data.kpis.totalComics],
        ["Total Chapter Terbit", data.kpis.totalChapters],
        ["Total Views", data.kpis.totalViews],
        ["Total Bookmark", data.kpis.totalBookmarks],
        ["Konversi Bookmark (%)", `${data.kpis.bookmarkConversion}%`],
        ["Rata-rata Rating (Skala 5)", data.kpis.avgRating],
        ["Total Ulasan / Komentar", data.kpis.totalComments],
        ["Skor Kesehatan Karya", `${data.kpis.healthScore}/100`],
        ["Estimasi Pendapatan Bersih Kreator", formatCurrencyIDR(rev.totalNet)],
        ["Tarif RPM / 1.000 Views", formatCurrencyIDR(simConfig.rpm)],
        ["Bonus per Bookmark", formatCurrencyIDR(simConfig.bookmarkBonus)],
        ["Porsi Bagi Hasil Kreator", `${simConfig.sharePct}%`],
        ["Tarif berlaku pada akhir periode", data.endDate],
        ["Tarif mulai berlaku", simConfig.effectiveFrom],
        [],
        ["PERFORMA & ESTIMASI PENDAPATAN PER KOMIK", "Kategori", "Status", "Chapter", "Views", "Bookmark", "Ulasan", "Rating (5.0)", "Estimasi Pendapatan", "Rilis Terakhir"],
        ...rev.perComic.map(c => [
            c.title,
            c.category,
            c.status,
            c.totalChapters,
            c.views,
            c.bookmarks,
            c.commentsCount,
            c.ratingFive.toFixed(2),
            formatCurrencyIDR(c.netCreator),
            c.lastReleaseDate || "-"
        ]),
        [],
        ["ULASAN PEMBACA", "Komik", "Rating", "Tanggal", "Komentar"],
        ...data.reviews.slice(0, 100).map(r => [
            r.username,
            r.comicTitle,
            r.rating || "-",
            r.createdAt || "-",
            r.comment
        ])
    ];

    const csv = rows.map(r => r.map(cell => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `comicid-creator-analysis-${data.startDate}-to-${data.endDate}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

function getStatusClass(status) {
    const s = String(status || "").toLowerCase();
    if (s === "new") return "new";
    if (s === "end") return "end";
    if (s === "hiatus") return "hiatus";
    return "ongoing";
}

export function frontAnalisisKreator() {
    const app = document.getElementById("app");
    if (!app) return;

    const isLoggedIn = localStorage.getItem("comicid_logged_in") === "true";
    const role = localStorage.getItem("comicid_logged_in_role");
    const creatorId = Number(localStorage.getItem("comicid_user_id") || "0");
    const email = localStorage.getItem("comicid_logged_in_email") || "";
    const username = localStorage.getItem(`comicid_username_${email}`) || "Kreator ComicID";

    if (!isLoggedIn || role !== "Kreator" || creatorId <= 0) {
        app.innerHTML = `
            ${header()}
            <main class="profile-page">
                <section class="profile-card">
                    <h1>Akses Ditolak</h1>
                    <p class="auth-description">
                        Halaman Analisis Kreator hanya dapat diakses oleh akun dengan role <strong>Kreator</strong>.
                    </p>
                    <a href="home.html" class="profile-back">
                        Kembali ke Beranda
                    </a>
                </section>
            </main>
        `;
        return;
    }

    const today = new Date();
    const thirtyDaysAgo = new Date(today.getTime() - 29 * 86400000);
    const urlParams = new URLSearchParams(window.location.search);
    const initialComicId = urlParams.get("comic_id") || "all";

    const state = {
        preset: "30d",
        startDate: formatDateISO(thirtyDaysAgo),
        endDate: formatDateISO(today),
        selectedComicId: initialComicId,
        activeTab: "overview",
        chartMetric: "views",
        comicSort: "views",
        feedbackSearch: "",
        feedbackComicFilter: "all",
        feedbackRatingFilter: "all",
        feedbackSort: "newest",
        revSim: null,
        latestData: null,
        refreshSequence: 0
    };

    app.innerHTML = `
        ${header()}
        <main class="ca-page">
            <section class="ca-container">
                <div class="ca-header-top">
                    <div>
                        <p class="ca-eyebrow">CREATOR STUDIO ANALYTICS</p>
                        <h1 class="ca-title">Dashboard Analisis Kreator</h1>
                        <p class="ca-subtitle">
                            Pantau performa karya, retensi chapter, umpan balik pembaca, dan rekomendasi optimasi studio <strong>${escapeHTML(username)}</strong>.
                        </p>
                    </div>
                    <div class="ca-header-actions">
                        <span class="ca-role-pill">
                            ${ICONS.pen} Kreator
                        </span>
                        <a href="manajemenDataKomik.html" class="ca-btn ca-btn-primary">
                            ${ICONS.layers} Kelola Komik
                        </a>
                        <a href="profile.html" class="ca-profile-btn" title="Profil Kreator">
                            ${ICONS.user}
                        </a>
                    </div>
                </div>

                <div class="ca-toolbar">
                    <div class="ca-filter-group">
                        <select id="ca-comic-filter" class="ca-select" aria-label="Filter judul komik">
                            <option value="all">Semua Komik Saya</option>
                        </select>

                        <div class="ca-preset-tabs" role="group" aria-label="Preset periode">
                            <button type="button" class="ca-preset-btn" data-preset="7d">7 Hari</button>
                            <button type="button" class="ca-preset-btn active" data-preset="30d">30 Hari</button>
                            <button type="button" class="ca-preset-btn" data-preset="90d">90 Hari</button>
                            <button type="button" class="ca-preset-btn" data-preset="year">Tahun Ini</button>
                        </div>

                        <div class="ca-date-range">
                            <input type="date" id="ca-start-date" class="ca-date-input" value="${state.startDate}" aria-label="Tanggal mulai">
                            <span class="ca-date-sep">s/d</span>
                            <input type="date" id="ca-end-date" class="ca-date-input" value="${state.endDate}" aria-label="Tanggal akhir">
                            <button type="button" id="ca-apply-range" class="ca-btn ca-btn-sm">Terapkan</button>
                        </div>
                    </div>

                    <div class="ca-toolbar-right">
                        <button type="button" id="ca-refresh-btn" class="ca-btn" title="Muat ulang data analisis">
                            ${ICONS.refresh} Refresh
                        </button>
                        <div class="ca-export-wrap">
                            <button type="button" id="ca-export-btn" class="ca-btn ca-btn-primary">
                                ${ICONS.download} Export Laporan
                            </button>
                            <div class="ca-export-menu" id="ca-export-menu">
                                <button type="button" class="ca-export-item" data-export="csv">
                                    <span>Ekspor Laporan Studio</span>
                                    <span class="ca-export-ext">CSV</span>
                                </button>
                                <button type="button" class="ca-export-item" data-export="pdf">
                                    <span>Cetak / Simpan</span>
                                    <span class="ca-export-ext">PDF</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="ca-nav-tabs" id="ca-nav-tabs" role="tablist">
                    <button type="button" class="ca-tab-btn active" data-tab="overview">Ringkasan &amp; Rekomendasi</button>
                    <button type="button" class="ca-tab-btn" data-tab="comics">Performa Komik <span class="ca-tab-badge" id="ca-badge-comics">0</span></button>
                    <button type="button" class="ca-tab-btn" data-tab="chapters">Chapter &amp; Retensi <span class="ca-tab-badge" id="ca-badge-chapters">0</span></button>
                    <button type="button" class="ca-tab-btn" data-tab="revenue">Pendapatan &amp; Royalti</button>
                    <button type="button" class="ca-tab-btn" data-tab="feedback">Umpan Balik Pembaca <span class="ca-tab-badge" id="ca-badge-feedback">0</span></button>
                </div>

                <div id="ca-board">
                    <div class="ca-empty-state">
                        <h3>Memuat Data Studio Kreator...</h3>
                        <p>Sedang mengumpulkan statistik views, bookmark, chapter, dan ulasan pembaca.</p>
                    </div>
                </div>
            </section>
        </main>
    `;

    const boardEl = document.getElementById("ca-board");
    const comicFilterEl = document.getElementById("ca-comic-filter");
    const startInput = document.getElementById("ca-start-date");
    const endInput = document.getElementById("ca-end-date");
    const exportBtn = document.getElementById("ca-export-btn");
    const exportMenu = document.getElementById("ca-export-menu");

    function updateHeaderBadges(data) {
        if (data && Array.isArray(data.allCreatorComics)) {
            const hasSelected = data.allCreatorComics.some(c => String(c.id) === String(state.selectedComicId));
            if (state.selectedComicId !== "all" && !hasSelected) {
                state.selectedComicId = "all";
            }
            const currentVal = state.selectedComicId;
            comicFilterEl.innerHTML = [
                `<option value="all">Semua Komik Saya (${data.allCreatorComics.length})</option>`,
                ...data.allCreatorComics.map(c =>
                    `<option value="${c.id}">${escapeHTML(c.title)}</option>`
                )
            ].join("");
            comicFilterEl.value = currentVal;
        }

        const badgeComics = document.getElementById("ca-badge-comics");
        const badgeChapters = document.getElementById("ca-badge-chapters");
        const badgeFeedback = document.getElementById("ca-badge-feedback");
        if (badgeComics) badgeComics.textContent = data?.comics?.length || 0;
        if (badgeChapters) badgeChapters.textContent = data?.chapters?.length || 0;
        if (badgeFeedback) badgeFeedback.textContent = data?.reviews?.length || 0;
    }

    function bindChartTooltips() {
        const wrap = boardEl.querySelector(".ca-chart-wrap");
        const tooltip = boardEl.querySelector("#ca-chart-tooltip");
        if (!wrap || !tooltip) return;

        wrap.querySelectorAll(".ca-chart-dot").forEach(dot => {
            dot.addEventListener("mouseenter", () => {
                const dateLabel = formatShortDate(dot.dataset.date);
                const val = Number(dot.dataset.val || 0).toLocaleString("id-ID");
                const metricNames = {
                    views: "views karya",
                    bookmarks: "estimasi bookmark",
                    reviews: "ulasan masuk"
                };
                tooltip.textContent = `${dateLabel}: ${val} ${metricNames[state.chartMetric] || ""}`;
                const svgRect = wrap.getBoundingClientRect();
                const dotRect = dot.getBoundingClientRect();
                tooltip.style.left = `${dotRect.left - svgRect.left + dotRect.width / 2}px`;
                tooltip.style.top = `${dotRect.top - svgRect.top}px`;
                tooltip.classList.add("visible");
            });
            dot.addEventListener("mouseleave", () => {
                tooltip.classList.remove("visible");
            });
        });
    }

    function renderOverviewTab(data) {
        const starsMarkup = Array.from({ length: 5 }, (_, idx) => {
            const filled = data.kpis.avgRating >= idx + 0.5;
            return `<span style="opacity:${filled ? 1 : 0.25}">${ICONS.starSmall}</span>`;
        }).join("");

        const healthClass = data.kpis.healthScore >= 80
            ? "up"
            : (data.kpis.healthScore >= 55 ? "warn" : "danger");

        const healthLabel = data.kpis.healthScore >= 80
            ? "Sehat"
            : (data.kpis.healthScore >= 55 ? "Perlu Optimasi" : "Butuh Tindakan");

        const revProjection = state.revSim ? computeRevenueProjection(data, state.revSim) : null;

        return `
            <div class="ca-kpi-grid">
                <article class="ca-kpi-card">
                    <div class="ca-kpi-icon">${ICONS.eye}</div>
                    <div class="ca-kpi-body">
                        <div class="ca-kpi-label">Total Views Karya</div>
                        <div class="ca-kpi-val-row">
                            <span class="ca-kpi-value">${escapeHTML(data.kpis.totalViews.toLocaleString("id-ID"))}</span>
                            <span class="ca-delta neutral">~${escapeHTML(data.kpis.avgViewsPerComic.toLocaleString("id-ID"))} / komik</span>
                        </div>
                        <div class="ca-kpi-hint">Akumulasi kunjungan halaman komik kamu</div>
                    </div>
                </article>

                <article class="ca-kpi-card">
                    <div class="ca-kpi-icon" style="color:#3b82f6;">${ICONS.bookmark}</div>
                    <div class="ca-kpi-body">
                        <div class="ca-kpi-label">Total Bookmark (Pembaca Setia)</div>
                        <div class="ca-kpi-val-row">
                            <span class="ca-kpi-value">${escapeHTML(data.kpis.totalBookmarks.toLocaleString("id-ID"))}</span>
                            <span class="ca-delta up">${data.kpis.bookmarkConversion}% konversi</span>
                        </div>
                        <div class="ca-kpi-hint">Rasio pembaca yang menyimpan komikmu</div>
                    </div>
                </article>

                <article class="ca-kpi-card">
                    <div class="ca-kpi-icon" style="color:#f59e0b;">${ICONS.star}</div>
                    <div class="ca-kpi-body">
                        <div class="ca-kpi-label">Rata-rata Rating Karya</div>
                        <div class="ca-kpi-val-row">
                            <span class="ca-kpi-value">${data.kpis.avgRating.toFixed(2)}</span>
                            <span class="ca-kpi-sub">/ 5.00</span>
                            <span class="ca-delta neutral">${data.kpis.totalComments} ulasan</span>
                        </div>
                        <div class="ca-kpi-hint">Penilaian pembaca pada skala 5 bintang</div>
                    </div>
                </article>

                <article class="ca-kpi-card" style="cursor:pointer;" data-jump-tab="revenue" title="Klik untuk rincian pendapatan royalti">
                    <div class="ca-kpi-icon" style="color:#22c55e;">${ICONS.revenue}</div>
                    <div class="ca-kpi-body">
                        <div class="ca-kpi-label">Estimasi Pendapatan Karya</div>
                        <div class="ca-kpi-val-row">
                            <span class="ca-kpi-value">${revProjection ? escapeHTML(formatCurrencyIDR(revProjection.totalNet)) : "—"}</span>
                            <span class="ca-delta neutral">${revProjection ? "Estimasi" : "Tidak tersedia"}</span>
                        </div>
                        <div class="ca-kpi-hint">${revProjection ? `Estimasi royalti (${state.revSim.sharePct}% share) · Lihat rincian →` : "Konfigurasi tarif royalti belum tersedia"}</div>
                    </div>
                </article>

                <article class="ca-kpi-card">
                    <div class="ca-kpi-icon" style="color:#ec4899;">${ICONS.message}</div>
                    <div class="ca-kpi-body">
                        <div class="ca-kpi-label">Umpan Balik &amp; Diskusi</div>
                        <div class="ca-kpi-val-row">
                            <span class="ca-kpi-value">${escapeHTML(data.kpis.totalComments.toLocaleString("id-ID"))}</span>
                            <span class="ca-delta neutral">${data.kpis.periodReviewsCount} di periode ini</span>
                        </div>
                        <div class="ca-kpi-hint">Total komentar &amp; rating pembaca</div>
                    </div>
                </article>

                <article class="ca-kpi-card">
                    <div class="ca-kpi-icon" style="color:#10b981;">${ICONS.pulse}</div>
                    <div class="ca-kpi-body">
                        <div class="ca-kpi-label">Kesehatan Studio &amp; Inventaris</div>
                        <div class="ca-kpi-val-row">
                            <span class="ca-kpi-value">${data.kpis.healthScore}</span>
                            <span class="ca-kpi-sub">/ 100</span>
                            <span class="ca-delta ${healthClass}">${healthLabel}</span>
                        </div>
                        <div class="ca-kpi-hint">${data.kpis.totalComics} komik · ${data.kpis.totalChapters} chapter${data.kpis.emptyChaptersCount > 0 ? ` (${data.kpis.emptyChaptersCount} kosong)` : ""}</div>
                    </div>
                </article>
            </div>

            <div class="ca-main-grid">
                <section class="ca-card">
                    <div class="ca-card-header">
                        <div>
                            <h2 class="ca-card-title">Tren Performa Karya</h2>
                            <p class="ca-card-subtitle">
                                Periode ${escapeHTML(formatShortDate(data.startDate))} – ${escapeHTML(formatShortDate(data.endDate))}
                            </p>
                        </div>
                        <div class="ca-metric-switch">
                            <button type="button" class="ca-metric-btn ${state.chartMetric === "views" ? "active" : ""}" data-metric="views">Views</button>
                            <button type="button" class="ca-metric-btn ${state.chartMetric === "bookmarks" ? "active" : ""}" data-metric="bookmarks">Bookmark</button>
                            <button type="button" class="ca-metric-btn ${state.chartMetric === "reviews" ? "active" : ""}" data-metric="reviews">Ulasan</button>
                        </div>
                    </div>
                    <div class="ca-chart-wrap">
                        <div class="ca-chart-tooltip" id="ca-chart-tooltip"></div>
                        ${renderLineChartSVG(data.activityPoints, state.chartMetric)}
                    </div>
                </section>

                <section class="ca-card">
                    <div class="ca-card-header">
                        <div>
                            <h2 class="ca-card-title">Distribusi Rating &amp; Sentimen</h2>
                            <p class="ca-card-subtitle">Kepuasan pembaca terhadap komikmu</p>
                        </div>
                    </div>
                    <div class="ca-rating-hero">
                        <span class="ca-rating-score">${data.kpis.avgRating.toFixed(2)}</span>
                        <span class="ca-rating-max">/ 5.0</span>
                    </div>
                    <div class="ca-stars-row">${starsMarkup}</div>
                    <div class="ca-rating-count">
                        ${data.ratingDist.total > 0
                            ? `Berdasarkan ${data.ratingDist.total.toLocaleString("id-ID")} rating ulasan pembaca`
                            : "Distribusi proyeksi dari rating awal komik"}
                    </div>

                    <div class="ca-rating-bars">
                        ${data.ratingDist.bars.map(bar => `
                            <div class="ca-rating-bar-row">
                                <span class="ca-rating-bar-label">${bar.star} Bintang</span>
                                <div class="ca-rating-track">
                                    <div class="ca-rating-fill" style="width:${bar.pct}%"></div>
                                </div>
                                <span class="ca-rating-pct">${bar.pct}%</span>
                            </div>
                        `).join("")}
                    </div>

                    <div class="ca-sentiment-row">
                        <div class="ca-sentiment-box pos">
                            <span>Positif (4–5★)</span>
                            <strong>${data.ratingDist.total > 0 ? data.ratingDist.positive : "-"}</strong>
                        </div>
                        <div class="ca-sentiment-box neu">
                            <span>Netral (3★)</span>
                            <strong>${data.ratingDist.total > 0 ? data.ratingDist.neutral : "-"}</strong>
                        </div>
                        <div class="ca-sentiment-box neg">
                            <span>Kritis (1–2★)</span>
                            <strong>${data.ratingDist.total > 0 ? data.ratingDist.negative : "-"}</strong>
                        </div>
                    </div>
                </section>
            </div>

            <section class="ca-card">
                <div class="ca-card-header">
                    <div>
                        <h2 class="ca-card-title">Rekomendasi &amp; Diagnosa Cerdas Kreator</h2>
                        <p class="ca-card-subtitle">Saran prioritas otomatis berdasarkan kondisi komik, chapter, dan ulasan pembaca kamu</p>
                    </div>
                </div>
                <div class="ca-insights-grid">
                    ${data.insights.map(ins => `
                        <article class="ca-insight-card severity-${ins.severity}">
                            <div>
                                <div class="ca-insight-top">
                                    <span class="ca-insight-badge ${ins.severity}">${escapeHTML(ins.badge)}</span>
                                </div>
                                <h3 class="ca-insight-title">${escapeHTML(ins.title)}</h3>
                                <p class="ca-insight-desc">${escapeHTML(ins.desc)}</p>
                            </div>
                            <div class="ca-insight-foot">
                                ${ins.actionHref
                                    ? `<a href="${escapeHTML(ins.actionHref)}" class="ca-btn ca-btn-sm ca-btn-primary">${escapeHTML(ins.actionLabel)} →</a>`
                                    : (ins.actionTab
                                        ? `<button type="button" class="ca-btn ca-btn-sm ca-btn-primary" data-jump-tab="${escapeHTML(ins.actionTab)}">${escapeHTML(ins.actionLabel)} →</button>`
                                        : `<button type="button" class="ca-btn ca-btn-sm" data-drill-comic="${ins.actionComicId}">${escapeHTML(ins.actionLabel)} →</button>`)}
                            </div>
                        </article>
                    `).join("")}
                </div>
            </section>

            <section class="ca-card">
                <div class="ca-card-header">
                    <div>
                        <h2 class="ca-card-title">Performa Genre Karya Kamu</h2>
                        <p class="ca-card-subtitle">Genre dengan total views terbesar di portofoliomu</p>
                    </div>
                </div>
                <div class="ca-genre-list">
                    ${data.genres.map(g => `
                        <div class="ca-genre-row">
                            <span><strong>${escapeHTML(g.name)}</strong></span>
                            <div class="ca-genre-track">
                                <div class="ca-genre-fill" style="width:${g.pct}%"></div>
                            </div>
                            <span style="text-align:right; color:var(--muted);">${g.views.toLocaleString("id-ID")} views</span>
                        </div>
                    `).join("")}
                </div>
            </section>
        `;
    }

    function renderComicsTab(data) {
        const sorted = [...data.comics].sort((a, b) => {
            if (state.comicSort === "rating") return b.ratingFive - a.ratingFive;
            if (state.comicSort === "bookmarks") return b.bookmarks - a.bookmarks;
            if (state.comicSort === "chapters") return b.totalChapters - a.totalChapters;
            if (state.comicSort === "recent") return String(b.lastReleaseDate).localeCompare(String(a.lastReleaseDate));
            return b.views - a.views;
        });

        return `
            <section class="ca-card">
                <div class="ca-card-header">
                    <div>
                        <h2 class="ca-card-title">Performa Per Judul Komik</h2>
                        <p class="ca-card-subtitle">Klik "Drill-Down" untuk melihat statistik &amp; retensi chapter khusus satu komik</p>
                    </div>
                    <select id="ca-comic-sort" class="ca-select" aria-label="Urutkan komik">
                        <option value="views" ${state.comicSort === "views" ? "selected" : ""}>Views Tertinggi</option>
                        <option value="bookmarks" ${state.comicSort === "bookmarks" ? "selected" : ""}>Bookmark Terbanyak</option>
                        <option value="rating" ${state.comicSort === "rating" ? "selected" : ""}>Rating Tertinggi</option>
                        <option value="chapters" ${state.comicSort === "chapters" ? "selected" : ""}>Chapter Terbanyak</option>
                        <option value="recent" ${state.comicSort === "recent" ? "selected" : ""}>Rilis Terbaru</option>
                    </select>
                </div>

                <div class="ca-table-wrap">
                    <table class="ca-table">
                        <thead>
                            <tr>
                                <th>Judul Komik</th>
                                <th>Status</th>
                                <th>Chapter</th>
                                <th>Views</th>
                                <th>Bookmark</th>
                                <th>Konversi</th>
                                <th>Rating</th>
                                <th>Update Terakhir</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${sorted.map(c => {
                                const conv = c.views > 0 ? ((c.bookmarks / c.views) * 100).toFixed(1) : "0.0";
                                return `
                                    <tr>
                                        <td>
                                            <div class="ca-comic-cell">
                                                <img class="ca-comic-thumb" src="${escapeHTML(c.cover)}" alt="${escapeHTML(c.title)}" onerror="this.style.display='none'">
                                                <div>
                                                    <div class="ca-comic-title">${escapeHTML(c.title)}</div>
                                                    <div class="ca-comic-meta">${escapeHTML(c.category)} · ${escapeHTML(c.genre.slice(0, 2).join(", ") || "-")}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td><span class="ca-status-pill ${getStatusClass(c.status)}">${escapeHTML(c.status)}</span></td>
                                        <td><strong>${c.totalChapters}</strong> bab</td>
                                        <td><strong>${c.views.toLocaleString("id-ID")}</strong></td>
                                        <td>${c.bookmarks.toLocaleString("id-ID")}</td>
                                        <td>${conv}%</td>
                                        <td>
                                            <span class="ca-rating-inline">${ICONS.starSmall} ${c.ratingFive.toFixed(2)}</span>
                                        </td>
                                        <td>${c.lastReleaseDate ? escapeHTML(formatShortDate(c.lastReleaseDate)) : "<span style='color:var(--muted)'>Belum ada</span>"}</td>
                                        <td>
                                            <div class="ca-row-actions">
                                                <button type="button" class="ca-btn ca-btn-sm ca-btn-primary" data-drill-comic="${c.id}">Drill-Down</button>
                                                <a href="comic.html?id=${c.id}" class="ca-btn ca-btn-sm">Lihat</a>
                                            </div>
                                        </td>
                                    </tr>
                                `;
                            }).join("")}
                        </tbody>
                    </table>
                </div>
            </section>
        `;
    }

    function renderChaptersTab(data) {
        if (data.chapters.length === 0) {
            return `
                <div class="ca-empty-state">
                    ${ICONS.empty}
                    <h3>Belum Ada Chapter Terbit</h3>
                    <p>Tambahkan chapter dan unggah halaman komik agar analitik retensi &amp; kesiapan chapter dapat ditampilkan di sini.</p>
                    <a href="manajemenDataKomik.html" class="ca-btn ca-btn-primary">Kelola Chapter di Manajemen Komik</a>
                </div>
            `;
        }

        const totalPages = data.chapters.reduce((sum, ch) => sum + ch.pageCount, 0);
        const avgPages = (totalPages / data.chapters.length).toFixed(1);

        return `
            <div class="ca-two-col">
                <article class="ca-kpi-card">
                    <div class="ca-kpi-icon" style="color:#22c55e;">${ICONS.book}</div>
                    <div class="ca-kpi-body">
                        <div class="ca-kpi-label">Kesiapan Halaman Chapter</div>
                        <div class="ca-kpi-val-row">
                            <span class="ca-kpi-value">${data.kpis.readyChaptersCount}</span>
                            <span class="ca-kpi-sub">/ ${data.chapters.length} chapter siap</span>
                            ${data.kpis.emptyChaptersCount > 0
                                ? `<span class="ca-delta danger">${data.kpis.emptyChaptersCount} chapter 0 halaman</span>`
                                : `<span class="ca-delta up">100% lengkap</span>`}
                        </div>
                        <div class="ca-kpi-hint">Rata-rata ${avgPages} halaman per chapter yang diperiksa</div>
                    </div>
                </article>

                <article class="ca-kpi-card">
                    <div class="ca-kpi-icon">${ICONS.pulse}</div>
                    <div class="ca-kpi-body">
                        <div class="ca-kpi-label">Monitoring Retensi Pembaca</div>
                        <div class="ca-kpi-val-row">
                            <span class="ca-kpi-value">${data.chapters[0]?.retentionPct || 100}%</span>
                            <span class="ca-kpi-sub">indeks retensi bab terbaru</span>
                        </div>
                        <div class="ca-kpi-hint">Mengukur konsistensi pembaca bertahan dari bab awal hingga bab terbaru</div>
                    </div>
                </article>
            </div>

            <section class="ca-card">
                <div class="ca-card-header">
                    <div>
                        <h2 class="ca-card-title">Analitik &amp; Kesehatan Per Chapter</h2>
                        <p class="ca-card-subtitle">Deteksi chapter kosong (0 halaman), tanggal rilis, dan proyeksi retensi pembaca</p>
                    </div>
                    <a href="manajemenDataKomik.html" class="ca-btn ca-btn-sm ca-btn-primary">+ Tambah / Edit Chapter</a>
                </div>

                <div class="ca-table-wrap">
                    <table class="ca-table">
                        <thead>
                            <tr>
                                <th>Komik</th>
                                <th>Chapter</th>
                                <th>Tanggal Rilis</th>
                                <th>Jumlah Halaman</th>
                                <th>Estimasi Pembaca</th>
                                <th>Retensi</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${data.chapters.map(ch => `
                                <tr>
                                    <td><strong>${escapeHTML(ch.comicTitle)}</strong></td>
                                    <td>Chapter ${ch.chapterNumber}</td>
                                    <td>${ch.releaseDate ? escapeHTML(formatShortDate(ch.releaseDate)) : "-"}</td>
                                    <td>
                                        ${ch.pageCount > 0
                                            ? `<span class="ca-delta up">${ch.pageCount} halaman</span>`
                                            : `<span class="ca-delta danger">0 halaman (Kosong)</span>`}
                                    </td>
                                    <td><strong>${ch.estReads.toLocaleString("id-ID")}</strong></td>
                                    <td>
                                        <div class="ca-retention-wrap">
                                            <div class="ca-retention-track">
                                                <div class="ca-retention-fill" style="width:${ch.retentionPct}%"></div>
                                            </div>
                                            <span class="ca-retention-pct">${ch.retentionPct}%</span>
                                        </div>
                                    </td>
                                    <td>
                                        <a href="reader.html?id=${ch.comicId}&ep=${ch.chapterNumber}" class="ca-btn ca-btn-sm">Buka Reader</a>
                                    </td>
                                </tr>
                            `).join("")}
                        </tbody>
                    </table>
                </div>
            </section>
        `;
    }

    function renderRevenueTab(data) {
        if (!state.revSim) {
            return `
                <div class="ca-empty-state">
                    ${ICONS.info}
                    <h3>Tarif Royalti Tidak Tersedia</h3>
                    <p>Konfigurasi tarif dari server belum dapat dimuat. Coba muat ulang dashboard atau hubungi Admin.</p>
                </div>
            `;
        }
        const rev = computeRevenueProjection(data, state.revSim);
        const maxBucketAmount = Math.max(...rev.revenueTrend.map(t => t.amount), 1);

        return `
            <div class="ca-rev-notice">
                <div class="ca-rev-notice-body">
                    <span class="ca-rev-notice-icon">${ICONS.info}</span>
                    <div>
                        <p class="ca-rev-notice-title">Pendapatan &amp; Royalti Kreator</p>
                        <p class="ca-rev-notice-desc">
                            Nilai pendapatan dihitung dari Views, Bookmark, dan Rating karya pada periode yang dipilih. Nilai ini merupakan estimasi menggunakan tarif yang berlaku pada ${escapeHTML(formatShortDate(state.endDate))}, efektif sejak ${escapeHTML(formatShortDate(state.revSim.effectiveFrom))}. Informasi pencairan aktual tersedia setelah modul payout diaktifkan.
                        </p>
                    </div>
                </div>
                <span class="ca-delta neutral">Bagi Hasil Kreator: ${state.revSim.sharePct}%</span>
            </div>

            <div class="ca-kpi-grid">
                <article class="ca-kpi-card">
                    <div class="ca-kpi-icon" style="color:#22c55e;">${ICONS.revenue}</div>
                    <div class="ca-kpi-body">
                        <div class="ca-kpi-label">Estimasi Pendapatan Bersih Kreator</div>
                        <div class="ca-kpi-val-row">
                            <span class="ca-kpi-value">${escapeHTML(formatCurrencyIDR(rev.totalNet))}</span>
                            <span class="ca-delta up">Share ${state.revSim.sharePct}%</span>
                        </div>
                        <div class="ca-kpi-hint">Dari bruto ${escapeHTML(formatCurrencyIDR(rev.totalGross))} (fee platform ${escapeHTML(formatCurrencyIDR(rev.platformFee))})</div>
                    </div>
                </article>

                <article class="ca-kpi-card">
                    <div class="ca-kpi-icon">${ICONS.eye}</div>
                    <div class="ca-kpi-body">
                        <div class="ca-kpi-label">RPM Efektif (per 1.000 Views)</div>
                        <div class="ca-kpi-val-row">
                            <span class="ca-kpi-value">${escapeHTML(formatCurrencyIDR(rev.effectiveRpm))}</span>
                            <span class="ca-delta neutral">${data.kpis.totalViews.toLocaleString("id-ID")} views</span>
                        </div>
                        <div class="ca-kpi-hint">Sudah termasuk bonus bookmark &amp; pengali rating</div>
                    </div>
                </article>

                <article class="ca-kpi-card">
                    <div class="ca-kpi-icon" style="color:#f59e0b;">${ICONS.book}</div>
                    <div class="ca-kpi-body">
                        <div class="ca-kpi-label">Rata-rata Nilai per Komik</div>
                        <div class="ca-kpi-val-row">
                            <span class="ca-kpi-value">${escapeHTML(formatCurrencyIDR(rev.avgPerComic))}</span>
                            <span class="ca-delta neutral">${rev.perComic.length} judul</span>
                        </div>
                        <div class="ca-kpi-hint">Rata-rata kontribusi pendapatan tiap judul komik</div>
                    </div>
                </article>
            </div>

            <div class="ca-main-grid">
                <section class="ca-card">
                    <div class="ca-card-header">
                        <div>
                            <h2 class="ca-card-title">Distribusi Pendapatan Periode</h2>
                            <p class="ca-card-subtitle">Estimasi royalti pada periode ${escapeHTML(formatShortDate(data.startDate))} – ${escapeHTML(formatShortDate(data.endDate))}</p>
                        </div>
                    </div>
                    <div class="ca-bar-chart" role="img" aria-label="Grafik batang pendapatan kreator">
                        ${rev.revenueTrend.map(pt => {
                            const hPct = Math.max(8, Math.round((pt.amount / maxBucketAmount) * 100));
                            return `
                                <div class="ca-bar-col" title="${escapeHTML(pt.date)}: ${escapeHTML(formatCurrencyIDR(pt.amount))}">
                                    <span class="ca-bar-val">${escapeHTML(formatCompactNumber(pt.amount))}</span>
                                    <div class="ca-bar-track">
                                        <div class="ca-bar-fill" style="height:${hPct}%"></div>
                                    </div>
                                    <span class="ca-bar-label">${escapeHTML(pt.label)}</span>
                                </div>
                            `;
                        }).join("")}
                    </div>
                </section>

                <section class="ca-card">
                    <div class="ca-card-header">
                        <div>
                            <h2 class="ca-card-title">Parameter Royalti</h2>
                            <p class="ca-card-subtitle">Tarif yang digunakan untuk menghitung pendapatan karya</p>
                        </div>
                    </div>

                    <div class="ca-sim-grid" style="grid-template-columns:1fr;">
                        <div class="ca-sim-field">
                            <label for="ca-sim-rpm">Tarif Dasar per 1.000 Views (RPM)</label>
                            <div class="ca-sim-input-row">
                                <output id="ca-sim-rpm" class="ca-sim-value">${escapeHTML(formatCurrencyIDR(state.revSim.rpm))}</output>
                            </div>
                            <span class="ca-sim-hint">Tarif saat ini per 1.000 views</span>
                        </div>

                        <div class="ca-sim-field">
                            <label for="ca-sim-bookmark">Bonus Loyalitas per Bookmark (Rp)</label>
                            <div class="ca-sim-input-row">
                                <output id="ca-sim-bookmark" class="ca-sim-value">${escapeHTML(formatCurrencyIDR(state.revSim.bookmarkBonus))}</output>
                            </div>
                            <span class="ca-sim-hint">Bonus untuk setiap bookmark</span>
                        </div>

                        <div class="ca-sim-field">
                            <label for="ca-sim-share">Porsi Bagi Hasil Kreator (%)</label>
                            <div class="ca-sim-input-row">
                                <output id="ca-sim-share" class="ca-sim-value">${escapeHTML(`${state.revSim.sharePct}%`)}</output>
                            </div>
                            <span class="ca-sim-hint">Porsi kreator dari pendapatan royalti</span>
                        </div>
                    </div>
                </section>
            </div>

            <section class="ca-card">
                <div class="ca-card-header">
                    <div>
                        <h2 class="ca-card-title">Rincian Estimasi Pendapatan Per Judul Komik</h2>
                        <p class="ca-card-subtitle">Menghitung porsi dari Views, Bonus Bookmark, dan Pengali Kualitas Rating (≥4.5★ +15%, ≥4.0★ +5%)</p>
                    </div>
                </div>

                <div class="ca-table-wrap">
                    <table class="ca-table">
                        <thead>
                            <tr>
                                <th>Judul Komik</th>
                                <th>Views</th>
                                <th>Bookmark</th>
                                <th>Bonus Kualitas</th>
                                <th>Dari Views</th>
                                <th>Dari Bookmark</th>
                                <th>Estimasi Bersih</th>
                                <th>Kontribusi</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${rev.perComic.map(c => `
                                <tr>
                                    <td>
                                        <div class="ca-comic-cell">
                                            <img class="ca-comic-thumb" src="${escapeHTML(c.cover)}" alt="${escapeHTML(c.title)}" onerror="this.style.display='none'">
                                            <div>
                                                <div class="ca-comic-title">${escapeHTML(c.title)}</div>
                                                <div class="ca-comic-meta">Rating ${c.ratingFive.toFixed(2)}/5 · ${c.totalChapters} bab</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td>${c.views.toLocaleString("id-ID")}</td>
                                    <td>${c.bookmarks.toLocaleString("id-ID")}</td>
                                    <td><span class="ca-pill-tag">×${c.qualityMultiplier.toFixed(2)}</span></td>
                                    <td>${escapeHTML(formatCurrencyIDR(c.viewsEarnings))}</td>
                                    <td>${escapeHTML(formatCurrencyIDR(c.bookmarkEarnings))}</td>
                                    <td><strong style="color:#22c55e;">${escapeHTML(formatCurrencyIDR(c.netCreator))}</strong></td>
                                    <td>
                                        <div class="ca-retention-wrap">
                                            <div class="ca-retention-track">
                                                <div class="ca-retention-fill" style="width:${c.contributionPct}%"></div>
                                            </div>
                                            <span class="ca-retention-pct">${c.contributionPct}%</span>
                                        </div>
                                    </td>
                                </tr>
                            `).join("")}
                        </tbody>
                    </table>
                </div>
            </section>
        `;
    }

    function renderFeedbackTab(data) {
        const reviewedSet = getReviewedIds(creatorId);
        const keyword = state.feedbackSearch.trim().toLowerCase();

        const filtered = data.reviews.filter(r => {
            if (state.feedbackComicFilter !== "all" && String(r.comicId) !== String(state.feedbackComicFilter)) {
                return false;
            }
            if (state.feedbackRatingFilter === "positive" && !(r.rating >= 4)) return false;
            if (state.feedbackRatingFilter === "neutral" && Math.round(r.rating) !== 3) return false;
            if (state.feedbackRatingFilter === "critical" && !(r.rating > 0 && r.rating <= 2)) return false;
            if (state.feedbackRatingFilter === "unread" && reviewedSet.has(String(r.id))) return false;
            if (keyword) {
                const hay = `${r.username} ${r.comicTitle} ${r.comment}`.toLowerCase();
                if (!hay.includes(keyword)) return false;
            }
            return true;
        }).sort((a, b) => {
            if (state.feedbackSort === "oldest") return String(a.createdAt).localeCompare(String(b.createdAt));
            if (state.feedbackSort === "highest") return (b.rating || 0) - (a.rating || 0);
            if (state.feedbackSort === "lowest") return (a.rating || 0) - (b.rating || 0);
            return String(b.createdAt).localeCompare(String(a.createdAt));
        });

        const unreadCount = data.reviews.filter(r => !reviewedSet.has(String(r.id))).length;

        return `
            <section class="ca-card">
                <div class="ca-card-header">
                    <div>
                        <h2 class="ca-card-title">Kotak Masuk Umpan Balik Pembaca</h2>
                        <p class="ca-card-subtitle">
                            Pantau komentar &amp; rating untuk seluruh komikmu (${unreadCount} belum ditandai ditinjau)
                        </p>
                    </div>
                </div>

                <div class="ca-feedback-toolbar">
                    <input
                        type="search"
                        id="ca-feedback-search"
                        class="ca-search-input"
                        placeholder="Cari komentar, nama pembaca, atau judul komik..."
                        value="${escapeHTML(state.feedbackSearch)}"
                    >
                    <select id="ca-feedback-comic" class="ca-select" aria-label="Filter komik ulasan">
                        <option value="all">Semua Komik</option>
                        ${data.allCreatorComics.map(c => `
                            <option value="${c.id}" ${String(state.feedbackComicFilter) === String(c.id) ? "selected" : ""}>${escapeHTML(c.title)}</option>
                        `).join("")}
                    </select>
                    <select id="ca-feedback-rating" class="ca-select" aria-label="Filter sentimen rating">
                        <option value="all" ${state.feedbackRatingFilter === "all" ? "selected" : ""}>Semua Rating</option>
                        <option value="unread" ${state.feedbackRatingFilter === "unread" ? "selected" : ""}>Belum Ditinjau (${unreadCount})</option>
                        <option value="positive" ${state.feedbackRatingFilter === "positive" ? "selected" : ""}>Positif (4–5★)</option>
                        <option value="neutral" ${state.feedbackRatingFilter === "neutral" ? "selected" : ""}>Netral (3★)</option>
                        <option value="critical" ${state.feedbackRatingFilter === "critical" ? "selected" : ""}>Kritis (1–2★)</option>
                    </select>
                    <select id="ca-feedback-sort" class="ca-select" aria-label="Urutkan ulasan">
                        <option value="newest" ${state.feedbackSort === "newest" ? "selected" : ""}>Terbaru</option>
                        <option value="oldest" ${state.feedbackSort === "oldest" ? "selected" : ""}>Terlama</option>
                        <option value="highest" ${state.feedbackSort === "highest" ? "selected" : ""}>Rating Tertinggi</option>
                        <option value="lowest" ${state.feedbackSort === "lowest" ? "selected" : ""}>Rating Terendah</option>
                    </select>
                </div>

                ${filtered.length === 0
                    ? `
                        <div class="ca-empty-state">
                            ${ICONS.empty}
                            <h3>Tidak Ada Ulasan yang Cocok</h3>
                            <p>Belum ada komentar atau ulasan pembaca yang sesuai dengan filter saat ini.</p>
                        </div>
                    `
                    : `
                        <div class="ca-feedback-list">
                            ${filtered.map(r => {
                                const isReviewed = reviewedSet.has(String(r.id));
                                return `
                                    <article class="ca-feedback-item ${isReviewed ? "" : "is-unread"}">
                                        <div class="ca-feedback-head">
                                            <div class="ca-feedback-user">
                                                <strong>${escapeHTML(r.username)}</strong>
                                                <span class="ca-pill-tag">${escapeHTML(r.comicTitle)}</span>
                                                ${r.chapter !== null ? `<span class="ca-pill-tag">Chapter ${r.chapter}</span>` : ""}
                                            </div>
                                            <div>
                                                ${r.rating > 0
                                                    ? `<span class="ca-rating-inline">${ICONS.starSmall} ${Number(r.rating).toFixed(1)}</span>`
                                                    : `<span class="ca-pill-tag">Komentar</span>`}
                                            </div>
                                        </div>
                                        <p class="ca-feedback-body">${escapeHTML(r.comment)}</p>
                                        <div class="ca-feedback-foot">
                                            <span>${r.createdAt ? escapeHTML(formatShortDate(r.createdAt)) : "Tanggal tidak tercatat"}</span>
                                            <div class="ca-row-actions">
                                                <a href="comic.html?id=${r.comicId}" class="ca-btn ca-btn-sm">Buka Halaman Komik</a>
                                                <button type="button" class="ca-btn ca-btn-sm ${isReviewed ? "" : "ca-btn-primary"}" data-toggle-reviewed="${escapeHTML(r.id)}">
                                                    ${isReviewed ? "✓ Sudah Ditinjau" : "Tandai Ditinjau"}
                                                </button>
                                            </div>
                                        </div>
                                    </article>
                                `;
                            }).join("")}
                        </div>
                    `}
            </section>
        `;
    }

    function renderBoard(data) {
        state.latestData = data;
        updateHeaderBadges(data);

        if (data?.noComics) {
            boardEl.innerHTML = `
                <div class="ca-empty-state">
                    ${ICONS.book}
                    <h3>Kamu Belum Memiliki Komik Terpublikasi</h3>
                    <p>
                        Dashboard Analisis Kreator akan otomatis menampilkan statistik pembaca, konversi bookmark, retensi chapter, dan ulasan setelah kamu menerbitkan komik pertamamu.
                    </p>
                    <a href="manajemenDataKomik.html" class="ca-btn ca-btn-primary">
                        + Terbitkan Komik Pertama
                    </a>
                </div>
            `;
            return;
        }

        if (!data || data.empty) {
            boardEl.innerHTML = `
                <div class="ca-empty-state">
                    ${ICONS.empty}
                    <h3>Data Analisis Tidak Ditemukan</h3>
                    <p>${escapeHTML(data?.reason || "Tidak ada aktivitas tercatat pada rentang tanggal yang dipilih.")}</p>
                    <button type="button" class="ca-btn ca-btn-primary" id="ca-reset-period">
                        Reset ke 30 Hari Terakhir
                    </button>
                </div>
            `;
            document.getElementById("ca-reset-period")?.addEventListener("click", () => applyPreset("30d"));
            return;
        }

        if (state.activeTab === "overview") {
            boardEl.innerHTML = renderOverviewTab(data);
        } else if (state.activeTab === "comics") {
            boardEl.innerHTML = renderComicsTab(data);
        } else if (state.activeTab === "chapters") {
            boardEl.innerHTML = renderChaptersTab(data);
        } else if (state.activeTab === "revenue") {
            boardEl.innerHTML = renderRevenueTab(data);
        } else {
            boardEl.innerHTML = renderFeedbackTab(data);
        }

        bindBoardEvents();
    }

    function bindBoardEvents() {
        boardEl.querySelectorAll(".ca-metric-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                state.chartMetric = btn.dataset.metric;
                renderBoard(state.latestData);
            });
        });

        boardEl.querySelectorAll("[data-jump-tab]").forEach(btn => {
            btn.addEventListener("click", () => {
                switchTab(btn.dataset.jumpTab);
            });
        });

        boardEl.querySelectorAll("[data-drill-comic]").forEach(btn => {
            btn.addEventListener("click", () => {
                state.selectedComicId = String(btn.dataset.drillComic);
                comicFilterEl.value = state.selectedComicId;
                state.activeTab = "overview";
                syncTabButtons();
                refreshDashboard();
                showToast("Menampilkan analisis khusus untuk komik terpilih.");
            });
        });

        document.getElementById("ca-comic-sort")?.addEventListener("change", e => {
            state.comicSort = e.target.value;
            renderBoard(state.latestData);
        });

        document.getElementById("ca-feedback-search")?.addEventListener("input", e => {
            state.feedbackSearch = e.target.value;
            renderBoard(state.latestData);
            const inp = document.getElementById("ca-feedback-search");
            if (inp) {
                inp.focus();
                inp.setSelectionRange(inp.value.length, inp.value.length);
            }
        });

        document.getElementById("ca-feedback-comic")?.addEventListener("change", e => {
            state.feedbackComicFilter = e.target.value;
            renderBoard(state.latestData);
        });

        document.getElementById("ca-feedback-rating")?.addEventListener("change", e => {
            state.feedbackRatingFilter = e.target.value;
            renderBoard(state.latestData);
        });

        document.getElementById("ca-feedback-sort")?.addEventListener("change", e => {
            state.feedbackSort = e.target.value;
            renderBoard(state.latestData);
        });

        boardEl.querySelectorAll("[data-toggle-reviewed]").forEach(btn => {
            btn.addEventListener("click", () => {
                toggleReviewedId(creatorId, btn.dataset.toggleReviewed);
                renderBoard(state.latestData);
            });
        });

        bindChartTooltips();
    }

    function syncTabButtons() {
        document.querySelectorAll(".ca-tab-btn").forEach(btn => {
            btn.classList.toggle("active", btn.dataset.tab === state.activeTab);
        });
    }

    function switchTab(tabName) {
        state.activeTab = tabName;
        syncTabButtons();
        if (state.latestData) {
            renderBoard(state.latestData);
        }
    }

    async function refreshDashboard() {
        const refreshSequence = ++state.refreshSequence;
        if (!state.startDate || !state.endDate || state.endDate < state.startDate) {
            showToast("Rentang tanggal tidak valid: tanggal akhir harus >= tanggal mulai.", "error");
            renderBoard({
                empty: true,
                reason: "Rentang tanggal tidak valid. Pastikan tanggal akhir tidak lebih awal dari tanggal mulai."
            });
            return false;
        }

        const [dataResult, configResult] = await Promise.allSettled([
            loadCreatorDashboardData(creatorId, state.startDate, state.endDate, state.selectedComicId),
            loadRevenueConfig(state.endDate)
        ]);
        if (refreshSequence !== state.refreshSequence) return false;

        if (dataResult.status === "rejected") {
            showToast(dataResult.reason?.message || "Gagal memuat data analisis kreator.", "error");
            renderBoard({ empty: true, reason: "Data analisis gagal dimuat. Silakan coba lagi." });
            return false;
        }

        if (configResult.status === "fulfilled") {
            state.revSim = configResult.value;
        } else {
            state.revSim = null;
            showToast(configResult.reason?.message || "Tarif royalti tidak dapat dimuat.", "error");
        }
        renderBoard(dataResult.value);
        return configResult.status === "fulfilled";
    }

    function applyPreset(presetKey) {
        state.preset = presetKey;
        const now = new Date();
        let start = new Date(now);
        if (presetKey === "7d") {
            start = new Date(now.getTime() - 6 * 86400000);
        } else if (presetKey === "30d") {
            start = new Date(now.getTime() - 29 * 86400000);
        } else if (presetKey === "90d") {
            start = new Date(now.getTime() - 89 * 86400000);
        } else if (presetKey === "year") {
            start = new Date(now.getFullYear(), 0, 1);
        }

        state.startDate = formatDateISO(start);
        state.endDate = formatDateISO(now);
        startInput.value = state.startDate;
        endInput.value = state.endDate;

        document.querySelectorAll(".ca-preset-btn").forEach(btn => {
            btn.classList.toggle("active", btn.dataset.preset === presetKey);
        });
        refreshDashboard();
    }

    comicFilterEl.addEventListener("change", () => {
        state.selectedComicId = comicFilterEl.value;
        refreshDashboard();
    });

    document.querySelectorAll(".ca-preset-btn").forEach(btn => {
        btn.addEventListener("click", () => applyPreset(btn.dataset.preset));
    });

    document.getElementById("ca-apply-range").addEventListener("click", () => {
        state.preset = "custom";
        state.startDate = startInput.value;
        state.endDate = endInput.value;
        document.querySelectorAll(".ca-preset-btn").forEach(b => b.classList.remove("active"));
        refreshDashboard();
    });

    document.getElementById("ca-refresh-btn").addEventListener("click", async () => {
        const refreshed = await refreshDashboard();
        if (refreshed) showToast("Data analisis kreator diperbarui.");
    });

    document.querySelectorAll(".ca-tab-btn").forEach(btn => {
        btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    exportBtn.addEventListener("click", e => {
        e.stopPropagation();
        exportMenu.classList.toggle("open");
    });

    document.addEventListener("click", () => exportMenu.classList.remove("open"));

    exportMenu.querySelectorAll(".ca-export-item").forEach(item => {
        item.addEventListener("click", () => {
            exportMenu.classList.remove("open");
            if (!state.latestData || state.latestData.empty || state.latestData.noComics) {
                showToast("Belum ada data analisis untuk diekspor.", "error");
                return;
            }
            if (!state.revSim) {
                showToast("Ekspor belum tersedia karena konfigurasi royalti gagal dimuat.", "error");
                return;
            }
            if (item.dataset.export === "pdf") {
                window.print();
                return;
            }
            downloadCreatorCSV(state.latestData, username, state.revSim);
            showToast("Laporan CSV kreator berhasil diunduh.");
        });
    });

    refreshDashboard();
}
