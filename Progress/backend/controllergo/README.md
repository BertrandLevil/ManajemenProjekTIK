# ComicID Backend (Golang)

Implementasi backend ComicID menggunakan bahasa pemrograman **Go (Golang)** yang menyediakan endpoint REST API untuk seluruh fitur aplikasi dan terhubung ke database MySQL `comicid`.

## Arsitektur Berkas
- **`database.go`**: Manajemen koneksi MySQL/MariaDB (Laragon) ke database `comicid`. Foto profil dan nama pengguna disimpan pada tabel `pengguna` yang sama.
- **`models.go` & `extra_models.go`**: Struktur entitas `User`, `Admin`, `Author`, `Pembaca`, `Komik`, `Bab`, `Kategori`, `Review`, `Bookmark`, `Histori`, dan `Transaksi`.
- **`controller.go` & `feature_controllers.go`**: Controller fitur ComicID. Nama controller utama diselaraskan dengan participant pada sequence diagram SRS.
- **`sequence_handlers.go`**: Handler untuk analisis, rekomendasi, dan logout; alur analisis/logout dipasang melalui `AnalisisController` dan `UserController`.
- **`handlers.go` & `feature_handlers.go`**: HTTP Handlers untuk seluruh endpoint REST API dan serving static web files.
- **`main.go`**: Entry point server backend di port 8080.
- **`run-backend.bat`**: Script runner backend.

## Pemetaan Controller terhadap Sequence Diagram SRS (Bagian 3.2.3)

| Sequence diagram | Nama participant controller di SRS | Struct Go yang digunakan |
|---|---|---|
| Register User | `RegisterController` | `RegisterController` |
| Login User | `UserController` | `UserController` |
| Mengelola Pembayaran | `ProsesPembayaranController` | `ProsesPembayaranController` |
| Manajemen Data Komik | `KomikController` | `KomikController` |
| Manajemen Kategori | `KategoriController` | `KategoriController` |
| Manajemen Rate/Komentar | `KomentarController` | `KomentarController` |
| Manajemen User | `UserController` | `UserController` |
| Manajemen Analisis | `AnalisisController` | `AnalisisController` |
| LogOut | `UserController` | `UserController` |

`UserController` dipakai bersama untuk login, manajemen user, dan logout, sesuai nama participant yang berulang di diagram. Nama lama `LoginController`, `KomentarRatingController`, dan `PembayaranController` hanya dipertahankan sebagai compatibility facade/alias untuk kode atau test lama; wiring aplikasi utama menggunakan nama sesuai SRS.

**Catatan arsitektur:** penyelarasan ini memastikan nama controller dan wiring HTTP sesuai participant controller pada diagram. Sebagian method controller yang sudah ada masih menjalankan query database secara langsung; pemisahan penuh `Controller → Service → Database` seperti lifeline pada diagram belum selesai pada perubahan ini.

## Endpoint API yang Disediakan
- **Autentikasi & Health**:
  - `POST /api/login`: Login akun pengguna (mengembalikan data role, email, username, dan id pengguna).
  - `POST /api/register`: Pendaftaran pengguna baru.
  - `GET /api/health`: Status backend dan konektivitas database MySQL.
  - `POST /api/logout`: Mengakhiri alur logout sisi API (status login frontend saat ini disimpan di localStorage).
  - `GET /api/recommendations?user_id=1&limit=8`: Rekomendasi berdasarkan kategori dari histori baca; fallback ke rating tertinggi.
  - `GET /api/admin/analysis?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD`: Ringkasan laporan untuk dashboard Admin.
  - `GET /api/admin/analysis?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD&format=csv`: Ekspor ringkasan laporan CSV.
- **Pengguna & Profil**:
  - `GET /api/user/profile`: Mengambil profil user berdasarkan email/id.
  - `PUT /api/user/profile`: Memperbarui data pengguna.
  - `GET /api/user/avatar?user_id=1`: Mengambil foto profil pengguna.
  - `POST /api/user/avatar`: Upload foto dengan `multipart/form-data` (`user_id` dan file `photo`); format JPG/PNG/WEBP, maksimal 1 MB.
  - `DELETE /api/user/avatar?user_id=1`: Menghapus foto profil dan mengembalikan avatar default.
  - Foto profil disimpan sebagai data BLOB (`foto_profil`) pada baris pengguna di tabel `pengguna`, bersama username dan data akun lain. Format gambar disimpan pada kolom `foto_profil_mime`. Tidak ada tabel profil, folder foto profil, maupun skrip migrasi terpisah.
  - Kedua kolom foto didefinisikan langsung di skema utama `database/comicid.sql`. Backend mengasumsikan skema database sudah diimpor dan tidak mengubah struktur database saat startup.
  - `GET /api/admin/users`: Daftar seluruh pengguna (Admin User Management).
  - `POST /api/admin/users`: Tambah akun pengguna baru oleh Admin.
  - `PUT /api/admin/users`: Update role / status premium akun oleh Admin.
  - `DELETE /api/admin/users`: Hapus akun oleh Admin.
- **Komik**:
  - `GET /api/comics`: List komik dengan fitur filter kategori, search query, dan sorting.
  - `GET /api/comics/detail`: Detail lengkap komik beserta bab dan kategorinya.
  - `POST /api/comics`: Tambah komik baru oleh Kreator/Author.
  - `PUT /api/comics/detail`: Update metadata komik.
  - `POST /api/comics/status`: Aktifkan/nonaktifkan komik milik kreator tanpa menghapus komik maupun chapter; body memuat `id`, `creator_id`, dan `is_active`.
  - `DELETE /api/comics/detail`: Tidak diizinkan (405); komik harus dinonaktifkan melalui endpoint status.
  - Daftar publik dan rekomendasi hanya menampilkan komik aktif; `GET /api/comics?creator_id=...` menyertakan seluruh komik milik kreator untuk dikelola; `GET /api/comics/detail` tetap menyertakan `is_active` agar pembaca melihat status Nonaktif.
  - `POST /api/comics/verify`: Admin memverifikasi kelayakan komik.
  - `GET /api/comics/stats`: Statistik komik atau kreator.
- **Bab / Chapter**:
  - `GET /api/chapters`: Daftar bab per komik aktif; kreator pemilik dapat menyertakan `creator_id` untuk mengelola chapter komik nonaktif.
  - `GET /api/chapters/detail`: Detail dan konten bab komik.
  - `POST /api/chapters`: Tambah chapter baru.
  - `PUT /api/chapters/detail`: Update data bab.
  - `DELETE /api/chapters/detail`: Hapus bab.
- **Kategori**:
  - `GET /api/categories`: Daftar semua kategori.
  - `GET /api/categories/detail`: Detail satu kategori.
  - `POST /api/categories`: Tambah kategori baru.
  - `PUT /api/categories/detail`: Ubah nama kategori.
  - `DELETE /api/categories/detail`: Hapus kategori.
- **Ulasan & Rating**:
  - `GET /api/reviews`: Ulasan dan rating per komik.
  - `POST /api/reviews`: Kirim komentar dan rating (otomatis update rata-rata rating komik di database).
  - `DELETE /api/reviews/detail`: Hapus ulasan.
  - `GET /api/author/reviews`: Feedback pembaca untuk seluruh karya Author.
- **Bookmark & Histori**:
  - `GET /api/bookmarks`: Daftar bookmark pengguna.
  - `POST /api/bookmarks`: Tambah komik ke bookmark.
  - `DELETE /api/bookmarks`: Hapus dari bookmark.
  - `GET /api/history`: Riwayat membaca komik.
  - `POST /api/history`: Rekam bab yang sedang dibaca.
  - `DELETE /api/history`: Hapus riwayat baca.
- **Pembayaran & Premium**:
  - `POST /api/payment/checkout`: Membuat transaksi demo Premium berstatus `Menunggu`. Harga ditetapkan backend sebesar Rp30.000; nominal dari browser tidak dipakai.
  - `POST /api/payment/process`: Mengembalikan `501 Not Implemented` sampai integrasi gateway dan validasi callback tersedia. Browser tidak dapat mengonfirmasi pembayaran.
  - `GET /api/payment/history`: Riwayat transaksi user; transaksi hanya dapat dibatalkan saat masih `Menunggu`.
  - `GET /api/admin/transactions`: Daftar transaksi untuk panel Admin.
  - `PUT /api/admin/transactions`: Keputusan demo Admin mengubah transaksi `Menunggu` menjadi `Berhasil` atau `Gagal`; status final tidak dapat ditimpa. Penolakan wajib menyertakan alasan.
- **Royalti Kreator**:
  - `GET /api/royalty/config?date=YYYY-MM-DD`: Tarif royalti yang berlaku pada tanggal tertentu untuk analisis kreator.
  - `GET /api/admin/royalty-config?admin_id=<id>`: Tarif yang sedang berlaku dan riwayat versi untuk panel Admin.
  - `PUT /api/admin/royalty-config`: Menambahkan versi tarif dengan RPM, bonus bookmark, persentase bagi hasil, dan tanggal mulai berlaku. Tanggal lampau ditolak; versi sebelumnya tetap tersimpan.
  - Konfigurasi awal Rp12.000 RPM, Rp250 per bookmark, dan bagi hasil 70% dibuat saat backend pertama kali membuka skema.
- **Static Web**:
  - `GET /`: Melayani aplikasi frontend (akses via `http://localhost:8080/`).

## Cara Menyiapkan dan Menjalankan
1. Pastikan database `comicid` sudah tersedia di MySQL/MariaDB. Skema utama berada di `database/comicid.sql`; file ini membuat/memilih database `comicid` dan mendefinisikan kolom foto profil langsung di tabel `pengguna`.
2. Pastikan struktur database yang sudah ada memiliki kolom `pengguna.foto_profil` (LONGBLOB) dan `pengguna.foto_profil_mime` (VARCHAR(50)). Jika database lokal masih memakai skema lama, perbarui struktur tabel `pengguna` sekali melalui phpMyAdmin sebelum menjalankan backend.
3. Pastikan **Laragon** (atau MySQL server) sudah dijalankan (*Start All*).
4. Jalankan berkas `run-backend.bat` di dalam folder ini, atau jalankan perintah:
   ```bash
   go run .
   ```
5. Buka browser pada `http://localhost:8080/`.


## Catatan kesesuaian SRS dan batas implementasi
- Endpoint analisis memakai rentang tanggal untuk ulasan dan transaksi. Total pengguna dan komik adalah total keseluruhan karena skema SQL saat ini belum memiliki kolom tanggal pendaftaran/pembuatan.
- Rekomendasi memakai kesamaan kategori dari histori baca; jika pengguna belum memiliki histori, sistem mengurutkan berdasarkan rating.
- Alur logout frontend saat ini memakai `localStorage`, bukan session/token server. Endpoint logout melengkapi kontrak API tetapi belum mencabut token server.
- Pembayaran saat ini hanya pencatatan dan verifikasi manual Premium untuk demo. SRS FR-10 juga menyebut top up, tetapi belum ada saldo/wallet atau ledger top up. FR-10 baru terpenuhi sebagian; NFR-04 dan use case pembayaran yang mensyaratkan API pihak ketiga, callback, serta validasi status belum terpenuhi. Jangan tampilkan nominal transaksi berhasil sebagai pendapatan aktual.
- Premium hanya diaktifkan ketika transaksi demo disetujui Admin. Endpoint `/api/payment/process` sengaja menolak konfirmasi dari browser sampai integrasi gateway nyata tersedia.
- Tarif royalti disimpan sebagai versi konfigurasi dan dipakai berdasarkan tanggal akhir periode analisis. Panel ini mengatur tarif estimasi; belum ada ledger royalti, pencatatan saldo, atau proses payout.
- Skema akun hanya menyimpan `is_premium` tanpa tanggal kedaluwarsa. UI tidak menjanjikan langganan 30 hari; masa berlaku/renewal perlu dirancang jika produk menetapkan Premium sebagai membership berbatas waktu.
- Identitas login belum terikat ke sesi server: endpoint transaksi dan pengaturan royalti masih menerima id user/Admin dari request; pemeriksaan role berdasarkan `admin_id` bukan autentikasi pemanggil. Riwayat/keputusan transaksi dan perubahan tarif tidak aman untuk data publik atau uang nyata. Jangan deploy backend ini ke internet atau gunakan untuk transaksi sungguhan sebelum autentikasi sesi dan otorisasi server-side tersedia.
