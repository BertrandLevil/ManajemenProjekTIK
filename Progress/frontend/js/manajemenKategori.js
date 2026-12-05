import { header } from "./header.js";

const ICONS = {
    layers: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>`,
    tag: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path><line x1="7" y1="7" x2="7.01" y2="7"></line></svg>`,
    checkCircle: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`,
    book: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z"></path></svg>`,
    search: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>`,
    plus: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>`,
    edit: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>`,
    trash: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>`
};

const TAB_CONFIG = {
    format: {
        singular: "Jenis Komik",
        placeholder: "Contoh: Manhwa, Manga, Manhua, Webtoon",
        descPlaceholder: "Contoh: Komik asal Korea Selatan dengan format scroll vertikal.",
        addDesc: "Tambahkan jenis komik baru untuk membedakan asal/gaya komik di Beranda dan Form Kreator.",
        editDesc: "Perbarui nama, deskripsi, atau status aktif jenis komik ini.",
        activeLabel: "Aktifkan di bar Jenis Komik Beranda & Form Kreator",
        bannerHTML: `<span><strong>Jenis Komik</strong> digunakan sebagai pembeda asal/format komik seperti <strong>Manhwa</strong>, <strong>Manhua</strong>, <strong>Manga</strong>, dan <strong>Komik</strong>.</span>`
    },
    genre: {
        singular: "Genre",
        placeholder: "Contoh: Isekai, Action, Fantasy, Romance",
        descPlaceholder: "Contoh: Cerita tokoh yang berpindah atau bereinkarnasi ke dunia lain.",
        addDesc: "Tambahkan genre cerita baru agar Pembaca dan Kreator bisa mengelompokkan tema cerita.",
        editDesc: "Perbarui nama, deskripsi, atau status aktif genre ini.",
        activeLabel: "Aktifkan di daftar Genre Beranda & Form Kreator",
        bannerHTML: `<span><strong>Genre</strong> mengatur tema cerita komik seperti <strong>Action</strong>, <strong>Fantasy</strong>, <strong>Drama</strong>, dan lainnya.</span>`
    }
};

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function getApiBase() {
    if (window.location.protocol === "file:") return "http://localhost:8080";
    if (window.location.port && window.location.port !== "8080") return "http://localhost:8080";
    return "";
}

function showToast(message, type = "success") {
    const existing = document.querySelector(".km-toast");
    if (existing) existing.remove();

    const toast = document.createElement("div");
    toast.className = `km-toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateY(10px)";
        setTimeout(() => toast.remove(), 260);
    }, 3200);
}

export function frontManajemenKategori() {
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
                        Halaman Manajemen Kategori hanya dapat diakses oleh Admin.
                    </p>
                    <a href="home.html" class="profile-back">
                        Kembali ke Beranda
                    </a>
                </section>
            </main>
        `;
        return;
    }

    const apiBase = getApiBase();

    let allCategories = [];
    let activeTab = "format"; // "format" | "genre"
    let statusFilter = "all"; // "all" | "active" | "inactive"
    let searchQuery = "";
    let isLoading = false;

    app.innerHTML = `
        ${header()}
        <main class="km-page">
            <section class="km-container">
                <div class="km-header-top">
                    <div class="km-title-group">
                        <h1 class="km-title">Manajemen Kategori</h1>
                        <p class="km-subtitle">
                            Kelola Jenis Komik (Manhwa, Manhua, Manga) dan Genre cerita secara terpisah agar konsisten di Beranda dan Form Kreator.
                        </p>
                    </div>

                    <div class="km-header-actions">
                        <button type="button" id="km-add-btn" class="km-btn km-btn-primary">
                            ${ICONS.plus}
                            <span id="km-add-btn-label">Tambah Jenis Komik</span>
                        </button>
                    </div>
                </div>

                <div class="km-stats-grid">
                    <div class="km-stat-card">
                        <div class="km-stat-icon is-format">${ICONS.layers}</div>
                        <div>
                            <div class="km-stat-label">Jenis Komik</div>
                            <div class="km-stat-value" id="km-stat-format">0</div>
                        </div>
                    </div>
                    <div class="km-stat-card">
                        <div class="km-stat-icon is-genre">${ICONS.tag}</div>
                        <div>
                            <div class="km-stat-label">Genre Cerita</div>
                            <div class="km-stat-value" id="km-stat-genre">0</div>
                        </div>
                    </div>
                    <div class="km-stat-card">
                        <div class="km-stat-icon is-active">${ICONS.checkCircle}</div>
                        <div>
                            <div class="km-stat-label">Kategori Aktif</div>
                            <div class="km-stat-value" id="km-stat-active">0</div>
                        </div>
                    </div>
                    <div class="km-stat-card">
                        <div class="km-stat-icon is-comics">${ICONS.book}</div>
                        <div>
                            <div class="km-stat-label">Total Relasi Komik</div>
                            <div class="km-stat-value" id="km-stat-usage">0</div>
                        </div>
                    </div>
                </div>

                <div class="km-tabs-bar">
                    <div class="km-tabs" role="tablist" aria-label="Pengelompokan kategori">
                        <button type="button" class="km-tab active" data-tab="format" role="tab" aria-selected="true">
                            Jenis Komik <span class="km-tab-count" id="km-tab-count-format">0</span>
                        </button>
                        <button type="button" class="km-tab" data-tab="genre" role="tab" aria-selected="false">
                            Genre <span class="km-tab-count" id="km-tab-count-genre">0</span>
                        </button>
                    </div>
                </div>

                <div class="km-toolbar">
                    <div class="km-toolbar-left">
                        <div class="km-search-wrap">
                            <span class="km-search-icon">${ICONS.search}</span>
                            <input
                                type="search"
                                id="km-search-input"
                                class="km-search-input"
                                placeholder="Cari nama atau deskripsi..."
                                autocomplete="off"
                            >
                        </div>

                        <select id="km-status-filter" class="km-select" aria-label="Filter status">
                            <option value="all">Semua Status</option>
                            <option value="active">Aktif Saja</option>
                            <option value="inactive">Nonaktif Saja</option>
                        </select>
                    </div>
                </div>

                <div id="km-context-banner" class="km-context-banner"></div>
                <p id="km-alert" class="km-alert" role="alert" hidden></p>

                <div id="km-table-wrap"></div>
            </section>
        </main>
    `;

    const statFormat = document.getElementById("km-stat-format");
    const statGenre = document.getElementById("km-stat-genre");
    const statActive = document.getElementById("km-stat-active");
    const statUsage = document.getElementById("km-stat-usage");
    const tabCountFormat = document.getElementById("km-tab-count-format");
    const tabCountGenre = document.getElementById("km-tab-count-genre");
    const contextBanner = document.getElementById("km-context-banner");
    const alertBox = document.getElementById("km-alert");
    const tableWrap = document.getElementById("km-table-wrap");
    const searchInput = document.getElementById("km-search-input");
    const statusSelect = document.getElementById("km-status-filter");
    const addBtn = document.getElementById("km-add-btn");
    const addBtnLabel = document.getElementById("km-add-btn-label");
    const tabButtons = document.querySelectorAll(".km-tab");

    function showAlert(text, isError = false) {
        alertBox.textContent = text;
        alertBox.classList.toggle("is-error", isError);
        alertBox.hidden = false;
    }

    function hideAlert() {
        alertBox.textContent = "";
        alertBox.classList.remove("is-error");
        alertBox.hidden = true;
    }

    function updateStats() {
        const formatCount = allCategories.filter(c => c.type === "format").length;
        const genreCount = allCategories.filter(c => c.type === "genre").length;
        const activeCount = allCategories.filter(c => c.is_active).length;
        const usageSum = allCategories.reduce((acc, c) => acc + (Number(c.comic_count) || 0), 0);

        statFormat.textContent = formatCount;
        statGenre.textContent = genreCount;
        statActive.textContent = activeCount;
        statUsage.textContent = usageSum;

        tabCountFormat.textContent = formatCount;
        tabCountGenre.textContent = genreCount;
    }

    function updateTabContext() {
        const cfg = TAB_CONFIG[activeTab];
        contextBanner.innerHTML = cfg.bannerHTML;
        addBtnLabel.textContent = `Tambah ${cfg.singular}`;
        searchInput.placeholder = `Cari nama atau deskripsi ${cfg.singular.toLowerCase()}...`;
    }

    function getFilteredCategories() {
        const q = searchQuery.trim().toLowerCase();
        return allCategories.filter(cat => {
            if (cat.type !== activeTab) return false;
            if (statusFilter === "active" && !cat.is_active) return false;
            if (statusFilter === "inactive" && cat.is_active) return false;
            if (q) {
                const hay = `${cat.name} ${cat.description || ""}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }

    function renderTable() {
        updateStats();
        updateTabContext();
        const cfg = TAB_CONFIG[activeTab];

        if (isLoading) {
            tableWrap.innerHTML = `
                <div class="km-empty">
                    <h3>Memuat daftar ${escapeHTML(cfg.singular.toLowerCase())}...</h3>
                    <p>Menghubungkan ke database ComicID.</p>
                </div>
            `;
            return;
        }

        const rows = getFilteredCategories();
        if (rows.length === 0) {
            tableWrap.innerHTML = `
                <div class="km-empty">
                    <h3>Tidak ada ${escapeHTML(cfg.singular.toLowerCase())} ditemukan</h3>
                    <p>${searchQuery ? "Coba kata kunci pencarian lain atau reset filter." : `Belum ada data pada tab ${cfg.singular}.`}</p>
                    <button type="button" class="km-btn km-btn-primary" id="km-empty-add">
                        ${ICONS.plus}
                        <span>Tambah ${escapeHTML(cfg.singular)}</span>
                    </button>
                </div>
            `;
            document.getElementById("km-empty-add")?.addEventListener("click", () => {
                openCategoryModal(null);
            });
            return;
        }

        tableWrap.innerHTML = `
            <div class="km-table-container">
                <table class="km-table">
                    <thead>
                        <tr>
                            <th>Nama ${escapeHTML(cfg.singular)}</th>
                            <th>Deskripsi</th>
                            <th>Jumlah Komik</th>
                            <th>Status</th>
                            <th>Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows.map(cat => {
                            const desc = cat.description ? escapeHTML(cat.description) : '<span class="muted">-</span>';
                            const count = Number(cat.comic_count) || 0;

                            return `
                                <tr data-id="${cat.id}">
                                    <td>
                                        <div class="km-name-cell">
                                            <span>${escapeHTML(cat.name)}</span>
                                        </div>
                                    </td>
                                    <td>
                                        <div class="km-desc-text">${desc}</div>
                                    </td>
                                    <td>
                                        <span class="km-count-pill" title="${count} komik memakai ${cfg.singular.toLowerCase()} ini">${count}</span>
                                    </td>
                                    <td>
                                        <button
                                            type="button"
                                            class="km-status-btn ${cat.is_active ? "is-active" : "is-inactive"}"
                                            data-action="toggle-status"
                                            data-id="${cat.id}"
                                            title="Klik untuk ${cat.is_active ? "menonaktifkan" : "mengaktifkan"}"
                                        >
                                            ${cat.is_active ? "Aktif" : "Nonaktif"}
                                        </button>
                                    </td>
                                    <td>
                                        <div class="km-row-actions">
                                            <button
                                                type="button"
                                                class="km-btn km-btn-sm"
                                                data-action="edit"
                                                data-id="${cat.id}"
                                                title="Edit ${escapeHTML(cfg.singular.toLowerCase())}"
                                            >
                                                ${ICONS.edit}
                                                <span>Edit</span>
                                            </button>
                                            <button
                                                type="button"
                                                class="km-btn km-btn-danger km-btn-sm"
                                                data-action="delete"
                                                data-id="${cat.id}"
                                                title="Hapus ${escapeHTML(cfg.singular.toLowerCase())}"
                                            >
                                                ${ICONS.trash}
                                                <span>Hapus</span>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            `;
                        }).join("")}
                    </tbody>
                </table>
            </div>
        `;

        tableWrap.querySelectorAll("[data-action='edit']").forEach(btn => {
            btn.addEventListener("click", () => {
                const id = Number(btn.dataset.id);
                const target = allCategories.find(c => Number(c.id) === id);
                if (target) openCategoryModal(target);
            });
        });

        tableWrap.querySelectorAll("[data-action='delete']").forEach(btn => {
            btn.addEventListener("click", () => {
                const id = Number(btn.dataset.id);
                const target = allCategories.find(c => Number(c.id) === id);
                if (target) openDeleteModal(target);
            });
        });

        tableWrap.querySelectorAll("[data-action='toggle-status']").forEach(btn => {
            btn.addEventListener("click", async () => {
                const id = Number(btn.dataset.id);
                const target = allCategories.find(c => Number(c.id) === id);
                if (!target) return;

                btn.disabled = true;
                try {
                    const res = await fetch(`${apiBase}/api/categories/detail?id=${id}`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            id: target.id,
                            name: target.name,
                            type: target.type,
                            description: target.description || "",
                            is_active: !target.is_active
                        })
                    });
                    const data = await res.json();
                    if (!res.ok || !data.success) {
                        throw new Error(data.message || "Gagal memperbarui status.");
                    }
                    showAlert(data.message || "Perubahan berhasil disimpan.");
                    showToast(`"${target.name}" ${!target.is_active ? "diaktifkan" : "dinonaktifkan"}.`);
                    await loadCategories();
                } catch (error) {
                    showAlert(error.message || "Gagal mengubah status.", true);
                    showToast(error.message || "Gagal mengubah status.", "error");
                    btn.disabled = false;
                }
            });
        });
    }

    async function loadCategories() {
        isLoading = true;
        renderTable();

        try {
            const res = await fetch(`${apiBase}/api/categories`);
            const data = await res.json();
            if (!res.ok || !data.success) {
                throw new Error(data.message || "Gagal memuat daftar kategori.");
            }
            allCategories = Array.isArray(data.data)
                ? data.data.map(item => ({
                    id: Number(item.id),
                    name: String(item.name || ""),
                    type: item.type === "format" ? "format" : "genre",
                    description: String(item.description || ""),
                    is_active: item.is_active !== false,
                    comic_count: Number(item.comic_count) || 0
                }))
                : [];
        } catch (error) {
            console.error("Gagal memuat kategori:", error);
            showAlert(error.message || "Gagal terhubung ke server backend ComicID.", true);
        } finally {
            isLoading = false;
            renderTable();
        }
    }

    function openCategoryModal(existing = null) {
        const isEdit = Boolean(existing);
        const itemType = isEdit ? existing.type : activeTab;
        const cfg = TAB_CONFIG[itemType];

        const overlay = document.createElement("div");
        overlay.className = "km-modal-overlay";
        overlay.innerHTML = `
            <div class="km-modal" role="dialog" aria-modal="true" aria-labelledby="km-modal-title">
                <h2 id="km-modal-title">${isEdit ? `Edit ${escapeHTML(cfg.singular)}` : `Tambah ${escapeHTML(cfg.singular)}`}</h2>
                <p class="km-modal-desc">${escapeHTML(isEdit ? cfg.editDesc : cfg.addDesc)}</p>

                <form id="km-category-form" novalidate>
                    <div class="km-form-group">
                        <label for="km-form-name">Nama ${escapeHTML(cfg.singular)}</label>
                        <input
                            type="text"
                            id="km-form-name"
                            class="km-input"
                            maxlength="80"
                            value="${isEdit ? escapeHTML(existing.name) : ""}"
                            placeholder="${escapeHTML(cfg.placeholder)}"
                            required
                        >
                        <small class="km-form-hint">Maksimal 80 karakter dan tidak boleh duplikat.</small>
                    </div>

                    <div class="km-form-group">
                        <label for="km-form-desc">Deskripsi Singkat</label>
                        <textarea
                            id="km-form-desc"
                            class="km-textarea"
                            rows="3"
                            maxlength="255"
                            placeholder="${escapeHTML(cfg.descPlaceholder)}"
                        >${isEdit ? escapeHTML(existing.description || "") : ""}</textarea>
                    </div>

                    <div class="km-form-group">
                        <label class="km-checkbox-row">
                            <input type="checkbox" id="km-form-active" ${!isEdit || existing.is_active ? "checked" : ""}>
                            <span>${escapeHTML(cfg.activeLabel)}</span>
                        </label>
                    </div>

                    <p id="km-modal-error" class="km-modal-error" hidden></p>

                    <div class="km-modal-actions">
                        <button type="button" id="km-modal-cancel" class="km-btn">Batal</button>
                        <button type="submit" id="km-modal-save" class="km-btn km-btn-primary">Simpan Perubahan</button>
                    </div>
                </form>
            </div>
        `;

        document.body.appendChild(overlay);

        const form = document.getElementById("km-category-form");
        const nameInput = document.getElementById("km-form-name");
        const descInput = document.getElementById("km-form-desc");
        const activeCheckbox = document.getElementById("km-form-active");
        const modalError = document.getElementById("km-modal-error");
        const saveBtn = document.getElementById("km-modal-save");
        const cancelBtn = document.getElementById("km-modal-cancel");

        nameInput.focus();

        function closeModal() {
            overlay.remove();
        }

        function showModalError(msg) {
            modalError.textContent = msg;
            modalError.hidden = false;
        }

        cancelBtn.addEventListener("click", closeModal);
        overlay.addEventListener("click", event => {
            if (event.target === overlay) closeModal();
        });

        form.addEventListener("submit", async event => {
            event.preventDefault();
            modalError.hidden = true;

            const name = nameInput.value.trim();
            const description = descInput.value.trim();
            const is_active = Boolean(activeCheckbox.checked);

            if (!name) {
                showModalError(`Nama ${cfg.singular.toLowerCase()} tidak boleh kosong.`);
                nameInput.focus();
                return;
            }

            if (isEdit) {
                const unchanged =
                    name === existing.name &&
                    description === (existing.description || "") &&
                    is_active === existing.is_active;
                if (unchanged) {
                    showModalError("Tidak ada perubahan untuk disimpan.");
                    return;
                }
            }

            saveBtn.disabled = true;
            saveBtn.textContent = "Menyimpan...";

            try {
                const url = isEdit
                    ? `${apiBase}/api/categories/detail?id=${existing.id}`
                    : `${apiBase}/api/categories`;
                const method = isEdit ? "PUT" : "POST";
                const payload = isEdit
                    ? { id: existing.id, name, type: itemType, description, is_active }
                    : { name, type: itemType, description, is_active };

                const res = await fetch(url, {
                    method,
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload)
                });
                const data = await res.json();

                if (!res.ok || !data.success) {
                    throw new Error(data.message || "Gagal menyimpan perubahan.");
                }

                closeModal();
                showAlert(data.message || "Perubahan berhasil disimpan.");
                showToast(data.message || "Perubahan berhasil disimpan.");
                await loadCategories();
            } catch (error) {
                showModalError(error.message || "Terjadi kesalahan saat menyimpan.");
                saveBtn.disabled = false;
                saveBtn.textContent = "Simpan Perubahan";
            }
        });
    }

    function openDeleteModal(target) {
        const count = Number(target.comic_count) || 0;
        const cfg = TAB_CONFIG[target.type === "format" ? "format" : "genre"];
        const overlay = document.createElement("div");
        overlay.className = "km-modal-overlay";
        overlay.innerHTML = `
            <div class="km-modal" role="dialog" aria-modal="true" aria-labelledby="km-del-title">
                <h2 id="km-del-title">Hapus ${escapeHTML(cfg.singular)}</h2>
                <p class="km-modal-desc">
                    Anda yakin ingin menghapus ${escapeHTML(cfg.singular.toLowerCase())} <strong>${escapeHTML(target.name)}</strong>?
                </p>

                ${count > 0 ? `
                    <p class="km-modal-error" style="margin-top:0;">
                        Data ini masih dipakai oleh <strong>${count} komik</strong>. Menurut pengamanan sistem, item yang sedang dipakai tidak dapat dihapus sebelum komik dipindahkan atau dinonaktifkan.
                    </p>
                ` : ""}

                <p id="km-del-error" class="km-modal-error" hidden></p>

                <div class="km-modal-actions">
                    <button type="button" id="km-del-cancel" class="km-btn">Batal</button>
                    ${count > 0 ? `
                        <button type="button" id="km-del-deactivate" class="km-btn km-btn-primary">Nonaktifkan Saja</button>
                    ` : `
                        <button type="button" id="km-del-confirm" class="km-btn km-btn-danger">Hapus ${escapeHTML(cfg.singular)}</button>
                    `}
                </div>
            </div>
        `;

        document.body.appendChild(overlay);

        const cancelBtn = document.getElementById("km-del-cancel");
        const confirmBtn = document.getElementById("km-del-confirm");
        const deactivateBtn = document.getElementById("km-del-deactivate");
        const delError = document.getElementById("km-del-error");

        function closeModal() {
            overlay.remove();
        }

        cancelBtn.addEventListener("click", closeModal);
        overlay.addEventListener("click", event => {
            if (event.target === overlay) closeModal();
        });

        if (deactivateBtn) {
            deactivateBtn.addEventListener("click", async () => {
                deactivateBtn.disabled = true;
                try {
                    const res = await fetch(`${apiBase}/api/categories/detail?id=${target.id}`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            id: target.id,
                            name: target.name,
                            type: target.type,
                            description: target.description || "",
                            is_active: false
                        })
                    });
                    const data = await res.json();
                    if (!res.ok || !data.success) {
                        throw new Error(data.message || "Gagal menonaktifkan data.");
                    }
                    closeModal();
                    showAlert(`${cfg.singular} "${target.name}" berhasil dinonaktifkan.`);
                    showToast(`${cfg.singular} "${target.name}" dinonaktifkan.`);
                    await loadCategories();
                } catch (error) {
                    delError.textContent = error.message;
                    delError.hidden = false;
                    deactivateBtn.disabled = false;
                }
            });
        }

        if (confirmBtn) {
            confirmBtn.addEventListener("click", async () => {
                confirmBtn.disabled = true;
                confirmBtn.textContent = "Menghapus...";
                try {
                    const res = await fetch(`${apiBase}/api/categories/detail?id=${target.id}`, {
                        method: "DELETE"
                    });
                    const data = await res.json();
                    if (!res.ok || !data.success) {
                        throw new Error(data.message || "Gagal menghapus data.");
                    }
                    closeModal();
                    showAlert(data.message || `${cfg.singular} berhasil dihapus.`);
                    showToast(`${cfg.singular} berhasil dihapus.`);
                    await loadCategories();
                } catch (error) {
                    delError.textContent = error.message;
                    delError.hidden = false;
                    confirmBtn.disabled = false;
                    confirmBtn.textContent = `Hapus ${cfg.singular}`;
                }
            });
        }
    }

    tabButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            activeTab = btn.dataset.tab;
            tabButtons.forEach(tb => {
                const isMatch = tb === btn;
                tb.classList.toggle("active", isMatch);
                tb.setAttribute("aria-selected", String(isMatch));
            });
            hideAlert();
            renderTable();
        });
    });

    searchInput.addEventListener("input", () => {
        searchQuery = searchInput.value;
        renderTable();
    });

    statusSelect.addEventListener("change", () => {
        statusFilter = statusSelect.value;
        renderTable();
    });

    addBtn.addEventListener("click", () => {
        hideAlert();
        openCategoryModal(null);
    });

    loadCategories();
}
