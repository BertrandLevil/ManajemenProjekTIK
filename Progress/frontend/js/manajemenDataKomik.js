import { updateThemeButton } from "./theme.js";

export function frontManajemenDataKomik() {
    const app = document.getElementById("app");

    if (!app) return;

    const isLoggedIn =
        localStorage.getItem("comicid_logged_in") === "true";

    const role = localStorage.getItem("comicid_logged_in_role");

    if (!isLoggedIn || role !== "Kreator") {
        app.innerHTML = `
            <main class="management-page">
                <section class="management-access-denied">
                    <h1>Akses Ditolak</h1>
                    <p>Halaman ini hanya dapat diakses oleh kreator.</p>
                    <a href="home.html">Kembali ke Beranda</a>
                </section>
            </main>
        `;
        return;
    }

    const creatorId = Number(
        localStorage.getItem("comicid_user_id")
    );

    if (!Number.isFinite(creatorId) || creatorId <= 0) {
        app.innerHTML = `
            <main class="management-page">
                <section class="management-access-denied">
                    <h1>ID Kreator Tidak Ditemukan</h1>
                    <p>Silakan login kembali.</p>
                    <a href="login.html">Login</a>
                </section>
            </main>
        `;
        return;
    }

    let allComics = [];
    let myComics = [];
    let allChapters = [];

    async function loadChapters(comicId) {
        const response = await fetch(
            `/api/chapters?comic_id=${encodeURIComponent(comicId)}`
        );
    
        const result = await response.json();
    
        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Gagal mengambil data chapter."
            );
        }
    
        if (!Array.isArray(result.data)) {
            throw new Error("Format data chapter tidak valid.");
        }
    
        allChapters = result.data.map(chapter => ({
            id: Number(chapter.id),
            comicId: Number(chapter.comic_id),
            number: Number(chapter.chapter_number),
            releaseDate: chapter.release_date,
            comicName: chapter.comic_name
        }));
    
        return allChapters;
    }
    
    async function loadChapterPages(chapterId) {
        const response = await fetch(
            `/api/chapter-pages?chapter_id=${encodeURIComponent(chapterId)}`
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Gagal mengambil halaman chapter."
            );
        }

        if (!Array.isArray(result.data)) {
            throw new Error("Format data halaman tidak valid.");
        }

        return result.data.map(page => ({
            id: Number(page.id),
            chapterId: Number(page.chapter_id),
            number: Number(page.page_number),
            filePath: page.file_path
        }));
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    async function deleteComic(comicId) {
        comicId = Number(comicId);
    
        const comic = myComics.find(
            item =>
                Number(item.id) === comicId &&
                Number(item.creatorId) === Number(creatorId)
        );
    
        if (!comic) {
            alert("Komik tidak ditemukan atau bukan milikmu.");
            return;
        }
    
        const confirmed = confirm(
            `Apakah kamu yakin ingin menghapus komik "${comic.title}"?\n\n` +
            "Semua chapter dan halaman chapter komik ini juga akan dihapus."
        );
    
        if (!confirmed) return;
    
        try {
            const checkResponse = await fetch("/api/comics");
        
            if (!checkResponse.ok) {
                throw new Error("Gagal memeriksa data komik di backend.");
            }
        
            const apiData = await checkResponse.json();
        
            if (!apiData.success || !Array.isArray(apiData.data)) {
                throw new Error("Data komik dari backend tidak valid.");
            }
        
            const existsInBackend = apiData.data.some(apiComic => {
                const backendComicId = Number(
                    apiComic.id_komik || apiComic.id
                );
            
                const backendCreatorId = Number(
                    apiComic.id_kreator || apiComic.creator_id
                );
            
                return (
                    backendComicId === comicId &&
                    backendCreatorId === Number(creatorId)
                );
            });
        
            if (!existsInBackend) {
                throw new Error("Komik tidak ditemukan di database.");
            }
        
            const response = await fetch(
                `/api/comics/detail?id=${encodeURIComponent(comicId)}`,
                {
                    method: "DELETE"
                }
            );
        
            const apiResult = await response.json();
        
            if (!response.ok || !apiResult.success) {
                throw new Error(
                    apiResult.message || "Gagal menghapus komik dari database."
                );
            }
        
            myComics = myComics.filter(
                item => Number(item.id) !== comicId
            );
        
            allComics = allComics.filter(
                item => Number(item.id) !== comicId
            );
        
            allChapters = allChapters.filter(
                chapter => Number(chapter.comicId) !== comicId
            );
        
            filterComics();
        
            alert(`Komik "${comic.title}" berhasil dihapus.`);
        
        } catch (error) {
            console.error("Gagal menghapus komik:", error);
        
            alert(
                "Penghapusan komik gagal.\n\n" + error.message
            );
        }
    }

    app.innerHTML = `
        <main class="management-page">
            <button
                type="button"
                class="theme-toggle"
                id="theme-toggle"
                aria-label="Ganti tema"
                title="Ganti tema"
            >
                <span class="theme-icon"></span>
            </button>
            <section class="management-header">
                <div>
                    <p class="management-eyebrow">AREA KREATOR</p>
                    <h1>Manajemen Data Komik</h1>
                    <p>
                        Kelola komik dan chapter yang kamu publikasikan
                        di ComicID.
                    </p>
                </div>

                <div class="management-header-actions">
                
                    <a
                        href="home.html"
                        class="management-back-button"
                    >
                        ← Kembali ke Home
                    </a>

                    <a
                        href="analisisKreator.html"
                        class="management-back-button"
                    >
                        Analisis Kreator
                    </a>
                
                    <button
                        type="button"
                        class="management-add-button"
                        id="add-comic-button"
                    >
                        <span>+</span>
                        Tambah Komik
                    </button>
                
                </div>
            </section>

            <section class="management-statistics">
                <div class="management-stat-card">
                    <span>Total Komik</span>
                    <strong id="total-comics">${myComics.length}</strong>
                </div>
                <div class="management-stat-card">
                    <span>Total Chapter Terbit</span>
                    <strong id="total-chapters-stat">0</strong>
                </div>
                <div class="management-stat-card">
                    <span>Rata-rata Rating</span>
                    <strong id="avg-rating-stat">0.00</strong>
                </div>
            </section>

            <section class="management-content">

                <div class="management-content-header">
                    <div>
                        <h2>Komik Saya</h2>
                        <p>Daftar komik yang kamu miliki.</p>
                    </div>

                    <span
                        class="management-comic-count"
                        id="comic-count"
                    >
                        ${myComics.length} Komik
                    </span>
                </div>

                <div class="management-toolbar">
                    <input
                        type="search"
                        id="comic-search"
                        placeholder="Cari judul komik..."
                        aria-label="Cari komik"
                    >

                    <select
                        id="comic-status-filter"
                        aria-label="Filter status komik"
                    >
                        <option value="all">Semua Status</option>
                        <option value="new">New</option>
                        <option value="on-going">On-going</option>
                        <option value="end">End</option>
                        <option value="hiatus">Hiatus</option>
                    </select>
                </div>

                <div
                    class="management-comic-grid"
                    id="management-comic-grid"
                ></div>

            </section>

            <!-- Modal Form Komik -->
            <div
                class="comic-form-overlay"
                id="comic-form-overlay"
                hidden
            >
                <section
                    class="comic-form-modal"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="comic-form-title"
                >
                    <div class="comic-form-header">
                        <div>
                            <p class="management-eyebrow">AREA KREATOR</p>
                            <h2 id="comic-form-title">Tambah Komik</h2>
                        </div>

                        <button
                            type="button"
                            id="close-comic-form"
                            class="comic-form-close"
                            aria-label="Tutup form"
                        >
                            &times;
                        </button>
                    </div>

                    <form id="comic-form">

                        <div class="comic-form-body">

                            <div class="comic-form-group">
                                <label for="comic-title">
                                    Judul Komik
                                </label>
                                <input
                                    type="text"
                                    id="comic-title"
                                    name="title"
                                    placeholder="Masukkan judul komik"
                                    required
                                >
                            </div>

                            <div class="comic-form-row">
                                <div class="comic-form-group">
                                    <label for="comic-author">
                                        Penulis
                                    </label>
                                    <input
                                        type="text"
                                        id="comic-author"
                                        name="author"
                                        placeholder="Nama penulis"
                                        required
                                    >
                                </div>

                                <div class="comic-form-group">
                                    <label for="comic-studio">
                                        Studio
                                    </label>
                                    <input
                                        type="text"
                                        id="comic-studio"
                                        name="studio"
                                        placeholder="Pisahkan dengan koma"
                                        required
                                    >
                                </div>
                            </div>

                            <div class="comic-form-row">
                                <div class="comic-form-group">
                                    <label for="comic-category">
                                        Kategori
                                    </label>
                                    <input
                                        type="text"
                                        id="comic-category"
                                        name="category"
                                        placeholder="Contoh: Comic"
                                        required
                                    >
                                </div>

                                <div class="comic-form-group">
                                    <label for="comic-status">
                                        Status
                                    </label>
                                    <select
                                        id="comic-status"
                                        name="status"
                                        required
                                    >
                                        <option value="New">New</option>
                                        <option value="On-going">On-going</option>
                                        <option value="End">End</option>
                                        <option value="Hiatus">Hiatus</option>
                                    </select>
                                </div>
                            </div>

                            <div class="comic-form-group">
                                <label for="comic-genre">
                                    Genre
                                </label>
                                <input
                                    type="text"
                                    id="comic-genre"
                                    name="genre"
                                    placeholder="Action, Adventure, Fantasy"
                                    required
                                >
                                <small>Pisahkan setiap genre dengan koma.</small>
                            </div>

                            <div class="comic-form-group">
                                <label for="comic-description">
                                    Deskripsi
                                </label>
                                <textarea
                                    id="comic-description"
                                    name="description"
                                    rows="5"
                                    placeholder="Tuliskan deskripsi komik..."
                                    required
                                ></textarea>
                            </div>

                            <div class="comic-form-row">
                                <div class="comic-form-group">
                                    <label for="comic-color">
                                        Warna Identitas
                                    </label>
                                    <input
                                        type="color"
                                        id="comic-color"
                                        name="color"
                                        value="#8b5cf6"
                                    >
                                </div>

                                <div class="comic-form-group">
                                    <label for="comic-cover">
                                        Cover Komik
                                    </label>
                                    <input
                                        type="file"
                                        id="comic-cover"
                                        name="cover"
                                        accept="image/png,image/jpeg,image/webp,image/avif"
                                    >
                                </div>
                            </div>

                            <div class="comic-cover-preview">
                                <img
                                    id="comic-cover-preview"
                                    alt="Preview cover komik"
                                    hidden
                                >
                                <p id="comic-cover-placeholder">
                                    Preview cover akan ditampilkan di sini.
                                </p>
                            </div>

                        </div>

                        <div class="comic-form-footer">
                            <button
                                type="button"
                                id="cancel-comic-form"
                                class="comic-cancel-button"
                            >
                                Batal
                            </button>

                            <button
                                type="submit"
                                class="management-add-button"
                            >
                                Simpan Komik
                            </button>
                        </div>

                    </form>
                </section>
            </div>

            <div
                class="chapter-manager-overlay"
                id="chapter-manager-overlay"
                hidden
            >
                <section class="chapter-manager-modal">

                    <div class="chapter-manager-header">
                        <div>
                            <p class="management-eyebrow">AREA KREATOR</p>
                            <h2 id="chapter-manager-title">Manajemen Chapter</h2>
                        </div>

                        <button
                            type="button"
                            id="close-chapter-manager"
                            class="comic-form-close"
                        >
                            &times;
                        </button>
                    </div>

                    <div class="chapter-manager-body">

                        <section class="chapter-list-section">
                            <h3>Daftar Chapter</h3>
                            <div id="chapter-list"></div>
                        </section>

                        <div class="chapter-form-divider"></div>

                        <form id="chapter-form">

                            <h3 id="chapter-form-title">Tambah Chapter</h3>

                            <div class="comic-form-group">
                                <label for="chapter-number">Nomor Chapter</label>
                                <input
                                    type="text"
                                    id="chapter-number"
                                    readonly
                                    value="Chapter 1"
                                >
                            </div>

                            <div class="comic-form-group">
                                <label for="chapter-pages">
                                    Halaman Komik
                                </label>

                                <input
                                    type="file"
                                    id="chapter-pages"
                                    accept="image/png,image/jpeg,image/webp,image/avif"
                                    multiple
                                    required
                                >

                                <small>
                                    Pilih beberapa gambar sekaligus.
                                    Urutan awal mengikuti urutan file yang dipilih.
                                </small>
                            </div>

                            <div id="existing-chapter-pages"></div>

                            <input
                                type="file"
                                id="replace-chapter-page-input"
                                accept="image/png,image/jpeg,image/webp,image/avif"
                                hidden
                            >

                            <div id="chapter-page-preview"></div>

                            <div class="comic-form-footer">
                                <button
                                    type="button"
                                    id="cancel-chapter-form"
                                    class="comic-cancel-button"
                                >
                                    Batal
                                </button>

                                <button
                                    type="submit"
                                    class="management-add-button"
                                >
                                    Simpan Chapter
                                </button>
                            </div>

                        </form>

                    </div>
                </section>
            </div>

        </main>
    `;

    updateThemeButton();
    const comicGrid = document.getElementById(
        "management-comic-grid"
    );

    const searchInput = document.getElementById("comic-search");
    const statusFilter = document.getElementById("comic-status-filter");

    const formOverlay = document.getElementById("comic-form-overlay");
    const comicForm = document.getElementById("comic-form");

    const coverInput = document.getElementById("comic-cover");
    const coverPreview = document.getElementById("comic-cover-preview");
    const coverPlaceholder = document.getElementById("comic-cover-placeholder");
    const chapterOverlay = document.getElementById("chapter-manager-overlay");
    const chapterList = document.getElementById("chapter-list");
    const chapterForm = document.getElementById("chapter-form");
    const chapterNumberInput = document.getElementById("chapter-number");
    const chapterPagesInput = document.getElementById("chapter-pages");
    const chapterPagePreview = document.getElementById("chapter-page-preview");
    const replaceChapterPageInput = document.getElementById("replace-chapter-page-input");

    let selectedComicId = null;
    let pendingPages = [];
    let pendingUploadChapterId = null;
    let editingComicId = null;
    let selectedCover = "";
    let editingChapterId = null;
    let existingPages = [];
    let removedPageIds = [];
    let replacedPages = new Map();
    let selectedPageToReplace = null;
    
    function parseList(value) {
        return String(value || "")
            .split(",")
            .map(item => item.trim())
            .filter(item => item !== "");
    }

    function parseStoredList(value) {
        if (Array.isArray(value)) {
            return value;
        }

        if (typeof value !== "string" || !value.trim()) {
            return [];
        }

        try {
            const parsed = JSON.parse(value);

            if (Array.isArray(parsed)) {
                return parsed;
            }

            return [String(parsed)];
        } catch {
            return parseList(value);
        }
    }

    function renderComics(comicList) {
        document.getElementById("total-comics").textContent =
            myComics.length;

        const totalChaptersStatEl = document.getElementById("total-chapters-stat");
        if (totalChaptersStatEl) {
            const totalCh = myComics.reduce((sum, c) => sum + (Number(c.chapter) || 0), 0);
            totalChaptersStatEl.textContent = totalCh.toLocaleString("id-ID");
        }

        const avgRatingStatEl = document.getElementById("avg-rating-stat");
        if (avgRatingStatEl) {
            const rated = myComics.map(c => Number(c.rating) || 0).filter(r => r > 0);
            const avg = rated.length ? (rated.reduce((a, b) => a + b, 0) / rated.length) : 0;
            avgRatingStatEl.textContent = avg.toFixed(2);
        }

        document.getElementById("comic-count").textContent =
            `${comicList.length} Komik`;

        if (comicList.length === 0) {
            comicGrid.innerHTML = `
                <div class="management-empty">
                    <div class="management-empty-icon">📚</div>
                    <h3>Belum ada komik</h3>
                    <p>
                        Komik yang kamu buat akan ditampilkan
                        di halaman ini.
                    </p>
                </div>
            `;
            return;
        }

        comicGrid.innerHTML = comicList.map(comic => {
            const genres = Array.isArray(comic.genre)
                ? comic.genre.join(", ")
                : comic.genre || "-";

            return `
                <article class="management-comic-card">

                    <div class="management-comic-cover">
                        <img
                            src="${escapeHTML(comic.cover)}"
                            alt="Cover ${escapeHTML(comic.title)}"
                            onerror="this.style.display='none'"
                        >
                    </div>

                    <div class="management-comic-info">

                        <div class="management-comic-heading">
                            <span class="management-category">
                                ${escapeHTML(comic.category)}
                            </span>

                            <span class="management-status">
                                ${escapeHTML(comic.status)}
                            </span>
                        </div>

                        <h3>${escapeHTML(comic.title)}</h3>

                        <p class="management-comic-author">
                            ${escapeHTML(comic.author)}
                        </p>

                        <p class="management-comic-genre">
                            ${escapeHTML(genres)}
                        </p>

                        <div class="management-comic-meta">
                            <span>
                                ${Number(comic.chapter) || 0} Chapter
                            </span>

                            <span>
                                Rating ${escapeHTML(comic.rating ?? 0)}
                            </span>
                        </div>

                        <div class="management-comic-actions">
                            <button
                                type="button"
                                class="management-edit-button"
                                data-action="edit"
                                data-comic-id="${escapeHTML(comic.id)}"
                            >
                                Edit Komik
                            </button>

                            <button
                                type="button"
                                class="management-chapter-button"
                                data-action="chapter"
                                data-comic-id="${escapeHTML(comic.id)}"
                            >
                                Kelola Chapter
                            </button>

                            <button
                                type="button"
                                class="management-delete-button"
                                data-action="delete"
                                data-comic-id="${escapeHTML(comic.id)}"
                            >
                                Hapus Komik
                            </button>

                            <a
                                class="management-chapter-button"
                                href="analisisKreator.html?comic_id=${encodeURIComponent(comic.id)}"
                                style="text-align:center; text-decoration:none;"
                            >
                                Analisis Komik
                            </a>
                        </div>

                    </div>
                </article>
            `;
        }).join("");
    }

    function filterComics() {
        const keyword = searchInput.value.toLowerCase().trim();
        const selectedStatus = statusFilter.value;

        const filteredComics = myComics.filter(comic => {
            const title = String(comic.title || "").toLowerCase();

            const status = String(comic.status || "")
                .toLowerCase()
                .replaceAll(" ", "-");

            const matchesSearch = title.includes(keyword);

            const matchesStatus =
                selectedStatus === "all" ||
                status === selectedStatus;

            return matchesSearch && matchesStatus;
        });

        renderComics(filteredComics);
    }

    function openAddForm() {
        editingComicId = null;
        selectedCover = "";

        comicForm.reset();

        document.getElementById("comic-form-title").textContent =
            "Tambah Komik";

        document.getElementById("comic-color").value = "#8b5cf6";

        coverPreview.src = "";
        coverPreview.hidden = true;
        coverPlaceholder.hidden = false;

        formOverlay.hidden = false;
    }

    function openEditForm(comicId) {
        const comic = myComics.find(
            item => Number(item.id) === Number(comicId)
        );

        if (!comic) return;

        editingComicId = Number(comic.id);
        selectedCover = comic.cover || "";

        document.getElementById("comic-form-title").textContent =
            "Edit Komik";

        document.getElementById("comic-title").value =
            comic.title || "";

        document.getElementById("comic-author").value =
            comic.author || "";

        document.getElementById("comic-studio").value =
            Array.isArray(comic.studio)
                ? comic.studio.join(", ")
                : comic.studio || "";

        document.getElementById("comic-category").value =
            comic.category || "";

        document.getElementById("comic-status").value =
            comic.status || "New";

        document.getElementById("comic-genre").value =
            Array.isArray(comic.genre)
                ? comic.genre.join(", ")
                : comic.genre || "";

        document.getElementById("comic-description").value =
            comic.description || "";

        document.getElementById("comic-color").value =
            comic.color || "#8b5cf6";

        if (selectedCover) {
            coverPreview.src = selectedCover;
            coverPreview.hidden = false;
            coverPlaceholder.hidden = true;
        } else {
            coverPreview.hidden = true;
            coverPlaceholder.hidden = false;
        }

        coverInput.value = "";
        formOverlay.hidden = false;
    }

    function closeForm() {
        formOverlay.hidden = true;
        comicForm.reset();

        editingComicId = null;
        selectedCover = "";

        coverPreview.src = "";
        coverPreview.hidden = true;
        coverPlaceholder.hidden = false;
    }

    function fileToDataURL(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(reader.error);

            reader.readAsDataURL(file);
        });
    }

    async function openChapterManager(comicId) {
        const comic = myComics.find(
            item => Number(item.id) === Number(comicId)
        );

        if (!comic) return;

        selectedComicId = Number(comic.id);

        document.getElementById("chapter-manager-title").textContent =
            `Chapter - ${comic.title}`;

        chapterOverlay.hidden = false;

        resetChapterForm();

        await loadChapters(selectedComicId);

        renderChapterList();
        resetChapterForm();
    }
    
    function renderChapterList() {
        const chapters = allChapters
            .filter(chapter =>
                Number(chapter.comicId) === selectedComicId
            )
            .sort((a, b) => a.number - b.number);

        if (chapters.length === 0) {
            chapterList.innerHTML = `
                <div class="chapter-empty">
                    <p>Belum ada chapter.</p>
                </div>
            `;
            return;
        }

        chapterList.innerHTML = chapters.map(chapter => {
            const releaseDate = chapter.releaseDate
                ? new Date(chapter.releaseDate).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                })
                : "-";

            return `
                <article class="chapter-list-item">
                    <div>
                        <strong>
                            Chapter ${escapeHTML(chapter.number)}
                        </strong>
                        <span>Rilis: ${escapeHTML(releaseDate)}</span>
                    </div>

                    <button type="button"
                            class="management-edit-button"
                            data-action="edit-chapter"
                            data-chapter-id="${chapter.id}">
                        Edit
                    </button>

                    <button
                        type="button"
                        class="management-delete-button"
                        data-action="delete-chapter"
                        data-chapter-id="${chapter.id}"
                    >
                        Hapus
                    </button>
                </article>
            `;
        }).join("");
    }

    async function deleteChapter(chapterId) {
        const chapter = allChapters.find(item =>
            Number(item.id) === Number(chapterId) &&
            Number(item.comicId) === Number(selectedComicId)
        );

        if (!chapter) {
            alert("Chapter tidak ditemukan.");
            return;
        }

        const comic = myComics.find(item =>
            Number(item.id) === Number(selectedComicId)
        );

        if (!comic) {
            alert("Komik tidak ditemukan atau bukan milikmu.");
            return;
        }

        const confirmed = confirm(
            `Apakah kamu yakin ingin menghapus Chapter ${chapter.number} dari komik "${comic.title}"?`
        );

        if (!confirmed) return;

        try {
            const response = await fetch(
                `/api/chapters/detail?id=${encodeURIComponent(chapterId)}`,
                {
                    method: "DELETE"
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Gagal menghapus chapter."
                );
            }

            await loadChapters(selectedComicId);

            const totalChapters = allChapters.filter(item =>
                Number(item.comicId) === Number(selectedComicId)
            ).length;

            myComics.forEach(item => {
                if (Number(item.id) === Number(selectedComicId)) {
                    item.totalChapters = totalChapters;
                }
            });

            allComics.forEach(item => {
                if (Number(item.id) === Number(selectedComicId)) {
                    item.totalChapters = totalChapters;
                }
            });

            renderChapterList();
            renderComics(myComics);

            alert(result.message || "Chapter berhasil dihapus.");

        } catch (error) {
            console.error("Gagal menghapus chapter:", error);
            alert(error.message || "Terjadi kesalahan saat menghapus chapter.");
        }
    }
    
    async function editChapter(chapterId) {
        const chapter = allChapters.find(
            item => Number(item.id) === Number(chapterId)
        );

        if (!chapter) {
            alert("Chapter tidak ditemukan.");
            return;
        }

        try {
            resetChapterForm();

            editingChapterId = Number(chapterId);

            existingPages = await loadChapterPages(chapterId);

            removedPageIds = [];
            replacedPages = new Map();

            document.getElementById("chapter-form-title").textContent =
                `Edit Chapter ${chapter.number}`;

            chapterNumberInput.value = `Chapter ${chapter.number}`;

            renderExistingPages();

            chapterForm.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        } catch (error) {
            console.error("Gagal membuka edit chapter:", error);
            alert(error.message || "Gagal membuka edit chapter.");
        }
    }
    
    chapterList.addEventListener("click", async (event) => {
        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const chapterId = Number(button.dataset.chapterId);

        if (button.dataset.action === "delete-chapter") {
            await deleteChapter(chapterId);
        }

        if (button.dataset.action === "edit-chapter") {
            await editChapter(chapterId);
        }
    });

    
    function resetChapterForm() {
        chapterForm.reset();

        pendingUploadChapterId = null;
        editingChapterId = null;

        pendingPages.forEach(page => {
            URL.revokeObjectURL(page.previewUrl);
        });

        pendingPages = [];

        replacedPages.forEach(page => {
            URL.revokeObjectURL(page.previewUrl);
        });

        replacedPages.clear();
        selectedPageToReplace = null;
        replaceChapterPageInput.value = "";

        existingPages = [];
        removedPageIds = [];

        chapterPagesInput.value = "";
        chapterPagePreview.innerHTML = "";

        const existingPageContainer = document.getElementById(
            "existing-chapter-pages"
        );

        if (existingPageContainer) {
            existingPageContainer.innerHTML = "";
        }

        document.getElementById("chapter-form-title").textContent =
            "Tambah Chapter";

        const existingChapters = allChapters.filter(chapter =>
            Number(chapter.comicId) === selectedComicId
        );

        const highestChapterNumber = existingChapters.reduce(
            (highest, chapter) =>
                Math.max(highest, Number(chapter.number) || 0),
            0
        );

        chapterNumberInput.value = `Chapter ${highestChapterNumber + 1}`;
    }

    function closeChapterManager() {
        chapterOverlay.hidden = true;
        selectedComicId = null;
        resetChapterForm();
    }

    function renderPagePreview() {
        if (pendingPages.length === 0) {
            chapterPagePreview.innerHTML = "";
            return;
        }

        chapterPagePreview.innerHTML = pendingPages.map((page, index) => `
            <div class="chapter-page-item">

                <img
                    src="${page.previewUrl}"
                    alt="Halaman ${index + 1}"
                >

                <div class="chapter-page-info">
                    <strong>Halaman ${index + 1}</strong>
                    <span>${escapeHTML(page.name)}</span>
                </div>

                <div class="chapter-page-actions">
                    <button
                        type="button"
                        data-page-action="up"
                        data-index="${index}"
                        ${index === 0 ? "disabled" : ""}
                    >
                        ↑
                    </button>

                    <button
                        type="button"
                        data-page-action="down"
                        data-index="${index}"
                        ${index === pendingPages.length - 1 ? "disabled" : ""}
                    >
                        ↓
                    </button>

                    <button
                        type="button"
                        data-page-action="remove"
                        data-index="${index}"
                    >
                        Hapus
                    </button>
                </div>

            </div>
        `).join("");
    }

    function renderExistingPages() {
        const existingPageContainer = document.getElementById(
            "existing-chapter-pages"
        );

        if (!existingPageContainer) return;

        const visiblePages = existingPages.filter(page =>
            !removedPageIds.includes(Number(page.id))
        );

        if (visiblePages.length === 0) {
            existingPageContainer.innerHTML = `
                <p class="chapter-empty">
                    Belum ada halaman tersimpan.
                </p>
            `;
            return;
        }

        existingPageContainer.innerHTML = visiblePages.map(page => {
            const replacement = replacedPages.get(Number(page.id));

            const imageSource = replacement
                ? replacement.previewUrl
                : `/storage/${page.filePath.replace(/^\/?storage\//, "")}`;

            return `
                <div class="chapter-page-item">
                    <img
                        src="${escapeHTML(imageSource)}"
                        alt="Halaman ${page.number}"
                    >

                    <div class="chapter-page-info">
                        <strong>Halaman ${page.number}</strong>
                        <span>
                            ${replacement ? "Gambar pengganti dipilih" : "Tersimpan"}
                        </span>
                    </div>

                    <div class="chapter-page-actions">
                        <button
                            type="button"
                            data-existing-action="replace"
                            data-page-id="${page.id}"
                        >
                            Ganti
                        </button>

                        <button
                            type="button"
                            data-existing-action="remove"
                            data-page-id="${page.id}"
                        >
                            Hapus
                        </button>
                    </div>
                </div>
            `;
        }).join("");
    }

    const existingPageContainer = document.getElementById("existing-chapter-pages");

    existingPageContainer.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-existing-action]");

        if (!button) return;

        const pageId = Number(button.dataset.pageId);
        const action = button.dataset.existingAction;

        if (action === "replace") {
            selectedPageToReplace = pageId;
            replaceChapterPageInput.click();
        }

        if (action === "remove") {
            const replacement = replacedPages.get(pageId);

            if (replacement) {
                URL.revokeObjectURL(replacement.previewUrl);
                replacedPages.delete(pageId);
            }

            if (!removedPageIds.includes(pageId)) {
                removedPageIds.push(pageId);
            }

            renderExistingPages();
        }
    });

    replaceChapterPageInput.addEventListener("change", () => {
        const file = replaceChapterPageInput.files[0];

        if (!file || selectedPageToReplace === null) return;

        const allowedTypes = [
            "image/png",
            "image/jpeg",
            "image/webp",
            "image/avif"
        ];

        if (!allowedTypes.includes(file.type)) {
            alert("Format gambar harus PNG, JPEG, WEBP, atau AVIF.");
            replaceChapterPageInput.value = "";
            selectedPageToReplace = null;
            return;
        }

        const oldReplacement = replacedPages.get(selectedPageToReplace);

        if (oldReplacement) {
            URL.revokeObjectURL(oldReplacement.previewUrl);
        }

        replacedPages.set(selectedPageToReplace, {
            file,
            previewUrl: URL.createObjectURL(file)
        });

        removedPageIds = removedPageIds.filter(
            id => id !== selectedPageToReplace
        );

        renderExistingPages();

        replaceChapterPageInput.value = "";
        selectedPageToReplace = null;
    });

    chapterPagePreview.addEventListener("click", event => {
        console.log("Preview diklik:", event.target);

        const button = event.target.closest("[data-page-action]");

        if (!button) {
            console.log("Tombol aksi tidak ditemukan.");
            return;
        }

        const action = button.getAttribute("data-page-action");
        const index = Number(button.getAttribute("data-index"));

        console.log("Aksi:", action, "Index:", index);
        console.log("Jumlah gambar:", pendingPages.length);

        if (
            !Number.isInteger(index) ||
            index < 0 ||
            index >= pendingPages.length
        ) {
            console.error("Index gambar tidak valid.");
            return;
        }

        if (action === "up") {
            if (index === 0) return;

            [pendingPages[index - 1], pendingPages[index]] =
                [pendingPages[index], pendingPages[index - 1]];
        } 

        else if (action === "down") {
            if (index >= pendingPages.length - 1) return;

            [pendingPages[index], pendingPages[index + 1]] =
                [pendingPages[index + 1], pendingPages[index]];
        } 

        else if (action === "remove") {
            URL.revokeObjectURL(pendingPages[index].previewUrl);
            pendingPages.splice(index, 1);
        } 

        else {
            console.error("Aksi tidak dikenal:", action);
            return;
        }

        renderPagePreview();

        console.log("Urutan gambar setelah perubahan:", pendingPages);
    });

    chapterPagesInput.addEventListener("change", () => {
        const files = Array.from(chapterPagesInput.files);

        if (files.length === 0) return;

        const invalidFile = files.find(
            file => !file.type.startsWith("image/")
        );

        if (invalidFile) {
            alert("Semua file harus berupa gambar.");
            chapterPagesInput.value = "";
            return;
        }

        pendingPages.forEach(page => {
            URL.revokeObjectURL(page.previewUrl);
        });

        pendingPages = files.map(file => ({
            name: file.name,
            file: file,
            previewUrl: URL.createObjectURL(file)
        }));

        renderPagePreview();
    });
    
    chapterForm.addEventListener("submit", async event => {
        event.preventDefault();
    
        if (selectedComicId === null) return;
    
        if (pendingPages.length === 0) {
            alert("Pilih minimal satu gambar halaman.");
            return;
        }
    
        if (pendingPages.length > 100) {
            alert("Maksimal 100 gambar dalam satu chapter.");
            return;
        }
    
        try {
            if (pendingUploadChapterId === null) {
                const existingChapters = allChapters.filter(chapter =>
                    Number(chapter.comicId) === Number(selectedComicId)
                );
            
                const highestChapterNumber = existingChapters.reduce(
                    (highest, chapter) =>
                        Math.max(highest, Number(chapter.number) || 0),
                    0
                );
            
                const chapterNumber = highestChapterNumber + 1;
            
                const now = new Date();
            
                const releaseDate = [
                    now.getFullYear(),
                    String(now.getMonth() + 1).padStart(2, "0"),
                    String(now.getDate()).padStart(2, "0")
                ].join("-");
            
                const response = await fetch("/api/chapters", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        comic_id: Number(selectedComicId),
                        chapter_number: chapterNumber,
                        release_date: releaseDate
                    })
                });
            
                const result = await response.json();
            
                if (!response.ok || !result.success) {
                    throw new Error(
                        result.message || "Gagal membuat chapter."
                    );
                }
            
                await loadChapters(selectedComicId);
            
                const createdChapter = allChapters.find(chapter =>
                    Number(chapter.comicId) === Number(selectedComicId) &&
                    Number(chapter.number) === chapterNumber
                );
            
                if (!createdChapter || !createdChapter.id) {
                    throw new Error(
                        "Chapter dibuat, tetapi ID chapter dari database belum ditemukan. Periksa kembali daftar chapter."
                    );
                }
            
                pendingUploadChapterId = Number(createdChapter.id);
            }
        
            const formData = new FormData();
        
            formData.append("user_id", String(creatorId));
            formData.append(
                "chapter_id",
                String(pendingUploadChapterId)
            );
        
            pendingPages.forEach((page, index) => {
                const pageNumber = String(index + 1).padStart(3, "0");
                const filename = `${pageNumber}-${page.name}`;
            
                formData.append(
                    "images",
                    page.file,
                    filename
                );
            });
        
            const uploadResponse = await fetch(
                "/api/chapter-pages/upload",
                {
                    method: "POST",
                    body: formData
                }
            );
        
            const uploadResult = await uploadResponse.json();
        
            if (!uploadResponse.ok || !uploadResult.success) {
                throw new Error(
                    uploadResult.message ||
                    "Gagal mengunggah gambar halaman."
                );
            }
        
            await loadChapters(selectedComicId);
        
            const comic = myComics.find(item =>
                Number(item.id) === Number(selectedComicId)
            );
        
            if (comic) {
                comic.chapter = allChapters.filter(chapter =>
                    Number(chapter.comicId) === Number(selectedComicId)
                ).length;
            }
        
            pendingUploadChapterId = null;
        
            resetChapterForm();
            renderChapterList();
            renderComics(myComics);
        
            alert(
                `Chapter berhasil ditambahkan!\nJumlah halaman: ${uploadResult.total}`
            );
        
        } catch (error) {
            console.error("Gagal menyimpan chapter:", error);
        
            alert(
                "Gagal menyimpan chapter.\n\n" +
                "Jenis error: " + error.name +
                "\nPesan: " + error.message
            );
        }
    });

    document.getElementById("close-chapter-manager")
        .addEventListener("click", closeChapterManager);

    document.getElementById("cancel-chapter-form")
        .addEventListener("click", resetChapterForm);

    chapterOverlay.addEventListener("click", event => {
        if (event.target === chapterOverlay) {
            closeChapterManager();
        }
    });

    coverInput.addEventListener("change", async () => {
        const file = coverInput.files[0];

        if (!file) return;

        if (!file.type.startsWith("image/")) {
            alert("File harus berupa gambar.");
            coverInput.value = "";
            return;
        }

        try {
            selectedCover = await fileToDataURL(file);

            coverPreview.src = selectedCover;
            coverPreview.hidden = false;
            coverPlaceholder.hidden = true;
        } catch (error) {
            console.error("Gagal membaca gambar:", error);
            alert("Gambar gagal dibaca.");
        }
    });

    comicForm.addEventListener("submit", async event => {
        event.preventDefault();

        const title = document.getElementById("comic-title").value.trim();
        const author = document.getElementById("comic-author").value.trim();
        const studio = document.getElementById("comic-studio").value;
        const category = document.getElementById("comic-category").value.trim();
        const status = document.getElementById("comic-status").value;
        const genre = document.getElementById("comic-genre").value;
        const description = document.getElementById("comic-description").value.trim();
        const color = document.getElementById("comic-color").value;

        if (!title || !author || !category || !description) {
            alert("Mohon lengkapi semua field yang wajib diisi.");
            return;
        }

        const isUpdate = editingComicId !== null;

        const existingComic = isUpdate
            ? myComics.find(comic => Number(comic.id) === editingComicId)
            : null;

        if (isUpdate && !existingComic) {
            alert("Komik yang akan diedit tidak ditemukan.");
            return;
        }

        const publicationTime = new Date().toISOString();

        const comicData = {
            ...(existingComic || {}),

            id: isUpdate ? editingComicId : null,

            createdAt: existingComic?.createdAt || publicationTime,
            updatedAt: existingComic?.updatedAt || publicationTime,

            creatorId: creatorId,
            title: title,
            author: author,
            studio: parseList(studio),
            category: category,
            status: status,
            genre: parseList(genre),
            description: description,
            color: color,
            cover: selectedCover,

            chapter: existingComic?.chapter || 0,
            rating: existingComic?.rating || 0
        };

        const endpoint = isUpdate
            ? `/api/comics/detail?id=${encodeURIComponent(editingComicId)}`
            : "/api/comics";

        const method = isUpdate ? "PUT" : "POST";

        const payload = {
            id: comicData.id,
            creator_id: creatorId,
            id_kreator: creatorId,
            title: comicData.title,
            author: comicData.author,
            description: comicData.description,
            studio: JSON.stringify(comicData.studio),
            category: comicData.category,
            genre: JSON.stringify(comicData.genre),
            chapter: comicData.chapter,
            rating: comicData.rating,
            color: comicData.color,
            status: comicData.status,
            isTrending: false,
            cover: comicData.cover,
            createdAt: comicData.createdAt,
            updatedAt: comicData.updatedAt,
            category_ids: []
        };

        console.log("Payload Komik:", payload);
        console.log("Endpoint:", endpoint);
        console.log("Method:", method);

        try {
            const response = await fetch(endpoint, {
                method: method,
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            const apiRes = await response.json();

            console.log("Status HTTP:", response.status);
            console.log("Respons Backend:", apiRes);

            if (!response.ok || !apiRes.success) {
                throw new Error(
                    apiRes.message || "Backend gagal menyimpan komik."
                );
            }

            await loadComics();

            closeForm();

            alert(
                isUpdate
                    ? "Komik berhasil diperbarui di database."
                    : "Komik berhasil ditambahkan ke database."
            );

        } catch (error) {
            console.error("Gagal menyimpan komik:", error);

            alert(
                "Penyimpanan komik ke backend gagal.\n\n" +
                error.message
            );
        }
    });

    document.getElementById("add-comic-button")
        .addEventListener("click", openAddForm);

    document.getElementById("close-comic-form")
        .addEventListener("click", closeForm);

    document.getElementById("cancel-comic-form")
        .addEventListener("click", closeForm);

    formOverlay.addEventListener("click", event => {
        if (event.target === formOverlay) {
            closeForm();
        }
    });

    comicGrid.addEventListener("click", event => {
        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const comicId = Number(button.dataset.comicId);

        if (button.dataset.action === "edit") {
            openEditForm(comicId);
        }

        if (button.dataset.action === "chapter") {
            openChapterManager(comicId);
        }

        if (button.dataset.action === "delete") {
            deleteComic(comicId);
        }
    });

    searchInput.addEventListener("input", filterComics);
    statusFilter.addEventListener("change", filterComics);

    async function loadComics() {
    try {
        const response = await fetch("/api/comics");

        if (!response.ok) {
            throw new Error("Gagal mengambil data komik dari backend.");
        }

        const apiRes = await response.json();

        if (!apiRes.success || !Array.isArray(apiRes.data)) {
            throw new Error("Format respons backend tidak valid.");
        }

        allComics = apiRes.data.map(apiComic => ({
            id: Number(apiComic.id_komik ?? apiComic.id),
                
            creatorId: Number(
                apiComic.id_kreator ?? apiComic.creator_id
            ),
        
            title: apiComic.nama_komik ?? apiComic.title ?? "",
        
            author:
                apiComic.creator_name ??
                apiComic.nama_kreator ??
                "Kreator",
        
            studio: parseStoredList(
                apiComic.studio ?? apiComic.nama_studio
            ),
        
            category: apiComic.category ?? "-",
        
            status: apiComic.status ?? "On-going",
        
            genre: parseStoredList(
                apiComic.categories
            ),
        
            description:
                apiComic.deskripsi ??
                apiComic.description ??
                "",
        
            cover: apiComic.cover ?? "",
        
            chapter: Number(apiComic.total_chapters ?? 0),
        
            rating: Number(
                apiComic.rating_rata_rata ?? apiComic.rating ?? 0
            )
        }));

        myComics = allComics.filter(
            comic => comic.creatorId === creatorId
        );

        filterComics();

    } catch (error) {
        console.error("Gagal memuat komik:", error);
        alert("Gagal mengambil daftar komik dari database.");
    }}

    loadComics();
}