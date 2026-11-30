const API_BASE =
    window.location.protocol === "file:"
        ? "http://localhost:8080"
        : "";

const DEFAULT_AVATAR = "../assets/default-avatar.png";

export function frontProfile() {
    const app = document.getElementById("app");
    if (!app) return;

    const email = localStorage.getItem("comicid_logged_in_email");
    const userId = parseInt(
        localStorage.getItem("comicid_user_id") || "0",
        10
    );

    if (!userId || userId <= 0) {
        window.location.href = "login.html";
        return;
    }

    app.innerHTML = `
        <main class="profile-page">
            <button
                type="button"
                class="theme-toggle"
                id="theme-toggle"
                aria-label="Ganti tema"
                title="Ganti tema"
            >
                <span class="theme-icon"></span>
            </button>

            <section class="profile-card">
                <a class="profile-back" href="home.html">
                    &larr; Kembali ke Beranda
                </a>

                <h1>Profil Saya</h1>
                <p class="auth-description">
                    Kelola foto profil dan nama pengguna kamu.
                </p>

                <div class="profile-photo-section">
                    <img
                        id="profile-preview"
                        class="profile-page-avatar"
                        src="${DEFAULT_AVATAR}"
                        alt="Foto profil"
                    >

                    <label
                        for="profile-photo-input"
                        class="profile-photo-label"
                    >
                        Ganti Foto Profil
                    </label>

                    <button
                        type="button"
                        id="remove-profile-photo"
                        class="profile-logout"
                    >
                        Hapus Foto Profil
                    </button>

                    <input
                        id="profile-photo-input"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        hidden
                    >

                    <p class="profile-hint">
                        Format JPG, PNG, atau WEBP. Maksimal 1 MB.
                    </p>
                </div>

                <form id="profile-form" class="auth-form" novalidate>
                    <label for="profile-username">
                        Nama pengguna
                    </label>

                    <input
                        id="profile-username"
                        type="text"
                        minlength="3"
                        maxlength="30"
                        placeholder="Memuat nama pengguna..."
                        required
                        disabled
                    >

                    <p
                        id="profile-message"
                        class="auth-message"
                        role="alert"
                        hidden
                    ></p>

                    <button
                        type="submit"
                        class="signup-button auth-submit"
                        id="profile-save"
                        disabled
                    >
                        Simpan Perubahan
                    </button>

                    <button
                        type="button"
                        id="profile-logout"
                        class="profile-logout"
                    >
                        Logout
                    </button>
                </form>
            </section>
        </main>
    `;

    const form = document.getElementById("profile-form");
    const message = document.getElementById("profile-message");
    const usernameInput = document.getElementById("profile-username");
    const saveButton = document.getElementById("profile-save");
    const photoInput = document.getElementById("profile-photo-input");
    const preview = document.getElementById("profile-preview");
    const removePhotoButton = document.getElementById(
        "remove-profile-photo"
    );

    function showMessage(text) {
        message.textContent = text;
        message.hidden = false;
    }

    function hideMessage() {
        message.textContent = "";
        message.hidden = true;
    }

    async function getJSON(url, options = {}) {
        const response = await fetch(url, options);

        let data;

        try {
            data = await response.json();
        } catch {
            throw new Error("Respons server tidak valid.");
        }

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Permintaan ke server gagal."
            );
        }

        return data;
    }

    async function loadUserProfile() {
        try {
            const data = await getJSON(
                `${API_BASE}/api/user/profile?id=${userId}`
            );

            if (!data.data) {
                throw new Error("Data profil tidak ditemukan.");
            }

            usernameInput.value = data.data.username || "";
            usernameInput.disabled = false;
            saveButton.disabled = false;

        } catch (error) {
            console.error("Gagal mengambil profil:", error);
            showMessage(
                error.message || "Gagal mengambil data profil."
            );
        }
    }

    async function loadProfileAvatar() {
        try {
            const data = await getJSON(
                `${API_BASE}/api/user/avatar?user_id=${userId}`
            );

            preview.src = data.path_file || DEFAULT_AVATAR;

            if (!data.is_custom) {
                preview.src = DEFAULT_AVATAR;
            }

        } catch (error) {
            console.error("Gagal mengambil avatar:", error);
            preview.src = DEFAULT_AVATAR;
        }
    }

    removePhotoButton.addEventListener("click", async () => {
        hideMessage();
        removePhotoButton.disabled = true;

        try {
            await getJSON(
                `${API_BASE}/api/user/avatar?user_id=${userId}`,
                { method: "DELETE" }
            );

            preview.src = DEFAULT_AVATAR;
            photoInput.value = "";

            showMessage(
                "Foto profil berhasil dikembalikan ke foto default."
            );

        } catch (error) {
            console.error("Gagal menghapus avatar:", error);
            showMessage(
                error.message || "Gagal menghapus foto profil."
            );

        } finally {
            removePhotoButton.disabled = false;
        }
    });

    
photoInput.addEventListener("change", () => {
    const file = photoInput.files?.[0];
    if (!file) return;

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
        showMessage("Format foto harus JPG, PNG, atau WEBP.");
        photoInput.value = "";
        return;
    }

    if (file.size > 1024 * 1024) {
        showMessage("Ukuran foto maksimal 1 MB.");
        photoInput.value = "";
        return;
    }

    const reader = new FileReader();

    reader.onload = () => {
        if (typeof reader.result !== "string") {
            showMessage("Foto gagal dibaca.");
            return;
        }

        preview.src = reader.result;
        showMessage("Pratinjau foto berhasil diperbarui.");
    };

    reader.onerror = () => {
        showMessage("Foto gagal dibaca. Silakan coba lagi.");
        photoInput.value = "";
    };

    reader.readAsDataURL(file);
});


    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        hideMessage();

        const newUsername = usernameInput.value.trim();

        if (newUsername.length < 3) {
            showMessage("Username minimal 3 karakter.");
            return;
        }

        if (newUsername.length > 30) {
            showMessage("Username maksimal 30 karakter.");
            return;
        }

        saveButton.disabled = true;

        try {
            await getJSON(`${API_BASE}/api/user/profile`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    id: userId,
                    username: newUsername,
                    email: email
                })
            });

            showMessage("Username berhasil diperbarui.");

        } catch (error) {
            console.error("Gagal memperbarui profil:", error);
            showMessage(
                error.message || "Gagal memperbarui username."
            );

        } finally {
            saveButton.disabled = false;
        }
    });

    document
        .getElementById("profile-logout")
        .addEventListener("click", async () => {
            try {
                await fetch(`${API_BASE}/api/logout`, {
                    method: "POST"
                });
            } catch (error) {
                console.warn("Request logout gagal:", error);
            }

            localStorage.removeItem("comicid_logged_in");
            localStorage.removeItem("comicid_logged_in_email");
            localStorage.removeItem("comicid_user_id");
            localStorage.removeItem("comicid_logged_in_role");

            window.location.href = "home.html";
        });

    loadUserProfile();
    loadProfileAvatar();
}