import { comics as defaultComics } from "./data.js";

const CREATOR_COMICS_KEY = "comicid_creator_comics";
const HIDDEN_COMICS_KEY = "comicid_hidden_comic_ids";

export function getApiBase() {
    if (window.location.protocol === "file:") return "http://localhost:8080";
    if (window.location.port && window.location.port !== "8080") return "http://localhost:8080";
    return "";
}

export function resolveAssetUrl(path) {
    const raw = String(path || "").trim();
    if (!raw) return "";
    if (/^(https?:|data:|blob:)/i.test(raw)) return raw;
    if (raw.startsWith("/storage/")) return `${getApiBase()}${raw}`;
    return raw;
}

export function normalizeVerificationStatus(raw) {
    const val = String(raw || "Approved").toLowerCase().trim();
    if (val === "pending") return "Pending";
    if (val === "rejected") return "Rejected";
    return "Approved";
}

function parseStudioField(raw) {
    if (Array.isArray(raw)) return raw.filter(Boolean);
    const str = String(raw || "").trim();
    if (!str || str === "-") return ["-"];
    try {
        const parsed = JSON.parse(str);
        if (Array.isArray(parsed) && parsed.length) return parsed.filter(Boolean);
    } catch {
        // plain string fallback
    }
    return str.split(",").map(s => s.trim()).filter(Boolean);
}

export function mapApiComicToLocal(item, fallback = {}) {
    const cId = Number(item.id || item.id_komik);
    const genres = Array.isArray(item.genre) && item.genre.length
        ? item.genre
        : (Array.isArray(item.categories) && item.categories.length
            ? item.categories
            : (Array.isArray(fallback.genre) ? fallback.genre : []));

    const cover = resolveAssetUrl(item.cover) || fallback.cover || "";
    const verifStatus = normalizeVerificationStatus(item.verification_status);

    return {
        ...fallback,
        id: cId,
        creatorId: Number(item.creator_id || item.id_kreator || fallback.creatorId || 0),
        creatorName: item.creator_name || item.nama_kreator || fallback.creatorName || "",
        title: item.title || item.nama_komik || fallback.title || "",
        author: item.author || item.creator_name || fallback.author || "Kreator",
        studio: parseStudioField(item.studio ?? item.nama_studio ?? fallback.studio),
        category: item.category || fallback.category || item.categories?.[0] || "Komik",
        genre: genres,
        description: item.description || item.deskripsi || fallback.description || "",
        chapter: Number(item.total_chapters ?? fallback.chapter ?? 0),
        rating: Number(item.rating ?? item.rating_rata_rata ?? fallback.rating ?? 0),
        color: item.color || fallback.color || "purple",
        status: item.status || fallback.status || "On-going",
        isActive: typeof item.is_active === "boolean" ? item.is_active : (fallback.isActive !== false),
        isTrending: typeof item.is_trending === "boolean" ? item.is_trending : Boolean(fallback.isTrending),
        isPopular: typeof item.is_popular === "boolean" ? item.is_popular : Boolean(fallback.isPopular),
        isPremium: typeof item.is_premium === "boolean" ? item.is_premium : Boolean(fallback.isPremium),
        freeChapters: Math.max(0, Number(item.free_chapters ?? fallback.freeChapters ?? 0) || 0),
        cover,
        verificationStatus: verifStatus,
        verificationNote: item.verification_note || "",
        verifiedByName: item.verified_by_name || "",
        verifiedAt: item.verified_at || ""
    };
}

export function getAllComics(options = {}) {
    const includeUnverified = Boolean(options.includeUnverified);
    let savedComics = [];
    let hiddenIds = [];

    try {
        savedComics = JSON.parse(localStorage.getItem(CREATOR_COMICS_KEY) || "[]");
        if (!Array.isArray(savedComics)) savedComics = [];
    } catch (error) {
        console.error("Gagal membaca komik kreator:", error);
    }

    try {
        hiddenIds = JSON.parse(localStorage.getItem(HIDDEN_COMICS_KEY) || "[]");
        if (!Array.isArray(hiddenIds)) hiddenIds = [];
    } catch {
        hiddenIds = [];
    }

    const hiddenSet = new Set(hiddenIds.map(id => Number(id)));
    const savedMap = new Map(savedComics.map(comic => [Number(comic.id), comic]));

    const allComics = defaultComics.map(comic => {
        const merged = savedMap.get(Number(comic.id)) || { ...comic };
        if (!merged.verificationStatus) {
            merged.verificationStatus = hiddenSet.has(Number(comic.id)) ? "Pending" : "Approved";
        }
        return merged;
    });

    savedComics.forEach(savedComic => {
        const alreadyExists = allComics.some(
            comic => Number(comic.id) === Number(savedComic.id)
        );
        if (!alreadyExists) {
            allComics.push(savedComic);
        }
    });

    if (includeUnverified) return allComics;

    return allComics.filter(comic => {
        const id = Number(comic.id);
        if (hiddenSet.has(id)) return false;
        return normalizeVerificationStatus(comic.verificationStatus) === "Approved";
    });
}

let activeSyncPromise = null;

export function syncComicsFromServer() {
    if (typeof window === "undefined" || typeof fetch !== "function") {
        return Promise.resolve(false);
    }
    if (activeSyncPromise) return activeSyncPromise;

    const apiBase = getApiBase();
    activeSyncPromise = fetch(`${apiBase}/api/comics`)
        .then(res => res.json())
        .then(res => {
            if (!res || !res.success || !Array.isArray(res.data)) {
                return false;
            }

            const defaultMap = new Map(defaultComics.map(c => [Number(c.id), c]));
            const nextSaved = [];
            const nextHidden = [];

            res.data.forEach(item => {
                const cId = Number(item.id || item.id_komik);
                const fallback = defaultMap.get(cId) || {};
                const mapped = mapApiComicToLocal(item, fallback);

                if (mapped.verificationStatus === "Approved") {
                    nextSaved.push(mapped);
                } else if (defaultMap.has(cId)) {
                    nextHidden.push(cId);
                }
            });

            const prevSavedRaw = localStorage.getItem(CREATOR_COMICS_KEY) || "[]";
            const prevHiddenRaw = localStorage.getItem(HIDDEN_COMICS_KEY) || "[]";
            const nextSavedRaw = JSON.stringify(nextSaved);
            const nextHiddenRaw = JSON.stringify(nextHidden);

            const changed = prevSavedRaw !== nextSavedRaw || prevHiddenRaw !== nextHiddenRaw;
            localStorage.setItem(CREATOR_COMICS_KEY, nextSavedRaw);
            localStorage.setItem(HIDDEN_COMICS_KEY, nextHiddenRaw);
            return changed;
        })
        .catch(err => {
            console.warn("[ComicData Sync] Backend offline:", err);
            return false;
        })
        .finally(() => {
            activeSyncPromise = null;
        });

    return activeSyncPromise;
}

if (typeof window !== "undefined" && typeof fetch === "function") {
    syncComicsFromServer();
}
