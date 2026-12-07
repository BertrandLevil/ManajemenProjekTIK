import { getApiBase, resolveAssetUrl } from "./comicData.js";

const PREMIUM_CACHE_PREFIX = "comicid_is_premium_";
let inflightAccessPromise = null;
let lastResolvedUserId = 0;
let lastResolvedPremium = null;

let cachedPublicAds = null;
let inflightAdsPromise = null;
const trackedImpressions = new Set();

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

export const DEFAULT_AD_BANNERS = [
    {
        id: 0,
        badge_text: "IKLAN COMICID PREMIUM",
        title: "Baca Tanpa Iklan & Buka Semua Chapter Eksklusif",
        description: "Aktifkan keanggotaan Premium untuk menyembunyikan seluruh banner iklan dan mengakses chapter terkunci tanpa batas.",
        cta_text: "Aktifkan Premium",
        target_url: "premium.html",
        image_url: "../assets/ads/banner-premium.svg",
        slots: ["home", "detail", "reader"],
        accent_theme: "gold",
        is_active: true,
        sort_order: 1
    },
    {
        id: 0,
        badge_text: "SPONSOR FESTIVAL KREATOR",
        title: "Dukung Karya Kreator Lokal & Jelajahi Seri Terbaru",
        description: "Temukan komik original pilihan setiap minggu di ComicID dan ikuti perkembangan chapter favoritmu.",
        cta_text: "Jelajahi Trending",
        target_url: "trending.html",
        image_url: "../assets/ads/banner-festival.svg",
        slots: ["home", "detail"],
        accent_theme: "violet",
        is_active: true,
        sort_order: 2
    }
];

function sanitizeBannerTargetUrl(raw) {
    const val = String(raw || "").trim();
    if (!val) return "premium.html";
    if (/^(javascript:|data:)/i.test(val)) return "premium.html";
    return val;
}

function resolveBannerImage(raw) {
    const str = String(raw || "").trim();
    if (!str) return "../assets/ads/banner-premium.svg";
    if (str.startsWith("../") || str.startsWith("./")) return str;
    return resolveAssetUrl(str);
}

/**
 * Read the cached viewer access state synchronously from localStorage.
 */
export function getCachedViewerAccessState() {
    const isLoggedIn = localStorage.getItem("comicid_logged_in") === "true";
    const userId = Number.parseInt(localStorage.getItem("comicid_user_id") || "0", 10) || 0;
    const role = localStorage.getItem("comicid_logged_in_role") || "";

    let isPremium = false;
    if (isLoggedIn && userId > 0) {
        if (lastResolvedUserId === userId && typeof lastResolvedPremium === "boolean") {
            isPremium = lastResolvedPremium;
        } else {
            isPremium = localStorage.getItem(`${PREMIUM_CACHE_PREFIX}${userId}`) === "true";
        }
    }

    const isAdmin = isLoggedIn && role === "Admin";
    return {
        isLoggedIn,
        userId,
        role,
        isPremium,
        isAdmin,
        hasAdFreeAccess: isLoggedIn && (isPremium || isAdmin)
    };
}

/**
 * Fetch the viewer's live premium/role state from the backend profile endpoint.
 */
export async function getViewerAccessState({ refresh = false } = {}) {
    const cached = getCachedViewerAccessState();
    if (!cached.isLoggedIn || cached.userId <= 0) {
        return cached;
    }

    if (!refresh && lastResolvedUserId === cached.userId && typeof lastResolvedPremium === "boolean") {
        return cached;
    }

    if (inflightAccessPromise) {
        return inflightAccessPromise;
    }

    const apiBase = getApiBase();
    inflightAccessPromise = fetch(`${apiBase}/api/user/profile?id=${encodeURIComponent(cached.userId)}`)
        .then(async (res) => {
            if (!res.ok) return cached;
            const json = await res.json();
            if (!json?.success || !json.data) return cached;

            const isPremium = Boolean(json.data.is_premium);
            const role = json.data.role || cached.role;
            lastResolvedUserId = cached.userId;
            lastResolvedPremium = isPremium;
            localStorage.setItem(`${PREMIUM_CACHE_PREFIX}${cached.userId}`, String(isPremium));
            if (role) {
                localStorage.setItem("comicid_logged_in_role", role);
            }

            const isAdmin = role === "Admin";
            return {
                isLoggedIn: true,
                userId: cached.userId,
                role,
                isPremium,
                isAdmin,
                hasAdFreeAccess: isPremium || isAdmin
            };
        })
        .catch(() => cached)
        .finally(() => {
            inflightAccessPromise = null;
        });

    return inflightAccessPromise;
}

export function cacheUserPremiumState(userId, isPremium) {
    const uid = Number.parseInt(userId || "0", 10);
    if (uid <= 0) return;
    const active = Boolean(isPremium);
    lastResolvedUserId = uid;
    lastResolvedPremium = active;
    localStorage.setItem(`${PREMIUM_CACHE_PREFIX}${uid}`, String(active));
}

export function canBypassPremiumLock(comic, accessState = getCachedViewerAccessState()) {
    if (!accessState?.isLoggedIn) return false;
    if (accessState.isPremium || accessState.isAdmin) return true;
    return accessState.role === "Kreator" && Number(comic?.creatorId) === Number(accessState.userId);
}

export function isChapterPremiumTier(comic, chapterNumber) {
    if (!comic?.isPremium) return false;
    const freeChapters = Math.max(0, Number.parseInt(comic.freeChapters ?? 0, 10) || 0);
    return Number(chapterNumber) > freeChapters;
}

export function isChapterLockedForViewer(comic, chapterNumber, accessState = getCachedViewerAccessState()) {
    if (!isChapterPremiumTier(comic, chapterNumber)) return false;
    return !canBypassPremiumLock(comic, accessState);
}

export function getPremiumRuleLabel(comic) {
    if (!comic?.isPremium) return "";
    const freeChapters = Math.max(0, Number.parseInt(comic.freeChapters ?? 0, 10) || 0);
    if (freeChapters <= 0) {
        return "Eksklusif Premium";
    }
    return `Gratis Ch. 1–${freeChapters} · Premium Ch. ${freeChapters + 1}+`;
}

async function fetchPublicAds({ refresh = false } = {}) {
    if (!refresh && Array.isArray(cachedPublicAds)) {
        return cachedPublicAds;
    }
    if (inflightAdsPromise) {
        return inflightAdsPromise;
    }
    const apiBase = getApiBase();
    inflightAdsPromise = fetch(`${apiBase}/api/ads`)
        .then(async (res) => {
            if (!res.ok) return null;
            const json = await res.json();
            if (!json?.success || !Array.isArray(json.data)) return null;
            cachedPublicAds = json.data;
            return cachedPublicAds;
        })
        .catch(() => null)
        .finally(() => {
            inflightAdsPromise = null;
        });

    return inflightAdsPromise;
}

function getBannersForSlot(slotName, sourceList) {
    const list = Array.isArray(sourceList) ? sourceList : DEFAULT_AD_BANNERS;
    const cleanSlot = String(slotName || "detail").toLowerCase();
    return list.filter((item) => {
        if (item.is_active === false) return false;
        const slots = Array.isArray(item.slots) ? item.slots : ["home", "detail", "reader"];
        return slots.includes(cleanSlot);
    });
}

function trackBannerEvent(bannerId, eventType) {
    const id = Number(bannerId || 0);
    if (id <= 0) return;
    if (eventType === "impression") {
        const key = `${id}`;
        if (trackedImpressions.has(key)) return;
        trackedImpressions.add(key);
    }
    const apiBase = getApiBase();
    fetch(`${apiBase}/api/ads`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, event: eventType }),
        keepalive: eventType === "click"
    }).catch(() => {});
}

/**
 * Render an ad banner card HTML for either public display or Admin live preview.
 */
export function renderAdBannerCard(banner, { slotName = "detail", isPreview = false, totalSlides = 1, activeIndex = 0 } = {}) {
    const theme = ["gold", "violet", "cyan", "rose"].includes(banner?.accent_theme)
        ? banner.accent_theme
        : "gold";
    const badge = String(banner?.badge_text || "IKLAN COMICID").replace(/\s*•\s*/g, " ").trim() || "IKLAN COMICID";
    const title = banner?.title || "Promo ComicID";
    const desc = banner?.description || "";
    const cta = banner?.cta_text || "Lihat Selengkapnya";
    const targetUrl = sanitizeBannerTargetUrl(banner?.target_url);
    const isExternal = /^https?:\/\//i.test(targetUrl);
    const imgSrc = resolveBannerImage(banner?.image_url);
    const bannerId = Number(banner?.id || 0);

    return `
        <aside class="cid-ad-banner cid-ad-theme-${escapeHTML(theme)}"
               data-ad-slot="${escapeHTML(slotName)}"
               data-ad-id="${bannerId}"
               aria-label="Banner iklan promosi">
            <img class="cid-ad-artwork" src="${escapeHTML(imgSrc)}" alt="" aria-hidden="true" loading="lazy">
            <div class="cid-ad-scrim" aria-hidden="true"></div>

            <div class="cid-ad-inner">
                <div class="cid-ad-copy">
                    <div class="cid-ad-top-row">
                        <span class="cid-ad-badge">${escapeHTML(badge)}</span>
                    </div>
                    <strong class="cid-ad-title">${escapeHTML(title)}</strong>
                    ${desc ? `<p class="cid-ad-desc">${escapeHTML(desc)}</p>` : ""}
                </div>

                <div class="cid-ad-actions">
                    <a class="cid-ad-cta"
                       href="${escapeHTML(targetUrl)}"
                       data-ad-cta="true"
                       ${isExternal ? 'target="_blank" rel="noopener noreferrer"' : ""}
                       ${isPreview ? 'onclick="return false"' : ""}>
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M3 18h18"/><path d="m5 15-2-8 5 4 4-6 4 6 5-4-2 8H5Z"/>
                        </svg>
                        <span>${escapeHTML(cta)}</span>
                    </a>

                    ${totalSlides > 1 ? `
                        <div class="cid-ad-dots" role="tablist" aria-label="Pilih banner iklan">
                            ${Array.from({ length: totalSlides }, (_, idx) => `
                                <button type="button"
                                        class="cid-ad-dot ${idx === activeIndex ? "is-active" : ""}"
                                        data-ad-slide="${idx}"
                                        aria-label="Banner ${idx + 1}"
                                        aria-selected="${idx === activeIndex ? "true" : "false"}"></button>
                            `).join("")}
                        </div>
                    ` : ""}
                </div>
            </div>
        </aside>
    `;
}

export function renderAdBanner(slotName = "detail", accessState = getCachedViewerAccessState()) {
    if (accessState?.hasAdFreeAccess) {
        return "";
    }
    const banners = getBannersForSlot(slotName, cachedPublicAds);
    if (!banners.length) return "";
    return renderAdBannerCard(banners[0], {
        slotName,
        totalSlides: banners.length,
        activeIndex: 0
    });
}

function mountAdSlot(container, slotName, banners) {
    if (!banners.length) {
        container.innerHTML = "";
        container.hidden = true;
        return;
    }

    let currentIdx = Number.parseInt(container.dataset.adActiveIndex || "0", 10) || 0;
    if (currentIdx >= banners.length) currentIdx = 0;

    const renderSlide = (idx) => {
        currentIdx = idx;
        container.dataset.adActiveIndex = String(idx);
        const banner = banners[idx];
        container.hidden = false;
        container.innerHTML = renderAdBannerCard(banner, {
            slotName,
            totalSlides: banners.length,
            activeIndex: idx
        });
        trackBannerEvent(banner.id, "impression");

        container.querySelector("[data-ad-cta]")?.addEventListener("click", () => {
            trackBannerEvent(banner.id, "click");
        });
        container.querySelectorAll("[data-ad-slide]").forEach((dotBtn) => {
            dotBtn.addEventListener("click", () => {
                const nextIdx = Number.parseInt(dotBtn.dataset.adSlide || "0", 10);
                if (Number.isFinite(nextIdx) && nextIdx !== currentIdx) {
                    renderSlide(nextIdx);
                }
            });
        });
    };

    renderSlide(currentIdx);

    if (container._adRotationTimer) {
        clearInterval(container._adRotationTimer);
        container._adRotationTimer = null;
    }
    if (banners.length > 1) {
        container._adRotationTimer = setInterval(() => {
            if (!container.isConnected || container.hidden) {
                clearInterval(container._adRotationTimer);
                container._adRotationTimer = null;
                return;
            }
            renderSlide((currentIdx + 1) % banners.length);
        }, 7000);
    }
}

export async function syncAdSlots(accessState = getCachedViewerAccessState()) {
    const containers = Array.from(document.querySelectorAll("[data-ad-slot-container]"));
    if (!containers.length) return;

    if (accessState?.hasAdFreeAccess) {
        containers.forEach((container) => {
            if (container._adRotationTimer) {
                clearInterval(container._adRotationTimer);
                container._adRotationTimer = null;
            }
            container.innerHTML = "";
            container.hidden = true;
        });
        return;
    }

    const serverAds = await fetchPublicAds();
    const sourceList = Array.isArray(serverAds) ? serverAds : DEFAULT_AD_BANNERS;

    containers.forEach((container) => {
        const slotName = container.dataset.adSlotContainer || "detail";
        const slotBanners = getBannersForSlot(slotName, sourceList);
        mountAdSlot(container, slotName, slotBanners);
    });
}

export function renderPremiumPaywall(comic, chapterNumber, accessState = getCachedViewerAccessState()) {
    const freeChapters = Math.max(0, Number.parseInt(comic?.freeChapters ?? 0, 10) || 0);
    const ruleText = freeChapters > 0
        ? `Komik ini menyediakan Chapter 1–${freeChapters} secara gratis. Chapter ${freeChapters + 1} ke atas khusus untuk anggota ComicID Premium.`
        : "Seluruh chapter pada komik ini merupakan konten eksklusif untuk anggota ComicID Premium.";

    const primaryAction = accessState?.isLoggedIn
        ? `<a class="cid-paywall-btn cid-paywall-btn--primary" href="premium.html">Upgrade ke Premium →</a>`
        : `<a class="cid-paywall-btn cid-paywall-btn--primary" href="login.html">Masuk untuk Akses Premium</a>`;

    const secondaryAction = accessState?.isLoggedIn
        ? `<a class="cid-paywall-btn cid-paywall-btn--ghost" href="comic.html?id=${encodeURIComponent(comic?.id || "")}">Kembali ke Daftar Chapter</a>`
        : `<a class="cid-paywall-btn cid-paywall-btn--ghost" href="premium.html">Lihat Paket Premium</a>`;

    return `
        <section class="cid-paywall-card" aria-label="Konten Khusus Premium">
            <div class="cid-paywall-icon" aria-hidden="true">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                </svg>
            </div>
            <p class="cid-paywall-eyebrow">KONTEN KHUSUS PREMIUM</p>
            <h2>Chapter ${escapeHTML(chapterNumber)} Terkunci</h2>
            <p class="cid-paywall-desc">${escapeHTML(ruleText)}</p>
            <div class="cid-paywall-benefits">
                <span>✓ Buka seluruh chapter terkunci</span>
                <span>✓ Pengalaman baca bebas iklan</span>
            </div>
            <div class="cid-paywall-actions">
                ${primaryAction}
                ${secondaryAction}
            </div>
        </section>
    `;
}
