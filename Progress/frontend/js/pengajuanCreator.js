import { header } from "./header.js";

const REQUEST_KEY = "comicid_creator_requests";

const ICONS = {
    inbox: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"></polyline><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"></path></svg>`,
    clock: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>`,
    check: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`,
    xCircle: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`,
    search: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>`,
    refresh: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>`,
    shield: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>`,
    user: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`,
    checkSm: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`,
    xSm: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`
};

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function getApiBase() {
    if (window.location.protocol === "file:") return "http://localhost:8080";
    if (window.location.port && window.location.port !== "8080") return "http://localhost:8080";
    return "";
}

function formatDateLabel(iso) {
    if (!iso) return "Tanggal tidak tercatat";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "Tanggal tidak tercatat";
    return date.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function showToast(message, type = "success") {
    const existing = document.querySelector(".cr-toast");
    if (existing) existing.remove();

    const toast = document.createElement("div");
    toast.className = `cr-toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateY(10px)";
        setTimeout(() => toast.remove(), 260);
    }, 3200);
}

function getRequests() {
    try {
        const data = JSON.parse(localStorage.getItem(REQUEST_KEY) || "[]");
        return Array.isArray(data) ? data : [];
    } catch {
        return [];
    }
}

export function frontPengajuanCreator() {
    const app = document.getElementById("app");
    if (!app) return;

    const isLoggedIn = localStorage.getItem("comicid_logged_in") === "true";
    const role = localStorage.getItem("comicid_logged_in_role");

    if (!isLoggedIn || role !== "Admin") {
        app.innerHTML = `
            ${header()}
            <main class="profile-page">
                <section class="profile-card">
                    <h1>Akses Ditolak</h1>
                    <p class="auth-description">
                        Halaman Pengajuan Kreator hanya dapat diakses oleh Admin.
                    </p>
                    <a href="home.html" class="profile-back">
                        Kembali ke Beranda
                    </a>
                </section>
            </main>
        `;
        return;
    }

    const state = {
        search: "",
        statusFilter: "all"
    };

    app.innerHTML = `
        ${header()}
        <main class="cr-page">
            <section class="cr-container">
                <div class="cr-header-top">
                    <div class="cr-title-group">
                        <p class="cr-eyebrow">ADMIN PANEL</p>
                        <h1 class="cr-title">Pengajuan Kreator</h1>
                        <p class="cr-subtitle">
                            Periksa, setujui, atau tolak permohonan pengguna yang ingin menjadi Kreator ComicID.
                        </p>
                    </div>
                    <div class="cr-header-actions">
                        <span class="cr-role-pill">
                            ${ICONS.shield} Admin
                        </span>
                        <a href="profile.html" class="cr-profile-btn" title="Profil Admin">
                            ${ICONS.user}
                        </a>
                    </div>
                </div>

                <div class="cr-stats-grid" id="cr-stats-grid"></div>

                <div class="cr-toolbar">
                    <div class="cr-toolbar-left">
                        <div class="cr-search-wrap">
                            <span class="cr-search-icon">${ICONS.search}</span>
                            <input
                                type="text"
                                id="cr-search-input"
                                class="cr-search-input"
                                placeholder="Cari nama, email, atau alasan..."
                            >
                        </div>

                        <div class="cr-filter-tabs" role="group" aria-label="Filter status pengajuan">
                            <button type="button" class="cr-filter-tab active" data-status="all">Semua</button>
                            <button type="button" class="cr-filter-tab" data-status="Pending">Pending</button>
                            <button type="button" class="cr-filter-tab" data-status="Approved">Approved</button>
                            <button type="button" class="cr-filter-tab" data-status="Rejected">Rejected</button>
                        </div>
                    </div>

                    <button type="button" class="cr-btn" id="cr-refresh-btn" title="Muat ulang daftar pengajuan">
                        ${ICONS.refresh} Refresh
                    </button>
                </div>

                <div class="cr-board" id="cr-board"></div>
            </section>
            <div id="cr-modal-root"></div>
        </main>
    `;

    const statsGrid = document.getElementById("cr-stats-grid");
    const boardEl = document.getElementById("cr-board");
    const modalRoot = document.getElementById("cr-modal-root");
    const searchInput = document.getElementById("cr-search-input");

    function renderStats(requests) {
        const total = requests.length;
        const pending = requests.filter(r => r.status === "Pending").length;
        const approved = requests.filter(r => r.status === "Approved").length;
        const rejected = requests.filter(r => r.status === "Rejected").length;

        statsGrid.innerHTML = `
            <article class="cr-stat-card">
                <div class="cr-stat-icon">${ICONS.inbox}</div>
                <div>
                    <div class="cr-stat-label">Total Pengajuan</div>
                    <div class="cr-stat-value">${total}</div>
                </div>
            </article>
            <article class="cr-stat-card">
                <div class="cr-stat-icon is-pending">${ICONS.clock}</div>
                <div>
                    <div class="cr-stat-label">Menunggu Persetujuan</div>
                    <div class="cr-stat-value">${pending}</div>
                </div>
            </article>
            <article class="cr-stat-card">
                <div class="cr-stat-icon is-approved">${ICONS.check}</div>
                <div>
                    <div class="cr-stat-label">Disetujui</div>
                    <div class="cr-stat-value">${approved}</div>
                </div>
            </article>
            <article class="cr-stat-card">
                <div class="cr-stat-icon is-rejected">${ICONS.xCircle}</div>
                <div>
                    <div class="cr-stat-label">Ditolak</div>
                    <div class="cr-stat-value">${rejected}</div>
                </div>
            </article>
        `;
    }

    function openConfirmModal({ title, message, confirmLabel, confirmClass, onConfirm }) {
        modalRoot.innerHTML = `
            <div class="cr-modal-overlay" id="cr-modal-overlay">
                <div class="cr-modal" role="dialog" aria-modal="true">
                    <h2>${escapeHTML(title)}</h2>
                    <p>${escapeHTML(message)}</p>
                    <div class="cr-modal-actions">
                        <button type="button" class="cr-btn" id="cr-modal-cancel">Batal</button>
                        <button type="button" class="cr-btn ${confirmClass}" id="cr-modal-confirm">
                            ${escapeHTML(confirmLabel)}
                        </button>
                    </div>
                </div>
            </div>
        `;

        const close = () => { modalRoot.innerHTML = ""; };
        document.getElementById("cr-modal-cancel").addEventListener("click", close);
        document.getElementById("cr-modal-overlay").addEventListener("click", e => {
            if (e.target.id === "cr-modal-overlay") close();
        });
        document.getElementById("cr-modal-confirm").addEventListener("click", () => {
            close();
            onConfirm();
        });
    }

    async function loadRequestsFromServer() {
        try {
            const res = await fetch(`${getApiBase()}/api/creator-requests`);
            const data = await res.json();
            if (res.ok && data && data.success && Array.isArray(data.data)) {
                localStorage.setItem(REQUEST_KEY, JSON.stringify(data.data));
            }
        } catch (err) {
            console.warn("Gagal mengambil daftar pengajuan kreator dari server:", err);
        }
        render();
    }

    async function updateRequestStatus(requestId, nextStatus) {
        const requests = getRequests();
        const target = requests.find(item => String(item.id) === String(requestId));
        if (!target || target.status !== "Pending") return;

        try {
            const res = await fetch(`${getApiBase()}/api/creator-requests`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    id: Number(requestId),
                    status: nextStatus
                })
            });
            const result = await res.json();
            if (!res.ok || !result.success) {
                showToast(result.message || "Gagal memperbarui status pengajuan di server.", "error");
                return;
            }
        } catch (err) {
            console.warn("Sync update pengajuan kreator gagal:", err);
        }

        target.status = nextStatus;

        try {
            if (nextStatus === "Approved") {
                localStorage.setItem(`comicid_role_${target.email}`, "Kreator");
            }

            localStorage.setItem(REQUEST_KEY, JSON.stringify(requests));
            showToast(
                nextStatus === "Approved"
                    ? `Pengajuan ${target.username} disetujui menjadi Kreator.`
                    : `Pengajuan ${target.username} telah ditolak.`
            );
            render();
        } catch {
            showToast("Gagal menyimpan perubahan ke penyimpanan browser.", "error");
        }
    }

    function render() {
        const requests = getRequests().slice().sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
        renderStats(requests);

        const keyword = state.search.trim().toLowerCase();
        const filtered = requests.filter(req => {
            const matchesStatus = state.statusFilter === "all" || req.status === state.statusFilter;
            const matchesSearch = !keyword || [req.username, req.email, req.reason, req.experience]
                .some(field => String(field || "").toLowerCase().includes(keyword));
            return matchesStatus && matchesSearch;
        });

        if (filtered.length === 0) {
            const isFiltered = requests.length > 0;
            boardEl.innerHTML = `
                <div class="cr-empty-state">
                    <div class="cr-empty-icon">${ICONS.inbox}</div>
                    <h3>${isFiltered ? "Tidak ada pengajuan yang cocok" : "Belum ada pengajuan Kreator"}</h3>
                    <p>
                        ${isFiltered
                            ? "Coba ubah kata kunci pencarian atau pilih tab status lain."
                            : "Permohonan pembaca untuk bergabung sebagai Kreator akan muncul di sini untuk ditinjau Admin."}
                    </p>
                    ${isFiltered
                        ? `<button type="button" class="cr-btn cr-btn-primary" id="cr-reset-filter">Reset Filter</button>`
                        : ""}
                </div>
            `;
            document.getElementById("cr-reset-filter")?.addEventListener("click", () => {
                state.search = "";
                state.statusFilter = "all";
                searchInput.value = "";
                document.querySelectorAll(".cr-filter-tab").forEach(tab => {
                    tab.classList.toggle("active", tab.dataset.status === "all");
                });
                render();
            });
            return;
        }

        boardEl.innerHTML = `
            <div class="cr-cards-grid">
                ${filtered.map(request => {
                    const initial = String(request.username || "K").trim().charAt(0).toUpperCase() || "K";
                    const statusClass = request.status === "Approved"
                        ? "is-approved"
                        : (request.status === "Rejected" ? "is-rejected" : "is-pending");

                    return `
                        <article class="cr-card">
                            <div class="cr-card-head">
                                <div class="cr-applicant">
                                    <div class="cr-avatar">${escapeHTML(initial)}</div>
                                    <div>
                                        <h3 class="cr-applicant-name">${escapeHTML(request.username)}</h3>
                                        <div class="cr-applicant-meta">${escapeHTML(request.email)}</div>
                                    </div>
                                </div>
                                <span class="cr-status-badge ${statusClass}">${escapeHTML(request.status)}</span>
                            </div>

                            <div class="cr-card-body">
                                <div class="cr-field-box">
                                    <div class="cr-field-label">Alasan Pengajuan</div>
                                    <p class="cr-field-text">${escapeHTML(request.reason)}</p>
                                </div>
                                <div class="cr-field-box">
                                    <div class="cr-field-label">Pengalaman</div>
                                    <p class="cr-field-text">${escapeHTML(request.experience || "Tidak diisi")}</p>
                                </div>
                            </div>

                            <div class="cr-card-foot">
                                <span class="cr-card-date">Diajukan: ${escapeHTML(formatDateLabel(request.createdAt))}</span>
                                ${request.status === "Pending" ? `
                                    <div class="cr-card-actions">
                                        <button
                                            type="button"
                                            class="cr-btn cr-btn-reject"
                                            data-action="reject"
                                            data-id="${escapeHTML(request.id)}"
                                        >
                                            ${ICONS.xSm} Tolak
                                        </button>
                                        <button
                                            type="button"
                                            class="cr-btn cr-btn-approve"
                                            data-action="approve"
                                            data-id="${escapeHTML(request.id)}"
                                        >
                                            ${ICONS.checkSm} Setujui
                                        </button>
                                    </div>
                                ` : ""}
                            </div>
                        </article>
                    `;
                }).join("")}
            </div>
        `;

        boardEl.querySelectorAll("[data-action]").forEach(btn => {
            btn.addEventListener("click", () => {
                const reqId = btn.dataset.id;
                const action = btn.dataset.action;
                const target = getRequests().find(item => String(item.id) === String(reqId));
                if (!target) return;

                if (action === "approve") {
                    openConfirmModal({
                        title: "Setujui Pengajuan Kreator",
                        message: `Akun "${target.username}" (${target.email}) akan dinaikkan perannya menjadi Kreator dan dapat mengunggah komik.`,
                        confirmLabel: "Ya, Setujui",
                        confirmClass: "cr-btn-approve",
                        onConfirm: () => updateRequestStatus(reqId, "Approved")
                    });
                } else {
                    openConfirmModal({
                        title: "Tolak Pengajuan Kreator",
                        message: `Pengajuan dari "${target.username}" (${target.email}) akan ditandai sebagai ditolak.`,
                        confirmLabel: "Ya, Tolak",
                        confirmClass: "cr-btn-reject",
                        onConfirm: () => updateRequestStatus(reqId, "Rejected")
                    });
                }
            });
        });
    }

    searchInput.addEventListener("input", () => {
        state.search = searchInput.value;
        render();
    });

    document.querySelectorAll(".cr-filter-tab").forEach(tab => {
        tab.addEventListener("click", () => {
            state.statusFilter = tab.dataset.status;
            document.querySelectorAll(".cr-filter-tab").forEach(t => {
                t.classList.toggle("active", t === tab);
            });
            render();
        });
    });

    document.getElementById("cr-refresh-btn").addEventListener("click", async () => {
        await loadRequestsFromServer();
        showToast("Daftar pengajuan diperbarui.");
    });

    loadRequestsFromServer();
}
