package main

import (
	"database/sql"
	"fmt"
	"os"
	"sync"
	"time"

	_ "github.com/go-sql-driver/mysql"
)

var (
	db             *sql.DB
	dbMu           sync.Mutex
	schemaInitOnce sync.Once
)

func ensureKomikVerificationSchema(conn *sql.DB) {
	if conn == nil {
		return
	}

	colExists := func(col string) bool {
		var cnt int
		err := conn.QueryRow(
			`SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
			 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'komik' AND COLUMN_NAME = ?`,
			col,
		).Scan(&cnt)
		return err == nil && cnt > 0
	}

	if !colExists("verification_status") {
		if _, err := conn.Exec(`ALTER TABLE komik ADD COLUMN verification_status ENUM('Pending','Approved','Rejected') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Pending'`); err != nil {
			LogStatus("DatabaseConnection", "EnsureSchema", "WARN", "Gagal menambah kolom verification_status: %v", err)
		} else {
			_, _ = conn.Exec(`UPDATE komik SET verification_status = 'Approved'`)
			LogStatus("DatabaseConnection", "EnsureSchema", "SUCCESS", "Kolom komik.verification_status ditambahkan (data existing diset Approved)")
		}
	}
	if !colExists("verification_note") {
		if _, err := conn.Exec(`ALTER TABLE komik ADD COLUMN verification_note VARCHAR(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL`); err != nil {
			LogStatus("DatabaseConnection", "EnsureSchema", "WARN", "Gagal menambah kolom verification_note: %v", err)
		}
	}
	if !colExists("verified_by") {
		if _, err := conn.Exec(`ALTER TABLE komik ADD COLUMN verified_by INT DEFAULT NULL`); err != nil {
			LogStatus("DatabaseConnection", "EnsureSchema", "WARN", "Gagal menambah kolom verified_by: %v", err)
		}
	}
	if !colExists("verified_at") {
		if _, err := conn.Exec(`ALTER TABLE komik ADD COLUMN verified_at DATETIME DEFAULT NULL`); err != nil {
			LogStatus("DatabaseConnection", "EnsureSchema", "WARN", "Gagal menambah kolom verified_at: %v", err)
		}
	}
}

func ensureTransaksiSchema(conn *sql.DB) {
	if conn == nil {
		return
	}

	colExists := func(col string) bool {
		var cnt int
		err := conn.QueryRow(
			`SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
			 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'transaksi' AND COLUMN_NAME = ?`,
			col,
		).Scan(&cnt)
		return err == nil && cnt > 0
	}

	if !colExists("admin_note") {
		if _, err := conn.Exec(`ALTER TABLE transaksi ADD COLUMN admin_note VARCHAR(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL`); err != nil {
			LogStatus("DatabaseConnection", "EnsureSchema", "WARN", "Gagal menambah kolom transaksi.admin_note: %v", err)
		}
	}
	if !colExists("verified_by") {
		if _, err := conn.Exec(`ALTER TABLE transaksi ADD COLUMN verified_by INT DEFAULT NULL`); err != nil {
			LogStatus("DatabaseConnection", "EnsureSchema", "WARN", "Gagal menambah kolom transaksi.verified_by: %v", err)
		}
	}
	if !colExists("verified_at") {
		if _, err := conn.Exec(`ALTER TABLE transaksi ADD COLUMN verified_at DATETIME DEFAULT NULL`); err != nil {
			LogStatus("DatabaseConnection", "EnsureSchema", "WARN", "Gagal menambah kolom transaksi.verified_at: %v", err)
		}
	}
}

func ensureRoyaltySchema(conn *sql.DB) {
	if conn == nil {
		return
	}

	if _, err := conn.Exec(`
		CREATE TABLE IF NOT EXISTS konfigurasi_royalti (
			id BIGINT NOT NULL AUTO_INCREMENT,
			rpm BIGINT UNSIGNED NOT NULL,
			bonus_bookmark BIGINT UNSIGNED NOT NULL,
			share_pct TINYINT UNSIGNED NOT NULL,
			effective_from DATE NOT NULL,
			created_by INT DEFAULT NULL,
			created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
			PRIMARY KEY (id),
			KEY idx_konfigurasi_royalti_effective (effective_from, id)
		) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
	`); err != nil {
		LogStatus("DatabaseConnection", "EnsureSchema", "WARN", "Gagal membuat tabel konfigurasi_royalti: %v", err)
		return
	}

	if _, err := conn.Exec(`
		INSERT INTO konfigurasi_royalti (rpm, bonus_bookmark, share_pct, effective_from, created_by)
		SELECT 12000, 250, 70, '1970-01-01', NULL
		WHERE NOT EXISTS (SELECT 1 FROM konfigurasi_royalti)
	`); err != nil {
		LogStatus("DatabaseConnection", "EnsureSchema", "WARN", "Gagal menyiapkan konfigurasi royalti awal: %v", err)
	}
}

func ensureKomikPremiumSchema(conn *sql.DB) {
	if conn == nil {
		return
	}

	colExists := func(col string) bool {
		var cnt int
		err := conn.QueryRow(
			`SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
			 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'komik' AND COLUMN_NAME = ?`,
			col,
		).Scan(&cnt)
		return err == nil && cnt > 0
	}

	if !colExists("is_premium") {
		if _, err := conn.Exec(`ALTER TABLE komik ADD COLUMN is_premium TINYINT(1) NOT NULL DEFAULT 0`); err != nil {
			LogStatus("DatabaseConnection", "EnsureSchema", "WARN", "Gagal menambah kolom komik.is_premium: %v", err)
		} else {
			LogStatus("DatabaseConnection", "EnsureSchema", "SUCCESS", "Kolom komik.is_premium ditambahkan")
		}
	}
	if !colExists("free_chapters") {
		if _, err := conn.Exec(`ALTER TABLE komik ADD COLUMN free_chapters INT NOT NULL DEFAULT 0`); err != nil {
			LogStatus("DatabaseConnection", "EnsureSchema", "WARN", "Gagal menambah kolom komik.free_chapters: %v", err)
		} else {
			LogStatus("DatabaseConnection", "EnsureSchema", "SUCCESS", "Kolom komik.free_chapters ditambahkan")
		}
	}
}

func ensureKomikActiveSchema(conn *sql.DB) {
	if conn == nil {
		return
	}

	var count int
	err := conn.QueryRow(
		`SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
		 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'komik' AND COLUMN_NAME = 'is_active'`,
	).Scan(&count)
	if err != nil {
		LogStatus("DatabaseConnection", "EnsureSchema", "WARN", "Gagal memeriksa kolom komik.is_active: %v", err)
		return
	}
	if count > 0 {
		return
	}
	if _, err := conn.Exec(`ALTER TABLE komik ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1`); err != nil {
		LogStatus("DatabaseConnection", "EnsureSchema", "WARN", "Gagal menambah kolom komik.is_active: %v", err)
		return
	}
	LogStatus("DatabaseConnection", "EnsureSchema", "SUCCESS", "Kolom komik.is_active ditambahkan; komik lama tetap aktif")
}

func ensurePenggunaActiveSchema(conn *sql.DB) {
	if conn == nil {
		return
	}
	colExists := func(col string) bool {
		var count int
		if err := conn.QueryRow(
			`SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
			 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'pengguna' AND COLUMN_NAME = ?`,
			col,
		).Scan(&count); err != nil {
			LogStatus("DatabaseConnection", "EnsureSchema", "WARN", "Gagal memeriksa kolom pengguna.%s: %v", col, err)
			return true
		}
		return count > 0
	}
	if !colExists("is_active") {
		if _, err := conn.Exec(`ALTER TABLE pengguna ADD COLUMN is_active TINYINT(1) NOT NULL DEFAULT 1`); err != nil {
			LogStatus("DatabaseConnection", "EnsureSchema", "WARN", "Gagal menambah kolom pengguna.is_active: %v", err)
		} else {
			LogStatus("DatabaseConnection", "EnsureSchema", "SUCCESS", "Kolom pengguna.is_active ditambahkan; pengguna lama tetap aktif")
		}
	}
	if !colExists("suspend_reason") {
		if _, err := conn.Exec(`ALTER TABLE pengguna ADD COLUMN suspend_reason VARCHAR(500) DEFAULT NULL`); err != nil {
			LogStatus("DatabaseConnection", "EnsureSchema", "WARN", "Gagal menambah kolom pengguna.suspend_reason: %v", err)
		}
	}
	if !colExists("suspended_at") {
		if _, err := conn.Exec(`ALTER TABLE pengguna ADD COLUMN suspended_at DATETIME DEFAULT NULL`); err != nil {
			LogStatus("DatabaseConnection", "EnsureSchema", "WARN", "Gagal menambah kolom pengguna.suspended_at: %v", err)
		}
	}
}

func ensureAdBannerSchema(conn *sql.DB) {
	if conn == nil {
		return
	}

	if _, err := conn.Exec(`
		CREATE TABLE IF NOT EXISTS iklan_banner (
			id BIGINT NOT NULL AUTO_INCREMENT,
			badge_text VARCHAR(60) NOT NULL DEFAULT 'IKLAN COMICID',
			title VARCHAR(180) NOT NULL,
			description VARCHAR(400) NOT NULL DEFAULT '',
			cta_text VARCHAR(60) NOT NULL DEFAULT 'Aktifkan Premium',
			target_url VARCHAR(500) NOT NULL DEFAULT 'premium.html',
			image_url LONGTEXT DEFAULT NULL,
			slots VARCHAR(120) NOT NULL DEFAULT 'home,detail,reader',
			accent_theme VARCHAR(30) NOT NULL DEFAULT 'gold',
			is_active TINYINT(1) NOT NULL DEFAULT 1,
			sort_order INT NOT NULL DEFAULT 1,
			clicks BIGINT UNSIGNED NOT NULL DEFAULT 0,
			impressions BIGINT UNSIGNED NOT NULL DEFAULT 0,
			created_by INT DEFAULT NULL,
			updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
			created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
			PRIMARY KEY (id),
			KEY idx_iklan_banner_active (is_active, sort_order, id)
		) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
	`); err != nil {
		LogStatus("DatabaseConnection", "EnsureSchema", "WARN", "Gagal membuat tabel iklan_banner: %v", err)
		return
	}

	if _, err := conn.Exec(`
		INSERT INTO iklan_banner (badge_text, title, description, cta_text, target_url, image_url, slots, accent_theme, is_active, sort_order)
		SELECT 'IKLAN COMICID PREMIUM',
		       'Baca Tanpa Iklan & Buka Semua Chapter Eksklusif',
		       'Aktifkan keanggotaan Premium untuk menyembunyikan seluruh banner iklan dan mengakses chapter terkunci tanpa batas.',
		       'Aktifkan Premium',
		       'premium.html',
		       '../assets/ads/banner-premium.svg',
		       'home,detail,reader',
		       'gold',
		       1,
		       1
		WHERE NOT EXISTS (SELECT 1 FROM iklan_banner)
	`); err != nil {
		LogStatus("DatabaseConnection", "EnsureSchema", "WARN", "Gagal menyiapkan banner iklan default 1: %v", err)
	}

	if _, err := conn.Exec(`
		INSERT INTO iklan_banner (badge_text, title, description, cta_text, target_url, image_url, slots, accent_theme, is_active, sort_order)
		SELECT 'SPONSOR FESTIVAL KREATOR',
		       'Dukung Karya Kreator Lokal & Jelajahi Seri Terbaru',
		       'Temukan komik original pilihan setiap minggu di ComicID dan ikuti perkembangan chapter favoritmu.',
		       'Jelajahi Trending',
		       'trending.html',
		       '../assets/ads/banner-festival.svg',
		       'home,detail',
		       'violet',
		       1,
		       2
		WHERE (SELECT COUNT(*) FROM iklan_banner) = 1
	`); err != nil {
		LogStatus("DatabaseConnection", "EnsureSchema", "WARN", "Gagal menyiapkan banner iklan default 2: %v", err)
	}

	_, _ = conn.Exec(`
		UPDATE iklan_banner
		SET badge_text = REPLACE(badge_text, ' • ', ' ')
		WHERE badge_text LIKE '% • %'
	`)
}

func ensureAllSchemas(conn *sql.DB) {
	ensureKomikVerificationSchema(conn)
	ensureKomikPremiumSchema(conn)
	ensureKomikActiveSchema(conn)
	ensurePenggunaActiveSchema(conn)
	ensureTransaksiSchema(conn)
	ensureRoyaltySchema(conn)
	ensureAdBannerSchema(conn)
}

func getEnv(key, defaultVal string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return defaultVal
}

func GetConnection() (*sql.DB, error) {
	dbMu.Lock()
	defer dbMu.Unlock()

	if db != nil {
		if err := db.Ping(); err == nil {
			schemaInitOnce.Do(func() { ensureAllSchemas(db) })
			return db, nil
		}
		_ = db.Close()
		db = nil
	}

	dbUser := getEnv("DB_USER", "root")
	dbPassword := getEnv("DB_PASSWORD", "")
	dbHost := getEnv("DB_HOST", "127.0.0.1")
	dbPort := getEnv("DB_PORT", "3306")
	dbName := getEnv("DB_NAME", "comicid")

	dsn := fmt.Sprintf("%s:%s@tcp(%s:%s)/%s?charset=utf8mb4&parseTime=true&loc=UTC",
		dbUser, dbPassword, dbHost, dbPort, dbName)

	newDB, err := sql.Open("mysql", dsn)
	if err != nil {
		fmt.Printf("[DatabaseConnection] Gagal menginisialisasi driver MySQL: %v\n", err)
		return nil, err
	}

	newDB.SetMaxOpenConns(25)
	newDB.SetMaxIdleConns(5)
	newDB.SetConnMaxLifetime(5 * time.Minute)

	if err := newDB.Ping(); err != nil {
		_ = newDB.Close()
		return nil, err
	}

	db = newDB
	schemaInitOnce.Do(func() { ensureAllSchemas(db) })
	return db, nil
}

func TestConnection() bool {
	conn, err := GetConnection()
	if err != nil {
		fmt.Printf("[DatabaseConnection] Gagal menghubungkan ke database 'comicid': %v\n", err)
		return false
	}
	return conn != nil
}
