package main

import (
	"database/sql"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

var configuredStorageDir string

func resolveStorageDirForCovers() string {
	if configuredStorageDir != "" {
		return configuredStorageDir
	}
	cwd, _ := os.Getwd()
	candidates := []string{
		filepath.Join(cwd, "..", "storage"),
		filepath.Join(cwd, "backend", "storage"),
		filepath.Join(cwd, "Progress", "backend", "storage"),
	}
	for _, cand := range candidates {
		if info, err := os.Stat(cand); err == nil && info.IsDir() {
			return cand
		}
	}
	return filepath.Join(cwd, "..", "storage")
}

func persistCoverDataURLIfNeeded(cover string) string {
	return persistDataURLImage(cover, "covers", "cover", 255)
}

func persistDataURLImage(raw, subdir, prefix string, maxPlainLen int) string {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return ""
	}
	if !strings.HasPrefix(raw, "data:image/") {
		if maxPlainLen > 0 && len(raw) > maxPlainLen {
			return raw[:maxPlainLen]
		}
		return raw
	}

	commaIdx := strings.Index(raw, ",")
	if commaIdx <= 0 {
		return ""
	}
	meta := strings.ToLower(raw[:commaIdx])
	if !strings.Contains(meta, ";base64") {
		return ""
	}

	ext := ""
	switch {
	case strings.Contains(meta, "image/png"):
		ext = ".png"
	case strings.Contains(meta, "image/jpeg"), strings.Contains(meta, "image/jpg"):
		ext = ".jpg"
	case strings.Contains(meta, "image/webp"):
		ext = ".webp"
	case strings.Contains(meta, "image/avif"):
		ext = ".avif"
	default:
		return ""
	}

	rawBytes, err := base64.StdEncoding.DecodeString(raw[commaIdx+1:])
	if err != nil || len(rawBytes) == 0 || len(rawBytes) > 10<<20 {
		return ""
	}

	targetDir := filepath.Join(resolveStorageDirForCovers(), subdir)
	if err := os.MkdirAll(targetDir, 0755); err != nil {
		return ""
	}
	fileName := fmt.Sprintf("%s_%d%s", prefix, time.Now().UnixNano(), ext)
	targetPath := filepath.Join(targetDir, fileName)
	if err := os.WriteFile(targetPath, rawBytes, 0644); err != nil {
		return ""
	}
	return "/storage/" + subdir + "/" + fileName
}

func normalizeJSONField(value string) interface{} {
	value = strings.TrimSpace(value)
	if value == "" {
		return nil
	}
	if json.Valid([]byte(value)) {
		return value
	}
	items := strings.Split(value, ",")
	clean := make([]string, 0, len(items))
	for _, item := range items {
		if item = strings.TrimSpace(item); item != "" {
			clean = append(clean, item)
		}
	}
	encoded, err := json.Marshal(clean)
	if err != nil {
		return nil
	}
	return string(encoded)
}

type KategoriController struct{}

var kategoriSchemaMu sync.Mutex

func NewKategoriController() *KategoriController {
	return &KategoriController{}
}

func normalizeCategoryType(raw string) (string, error) {
	t := strings.ToLower(strings.TrimSpace(raw))
	if t == "" {
		return "genre", nil
	}
	if t == "format" || t == "genre" {
		return t, nil
	}
	return "", errors.New("Tipe kategori harus 'format' atau 'genre'.")
}

func ensureKategoriSchema(conn *sql.DB) error {
	kategoriSchemaMu.Lock()
	defer kategoriSchemaMu.Unlock()

	checkCol := func(col string) (bool, error) {
		var cnt int
		err := conn.QueryRow(
			`SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
			 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'kategori' AND COLUMN_NAME = ?`,
			col,
		).Scan(&cnt)
		return cnt > 0, err
	}

	hasTipe, err := checkCol("tipe")
	if err != nil {
		return err
	}
	justMigrated := false
	if !hasTipe {
		if _, err := conn.Exec(`ALTER TABLE kategori ADD COLUMN tipe ENUM('format','genre') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'genre' AFTER nama_kategori`); err != nil {
			return err
		}
		justMigrated = true
	}

	hasDesc, err := checkCol("deskripsi")
	if err != nil {
		return err
	}
	if !hasDesc {
		if _, err := conn.Exec(`ALTER TABLE kategori ADD COLUMN deskripsi VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL AFTER tipe`); err != nil {
			return err
		}
	}

	hasActive, err := checkCol("is_active")
	if err != nil {
		return err
	}
	if !hasActive {
		if _, err := conn.Exec(`ALTER TABLE kategori ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1 AFTER deskripsi`); err != nil {
			return err
		}
	}

	// Seed default comic formats (Manhwa, Manhua, Manga, Komik, Comic) on first setup
	var formatCount int
	if err := conn.QueryRow("SELECT COUNT(*) FROM kategori WHERE tipe = 'format'").Scan(&formatCount); err == nil && formatCount == 0 {
		defaultFormats := []struct {
			name string
			desc string
		}{
			{"Komik", "Komik karya kreator lokal Indonesia dengan beragam gaya visual."},
			{"Manga", "Komik asal Jepang dengan gaya panel khas dan alur baca tradisional."},
			{"Manhwa", "Komik asal Korea Selatan, umumnya full color dan format scroll vertikal."},
			{"Manhua", "Komik asal Tiongkok dengan ilustrasi penuh warna dan tema khas."},
			{"Comic", "Komik bergaya barat atau adaptasi lintas media."},
		}
		for _, f := range defaultFormats {
			var existingID int
			err := conn.QueryRow("SELECT id_kategori FROM kategori WHERE LOWER(nama_kategori) = LOWER(?) LIMIT 1", f.name).Scan(&existingID)
			if errors.Is(err, sql.ErrNoRows) {
				_, _ = conn.Exec("INSERT INTO kategori (nama_kategori, tipe, deskripsi, is_active) VALUES (?, 'format', ?, 1)", f.name, f.desc)
			} else if err == nil {
				_, _ = conn.Exec("UPDATE kategori SET tipe = 'format', deskripsi = COALESCE(NULLIF(deskripsi, ''), ?) WHERE id_kategori = ?", f.desc, existingID)
			}
		}
	}

	if justMigrated {
		defaultGenres := []struct {
			name string
			desc string
		}{
			{"Action", "Cerita penuh pertarungan, aksi cepat, dan konflik intens."},
			{"Adventure", "Perjalanan tokoh menjelajahi dunia dan tantangan baru."},
			{"Fantasy", "Dunia imajinatif dengan sihir, makhluk mitos, atau kekuatan supranatural."},
			{"Romance", "Kisah percintaan dan hubungan emosional antar tokoh."},
			{"Comedy", "Cerita ringan yang mengutamakan humor dan situasi lucu."},
			{"Sci-Fi", "Konsep futuristik, teknologi canggih, atau eksplorasi luar angkasa."},
			{"Slice of Life", "Potongan kehidupan sehari-hari yang dekat dengan realitas."},
			{"Historical", "Berlatar sejarah, kerajaan, atau era masa lampau."},
			{"Horror", "Nuansa mencekam, teror psikologis, atau elemen supranatural gelap."},
			{"Mystery", "Teka-teki, investigasi, dan rahasia yang harus dipecahkan."},
			{"Supernatural", "Fenomena gaib, kekuatan mistis, atau dunia di luar nalar."},
			{"Thriller", "Ketegangan tinggi, intrik, dan alur penuh kejutan."},
			{"Shoujo", "Kisah berfokus pada romansa, emosi, dan relasi karakter."},
			{"Shounen", "Cerita penuh semangat, persahabatan, dan perkembangan kekuatan."},
		}
		for _, g := range defaultGenres {
			var existingID int
			err := conn.QueryRow("SELECT id_kategori FROM kategori WHERE LOWER(nama_kategori) = LOWER(?) LIMIT 1", g.name).Scan(&existingID)
			if errors.Is(err, sql.ErrNoRows) {
				_, _ = conn.Exec("INSERT INTO kategori (nama_kategori, tipe, deskripsi, is_active) VALUES (?, 'genre', ?, 1)", g.name, g.desc)
			}
		}
	}

	return nil
}

func computeCategoryComicCounts(conn *sql.DB, items []KategoriModel) {
	if len(items) == 0 {
		return
	}

	// Track distinct comic IDs per category ID to avoid double-counting.
	usage := make(map[int]map[int]struct{}, len(items))
	byFormatName := make(map[string][]int)
	byAnyName := make(map[string][]int)
	for _, it := range items {
		usage[it.IdKategori] = make(map[int]struct{})
		key := strings.ToLower(strings.TrimSpace(it.NamaKategori))
		byAnyName[key] = append(byAnyName[key], it.IdKategori)
		if it.Tipe == "format" {
			byFormatName[key] = append(byFormatName[key], it.IdKategori)
		}
	}

	// 1. Relations from komik_kategori junction table
	kkRows, err := conn.Query("SELECT id_kategori, id_komik FROM komik_kategori")
	if err == nil {
		defer kkRows.Close()
		for kkRows.Next() {
			var katID, komikID int
			if scanErr := kkRows.Scan(&katID, &komikID); scanErr == nil {
				if set, ok := usage[katID]; ok {
					set[komikID] = struct{}{}
				}
			}
		}
	}

	// 2. Direct category & JSON genre columns on komik table
	kRows, err := conn.Query("SELECT id, COALESCE(category, ''), COALESCE(CAST(genre AS CHAR), '') FROM komik")
	if err == nil {
		defer kRows.Close()
		for kRows.Next() {
			var komikID int
			var catRaw, genreRaw string
			if scanErr := kRows.Scan(&komikID, &catRaw, &genreRaw); scanErr != nil {
				continue
			}

			catKey := strings.ToLower(strings.TrimSpace(catRaw))
			if catKey != "" {
				ids := byFormatName[catKey]
				if len(ids) == 0 {
					ids = byAnyName[catKey]
				}
				for _, id := range ids {
					usage[id][komikID] = struct{}{}
				}
			}

			genreTrim := strings.TrimSpace(genreRaw)
			if genreTrim != "" {
				var genres []string
				if err := json.Unmarshal([]byte(genreTrim), &genres); err != nil {
					for _, part := range strings.Split(genreTrim, ",") {
						if p := strings.TrimSpace(part); p != "" {
							genres = append(genres, p)
						}
					}
				}
				for _, g := range genres {
					gKey := strings.ToLower(strings.TrimSpace(g))
					for _, id := range byAnyName[gKey] {
						usage[id][komikID] = struct{}{}
					}
				}
			}
		}
	}

	for i := range items {
		items[i].ComicCount = len(usage[items[i].IdKategori])
	}
}

func (c *KategoriController) RequestKategori(tipeFilter string, activeOnly bool) ([]KategoriModel, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("KategoriController", "RequestKategori", "ERROR", "Koneksi database gagal: %v", err)
		return nil, err
	}
	if err := ensureKategoriSchema(conn); err != nil {
		LogStatus("KategoriController", "RequestKategori", "ERROR", "Gagal memverifikasi skema kategori: %v", err)
		return nil, err
	}

	query := "SELECT id_kategori, nama_kategori, tipe, COALESCE(deskripsi, ''), is_active FROM kategori WHERE 1=1"
	var params []interface{}
	if tf := strings.ToLower(strings.TrimSpace(tipeFilter)); tf == "format" || tf == "genre" {
		query += " AND tipe = ?"
		params = append(params, tf)
	}
	if activeOnly {
		query += " AND is_active = 1"
	}
	query += " ORDER BY CASE WHEN tipe = 'format' THEN 0 ELSE 1 END, nama_kategori ASC"

	rows, err := conn.Query(query, params...)
	if err != nil {
		LogStatus("KategoriController", "RequestKategori", "ERROR", "Gagal query kategori: %v", err)
		return nil, err
	}
	defer rows.Close()

	list := make([]KategoriModel, 0)
	for rows.Next() {
		var k KategoriModel
		var isActiveInt int
		if err := rows.Scan(&k.IdKategori, &k.NamaKategori, &k.Tipe, &k.Deskripsi, &isActiveInt); err != nil {
			LogStatus("KategoriController", "RequestKategori", "ERROR", "Gagal scan kategori: %v", err)
			return nil, err
		}
		k.IsActive = isActiveInt == 1
		list = append(list, k)
	}

	computeCategoryComicCounts(conn, list)
	LogStatus("KategoriController", "RequestKategori", "SUCCESS", "Berhasil mengambil %d kategori", len(list))
	return list, nil
}

func (c *KategoriController) AmbilKategoriById(id int) (*KategoriModel, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("KategoriController", "GetKategoriById", "ERROR", "Koneksi database gagal: %v", err)
		return nil, err
	}
	if err := ensureKategoriSchema(conn); err != nil {
		LogStatus("KategoriController", "GetKategoriById", "ERROR", "Gagal memverifikasi skema kategori: %v", err)
		return nil, err
	}

	var k KategoriModel
	var isActiveInt int
	err = conn.QueryRow(
		"SELECT id_kategori, nama_kategori, tipe, COALESCE(deskripsi, ''), is_active FROM kategori WHERE id_kategori = ?",
		id,
	).Scan(&k.IdKategori, &k.NamaKategori, &k.Tipe, &k.Deskripsi, &isActiveInt)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			LogStatus("KategoriController", "GetKategoriById", "NOT_FOUND", "Kategori ID %d tidak ditemukan", id)
			return nil, nil
		}
		LogStatus("KategoriController", "GetKategoriById", "ERROR", "Gagal query kategori ID %d: %v", id, err)
		return nil, err
	}
	k.IsActive = isActiveInt == 1
	single := []KategoriModel{k}
	computeCategoryComicCounts(conn, single)
	k = single[0]
	LogStatus("KategoriController", "GetKategoriById", "SUCCESS", "Berhasil mengambil kategori ID %d ('%s')", id, k.NamaKategori)
	return &k, nil
}

func (c *KategoriController) SubmitData(nama, tipe, deskripsi string, isActive bool) (bool, error) {
	nama = strings.TrimSpace(nama)
	deskripsi = strings.TrimSpace(deskripsi)
	if nama == "" {
		LogStatus("KategoriController", "SubmitData", "FAILED", "Nama kategori tidak boleh kosong")
		return false, errors.New("Nama kategori tidak boleh kosong.")
	}
	if len([]rune(nama)) > 80 {
		return false, errors.New("Nama kategori maksimal 80 karakter.")
	}
	normType, err := normalizeCategoryType(tipe)
	if err != nil {
		return false, err
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("KategoriController", "CreateKategori", "ERROR", "Koneksi database gagal: %v", err)
		return false, err
	}
	if err := ensureKategoriSchema(conn); err != nil {
		LogStatus("KategoriController", "CreateKategori", "ERROR", "Gagal memverifikasi skema kategori: %v", err)
		return false, err
	}

	var existingId int
	err = conn.QueryRow("SELECT id_kategori FROM kategori WHERE LOWER(nama_kategori) = LOWER(?)", nama).Scan(&existingId)
	if err == nil {
		LogStatus("KategoriController", "CreateKategori", "FAILED", "Kategori '%s' sudah ada", nama)
		return false, errors.New("Kategori sudah ada.")
	} else if !errors.Is(err, sql.ErrNoRows) {
		LogStatus("KategoriController", "CreateKategori", "ERROR", "Gagal cek kategori '%s': %v", nama, err)
		return false, err
	}

	activeVal := 0
	if isActive {
		activeVal = 1
	}
	_, err = conn.Exec(
		"INSERT INTO kategori (nama_kategori, tipe, deskripsi, is_active) VALUES (?, ?, ?, ?)",
		nama, normType, deskripsi, activeVal,
	)
	if err != nil {
		LogStatus("KategoriController", "SubmitData", "ERROR", "Gagal insert kategori '%s': %v", nama, err)
		return false, err
	}
	LogStatus("KategoriController", "SubmitData", "SUCCESS", "Kategori '%s' (%s) berhasil dibuat", nama, normType)
	return true, nil
}

func (c *KategoriController) PerbaruiKategori(id int, nama, tipe, deskripsi string, isActive *bool) (bool, error) {
	nama = strings.TrimSpace(nama)
	deskripsi = strings.TrimSpace(deskripsi)
	if id <= 0 {
		return false, errors.New("ID kategori tidak valid.")
	}
	if nama == "" {
		LogStatus("KategoriController", "UpdateKategori", "FAILED", "Nama kategori tidak boleh kosong")
		return false, errors.New("Nama kategori tidak boleh kosong.")
	}
	if len([]rune(nama)) > 80 {
		return false, errors.New("Nama kategori maksimal 80 karakter.")
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("KategoriController", "UpdateKategori", "ERROR", "Koneksi database gagal: %v", err)
		return false, err
	}
	if err := ensureKategoriSchema(conn); err != nil {
		LogStatus("KategoriController", "UpdateKategori", "ERROR", "Gagal memverifikasi skema kategori: %v", err)
		return false, err
	}

	var oldName, oldType, oldDesc string
	var oldActive int
	err = conn.QueryRow(
		"SELECT nama_kategori, tipe, COALESCE(deskripsi, ''), is_active FROM kategori WHERE id_kategori = ?",
		id,
	).Scan(&oldName, &oldType, &oldDesc, &oldActive)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			LogStatus("KategoriController", "UpdateKategori", "NOT_FOUND", "Kategori ID %d tidak ditemukan untuk diperbarui", id)
			return false, nil
		}
		return false, err
	}

	var dupId int
	err = conn.QueryRow(
		"SELECT id_kategori FROM kategori WHERE LOWER(nama_kategori) = LOWER(?) AND id_kategori <> ? LIMIT 1",
		nama, id,
	).Scan(&dupId)
	if err == nil {
		LogStatus("KategoriController", "UpdateKategori", "FAILED", "Kategori '%s' sudah ada", nama)
		return false, errors.New("Kategori sudah ada.")
	} else if !errors.Is(err, sql.ErrNoRows) {
		return false, err
	}

	targetType := oldType
	if strings.TrimSpace(tipe) != "" {
		normType, typeErr := normalizeCategoryType(tipe)
		if typeErr != nil {
			return false, typeErr
		}
		targetType = normType
	}
	targetActive := oldActive
	if isActive != nil {
		if *isActive {
			targetActive = 1
		} else {
			targetActive = 0
		}
	}

	_, err = conn.Exec(
		"UPDATE kategori SET nama_kategori = ?, tipe = ?, deskripsi = ?, is_active = ? WHERE id_kategori = ?",
		nama, targetType, deskripsi, targetActive, id,
	)
	if err != nil {
		LogStatus("KategoriController", "UpdateKategori", "ERROR", "Gagal update kategori ID %d: %v", id, err)
		return false, err
	}

	if (oldType == "format" || targetType == "format") && !strings.EqualFold(oldName, nama) {
		_, _ = conn.Exec("UPDATE komik SET category = ? WHERE LOWER(category) = LOWER(?)", nama, oldName)
	}

	LogStatus("KategoriController", "UpdateKategori", "SUCCESS", "Kategori ID %d berhasil diubah menjadi '%s' (%s)", id, nama, targetType)
	return true, nil
}

func (c *KategoriController) HapusKategori(id int, force bool) (bool, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("KategoriController", "HapusKategori", "ERROR", "Koneksi database gagal: %v", err)
		return false, err
	}
	if err := ensureKategoriSchema(conn); err != nil {
		LogStatus("KategoriController", "HapusKategori", "ERROR", "Gagal memverifikasi skema kategori: %v", err)
		return false, err
	}

	kat, err := c.AmbilKategoriById(id)
	if err != nil {
		return false, err
	}
	if kat == nil {
		LogStatus("KategoriController", "DeleteKategori", "NOT_FOUND", "Kategori ID %d tidak ditemukan untuk dihapus", id)
		return false, nil
	}

	if kat.ComicCount > 0 && !force {
		return false, fmt.Errorf("Kategori '%s' masih digunakan oleh %d komik. Nonaktifkan atau pindahkan komik terlebih dahulu.", kat.NamaKategori, kat.ComicCount)
	}

	res, err := conn.Exec("DELETE FROM kategori WHERE id_kategori = ?", id)
	if err != nil {
		LogStatus("KategoriController", "DeleteKategori", "ERROR", "Gagal menghapus kategori ID %d: %v", id, err)
		return false, err
	}
	rowsAffected, _ := res.RowsAffected()
	if rowsAffected > 0 {
		LogStatus("KategoriController", "DeleteKategori", "SUCCESS", "Kategori ID %d berhasil dihapus", id)
		return true, nil
	}
	LogStatus("KategoriController", "DeleteKategori", "NOT_FOUND", "Kategori ID %d tidak ditemukan untuk dihapus", id)
	return false, nil
}

type BabController struct{}

func NewBabController() *BabController {
	return &BabController{}
}

func (c *BabController) AmbilBabByKomik(idKomik, creatorId int) ([]BabDTO, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("BabController", "GetBabByKomik", "ERROR", "Koneksi database gagal untuk komik ID %d: %v", idKomik, err)
		return nil, err
	}

	query := `SELECT
            b.id_bab,
            b.id_komik,
            b.nomor_bab,
            b.tanggal_rilis,
            COALESCE(k.nama_komik, '')
          FROM bab b
          LEFT JOIN komik k ON b.id_komik = k.id_komik
          WHERE b.id_komik = ?
            AND (COALESCE(k.is_active, 1) = 1 OR k.id_kreator = ?)
          ORDER BY b.nomor_bab ASC`

	rows, err := conn.Query(query, idKomik, creatorId)
	if err != nil {
		LogStatus("BabController", "GetBabByKomik", "ERROR", "Gagal query bab komik ID %d: %v", idKomik, err)
		return nil, err
	}
	defer rows.Close()

	list := make([]BabDTO, 0)

	for rows.Next() {
		var b BabDTO

		if err := rows.Scan(
			&b.IdBab,
			&b.IdKomik,
			&b.NomorBab,
			&b.TanggalRilis,
			&b.NamaKomik,
		); err != nil {
			LogStatus("BabController", "GetBabByKomik", "ERROR", "Gagal scan data bab komik ID %d: %v", idKomik, err)
			return nil, err
		}

		list = append(list, b)
	}

	if err := rows.Err(); err != nil {
		LogStatus("BabController", "GetBabByKomik", "ERROR", "Error baris bab komik ID %d: %v", idKomik, err)
		return nil, err
	}

	LogStatus("BabController", "GetBabByKomik", "SUCCESS", "Berhasil mengambil %d bab untuk komik ID %d", len(list), idKomik)
	return list, nil
}

func (c *BabController) AmbilDetailBab(idBab int) (*BabDTO, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("BabController", "GetBabDetail", "ERROR", "Koneksi database gagal untuk bab ID %d: %v", idBab, err)
		return nil, err
	}

	query := `SELECT
            b.id_bab,
            b.id_komik,
            b.nomor_bab,
            b.tanggal_rilis,
            COALESCE(k.nama_komik, '')
          FROM bab b
          LEFT JOIN komik k ON b.id_komik = k.id_komik
          WHERE b.id_bab = ?
            AND COALESCE(k.is_active, 1) = 1`

	var b BabDTO

	err = conn.QueryRow(query, idBab).Scan(
		&b.IdBab,
		&b.IdKomik,
		&b.NomorBab,
		&b.TanggalRilis,
		&b.NamaKomik,
	)

	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			LogStatus("BabController", "GetBabDetail", "NOT_FOUND", "Bab ID %d tidak ditemukan", idBab)
			return nil, nil
		}
		LogStatus("BabController", "GetBabDetail", "ERROR", "Gagal query detail bab ID %d: %v", idBab, err)
		return nil, err
	}
	LogStatus("BabController", "GetBabDetail", "SUCCESS", "Berhasil mengambil detail bab ID %d (Bab %d '%s')", idBab, b.NomorBab, b.NamaKomik)
	return &b, nil
}

type ChapterAccessResult struct {
	Allowed       bool
	PremiumLocked bool
	Inactive      bool
	ComicId       int
	ChapterNumber int
	FreeChapters  int
}

func (c *BabController) CekAksesBab(idBab, userId int) (ChapterAccessResult, error) {
	result := ChapterAccessResult{Allowed: true}
	if idBab <= 0 {
		return result, nil
	}

	conn, err := GetConnection()
	if err != nil {
		return result, err
	}

	var (
		comicId      int
		creatorId    int
		isKomikPrem  int
		freeChapters int
		nomorBab     int
		isActive     int
	)
	err = conn.QueryRow(
		`SELECT
        k.id_komik,
        k.id_kreator,
        COALESCE(k.is_premium, 0),
        COALESCE(k.free_chapters, 0),
        b.nomor_bab,
        COALESCE(k.is_active, 1)
     FROM bab b
     JOIN komik k ON b.id_komik = k.id_komik
     WHERE b.id_bab = ?`,
		idBab,
	).Scan(&comicId, &creatorId, &isKomikPrem, &freeChapters, &nomorBab, &isActive)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return result, nil
		}
		return result, err
	}

	if freeChapters < 0 {
		freeChapters = 0
	}
	result.ComicId = comicId
	result.ChapterNumber = nomorBab
	result.FreeChapters = freeChapters
	if isActive != 1 {
		result.Allowed = false
		result.Inactive = true
		return result, nil
	}

	if isKomikPrem != 1 || nomorBab <= freeChapters {
		return result, nil
	}

	if userId > 0 {
		var role string
		var userPrem int
		errUser := conn.QueryRow(
			`SELECT role, COALESCE(is_premium, 0) FROM pengguna WHERE id_pengguna = ?`,
			userId,
		).Scan(&role, &userPrem)
		if errUser == nil {
			if role == "Admin" || userId == creatorId || userPrem == 1 {
				return result, nil
			}
		}
	}

	result.Allowed = false
	result.PremiumLocked = true
	return result, nil
}

func (c *BabController) AmbilHalamanBab(idBab int) ([]HalamanBabDTO, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("BabController", "GetHalamanByBab", "ERROR", "Koneksi database gagal untuk bab ID %d: %v", idBab, err)
		return nil, err
	}

	query := `
        SELECT
            id_halaman,
            id_bab,
            nomor_halaman,
            file_path
        FROM halaman_bab
        WHERE id_bab = ?
        ORDER BY nomor_halaman ASC
    `

	rows, err := conn.Query(query, idBab)
	if err != nil {
		LogStatus("BabController", "GetHalamanByBab", "ERROR", "Gagal query halaman bab ID %d: %v", idBab, err)
		return nil, err
	}
	defer rows.Close()

	list := make([]HalamanBabDTO, 0)

	for rows.Next() {
		var halaman HalamanBabDTO

		err := rows.Scan(
			&halaman.IdHalaman,
			&halaman.IdBab,
			&halaman.NomorHalaman,
			&halaman.FilePath,
		)

		if err != nil {
			LogStatus("BabController", "GetHalamanByBab", "ERROR", "Gagal scan data halaman bab ID %d: %v", idBab, err)
			return nil, err
		}
		list = append(list, halaman)
	}
	if err := rows.Err(); err != nil {
		LogStatus("BabController", "GetHalamanByBab", "ERROR", "Error baris halaman bab ID %d: %v", idBab, err)
		return nil, err
	}
	LogStatus("BabController", "GetHalamanByBab", "SUCCESS", "Berhasil mengambil %d halaman untuk bab ID %d", len(list), idBab)
	return list, nil
}

func (c *BabController) TambahBab(idKomik, nomorBab int, tanggalRilis string) (bool, error) {
	if idKomik <= 0 || nomorBab <= 0 {
		LogStatus("BabController", "CreateBab", "FAILED", "ID Komik (%d) atau nomor bab (%d) tidak valid", idKomik, nomorBab)
		return false, errors.New("ID Komik dan nomor bab harus lebih dari 0.")
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("BabController", "CreateBab", "ERROR", "Koneksi database gagal: %v", err)
		return false, err
	}

	var existingId int
	err = conn.QueryRow("SELECT id_bab FROM bab WHERE id_komik = ? AND nomor_bab = ?", idKomik, nomorBab).Scan(&existingId)
	if err == nil {
		LogStatus("BabController", "CreateBab", "FAILED", "Nomor bab %d sudah ada pada komik ID %d", nomorBab, idKomik)
		return false, errors.New("Nomor bab sudah ada pada komik ini.")
	}

	if strings.TrimSpace(tanggalRilis) == "" {
		tanggalRilis = time.Now().Format("2006-01-02")
	}

	_, err = conn.Exec("INSERT INTO bab (id_komik, nomor_bab, tanggal_rilis) VALUES (?, ?, ?)", idKomik, nomorBab, tanggalRilis)
	if err != nil {
		LogStatus("BabController", "CreateBab", "ERROR", "Gagal insert bab %d komik ID %d: %v", nomorBab, idKomik, err)
		return false, err
	}
	LogStatus("BabController", "CreateBab", "SUCCESS", "Bab %d untuk komik ID %d berhasil dibuat", nomorBab, idKomik)
	return true, nil
}

func (c *BabController) PerbaruiBab(idBab, nomorBab int, tanggalRilis string) (bool, error) {
	if idBab <= 0 || nomorBab <= 0 {
		LogStatus("BabController", "UpdateBab", "FAILED", "ID Bab (%d) atau nomor bab (%d) tidak valid", idBab, nomorBab)
		return false, errors.New("ID Bab dan nomor bab tidak valid.")
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("BabController", "UpdateBab", "ERROR", "Koneksi database gagal: %v", err)
		return false, err
	}

	res, err := conn.Exec("UPDATE bab SET nomor_bab = ?, tanggal_rilis = ? WHERE id_bab = ?", nomorBab, tanggalRilis, idBab)
	if err != nil {
		LogStatus("BabController", "UpdateBab", "ERROR", "Gagal update bab ID %d: %v", idBab, err)
		return false, err
	}
	ra, _ := res.RowsAffected()
	if ra > 0 {
		LogStatus("BabController", "UpdateBab", "SUCCESS", "Bab ID %d berhasil diperbarui (Nomor: %d)", idBab, nomorBab)
		return true, nil
	}
	LogStatus("BabController", "UpdateBab", "NOT_FOUND", "Bab ID %d tidak ditemukan untuk diperbarui", idBab)
	return false, nil
}

func (c *BabController) HapusBab(idBab int) (bool, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("BabController", "DeleteBab", "ERROR", "Koneksi database gagal: %v", err)
		return false, err
	}
	res, err := conn.Exec("DELETE FROM bab WHERE id_bab = ?", idBab)
	if err != nil {
		LogStatus("BabController", "DeleteBab", "ERROR", "Gagal menghapus bab ID %d: %v", idBab, err)
		return false, err
	}
	rowsAffected, _ := res.RowsAffected()
	if rowsAffected > 0 {
		LogStatus("BabController", "DeleteBab", "SUCCESS", "Bab ID %d berhasil dihapus", idBab)
		return true, nil
	}
	LogStatus("BabController", "DeleteBab", "NOT_FOUND", "Bab ID %d tidak ditemukan untuk dihapus", idBab)
	return false, nil
}

type KomikController struct{}

func NewKomikController() *KomikController {
	return &KomikController{}
}

func parseStringArrayJSON(raw string) []string {
	raw = strings.TrimSpace(raw)
	if raw == "" || raw == "null" {
		return []string{}
	}
	var arr []string
	if err := json.Unmarshal([]byte(raw), &arr); err == nil {
		out := make([]string, 0, len(arr))
		for _, item := range arr {
			if trimmed := strings.TrimSpace(item); trimmed != "" {
				out = append(out, trimmed)
			}
		}
		return out
	}
	parts := strings.Split(raw, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		if trimmed := strings.TrimSpace(p); trimmed != "" {
			out = append(out, trimmed)
		}
	}
	return out
}

const komikSelectCols = `SELECT
    k.id_komik,
    k.id_kreator,
    COALESCE(u.username, '') AS nama_kreator,
    k.nama_komik,
    COALESCE(u.username, '') AS author,
    COALESCE(k.deskripsi, '') AS deskripsi,
    COALESCE(k.nama_studio, '-') AS nama_studio,
    'Komik' AS category,
    '[]' AS genre_json,
    '#8b5cf6' AS color,
    'On-going' AS status,
    '' AS cover,
    COALESCE(k.is_active, 1) AS is_active,
    0 AS is_trending,
    0 AS is_popular,
    COALESCE(k.is_premium, 0) AS is_premium,
    COALESCE(k.free_chapters, 0) AS free_chapters,
    COALESCE(k.rating_rata_rata, 0) AS rating_rata_rata,
    (SELECT COUNT(*) FROM bab b WHERE b.id_komik = k.id_komik) AS total_bab,
    COALESCE(k.verification_status, 'Pending') AS verification_status,
    COALESCE(k.verification_note, '') AS verification_note,
    k.verified_by,
    COALESCE(adm.username, '') AS verified_by_name,
    COALESCE(DATE_FORMAT(k.verified_at, '%Y-%m-%d %H:%i:%s'), '') AS verified_at
    FROM komik k
    LEFT JOIN pengguna u ON k.id_kreator = u.id_pengguna
    LEFT JOIN pengguna adm ON k.verified_by = adm.id_pengguna `

func scanKomikDTO(scanner interface {
	Scan(dest ...interface{}) error
}) (KomikDTO, error) {
	var (
		k            KomikDTO
		genreJSON    string
		isTrending   int
		isPopular    int
		isActive     int
		isPremium    int
		freeChapters int
		verifiedBy   sql.NullInt64
	)
	err := scanner.Scan(
		&k.IdKomik, &k.IdKreator, &k.NamaKreator,
		&k.NamaKomik, &k.Author, &k.Deskripsi, &k.NamaStudio,
		&k.Category, &genreJSON, &k.Color, &k.Status, &k.Cover,
		&isActive, &isTrending, &isPopular, &isPremium, &freeChapters, &k.RatingRataRata, &k.TotalChapters,
		&k.VerificationStatus, &k.VerificationNote, &verifiedBy, &k.VerifiedByName, &k.VerifiedAt,
	)
	if err != nil {
		return k, err
	}
	k.Genre = parseStringArrayJSON(genreJSON)
	k.IsTrending = isTrending == 1
	k.IsPopular = isPopular == 1
	k.IsActive = isActive == 1
	k.IsPremium = isPremium == 1
	if freeChapters < 0 {
		freeChapters = 0
	}
	k.FreeChapters = freeChapters
	if verifiedBy.Valid {
		v := int(verifiedBy.Int64)
		k.VerifiedBy = &v
	}
	k.Categories = make([]string, 0)
	return k, nil
}

func (c *KomikController) RequestKomikList(search, kategori, sortBy string) ([]KomikDTO, error) {
	return c.RequestKomikListFiltered(search, kategori, sortBy, "", 0)
}

func (c *KomikController) RequestKomikListFiltered(search, kategori, sortBy, verificationStatus string, creatorId int) ([]KomikDTO, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("KomikController", "RequestKomikList", "ERROR", "Koneksi database gagal: %v", err)
		return nil, err
	}

	sqlQuery := komikSelectCols + `WHERE 1=1 `
	var params []interface{}

	if strings.TrimSpace(search) != "" {
		sqlQuery += `AND (
            LOWER(k.nama_komik) LIKE LOWER(?)
            OR LOWER(COALESCE(u.username, '')) LIKE LOWER(?)
            OR LOWER(COALESCE(k.deskripsi, '')) LIKE LOWER(?)
            OR LOWER(COALESCE(k.nama_studio, '')) LIKE LOWER(?)
        ) `

		pat := "%" + strings.TrimSpace(search) + "%"
		params = append(params, pat, pat, pat, pat)
	}

	if strings.TrimSpace(kategori) != "" {
		sqlQuery += `AND k.id_komik IN (
            SELECT kk.id_komik
            FROM komik_kategori kk
            JOIN kategori kat ON kk.id_kategori = kat.id_kategori
            WHERE LOWER(kat.nama_kategori) = LOWER(?)
               OR kk.id_kategori = ?
        ) `
		params = append(params, strings.TrimSpace(kategori), strings.TrimSpace(kategori))
	}

	if creatorId > 0 {
		sqlQuery += "AND k.id_kreator = ? "
		params = append(params, creatorId)
	} else {
		sqlQuery += "AND COALESCE(k.is_active, 1) = 1 "
	}

	if vs := strings.TrimSpace(verificationStatus); vs != "" && !strings.EqualFold(vs, "all") {
		sqlQuery += "AND LOWER(COALESCE(k.verification_status, 'Pending')) = LOWER(?) "
		params = append(params, vs)
	}

	if sortBy == "rating" || sortBy == "popular" {
		sqlQuery += "ORDER BY k.rating_rata_rata DESC, k.id_komik DESC"
	} else if sortBy == "title" || sortBy == "az" {
		sqlQuery += "ORDER BY k.nama_komik ASC"
	} else {
		sqlQuery += "ORDER BY k.id_komik DESC"
	}

	rows, err := conn.Query(sqlQuery, params...)
	if err != nil {
		LogStatus("KomikController", "GetAllKomik", "ERROR", "Gagal query komik: %v", err)
		return nil, err
	}
	defer rows.Close()

	list := make([]KomikDTO, 0)

	for rows.Next() {
		k, err := scanKomikDTO(rows)
		if err != nil {
			LogStatus("KomikController", "GetAllKomik", "ERROR", "Gagal scan data komik: %v", err)
			return nil, err
		}
		list = append(list, k)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	for i := range list {
		catRows, err := conn.Query(`
            SELECT kat.nama_kategori
            FROM komik_kategori kk
            JOIN kategori kat ON kk.id_kategori = kat.id_kategori
            WHERE kk.id_komik = ?`, list[i].IdKomik)

		if err == nil {
			for catRows.Next() {
				var catName string
				if err := catRows.Scan(&catName); err == nil {
					list[i].Categories = append(list[i].Categories, catName)
				}
			}
			catRows.Close()
		}
	}

	LogStatus("KomikController", "RequestKomikList", "SUCCESS",
		"Berhasil mengambil %d komik (search='%s', kategori='%s', sortBy='%s', verification='%s')",
		len(list), search, kategori, sortBy, verificationStatus)

	return list, nil
}

func (c *KomikController) RequestKomikTrending() ([]KomikDTO, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("KomikController", "RequestKomikTrending", "ERROR",
			"Koneksi database gagal: %v", err)
		return nil, err
	}

	sqlQuery := komikSelectCols + `
        JOIN (
            SELECT
                b.id_komik,
                COUNT(DISTINCT h.id_pengguna) AS total_pembaca
            FROM histori_baca h
            JOIN bab b ON h.id_bab = b.id_bab
            WHERE h.tanggal_baca >= NOW() - INTERVAL 7 DAY
              AND h.tanggal_baca <= NOW()
            GROUP BY b.id_komik
        ) trending ON trending.id_komik = k.id_komik
        WHERE k.is_active = 1
          AND k.verification_status = 'Approved'
        ORDER BY trending.total_pembaca DESC, k.id_komik DESC
    `

	rows, err := conn.Query(sqlQuery)
	if err != nil {
		LogStatus("KomikController", "RequestKomikTrending", "ERROR",
			"Gagal mengambil komik Trending: %v", err)
		return nil, err
	}
	defer rows.Close()

	list := make([]KomikDTO, 0)

	for rows.Next() {
		komik, err := scanKomikDTO(rows)
		if err != nil {
			LogStatus("KomikController", "RequestKomikTrending", "ERROR",
				"Gagal scan komik Trending: %v", err)
			return nil, err
		}

		list = append(list, komik)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	for i := range list {
		list[i].Categories = make([]string, 0)

		catRows, err := conn.Query(`
            SELECT kat.nama_kategori
            FROM komik_kategori kk
            JOIN kategori kat ON kk.id_kategori = kat.id_kategori
            WHERE kk.id_komik = ?`,
			list[i].IdKomik,
		)

		if err != nil {
			continue
		}

		for catRows.Next() {
			var catName string
			if err := catRows.Scan(&catName); err == nil {
				list[i].Categories = append(list[i].Categories, catName)
			}
		}

		catRows.Close()
	}

	LogStatus("KomikController", "RequestKomikTrending", "SUCCESS",
		"Berhasil mengambil %d komik Trending", len(list))

	return list, nil
}

func (c *KomikController) RequestKomikPopular() ([]KomikDTO, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("KomikController", "RequestKomikPopular", "ERROR",
			"Koneksi database gagal: %v", err)
		return nil, err
	}

	sqlQuery := komikSelectCols + `
        JOIN (
            SELECT
                b.id_komik,
                COUNT(DISTINCT h.id_pengguna) AS total_pembaca
            FROM histori_baca h
            JOIN bab b ON h.id_bab = b.id_bab
            GROUP BY b.id_komik
        ) popular ON popular.id_komik = k.id_komik
        WHERE k.is_active = 1
          AND k.verification_status = 'Approved'
        ORDER BY popular.total_pembaca DESC, k.id_komik DESC
    `

	rows, err := conn.Query(sqlQuery)
	if err != nil {
		LogStatus("KomikController", "RequestKomikPopular", "ERROR",
			"Gagal mengambil komik Populer: %v", err)
		return nil, err
	}
	defer rows.Close()

	list := make([]KomikDTO, 0)

	for rows.Next() {
		komik, err := scanKomikDTO(rows)
		if err != nil {
			LogStatus("KomikController", "RequestKomikPopular", "ERROR",
				"Gagal scan komik Populer: %v", err)
			return nil, err
		}

		list = append(list, komik)
	}

	if err := rows.Err(); err != nil {
		return nil, err
	}

	for i := range list {
		list[i].Categories = make([]string, 0)

		catRows, err := conn.Query(`
            SELECT kat.nama_kategori
            FROM komik_kategori kk
            JOIN kategori kat ON kk.id_kategori = kat.id_kategori
            WHERE kk.id_komik = ?`,
			list[i].IdKomik,
		)

		if err != nil {
			continue
		}

		for catRows.Next() {
			var catName string
			if err := catRows.Scan(&catName); err == nil {
				list[i].Categories = append(list[i].Categories, catName)
			}
		}

		catRows.Close()
	}

	LogStatus("KomikController", "RequestKomikPopular", "SUCCESS",
		"Berhasil mengambil %d komik Populer", len(list))

	return list, nil
}

func (c *KomikController) Load(id int) (*KomikDTO, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("KomikController", "Load", "ERROR", "Koneksi database gagal untuk komik ID %d: %v", id, err)
		return nil, err
	}

	sqlQuery := komikSelectCols + `WHERE k.id = ?`
	k, err := scanKomikDTO(conn.QueryRow(sqlQuery, id))
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			LogStatus("KomikController", "Load", "NOT_FOUND", "Komik ID %d tidak ditemukan", id)
			return nil, nil
		}
		LogStatus("KomikController", "Load", "ERROR", "Gagal query komik ID %d: %v", id, err)
		return nil, err
	}

	catRows, err := conn.Query(`SELECT kat.nama_kategori FROM komik_kategori kk
                                JOIN kategori kat ON kk.id_kategori = kat.id_kategori
                                WHERE kk.id_komik = ?`, id)
	if err == nil {
		for catRows.Next() {
			var catName string
			_ = catRows.Scan(&catName)
			k.Categories = append(k.Categories, catName)
		}
		catRows.Close()
	}

	LogStatus("KomikController", "Load", "SUCCESS", "Berhasil mengambil komik ID %d ('%s')", id, k.NamaKomik)
	return &k, nil
}

func (c *KomikController) SubmitDataKomik(idKreator int, title, author, desc, studio, category, genre, color, status, cover string, catIds []int) (int, error) {
	return c.SubmitDataKomikWithOptions(idKreator, title, author, desc, studio, category, genre, color, status, cover, catIds, false, 0)
}

func (c *KomikController) SubmitDataKomikWithOptions(idKreator int, title, author, desc, studio, category, genre, color, status, cover string, catIds []int, isPremium bool, freeChapters int) (int, error) {
	title = strings.TrimSpace(title)
	if title == "" {
		LogStatus("KomikController", "SubmitDataKomik", "FAILED", "Judul komik tidak boleh kosong")
		return 0, errors.New("Judul komik tidak boleh kosong.")
	}
	if freeChapters < 0 {
		freeChapters = 0
	}
	isPremInt := 0
	if isPremium {
		isPremInt = 1
	} else {
		freeChapters = 0
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("KomikController", "CreateKomik", "ERROR", "Koneksi database gagal: %v", err)
		return 0, err
	}

	cover = persistCoverDataURLIfNeeded(cover)

	res, err := conn.Exec(`INSERT INTO komik
    (id_kreator, nama_komik, deskripsi, nama_studio, is_premium, free_chapters, verification_status)
    VALUES (?, ?, ?, ?, ?, ?, 'Pending')`,
		idKreator, title, desc, studio, isPremInt, freeChapters)
	if err != nil {
		LogStatus("KomikController", "CreateKomik", "ERROR", "Gagal insert komik '%s': %v", title, err)
		return 0, err
	}

	newId, err := res.LastInsertId()
	if err != nil {
		LogStatus("KomikController", "CreateKomik", "ERROR", "Gagal mendapatkan lastInsertId komik '%s': %v", title, err)
		return 0, err
	}

	for _, cid := range resolveKomikKategoriIDs(conn, category, genre, catIds) {
		if cid > 0 {
			if _, errKK := conn.Exec("INSERT IGNORE INTO komik_kategori (id_komik, id_kategori) VALUES (?, ?)", newId, cid); errKK != nil {
				LogStatus("KomikController", "SyncKomikKategori", "FAILED", "Gagal menambah relasi komik_kategori (komik %d, kategori %d): %v", newId, cid, errKK)
			} else {
				LogStatus("KomikController", "SyncKomikKategori", "SUCCESS", "Relasi komik_kategori (komik %d, kategori %d) berhasil disimpan", newId, cid)
			}
		}
	}

	LogStatus("KomikController", "CreateKomik", "SUCCESS", "Komik '%s' berhasil dibuat dengan ID %d oleh Kreator ID %d (status verifikasi: Pending)", title, newId, idKreator)
	return int(newId), nil
}

func resolveKomikKategoriIDs(conn *sql.DB, category, genre string, explicitIDs []int) []int {
	seen := make(map[int]struct{})
	result := make([]int, 0, len(explicitIDs))
	for _, cid := range explicitIDs {
		if cid > 0 {
			if _, ok := seen[cid]; !ok {
				seen[cid] = struct{}{}
				result = append(result, cid)
			}
		}
	}
	if len(result) > 0 {
		return result
	}

	// Fallback: resolve nama kategori/genre ke id_kategori di tabel kategori
	var names []string
	if c := strings.TrimSpace(category); c != "" {
		names = append(names, c)
	}
	gTrim := strings.TrimSpace(genre)
	if gTrim != "" {
		var parsed []string
		if err := json.Unmarshal([]byte(gTrim), &parsed); err == nil {
			names = append(names, parsed...)
		} else {
			for _, part := range strings.Split(gTrim, ",") {
				if p := strings.TrimSpace(part); p != "" {
					names = append(names, p)
				}
			}
		}
	}
	for _, name := range names {
		var katID int
		if err := conn.QueryRow("SELECT id_kategori FROM kategori WHERE LOWER(nama_kategori) = LOWER(?) LIMIT 1", strings.TrimSpace(name)).Scan(&katID); err == nil && katID > 0 {
			if _, ok := seen[katID]; !ok {
				seen[katID] = struct{}{}
				result = append(result, katID)
			}
		}
	}
	return result
}

func (c *KomikController) PerbaruiKomik(idKomik, idKreator int, title, author, desc, studio, category, genre, color, status, cover string, catIds []int) (bool, error) {
	return c.PerbaruiKomikDenganAjukanUlang(idKomik, idKreator, title, author, desc, studio, category, genre, color, status, cover, catIds, false)
}

func (c *KomikController) PerbaruiKomikDenganAjukanUlang(idKomik, idKreator int, title, author, desc, studio, category, genre, color, status, cover string, catIds []int, resubmit bool) (bool, error) {
	return c.PerbaruiKomikDenganOpsi(idKomik, idKreator, title, author, desc, studio, category, genre, color, status, cover, catIds, resubmit, false, 0, false)
}

func (c *KomikController) PerbaruiKomikDenganOpsi(idKomik, idKreator int, title, author, desc, studio, category, genre, color, status, cover string, catIds []int, resubmit bool, isPremium bool, freeChapters int, updatePremium bool) (bool, error) {
	title = strings.TrimSpace(title)
	if title == "" {
		LogStatus("KomikController", "UpdateKomik", "FAILED", "Judul komik tidak boleh kosong")
		return false, errors.New("Judul komik tidak boleh kosong.")
	}
	if freeChapters < 0 {
		freeChapters = 0
	}
	isPremInt := 0
	if isPremium {
		isPremInt = 1
	} else {
		freeChapters = 0
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("KomikController", "UpdateKomik", "ERROR", "Koneksi database gagal: %v", err)
		return false, err
	}

	cover = persistCoverDataURLIfNeeded(cover)

	var currentVerification string
	_ = conn.QueryRow(`SELECT COALESCE(verification_status, 'Approved') FROM komik WHERE id = ? AND creatorID = ?`, idKomik, idKreator).Scan(&currentVerification)

	shouldResetPending := resubmit || strings.EqualFold(currentVerification, "Rejected")

	var res sql.Result
	if shouldResetPending && updatePremium {
		res, err = conn.Exec(
			`UPDATE komik
			 SET title = ?, author = ?, description = ?, studio = ?, category = ?,
				 genre = ?, color = ?, status = ?, cover = ?, is_premium = ?, free_chapters = ?,
				 verification_status = 'Pending', verification_note = NULL, verified_by = NULL, verified_at = NULL
			 WHERE id = ? AND creatorID = ?`,
			title, author, desc, normalizeJSONField(studio), category, normalizeJSONField(genre), color, status, cover, isPremInt, freeChapters, idKomik, idKreator,
		)
	} else if shouldResetPending {
		res, err = conn.Exec(
			`UPDATE komik
			 SET title = ?, author = ?, description = ?, studio = ?, category = ?,
				 genre = ?, color = ?, status = ?, cover = ?,
				 verification_status = 'Pending', verification_note = NULL, verified_by = NULL, verified_at = NULL
			 WHERE id = ? AND creatorID = ?`,
			title, author, desc, normalizeJSONField(studio), category, normalizeJSONField(genre), color, status, cover, idKomik, idKreator,
		)
	} else if updatePremium {
		res, err = conn.Exec(
			`UPDATE komik
			 SET title = ?, author = ?, description = ?, studio = ?, category = ?,
				 genre = ?, color = ?, status = ?, cover = ?, is_premium = ?, free_chapters = ?
			 WHERE id = ? AND creatorID = ?`,
			title, author, desc, normalizeJSONField(studio), category, normalizeJSONField(genre), color, status, cover, isPremInt, freeChapters, idKomik, idKreator,
		)
	} else {
		res, err = conn.Exec(
			`UPDATE komik
			 SET title = ?, author = ?, description = ?, studio = ?, category = ?,
				 genre = ?, color = ?, status = ?, cover = ?
			 WHERE id = ? AND creatorID = ?`,
			title, author, desc, normalizeJSONField(studio), category, normalizeJSONField(genre), color, status, cover, idKomik, idKreator,
		)
	}
	if err != nil {
		LogStatus("KomikController", "UpdateKomik", "ERROR", "Gagal update komik ID %d: %v", idKomik, err)
		return false, err
	}

	{
		if _, errDel := conn.Exec("DELETE FROM komik_kategori WHERE id_komik = ?", idKomik); errDel != nil {
			LogStatus("KomikController", "SyncKomikKategori", "FAILED", "Gagal menghapus relasi lama komik_kategori komik ID %d: %v", idKomik, errDel)
		}
		for _, cid := range resolveKomikKategoriIDs(conn, category, genre, catIds) {
			if cid > 0 {
				if _, errKK := conn.Exec("INSERT IGNORE INTO komik_kategori (id_komik, id_kategori) VALUES (?, ?)", idKomik, cid); errKK != nil {
					LogStatus("KomikController", "SyncKomikKategori", "FAILED", "Gagal menyimpan relasi komik_kategori (komik %d, kategori %d): %v", idKomik, cid, errKK)
				} else {
					LogStatus("KomikController", "SyncKomikKategori", "SUCCESS", "Relasi komik_kategori (komik %d, kategori %d) berhasil diperbarui", idKomik, cid)
				}
			}
		}
	}

	ra, _ := res.RowsAffected()
	if ra > 0 || currentVerification != "" {
		LogStatus("KomikController", "UpdateKomik", "SUCCESS", "Komik ID %d ('%s') berhasil diperbarui (resubmit=%t)", idKomik, title, shouldResetPending)
		return true, nil
	}
	LogStatus("KomikController", "UpdateKomik", "NOT_FOUND", "Komik ID %d tidak ditemukan untuk diperbarui", idKomik)
	return false, nil
}

func (c *KomikController) HapusKomik(id int) (bool, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("KomikController", "DeleteKomik", "ERROR", "Koneksi database gagal: %v", err)
		return false, err
	}
	res, err := conn.Exec("DELETE FROM komik WHERE id = ?", id)
	if err != nil {
		LogStatus("KomikController", "DeleteKomik", "ERROR", "Gagal menghapus komik ID %d: %v", id, err)
		return false, err
	}
	ra, _ := res.RowsAffected()
	if ra > 0 {
		LogStatus("KomikController", "DeleteKomik", "SUCCESS", "Komik ID %d berhasil dihapus", id)
		return true, nil
	}
	LogStatus("KomikController", "DeleteKomik", "NOT_FOUND", "Komik ID %d tidak ditemukan untuk dihapus", id)
	return false, nil
}

func (c *KomikController) UbahStatusAktifKomik(idKomik, idKreator int, isActive bool) (bool, error) {
	if idKomik <= 0 || idKreator <= 0 {
		return false, errors.New("ID komik dan kreator wajib diisi.")
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("KomikController", "SetKomikActiveStatus", "ERROR", "Koneksi database gagal: %v", err)
		return false, err
	}

	activeValue := 0
	statusLabel := "dinonaktifkan"
	if isActive {
		activeValue = 1
		statusLabel = "diaktifkan"
	}
	res, err := conn.Exec(
		"UPDATE komik SET is_active = ? WHERE id = ? AND creatorID = ?",
		activeValue, idKomik, idKreator,
	)
	if err != nil {
		LogStatus("KomikController", "SetKomikActiveStatus", "ERROR", "Gagal mengubah status komik ID %d: %v", idKomik, err)
		return false, err
	}

	affected, err := res.RowsAffected()
	if err != nil {
		LogStatus("KomikController", "SetKomikActiveStatus", "ERROR", "Gagal membaca hasil perubahan status komik ID %d: %v", idKomik, err)
		return false, err
	}
	if affected > 0 {
		LogStatus("KomikController", "SetKomikActiveStatus", "SUCCESS", "Komik ID %d berhasil %s oleh kreator ID %d", idKomik, statusLabel, idKreator)
		return true, nil
	}

	var exists int
	if err := conn.QueryRow("SELECT COUNT(*) FROM komik WHERE id = ? AND creatorID = ?", idKomik, idKreator).Scan(&exists); err != nil {
		LogStatus("KomikController", "SetKomikActiveStatus", "ERROR", "Gagal memeriksa kepemilikan komik ID %d: %v", idKomik, err)
		return false, err
	}
	return exists > 0, nil
}

var (
	ErrVerifyUnauthorized = errors.New("Hanya admin yang dapat memverifikasi komik.")
	ErrVerifyNotFound     = errors.New("Komik tidak ditemukan.")
	ErrVerifyBadInput     = errors.New("Input verifikasi tidak valid.")
)

func normalizeVerificationDecision(raw string) (string, bool) {
	switch strings.ToLower(strings.TrimSpace(raw)) {
	case "", "approved", "approve", "layak", "verified", "verify":
		return "Approved", true
	case "rejected", "reject", "tolak", "ditolak":
		return "Rejected", true
	case "pending", "menunggu":
		return "Pending", true
	default:
		return "", false
	}
}

func (c *KomikController) VerifikasiKomik(comicId, adminId int) (bool, error) {
	return c.VerifikasiKomikDenganKeputusan(comicId, adminId, "Approved", "")
}

func (c *KomikController) VerifikasiKomikDenganKeputusan(comicId, adminId int, decision, note string) (bool, error) {
	if comicId <= 0 || adminId <= 0 {
		return false, ErrVerifyBadInput
	}

	normalizedStatus, ok := normalizeVerificationDecision(decision)
	if !ok {
		return false, fmt.Errorf("%w: status harus Approved, Rejected, atau Pending", ErrVerifyBadInput)
	}

	cleanNote := strings.TrimSpace(note)
	if normalizedStatus == "Rejected" && cleanNote == "" {
		return false, fmt.Errorf("%w: alasan penolakan wajib diisi", ErrVerifyBadInput)
	}
	if runes := []rune(cleanNote); len(runes) > 500 {
		cleanNote = string(runes[:500])
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("KomikController", "VerifyKomik", "ERROR", "Koneksi database gagal: %v", err)
		return false, err
	}

	var role string
	err = conn.QueryRow("SELECT role FROM pengguna WHERE id_pengguna = ?", adminId).Scan(&role)
	if err != nil {
		LogStatus("KomikController", "VerifyKomik", "FAILED", "Admin ID %d tidak ditemukan: %v", adminId, err)
		return false, ErrVerifyUnauthorized
	}
	if role != "Admin" {
		LogStatus("KomikController", "VerifyKomik", "FAILED", "Pengguna ID %d bukan Admin (Role: %s)", adminId, role)
		return false, ErrVerifyUnauthorized
	}

	var existingId int
	err = conn.QueryRow("SELECT id_komik FROM komik WHERE id_komik = ?", comicId).Scan(&existingId)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			LogStatus("KomikController", "VerifyKomik", "NOT_FOUND", "Komik ID %d tidak ditemukan", comicId)
			return false, ErrVerifyNotFound
		}
		LogStatus("KomikController", "VerifyKomik", "ERROR", "Gagal memeriksa komik ID %d: %v", comicId, err)
		return false, err
	}

	var noteArg interface{}
	if cleanNote != "" {
		noteArg = cleanNote
	}

	if normalizedStatus == "Pending" {
		_, err = conn.Exec(
			`UPDATE komik SET verification_status = 'Pending', verification_note = ?, verified_by = NULL, verified_at = NULL WHERE id_komik = ?`,
			noteArg, comicId,
		)
	} else {
		_, err = conn.Exec(
			`UPDATE komik SET verification_status = ?, verification_note = ?, verified_by = ?, verified_at = NOW() WHERE id = ?`,
			normalizedStatus, noteArg, adminId, comicId,
		)
	}
	if err != nil {
		LogStatus("KomikController", "VerifyKomik", "ERROR", "Gagal memperbarui status verifikasi komik ID %d: %v", comicId, err)
		return false, err
	}

	LogStatus("KomikController", "VerifyKomik", "SUCCESS", "Admin ID %d menetapkan status verifikasi komik ID %d -> %s", adminId, comicId, normalizedStatus)
	return true, nil
}

// Nama operasi berikut mengikuti Class Diagram SRS ComicID (Author dan Admin).
// Method lama tetap dipertahankan sebagai kompatibilitas internal.
func (c *KomikController) Post(idKreator int, title, author, desc, studio, category, genre, color, status, cover string, catIds []int, isPremium bool, freeChapters int) (int, error) {
	return c.SubmitDataKomikWithOptions(idKreator, title, author, desc, studio, category, genre, color, status, cover, catIds, isPremium, freeChapters)
}

func (c *KomikController) Update_Komik(idKomik, idKreator int, title, author, desc, studio, category, genre, color, status, cover string, catIds []int, resubmit bool, isPremium bool, freeChapters int, updatePremium bool) (bool, error) {
	return c.PerbaruiKomikDenganOpsi(idKomik, idKreator, title, author, desc, studio, category, genre, color, status, cover, catIds, resubmit, isPremium, freeChapters, updatePremium)
}

func (c *KomikController) Hapus_Komik(idKomik int) (bool, error) {
	return c.HapusKomik(idKomik)
}

func (c *KomikController) Verify(comicId, adminId int, decision, note string) (bool, error) {
	return c.VerifikasiKomikDenganKeputusan(comicId, adminId, decision, note)
}

func (c *KomikController) Statistik_Pribadi(creatorId int) (map[string]interface{}, error) {
	return c.AmbilStatistikKreator(creatorId)
}

func (c *KomikController) AmbilStatistikKomik(comicId int) (map[string]interface{}, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("KomikController", "GetKomikStats", "ERROR", "Koneksi database gagal: %v", err)
		return nil, err
	}

	query := `SELECT k.title, k.rating,
              (SELECT COUNT(*) FROM bab WHERE id_komik = k.id) AS total_bab,
              (SELECT COUNT(*) FROM komentar_rating WHERE id_komik = k.id) AS total_komentar,
              (SELECT COUNT(*) FROM bookmark WHERE id_komik = k.id) AS total_bookmark
              FROM komik k WHERE k.id = ?`

	var (
		title         string
		rating        float64
		totalBab      int
		totalKomentar int
		totalBookmark int
	)

	err = conn.QueryRow(query, comicId).Scan(&title, &rating, &totalBab, &totalKomentar, &totalBookmark)
	if err != nil {
		LogStatus("KomikController", "GetKomikStats", "ERROR", "Gagal mengambil statistik komik ID %d: %v", comicId, err)
		return nil, err
	}

	LogStatus("KomikController", "GetKomikStats", "SUCCESS", "Berhasil mengambil statistik komik ID %d ('%s')", comicId, title)
	return map[string]interface{}{
		"comic_id":        comicId,
		"title":           title,
		"rating":          rating,
		"total_chapters":  totalBab,
		"total_comments":  totalKomentar,
		"total_bookmarks": totalBookmark,
	}, nil
}

func (c *KomikController) AmbilStatistikKreator(creatorId int) (map[string]interface{}, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("KomikController", "GetAuthorStats", "ERROR", "Koneksi database gagal: %v", err)
		return nil, err
	}

	query := `SELECT COUNT(*) AS total_komik, COALESCE(AVG(rating), 0) AS avg_rating
              FROM komik WHERE creatorID = ?`

	var (
		totalKomik int
		avgRating  float64
	)
	err = conn.QueryRow(query, creatorId).Scan(&totalKomik, &avgRating)
	if err != nil {
		LogStatus("KomikController", "GetAuthorStats", "ERROR", "Gagal mengambil statistik kreator ID %d: %v", creatorId, err)
		return nil, err
	}

	LogStatus("KomikController", "GetAuthorStats", "SUCCESS", "Berhasil mengambil statistik kreator ID %d (Total: %d komik, Avg: %.2f)", creatorId, totalKomik, avgRating)
	return map[string]interface{}{
		"creator_id":     creatorId,
		"total_comics":   totalKomik,
		"average_rating": avgRating,
	}, nil
}

type KomentarController struct{}

func NewKomentarController() *KomentarController {
	return &KomentarController{}
}

// Compatibility alias for code written before the SRS naming alignment.
type KomentarRatingController = KomentarController

func NewKomentarRatingController() *KomentarController { return NewKomentarController() }

func (c *KomentarController) RequestForm(comicId int, sort string) ([]ReviewDTO, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("KomentarController", "GetReviewsByComic", "ERROR", "Koneksi database gagal untuk komik ID %d: %v", comicId, err)
		return nil, err
	}

	query := `SELECT kr.id_ulasan, kr.id_pengguna, u.username, kr.id_komik, COALESCE(k.title, ''),
              kr.isi_komentar, kr.nilai_rating, kr.tanggal_komentar
              FROM komentar_rating kr
              JOIN pengguna u ON kr.id_pengguna = u.id_pengguna
              LEFT JOIN komik k ON kr.id_komik = k.id
              WHERE kr.id_komik = ? `

	if sort == "oldest" {
		query += "ORDER BY kr.tanggal_komentar ASC"
	} else if sort == "highest" {
		query += "ORDER BY kr.nilai_rating DESC"
	} else {
		query += "ORDER BY kr.tanggal_komentar DESC"
	}

	rows, err := conn.Query(query, comicId)
	if err != nil {
		LogStatus("KomentarController", "GetReviewsByComic", "ERROR", "Gagal query ulasan komik ID %d: %v", comicId, err)
		return nil, err
	}
	defer rows.Close()

	list := make([]ReviewDTO, 0)
	for rows.Next() {
		var r ReviewDTO
		if err := rows.Scan(&r.IdUlasan, &r.IdPengguna, &r.Username, &r.IdKomik, &r.NamaKomik, &r.IsiKomentar, &r.NilaiRating, &r.TanggalKomentar); err != nil {
			LogStatus("KomentarController", "GetReviewsByComic", "ERROR", "Gagal scan data ulasan komik ID %d: %v", comicId, err)
			return nil, err
		}
		list = append(list, r)
	}
	LogStatus("KomentarController", "GetReviewsByComic", "SUCCESS", "Berhasil mengambil %d ulasan untuk komik ID %d (sort='%s')", len(list), comicId, sort)
	return list, nil
}

func (c *KomentarController) AmbilKomentarKreator(creatorId int) ([]ReviewDTO, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("KomentarController", "GetReviewsForAuthor", "ERROR", "Koneksi database gagal untuk kreator ID %d: %v", creatorId, err)
		return nil, err
	}

	query := `SELECT kr.id_ulasan, kr.id_pengguna, u.username, kr.id_komik, COALESCE(k.title, ''),
              kr.isi_komentar, kr.nilai_rating, kr.tanggal_komentar
              FROM komentar_rating kr
              JOIN pengguna u ON kr.id_pengguna = u.id_pengguna
              LEFT JOIN komik k ON kr.id_komik = k.id
              WHERE k.creatorID = ?
              ORDER BY kr.tanggal_komentar DESC`

	rows, err := conn.Query(query, creatorId)
	if err != nil {
		LogStatus("KomentarController", "GetReviewsForAuthor", "ERROR", "Gagal query ulasan kreator ID %d: %v", creatorId, err)
		return nil, err
	}
	defer rows.Close()

	list := make([]ReviewDTO, 0)
	for rows.Next() {
		var r ReviewDTO
		if err := rows.Scan(&r.IdUlasan, &r.IdPengguna, &r.Username, &r.IdKomik, &r.NamaKomik, &r.IsiKomentar, &r.NilaiRating, &r.TanggalKomentar); err != nil {
			LogStatus("KomentarController", "GetReviewsForAuthor", "ERROR", "Gagal scan data ulasan kreator ID %d: %v", creatorId, err)
			return nil, err
		}
		list = append(list, r)
	}
	LogStatus("KomentarController", "GetReviewsForAuthor", "SUCCESS", "Berhasil mengambil %d ulasan untuk kreator ID %d", len(list), creatorId)
	return list, nil
}

func (c *KomentarController) KirimData(idPengguna, idKomik int, isi string, rating float64) (bool, error) {
	if idPengguna <= 0 || idKomik <= 0 {
		LogStatus("KomentarController", "AddReview", "FAILED", "ID Pengguna (%d) dan ID Komik (%d) harus lebih dari 0", idPengguna, idKomik)
		return false, errors.New("idPengguna dan idKomik harus lebih dari 0.")
	}
	if strings.TrimSpace(isi) == "" {
		LogStatus("KomentarController", "AddReview", "FAILED", "Isi komentar tidak boleh kosong (User: %d, Komik: %d)", idPengguna, idKomik)
		return false, errors.New("Isi komentar tidak boleh kosong.")
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("KomentarController", "AddReview", "ERROR", "Koneksi database gagal: %v", err)
		return false, err
	}

	_, err = conn.Exec("INSERT INTO komentar_rating (id_pengguna, id_komik, isi_komentar, nilai_rating, tanggal_komentar) VALUES (?, ?, ?, ?, NOW())",
		idPengguna, idKomik, isi, rating)
	if err != nil {
		LogStatus("KomentarController", "AddReview", "ERROR", "Gagal insert ulasan komik ID %d oleh User ID %d: %v", idKomik, idPengguna, err)
		return false, err
	}

	_, _ = conn.Exec(`UPDATE komik SET rating = (
        SELECT COALESCE(AVG(nilai_rating), 0.0) FROM komentar_rating WHERE id_komik = ?
    ) WHERE id = ?`, idKomik, idKomik)

	LogStatus("KomentarController", "AddReview", "SUCCESS", "User ID %d berhasil mengirim ulasan & rating %.1f untuk komik ID %d", idPengguna, rating, idKomik)
	return true, nil
}

func (c *KomentarController) HapusKomentar(idUlasan, idPengguna int, role string) (bool, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("KomentarController", "DeleteReview", "ERROR", "Koneksi database gagal: %v", err)
		return false, err
	}

	var comicId, ownerId int
	err = conn.QueryRow("SELECT id_komik, id_pengguna FROM komentar_rating WHERE id_ulasan = ?", idUlasan).Scan(&comicId, &ownerId)
	if err != nil {
		LogStatus("KomentarController", "DeleteReview", "ERROR", "Gagal cari ulasan ID %d: %v", idUlasan, err)
		return false, err
	}

	if role != "Admin" && ownerId != idPengguna {
		LogStatus("KomentarController", "DeleteReview", "FAILED", "Akses ditolak: User ID %d bukan pemilik ulasan ID %d (Pemilik: %d)", idPengguna, idUlasan, ownerId)
		return false, errors.New("Anda tidak memiliki hak akses untuk menghapus ulasan ini.")
	}

	res, err := conn.Exec("DELETE FROM komentar_rating WHERE id_ulasan = ?", idUlasan)
	if err != nil {
		LogStatus("KomentarController", "DeleteReview", "ERROR", "Gagal menghapus ulasan ID %d: %v", idUlasan, err)
		return false, err
	}

	_, _ = conn.Exec(`UPDATE komik SET rating = (
        SELECT COALESCE(AVG(nilai_rating), 0.0) FROM komentar_rating WHERE id_komik = ?
    ) WHERE id = ?`, comicId, comicId)

	ra, _ := res.RowsAffected()
	if ra > 0 {
		LogStatus("KomentarController", "DeleteReview", "SUCCESS", "Ulasan ID %d berhasil dihapus oleh User ID %d", idUlasan, idPengguna)
		return true, nil
	}
	LogStatus("KomentarController", "DeleteReview", "NOT_FOUND", "Ulasan ID %d tidak ditemukan untuk dihapus", idUlasan)
	return false, nil
}

type BookmarkHistoriController struct{}

func NewBookmarkHistoriController() *BookmarkHistoriController {
	return &BookmarkHistoriController{}
}

func (c *BookmarkHistoriController) AmbilBookmark(userId int) ([]BookmarkDTO, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("BookmarkHistoriController", "GetBookmarks", "ERROR", "Koneksi database gagal untuk User ID %d: %v", userId, err)
		return nil, err
	}

	query := `SELECT b.id_bookmark, b.id_pengguna, b.id_komik, COALESCE(k.title, ''),
              COALESCE(CAST(k.studio AS CHAR), '-'), COALESCE(k.rating, 0), COALESCE(k.is_active, 1), b.tanggal_ditambahkan
              FROM bookmark b
              LEFT JOIN komik k ON b.id_komik = k.id
              WHERE b.id_pengguna = ?
              ORDER BY b.tanggal_ditambahkan DESC`

	rows, err := conn.Query(query, userId)
	if err != nil {
		LogStatus("BookmarkHistoriController", "GetBookmarks", "ERROR", "Gagal query bookmark User ID %d: %v", userId, err)
		return nil, err
	}
	defer rows.Close()

	list := make([]BookmarkDTO, 0)
	for rows.Next() {
		var b BookmarkDTO
		var isActive int
		if err := rows.Scan(&b.IdBookmark, &b.IdPengguna, &b.IdKomik, &b.NamaKomik, &b.NamaStudio, &b.RatingRataRata, &isActive, &b.TanggalDitambahkan); err != nil {
			LogStatus("BookmarkHistoriController", "GetBookmarks", "ERROR", "Gagal scan bookmark User ID %d: %v", userId, err)
			return nil, err
		}
		b.IsActive = isActive == 1
		list = append(list, b)
	}
	LogStatus("BookmarkHistoriController", "GetBookmarks", "SUCCESS", "Berhasil mengambil %d bookmark untuk User ID %d", len(list), userId)
	return list, nil
}

func (c *BookmarkHistoriController) TambahBookmark(userId, comicId int) (bool, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("BookmarkHistoriController", "AddBookmark", "ERROR", "Koneksi database gagal: %v", err)
		return false, err
	}

	_, err = conn.Exec("INSERT IGNORE INTO bookmark (id_pengguna, id_komik, tanggal_ditambahkan) VALUES (?, ?, NOW())", userId, comicId)
	if err != nil {
		LogStatus("BookmarkHistoriController", "AddBookmark", "ERROR", "Gagal bookmark komik ID %d untuk User ID %d: %v", comicId, userId, err)
		return false, err
	}
	LogStatus("BookmarkHistoriController", "AddBookmark", "SUCCESS", "Komik ID %d berhasil ditambahkan ke bookmark User ID %d", comicId, userId)
	return true, nil
}

func (c *BookmarkHistoriController) HapusBookmark(userId, comicId int) (bool, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("BookmarkHistoriController", "RemoveBookmark", "ERROR", "Koneksi database gagal: %v", err)
		return false, err
	}
	res, err := conn.Exec("DELETE FROM bookmark WHERE id_pengguna = ? AND id_komik = ?", userId, comicId)
	if err != nil {
		LogStatus("BookmarkHistoriController", "RemoveBookmark", "ERROR", "Gagal menghapus bookmark komik ID %d User ID %d: %v", comicId, userId, err)
		return false, err
	}
	ra, _ := res.RowsAffected()
	if ra > 0 {
		LogStatus("BookmarkHistoriController", "RemoveBookmark", "SUCCESS", "Bookmark komik ID %d berhasil dihapus untuk User ID %d", comicId, userId)
		return true, nil
	}
	LogStatus("BookmarkHistoriController", "RemoveBookmark", "NOT_FOUND", "Bookmark komik ID %d tidak ditemukan untuk User ID %d", comicId, userId)
	return false, nil
}

func (c *BookmarkHistoriController) TambahHistori(userId, chapterId int) (bool, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("BookmarkHistoriController", "AddHistori", "ERROR", "Koneksi database gagal: %v", err)
		return false, err
	}
	_, err = conn.Exec("INSERT INTO histori_baca (id_pengguna, id_komik, id_bab, tanggal_baca) VALUES (?, COALESCE((SELECT id_komik FROM bab WHERE id_bab = ?), 0), ?, NOW())", userId, chapterId, chapterId)
	if err != nil {
		LogStatus("BookmarkHistoriController", "AddHistori", "ERROR", "Gagal mencatat riwayat baca bab ID %d User ID %d: %v", chapterId, userId, err)
		return false, err
	}
	LogStatus("BookmarkHistoriController", "AddHistori", "SUCCESS", "Riwayat baca bab ID %d berhasil dicatat untuk User ID %d", chapterId, userId)
	return true, nil
}

func (c *BookmarkHistoriController) AmbilHistori(userId int) ([]HistoriDTO, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("BookmarkHistoriController", "GetHistori", "ERROR", "Koneksi database gagal untuk User ID %d: %v", userId, err)
		return nil, err
	}

	query := `SELECT h.id_histori, h.id_pengguna, h.id_bab, b.nomor_bab,
              COALESCE(k.id, 0), COALESCE(k.title, ''), COALESCE(k.is_active, 1), h.tanggal_baca
              FROM histori_baca h
              LEFT JOIN bab b ON h.id_bab = b.id_bab
              LEFT JOIN komik k ON b.id_komik = k.id
              WHERE h.id_pengguna = ?
              ORDER BY h.tanggal_baca DESC`

	rows, err := conn.Query(query, userId)
	if err != nil {
		LogStatus("BookmarkHistoriController", "GetHistori", "ERROR", "Gagal query riwayat baca User ID %d: %v", userId, err)
		return nil, err
	}
	defer rows.Close()

	list := make([]HistoriDTO, 0)
	for rows.Next() {
		var h HistoriDTO
		var isActive int
		if err := rows.Scan(&h.IdHistori, &h.IdPengguna, &h.IdBab, &h.NomorBab, &h.IdKomik, &h.NamaKomik, &isActive, &h.TanggalBaca); err != nil {
			LogStatus("BookmarkHistoriController", "GetHistori", "ERROR", "Gagal scan histori User ID %d: %v", userId, err)
			return nil, err
		}
		h.IsActive = isActive == 1
		list = append(list, h)
	}
	LogStatus("BookmarkHistoriController", "GetHistori", "SUCCESS", "Berhasil mengambil %d riwayat baca untuk User ID %d", len(list), userId)
	return list, nil
}

func (c *BookmarkHistoriController) HapusHistori(idHistori, userId int) (bool, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("BookmarkHistoriController", "DeleteHistori", "ERROR", "Koneksi database gagal: %v", err)
		return false, err
	}
	res, err := conn.Exec("DELETE FROM histori_baca WHERE id_histori = ? AND id_pengguna = ?", idHistori, userId)
	if err != nil {
		LogStatus("BookmarkHistoriController", "DeleteHistori", "ERROR", "Gagal menghapus riwayat baca ID %d User ID %d: %v", idHistori, userId, err)
		return false, err
	}
	ra, _ := res.RowsAffected()
	if ra > 0 {
		LogStatus("BookmarkHistoriController", "DeleteHistori", "SUCCESS", "Riwayat baca ID %d berhasil dihapus untuk User ID %d", idHistori, userId)
		return true, nil
	}
	LogStatus("BookmarkHistoriController", "DeleteHistori", "NOT_FOUND", "Riwayat baca ID %d tidak ditemukan untuk User ID %d", idHistori, userId)
	return false, nil
}

type ProsesPembayaranController struct{}

func NewProsesPembayaranController() *ProsesPembayaranController {
	return &ProsesPembayaranController{}
}

// Compatibility alias; the SRS participant is ProsesPembayaranController.
type PembayaranController = ProsesPembayaranController

func NewPembayaranController() *ProsesPembayaranController { return NewProsesPembayaranController() }

func (c *ProsesPembayaranController) AmbilIdPenggunaByEmail(email string) (int, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("ProsesPembayaranController", "GetUserIdByEmail", "ERROR", "Koneksi database gagal untuk '%s': %v", email, err)
		return 0, err
	}
	var id int
	err = conn.QueryRow("SELECT id_pengguna FROM pengguna WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?)", email, email).Scan(&id)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			LogStatus("ProsesPembayaranController", "GetUserIdByEmail", "NOT_FOUND", "User '%s' tidak ditemukan", email)
		} else {
			LogStatus("ProsesPembayaranController", "GetUserIdByEmail", "ERROR", "Gagal query user '%s': %v", email, err)
		}
		return 0, err
	}
	LogStatus("ProsesPembayaranController", "GetUserIdByEmail", "SUCCESS", "User ID %d ditemukan untuk '%s'", id, email)
	return id, nil
}

var (
	ErrPaymentUnauthorized = errors.New("Hanya admin yang dapat memverifikasi transaksi pembayaran.")
	ErrPaymentNotFound     = errors.New("Transaksi pembayaran tidak ditemukan.")
	ErrPaymentBadInput     = errors.New("Input pembayaran tidak valid.")
	ErrPaymentConflict     = errors.New("Status transaksi sudah final dan tidak dapat diubah.")
)

func normalizePaymentStatus(raw string) (string, bool) {
	switch strings.ToLower(strings.TrimSpace(raw)) {
	case "berhasil", "success", "approved", "approve", "paid", "setuju":
		return "Berhasil", true
	case "gagal", "failed", "rejected", "reject", "tolak", "cancelled", "cancel":
		return "Gagal", true
	case "menunggu", "pending":
		return "Menunggu", true
	default:
		return "", false
	}
}

const transaksiSelectCols = `SELECT t.id_transaksi, t.id_pengguna, COALESCE(u.username, ''), COALESCE(u.email, ''),
              COALESCE(u.is_premium, 0), t.metode_pembayaran, t.status_pembayaran, t.jumlah_bayar,
              COALESCE(DATE_FORMAT(t.tanggal_transaksi, '%Y-%m-%d %H:%i:%s'), ''),
              COALESCE(t.admin_note, ''), t.verified_by, COALESCE(adm.username, ''),
              COALESCE(DATE_FORMAT(t.verified_at, '%Y-%m-%d %H:%i:%s'), '')
              FROM transaksi t
              JOIN pengguna u ON t.id_pengguna = u.id_pengguna
              LEFT JOIN pengguna adm ON t.verified_by = adm.id_pengguna `

func scanTransaksiDTO(scanner interface {
	Scan(dest ...interface{}) error
}) (TransaksiDTO, error) {
	var (
		t          TransaksiDTO
		isPremInt  int
		verifiedBy sql.NullInt64
	)
	err := scanner.Scan(
		&t.IdTransaksi, &t.IdPengguna, &t.Username, &t.Email,
		&isPremInt, &t.MetodePembayaran, &t.StatusPembayaran, &t.JumlahBayar,
		&t.TanggalTransaksi, &t.AdminNote, &verifiedBy, &t.VerifiedByName, &t.VerifiedAt,
	)
	if err != nil {
		return t, err
	}
	t.IsPremium = isPremInt == 1
	if verifiedBy.Valid {
		v := int(verifiedBy.Int64)
		t.VerifiedBy = &v
	}
	return t, nil
}

const premiumSubscriptionPrice = 30000.0

func normalizePaymentMethod(raw string) (string, bool) {
	method := strings.ToLower(strings.Join(strings.Fields(strings.TrimSpace(raw)), " "))
	switch method {
	case "qris":
		return "QRIS", true
	case "e-wallet - gopay", "e-wallet - ovo", "e-wallet - dana", "e-wallet - shopeepay",
		"gopay", "ovo", "dana", "shopeepay":
		channel := strings.TrimSpace(strings.TrimPrefix(method, "e-wallet - "))
		if channel == method {
			channel = method
		}
		switch channel {
		case "gopay":
			return "E-Wallet - GoPay", true
		case "ovo":
			return "E-Wallet - OVO", true
		case "dana":
			return "E-Wallet - DANA", true
		case "shopeepay":
			return "E-Wallet - ShopeePay", true
		default:
			return "", false
		}
	case "transfer bank - bca", "bca", "transfer bank - bni", "bni",
		"transfer bank - bri", "bri", "transfer bank - mandiri", "mandiri":
		channel := strings.TrimSpace(strings.TrimPrefix(method, "transfer bank - "))
		if channel == method {
			channel = method
		}
		switch channel {
		case "bca":
			return "Transfer Bank - BCA", true
		case "bni":
			return "Transfer Bank - BNI", true
		case "bri":
			return "Transfer Bank - BRI", true
		case "mandiri":
			return "Transfer Bank - Mandiri", true
		default:
			return "", false
		}
	default:
		return "", false
	}
}

func (c *ProsesPembayaranController) SubmitPayment(userId int, rawMethod string) (int, error) {
	if userId <= 0 {
		LogStatus("ProsesPembayaranController", "Checkout", "FAILED", "User ID tidak valid: %d", userId)
		return 0, fmt.Errorf("%w: user_id wajib diisi", ErrPaymentBadInput)
	}
	method, ok := normalizePaymentMethod(rawMethod)
	if !ok {
		LogStatus("ProsesPembayaranController", "Checkout", "FAILED", "Metode pembayaran tidak didukung untuk User ID %d", userId)
		return 0, fmt.Errorf("%w: metode pembayaran tidak didukung", ErrPaymentBadInput)
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("ProsesPembayaranController", "Checkout", "ERROR", "Koneksi database gagal: %v", err)
		return 0, err
	}
	tx, err := conn.Begin()
	if err != nil {
		return 0, err
	}
	defer tx.Rollback()

	var (
		existingUserId int
		userRole       string
		isPremInt      int
	)
	if err := tx.QueryRow("SELECT id_pengguna, role, is_premium FROM pengguna WHERE id_pengguna = ? FOR UPDATE", userId).Scan(&existingUserId, &userRole, &isPremInt); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return 0, fmt.Errorf("%w: akun pengguna tidak ditemukan", ErrPaymentBadInput)
		}
		return 0, err
	}
	if userRole == "Admin" {
		return 0, fmt.Errorf("%w: akun Admin tidak memerlukan langganan Premium", ErrPaymentBadInput)
	}
	if isPremInt == 1 {
		return 0, fmt.Errorf("%w: akun Anda sudah memiliki status Premium aktif", ErrPaymentBadInput)
	}

	res, err := tx.Exec("INSERT INTO transaksi (id_pengguna, metode_pembayaran, status_pembayaran, jumlah_bayar, tanggal_transaksi) VALUES (?, ?, 'Menunggu', ?, NOW())",
		userId, method, premiumSubscriptionPrice)
	if err != nil {
		LogStatus("ProsesPembayaranController", "Checkout", "ERROR", "Gagal membuat transaksi baru untuk User ID %d: %v", userId, err)
		return 0, err
	}
	id, err := res.LastInsertId()
	if err != nil {
		LogStatus("ProsesPembayaranController", "Checkout", "ERROR", "Gagal membaca lastInsertId transaksi: %v", err)
		return 0, err
	}
	if err := tx.Commit(); err != nil {
		return 0, err
	}
	LogStatus("ProsesPembayaranController", "Checkout", "SUCCESS", "Checkout demo berhasil dibuat (Transaksi ID: %d, User ID: %d, Metode: %s, Jumlah: Rp%.2f)", id, userId, method, premiumSubscriptionPrice)
	return int(id), nil
}

func (c *ProsesPembayaranController) ProcessPaymentResult(txId, adminId int, status, note string) (bool, error) {
	if txId <= 0 {
		return false, fmt.Errorf("%w: transaction_id wajib diisi", ErrPaymentBadInput)
	}

	normalizedStatus, ok := normalizePaymentStatus(status)
	if !ok {
		return false, fmt.Errorf("%w: status harus Berhasil, Gagal, atau Menunggu", ErrPaymentBadInput)
	}

	cleanNote := strings.TrimSpace(note)
	if runes := []rune(cleanNote); len(runes) > 500 {
		cleanNote = string(runes[:500])
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("ProsesPembayaranController", "ReviewTransaction", "ERROR", "Koneksi database gagal: %v", err)
		return false, err
	}

	if adminId <= 0 {
		return false, ErrPaymentUnauthorized
	}
	if normalizedStatus == "Menunggu" {
		return false, fmt.Errorf("%w: keputusan Admin harus Berhasil atau Gagal", ErrPaymentBadInput)
	}
	if normalizedStatus == "Gagal" && cleanNote == "" {
		return false, fmt.Errorf("%w: alasan penolakan transaksi wajib diisi", ErrPaymentBadInput)
	}

	tx, err := conn.Begin()
	if err != nil {
		return false, err
	}
	defer tx.Rollback()

	var adminRole string
	if err := tx.QueryRow("SELECT role FROM pengguna WHERE id_pengguna = ?", adminId).Scan(&adminRole); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return false, ErrPaymentUnauthorized
		}
		return false, err
	}
	if adminRole != "Admin" {
		LogStatus("ProsesPembayaranController", "ReviewTransaction", "FAILED", "Pengguna ID %d bukan Admin", adminId)
		return false, ErrPaymentUnauthorized
	}

	var userId int
	var currentStatus string
	err = tx.QueryRow("SELECT id_pengguna, status_pembayaran FROM transaksi WHERE id_transaksi = ? FOR UPDATE", txId).Scan(&userId, &currentStatus)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			LogStatus("ProsesPembayaranController", "ReviewTransaction", "NOT_FOUND", "Transaksi ID %d tidak ditemukan", txId)
			return false, ErrPaymentNotFound
		}
		LogStatus("ProsesPembayaranController", "ReviewTransaction", "ERROR", "Gagal memeriksa transaksi ID %d: %v", txId, err)
		return false, err
	}

	if !strings.EqualFold(currentStatus, "Menunggu") {
		if strings.EqualFold(currentStatus, normalizedStatus) {
			return true, nil
		}
		return false, ErrPaymentConflict
	}

	var noteArg interface{}
	if cleanNote != "" {
		noteArg = cleanNote
	}

	_, err = tx.Exec("UPDATE transaksi SET status_pembayaran = ?, admin_note = ?, verified_by = ?, verified_at = NOW() WHERE id_transaksi = ? AND status_pembayaran = 'Menunggu'", normalizedStatus, noteArg, adminId, txId)
	if err != nil {
		LogStatus("ProsesPembayaranController", "ReviewTransaction", "ERROR", "Gagal memperbarui status transaksi ID %d: %v", txId, err)
		return false, err
	}

	if normalizedStatus == "Berhasil" {
		_, err := tx.Exec("UPDATE pengguna SET is_premium = 1 WHERE id_pengguna = ?", userId)
		if err != nil {
			LogStatus("ProsesPembayaranController", "ReviewTransaction", "ERROR", "Gagal mengaktifkan Premium untuk User ID %d: %v", userId, err)
			return false, err
		}
	}

	if err := tx.Commit(); err != nil {
		return false, err
	}

	LogStatus("ProsesPembayaranController", "ReviewTransaction", "SUCCESS", "Transaksi ID %d diputuskan '%s' oleh Admin ID %d (User ID: %d)", txId, normalizedStatus, adminId, userId)
	return true, nil
}

func (c *ProsesPembayaranController) BatalkanTransaksiPengguna(txId, userId int) (bool, error) {
	if txId <= 0 || userId <= 0 {
		return false, fmt.Errorf("%w: transaction_id dan user_id wajib diisi", ErrPaymentBadInput)
	}

	conn, err := GetConnection()
	if err != nil {
		return false, err
	}

	tx, err := conn.Begin()
	if err != nil {
		return false, err
	}
	defer tx.Rollback()

	var ownerId int
	var currentStatus string
	err = tx.QueryRow("SELECT id_pengguna, status_pembayaran FROM transaksi WHERE id_transaksi = ? FOR UPDATE", txId).Scan(&ownerId, &currentStatus)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return false, ErrPaymentNotFound
		}
		return false, err
	}
	if ownerId != userId {
		return false, fmt.Errorf("%w: transaksi bukan milik pengguna ini", ErrPaymentUnauthorized)
	}
	if !strings.EqualFold(currentStatus, "Menunggu") {
		return false, fmt.Errorf("%w: hanya transaksi berstatus Menunggu yang dapat dibatalkan", ErrPaymentBadInput)
	}

	result, err := tx.Exec("UPDATE transaksi SET status_pembayaran = 'Gagal', admin_note = 'Dibatalkan oleh pengguna' WHERE id_transaksi = ? AND status_pembayaran = 'Menunggu'", txId)
	if err != nil {
		return false, err
	}
	if affected, err := result.RowsAffected(); err != nil {
		return false, err
	} else if affected == 0 {
		return false, ErrPaymentConflict
	}
	if err := tx.Commit(); err != nil {
		return false, err
	}
	return true, nil
}

func (c *ProsesPembayaranController) AmbilRiwayatPembayaran(userId int) ([]TransaksiDTO, error) {
	if userId <= 0 {
		return nil, fmt.Errorf("%w: user_id wajib diisi", ErrPaymentBadInput)
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("ProsesPembayaranController", "GetUserTransactions", "ERROR", "Koneksi database gagal untuk User ID %d: %v", userId, err)
		return nil, err
	}

	query := transaksiSelectCols + `WHERE t.id_pengguna = ? ORDER BY t.tanggal_transaksi DESC, t.id_transaksi DESC`
	rows, err := conn.Query(query, userId)
	if err != nil {
		LogStatus("ProsesPembayaranController", "GetUserTransactions", "ERROR", "Gagal query transaksi User ID %d: %v", userId, err)
		return nil, err
	}
	defer rows.Close()

	list := make([]TransaksiDTO, 0)
	for rows.Next() {
		t, err := scanTransaksiDTO(rows)
		if err != nil {
			LogStatus("ProsesPembayaranController", "GetUserTransactions", "ERROR", "Gagal scan transaksi User ID %d: %v", userId, err)
			return nil, err
		}
		list = append(list, t)
	}
	if err := rows.Err(); err != nil {
		LogStatus("ProsesPembayaranController", "GetUserTransactions", "ERROR", "Gagal membaca transaksi User ID %d: %v", userId, err)
		return nil, err
	}
	LogStatus("ProsesPembayaranController", "GetUserTransactions", "SUCCESS", "Berhasil mengambil %d transaksi untuk User ID %d", len(list), userId)
	return list, nil
}

func (c *ProsesPembayaranController) AmbilSemuaTransaksi() ([]TransaksiDTO, error) {
	return c.AmbilSemuaTransaksiTerfilter("", "")
}

func (c *ProsesPembayaranController) AmbilSemuaTransaksiTerfilter(statusFilter, search string) ([]TransaksiDTO, error) {
	whereParts := make([]string, 0)
	params := make([]interface{}, 0)

	if st := strings.TrimSpace(statusFilter); st != "" && !strings.EqualFold(st, "all") {
		norm, ok := normalizePaymentStatus(st)
		if !ok {
			return nil, fmt.Errorf("%w: filter status transaksi tidak valid", ErrPaymentBadInput)
		}
		whereParts = append(whereParts, "t.status_pembayaran = ?")
		params = append(params, norm)
	}
	if kw := strings.TrimSpace(search); kw != "" {
		like := "%" + strings.ToLower(kw) + "%"
		whereParts = append(whereParts, `(LOWER(u.username) LIKE ? OR LOWER(u.email) LIKE ? OR LOWER(t.metode_pembayaran) LIKE ? OR CAST(t.id_transaksi AS CHAR) LIKE ?)`)
		params = append(params, like, like, like, like)
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("ProsesPembayaranController", "GetAllTransactions", "ERROR", "Koneksi database gagal: %v", err)
		return nil, err
	}

	query := transaksiSelectCols
	if len(whereParts) > 0 {
		query += "WHERE " + strings.Join(whereParts, " AND ") + " "
	}
	query += `ORDER BY t.tanggal_transaksi DESC, t.id_transaksi DESC`

	rows, err := conn.Query(query, params...)
	if err != nil {
		LogStatus("ProsesPembayaranController", "GetAllTransactions", "ERROR", "Gagal query semua transaksi: %v", err)
		return nil, err
	}
	defer rows.Close()

	list := make([]TransaksiDTO, 0)
	for rows.Next() {
		t, err := scanTransaksiDTO(rows)
		if err != nil {
			LogStatus("ProsesPembayaranController", "GetAllTransactions", "ERROR", "Gagal scan transaksi: %v", err)
			return nil, err
		}
		list = append(list, t)
	}
	if err := rows.Err(); err != nil {
		LogStatus("ProsesPembayaranController", "GetAllTransactions", "ERROR", "Gagal membaca daftar transaksi: %v", err)
		return nil, err
	}
	LogStatus("ProsesPembayaranController", "GetAllTransactions", "SUCCESS", "Admin berhasil mengambil %d seluruh transaksi", len(list))
	return list, nil
}

type UserController struct{}

func NewUserController() *UserController {
	return &UserController{}
}

func (c *UserController) SearchUser(emailOrUsername string) (*UserDTO, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("UserController", "GetUserProfile", "ERROR", "Koneksi database gagal untuk '%s': %v", emailOrUsername, err)
		return nil, err
	}

	query := `SELECT id_pengguna, username, email, role, is_premium,
                     COALESCE(is_active, 1), COALESCE(suspend_reason, ''),
                     COALESCE(DATE_FORMAT(suspended_at, '%Y-%m-%d %H:%i:%s'), '')
              FROM pengguna WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?)`

	var (
		u         UserDTO
		isPremium int
		isActive  int
	)
	err = conn.QueryRow(query, emailOrUsername, emailOrUsername).Scan(
		&u.IdPengguna, &u.Username, &u.Email, &u.Role, &isPremium,
		&isActive, &u.SuspendReason, &u.SuspendedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			LogStatus("UserController", "GetUserProfile", "NOT_FOUND", "Profil pengguna '%s' tidak ditemukan", emailOrUsername)
			return nil, nil
		}
		LogStatus("UserController", "GetUserProfile", "ERROR", "Gagal query profil pengguna '%s': %v", emailOrUsername, err)
		return nil, err
	}
	u.IsPremium = isPremium == 1
	u.IsActive = isActive == 1
	LogStatus("UserController", "GetUserProfile", "SUCCESS", "Profil pengguna '%s' (ID: %d, Role: %s, Premium: %t) berhasil dimuat", emailOrUsername, u.IdPengguna, u.Role, u.IsPremium)
	return &u, nil
}

func (c *UserController) AmbilUserById(id int) (*UserDTO, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("UserController", "GetUserById", "ERROR", "Koneksi database gagal untuk User ID %d: %v", id, err)
		return nil, err
	}

	var (
		u         UserDTO
		isPremium int
		isActive  int
	)
	err = conn.QueryRow(`SELECT id_pengguna, username, email, role, is_premium,
                                COALESCE(is_active, 1), COALESCE(suspend_reason, ''),
                                COALESCE(DATE_FORMAT(suspended_at, '%Y-%m-%d %H:%i:%s'), '')
                         FROM pengguna WHERE id_pengguna = ?`, id).Scan(
		&u.IdPengguna, &u.Username, &u.Email, &u.Role, &isPremium,
		&isActive, &u.SuspendReason, &u.SuspendedAt,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			LogStatus("UserController", "GetUserById", "NOT_FOUND", "Pengguna ID %d tidak ditemukan", id)
			return nil, nil
		}
		LogStatus("UserController", "GetUserById", "ERROR", "Gagal query user ID %d: %v", id, err)
		return nil, err
	}
	u.IsPremium = isPremium == 1
	u.IsActive = isActive == 1
	LogStatus("UserController", "GetUserById", "SUCCESS", "Pengguna ID %d ('%s', Role: %s) berhasil dimuat", id, u.Username, u.Role)
	return &u, nil
}

func (c *UserController) PerbaruiProfil(id int, newUsername, newEmail, newPassword string) (bool, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("UserController", "UpdateProfile", "ERROR", "Koneksi database gagal untuk User ID %d: %v", id, err)
		return false, err
	}

	if id <= 0 {
		lookup := strings.TrimSpace(newEmail)
		if lookup == "" {
			lookup = strings.TrimSpace(newUsername)
		}
		if lookup != "" {
			err = conn.QueryRow("SELECT id_pengguna FROM pengguna WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?) LIMIT 1", lookup, lookup).Scan(&id)
			if err != nil {
				return false, err
			}
		}
	}
	if id <= 0 {
		return false, errors.New("ID pengguna tidak ditemukan untuk update profil")
	}

	tx, err := conn.Begin()
	if err != nil {
		return false, err
	}
	defer tx.Rollback()

	var currentEmail string
	if err := tx.QueryRow("SELECT email FROM pengguna WHERE id_pengguna = ? FOR UPDATE", id).Scan(&currentEmail); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return false, errors.New("Pengguna tidak ditemukan.")
		}
		return false, err
	}
	requestedEmail := strings.TrimSpace(newEmail)
	if requestedEmail != "" && !strings.EqualFold(requestedEmail, strings.TrimSpace(currentEmail)) {
		return false, errors.New("Email tidak dapat diubah karena merupakan identitas akun permanen.")
	}
	updates := make([]string, 0)
	params := make([]interface{}, 0)

	trimmedUsername := strings.TrimSpace(newUsername)
	if trimmedUsername != "" {
		updates = append(updates, "username = ?")
		params = append(params, trimmedUsername)
	}
	if strings.TrimSpace(newPassword) != "" {
		updates = append(updates, "password = ?")
		params = append(params, strings.TrimSpace(newPassword))
	}

	if len(updates) == 0 {
		LogStatus("UserController", "UpdateProfile", "NO_OP", "Tidak ada data yang diubah untuk User ID %d", id)
		return true, nil
	}

	query := "UPDATE pengguna SET " + strings.Join(updates, ", ") + " WHERE id_pengguna = ?"
	params = append(params, id)

	res, err := tx.Exec(query, params...)
	if err != nil {
		LogStatus("UserController", "UpdateProfile", "ERROR", "Gagal update profil User ID %d: %v", id, err)
		return false, err
	}
	ra, _ := res.RowsAffected()
	if ra > 0 {
		if err := tx.Commit(); err != nil {
			return false, err
		}
		LogStatus("UserController", "UpdateProfile", "SUCCESS", "Profil User ID %d berhasil diperbarui", id)
		return true, nil
	}

	if err := tx.Commit(); err != nil {
		return false, err
	}
	LogStatus("UserController", "UpdateProfile", "SUCCESS", "Profil User ID %d sudah sesuai dengan data tersimpan", id)
	return true, nil
}

func (c *UserController) RequestDaftar() ([]UserDTO, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("UserController", "GetAllUsers", "ERROR", "Koneksi database gagal: %v", err)
		return nil, err
	}

	rows, err := conn.Query(`SELECT id_pengguna, username, email, role, is_premium,
                                   COALESCE(is_active, 1), COALESCE(suspend_reason, ''),
                                   COALESCE(DATE_FORMAT(suspended_at, '%Y-%m-%d %H:%i:%s'), '')
                            FROM pengguna ORDER BY id_pengguna ASC`)
	if err != nil {
		LogStatus("UserController", "GetAllUsers", "ERROR", "Gagal query daftar pengguna: %v", err)
		return nil, err
	}
	defer rows.Close()

	list := make([]UserDTO, 0)
	for rows.Next() {
		var (
			u         UserDTO
			isPremium int
			isActive  int
		)
		if err := rows.Scan(&u.IdPengguna, &u.Username, &u.Email, &u.Role, &isPremium, &isActive, &u.SuspendReason, &u.SuspendedAt); err != nil {
			LogStatus("UserController", "GetAllUsers", "ERROR", "Gagal scan data pengguna: %v", err)
			return nil, err
		}
		u.IsPremium = isPremium == 1
		u.IsActive = isActive == 1
		list = append(list, u)
	}
	LogStatus("UserController", "GetAllUsers", "SUCCESS", "Admin berhasil mengambil %d pengguna", len(list))
	return list, nil
}

func (c *UserController) TambahUser(username, email, password, role string, isPremium bool) (bool, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("UserController", "CreateUserByAdmin", "ERROR", "Koneksi database gagal: %v", err)
		return false, err
	}

	premiumVal := 0
	if isPremium && role != "Admin" {
		premiumVal = 1
	}

	_, err = conn.Exec("INSERT INTO pengguna (username, email, password, role, is_premium) VALUES (?, ?, ?, ?, ?)",
		username, email, password, role, premiumVal)
	if err != nil {
		LogStatus("UserController", "CreateUserByAdmin", "ERROR", "Admin gagal membuat user '%s': %v", username, err)
		return false, err
	}
	LogStatus("UserController", "CreateUserByAdmin", "SUCCESS", "Admin berhasil membuat user '%s' (Role: %s, Premium: %t)", username, role, isPremium)
	return true, nil
}

func (c *UserController) SubmitData(id int, username, email, role string, isPremium *bool, password string) (bool, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("UserController", "UpdateUserByAdmin", "ERROR", "Koneksi database gagal untuk User ID %d: %v", id, err)
		return false, err
	}

	if id <= 0 && strings.TrimSpace(email) != "" {
		_ = conn.QueryRow("SELECT id_pengguna FROM pengguna WHERE LOWER(email) = LOWER(?)", strings.TrimSpace(email)).Scan(&id)
	}
	if id <= 0 {
		return false, errors.New("ID pengguna tidak ditemukan untuk update")
	}

	tx, err := conn.Begin()
	if err != nil {
		return false, err
	}
	defer tx.Rollback()

	var currentEmail string
	if err := tx.QueryRow("SELECT email FROM pengguna WHERE id_pengguna = ? FOR UPDATE", id).Scan(&currentEmail); err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return false, errors.New("Pengguna tidak ditemukan.")
		}
		return false, err
	}
	requestedEmail := strings.TrimSpace(email)
	if requestedEmail != "" && !strings.EqualFold(requestedEmail, strings.TrimSpace(currentEmail)) {
		return false, errors.New("Email tidak dapat diubah karena merupakan identitas akun permanen.")
	}
	updates := make([]string, 0)
	params := make([]interface{}, 0)

	trimmedUsername := strings.TrimSpace(username)
	if trimmedUsername != "" {
		updates = append(updates, "username = ?")
		params = append(params, trimmedUsername)
	}
	if strings.TrimSpace(role) != "" {
		updates = append(updates, "role = ?")
		params = append(params, strings.TrimSpace(role))
	}
	if isPremium != nil {
		updates = append(updates, "is_premium = ?")
		pVal := 0
		if *isPremium {
			pVal = 1
		}
		params = append(params, pVal)
	}
	if strings.TrimSpace(password) != "" {
		updates = append(updates, "password = ?")
		params = append(params, strings.TrimSpace(password))
	}

	if len(updates) == 0 {
		LogStatus("UserController", "UpdateUserByAdmin", "NO_OP", "Tidak ada perubahan untuk User ID %d", id)
		return true, nil
	}

	query := "UPDATE pengguna SET " + strings.Join(updates, ", ") + " WHERE id_pengguna = ?"
	params = append(params, id)

	res, err := tx.Exec(query, params...)
	if err != nil {
		LogStatus("UserController", "UpdateUserByAdmin", "ERROR", "Admin gagal update User ID %d: %v", id, err)
		return false, err
	}
	ra, _ := res.RowsAffected()
	if ra > 0 {
		if err := tx.Commit(); err != nil {
			return false, err
		}
		LogStatus("UserController", "UpdateUserByAdmin", "SUCCESS", "Admin berhasil update User ID %d", id)
		return true, nil
	}
	if err := tx.Commit(); err != nil {
		return false, err
	}
	return true, nil
}

func (c *UserController) DeleteUser(id int) (bool, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("UserController", "DeleteUserByAdmin", "ERROR", "Koneksi database gagal: %v", err)
		return false, err
	}
	res, err := conn.Exec("DELETE FROM pengguna WHERE id_pengguna = ?", id)
	if err != nil {
		LogStatus("UserController", "DeleteUserByAdmin", "ERROR", "Admin gagal menghapus User ID %d: %v", id, err)
		return false, err
	}
	ra, _ := res.RowsAffected()
	if ra > 0 {
		LogStatus("UserController", "DeleteUserByAdmin", "SUCCESS", "Admin berhasil menghapus User ID %d", id)
		return true, nil
	}
	LogStatus("UserController", "DeleteUserByAdmin", "NOT_FOUND", "User ID %d tidak ditemukan untuk dihapus", id)
	return false, nil
}

func (c *UserController) CekStatusAktifUser(id int) (bool, string, error) {
	if id <= 0 {
		return true, "", nil
	}
	conn, err := GetConnection()
	if err != nil {
		return true, "", err
	}
	var (
		isActive int
		reason   string
	)
	err = conn.QueryRow("SELECT COALESCE(is_active, 1), COALESCE(suspend_reason, '') FROM pengguna WHERE id_pengguna = ?", id).Scan(&isActive, &reason)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			return true, "", nil
		}
		return true, "", err
	}
	return isActive == 1, reason, nil
}

var ErrSelfSuspend = errors.New("Tidak dapat menonaktifkan akun Anda sendiri yang sedang aktif.")

func (c *UserController) UbahStatusAktifUser(targetId, adminId int, isActive bool, reason string, suspendComics bool) (bool, int, error) {
	if targetId <= 0 {
		return false, 0, errors.New("ID pengguna wajib diisi.")
	}
	if !isActive && adminId > 0 && targetId == adminId {
		return false, 0, ErrSelfSuspend
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("UserController", "SetUserActiveStatus", "ERROR", "Koneksi database gagal: %v", err)
		return false, 0, err
	}

	tx, err := conn.Begin()
	if err != nil {
		return false, 0, err
	}
	defer tx.Rollback()

	var exists int
	if err := tx.QueryRow("SELECT COUNT(*) FROM pengguna WHERE id_pengguna = ?", targetId).Scan(&exists); err != nil {
		return false, 0, err
	}
	if exists == 0 {
		return false, 0, nil
	}

	trimmedReason := strings.TrimSpace(reason)
	if len(trimmedReason) > 500 {
		trimmedReason = trimmedReason[:500]
	}

	if isActive {
		_, err = tx.Exec("UPDATE pengguna SET is_active = 1, suspend_reason = NULL, suspended_at = NULL WHERE id_pengguna = ?", targetId)
	} else {
		var reasonVal interface{}
		if trimmedReason != "" {
			reasonVal = trimmedReason
		}
		_, err = tx.Exec("UPDATE pengguna SET is_active = 0, suspend_reason = ?, suspended_at = NOW() WHERE id_pengguna = ?", reasonVal, targetId)
	}
	if err != nil {
		return false, 0, err
	}

	affectedComics := 0
	if !isActive && suspendComics {
		res, err := tx.Exec("UPDATE komik SET is_active = 0 WHERE creatorID = ? AND COALESCE(is_active, 1) = 1", targetId)
		if err != nil {
			return false, 0, err
		}
		n, _ := res.RowsAffected()
		affectedComics = int(n)
	}

	if err := tx.Commit(); err != nil {
		return false, 0, err
	}

	statusLabel := "diaktifkan"
	if !isActive {
		statusLabel = "dinonaktifkan (suspended)"
	}
	LogStatus("UserController", "SetUserActiveStatus", "SUCCESS", "User ID %d berhasil %s oleh Admin ID %d (komik ikut nonaktif: %d)", targetId, statusLabel, adminId, affectedComics)
	return true, affectedComics, nil
}

type ProfilController struct{}

func NewProfilController() *ProfilController {
	return &ProfilController{}
}

func (c *ProfilController) AmbilFotoProfil(idUser int) (*ProfilDTO, error) {
	if idUser <= 0 {
		LogStatus("ProfilController", "GetProfilePicture", "FAILED", "ID pengguna tidak valid: %d", idUser)
		return nil, errors.New("ID pengguna tidak valid")
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("ProfilController", "GetProfilePicture", "FAILED", "Koneksi database gagal untuk user ID %d: %v", idUser, err)
		return nil, err
	}

	var profile ProfilDTO
	err = conn.QueryRow(`
		SELECT id, id_user, path_file
		FROM profil
		WHERE id_user = ? LIMIT 1`, idUser).Scan(&profile.Id, &profile.IdUser, &profile.PathFile)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			LogStatus("ProfilController", "GetProfilePicture", "FAILED", "Foto profil user ID %d belum tersedia di tabel profil", idUser)
			return nil, nil
		}
		LogStatus("ProfilController", "GetProfilePicture", "FAILED", "Gagal mengambil foto profil user ID %d: %v", idUser, err)
		return nil, err
	}

	if strings.TrimSpace(profile.PathFile) == "" {
		return nil, nil
	}

	LogStatus("ProfilController", "GetProfilePicture", "SUCCESS", "Foto profil user ID %d berhasil diambil dari tabel profil (%s)", idUser, profile.PathFile)
	return &profile, nil
}

func (c *ProfilController) SimpanFotoProfil(idUser int, photoData []byte, mimeType string) (string, error) {
	if idUser <= 0 {
		LogStatus("ProfilController", "SetProfilePicture", "FAILED", "ID pengguna tidak valid: %d", idUser)
		return "", errors.New("ID pengguna tidak valid")
	}
	if len(photoData) == 0 || len(photoData) > 1<<20 {
		LogStatus("ProfilController", "SetProfilePicture", "FAILED", "Data foto kosong atau melebihi batas 1 MB untuk user ID %d", idUser)
		return "", errors.New("Data foto kosong atau melebihi batas 1 MB")
	}
	mimeType = strings.ToLower(strings.TrimSpace(mimeType))
	ext := ""
	switch mimeType {
	case "image/jpeg":
		ext = ".jpg"
	case "image/png":
		ext = ".png"
	case "image/webp":
		ext = ".webp"
	default:
		LogStatus("ProfilController", "SetProfilePicture", "FAILED", "Format foto tidak didukung (%s) untuk user ID %d", mimeType, idUser)
		return "", errors.New("Format foto harus JPG, PNG, atau WEBP")
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("ProfilController", "SetProfilePicture", "FAILED", "Koneksi database gagal untuk user ID %d: %v", idUser, err)
		return "", err
	}

	var exists int
	if err := conn.QueryRow("SELECT COUNT(*) FROM pengguna WHERE id_pengguna = ?", idUser).Scan(&exists); err != nil {
		LogStatus("ProfilController", "SetProfilePicture", "FAILED", "Gagal memeriksa user ID %d: %v", idUser, err)
		return "", err
	}
	if exists == 0 {
		LogStatus("ProfilController", "SetProfilePicture", "FAILED", "Pengguna ID %d tidak ditemukan", idUser)
		return "", errors.New("Pengguna tidak ditemukan")
	}

	storageDir := resolveStorageDirForCovers()
	avatarsDir := filepath.Join(storageDir, "avatars")
	if err := os.MkdirAll(avatarsDir, 0o755); err != nil {
		LogStatus("ProfilController", "SetProfilePicture", "FAILED", "Gagal membuat folder avatars: %v", err)
		return "", err
	}

	// Bersihkan file avatar lama user jika berbeda ekstensi
	for _, oldExt := range []string{".jpg", ".jpeg", ".png", ".webp"} {
		_ = os.Remove(filepath.Join(avatarsDir, fmt.Sprintf("user_%d%s", idUser, oldExt)))
	}

	fileName := fmt.Sprintf("user_%d_%d%s", idUser, time.Now().Unix(), ext)
	diskPath := filepath.Join(avatarsDir, fileName)
	if err := os.WriteFile(diskPath, photoData, 0o644); err != nil {
		LogStatus("ProfilController", "SetProfilePicture", "FAILED", "Gagal menulis file avatar user ID %d: %v", idUser, err)
		return "", err
	}

	webPath := "/storage/avatars/" + fileName

	var existingID int
	err = conn.QueryRow("SELECT id FROM profil WHERE id_user = ? LIMIT 1", idUser).Scan(&existingID)
	if err == nil && existingID > 0 {
		_, err = conn.Exec("UPDATE profil SET path_file = ? WHERE id = ?", webPath, existingID)
	} else {
		_, err = conn.Exec("INSERT INTO profil (id_user, path_file) VALUES (?, ?)", idUser, webPath)
	}
	if err != nil {
		LogStatus("ProfilController", "SetProfilePicture", "FAILED", "Gagal menyimpan path_file ke tabel profil untuk user ID %d: %v", idUser, err)
		return "", err
	}

	LogStatus("ProfilController", "SetProfilePicture", "SUCCESS", "Foto profil user ID %d berhasil disimpan ke tabel profil (%s)", idUser, webPath)
	return webPath, nil
}

func (c *ProfilController) HapusFotoProfil(idUser int) (bool, error) {
	if idUser <= 0 {
		LogStatus("ProfilController", "DeleteProfilePicture", "FAILED", "ID pengguna tidak valid: %d", idUser)
		return false, errors.New("ID pengguna tidak valid")
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("ProfilController", "DeleteProfilePicture", "FAILED", "Koneksi database gagal untuk user ID %d: %v", idUser, err)
		return false, err
	}

	var oldPath string
	_ = conn.QueryRow("SELECT path_file FROM profil WHERE id_user = ? LIMIT 1", idUser).Scan(&oldPath)
	if strings.HasPrefix(oldPath, "/storage/") {
		rel := strings.TrimPrefix(oldPath, "/storage/")
		_ = os.Remove(filepath.Join(resolveStorageDirForCovers(), filepath.FromSlash(rel)))
	}

	res, err := conn.Exec("DELETE FROM profil WHERE id_user = ?", idUser)
	if err != nil {
		LogStatus("ProfilController", "DeleteProfilePicture", "FAILED", "Gagal menghapus foto profil user ID %d dari tabel profil: %v", idUser, err)
		return false, err
	}

	ra, _ := res.RowsAffected()
	if ra > 0 {
		LogStatus("ProfilController", "DeleteProfilePicture", "SUCCESS", "Foto profil user ID %d berhasil dihapus dari tabel profil", idUser)
		return true, nil
	}

	LogStatus("ProfilController", "DeleteProfilePicture", "FAILED", "Foto profil user ID %d tidak ditemukan di tabel profil", idUser)
	return false, nil
}

type ComicViewsController struct{}

func NewComicViewsController() *ComicViewsController {
	return &ComicViewsController{}
}

func (c *ComicViewsController) CatatViewKomik(idComic int, idPengguna *int) (bool, error) {
	if idComic <= 0 {
		LogStatus("ComicViewsController", "RecordView", "FAILED", "ID komik tidak valid: %d", idComic)
		return false, errors.New("ID komik tidak valid")
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("ComicViewsController", "RecordView", "FAILED", "Koneksi database gagal untuk komik ID %d: %v", idComic, err)
		return false, err
	}

	var errExec error
	if idPengguna != nil && *idPengguna > 0 {
		_, errExec = conn.Exec("INSERT INTO comic_views (id_comic, id_pengguna, viewed_at) VALUES (?, ?, NOW())", idComic, *idPengguna)
	} else {
		_, errExec = conn.Exec("INSERT INTO comic_views (id_comic, id_pengguna, viewed_at) VALUES (?, NULL, NOW())", idComic)
	}

	if errExec != nil {
		LogStatus("ComicViewsController", "RecordView", "FAILED", "Gagal mencatat view untuk komik ID %d: %v", idComic, errExec)
		return false, errExec
	}

	LogStatus("ComicViewsController", "RecordView", "SUCCESS", "Berhasil mencatat view untuk komik ID %d", idComic)
	return true, nil
}

func (c *ComicViewsController) AmbilTotalViewKomik(idComic int) (int, error) {
	if idComic <= 0 {
		LogStatus("ComicViewsController", "GetComicViews", "FAILED", "ID komik tidak valid: %d", idComic)
		return 0, errors.New("ID komik tidak valid")
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("ComicViewsController", "GetComicViews", "FAILED", "Koneksi database gagal untuk komik ID %d: %v", idComic, err)
		return 0, err
	}

	var count int
	err = conn.QueryRow("SELECT COUNT(*) FROM comic_views WHERE id_comic = ?", idComic).Scan(&count)
	if err != nil {
		LogStatus("ComicViewsController", "GetComicViews", "FAILED", "Gagal mengambil jumlah view komik ID %d: %v", idComic, err)
		return 0, err
	}

	LogStatus("ComicViewsController", "GetComicViews", "SUCCESS", "Total view komik ID %d adalah %d views", idComic, count)
	return count, nil
}

type PengajuanKreatorController struct{}

func NewPengajuanKreatorController() *PengajuanKreatorController {
	return &PengajuanKreatorController{}
}

func (c *PengajuanKreatorController) KirimPengajuan(idPengguna int, alasan, pengalaman string) (*PengajuanKreatorDTO, error) {
	if idPengguna <= 0 {
		LogStatus("PengajuanKreatorController", "SubmitPengajuan", "FAILED", "ID pengguna tidak valid: %d", idPengguna)
		return nil, errors.New("ID pengguna tidak valid")
	}

	alasanTrim := strings.TrimSpace(alasan)
	pengalamanTrim := strings.TrimSpace(pengalaman)
	if len(alasanTrim) < 20 {
		LogStatus("PengajuanKreatorController", "SubmitPengajuan", "FAILED", "Alasan pengajuan kurang dari 20 karakter untuk user ID %d", idPengguna)
		return nil, errors.New("Alasan pengajuan minimal 20 karakter")
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("PengajuanKreatorController", "SubmitPengajuan", "FAILED", "Koneksi database gagal untuk user ID %d: %v", idPengguna, err)
		return nil, err
	}

	var existingID int
	var existingStatus string
	err = conn.QueryRow(
		"SELECT id_pengajuan, status FROM pengajuan_kreator WHERE id_pengguna = ? AND status IN ('Pending', 'Approved') ORDER BY id_pengajuan DESC LIMIT 1",
		idPengguna,
	).Scan(&existingID, &existingStatus)
	if err == nil && existingID > 0 {
		LogStatus("PengajuanKreatorController", "SubmitPengajuan", "FAILED", "User ID %d sudah memiliki pengajuan kreator berstatus %s (ID %d)", idPengguna, existingStatus, existingID)
		return nil, fmt.Errorf("Anda sudah memiliki pengajuan kreator berstatus %s", existingStatus)
	}

	res, err := conn.Exec(
		"INSERT INTO pengajuan_kreator (id_pengguna, alasan, pengalaman, status, tanggal_pengajuan) VALUES (?, ?, ?, 'Pending', NOW())",
		idPengguna, alasanTrim, pengalamanTrim,
	)
	if err != nil {
		LogStatus("PengajuanKreatorController", "SubmitPengajuan", "FAILED", "Gagal menyimpan pengajuan kreator user ID %d: %v", idPengguna, err)
		return nil, err
	}

	newID, _ := res.LastInsertId()
	LogStatus("PengajuanKreatorController", "KirimPengajuan", "SUCCESS", "Pengajuan kreator ID %d berhasil dikirim oleh user ID %d", newID, idPengguna)
	return c.AmbilPengajuanById(int(newID))
}

func (c *PengajuanKreatorController) AmbilPengajuanById(idPengajuan int) (*PengajuanKreatorDTO, error) {
	if idPengajuan <= 0 {
		LogStatus("PengajuanKreatorController", "GetPengajuanByID", "FAILED", "ID pengajuan tidak valid: %d", idPengajuan)
		return nil, errors.New("ID pengajuan tidak valid")
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("PengajuanKreatorController", "GetPengajuanByID", "FAILED", "Koneksi database gagal: %v", err)
		return nil, err
	}

	var item PengajuanKreatorDTO
	var pengalamanNull sql.NullString
	err = conn.QueryRow(`
		SELECT pk.id_pengajuan, pk.id_pengguna, p.username, p.email, pk.alasan, pk.pengalaman, pk.status,
		       DATE_FORMAT(pk.tanggal_pengajuan, '%Y-%m-%dT%H:%i:%s')
		FROM pengajuan_kreator pk
		JOIN pengguna p ON p.id_pengguna = pk.id_pengguna
		WHERE pk.id_pengajuan = ? LIMIT 1`, idPengajuan).Scan(
		&item.IdPengajuan, &item.IdPengguna, &item.Username, &item.Email,
		&item.Alasan, &pengalamanNull, &item.Status, &item.TanggalPengajuan,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			LogStatus("PengajuanKreatorController", "GetPengajuanByID", "FAILED", "Pengajuan kreator ID %d tidak ditemukan", idPengajuan)
			return nil, nil
		}
		LogStatus("PengajuanKreatorController", "GetPengajuanByID", "FAILED", "Gagal mengambil pengajuan ID %d: %v", idPengajuan, err)
		return nil, err
	}
	item.Pengalaman = pengalamanNull.String
	LogStatus("PengajuanKreatorController", "GetPengajuanByID", "SUCCESS", "Pengajuan kreator ID %d berhasil diambil", idPengajuan)
	return &item, nil
}

func (c *PengajuanKreatorController) AmbilPengajuanByUser(idPengguna int) (*PengajuanKreatorDTO, error) {
	if idPengguna <= 0 {
		LogStatus("PengajuanKreatorController", "GetPengajuanByUser", "FAILED", "ID pengguna tidak valid: %d", idPengguna)
		return nil, errors.New("ID pengguna tidak valid")
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("PengajuanKreatorController", "GetPengajuanByUser", "FAILED", "Koneksi database gagal untuk user ID %d: %v", idPengguna, err)
		return nil, err
	}

	var item PengajuanKreatorDTO
	var pengalamanNull sql.NullString
	err = conn.QueryRow(`
		SELECT pk.id_pengajuan, pk.id_pengguna, p.username, p.email, pk.alasan, pk.pengalaman, pk.status,
		       DATE_FORMAT(pk.tanggal_pengajuan, '%Y-%m-%dT%H:%i:%s')
		FROM pengajuan_kreator pk
		JOIN pengguna p ON p.id_pengguna = pk.id_pengguna
		WHERE pk.id_pengguna = ?
		ORDER BY pk.id_pengajuan DESC LIMIT 1`, idPengguna).Scan(
		&item.IdPengajuan, &item.IdPengguna, &item.Username, &item.Email,
		&item.Alasan, &pengalamanNull, &item.Status, &item.TanggalPengajuan,
	)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			LogStatus("PengajuanKreatorController", "GetPengajuanByUser", "SUCCESS", "User ID %d belum memiliki pengajuan kreator", idPengguna)
			return nil, nil
		}
		LogStatus("PengajuanKreatorController", "GetPengajuanByUser", "FAILED", "Gagal mengambil pengajuan user ID %d: %v", idPengguna, err)
		return nil, err
	}
	item.Pengalaman = pengalamanNull.String
	LogStatus("PengajuanKreatorController", "GetPengajuanByUser", "SUCCESS", "Pengajuan kreator user ID %d berhasil diambil (status: %s)", idPengguna, item.Status)
	return &item, nil
}

func (c *PengajuanKreatorController) AmbilSemuaPengajuan(statusFilter string) ([]PengajuanKreatorDTO, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("PengajuanKreatorController", "GetAllPengajuan", "FAILED", "Koneksi database gagal: %v", err)
		return nil, err
	}

	query := `
		SELECT pk.id_pengajuan, pk.id_pengguna, p.username, p.email, pk.alasan, pk.pengalaman, pk.status,
		       DATE_FORMAT(pk.tanggal_pengajuan, '%Y-%m-%dT%H:%i:%s')
		FROM pengajuan_kreator pk
		JOIN pengguna p ON p.id_pengguna = pk.id_pengguna`
	args := make([]interface{}, 0)

	filterTrim := strings.TrimSpace(statusFilter)
	if filterTrim != "" && !strings.EqualFold(filterTrim, "all") {
		query += " WHERE pk.status = ?"
		args = append(args, filterTrim)
	}
	query += " ORDER BY pk.id_pengajuan DESC"

	rows, err := conn.Query(query, args...)
	if err != nil {
		LogStatus("PengajuanKreatorController", "GetAllPengajuan", "FAILED", "Gagal query daftar pengajuan kreator: %v", err)
		return nil, err
	}
	defer rows.Close()

	list := make([]PengajuanKreatorDTO, 0)
	for rows.Next() {
		var item PengajuanKreatorDTO
		var pengalamanNull sql.NullString
		if err := rows.Scan(
			&item.IdPengajuan, &item.IdPengguna, &item.Username, &item.Email,
			&item.Alasan, &pengalamanNull, &item.Status, &item.TanggalPengajuan,
		); err != nil {
			LogStatus("PengajuanKreatorController", "GetAllPengajuan", "FAILED", "Gagal scan pengajuan kreator: %v", err)
			return nil, err
		}
		item.Pengalaman = pengalamanNull.String
		list = append(list, item)
	}

	LogStatus("PengajuanKreatorController", "GetAllPengajuan", "SUCCESS", "Berhasil mengambil %d data pengajuan kreator", len(list))
	return list, nil
}

func (c *PengajuanKreatorController) ProsesPengajuan(idPengajuan int, nextStatus string) (bool, error) {
	if idPengajuan <= 0 {
		LogStatus("PengajuanKreatorController", "ProcessPengajuan", "FAILED", "ID pengajuan tidak valid: %d", idPengajuan)
		return false, errors.New("ID pengajuan tidak valid")
	}

	nextNorm := strings.TrimSpace(nextStatus)
	if !strings.EqualFold(nextNorm, "Approved") && !strings.EqualFold(nextNorm, "Rejected") {
		LogStatus("PengajuanKreatorController", "ProcessPengajuan", "FAILED", "Status tidak valid '%s' untuk pengajuan ID %d", nextStatus, idPengajuan)
		return false, errors.New("Status harus 'Approved' atau 'Rejected'")
	}
	if strings.EqualFold(nextNorm, "Approved") {
		nextNorm = "Approved"
	} else {
		nextNorm = "Rejected"
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("PengajuanKreatorController", "ProcessPengajuan", "FAILED", "Koneksi database gagal untuk pengajuan ID %d: %v", idPengajuan, err)
		return false, err
	}

	tx, err := conn.Begin()
	if err != nil {
		LogStatus("PengajuanKreatorController", "ProcessPengajuan", "FAILED", "Gagal memulai transaksi untuk pengajuan ID %d: %v", idPengajuan, err)
		return false, err
	}
	defer func() {
		if err != nil {
			_ = tx.Rollback()
		}
	}()

	var idPengguna int
	var currentStatus string
	err = tx.QueryRow("SELECT id_pengguna, status FROM pengajuan_kreator WHERE id_pengajuan = ? LIMIT 1", idPengajuan).Scan(&idPengguna, &currentStatus)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			LogStatus("PengajuanKreatorController", "ProcessPengajuan", "FAILED", "Pengajuan ID %d tidak ditemukan", idPengajuan)
			return false, errors.New("Pengajuan kreator tidak ditemukan")
		}
		LogStatus("PengajuanKreatorController", "ProcessPengajuan", "FAILED", "Gagal membaca pengajuan ID %d: %v", idPengajuan, err)
		return false, err
	}
	if currentStatus != "Pending" {
		LogStatus("PengajuanKreatorController", "ProcessPengajuan", "FAILED", "Pengajuan ID %d sudah diproses dengan status %s", idPengajuan, currentStatus)
		return false, fmt.Errorf("Pengajuan sudah berstatus %s", currentStatus)
	}

	_, err = tx.Exec("UPDATE pengajuan_kreator SET status = ? WHERE id_pengajuan = ?", nextNorm, idPengajuan)
	if err != nil {
		LogStatus("PengajuanKreatorController", "ProcessPengajuan", "FAILED", "Gagal update status pengajuan ID %d: %v", idPengajuan, err)
		return false, err
	}

	if nextNorm == "Approved" {
		if _, err = tx.Exec("UPDATE pengguna SET role = 'Kreator' WHERE id_pengguna = ? AND role != 'Admin'", idPengguna); err != nil {
			LogStatus("PengajuanKreatorController", "ProcessPengajuan", "FAILED", "Gagal update role pengguna ID %d menjadi Kreator: %v", idPengguna, err)
			return false, err
		}
		if _, err = tx.Exec("INSERT INTO upgrade_kreator (id_pengajuan, id_pengguna, tanggal_upgrade) VALUES (?, ?, NOW())", idPengajuan, idPengguna); err != nil {
			LogStatus("PengajuanKreatorController", "ProcessPengajuan", "FAILED", "Gagal mencatat upgrade_kreator untuk pengajuan ID %d: %v", idPengajuan, err)
			return false, err
		}
	}

	if err = tx.Commit(); err != nil {
		LogStatus("PengajuanKreatorController", "ProcessPengajuan", "FAILED", "Gagal commit transaksi pengajuan ID %d: %v", idPengajuan, err)
		return false, err
	}

	LogStatus("PengajuanKreatorController", "ProcessPengajuan", "SUCCESS", "Pengajuan kreator ID %d berhasil diproses menjadi %s (user ID %d)", idPengajuan, nextNorm, idPengguna)
	return true, nil
}

// Formulir() adalah operasi pengajuan pada alur Pembaca di SRS.
func (c *PengajuanKreatorController) Formulir(idPengguna int, alasan, pengalaman string) (*PengajuanKreatorDTO, error) {
	return c.KirimPengajuan(idPengguna, alasan, pengalaman)
}

// Verify() merepresentasikan verifikasi pengajuan kreator oleh Admin.
func (c *PengajuanKreatorController) Verify(idPengajuan int, nextStatus string) (bool, error) {
	return c.ProsesPengajuan(idPengajuan, nextStatus)
}

func (c *PengajuanKreatorController) GetFormulirByID(idPengajuan int) (*PengajuanKreatorDTO, error) {
	return c.AmbilPengajuanById(idPengajuan)
}

func (c *PengajuanKreatorController) GetFormulirByUser(idPengguna int) (*PengajuanKreatorDTO, error) {
	return c.AmbilPengajuanByUser(idPengguna)
}

func (c *PengajuanKreatorController) GetAllFormulir(statusFilter string) ([]PengajuanKreatorDTO, error) {
	return c.AmbilSemuaPengajuan(statusFilter)
}

func (c *PengajuanKreatorController) GetRiwayatUpgradeKreator() ([]UpgradeKreatorDTO, error) {
	return c.AmbilRiwayatUpgradeKreator()
}

func (c *PengajuanKreatorController) AmbilRiwayatUpgradeKreator() ([]UpgradeKreatorDTO, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("PengajuanKreatorController", "GetAllUpgradeKreator", "FAILED", "Koneksi database gagal: %v", err)
		return nil, err
	}

	rows, err := conn.Query(`
		SELECT uk.id_upgrade, uk.id_pengajuan, uk.id_pengguna, p.username, p.email,
		       DATE_FORMAT(uk.tanggal_upgrade, '%Y-%m-%dT%H:%i:%s')
		FROM upgrade_kreator uk
		JOIN pengguna p ON p.id_pengguna = uk.id_pengguna
		ORDER BY uk.id_upgrade DESC`)
	if err != nil {
		LogStatus("PengajuanKreatorController", "GetAllUpgradeKreator", "FAILED", "Gagal query tabel upgrade_kreator: %v", err)
		return nil, err
	}
	defer rows.Close()

	list := make([]UpgradeKreatorDTO, 0)
	for rows.Next() {
		var item UpgradeKreatorDTO
		if err := rows.Scan(&item.IdUpgrade, &item.IdPengajuan, &item.IdPengguna, &item.Username, &item.Email, &item.TanggalUpgrade); err != nil {
			LogStatus("PengajuanKreatorController", "GetAllUpgradeKreator", "FAILED", "Gagal scan data upgrade_kreator: %v", err)
			return nil, err
		}
		list = append(list, item)
	}

	LogStatus("PengajuanKreatorController", "GetAllUpgradeKreator", "SUCCESS", "Berhasil mengambil %d riwayat upgrade kreator", len(list))
	return list, nil
}

type RekomendasiController struct{}

func NewRekomendasiController() *RekomendasiController {
	return &RekomendasiController{}
}

func (c *RekomendasiController) loadKomikCategoriesMap(conn *sql.DB) (map[int][]string, error) {
	catMap := make(map[int][]string)
	rows, err := conn.Query(`
		SELECT kk.id_komik, kat.nama_kategori
		FROM komik_kategori kk
		JOIN kategori kat ON kat.id_kategori = kk.id_kategori
		ORDER BY kat.nama_kategori ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	for rows.Next() {
		var id int
		var name string
		if err := rows.Scan(&id, &name); err != nil {
			return nil, err
		}
		catMap[id] = append(catMap[id], name)
	}
	return catMap, rows.Err()
}

// Match scores combine category overlap and rating; they are not probabilities.
func recommendationScore(rating float64, categories []string, preferred map[string]bool) (float64, int) {
	if rating < 0 {
		rating = 0
	}
	if rating > 5 {
		rating = 5
	}
	matched := make(map[string]bool)
	for _, category := range categories {
		key := strings.ToLower(strings.TrimSpace(category))
		if key != "" && preferred[key] {
			matched[key] = true
		}
	}
	if len(preferred) == 0 {
		return 0.70 + 0.25*rating/5, 0
	}
	return 0.40 + 0.40*float64(len(matched))/float64(len(preferred)) + 0.15*rating/5, len(matched)
}

func categorySet(categories []string) map[string]bool {
	set := make(map[string]bool)
	for _, category := range categories {
		key := strings.ToLower(strings.TrimSpace(category))
		if key != "" {
			set[key] = true
		}
	}
	return set
}

var ErrRecommendationNotFound = errors.New("Komik tidak ditemukan")

func (c *RekomendasiController) RequestRecommendation(userID, limit int) ([]RekomendasiKomikDTO, string, error) {
	if limit <= 0 || limit > 20 {
		limit = 8
	}

	if userID <= 0 {
		LogStatus("RekomendasiController", "RequestRecommendation", "SUCCESS", "Pengguna belum login / histori baca kosong; rekomendasi dikosongkan")
		return []RekomendasiKomikDTO{}, "empty", nil
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("RekomendasiController", "RequestRecommendation", "FAILED", "Koneksi database gagal untuk User ID %d: %v", userID, err)
		return nil, "error", err
	}

	var readHistoryCount int
	err = conn.QueryRow(`SELECT COUNT(*) FROM histori_baca WHERE id_pengguna = ?`, userID).Scan(&readHistoryCount)
	if err != nil {
		LogStatus("RekomendasiController", "RequestRecommendation", "FAILED", "Gagal memeriksa histori baca User ID %d: %v", userID, err)
		return nil, "error", err
	}

	if readHistoryCount == 0 {
		LogStatus("RekomendasiController", "RequestRecommendation", "SUCCESS", "User ID %d belum memiliki histori baca; rekomendasi komik dikosongkan", userID)
		return []RekomendasiKomikDTO{}, "empty", nil
	}

	catMap, err := c.loadKomikCategoriesMap(conn)
	if err != nil {
		LogStatus("RekomendasiController", "RequestRecommendation", "FAILED", "Gagal memuat peta kategori komik untuk User ID %d: %v", userID, err)
		return nil, "error", err
	}
	preferred := make(map[string]bool)
	prefRows, err := conn.Query(`SELECT DISTINCT kat.nama_kategori FROM kategori kat
		JOIN komik_kategori kk ON kk.id_kategori = kat.id_kategori
		WHERE kk.id_komik IN (
			SELECT b.id_komik FROM histori_baca h JOIN bab b ON b.id_bab = h.id_bab WHERE h.id_pengguna = ?
			UNION SELECT id_komik FROM bookmark WHERE id_pengguna = ?
		)`, userID, userID)
	if err != nil {
		LogStatus("RekomendasiController", "RequestRecommendation", "FAILED", "Gagal memuat preferensi kategori User ID %d: %v", userID, err)
		return nil, "error", err
	}
	for prefRows.Next() {
		var name string
		if err := prefRows.Scan(&name); err != nil {
			prefRows.Close()
			LogStatus("RekomendasiController", "RequestRecommendation", "FAILED", "Gagal scan preferensi kategori User ID %d: %v", userID, err)
			return nil, "error", err
		}
		for key := range categorySet([]string{name}) {
			preferred[key] = true
		}
	}
	err = prefRows.Err()
	prefRows.Close()
	if err != nil {
		LogStatus("RekomendasiController", "RequestRecommendation", "FAILED", "Error baris preferensi kategori User ID %d: %v", userID, err)
		return nil, "error", err
	}

	query := komikSelectCols + `
		WHERE COALESCE(k.verification_status, 'Approved') = 'Approved'
		AND COALESCE(k.is_active, 1) = 1
		AND k.id NOT IN (
			SELECT rb.id_komik FROM histori_baca hb
			JOIN bab rb ON rb.id_bab = hb.id_bab WHERE hb.id_pengguna = ?
		)
		ORDER BY
		(
			SELECT COUNT(*) FROM komik_kategori target
			WHERE target.id_komik = k.id AND target.id_kategori IN (
				SELECT source.id_kategori
				FROM histori_baca hb
				JOIN bab read_bab ON read_bab.id_bab = hb.id_bab
				JOIN komik_kategori source ON source.id_komik = read_bab.id_komik
				WHERE hb.id_pengguna = ?
				UNION
				SELECT bm_kat.id_kategori
				FROM bookmark bm
				JOIN komik_kategori bm_kat ON bm_kat.id_komik = bm.id_komik
				WHERE bm.id_pengguna = ?
			)
		) DESC,
		k.rating DESC,
		(SELECT COUNT(*) FROM comic_views cv WHERE cv.id_comic = k.id) DESC,
		k.id DESC
		LIMIT ?`

	rows, err := conn.Query(query, userID, userID, userID, limit)
	if err != nil {
		LogStatus("RekomendasiController", "RequestRecommendation", "FAILED", "Gagal query rekomendasi User ID %d: %v", userID, err)
		return nil, "error", err
	}
	defer rows.Close()

	items := make([]RekomendasiKomikDTO, 0)
	for rows.Next() {
		k, err := scanKomikDTO(rows)
		if err != nil {
			LogStatus("RekomendasiController", "RequestRecommendation", "FAILED", "Gagal scan rekomendasi User ID %d: %v", userID, err)
			return nil, "error", err
		}
		if cats, ok := catMap[k.IdKomik]; ok && len(cats) > 0 {
			k.Categories = cats
		} else if len(k.Genre) > 0 {
			k.Categories = k.Genre
		}

		score, matched := recommendationScore(k.RatingRataRata, k.Categories, preferred)
		reason := "Rekomendasi berdasarkan rating dan popularitas"
		if matched > 0 {
			reason = "Kategori sesuai riwayat baca atau bookmark kamu"
		}

		items = append(items, RekomendasiKomikDTO{
			KomikDTO:   k,
			MatchScore: score,
			Reason:     reason,
		})
	}
	if err := rows.Err(); err != nil {
		LogStatus("RekomendasiController", "RequestRecommendation", "FAILED", "Error baris rekomendasi User ID %d: %v", userID, err)
		return nil, "error", err
	}

	LogStatus("RekomendasiController", "RequestRecommendation", "SUCCESS", "Berhasil mengambil %d rekomendasi komik untuk User ID %d (mode: personalized)", len(items), userID)
	return items, "personalized", nil
}

func (c *RekomendasiController) AmbilKomikSerupa(comicID, limit int) ([]RekomendasiKomikDTO, error) {
	if comicID <= 0 {
		LogStatus("RekomendasiController", "GetSimilarComics", "FAILED", "ID komik tidak valid: %d", comicID)
		return nil, errors.New("ID komik tidak valid")
	}
	if limit <= 0 || limit > 20 {
		limit = 6
	}

	conn, err := GetConnection()
	if err != nil {
		LogStatus("RekomendasiController", "GetSimilarComics", "FAILED", "Koneksi database gagal untuk Komik ID %d: %v", comicID, err)
		return nil, err
	}

	var targetCategory string
	var targetCreator int
	err = conn.QueryRow("SELECT COALESCE(category, ''), creatorID FROM komik WHERE id = ? LIMIT 1", comicID).Scan(&targetCategory, &targetCreator)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			LogStatus("RekomendasiController", "GetSimilarComics", "FAILED", "Komik sumber ID %d tidak ditemukan", comicID)
			return nil, ErrRecommendationNotFound
		}
		LogStatus("RekomendasiController", "GetSimilarComics", "FAILED", "Gagal membaca komik sumber ID %d: %v", comicID, err)
		return nil, err
	}

	catMap, err := c.loadKomikCategoriesMap(conn)
	if err != nil {
		return nil, err
	}
	preferred := categorySet(catMap[comicID])
	if len(preferred) == 0 {
		preferred = categorySet([]string{targetCategory})
	}
	query := komikSelectCols + `
		WHERE COALESCE(k.verification_status, 'Approved') = 'Approved'
		AND COALESCE(k.is_active, 1) = 1
		AND k.id != ?
		ORDER BY
		(
			SELECT COUNT(*) FROM komik_kategori kk
			WHERE kk.id_komik = k.id AND kk.id_kategori IN (
				SELECT id_kategori FROM komik_kategori WHERE id_komik = ?
			)
		) DESC,
		CASE WHEN LOWER(COALESCE(k.category, '')) = LOWER(?) THEN 1 ELSE 0 END DESC,
		CASE WHEN k.creatorID = ? THEN 1 ELSE 0 END DESC,
		k.rating DESC,
		k.id DESC
		LIMIT ?`

	rows, err := conn.Query(query, comicID, comicID, targetCategory, targetCreator, limit)
	if err != nil {
		LogStatus("RekomendasiController", "GetSimilarComics", "FAILED", "Gagal query komik serupa untuk Komik ID %d: %v", comicID, err)
		return nil, err
	}
	defer rows.Close()

	items := make([]RekomendasiKomikDTO, 0)
	for rows.Next() {
		k, err := scanKomikDTO(rows)
		if err != nil {
			LogStatus("RekomendasiController", "GetSimilarComics", "FAILED", "Gagal scan komik serupa untuk Komik ID %d: %v", comicID, err)
			return nil, err
		}
		if cats, ok := catMap[k.IdKomik]; ok && len(cats) > 0 {
			k.Categories = cats
		} else if len(k.Genre) > 0 {
			k.Categories = k.Genre
		}

		score, matched := recommendationScore(k.RatingRataRata, k.Categories, preferred)
		reason := "Rekomendasi berdasarkan rating"
		if matched > 0 {
			reason = "Memiliki kategori yang sama dengan komik ini"
		}

		items = append(items, RekomendasiKomikDTO{
			KomikDTO:   k,
			MatchScore: score,
			Reason:     reason,
		})
	}
	if err := rows.Err(); err != nil {
		LogStatus("RekomendasiController", "GetSimilarComics", "FAILED", "Error baris komik serupa untuk Komik ID %d: %v", comicID, err)
		return nil, err
	}

	LogStatus("RekomendasiController", "GetSimilarComics", "SUCCESS", "Berhasil mengambil %d rekomendasi serupa untuk Komik ID %d", len(items), comicID)
	return items, nil
}
