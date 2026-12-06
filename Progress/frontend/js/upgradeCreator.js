import { header, setupSidebar } from "./header.js";
import { updateThemeButton } from "./theme.js";

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

const REQUEST_KEY = "comicid_creator_requests";

const ICONS = {
    arrowLeft: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>`,
    pen: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>`,
    book: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path></svg>`,
    chart: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>`,
    users: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>`,
    clock: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>`,
    check: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`,
    xCircle: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`,
    send: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>`
};

function renderTopbar() {
    return `
        <div class="uc-topbar">
            <a class="uc-back-link" href="home.html">
                <span class="uc-back-icon" aria-hidden="true">${ICONS.arrowLeft}</span>
                <span>Kembali ke Beranda</span>
            </a>
            <span class="uc-badge">
                <span class="uc-badge-icon" aria-hidden="true">${ICONS.pen}</span>
                <span class="uc-badge-text">Creator Program</span>
            </span>
        </div>
    `;
}

function formatDateLabel(iso) {
    if (!iso) return "-";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "-";
    return d.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

export function frontUpgradeCreator() {
    const app = document.getElementById("app");
    if (!app) return;

    const isLoggedIn = localStorage.getItem("comicid_logged_in") === "true";
    const email = localStorage.getItem("comicid_logged_in_email");
    const role = localStorage.getItem("comicid_logged_in_role");
    const userId = localStorage.getItem("comicid_user_id");
    const username =
        localStorage.getItem(`comicid_username_${email}`) ||
        "Pengguna ComicID";

    if (!isLoggedIn || !email) {
        window.location.href = "login.html";
        return;
    }

    if (role !== "Pembaca") {
        app.innerHTML = `
            ${header()}
            <main class="uc-page">
                <section class="uc-container">
                    ${renderTopbar()}

                    <div class="uc-status-wrap">
                        <div class="uc-status-banner ${role === "Kreator" ? "success" : "warning"}">
                            <div class="uc-status-icon">${role === "Kreator" ? ICONS.check : ICONS.clock}</div>
                            <div>
                                <span class="uc-status-pill ${role === "Kreator" ? "success" : "warning"}">
                                    Role: ${escapeHTML(role || "-")}
                                </span>
                                <h1 class="uc-status-title">
                                    ${role === "Kreator" ? "Kamu Sudah Terdaftar sebagai Kreator" : "Akses Khusus Akun Pembaca"}
                                </h1>
                                <p class="uc-status-desc">
                                    ${role === "Kreator"
                                        ? "Akun kamu sudah aktif sebagai Kreator ComicID. Kamu bisa langsung mengelola komik atau memantau performa karya di Dashboard Analisis Kreator."
                                        : "Halaman pengajuan upgrade kreator hanya dapat diajukan oleh pengguna dengan role Pembaca."}
                                </p>
                            </div>
                        </div>

                        <div class="uc-form-actions">
                            ${role === "Kreator"
                                ? `
                                    <a class="uc-btn uc-btn-primary" href="manajemenDataKomik.html">Kelola Data Komik</a>
                                    <a class="uc-btn" href="analisisKreator.html">Buka Analisis Kreator</a>
                                `
                                : `<a class="uc-btn uc-btn-primary" href="home.html">Kembali ke Beranda</a>`}
                        </div>
                    </div>
                </section>
            </main>
        `;
        return;
    }

    function getRequests() {
        try {
            const data = JSON.parse(localStorage.getItem(REQUEST_KEY) || "[]");
            return Array.isArray(data) ? data : [];
        } catch {
            return [];
        }
    }

    function getApiBase() {
        if (window.location.protocol === "file:") return "http://localhost:8080";
        if (window.location.port && window.location.port !== "8080") return "http://localhost:8080";
        return "";
    }

    function getMyRequest() {
        return getRequests().find(request => request.email === email);
    }

    const existingRequest = getMyRequest();

    if (existingRequest) {
        renderRequestStatus(existingRequest);
    } else {
        renderForm();
    }

    if (Number(userId) > 0) {
        fetch(`${getApiBase()}/api/creator-requests?user_id=${encodeURIComponent(userId)}`)
            .then(res => res.json())
            .then(result => {
                if (result && result.success && result.data) {
                    const serverReq = result.data;
                    const normalized = {
                        id: serverReq.id,
                        userId: serverReq.user_id,
                        username: serverReq.username || username,
                        email: serverReq.email || email,
                        reason: serverReq.reason,
                        experience: serverReq.experience || "",
                        status: serverReq.status,
                        createdAt: serverReq.created_at
                    };
                    const others = getRequests().filter(item => item.email !== email);
                    others.push(normalized);
                    localStorage.setItem(REQUEST_KEY, JSON.stringify(others));
                    if (normalized.status === "Approved") {
                        localStorage.setItem(`comicid_role_${email}`, "Kreator");
                    }
                    renderRequestStatus(normalized);
                    if (typeof setupSidebar === "function") setupSidebar();
                    if (typeof updateThemeButton === "function") updateThemeButton();
                }
            })
            .catch(err => console.warn("Sinkronisasi pengajuan kreator gagal:", err));
    }

    function renderForm() {
        const initial = String(username || "P").trim().charAt(0).toUpperCase() || "P";

        app.innerHTML = `
            ${header()}
            <main class="uc-page">
                <section class="uc-container">
                    ${renderTopbar()}

                    <div class="uc-grid">
                        <div class="uc-intro">
                            <div>
                                <h1 class="uc-title">Upgrade Menjadi Kreator ComicID</h1>
                                <p class="uc-lead">
                                    Terbitkan karya komikmu sendiri, bangun komunitas pembaca setia, dan pantau performa setiap chapter secara langsung.
                                </p>
                            </div>

                            <div class="uc-applicant-card">
                                <div class="uc-avatar">${escapeHTML(initial)}</div>
                                <div class="uc-applicant-info">
                                    <div class="uc-applicant-name">${escapeHTML(username)}</div>
                                    <div class="uc-applicant-email">${escapeHTML(email)}</div>
                                </div>
                                <span class="uc-role-tag">Pembaca</span>
                            </div>

                            <section class="uc-benefits-section" aria-label="Benefit menjadi kreator">
                                <div class="uc-section-head">
                                    <span class="uc-section-kicker">BENEFIT JADI KREATOR</span>
                                </div>
                                <div class="uc-benefits">
                                    <div class="uc-benefit-item">
                                        <div class="uc-benefit-icon">${ICONS.book}</div>
                                        <div>
                                            <h3>Terbitkan &amp; Kendalikan Karyamu</h3>
                                            <p>Unggah cover, atur metadata, serta kelola chapter komikmu sendiri secara mandiri kapan saja.</p>
                                        </div>
                                    </div>
                                    <div class="uc-benefit-item">
                                        <div class="uc-benefit-icon">${ICONS.chart}</div>
                                        <div>
                                            <h3>Pantau Performa &amp; Proyeksi Royalti</h3>
                                            <p>Lacak pertumbuhan views, konversi bookmark, retensi chapter, hingga estimasi pendapatan karya.</p>
                                        </div>
                                    </div>
                                    <div class="uc-benefit-item">
                                        <div class="uc-benefit-icon">${ICONS.users}</div>
                                        <div>
                                            <h3>Dekat dengan Pembaca Setiamu</h3>
                                            <p>Pantau rating, komentar, dan masukan pembaca langsung dari satu kotak umpan balik terpusat.</p>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            <div class="uc-steps" aria-label="Alur pengajuan kreator">
                                <div class="uc-step">
                                    <span class="uc-step-num">LANGKAH 1</span>
                                    <div class="uc-step-text">Lengkapi alasan &amp; pengalamanmu</div>
                                </div>
                                <div class="uc-step">
                                    <span class="uc-step-num">LANGKAH 2</span>
                                    <div class="uc-step-text">Admin meninjau pengajuan akun</div>
                                </div>
                                <div class="uc-step">
                                    <span class="uc-step-num">LANGKAH 3</span>
                                    <div class="uc-step-text">Akses Studio Kreator terbuka</div>
                                </div>
                            </div>
                        </div>

                        <div class="uc-form-card">
                            <div class="uc-form-head">
                                <h2>Formulir Pengajuan Kreator</h2>
                                <p>Ceritakan motivasi dan rencana karyamu agar Admin dapat memverifikasi dengan cepat.</p>
                            </div>

                            <form id="creator-request-form" class="uc-form" novalidate>
                                <div class="uc-field">
                                    <div class="uc-label-row">
                                        <label for="creator-reason" class="uc-label">Alasan ingin menjadi Kreator</label>
                                        <span class="uc-label-req">Wajib (min. 20 karakter)</span>
                                    </div>
                                    <textarea
                                        id="creator-reason"
                                        class="uc-textarea"
                                        rows="5"
                                        maxlength="1000"
                                        placeholder="Contoh: Saya ingin menerbitkan serial komik aksi-fantasi original mingguan dan membangun pembaca di ComicID..."
                                        required
                                    ></textarea>
                                    <div class="uc-field-foot">
                                        <span>Jelaskan genre atau rencana komik yang ingin diterbitkan</span>
                                        <span id="reason-counter" class="uc-counter">0 / 1000</span>
                                    </div>
                                </div>

                                <div class="uc-field">
                                    <div class="uc-label-row">
                                        <label for="creator-experience" class="uc-label">Pengalaman membuat komik</label>
                                        <span class="uc-label-opt">Opsional</span>
                                    </div>
                                    <textarea
                                        id="creator-experience"
                                        class="uc-textarea"
                                        rows="4"
                                        maxlength="1000"
                                        placeholder="Ceritakan pengalaman ilustrasi, penulisan skenario, atau tautan portofolio bila ada..."
                                    ></textarea>
                                    <div class="uc-field-foot">
                                        <span>Pemula tanpa pengalaman tetap dipersilakan mendaftar</span>
                                        <span id="experience-counter" class="uc-counter">0 / 1000</span>
                                    </div>
                                </div>

                                <div
                                    id="creator-message"
                                    class="uc-alert"
                                    role="alert"
                                    hidden
                                ></div>

                                <div class="uc-form-actions">
                                    <a href="home.html" class="uc-btn">Batal</a>
                                    <button type="submit" class="uc-btn uc-btn-primary">
                                        ${ICONS.send} Kirim Pengajuan
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </section>
            </main>
        `;

        const form = document.getElementById("creator-request-form");
        const reasonInput = document.getElementById("creator-reason");
        const experienceInput = document.getElementById("creator-experience");
        const reasonCounter = document.getElementById("reason-counter");
        const experienceCounter = document.getElementById("experience-counter");
        const message = document.getElementById("creator-message");

        function updateCounters() {
            const rLen = reasonInput.value.trim().length;
            reasonCounter.textContent = `${reasonInput.value.length} / 1000`;
            reasonCounter.classList.toggle("is-valid", rLen >= 20);
            experienceCounter.textContent = `${experienceInput.value.length} / 1000`;
        }

        reasonInput.addEventListener("input", () => {
            updateCounters();
            if (!message.hidden && reasonInput.value.trim().length >= 20) {
                message.hidden = true;
            }
        });
        experienceInput.addEventListener("input", updateCounters);

        form.addEventListener("submit", async event => {
            event.preventDefault();

            const reason = reasonInput.value.trim();
            const experience = experienceInput.value.trim();

            if (reason.length < 20) {
                showMessage("Alasan pengajuan minimal 20 karakter agar tim Admin dapat meninjau permohonanmu.");
                reasonInput.focus();
                return;
            }

            const requests = getRequests();
            const alreadySubmitted = requests.some(request => request.email === email && request.status !== "Rejected");

            if (alreadySubmitted) {
                showMessage("Kamu sudah memiliki pengajuan Kreator yang terdaftar.");
                return;
            }

            let newRequest = {
                id: Date.now(),
                userId: userId,
                username: username,
                email: email,
                reason: reason,
                experience: experience,
                status: "Pending",
                createdAt: new Date().toISOString()
            };

            if (Number(userId) > 0) {
                try {
                    const res = await fetch(`${getApiBase()}/api/creator-requests`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            user_id: Number(userId),
                            reason: reason,
                            experience: experience
                        })
                    });
                    const data = await res.json();
                    if (!res.ok || !data.success) {
                        showMessage(data.message || "Gagal mengirim pengajuan ke server.");
                        return;
                    }
                    if (data.data) {
                        newRequest = {
                            id: data.data.id,
                            userId: data.data.user_id,
                            username: data.data.username || username,
                            email: data.data.email || email,
                            reason: data.data.reason,
                            experience: data.data.experience || "",
                            status: data.data.status || "Pending",
                            createdAt: data.data.created_at || newRequest.createdAt
                        };
                    }
                } catch (err) {
                    console.warn("Gagal kirim pengajuan ke server, fallback local:", err);
                }
            }

            const remaining = requests.filter(request => request.email !== email);
            remaining.push(newRequest);

            try {
                localStorage.setItem(REQUEST_KEY, JSON.stringify(remaining));
                renderRequestStatus(newRequest);
                if (typeof setupSidebar === "function") setupSidebar();
                if (typeof updateThemeButton === "function") updateThemeButton();
            } catch {
                showMessage("Pengajuan gagal disimpan. Penyimpanan browser penuh.");
            }
        });

        function showMessage(text) {
            message.textContent = text;
            message.hidden = false;
        }
    }

    function renderRequestStatus(request) {
        let statusTitle = "Menunggu Persetujuan Admin";
        let statusText = "Pengajuan kreator kamu sudah diterima dan sedang dalam antrean peninjauan Admin.";
        let statusTone = "warning";
        let statusIcon = ICONS.clock;

        if (request.status === "Approved") {
            statusTitle = "Selamat! Pengajuan Disetujui";
            statusText = "Permohonan kamu telah disetujui Admin. Silakan masuk ulang untuk mengaktifkan menu Studio Kreator apabila belum muncul.";
            statusTone = "success";
            statusIcon = ICONS.check;
        } else if (request.status === "Rejected") {
            statusTitle = "Pengajuan Belum Disetujui";
            statusText = "Pengajuan kamu saat ini ditolak oleh Admin. Kamu dapat melengkapi alasan lebih detail dan mengajukan ulang.";
            statusTone = "danger";
            statusIcon = ICONS.xCircle;
        }

        app.innerHTML = `
            ${header()}
            <main class="uc-page">
                <section class="uc-container">
                    ${renderTopbar()}

                    <div class="uc-status-wrap">
                        <div class="uc-status-banner ${statusTone}">
                            <div class="uc-status-icon">${statusIcon}</div>
                            <div>
                                <span class="uc-status-pill ${statusTone}">
                                    Status: ${escapeHTML(request.status)}
                                </span>
                                <h1 class="uc-status-title">${escapeHTML(statusTitle)}</h1>
                                <p class="uc-status-desc">${escapeHTML(statusText)}</p>
                            </div>
                        </div>

                        <div class="uc-detail-box">
                            <div class="uc-detail-row">
                                <span>Pemohon</span>
                                <strong>${escapeHTML(request.username)} (${escapeHTML(request.email)})</strong>
                            </div>
                            <div class="uc-detail-row">
                                <span>Tanggal Pengajuan</span>
                                <strong>${escapeHTML(formatDateLabel(request.createdAt))}</strong>
                            </div>
                            <div class="uc-detail-row">
                                <span>Alasan Pengajuan</span>
                                <p>${escapeHTML(request.reason)}</p>
                            </div>
                            ${request.experience
                                ? `
                                    <div class="uc-detail-row">
                                        <span>Pengalaman Membuat Komik</span>
                                        <p>${escapeHTML(request.experience)}</p>
                                    </div>
                                `
                                : ""}
                        </div>

                        <div class="uc-form-actions">
                            <a class="uc-btn" href="home.html">Kembali ke Beranda</a>
                            ${request.status === "Rejected"
                                ? `<button type="button" id="uc-reapply-btn" class="uc-btn uc-btn-primary">Ajukan Ulang</button>`
                                : (request.status === "Approved"
                                    ? `<a class="uc-btn uc-btn-primary" href="login.html">Masuk Ulang untuk Aktivasi</a>`
                                    : "")}
                        </div>
                    </div>
                </section>
            </main>
        `;

        document.getElementById("uc-reapply-btn")?.addEventListener("click", () => {
            const remaining = getRequests().filter(item => item.email !== email);
            localStorage.setItem(REQUEST_KEY, JSON.stringify(remaining));
            renderForm();
            setupSidebar();
            updateThemeButton();
        });
    }
}
