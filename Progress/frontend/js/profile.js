function escapeProfileValue(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

export function frontProfile() {
    const app = document.getElementById("app");
    if (!app) return;

    const email = localStorage.getItem("comicid_logged_in_email");
    const userId = parseInt(localStorage.getItem("comicid_user_id") || "0", 10);
    const username = localStorage.getItem(`comicid_username_${email}`) || "Pengguna ComicID";
    const photo = localStorage.getItem(`comicid_profile_photo_${email}`
        ) || "../assets/default-avatar.png";

    // Ambil foto profil terbaru dari backend database ComicID (tabel profil)
    if (userId > 0) {
        const apiBase = window.location.origin.startsWith("http") ? "" : "http://localhost:8080";
        fetch(`${apiBase}/api/user/avatar?user_id=${userId}`)
            .then(res => res.json())
            .then(data => {
                if (data && data.success && data.path_file) {
                    const previewEl = document.getElementById("profile-preview");
                    if (previewEl && data.path_file !== previewEl.src) {
                        previewEl.src = data.path_file;
                        if (data.is_custom) {
                            localStorage.setItem(`comicid_profile_photo_${email}`, data.path_file);
                        }
                    }
                }
            })
            .catch(err => console.warn("Sinkronisasi avatar profil gagal:", err));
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
                        src="${photo}"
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
                        value="${escapeProfileValue(username)}"
                        minlength="3"
                        maxlength="30"
                        placeholder="Masukkan nama pengguna"
                        required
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
    const photoInput = document.getElementById("profile-photo-input");
    const preview = document.getElementById("profile-preview");
    const removePhotoButton = document.getElementById("remove-profile-photo");

    removePhotoButton.addEventListener("click", async () => {
        const email = localStorage.getItem("comicid_logged_in_email");
        const userId = parseInt(localStorage.getItem("comicid_user_id") || "0", 10);

        localStorage.removeItem(`comicid_profile_photo_${email}`);
        preview.src = "../assets/default-avatar.png";
        photoInput.value = "";

        if (userId > 0) {
            try {
                const apiBase = window.location.origin.startsWith("http") ? "" : "http://localhost:8080";
                await fetch(`${apiBase}/api/user/avatar?user_id=${userId}`, { method: "DELETE" });
            } catch (err) {
                console.warn("Gagal menghapus avatar di server:", err);
            }
        }

        showMessage("Foto profil dikembalikan ke foto default.");
    });

    function showMessage(text) {
        message.textContent = text;
        message.hidden = false;
    }

    photoInput.addEventListener("change", () => {
        const file = photoInput.files[0];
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

        reader.onload = async () => {
            try {
                const email = localStorage.getItem("comicid_logged_in_email");
                const userId = parseInt(localStorage.getItem("comicid_user_id") || "0", 10);
                localStorage.setItem(`comicid_profile_photo_${email}`, reader.result);

                preview.src = reader.result;

                if (userId > 0) {
                    const apiBase = window.location.origin.startsWith("http") ? "" : "http://localhost:8080";
                    fetch(`${apiBase}/api/user/avatar`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ user_id: userId, path_file: reader.result })
                    }).catch(err => console.warn("Gagal simpan foto ke server:", err));
                }

                showMessage("Foto profil berhasil diganti.");
            } catch {
                showMessage(
                    "Foto gagal disimpan. Coba gambar yang lebih kecil."
                );
            }
        };

        reader.readAsDataURL(file);
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        message.hidden = true;

        const newUsername = document
            .getElementById("profile-username")
            .value.trim();

        if (newUsername.length < 3) {
            showMessage("Username minimal 3 karakter.");
            return;
        }

        if (newUsername.length > 30) {
            showMessage("Username maksimal 30 karakter.");
            return;
        }

        const email = localStorage.getItem("comicid_logged_in_email");
        const userId = parseInt(localStorage.getItem("comicid_user_id") || "0", 10);

        try {
            const apiBase = window.location.origin.startsWith("http") ? "" : "http://localhost:8080";
            if (userId > 0) {
                await fetch(`${apiBase}/api/user/profile`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ id: userId, username: newUsername, email: email })
                });
            }
        } catch (err) {
            console.warn("Gagal sinkronisasi ke server:", err);
        }

        localStorage.setItem(`comicid_username_${email}`, newUsername);
        showMessage("Username berhasil diperbarui.");
    });

    document
        .getElementById("profile-logout")
        .addEventListener("click", async () => {
            try {
                const apiBase = window.location.origin.startsWith("http") ? "" : "http://localhost:8080";
                await fetch(`${apiBase}/api/logout`, { method: "POST" });
            } catch (err) {
                console.warn("Gagal request logout ke server:", err);
            }
            localStorage.removeItem("comicid_logged_in");
            localStorage.removeItem("comicid_logged_in_email");
            localStorage.removeItem("comicid_user_id");
            localStorage.removeItem("comicid_logged_in_role");
            window.location.href = "home.html";
        });
}