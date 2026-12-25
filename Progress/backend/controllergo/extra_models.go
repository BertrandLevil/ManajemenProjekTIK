package main

type KategoriModel struct {
	IdKategori   int    `json:"id"`
	NamaKategori string `json:"name"`
	Tipe         string `json:"type"`
	Deskripsi    string `json:"description"`
	IsActive     bool   `json:"is_active"`
	ComicCount   int    `json:"comic_count"`
}

type KomikDTO struct {
	IdKomik            int      `json:"id"`
	IdKreator          int      `json:"creator_id"`
	NamaKreator        string   `json:"creator_name"`
	NamaKomik          string   `json:"title"`
	Author             string   `json:"author"`
	Deskripsi          string   `json:"description"`
	NamaStudio         string   `json:"studio"`
	Category           string   `json:"category"`
	Genre              []string `json:"genre"`
	Color              string   `json:"color"`
	Status             string   `json:"status"`
	Cover              string   `json:"cover"`
	IsActive           bool     `json:"is_active"`
	IsTrending         bool     `json:"is_trending"`
	IsPopular          bool     `json:"is_popular"`
	IsPremium          bool     `json:"is_premium"`
	FreeChapters       int      `json:"free_chapters"`
	RatingRataRata     float64  `json:"rating"`
	TotalChapters      int      `json:"total_chapters"`
	Categories         []string `json:"categories"`
	VerificationStatus string   `json:"verification_status"`
	VerificationNote   string   `json:"verification_note"`
	VerifiedBy         *int     `json:"verified_by,omitempty"`
	VerifiedByName     string   `json:"verified_by_name,omitempty"`
	VerifiedAt         string   `json:"verified_at,omitempty"`
}

type BabDTO struct {
	IdBab        int    `json:"id"`
	IdKomik      int    `json:"comic_id"`
	NomorBab     int    `json:"chapter_number"`
	TanggalRilis string `json:"release_date"`
	NamaKomik    string `json:"comic_name"`
}

type HalamanBabDTO struct {
	IdHalaman    int    `json:"id"`
	IdBab        int    `json:"chapter_id"`
	NomorHalaman int    `json:"page_number"`
	FilePath     string `json:"file_path"`
}

type ReviewDTO struct {
	IdUlasan        int     `json:"id"`
	IdPengguna      int     `json:"user_id"`
	Username        string  `json:"username"`
	IdKomik         int     `json:"comic_id"`
	NamaKomik       string  `json:"comic_name"`
	IsiKomentar     string  `json:"comment"`
	NilaiRating     float64 `json:"rating"`
	TanggalKomentar string  `json:"created_at"`
}

type BookmarkDTO struct {
	IdBookmark         int     `json:"id"`
	IdPengguna         int     `json:"user_id"`
	IdKomik            int     `json:"comic_id"`
	NamaKomik          string  `json:"comic_name"`
	NamaStudio         string  `json:"studio"`
	RatingRataRata     float64 `json:"rating"`
	IsActive           bool    `json:"is_active"`
	TanggalDitambahkan string  `json:"added_at"`
}

type HistoriDTO struct {
	IdHistori   int    `json:"id"`
	IdPengguna  int    `json:"user_id"`
	IdBab       int    `json:"chapter_id"`
	NomorBab    int    `json:"chapter_number"`
	IdKomik     int    `json:"comic_id"`
	NamaKomik   string `json:"comic_name"`
	IsActive    bool   `json:"is_active"`
	TanggalBaca string `json:"read_at"`
}

type TransaksiDTO struct {
	IdTransaksi      int     `json:"id"`
	IdPengguna       int     `json:"user_id"`
	Username         string  `json:"username"`
	Email            string  `json:"email"`
	IsPremium        bool    `json:"is_premium"`
	MetodePembayaran string  `json:"method"`
	StatusPembayaran string  `json:"status"`
	JumlahBayar      float64 `json:"amount"`
	TanggalTransaksi string  `json:"date"`
	AdminNote        string  `json:"admin_note,omitempty"`
	VerifiedBy       *int    `json:"verified_by,omitempty"`
	VerifiedByName   string  `json:"verified_by_name,omitempty"`
	VerifiedAt       string  `json:"verified_at,omitempty"`
}

type UserDTO struct {
	IdPengguna    int    `json:"id"`
	Username      string `json:"username"`
	Email         string `json:"email"`
	Role          string `json:"role"`
	IsPremium     bool   `json:"is_premium"`
	IsActive      bool   `json:"is_active"`
	SuspendReason string `json:"suspend_reason,omitempty"`
	SuspendedAt   string `json:"suspended_at,omitempty"`
}

type ProfilDTO struct {
	Id        int    `json:"id"`
	IdUser    int    `json:"user_id"`
	PathFile  string `json:"path_file"`
	PhotoData []byte `json:"photo_data,omitempty"`
	MimeType  string `json:"mime_type,omitempty"`
}

type PengajuanKreatorDTO struct {
	IdPengajuan      int    `json:"id"`
	IdPengguna       int    `json:"user_id"`
	Username         string `json:"username"`
	Email            string `json:"email"`
	Alasan           string `json:"reason"`
	Pengalaman       string `json:"experience"`
	Status           string `json:"status"`
	TanggalPengajuan string `json:"created_at"`
}

type UpgradeKreatorDTO struct {
	IdUpgrade      int    `json:"id"`
	IdPengajuan    int    `json:"request_id"`
	IdPengguna     int    `json:"user_id"`
	Username       string `json:"username"`
	Email          string `json:"email"`
	TanggalUpgrade string `json:"upgraded_at"`
}

type ComicViewDTO struct {
	IdView     int    `json:"id_view"`
	IdComic    int    `json:"comic_id"`
	IdPengguna *int   `json:"user_id,omitempty"`
	ViewedAt   string `json:"viewed_at"`
}

type RekomendasiKomikDTO struct {
	KomikDTO
	MatchScore float64 `json:"match_score"`
	Reason     string  `json:"reason"`
}
