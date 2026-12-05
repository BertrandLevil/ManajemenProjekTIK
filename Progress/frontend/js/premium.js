import { header } from "./header.js";

const paymentMethods = [
    { id: "qris", name: "QRIS", detail: "Pembayaran instan melalui QRIS" },
    { id: "ewallet", name: "E-Wallet", detail: "Pembayaran melalui e-wallet" },
    {
        id: "bank",
        name: "Transfer Bank",
        detail: "Pembayaran melalui Virtual Account / transfer bank",
    },
];

const paymentChannels = {
    ewallet: ["GoPay", "OVO", "DANA", "ShopeePay"],
    bank: ["BCA", "BNI", "BRI", "Mandiri"],
};

const paymentChannelLogos = {
    GoPay: "gopay.jpg",
    OVO: "ovo.jpg",
    DANA: "dana.jpg",
    ShopeePay: "shopee.jpg",
    BCA: "bca.jpg",
    BNI: "bni.jpg",
    BRI: "bri.jpg",
    Mandiri: "mandiri.jpg",
};

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    })[char]);
}

function getApiBase() {
    if (window.location.protocol === "file:") return "http://localhost:8080";
    if (window.location.port && window.location.port !== "8080") return "http://localhost:8080";
    return "";
}

function formatCurrencyIDR(amount) {
    return `Rp${Math.round(Number(amount) || 0).toLocaleString("id-ID")}`;
}

function formatDateTime(raw) {
    if (!raw) return "-";
    const d = new Date(String(raw).replace(" ", "T"));
    if (Number.isNaN(d.getTime())) return String(raw);
    return d.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function normalizeStatus(raw) {
    const val = String(raw || "Menunggu").toLowerCase().trim();
    if (val === "berhasil" || val === "success" || val === "approved") return "Berhasil";
    if (val === "gagal" || val === "failed" || val === "rejected") return "Gagal";
    return "Menunggu";
}

function getChannelInstruction(channel) {
    return `Mode demo untuk ${channel || "metode pembayaran ini"}: belum ada pembayaran uang nyata atau koneksi ke provider. Transaksi hanya dicatat untuk ditinjau Admin.`;
}

function renderMethods() {
    return paymentMethods
        .map(
            (method) => `
                <label class="premium-method">
                    <input
                        type="radio"
                        name="payment-method"
                        value="${method.id}"
                    >
                    <span class="premium-method-copy">
                        <strong>${method.name}</strong>
                        <span>${method.detail}</span>
                    </span>
                    <span class="premium-radio" aria-hidden="true"></span>
                </label>
            `,
        )
        .join("");
}

function renderCheckout(content) {
    content.innerHTML = `
        <form id="premium-form" class="premium-checkout" novalidate>
            <section class="premium-plan" aria-label="Paket Premium">
                <div class="premium-plan-top">
                    <div>
                        <p class="premium-plan-label">AKSES PREMIUM</p>
                        <h2>Premium</h2>
                    </div>
                </div>

                <div class="premium-plan-art" aria-hidden="true">
                    <lottie-player
                        src="../assets/animationWeb/animation01.json"
                        background="transparent"
                        speed="0.7"
                        loop
                        autoplay>
                    </lottie-player>
                </div>

                <div class="premium-price-card">
                    <span class="premium-price-label">Harga Premium (Demo)</span>
                    <div class="premium-price">
                        <strong>Rp30.000</strong>
                    </div>
                </div>

                <div class="premium-plan-footer">
                    <span>Status akses</span>
                    <strong>Aktif setelah persetujuan</strong>
                </div>
            </section>

            <section class="premium-payment">
                <div class="premium-section-heading">
                    <h2>Metode pembayaran</h2>
                    <p>Pilih metode untuk mencatat transaksi demo; belum ada pembayaran uang nyata.</p>
                </div>

                <div class="premium-method-list">
                    ${renderMethods()}
                </div>

                <div class="premium-total">
                    <span>Total pembayaran</span>
                    <strong>Rp30.000</strong>
                </div>

                <button class="premium-submit" type="submit">
                    Lanjutkan
                </button>

                <p
                    id="premium-feedback"
                    class="premium-feedback"
                    role="status"
                    aria-live="polite"
                    hidden
                ></p>
            </section>
        </form>
    `;
}

function renderAlreadyPremium(content) {
    content.innerHTML = `
        <section class="premium-status premium-status--success" role="status" aria-live="polite">
            <lottie-player
                class="premium-loading-animation"
                src="../assets/animationWeb/Animation03.json"
                background="transparent"
                speed="1"
                autoplay
                loop
                aria-hidden="true">
            </lottie-player>
            <p class="premium-status-label">KEANGGOTAAN AKTIF</p>
            <h2>Akun sudah premium</h2>
            <p>
                Keanggotaan ComicID Premium Anda sudah aktif. Nikmati akses penuh ke seluruh komik dan fitur eksklusif tanpa iklan.
            </p>
            <div class="premium-demo-actions">
                <a class="premium-demo-button" href="home.html" style="text-decoration:none;">Jelajahi Komik</a>
                <a class="premium-demo-button premium-demo-button--secondary" href="profile.html" style="text-decoration:none;">Lihat Profil</a>
            </div>
        </section>
    `;
}

function renderAuthRequired(content) {
    content.innerHTML = `
        <section class="premium-status" role="status" aria-live="polite">
            <p class="premium-status-label">AUTENTIKASI DIPERLUKAN</p>
            <h2>Masuk ke Akun ComicID</h2>
            <p>
                Silakan masuk terlebih dahulu untuk mengaktifkan langganan Premium atau melihat riwayat transaksi Anda.
            </p>
            <div class="premium-demo-actions">
                <a class="premium-demo-button" href="login.html" style="text-decoration:none;">Masuk Sekarang</a>
                <a class="premium-demo-button premium-demo-button--secondary" href="register.html" style="text-decoration:none;">Daftar Akun</a>
            </div>
        </section>
    `;
}

function renderAdminNotice(content) {
    content.innerHTML = `
        <section class="premium-status" role="status" aria-live="polite">
            <p class="premium-status-label">AKUN ADMINISTRATOR</p>
            <h2>Kelola Pembayaran di Panel Admin</h2>
            <p>
                Akun Admin tidak memerlukan langganan Premium. Gunakan panel Manajemen Pembayaran untuk menyetujui atau menolak transaksi pengguna.
            </p>
            <div class="premium-demo-actions">
                <a class="premium-demo-button" href="manajemenPembayaran.html" style="text-decoration:none;">Buka Manajemen Pembayaran</a>
                <a class="premium-demo-button premium-demo-button--secondary" href="profile.html" style="text-decoration:none;">Kembali ke Profil</a>
            </div>
        </section>
    `;
}

function renderChannelOptions(methodId, channels) {
    return `
        <fieldset class="premium-channel-list">
            <legend>Pilih ${methodId === "ewallet" ? "E-Wallet" : "bank"}</legend>
            ${channels
                .map(
                    (channel) => `
                    <label class="premium-channel">
                        <input
                            type="radio"
                            name="payment-channel"
                            value="${channel}"
                        >
                        ${
                            paymentChannelLogos[channel]
                                ? `
                                <span class="premium-channel-logo">
                                    <img
                                        src="../assets/methodpaymentlogo/${paymentChannelLogos[channel]}"
                                        alt=""
                                        width="44"
                                        height="44"
                                    >
                                </span>
                            `
                                : `
                                <span class="premium-channel-mark" aria-hidden="true">
                                    ${channel.slice(0, 2).toUpperCase()}
                                </span>
                            `
                        }
                        <span class="premium-channel-name">${channel}</span>
                        <span class="premium-channel-check" aria-hidden="true"></span>
                    </label>
                `,
                )
                .join("")}
        </fieldset>
        <p class="premium-payment-instructions" aria-live="polite">
            Pilih kanal untuk melihat instruksi pembayaran.
        </p>
    `;
}

function renderPaymentModal(content, method, demoMode) {
    const channelOptions = paymentChannels[method.id];
    const details = channelOptions
        ? renderChannelOptions(method.id, channelOptions)
        : `
        <div class="premium-qr-placeholder">
            <strong>QRIS (simulasi)</strong>
            <small>${getChannelInstruction("QRIS")}</small>
        </div>
    `;

    content.innerHTML = `
        <div class="premium-modal-backdrop" data-payment-backdrop>
            <section
                class="premium-payment-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="premium-modal-title"
                aria-describedby="premium-modal-description"
                tabindex="-1"
            >
                <header class="premium-modal-header">
                    <div>
                        <p class="premium-status-label">METODE TRANSAKSI DEMO</p>
                        <h2 id="premium-modal-title">
                            ${
                                method.id === "qris"
                                    ? "Pilih QRIS (simulasi)"
                                    : `Pilih ${method.name}`
                            }
                        </h2>
                    </div>
                    <button
                        class="premium-modal-close"
                        type="button"
                        data-payment-action="close"
                        aria-label="Tutup popup"
                    >
                        <span class="premium-modal-close-icon">&times;</span>
                    </button>
                </header>

                <div id="premium-modal-description" class="premium-order-summary">
                    <div>
                        <span>ComicID Premium</span>
                        <small>Hak akses Premium</small>
                    </div>
                    <strong>Rp30.000</strong>
                </div>

                <form id="premium-channel-form" novalidate>
                    ${details}
                    <div class="premium-modal-note" role="note">
                        <span aria-hidden="true">i</span>
                        ${
                            demoMode
                                ? "Pratinjau checkout. Tidak ada pembayaran yang dikirim."
                                : "Mode demo: sistem hanya mencatat transaksi, tidak menghubungi provider atau memproses uang. Transaksi menunggu verifikasi Admin."
                        }
                    </div>
                    <div class="premium-modal-actions">
                        <button
                            class="premium-demo-button premium-demo-button--secondary"
                            type="button"
                            data-payment-action="close"
                        >
                            Kembali
                        </button>
                        <button class="premium-submit" type="submit" id="premium-modal-submit">
                            Catat Transaksi Demo
                        </button>
                    </div>
                    <p
                        id="premium-modal-feedback"
                        class="premium-feedback"
                        role="status"
                        aria-live="polite"
                        hidden
                    ></p>
                </form>
            </section>
        </div>
    `;

    content.querySelector(".premium-modal-close")?.focus();
}

function renderChannelInstructions(content, channel) {
    const instructions = content.querySelector(".premium-payment-instructions");
    if (!instructions) return;
    instructions.textContent = getChannelInstruction(channel);
}

function renderDemoActions(activeStatus, demoMode) {
    if (!demoMode) return "";

    const buttons = [
        { status: "pending", label: "Uji tampilan menunggu" },
        { status: "success", label: "Uji tampilan berhasil" },
        { status: "failed", label: "Uji tampilan gagal" },
    ]
        .filter((button) => button.status !== activeStatus)
        .map(
            (button) => `
            <button
                class="premium-demo-button"
                type="button"
                data-demo-status="${button.status}"
            >
                ${button.label}
            </button>
        `,
        )
        .join("");

    return `
        <div class="premium-demo-actions" aria-label="Kontrol simulasi pembayaran">
            ${buttons}
            <button
                class="premium-demo-button premium-demo-button--secondary"
                type="button"
                data-demo-status="checkout"
            >
                Kembali ke checkout
            </button>
        </div>
    `;
}

function renderPending(content, selectedMethod, demoMode, txId = null) {
    content.innerHTML = `
        <section class="premium-status premium-status--pending" role="status" aria-live="polite">
            <lottie-player
                class="premium-loading-animation"
                src="../assets/animationWeb/Animation02.json"
                background="transparent"
                speed="1"
                loop
                autoplay
                aria-hidden="true">
            </lottie-player>
            <p class="premium-status-label">STATUS ${txId ? `• TRANSAKSI #${escapeHTML(txId)}` : ""}</p>
            <h2>Menunggu verifikasi Admin</h2>
            <p>
                Tagihan demo melalui <strong>${escapeHTML(selectedMethod)}</strong> sebesar <strong>Rp30.000</strong> telah dicatat.
                Tidak ada pembayaran uang nyata yang diproses. Status hanya dapat diperbarui melalui panel Admin.
            </p>
            ${!demoMode && txId ? `
                <div class="premium-demo-actions">
                    <button type="button" class="premium-demo-button premium-demo-button--secondary" data-tx-action="check" data-tx-id="${escapeHTML(txId)}">
                        Cek Status
                    </button>
                    <button type="button" class="premium-demo-button premium-demo-button--secondary" data-tx-action="cancel" data-tx-id="${escapeHTML(txId)}">
                        Batalkan
                    </button>
                </div>
                <p id="premium-pending-feedback" class="premium-feedback" hidden></p>
            ` : ""}
        </section>
        ${renderDemoActions("pending", demoMode)}
    `;
}

function renderSuccess(content, selectedMethod, demoMode) {
    content.innerHTML = `
        <section class="premium-status premium-status--success" role="status" aria-live="polite">
            <lottie-player
                class="premium-loading-animation"
                src="../assets/animationWeb/Animation03.json"
                background="transparent"
                speed="1"
                autoplay
                loop
                aria-hidden="true">
            </lottie-player>
            <p class="premium-status-label">STATUS</p>
            <h2>Pembayaran berhasil &amp; Akun sudah premium</h2>
            <p>
                ${demoMode
                    ? `Pratinjau status berhasil untuk ${escapeHTML(selectedMethod)}.`
                    : `Transaksi melalui ${escapeHTML(selectedMethod)} disetujui Admin. Status keanggotaan Premium Anda kini aktif.`}
            </p>
            ${!demoMode ? `
                <div class="premium-demo-actions">
                    <a class="premium-demo-button" href="home.html" style="text-decoration:none;">Baca Komik Sekarang</a>
                    <a class="premium-demo-button premium-demo-button--secondary" href="profile.html" style="text-decoration:none;">Buka Profil</a>
                </div>
            ` : ""}
        </section>
        ${renderDemoActions("success", demoMode)}
    `;
}

function renderFailed(content, selectedMethod, demoMode, reason = "") {
    content.innerHTML = `
        <section class="premium-status premium-status--failed" role="status" aria-live="polite">
            <lottie-player
                class="premium-loading-animation"
                src="../assets/animationWeb/Animation04.json"
                background="transparent"
                speed="1"
                autoplay
                loop
                aria-hidden="true">
            </lottie-player>
            <p class="premium-status-label">STATUS</p>
            <h2>Transaksi tidak berhasil</h2>
            <p>
                Transaksi demo melalui ${escapeHTML(selectedMethod)} berstatus Gagal.${reason ? ` Catatan: ${escapeHTML(reason)}` : " Silakan hubungi Admin jika perlu."}
            </p>
            ${!demoMode ? `
                <div class="premium-demo-actions">
                    <button type="button" class="premium-demo-button" data-tx-action="retry">
                        Coba Metode Lain
                    </button>
                </div>
            ` : ""}
        </section>
        ${renderDemoActions("failed", demoMode)}
    `;
}

function renderPageHeading() {
    return `
        <header class="premium-heading">
            <p class="premium-kicker">
                <span class="premium-kicker-mark">C</span>
                ComicID Membership
            </p>

            <h1>
                Upgrade ke <span>Premium</span>
            </h1>

            <p>
                Catat transaksi untuk meminta hak akses Premium dan pantau statusnya. Pembayaran online belum terhubung.
            </p>
        </header>
    `;
}

function renderHistorySection(container, transactions, loading = false, errorMsg = "") {
    if (!container) return;

    if (loading) {
        container.innerHTML = `
            <section class="premium-history-card">
                <div class="premium-history-head">
                    <div>
                        <p class="premium-status-label">RIWAYAT PEMBAYARAN</p>
                        <h2>Riwayat Transaksi Saya</h2>
                    </div>
                </div>
                <p class="premium-history-empty">Memuat riwayat transaksi dari server...</p>
            </section>
        `;
        return;
    }

    if (errorMsg) {
        container.innerHTML = `
            <section class="premium-history-card">
                <div class="premium-history-head">
                    <div>
                        <p class="premium-status-label">RIWAYAT PEMBAYARAN</p>
                        <h2>Riwayat Transaksi Saya</h2>
                    </div>
                    <button type="button" class="premium-demo-button premium-demo-button--secondary" data-history-refresh>
                        Muat Ulang
                    </button>
                </div>
                <p class="premium-history-empty">${escapeHTML(errorMsg)}</p>
            </section>
        `;
        return;
    }

    container.innerHTML = `
        <section class="premium-history-card">
            <div class="premium-history-head">
                <div>
                    <p class="premium-status-label">RIWAYAT PEMBAYARAN</p>
                    <h2>Riwayat Transaksi Saya</h2>
                </div>
                <button type="button" class="premium-demo-button premium-demo-button--secondary" data-history-refresh>
                    Muat Ulang
                </button>
            </div>

            ${transactions.length === 0 ? `
                <p class="premium-history-empty">Belum ada riwayat transaksi pembayaran pada akun ini.</p>
            ` : `
                <div class="premium-history-table-wrap">
                    <table class="premium-history-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Metode</th>
                                <th>Nominal</th>
                                <th>Tanggal</th>
                                <th>Status</th>
                                <th>Catatan / Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${transactions.map((tx) => {
                                const status = normalizeStatus(tx.status);
                                const statusCls = status === "Berhasil"
                                    ? "is-success"
                                    : status === "Gagal"
                                        ? "is-failed"
                                        : "is-pending";
                                const note = String(tx.admin_note || "").trim();
                                return `
                                    <tr>
                                        <td><strong>#${escapeHTML(tx.id)}</strong></td>
                                        <td>${escapeHTML(tx.method || "-")}</td>
                                        <td><strong>${formatCurrencyIDR(tx.amount)}</strong></td>
                                        <td>${escapeHTML(formatDateTime(tx.date))}</td>
                                        <td>
                                            <span class="premium-tx-badge ${statusCls}">${escapeHTML(status)}</span>
                                        </td>
                                        <td>
                                            ${note ? `<div class="premium-tx-note">${escapeHTML(note)}</div>` : ""}
                                            ${status === "Menunggu" ? `
                                                <div class="premium-tx-actions">
                                                    <button
                                                        type="button"
                                                        class="premium-tx-btn is-primary"
                                                        data-tx-action="check"
                                                        data-tx-id="${escapeHTML(tx.id)}"
                                                    >
                                                        Cek Status
                                                    </button>
                                                    <button
                                                        type="button"
                                                        class="premium-tx-btn is-danger"
                                                        data-tx-action="cancel"
                                                        data-tx-id="${escapeHTML(tx.id)}"
                                                    >
                                                        Batalkan
                                                    </button>
                                                </div>
                                            ` : (!note ? `<span class="premium-tx-muted">-</span>` : "")}
                                        </td>
                                    </tr>
                                `;
                            }).join("")}
                        </tbody>
                    </table>
                </div>
            `}
        </section>
    `;
}

export function frontPremium() {
    const app = document.getElementById("app");
    if (!app) return;

    const isLocalhost = ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
    const demoMode = isLocalhost && new URLSearchParams(window.location.search).get("demo") === "1";

    app.innerHTML = `
        ${header()}
        <main class="premium-page">
            <div class="premium-container">
                ${renderPageHeading()}
                <div id="premium-content"></div>
                <div id="premium-history"></div>
            </div>
        </main>
    `;

    const content = document.getElementById("premium-content");
    const historyContainer = document.getElementById("premium-history");
    if (!content) return;

    const apiBase = getApiBase();
    const isLoggedIn = localStorage.getItem("comicid_logged_in") === "true";
    const role = localStorage.getItem("comicid_logged_in_role") || "Pembaca";
    const userId = Number.parseInt(localStorage.getItem("comicid_user_id") || "0", 10);

    let selectedMethod = "";
    let selectedMethodId = "";
    let currentUserIsPremium = false;
    let userTransactions = [];
    let busy = false;

    async function loadUserState() {
        if (demoMode) {
            renderCheckout(content);
            return;
        }
        if (!isLoggedIn || !userId) {
            renderAuthRequired(content);
            if (historyContainer) historyContainer.innerHTML = "";
            return;
        }
        if (role === "Admin") {
            renderAdminNotice(content);
            if (historyContainer) historyContainer.innerHTML = "";
            return;
        }

        renderHistorySection(historyContainer, [], true);

        try {
            const profRes = await fetch(`${apiBase}/api/user/profile?id=${userId}`);
            const profJson = await profRes.json();
            if (profRes.ok && profJson.success && profJson.data) {
                currentUserIsPremium = Boolean(profJson.data.is_premium);
            }
        } catch (err) {
            console.warn("Gagal memeriksa status premium:", err);
        }

        if (currentUserIsPremium) {
            renderAlreadyPremium(content);
        } else {
            renderCheckout(content);
        }

        await refreshHistory();
    }

    async function refreshHistory() {
        if (demoMode || !isLoggedIn || !userId || role === "Admin") return;
        try {
            const res = await fetch(`${apiBase}/api/payment/history?user_id=${userId}`);
            const json = await res.json();
            if (!res.ok || !json.success || !Array.isArray(json.data)) {
                throw new Error(json.message || "Gagal mengambil riwayat transaksi.");
            }
            userTransactions = json.data;
            renderHistorySection(historyContainer, userTransactions, false);
        } catch (err) {
            renderHistorySection(historyContainer, [], false, err.message || "Gagal memuat riwayat transaksi.");
        }
    }

    async function cancelPendingTransaction(txId) {
        if (busy) return;
        busy = true;
        try {
            const res = await fetch(`${apiBase}/api/payment/history?transaction_id=${Number(txId)}&user_id=${userId}`, {
                method: "DELETE",
            });
            const json = await res.json();
            if (!res.ok || !json.success) {
                throw new Error(json.message || "Gagal membatalkan transaksi.");
            }
            if (!currentUserIsPremium) {
                renderCheckout(content);
            }
            await refreshHistory();
        } catch (err) {
            const pendingFb = document.getElementById("premium-pending-feedback");
            if (pendingFb) {
                pendingFb.textContent = err.message || "Gagal membatalkan transaksi.";
                pendingFb.hidden = false;
            }
        } finally {
            busy = false;
        }
    }

    async function checkTransactionStatus(txId) {
        await refreshHistory();
        const tx = userTransactions.find((item) => Number(item.id) === Number(txId));
        if (!tx) return;
        const norm = normalizeStatus(tx.status);
        if (norm === "Berhasil") {
            currentUserIsPremium = true;
            renderSuccess(content, tx.method || selectedMethod || "Pembayaran", demoMode);
        } else if (norm === "Gagal") {
            renderFailed(content, tx.method || selectedMethod || "Pembayaran", demoMode, tx.admin_note || "");
        } else {
            const pendingFb = document.getElementById("premium-pending-feedback");
            if (pendingFb) {
                pendingFb.textContent = "Status transaksi masih Menunggu verifikasi.";
                pendingFb.hidden = false;
            }
        }
    }

    // 1. EVENT CHANGE
    content.addEventListener("change", (event) => {
        const channelInput = event.target.closest('input[name="payment-channel"]');
        if (channelInput) {
            renderChannelInstructions(content, channelInput.value);
            const modalFb = document.getElementById("premium-modal-feedback");
            if (modalFb) modalFb.hidden = true;
            return;
        }

        const input = event.target.closest('input[name="payment-method"]');
        if (!input) return;

        content.querySelectorAll(".premium-method").forEach((method) => {
            const methodInput = method.querySelector("input");
            method.classList.toggle("is-selected", methodInput.checked);
        });

        const feedback = document.getElementById("premium-feedback");
        if (feedback) feedback.hidden = true;
    });

    // 2. EVENT SUBMIT
    content.addEventListener("submit", async (event) => {
        if (event.target.id === "premium-channel-form") {
            event.preventDefault();

            const channelInput = content.querySelector('input[name="payment-channel"]:checked');
            if (paymentChannels[selectedMethodId] && !channelInput) {
                const feedback = document.getElementById("premium-modal-feedback");
                if (feedback) {
                    feedback.textContent = "Pilih kanal pembayaran terlebih dahulu.";
                    feedback.hidden = false;
                }
                return;
            }

            const paymentMethod = channelInput
                ? `${selectedMethod} - ${channelInput.value}`
                : selectedMethod;

            if (demoMode) {
                renderPending(content, paymentMethod, demoMode);
                return;
            }

            const feedback = document.getElementById("premium-modal-feedback");
            const submitBtn = document.getElementById("premium-modal-submit");
            if (feedback) {
                feedback.textContent = "Mencatat transaksi demo...";
                feedback.hidden = false;
            }
            if (submitBtn) submitBtn.disabled = true;

            try {
                const response = await fetch(`${apiBase}/api/payment/checkout`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        user_id: userId,
                        payment_method: paymentMethod,
                    }),
                });
                const data = await response.json();
                if (!response.ok || !data.success) {
                    throw new Error(data.message || "Pembayaran gagal diproses.");
                }
                if (
                    data.status !== "Menunggu"
                    || !Number.isInteger(Number(data.transaction_id))
                    || Number(data.transaction_id) <= 0
                ) {
                    throw new Error("Respons server tidak sesuai dengan status transaksi demo.");
                }
                renderPending(content, data.method || paymentMethod, demoMode, data.transaction_id);
                await refreshHistory();
            } catch (error) {
                console.error("Payment checkout error:", error);
                renderFailed(content, paymentMethod, demoMode, error.message || "");
            }
            return;
        }

        if (event.target.id !== "premium-form") return;
        event.preventDefault();

        const selectedInput = content.querySelector('input[name="payment-method"]:checked');
        if (!selectedInput) {
            const feedback = document.getElementById("premium-feedback");
            if (feedback) {
                feedback.textContent = "Pilih metode pembayaran dulu.";
                feedback.hidden = false;
            }
            return;
        }

        const method = paymentMethods.find((item) => item.id === selectedInput.value);
        if (!method) return;

        selectedMethod = method.name;
        selectedMethodId = method.id;
        renderPaymentModal(content, method, demoMode);
    });

    // 3. EVENT CLICK
    const handleActionClick = (event) => {
        const target = event.target;
        if (!(target instanceof Element)) return;

        const closeButton = target.closest('[data-payment-action="close"]');
        if (closeButton) {
            renderCheckout(content);
            return;
        }

        const refreshBtn = target.closest("[data-history-refresh]");
        if (refreshBtn) {
            loadUserState();
            return;
        }

        const txBtn = target.closest("[data-tx-action]");
        if (txBtn) {
            const action = txBtn.dataset.txAction;
            const txId = txBtn.dataset.txId;

            if (action === "check" && txId) {
                checkTransactionStatus(txId);
            } else if (action === "cancel" && txId) {
                cancelPendingTransaction(txId);
            } else if (action === "retry") {
                if (currentUserIsPremium) {
                    renderAlreadyPremium(content);
                } else {
                    renderCheckout(content);
                }
            }
            return;
        }

        const button = target.closest("[data-demo-status]");
        if (!button || !demoMode) return;

        switch (button.dataset.demoStatus) {
            case "pending":
                renderPending(content, selectedMethod, demoMode);
                break;
            case "success":
                renderSuccess(content, selectedMethod, demoMode);
                break;
            case "failed":
                renderFailed(content, selectedMethod, demoMode);
                break;
            case "checkout":
                renderCheckout(content);
                break;
            default:
                break;
        }
    };

    content.addEventListener("click", handleActionClick);
    historyContainer?.addEventListener("click", handleActionClick);

    // 4. EVENT KEYDOWN
    content.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && content.querySelector(".premium-payment-modal")) {
            renderCheckout(content);
        }
    });

    loadUserState();
}
