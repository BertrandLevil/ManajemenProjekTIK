Database ComicID
================

Gunakan file `comicid.sql` sebagai skema utama database `comicid`. File ini membuat/memilih database `comicid` dan berisi seluruh tabel aplikasi.

Kolom foto profil sudah menjadi bagian dari tabel akun `pengguna`:
- `foto_profil` (`LONGBLOB`) menyimpan byte gambar.
- `foto_profil_mime` (`VARCHAR(50)`) menyimpan MIME type gambar.

Tidak ada tabel `profil`, folder penyimpanan foto profil, atau folder/skrip migrasi terpisah. Backend langsung membaca dan menulis kolom pada tabel `pengguna`.
