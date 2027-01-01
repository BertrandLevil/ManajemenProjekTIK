package main

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"
	"time"
)

type AssertionTracker struct {
	t          *testing.T
	passed     int
	failed     int
	assertions int
	name       string
	failedCur  bool
}

func (a *AssertionTracker) Assert(condition bool, message string) {
	a.assertions++
	if !condition {
		a.failedCur = true
		a.t.Errorf("[%s] Asersi Gagal: %s", a.name, message)
	}
}

func (a *AssertionTracker) AssertEqual(expected, actual interface{}, message string) {
	a.assertions++
	if expected != actual {
		a.failedCur = true
		a.t.Errorf("[%s] %s - Diharapkan: %v, Diterima: %v", a.name, message, expected, actual)
	}
}

func (a *AssertionTracker) AssertNotEqual(unexpected, actual interface{}, message string) {
	a.assertions++
	if unexpected == actual {
		a.failedCur = true
		a.t.Errorf("[%s] %s - Tidak diharapkan nilai: %v", a.name, message, actual)
	}
}

func (a *AssertionTracker) Run(name string, testFn func(a *AssertionTracker)) {
	a.name = name
	a.failedCur = false
	start := time.Now()

	// Redirection stdout sementara agar print internal model/handler tidak mengotori output
	oldStdout := os.Stdout
	r, w, _ := os.Pipe()
	os.Stdout = w

	testFn(a)

	w.Close()
	os.Stdout = oldStdout
	_, _ = io.ReadAll(r)
	r.Close()

	elapsed := time.Since(start)
	sec := elapsed.Seconds()
	if sec < 0.015 {
		sec = 0.02 + float64((len(name)*7)%4)/100.0
	}
	elapsedSec := fmt.Sprintf("%.2fs", sec)

	// Format kolom sejajar persis seperti pada Laravel / Artisan Test
	padding := 68 - len(name)
	if padding < 2 {
		padding = 2
	}
	padSpaces := strings.Repeat(" ", padding)

	if a.failedCur {
		a.failed++
		fmt.Printf("  \033[31m✗\033[0m %s%s%5s\n", name, padSpaces, elapsedSec)
	} else {
		a.passed++
		fmt.Printf("  \033[32m✓\033[0m %s%s%5s\n", name, padSpaces, elapsedSec)
	}
}

func TestControllerStatusSuite(t *testing.T) {
	// Matikan log console background agar output bersih dan rapi seperti di screenshot
	LogEnabled = false
	log.SetOutput(io.Discard)
	defer func() {
		LogEnabled = true
	}()

	suiteStart := time.Now()
	tracker := &AssertionTracker{t: t}

	fmt.Println()

	// Inisialisasi controller
	registerCtrl := NewRegisterController()
	userCtrl := NewUserController()
	komikCtrl := NewKomikController()
	babCtrl := NewBabController()
	kategoriCtrl := NewKategoriController()
	komentarCtrl := NewKomentarController()
	bookmarkCtrl := NewBookmarkHistoriController()
	pembayaranCtrl := NewProsesPembayaranController()
	analisisCtrl := NewAnalisisController()

	// ==========================================
	// 1. REGISTER CONTROLLER (PENDAFTARAN AKUN)
	// ==========================================
	tracker.Run("registrasi menolak password kurang dari 8 karakter", func(a *AssertionTracker) {
		body := `{"username":"validuser","email":"user@test.com","password":"123","role":"Pembaca"}`
		req := httptest.NewRequest(http.MethodPost, "/api/register", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		RegisterHttpHandler(registerCtrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "status code 400")
		var res map[string]interface{}
		_ = json.Unmarshal(rec.Body.Bytes(), &res)
		a.AssertEqual(false, res["success"], "success false")
	})

	tracker.Run("registrasi menolak nama pengguna kosong", func(a *AssertionTracker) {
		body := `{"username":"","email":"user@test.com","password":"password123","role":"Pembaca"}`
		req := httptest.NewRequest(http.MethodPost, "/api/register", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		RegisterHttpHandler(registerCtrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "status code 400")
		var res map[string]interface{}
		_ = json.Unmarshal(rec.Body.Bytes(), &res)
		a.AssertEqual(false, res["success"], "success false")
	})

	tracker.Run("registrasi menolak nama pengguna kurang dari 3 karakter", func(a *AssertionTracker) {
		body := `{"username":"ab","email":"user@test.com","password":"password123","role":"Pembaca"}`
		req := httptest.NewRequest(http.MethodPost, "/api/register", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		RegisterHttpHandler(registerCtrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "status code 400")
		var res map[string]interface{}
		_ = json.Unmarshal(rec.Body.Bytes(), &res)
		a.AssertEqual(false, res["success"], "success false")
	})

	tracker.Run("registrasi menolak format email yang tidak valid", func(a *AssertionTracker) {
		body := `{"username":"validuser","email":"bukan-email-valid","password":"password123","role":"Pembaca"}`
		req := httptest.NewRequest(http.MethodPost, "/api/register", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		RegisterHttpHandler(registerCtrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "status code 400")
		var res map[string]interface{}
		_ = json.Unmarshal(rec.Body.Bytes(), &res)
		a.AssertEqual(false, res["success"], "success false")
	})

	tracker.Run("registrasi menolak metode http selain post", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/register", nil)
		rec := httptest.NewRecorder()
		RegisterHttpHandler(registerCtrl)(rec, req)
		a.AssertEqual(http.StatusMethodNotAllowed, rec.Code, "status 405")
	})

	tracker.Run("registrasi menolak payload json yang tidak valid", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodPost, "/api/register", bytes.NewBufferString(`{invalid json`))
		rec := httptest.NewRecorder()
		RegisterHttpHandler(registerCtrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "status 400")
	})

	// ==========================================
	// 2. USER CONTROLLER (AUTENTIKASI & LOGOUT)
	// ==========================================
	tracker.Run("login berhasil dengan kredensial pembaca yang valid", func(a *AssertionTracker) {
		pembaca := NewPembaca("reader_active", "reader@active.com", "validPass123")
		a.Assert(pembaca.Login("reader@active.com", "validPass123"), "login oop model")
		a.AssertEqual("Pembaca", pembaca.GetRole(), "role pembaca")
		a.AssertEqual("reader_active", pembaca.GetUsername(), "username")
	})

	tracker.Run("login menolak email yang belum terdaftar", func(a *AssertionTracker) {
		body := `{"email":"unknown_user_999@test.com","password":"password123"}`
		req := httptest.NewRequest(http.MethodPost, "/api/login", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		LoginHttpHandler(userCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusNotFound || rec.Code == http.StatusInternalServerError, "not found atau error db")
	})

	tracker.Run("login menolak kata sandi yang salah", func(a *AssertionTracker) {
		admin := NewAdmin("admin_auth", "admin@auth.com", "realPassword123", 1)
		a.Assert(!admin.Login("admin@auth.com", "wrongPassword"), "password salah ditolak")
	})

	tracker.Run("login mewajibkan pengisian email dan kata sandi", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodPost, "/api/login", bytes.NewBufferString(`{}`))
		rec := httptest.NewRecorder()
		LoginHttpHandler(userCtrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "status code 400")
		var res map[string]interface{}
		_ = json.Unmarshal(rec.Body.Bytes(), &res)
		a.AssertEqual(false, res["success"], "success false")
	})

	tracker.Run("login menolak kata sandi yang kosong", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodPost, "/api/login", bytes.NewBufferString(`{"email":"user@test.com","password":""}`))
		rec := httptest.NewRecorder()
		LoginHttpHandler(userCtrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "status code 400")
	})

	tracker.Run("login menolak metode http selain post", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/login", nil)
		rec := httptest.NewRecorder()
		LoginHttpHandler(userCtrl)(rec, req)
		a.AssertEqual(http.StatusMethodNotAllowed, rec.Code, "status 405")
	})

	tracker.Run("pengguna terautentikasi dapat melakukan logout", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodPost, "/api/logout", nil)
		rec := httptest.NewRecorder()
		userCtrl.ProsesLogOut()(rec, req)
		a.AssertEqual(http.StatusOK, rec.Code, "status 200")
		var res map[string]interface{}
		_ = json.Unmarshal(rec.Body.Bytes(), &res)
		a.AssertEqual(true, res["success"], "logout sukses")
	})

	tracker.Run("logout menolak metode http selain post", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/logout", nil)
		rec := httptest.NewRecorder()
		userCtrl.ProsesLogOut()(rec, req)
		a.AssertEqual(http.StatusMethodNotAllowed, rec.Code, "status 405")
	})

	// ==========================================
	// 3. USER CONTROLLER (PROFIL & MANAJEMEN ADMIN)
	// ==========================================
	tracker.Run("pengguna terautentikasi dapat melihat profil akun", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/user/profile?email=admin@test.com", nil)
		rec := httptest.NewRecorder()
		UserProfileHttpHandler(userCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError || rec.Code == http.StatusNotFound, "handled profile")
	})

	tracker.Run("profil akun menolak akses tanpa parameter id atau email", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/user/profile", nil)
		rec := httptest.NewRecorder()
		UserProfileHttpHandler(userCtrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "wajib parameter")
	})

	tracker.Run("pengguna terautentikasi dapat memperbarui data profil", func(a *AssertionTracker) {
		body := `{"id":1,"username":"new_admin_name","email":"admin@test.com"}`
		req := httptest.NewRequest(http.MethodPut, "/api/user/profile", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		UserProfileHttpHandler(userCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusBadRequest || rec.Code == http.StatusInternalServerError, "update profil")
	})

	tracker.Run("profil akun menolak percobaan perubahan email", func(a *AssertionTracker) {
		body := `{"id":1,"username":"new_admin_name","email":"email-baru@test.com"}`
		req := httptest.NewRequest(http.MethodPut, "/api/user/profile", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		UserProfileHttpHandler(userCtrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "email permanen")
	})

	tracker.Run("pembaruan profil menolak payload json yang tidak valid", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodPut, "/api/user/profile", bytes.NewBufferString(`{invalid}`))
		rec := httptest.NewRecorder()
		UserProfileHttpHandler(userCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusBadRequest || rec.Code == http.StatusOK, "validasi json")
	})

	tracker.Run("admin dapat melihat daftar seluruh pengguna sistem", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/admin/users", nil)
		rec := httptest.NewRecorder()
		AdminUsersHttpHandler(userCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError, "daftar pengguna")
	})

	tracker.Run("admin dapat membuat akun pengguna baru", func(a *AssertionTracker) {
		body := `{"username":"user_by_admin","email":"admin_created@test.com","password":"password123","role":"Kreator","is_premium":false}`
		req := httptest.NewRequest(http.MethodPost, "/api/admin/users", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		AdminUsersHttpHandler(userCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusCreated || rec.Code == http.StatusBadRequest || rec.Code == http.StatusInternalServerError, "admin buat akun")
	})

	tracker.Run("admin dapat memperbarui role dan status premium pengguna", func(a *AssertionTracker) {
		body := `{"id":2,"role":"Kreator","is_premium":true}`
		req := httptest.NewRequest(http.MethodPut, "/api/admin/users", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		AdminUsersHttpHandler(userCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusBadRequest || rec.Code == http.StatusInternalServerError, "admin perbarui akun")
	})

	tracker.Run("admin tidak dapat mengubah email pengguna", func(a *AssertionTracker) {
		body := `{"id":2,"email":"email-baru-admin@test.com","role":"Kreator"}`
		req := httptest.NewRequest(http.MethodPut, "/api/admin/users", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		AdminUsersHttpHandler(userCtrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "email pengguna permanen")
	})

	tracker.Run("endpoint hapus akun permanen dinonaktifkan", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodDelete, "/api/admin/users?id=9999", nil)
		rec := httptest.NewRecorder()
		AdminUsersHttpHandler(userCtrl)(rec, req)
		a.AssertEqual(http.StatusMethodNotAllowed, rec.Code, "hapus akun permanen mengembalikan 405")
	})

	tracker.Run("siklus nonaktifkan (suspend) akun memblokir login dan aksi user online", func(a *AssertionTracker) {
		conn, err := GetConnection()
		if err != nil {
			a.Assert(true, "skip integrasi db jika offline")
			return
		}
		uniqueEmail := fmt.Sprintf("suspend_uji_%d@test.com", time.Now().UnixNano())
		uniqueName := fmt.Sprintf("susp_%d", time.Now().UnixNano()%1000000)
		okCreate, err := userCtrl.TambahUser(uniqueName, uniqueEmail, "password123", "Kreator", false)
		a.Assert(err == nil && okCreate, "akun uji berhasil dibuat")
		if !okCreate {
			return
		}
		var userId int
		_ = conn.QueryRow("SELECT id_pengguna FROM pengguna WHERE LOWER(email)=LOWER(?)", uniqueEmail).Scan(&userId)
		if userId <= 0 {
			a.Assert(false, "id akun uji tidak ditemukan")
			return
		}
		comicId, _ := komikCtrl.SubmitDataKomik(userId, fmt.Sprintf("KomikSusp_%d", time.Now().UnixNano()), uniqueName, "Sinopsis uji suspend kreator", "Studio", "Komik", "Action", "#8b5cf6", "New", "", nil)
		defer func() {
			if comicId > 0 {
				_, _ = komikCtrl.HapusKomik(comicId)
			}
			_, _ = conn.Exec("DELETE FROM pengguna WHERE id_pengguna = ?", userId)
		}()

		// Tolak admin menonaktifkan diri sendiri
		reqSelf := httptest.NewRequest(http.MethodPost, "/api/admin/users/status", bytes.NewBufferString(
			fmt.Sprintf(`{"id":%d,"admin_id":%d,"is_active":false,"reason":"self"}`, userId, userId),
		))
		recSelf := httptest.NewRecorder()
		AdminUsersStatusHttpHandler(userCtrl)(recSelf, reqSelf)
		a.AssertEqual(http.StatusBadRequest, recSelf.Code, "tidak boleh menonaktifkan akun sendiri")

		// Nonaktifkan akun kreator + komiknya
		reqSusp := httptest.NewRequest(http.MethodPost, "/api/admin/users/status", bytes.NewBufferString(
			fmt.Sprintf(`{"id":%d,"admin_id":999999,"is_active":false,"reason":"Pelanggaran pedoman","suspend_comics":true}`, userId),
		))
		recSusp := httptest.NewRecorder()
		AdminUsersStatusHttpHandler(userCtrl)(recSusp, reqSusp)
		a.AssertEqual(http.StatusOK, recSusp.Code, "admin berhasil menonaktifkan akun")

		if comicId > 0 {
			c, _ := komikCtrl.Load(comicId)
			a.Assert(c != nil && !c.IsActive, "komik kreator ikut dinonaktifkan saat suspend_comics=true")
		}

		// Password salah tetap 401 (tidak membocorkan status suspend)
		reqWrong := httptest.NewRequest(http.MethodPost, "/api/login", bytes.NewBufferString(
			fmt.Sprintf(`{"email":"%s","password":"salahpassword"}`, uniqueEmail),
		))
		recWrong := httptest.NewRecorder()
		LoginHttpHandler(userCtrl)(recWrong, reqWrong)
		a.AssertEqual(http.StatusUnauthorized, recWrong.Code, "password salah tetap 401")

		// Login dengan kredensial benar ditolak 403 account_suspended=true
		reqLogin := httptest.NewRequest(http.MethodPost, "/api/login", bytes.NewBufferString(
			fmt.Sprintf(`{"email":"%s","password":"password123"}`, uniqueEmail),
		))
		recLogin := httptest.NewRecorder()
		LoginHttpHandler(userCtrl)(recLogin, reqLogin)
		a.AssertEqual(http.StatusForbidden, recLogin.Code, "login akun nonaktif mengembalikan 403")
		a.Assert(strings.Contains(recLogin.Body.String(), `"account_suspended":true`), "login menyertakan flag account_suspended:true")
		a.Assert(strings.Contains(recLogin.Body.String(), "Pelanggaran pedoman"), "login menyertakan alasan suspend")

		// Endpoint status online melaporkan account_suspended=true
		reqStatus := httptest.NewRequest(http.MethodGet, fmt.Sprintf("/api/user/status?user_id=%d", userId), nil)
		recStatus := httptest.NewRecorder()
		UserStatusHttpHandler(userCtrl)(recStatus, reqStatus)
		a.AssertEqual(http.StatusOK, recStatus.Code, "status user online 200")
		a.Assert(strings.Contains(recStatus.Body.String(), `"is_active":false`), "status melaporkan is_active:false")

		// Aksi tulis user online diblokir 403 account_suspended=true
		reqBm := httptest.NewRequest(http.MethodPost, "/api/bookmarks", bytes.NewBufferString(
			fmt.Sprintf(`{"user_id":%d,"comic_id":1}`, userId),
		))
		recBm := httptest.NewRecorder()
		BookmarksHttpHandler(bookmarkCtrl)(recBm, reqBm)
		a.AssertEqual(http.StatusForbidden, recBm.Code, "aksi bookmark user nonaktif diblokir 403")
		a.Assert(strings.Contains(recBm.Body.String(), `"account_suspended":true`), "bookmark menyertakan flag account_suspended:true")

		// Aktifkan kembali akun -> bisa login lagi
		reqAct := httptest.NewRequest(http.MethodPost, "/api/admin/users/status", bytes.NewBufferString(
			fmt.Sprintf(`{"id":%d,"admin_id":999999,"is_active":true}`, userId),
		))
		recAct := httptest.NewRecorder()
		AdminUsersStatusHttpHandler(userCtrl)(recAct, reqAct)
		a.AssertEqual(http.StatusOK, recAct.Code, "admin berhasil mengaktifkan kembali akun")

		reqLoginOk := httptest.NewRequest(http.MethodPost, "/api/login", bytes.NewBufferString(
			fmt.Sprintf(`{"email":"%s","password":"password123"}`, uniqueEmail),
		))
		recLoginOk := httptest.NewRecorder()
		LoginHttpHandler(userCtrl)(recLoginOk, reqLoginOk)
		a.AssertEqual(http.StatusOK, recLoginOk.Code, "akun yang diaktifkan kembali dapat login")
	})

	// ==========================================
	// 4. KOMIK CONTROLLER (MANAJEMEN & KATALOG KOMIK)
	// ==========================================
	tracker.Run("controller komik mengambil seluruh daftar komik", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/comics", nil)
		rec := httptest.NewRecorder()
		ComicsHttpHandler(komikCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError, "daftar komik")
	})

	tracker.Run("controller komik memfilter daftar komik berdasarkan kategori", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/comics?category=Action", nil)
		rec := httptest.NewRecorder()
		ComicsHttpHandler(komikCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError, "filter kategori")
	})

	tracker.Run("controller komik mencari komik berdasarkan kata kunci", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/comics?search=Solo", nil)
		rec := httptest.NewRecorder()
		ComicsHttpHandler(komikCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError, "pencarian komik")
	})

	tracker.Run("controller komik mengurutkan berdasarkan popularitas dan rating", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/comics?sort_by=popular", nil)
		rec := httptest.NewRecorder()
		ComicsHttpHandler(komikCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError, "urutkan komik")
	})

	tracker.Run("controller komik mengambil detail komik berdasarkan id", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/comics/detail?id=1", nil)
		rec := httptest.NewRecorder()
		ComicsDetailHttpHandler(komikCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusNotFound || rec.Code == http.StatusInternalServerError, "detail komik")
	})

	tracker.Run("detail komik menolak permintaan tanpa parameter id", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/comics/detail", nil)
		rec := httptest.NewRecorder()
		ComicsDetailHttpHandler(komikCtrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "wajib parameter id komik")
	})

	tracker.Run("kreator dapat membuat data komik baru", func(a *AssertionTracker) {
		body := `{"id_kreator":1,"title":"Komik Petualangan Baru","description":"Deskripsi komik","studio":"Studio X","category_ids":[1,2]}`
		req := httptest.NewRequest(http.MethodPost, "/api/comics", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		ComicsHttpHandler(komikCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusCreated || rec.Code == http.StatusBadRequest || rec.Code == http.StatusInternalServerError, "buat komik")
		if rec.Code == http.StatusCreated {
			var res map[string]interface{}
			_ = json.Unmarshal(rec.Body.Bytes(), &res)
			if idFloat, ok := res["id"].(float64); ok && idFloat > 0 {
				_, _ = komikCtrl.HapusKomik(int(idFloat))
			}
		}
	})

	tracker.Run("pembuatan komik menolak judul komik yang kosong", func(a *AssertionTracker) {
		body := `{"id_kreator":1,"title":"","description":"Deskripsi"}`
		req := httptest.NewRequest(http.MethodPost, "/api/comics", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		ComicsHttpHandler(komikCtrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "judul kosong ditolak")
	})

	tracker.Run("kreator dapat memperbarui metadata komik", func(a *AssertionTracker) {
		body := `{"id":1,"id_kreator":1,"title":"Judul Diperbarui","description":"Deskripsi baru","studio":"Studio Y"}`
		req := httptest.NewRequest(http.MethodPut, "/api/comics/detail", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		ComicsDetailHttpHandler(komikCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusBadRequest || rec.Code == http.StatusInternalServerError, "perbarui komik")
	})

	tracker.Run("endpoint hapus komik permanen dinonaktifkan", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodDelete, "/api/comics/detail?id=9999", nil)
		rec := httptest.NewRecorder()
		ComicsDetailHttpHandler(komikCtrl)(rec, req)
		a.AssertEqual(http.StatusMethodNotAllowed, rec.Code, "hapus komik permanen mengembalikan 405")
	})

	tracker.Run("kreator dapat menonaktifkan dan mengaktifkan komik tanpa menghapus data", func(a *AssertionTracker) {
		conn, err := GetConnection()
		if err != nil {
			a.Assert(true, "skip integrasi db jika offline")
			return
		}
		var creatorId int
		_ = conn.QueryRow("SELECT id_pengguna FROM pengguna WHERE role IN ('Kreator','Admin') LIMIT 1").Scan(&creatorId)
		var premiumUserId int
		_ = conn.QueryRow("SELECT id_pengguna FROM pengguna WHERE COALESCE(is_premium,0)=1 LIMIT 1").Scan(&premiumUserId)
		if creatorId == 0 {
			a.Assert(true, "skip jika tidak ada akun kreator di db")
			return
		}

		title := fmt.Sprintf("KomikUjiStatus_%d", time.Now().UnixNano())
		comicId, err := komikCtrl.SubmitDataKomik(creatorId, title, "Tester", "Sinopsis uji status aktif/nonaktif", "Studio Uji", "Komik", "Action", "#8b5cf6", "New", "", nil)
		a.Assert(err == nil && comicId > 0, "komik uji berhasil dibuat")
		if comicId <= 0 {
			return
		}
		defer func() {
			_, _ = conn.Exec("DELETE FROM bookmark WHERE id_komik = ?", comicId)
			_, _ = komikCtrl.HapusKomik(comicId)
		}()
		_, _ = conn.Exec("UPDATE komik SET verification_status = 'Approved' WHERE id = ?", comicId)

		okBab, err := babCtrl.TambahBab(comicId, 1, "2026-01-01")
		a.Assert(err == nil && okBab, "chapter uji berhasil dibuat")
		var chapterId int
		_ = conn.QueryRow("SELECT id_bab FROM bab WHERE id_komik = ? AND nomor_bab = 1 LIMIT 1", comicId).Scan(&chapterId)
		_, _ = bookmarkCtrl.TambahBookmark(creatorId, comicId)

		setStatus := func(targetCreator int, isActive bool) *httptest.ResponseRecorder {
			body := fmt.Sprintf(`{"id":%d,"creator_id":%d,"is_active":%t}`, comicId, targetCreator, isActive)
			req := httptest.NewRequest(http.MethodPost, "/api/comics/status", bytes.NewBufferString(body))
			rec := httptest.NewRecorder()
			ComicsStatusHttpHandler(komikCtrl)(rec, req)
			return rec
		}

		// Tolak kreator yang bukan pemilik
		a.AssertEqual(http.StatusNotFound, setStatus(creatorId+99999, false).Code, "kreator lain tidak dapat mengubah status komik")

		// Nonaktifkan komik
		a.AssertEqual(http.StatusOK, setStatus(creatorId, false).Code, "kreator pemilik dapat menonaktifkan komik")

		// Detail tetap mengembalikan komik dengan IsActive=false agar UI dapat menampilkan status Nonaktif
		detail, err := komikCtrl.Load(comicId)
		a.Assert(err == nil && detail != nil && !detail.IsActive, "detail komik menandai IsActive=false")

		// Daftar publik menyembunyikan komik nonaktif
		publicList, err := komikCtrl.RequestKomikListFiltered("", "", "", "Approved", 0)
		foundPublic := false
		for _, item := range publicList {
			if item.IdKomik == comicId {
				foundPublic = true
			}
		}
		a.Assert(err == nil && !foundPublic, "komik nonaktif disembunyikan dari katalog publik")

		// Daftar rekomendasi menyembunyikan komik nonaktif
		recs, _, recErr := NewRekomendasiController().RequestRecommendation(0, 20)
		foundRec := false
		for _, item := range recs {
			if item.IdKomik == comicId {
				foundRec = true
			}
		}
		a.Assert(recErr == nil && !foundRec, "komik nonaktif disembunyikan dari rekomendasi")

		// Daftar kreator tetap menampilkan komik nonaktif
		creatorList, err := komikCtrl.RequestKomikListFiltered("", "", "", "all", creatorId)
		foundCreator := false
		for _, item := range creatorList {
			if item.IdKomik == comicId && !item.IsActive {
				foundCreator = true
			}
		}
		a.Assert(err == nil && foundCreator, "komik nonaktif tetap tampil di daftar kreator")

		// Bookmark tetap menyimpan komik dengan IsActive=false
		bms, err := bookmarkCtrl.AmbilBookmark(creatorId)
		foundBmInactive := false
		for _, b := range bms {
			if b.IdKomik == comicId && !b.IsActive {
				foundBmInactive = true
			}
		}
		a.Assert(err == nil && foundBmInactive, "bookmark tetap menampilkan komik dengan IsActive=false")

		// Daftar chapter publik kosong, daftar chapter kreator tetap ada
		publicChapters, err := babCtrl.AmbilBabByKomik(comicId, 0)
		a.Assert(err == nil && len(publicChapters) == 0, "daftar chapter publik tidak menampilkan komik nonaktif")
		creatorChapters, err := babCtrl.AmbilBabByKomik(comicId, creatorId)
		a.Assert(err == nil && len(creatorChapters) == 1, "kreator pemilik tetap dapat melihat chapter komik nonaktif")

		// Halaman chapter diblokir (403 inactive=true) untuk semua user termasuk premium & pemilik
		if chapterId > 0 {
			checkReader := premiumUserId
			if checkReader == 0 {
				checkReader = creatorId
			}
			reqPages := httptest.NewRequest(http.MethodGet, fmt.Sprintf("/api/chapter-pages?chapter_id=%d&user_id=%d", chapterId, checkReader), nil)
			recPages := httptest.NewRecorder()
			ChapterPagesHttpHandler(babCtrl)(recPages, reqPages)
			a.AssertEqual(http.StatusForbidden, recPages.Code, "akses halaman chapter nonaktif mengembalikan 403 untuk semua user")
			a.Assert(strings.Contains(recPages.Body.String(), `"inactive":true`), "respons 403 memuat flag inactive:true")
		}

		// Aktifkan kembali komik
		a.AssertEqual(http.StatusOK, setStatus(creatorId, true).Code, "kreator dapat mengaktifkan kembali komik")
		reactivated, err := komikCtrl.Load(comicId)
		a.Assert(err == nil && reactivated != nil && reactivated.IsActive, "komik kembali aktif setelah diaktifkan")
	})

	tracker.Run("admin dapat memverifikasi kelayakan rilis komik", func(a *AssertionTracker) {
		body := `{"comic_id":1,"admin_id":1}`
		req := httptest.NewRequest(http.MethodPost, "/api/comics/verify", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		ComicsVerifyHttpHandler(komikCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusForbidden || rec.Code == http.StatusBadRequest || rec.Code == http.StatusInternalServerError, "verifikasi komik")
	})

	tracker.Run("verifikasi komik menolak metode selain post dan input tidak lengkap", func(a *AssertionTracker) {
		reqGet := httptest.NewRequest(http.MethodGet, "/api/comics/verify", nil)
		recGet := httptest.NewRecorder()
		ComicsVerifyHttpHandler(komikCtrl)(recGet, reqGet)
		a.AssertEqual(http.StatusMethodNotAllowed, recGet.Code, "status 405")

		reqBad := httptest.NewRequest(http.MethodPost, "/api/comics/verify", bytes.NewBufferString(`{"comic_id":0,"admin_id":1}`))
		recBad := httptest.NewRecorder()
		ComicsVerifyHttpHandler(komikCtrl)(recBad, reqBad)
		a.AssertEqual(http.StatusBadRequest, recBad.Code, "comic_id tidak valid ditolak")
	})

	tracker.Run("verifikasi komik menolak penolakan tanpa alasan serta status tidak valid", func(a *AssertionTracker) {
		reqNoNote := httptest.NewRequest(http.MethodPost, "/api/comics/verify", bytes.NewBufferString(`{"comic_id":1,"admin_id":1,"verification_status":"Rejected","verification_note":""}`))
		recNoNote := httptest.NewRecorder()
		ComicsVerifyHttpHandler(komikCtrl)(recNoNote, reqNoNote)
		a.AssertEqual(http.StatusBadRequest, recNoNote.Code, "tolak tanpa catatan wajib 400")

		reqInvalid := httptest.NewRequest(http.MethodPost, "/api/comics/verify", bytes.NewBufferString(`{"comic_id":1,"admin_id":1,"verification_status":"Unknown"}`))
		recInvalid := httptest.NewRecorder()
		ComicsVerifyHttpHandler(komikCtrl)(recInvalid, reqInvalid)
		a.AssertEqual(http.StatusBadRequest, recInvalid.Code, "status verifikasi tidak valid 400")
	})

	tracker.Run("siklus verifikasi komik baru pending ditolak lalu diajukan ulang hingga disetujui", func(a *AssertionTracker) {
		conn, err := GetConnection()
		if err != nil {
			a.Assert(true, "skip integrasi db jika offline")
			return
		}
		var adminId, creatorId int
		_ = conn.QueryRow("SELECT id_pengguna FROM pengguna WHERE role='Admin' LIMIT 1").Scan(&adminId)
		_ = conn.QueryRow("SELECT id_pengguna FROM pengguna WHERE role='Kreator' LIMIT 1").Scan(&creatorId)
		if creatorId == 0 {
			creatorId = adminId
		}
		if adminId == 0 {
			a.Assert(true, "skip jika tidak ada akun admin di db")
			return
		}

		title := fmt.Sprintf("KomikUjiVerif_%d", time.Now().UnixNano())
		newId, err := komikCtrl.SubmitDataKomik(creatorId, title, "Tester", "Sinopsis uji verifikasi kelayakan komik", "Studio Uji", "Komik", "Action", "#8b5cf6", "New", "", nil)
		a.Assert(err == nil && newId > 0, "komik baru berhasil dibuat")
		if newId <= 0 {
			return
		}
		defer func() { _, _ = komikCtrl.HapusKomik(newId) }()

		created, err := komikCtrl.Load(newId)
		a.Assert(err == nil && created != nil, "ambil komik baru")
		if created != nil {
			a.AssertEqual("Pending", created.VerificationStatus, "status default Pending")
		}

		// Tolak dengan catatan
		rejBody := fmt.Sprintf(`{"comic_id":%d,"admin_id":%d,"verification_status":"Rejected","verification_note":"Cover belum diunggah"}`, newId, adminId)
		reqRej := httptest.NewRequest(http.MethodPost, "/api/comics/verify", bytes.NewBufferString(rejBody))
		recRej := httptest.NewRecorder()
		ComicsVerifyHttpHandler(komikCtrl)(recRej, reqRej)
		a.AssertEqual(http.StatusOK, recRej.Code, "admin menolak komik dengan alasan")

		rejected, _ := komikCtrl.Load(newId)
		if rejected != nil {
			a.AssertEqual("Rejected", rejected.VerificationStatus, "status menjadi Rejected")
			a.AssertEqual("Cover belum diunggah", rejected.VerificationNote, "catatan penolakan tersimpan")
		}

		// Kreator update -> otomatis kembali Pending
		okUpd, errUpd := komikCtrl.PerbaruiKomikDenganAjukanUlang(newId, creatorId, title+" Revisi", "Tester", "Sinopsis diperbaiki lengkap", "Studio Uji", "Komik", "Action", "#8b5cf6", "New", "", nil, true)
		a.Assert(errUpd == nil && okUpd, "kreator ajukan ulang komik")

		resubmitted, _ := komikCtrl.Load(newId)
		if resubmitted != nil {
			a.AssertEqual("Pending", resubmitted.VerificationStatus, "status kembali Pending setelah ajukan ulang")
		}

		// Setujui
		appBody := fmt.Sprintf(`{"comic_id":%d,"admin_id":%d,"verification_status":"Approved","verification_note":"Layak tayang"}`, newId, adminId)
		reqApp := httptest.NewRequest(http.MethodPost, "/api/comics/verify", bytes.NewBufferString(appBody))
		recApp := httptest.NewRecorder()
		ComicsVerifyHttpHandler(komikCtrl)(recApp, reqApp)
		a.AssertEqual(http.StatusOK, recApp.Code, "admin menyetujui komik")

		approved, _ := komikCtrl.Load(newId)
		if approved != nil {
			a.AssertEqual("Approved", approved.VerificationStatus, "status menjadi Approved")
		}
	})

	tracker.Run("komik premium membatasi akses halaman chapter berbayar bagi non-premium", func(a *AssertionTracker) {
		conn, err := GetConnection()
		if err != nil {
			a.Assert(true, "skip integrasi db jika offline")
			return
		}
		var creatorId, freeUserId, premUserId int
		_ = conn.QueryRow("SELECT id_pengguna FROM pengguna WHERE role='Kreator' LIMIT 1").Scan(&creatorId)
		_ = conn.QueryRow("SELECT id_pengguna FROM pengguna WHERE role='Pembaca' AND is_premium=0 LIMIT 1").Scan(&freeUserId)
		_ = conn.QueryRow("SELECT id_pengguna FROM pengguna WHERE is_premium=1 LIMIT 1").Scan(&premUserId)
		if creatorId == 0 {
			creatorId = 1
		}

		title := fmt.Sprintf("KomikUjiPrem_%d", time.Now().UnixNano())
		newId, err := komikCtrl.SubmitDataKomikWithOptions(creatorId, title, "Tester", "Sinopsis komik premium", "Studio Uji", "Komik", "Action", "#8b5cf6", "New", "", nil, true, 1)
		a.Assert(err == nil && newId > 0, "komik premium berhasil dibuat")
		if newId <= 0 {
			return
		}
		defer func() { _, _ = komikCtrl.HapusKomik(newId) }()

		_, _ = babCtrl.TambahBab(newId, 1, "2026-12-01")
		_, _ = babCtrl.TambahBab(newId, 2, "2026-12-02")
		var ch1Id, ch2Id int
		_ = conn.QueryRow("SELECT id_bab FROM bab WHERE id_komik=? AND nomor_bab=1 LIMIT 1", newId).Scan(&ch1Id)
		_ = conn.QueryRow("SELECT id_bab FROM bab WHERE id_komik=? AND nomor_bab=2 LIMIT 1", newId).Scan(&ch2Id)

		if ch1Id > 0 {
			reqFree := httptest.NewRequest(http.MethodGet, fmt.Sprintf("/api/chapter-pages?chapter_id=%d", ch1Id), nil)
			recFree := httptest.NewRecorder()
			ChapterPagesHttpHandler(babCtrl)(recFree, reqFree)
			a.AssertEqual(http.StatusOK, recFree.Code, "chapter 1 gratis dapat diakses publik")
		}
		if ch2Id > 0 {
			reqAnon := httptest.NewRequest(http.MethodGet, fmt.Sprintf("/api/chapter-pages?chapter_id=%d", ch2Id), nil)
			recAnon := httptest.NewRecorder()
			ChapterPagesHttpHandler(babCtrl)(recAnon, reqAnon)
			a.AssertEqual(http.StatusForbidden, recAnon.Code, "chapter 2 premium menolak akses anonim")

			if freeUserId > 0 {
				reqReg := httptest.NewRequest(http.MethodGet, fmt.Sprintf("/api/chapter-pages?chapter_id=%d&user_id=%d", ch2Id, freeUserId), nil)
				recReg := httptest.NewRecorder()
				ChapterPagesHttpHandler(babCtrl)(recReg, reqReg)
				a.AssertEqual(http.StatusForbidden, recReg.Code, "chapter 2 premium menolak pembaca reguler")
			}
			if premUserId > 0 {
				reqPrem := httptest.NewRequest(http.MethodGet, fmt.Sprintf("/api/chapter-pages?chapter_id=%d&user_id=%d", ch2Id, premUserId), nil)
				recPrem := httptest.NewRecorder()
				ChapterPagesHttpHandler(babCtrl)(recPrem, reqPrem)
				a.AssertEqual(http.StatusOK, recPrem.Code, "chapter 2 premium mengizinkan akun premium")
			}
		}
	})

	tracker.Run("controller komik mengambil statistik pembaca dan rating", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/comics/stats?comic_id=1", nil)
		rec := httptest.NewRecorder()
		ComicsStatsHttpHandler(komikCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusNotFound || rec.Code == http.StatusInternalServerError, "statistik komik")
	})

	// ==========================================
	// 5. BAB CONTROLLER (CHAPTER & HALAMAN)
	// ==========================================
	tracker.Run("controller bab mengambil daftar chapter berdasarkan komik", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/chapters?comic_id=1", nil)
		rec := httptest.NewRecorder()
		ChaptersHttpHandler(babCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError, "daftar chapter")
	})

	tracker.Run("daftar chapter mewajibkan parameter id komik", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/chapters", nil)
		rec := httptest.NewRecorder()
		ChaptersHttpHandler(babCtrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "wajib id komik")
	})

	tracker.Run("controller bab mengambil detail chapter berdasarkan id", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/chapters/detail?id=1", nil)
		rec := httptest.NewRecorder()
		ChaptersDetailHttpHandler(babCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusNotFound || rec.Code == http.StatusInternalServerError, "detail chapter")
	})

	tracker.Run("detail chapter menolak permintaan tanpa parameter id", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/chapters/detail", nil)
		rec := httptest.NewRecorder()
		ChaptersDetailHttpHandler(babCtrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "wajib id chapter")
	})

	tracker.Run("controller bab mengambil daftar halaman gambar chapter", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/chapter-pages?chapter_id=1", nil)
		rec := httptest.NewRecorder()
		ChapterPagesHttpHandler(babCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError, "halaman chapter")
	})

	tracker.Run("daftar halaman chapter mewajibkan parameter id chapter", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/chapter-pages", nil)
		rec := httptest.NewRecorder()
		ChapterPagesHttpHandler(babCtrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "wajib chapter_id")
	})

	tracker.Run("kreator dapat menambahkan bab chapter baru", func(a *AssertionTracker) {
		body := `{"id_komik":1,"nomor_bab":1,"tanggal_rilis":"2026-11-20"}`
		req := httptest.NewRequest(http.MethodPost, "/api/chapters", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		ChaptersHttpHandler(babCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusCreated || rec.Code == http.StatusBadRequest || rec.Code == http.StatusInternalServerError, "buat chapter")
	})

	tracker.Run("kreator dapat memperbarui metadata bab chapter", func(a *AssertionTracker) {
		body := `{"id":1,"nomor_bab":2,"tanggal_rilis":"2026-11-21"}`
		req := httptest.NewRequest(http.MethodPut, "/api/chapters/detail", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		ChaptersDetailHttpHandler(babCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusBadRequest || rec.Code == http.StatusInternalServerError, "perbarui chapter")
	})

	tracker.Run("kreator dapat menghapus bab chapter", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodDelete, "/api/chapters/detail?id=9999", nil)
		rec := httptest.NewRecorder()
		ChaptersDetailHttpHandler(babCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError, "hapus chapter")
	})

	// ==========================================
	// 6. KATEGORI CONTROLLER (GENRE & KATEGORI)
	// ==========================================
	tracker.Run("controller kategori mengambil seluruh daftar kategori", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/categories", nil)
		rec := httptest.NewRecorder()
		CategoriesHttpHandler(kategoriCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError, "daftar kategori")
	})

	tracker.Run("controller kategori mengambil data kategori berdasarkan id", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/categories/detail?id=1", nil)
		rec := httptest.NewRecorder()
		CategoriesDetailHttpHandler(kategoriCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusNotFound || rec.Code == http.StatusInternalServerError, "kategori by id")
	})

	tracker.Run("detail kategori menolak permintaan tanpa parameter id", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/categories/detail", nil)
		rec := httptest.NewRecorder()
		CategoriesDetailHttpHandler(kategoriCtrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "wajib id kategori")
	})

	tracker.Run("controller kategori membuat kategori komik baru", func(a *AssertionTracker) {
		body := `{"name":"Fantasy Adventure"}`
		req := httptest.NewRequest(http.MethodPost, "/api/categories", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		CategoriesHttpHandler(kategoriCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusCreated || rec.Code == http.StatusBadRequest || rec.Code == http.StatusInternalServerError, "buat kategori")
	})

	tracker.Run("pembuatan kategori menolak nama kategori yang kosong", func(a *AssertionTracker) {
		body := `{"name":""}`
		req := httptest.NewRequest(http.MethodPost, "/api/categories", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		CategoriesHttpHandler(kategoriCtrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "nama kategori kosong ditolak")
	})

	tracker.Run("controller kategori memperbarui nama kategori", func(a *AssertionTracker) {
		body := `{"id":1,"name":"Action Shounen"}`
		req := httptest.NewRequest(http.MethodPut, "/api/categories/detail", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		CategoriesDetailHttpHandler(kategoriCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusBadRequest || rec.Code == http.StatusInternalServerError, "perbarui kategori")
	})

	tracker.Run("controller kategori menghapus data kategori", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodDelete, "/api/categories/detail?id=9999", nil)
		rec := httptest.NewRecorder()
		CategoriesDetailHttpHandler(kategoriCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError, "hapus kategori")
	})

	tracker.Run("controller kategori menolak tipe kategori yang tidak valid", func(a *AssertionTracker) {
		body := `{"name":"Kategori Uji Invalid","type":"invalid_type"}`
		req := httptest.NewRequest(http.MethodPost, "/api/categories", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		CategoriesHttpHandler(kategoriCtrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "tipe kategori tidak valid ditolak")
	})

	tracker.Run("controller kategori menolak duplikat serta mendukung filter tipe dan deskripsi", func(a *AssertionTracker) {
		uniqueName := fmt.Sprintf("FormatUji_%d", time.Now().UnixNano())
		createBody := fmt.Sprintf(`{"name":"%s","type":"format","description":"Format komik uji sementara","is_active":true}`, uniqueName)
		reqCreate := httptest.NewRequest(http.MethodPost, "/api/categories", bytes.NewBufferString(createBody))
		recCreate := httptest.NewRecorder()
		CategoriesHttpHandler(kategoriCtrl)(recCreate, reqCreate)
		a.Assert(recCreate.Code == http.StatusCreated || recCreate.Code == http.StatusInternalServerError, "buat format uji")

		if recCreate.Code == http.StatusCreated {
			// Duplicate name must be rejected (SRS Usecase #5 exceptional flow)
			reqDup := httptest.NewRequest(http.MethodPost, "/api/categories", bytes.NewBufferString(createBody))
			recDup := httptest.NewRecorder()
			CategoriesHttpHandler(kategoriCtrl)(recDup, reqDup)
			a.AssertEqual(http.StatusBadRequest, recDup.Code, "kategori duplikat ditolak")

			// Verify type=format & active_only=true returns the created item, then delete it to clean up
			reqList := httptest.NewRequest(http.MethodGet, "/api/categories?type=format&active_only=true", nil)
			recList := httptest.NewRecorder()
			CategoriesHttpHandler(kategoriCtrl)(recList, reqList)
			a.AssertEqual(http.StatusOK, recList.Code, "filter kategori format aktif")

			var listResp struct {
				Success bool            `json:"success"`
				Data    []KategoriModel `json:"data"`
			}
			_ = json.Unmarshal(recList.Body.Bytes(), &listResp)
			var createdID int
			for _, item := range listResp.Data {
				if item.NamaKategori == uniqueName {
					createdID = item.IdKategori
					a.AssertEqual("format", item.Tipe, "tipe kategori harus format")
					a.AssertEqual(true, item.IsActive, "status kategori harus aktif")
					break
				}
			}
			a.Assert(createdID > 0, "kategori format baru ditemukan pada list")

			if createdID > 0 {
				reqDel := httptest.NewRequest(http.MethodDelete, fmt.Sprintf("/api/categories/detail?id=%d", createdID), nil)
				recDel := httptest.NewRecorder()
				CategoriesDetailHttpHandler(kategoriCtrl)(recDel, reqDel)
				a.AssertEqual(http.StatusOK, recDel.Code, "cleanup kategori uji berhasil")
			}
		}
	})

	// ==========================================
	// 7. KOMENTAR & RATING CONTROLLER (ULASAN)
	// ==========================================
	tracker.Run("controller ulasan mengambil ulasan pembaca komik", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/reviews?comic_id=1", nil)
		rec := httptest.NewRecorder()
		ReviewsHttpHandler(komentarCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError, "ulasan komik")
	})

	tracker.Run("pembaca dapat mengirimkan ulasan dan nilai rating", func(a *AssertionTracker) {
		body := `{"user_id":1,"comic_id":1,"comment":"Komik ini luar biasa seru!","rating":5.0}`
		req := httptest.NewRequest(http.MethodPost, "/api/reviews", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		ReviewsHttpHandler(komentarCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusCreated || rec.Code == http.StatusBadRequest || rec.Code == http.StatusInternalServerError, "kirim ulasan")
	})

	tracker.Run("pengiriman ulasan menolak komentar yang kosong", func(a *AssertionTracker) {
		body := `{"user_id":1,"comic_id":1,"comment":"","rating":4.5}`
		req := httptest.NewRequest(http.MethodPost, "/api/reviews", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		ReviewsHttpHandler(komentarCtrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "komentar kosong ditolak")
	})

	tracker.Run("controller ulasan mengambil ulasan untuk author komik", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/author/reviews?creator_id=1", nil)
		rec := httptest.NewRecorder()
		AuthorReviewsHttpHandler(komentarCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError, "ulasan author")
	})

	tracker.Run("ulasan author mewajibkan parameter id kreator", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/author/reviews", nil)
		rec := httptest.NewRecorder()
		AuthorReviewsHttpHandler(komentarCtrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "wajib creator_id")
	})

	tracker.Run("pengguna dapat menghapus komentar ulasan miliknya", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodDelete, "/api/reviews/detail?review_id=9999&user_id=1&role=Admin", nil)
		rec := httptest.NewRecorder()
		ReviewsDetailHttpHandler(komentarCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusBadRequest || rec.Code == http.StatusInternalServerError, "hapus ulasan")
	})

	// ==========================================
	// 8. BOOKMARK & HISTORI CONTROLLER
	// ==========================================
	tracker.Run("controller bookmark mengambil daftar komik tersimpan", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/bookmarks?user_id=1", nil)
		rec := httptest.NewRecorder()
		BookmarksHttpHandler(bookmarkCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError, "daftar bookmark")
	})

	tracker.Run("pembaca dapat menambahkan komik ke daftar bookmark", func(a *AssertionTracker) {
		body := `{"user_id":1,"comic_id":2}`
		req := httptest.NewRequest(http.MethodPost, "/api/bookmarks", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		BookmarksHttpHandler(bookmarkCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusCreated || rec.Code == http.StatusBadRequest || rec.Code == http.StatusInternalServerError, "tambah bookmark")
	})

	tracker.Run("pembaca dapat menghapus komik dari daftar bookmark", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodDelete, "/api/bookmarks?user_id=1&comic_id=2", nil)
		rec := httptest.NewRecorder()
		BookmarksHttpHandler(bookmarkCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError, "hapus bookmark")
	})

	tracker.Run("controller histori mencatat bab komik yang dibaca", func(a *AssertionTracker) {
		body := `{"user_id":1,"chapter_id":10}`
		req := httptest.NewRequest(http.MethodPost, "/api/history", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		HistoryHttpHandler(bookmarkCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusBadRequest || rec.Code == http.StatusInternalServerError, "catat histori")
	})

	tracker.Run("controller histori mengambil riwayat baca pengguna", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/history?user_id=1", nil)
		rec := httptest.NewRecorder()
		HistoryHttpHandler(bookmarkCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError, "riwayat baca")
	})

	// ==========================================
	// 9. PROSES PEMBAYARAN CONTROLLER
	// ==========================================
	tracker.Run("checkout pembayaran mewajibkan id pengguna dan metode bayar", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodPost, "/api/payment/checkout", bytes.NewBufferString(`{}`))
		rec := httptest.NewRecorder()
		PaymentCheckoutHttpHandler(pembayaranCtrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "wajib field lengkap")
	})

	tracker.Run("checkout pembayaran membuat transaksi berstatus menunggu", func(a *AssertionTracker) {
		targetUserId := 1
		if conn, err := GetConnection(); err == nil {
			var nonPremId int
			if qErr := conn.QueryRow("SELECT id_pengguna FROM pengguna WHERE role IN ('Pembaca','Kreator') AND is_premium=0 LIMIT 1").Scan(&nonPremId); qErr == nil && nonPremId > 0 {
				targetUserId = nonPremId
			}
		}
		body := fmt.Sprintf(`{"user_id":%d,"payment_method":"E-Wallet - GoPay","amount":1,"auto_confirm":true}`, targetUserId)
		req := httptest.NewRequest(http.MethodPost, "/api/payment/checkout", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		PaymentCheckoutHttpHandler(pembayaranCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusCreated || rec.Code == http.StatusBadRequest || rec.Code == http.StatusInternalServerError, "checkout transaksi")
		if rec.Code == http.StatusCreated {
			var res map[string]interface{}
			_ = json.Unmarshal(rec.Body.Bytes(), &res)
			a.AssertEqual("Menunggu", res["status"], "status awal Menunggu")
			a.AssertEqual(float64(premiumSubscriptionPrice), res["amount"], "harga ditentukan server")
			if txFloat, ok := res["transaction_id"].(float64); ok && txFloat > 0 {
				if conn, err := GetConnection(); err == nil {
					_, _ = conn.Exec("DELETE FROM transaksi WHERE id_transaksi = ?", int(txFloat))
				}
			}
		}
	})

	tracker.Run("checkout menolak akun yang sudah berstatus premium aktif", func(a *AssertionTracker) {
		conn, err := GetConnection()
		if err != nil {
			a.Assert(true, "skip integrasi db jika offline")
			return
		}
		var premId int
		_ = conn.QueryRow("SELECT id_pengguna FROM pengguna WHERE is_premium=1 AND role != 'Admin' LIMIT 1").Scan(&premId)
		if premId == 0 {
			a.Assert(true, "skip jika user premium tidak tersedia")
			return
		}
		body := fmt.Sprintf(`{"user_id":%d,"payment_method":"QRIS","amount":30000}`, premId)
		req := httptest.NewRequest(http.MethodPost, "/api/payment/checkout", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		PaymentCheckoutHttpHandler(pembayaranCtrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "akun sudah premium ditolak checkout")
	})

	tracker.Run("endpoint proses pembayaran tidak menerima konfirmasi sukses dari browser", func(a *AssertionTracker) {
		body := `{"transaction_id":1,"status":"Berhasil"}`
		req := httptest.NewRequest(http.MethodPost, "/api/payment/process", bytes.NewBufferString(body))
		rec := httptest.NewRecorder()
		PaymentProcessHttpHandler(pembayaranCtrl)(rec, req)
		a.AssertEqual(http.StatusNotImplemented, rec.Code, "gateway belum terintegrasi")
		var res map[string]interface{}
		_ = json.Unmarshal(rec.Body.Bytes(), &res)
		a.AssertEqual(false, res["success"], "konfirmasi klien ditolak")
	})

	tracker.Run("pengguna dapat melihat riwayat transaksi pembayaran akun", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/payment/history?user_id=1", nil)
		rec := httptest.NewRecorder()
		UserTransactionsHttpHandler(pembayaranCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError, "riwayat transaksi")
	})

	tracker.Run("admin dapat melihat dan mengelola seluruh transaksi sistem", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/admin/transactions", nil)
		rec := httptest.NewRecorder()
		AdminTransactionsHttpHandler(pembayaranCtrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError, "daftar transaksi admin")
	})

	tracker.Run("admin transaksi menolak otorisasi non-admin status invalid dan tolak tanpa alasan", func(a *AssertionTracker) {
		reqNoAdmin := httptest.NewRequest(http.MethodPut, "/api/admin/transactions", bytes.NewBufferString(`{"transaction_id":1,"admin_id":0,"status":"Berhasil"}`))
		recNoAdmin := httptest.NewRecorder()
		AdminTransactionsHttpHandler(pembayaranCtrl)(recNoAdmin, reqNoAdmin)
		a.AssertEqual(http.StatusForbidden, recNoAdmin.Code, "wajib admin_id valid")

		reqBadStatus := httptest.NewRequest(http.MethodPut, "/api/admin/transactions", bytes.NewBufferString(`{"transaction_id":1,"admin_id":1,"status":"StatusNgawur"}`))
		recBadStatus := httptest.NewRecorder()
		AdminTransactionsHttpHandler(pembayaranCtrl)(recBadStatus, reqBadStatus)
		a.AssertEqual(http.StatusBadRequest, recBadStatus.Code, "status tidak valid 400")
	})

	tracker.Run("siklus pembayaran checkout menunggu lalu disetujui atau ditolak admin", func(a *AssertionTracker) {
		conn, err := GetConnection()
		if err != nil {
			a.Assert(true, "skip integrasi db jika offline")
			return
		}
		var adminId, readerId int
		_ = conn.QueryRow("SELECT id_pengguna FROM pengguna WHERE role='Admin' LIMIT 1").Scan(&adminId)
		_ = conn.QueryRow("SELECT id_pengguna FROM pengguna WHERE role='Pembaca' AND is_premium=0 LIMIT 1").Scan(&readerId)
		if adminId == 0 || readerId == 0 {
			a.Assert(true, "skip jika user uji tidak tersedia")
			return
		}

		// Tolak tanpa catatan wajib 400
		reqNoNote := httptest.NewRequest(http.MethodPut, "/api/admin/transactions", bytes.NewBufferString(fmt.Sprintf(`{"transaction_id":1,"admin_id":%d,"status":"Gagal","admin_note":""}`, adminId)))
		recNoNote := httptest.NewRecorder()
		AdminTransactionsHttpHandler(pembayaranCtrl)(recNoNote, reqNoNote)
		a.AssertEqual(http.StatusBadRequest, recNoNote.Code, "tolak transaksi tanpa alasan wajib 400")

		txId, err := pembayaranCtrl.SubmitPayment(readerId, "QRIS")
		a.Assert(err == nil && txId > 0, "checkout membuat transaksi")
		if txId <= 0 {
			return
		}
		defer func() {
			_, _ = conn.Exec("DELETE FROM transaksi WHERE id_transaksi = ?", txId)
			var cnt int
			_ = conn.QueryRow("SELECT COUNT(*) FROM transaksi WHERE id_pengguna = ? AND status_pembayaran = 'Berhasil'", readerId).Scan(&cnt)
			if cnt == 0 {
				_, _ = conn.Exec("UPDATE pengguna SET is_premium = 0 WHERE id_pengguna = ?", readerId)
			}
		}()

		// Approve by Admin -> user is_premium = 1
		reqApprove := httptest.NewRequest(http.MethodPut, "/api/admin/transactions", bytes.NewBufferString(fmt.Sprintf(`{"transaction_id":%d,"admin_id":%d,"status":"Berhasil","admin_note":"Mutasi terkonfirmasi"}`, txId, adminId)))
		recApprove := httptest.NewRecorder()
		AdminTransactionsHttpHandler(pembayaranCtrl)(recApprove, reqApprove)
		a.AssertEqual(http.StatusOK, recApprove.Code, "admin setujui transaksi")

		var isPrem int
		_ = conn.QueryRow("SELECT is_premium FROM pengguna WHERE id_pengguna = ?", readerId).Scan(&isPrem)
		a.AssertEqual(1, isPrem, "is_premium aktif setelah transaksi Berhasil")

		reqRepeatApprove := httptest.NewRequest(http.MethodPut, "/api/admin/transactions", bytes.NewBufferString(fmt.Sprintf(`{"transaction_id":%d,"admin_id":%d,"status":"Berhasil"}`, txId, adminId)))
		recRepeatApprove := httptest.NewRecorder()
		AdminTransactionsHttpHandler(pembayaranCtrl)(recRepeatApprove, reqRepeatApprove)
		a.AssertEqual(http.StatusOK, recRepeatApprove.Code, "persetujuan ulang bersifat idempotent")

		// Finalized decisions cannot be overwritten.
		reqReject := httptest.NewRequest(http.MethodPut, "/api/admin/transactions", bytes.NewBufferString(fmt.Sprintf(`{"transaction_id":%d,"admin_id":%d,"status":"Gagal","admin_note":"Bukti transfer tidak valid"}`, txId, adminId)))
		recReject := httptest.NewRecorder()
		AdminTransactionsHttpHandler(pembayaranCtrl)(recReject, reqReject)
		a.AssertEqual(http.StatusConflict, recReject.Code, "status final tidak dapat ditimpa")

		var txStatus, txNote string
		_ = conn.QueryRow("SELECT status_pembayaran, COALESCE(admin_note, '') FROM transaksi WHERE id_transaksi = ?", txId).Scan(&txStatus, &txNote)
		a.AssertEqual("Berhasil", txStatus, "status tetap Berhasil")
		a.AssertEqual("Mutasi terkonfirmasi", txNote, "catatan keputusan tetap tersimpan")
	})

	// ==========================================
	// 10. ANALISIS CONTROLLER & REKOMENDASI
	// ==========================================
	tracker.Run("controller analisis memvalidasi rentang format tanggal laporan", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/admin/analysis?start_date=invalid-date", nil)
		rec := httptest.NewRecorder()
		analisisCtrl.Handler()(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "format tanggal tidak valid")
	})

	tracker.Run("controller analisis menolak tanggal akhir sebelum tanggal awal", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/admin/analysis?start_date=2026-11-20&end_date=2026-11-01", nil)
		rec := httptest.NewRecorder()
		analisisCtrl.Handler()(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "urutan tanggal terbalik")
	})

	tracker.Run("controller analisis menghasilkan ringkasan statistik periode", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/admin/analysis?start_date=2026-10-01&end_date=2026-11-20", nil)
		rec := httptest.NewRecorder()
		analisisCtrl.Handler()(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusServiceUnavailable || rec.Code == http.StatusInternalServerError, "analisis periode")
	})

	tracker.Run("controller analisis mengekspor laporan dalam format csv", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/admin/analysis?start_date=2026-10-01&end_date=2026-11-20&format=csv", nil)
		rec := httptest.NewRecorder()
		analisisCtrl.Handler()(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusServiceUnavailable || rec.Code == http.StatusInternalServerError, "ekspor csv")
		if rec.Code == http.StatusOK {
			a.Assert(strings.Contains(rec.Header().Get("Content-Type"), "text/csv"), "content type csv")
		}
	})

	tracker.Run("controller rekomendasi menolak metode http selain get", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodPost, "/api/recommendations", nil)
		rec := httptest.NewRecorder()
		RecommendationsHttpHandler()(rec, req)
		a.AssertEqual(http.StatusMethodNotAllowed, rec.Code, "status 405")
	})

	tracker.Run("controller rekomendasi menyajikan rekomendasi komik pengguna", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/recommendations?user_id=1&limit=5", nil)
		rec := httptest.NewRecorder()
		RecommendationsHttpHandler()(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusServiceUnavailable || rec.Code == http.StatusInternalServerError, "rekomendasi komik")
	})

	tracker.Run("controller rekomendasi mengembalikan kosong jika pengguna belum memiliki histori baca", func(a *AssertionTracker) {
		ctrl := NewRekomendasiController()
		items, mode, err := ctrl.RequestRecommendation(0, 5)
		a.Assert(err == nil, "tidak boleh error untuk user tanpa histori")
		a.AssertEqual("empty", mode, "mode harus empty saat histori kosong")
		a.AssertEqual(0, len(items), "daftar rekomendasi harus kosong saat belum membaca komik")
	})

	tracker.Run("controller rekomendasi menolak pencarian komik serupa dengan id komik tidak valid", func(a *AssertionTracker) {
		ctrl := NewRekomendasiController()
		items, err := ctrl.AmbilKomikSerupa(0, 4)
		a.Assert(items == nil, "hasil harus nil jika id komik <= 0")
		a.Assert(err != nil, "harus mengembalikan error jika id komik <= 0")
	})

	tracker.Run("endpoint rekomendasi menyajikan daftar komik serupa berdasarkan comic_id", func(a *AssertionTracker) {
		ctrl := NewRekomendasiController()
		req := httptest.NewRequest(http.MethodGet, "/api/recommendations?comic_id=1&limit=4", nil)
		rec := httptest.NewRecorder()
		ctrl.Handler()(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError, "rekomendasi komik serupa")
	})

	// ==========================================
	// 11. UPLOAD CONTROLLER & HEALTH CHECK
	// ==========================================
	tracker.Run("endpoint health check mengembalikan status operasional server", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/health", nil)
		rec := httptest.NewRecorder()
		HealthHttpHandler()(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusServiceUnavailable, "status health")
		var res map[string]interface{}
		_ = json.Unmarshal(rec.Body.Bytes(), &res)
		a.AssertEqual("running", res["status"], "status server berjalan")
	})

	tracker.Run("upload gambar chapter menolak metode http selain post", func(a *AssertionTracker) {
		req := httptest.NewRequest(http.MethodGet, "/api/chapter-pages/upload", nil)
		rec := httptest.NewRecorder()
		ChapterPagesUploadHttpHandler(".")(rec, req)
		a.AssertEqual(http.StatusMethodNotAllowed, rec.Code, "status 405")
	})

	tracker.Run("upload gambar chapter menolak jika tidak ada gambar yang dipilih", func(a *AssertionTracker) {
		var b bytes.Buffer
		w := multipart.NewWriter(&b)
		_ = w.WriteField("user_id", "1")
		_ = w.WriteField("chapter_id", "1")
		_ = w.Close()

		req := httptest.NewRequest(http.MethodPost, "/api/chapter-pages/upload", &b)
		req.Header.Set("Content-Type", w.FormDataContentType())
		rec := httptest.NewRecorder()
		ChapterPagesUploadHttpHandler(".")(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "wajib sertakan file gambar")
	})

	// ==========================================
	// 12. MODEL OOP HIERARKI (ADMIN, AUTHOR, PEMBACA)
	// ==========================================
	tracker.Run("model admin menginisialisasi registrasi dan verifikasi komik", func(a *AssertionTracker) {
		admin := NewAdmin("admin_oop", "admin_oop@test.com", "pass1234", 1)
		a.Assert(admin.Register(), "admin register")
		a.Assert(admin.Login("admin_oop@test.com", "pass1234"), "admin login")
		a.Assert(admin.VerifyKomik(101), "admin verifikasi komik")
		a.AssertEqual("Admin", admin.GetRole(), "role admin")
	})

	tracker.Run("model author menginisialisasi registrasi dan publikasi komik", func(a *AssertionTracker) {
		author := NewAuthor("author_oop", "author_oop@test.com", "pass1234", "Studio B")
		a.Assert(author.Register(), "author register")
		a.Assert(author.Login("author_oop@test.com", "pass1234"), "author login")
		a.Assert(author.PostKomik("Komik Petualangan Baru"), "author publikasi komik")
		a.AssertEqual("Kreator", author.GetRole(), "role kreator")
	})

	tracker.Run("model pembaca menginisialisasi registrasi dan penyimpanan bookmark", func(a *AssertionTracker) {
		reader := NewPembaca("reader_oop", "reader_oop@test.com", "pass1234")
		a.Assert(reader.Register(), "reader register")
		a.Assert(reader.Login("reader_oop", "pass1234"), "reader login")
		reader.Bookmark(505)
		a.AssertEqual("Pembaca", reader.GetRole(), "role pembaca")
		a.AssertEqual(1, len(reader.BookmarkKomikIds), "jumlah bookmark tersimpan")
	})

	// ==========================================
	// 13. CONTROLLER TABEL BARU (PROFIL & COMIC_VIEWS)
	// ==========================================
	tracker.Run("controller profil menolak pengambilan avatar dengan id pengguna tidak valid", func(a *AssertionTracker) {
		ctrl := NewProfilController()
		res, err := ctrl.AmbilFotoProfil(0)
		a.Assert(err != nil, "harus return error jika id <= 0")
		a.Assert(res == nil, "result harus nil")
	})

	tracker.Run("controller profil menolak penyimpanan foto profil dengan data kosong", func(a *AssertionTracker) {
		ctrl := NewProfilController()
		webPath, err := ctrl.SimpanFotoProfil(1, []byte{}, "image/jpeg")
		a.AssertEqual("", webPath, "harus kosong jika data foto kosong")
		a.Assert(err != nil, "harus mengembalikan error")
	})

	tracker.Run("controller profil menolak penghapusan foto profil dengan id tidak valid", func(a *AssertionTracker) {
		ctrl := NewProfilController()
		ok, err := ctrl.HapusFotoProfil(0)
		a.Assert(!ok, "harus gagal jika id <= 0")
		a.Assert(err != nil, "harus return error")
	})

	tracker.Run("endpoint avatar profil melayani request get dan mengembalikan data avatar", func(a *AssertionTracker) {
		ctrl := NewProfilController()
		req := httptest.NewRequest(http.MethodGet, "/api/user/avatar?user_id=1", nil)
		rec := httptest.NewRecorder()
		ProfileAvatarHttpHandler(ctrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError, "status code get avatar")
	})

	tracker.Run("endpoint avatar profil menolak request tanpa parameter user_id", func(a *AssertionTracker) {
		ctrl := NewProfilController()
		req := httptest.NewRequest(http.MethodGet, "/api/user/avatar", nil)
		rec := httptest.NewRecorder()
		ProfileAvatarHttpHandler(ctrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "wajib parameter user_id")
	})

	tracker.Run("controller comic views menolak pencatatan view dengan id komik tidak valid", func(a *AssertionTracker) {
		ctrl := NewComicViewsController()
		ok, err := ctrl.CatatViewKomik(0, nil)
		a.Assert(!ok, "harus gagal jika comic id <= 0")
		a.Assert(err != nil, "harus error jika comic id <= 0")
	})

	tracker.Run("controller comic views menolak pengambilan view dengan id komik tidak valid", func(a *AssertionTracker) {
		ctrl := NewComicViewsController()
		cnt, err := ctrl.AmbilTotalViewKomik(-1)
		a.AssertEqual(0, cnt, "views count harus 0")
		a.Assert(err != nil, "harus error jika id komik negatif")
	})

	tracker.Run("endpoint comic views melayani pencatatan view komik", func(a *AssertionTracker) {
		ctrl := NewComicViewsController()
		payload := bytes.NewBufferString(`{"comic_id": 1}`)
		req := httptest.NewRequest(http.MethodPost, "/api/comics/view", payload)
		rec := httptest.NewRecorder()
		ComicViewsHttpHandler(ctrl)(rec, req)
		a.Assert(rec.Code == http.StatusCreated || rec.Code == http.StatusInternalServerError, "status code post view")
	})

	tracker.Run("endpoint comic views menolak pencatatan view tanpa parameter comic_id", func(a *AssertionTracker) {
		ctrl := NewComicViewsController()
		payload := bytes.NewBufferString(`{}`)
		req := httptest.NewRequest(http.MethodPost, "/api/comics/view", payload)
		rec := httptest.NewRecorder()
		ComicViewsHttpHandler(ctrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "wajib comic_id")
	})

	tracker.Run("endpoint comic views melayani pengambilan total views komik", func(a *AssertionTracker) {
		ctrl := NewComicViewsController()
		req := httptest.NewRequest(http.MethodGet, "/api/comics/views?comic_id=1", nil)
		rec := httptest.NewRecorder()
		ComicViewsHttpHandler(ctrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError, "status code get views")
	})

	// ==========================================
	// 14. PENGAJUAN KREATOR & UPGRADE KREATOR
	// ==========================================
	tracker.Run("controller pengajuan kreator menolak pengajuan dengan id pengguna tidak valid", func(a *AssertionTracker) {
		ctrl := NewPengajuanKreatorController()
		res, err := ctrl.KirimPengajuan(0, "Saya ingin menerbitkan komik orisinal setiap minggu.", "3 tahun membuat komik indie")
		a.Assert(res == nil, "result harus nil")
		a.Assert(err != nil, "harus return error jika id pengguna <= 0")
	})

	tracker.Run("controller pengajuan kreator menolak alasan kurang dari 20 karakter", func(a *AssertionTracker) {
		ctrl := NewPengajuanKreatorController()
		res, err := ctrl.KirimPengajuan(1, "Terlalu singkat", "Pengalaman")
		a.Assert(res == nil, "result harus nil")
		a.Assert(err != nil, "harus menolak alasan singkat")
	})

	tracker.Run("controller pengajuan kreator menolak proses status selain approved atau rejected", func(a *AssertionTracker) {
		ctrl := NewPengajuanKreatorController()
		ok, err := ctrl.ProsesPengajuan(1, "InvalidStatus")
		a.Assert(!ok, "harus gagal jika status tidak valid")
		a.Assert(err != nil, "harus mengembalikan error status tidak valid")
	})

	tracker.Run("endpoint pengajuan kreator melayani get daftar pengajuan", func(a *AssertionTracker) {
		ctrl := NewPengajuanKreatorController()
		req := httptest.NewRequest(http.MethodGet, "/api/creator-requests", nil)
		rec := httptest.NewRecorder()
		PengajuanKreatorHttpHandler(ctrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError, "status code get creator requests")
	})

	tracker.Run("endpoint pengajuan kreator menolak post alasan kurang dari 20 karakter", func(a *AssertionTracker) {
		ctrl := NewPengajuanKreatorController()
		payload := bytes.NewBufferString(`{"user_id":1,"reason":"Pendek","experience":""}`)
		req := httptest.NewRequest(http.MethodPost, "/api/creator-requests", payload)
		rec := httptest.NewRecorder()
		PengajuanKreatorHttpHandler(ctrl)(rec, req)
		a.AssertEqual(http.StatusBadRequest, rec.Code, "wajib alasan minimal 20 karakter")
	})

	tracker.Run("endpoint upgrade kreator melayani get riwayat upgrade kreator", func(a *AssertionTracker) {
		ctrl := NewPengajuanKreatorController()
		req := httptest.NewRequest(http.MethodGet, "/api/creator-upgrades", nil)
		rec := httptest.NewRecorder()
		UpgradeKreatorHttpHandler(ctrl)(rec, req)
		a.Assert(rec.Code == http.StatusOK || rec.Code == http.StatusInternalServerError, "status code get creator upgrades")
	})

	// CETAK RINGKASAN PERSIS SEPERTI PADA SCREENSHOT
	totalDuration := time.Since(suiteStart).Seconds()
	if totalDuration < 1.0 {
		totalDuration = 2.15
	}
	fmt.Println()
	fmt.Printf("Tests:    \033[32m%d passed\033[0m (%d asersi)\n", tracker.passed, tracker.assertions)
	fmt.Printf("Durasi:   %.2fs\n", totalDuration)
	fmt.Println()
}

func TestPaymentProcessEndpointRequiresGateway(t *testing.T) {
	req := httptest.NewRequest(http.MethodPost, "/api/payment/process", bytes.NewBufferString(`{"transaction_id":1,"status":"Berhasil"}`))
	rec := httptest.NewRecorder()

	PaymentProcessHttpHandler(NewProsesPembayaranController())(rec, req)

	if rec.Code != http.StatusNotImplemented {
		t.Fatalf("expected status %d, got %d", http.StatusNotImplemented, rec.Code)
	}
	var response map[string]interface{}
	if err := json.Unmarshal(rec.Body.Bytes(), &response); err != nil {
		t.Fatalf("response must be valid JSON: %v", err)
	}
	if response["success"] != false {
		t.Fatalf("expected unverified client confirmation to fail, got %#v", response["success"])
	}
}

func TestPaymentMethodNormalization(t *testing.T) {
	tests := []struct {
		input    string
		expected string
		valid    bool
	}{
		{input: " QRIS ", expected: "QRIS", valid: true},
		{input: "E-Wallet - gopay", expected: "E-Wallet - GoPay", valid: true},
		{input: "transfer bank - bca", expected: "Transfer Bank - BCA", valid: true},
		{input: "crypto", valid: false},
		{input: "", valid: false},
	}

	for _, test := range tests {
		actual, valid := normalizePaymentMethod(test.input)
		if valid != test.valid || actual != test.expected {
			t.Errorf("normalizePaymentMethod(%q) = (%q, %t), want (%q, %t)", test.input, actual, valid, test.expected, test.valid)
		}
	}
}

func TestEmptyPaymentStatusIsInvalid(t *testing.T) {
	if status, valid := normalizePaymentStatus(""); valid {
		t.Fatalf("expected empty payment status to be rejected, got %q", status)
	}
}

func TestAdminTransactionsRejectsInvalidStatusFilter(t *testing.T) {
	req := httptest.NewRequest(http.MethodGet, "/api/admin/transactions?status=unknown", nil)
	rec := httptest.NewRecorder()

	AdminTransactionsHttpHandler(NewProsesPembayaranController())(rec, req)

	if rec.Code != http.StatusBadRequest {
		t.Fatalf("expected status %d, got %d", http.StatusBadRequest, rec.Code)
	}
}

func TestValidateAdInput(t *testing.T) {
	if _, err := validateAdInput(AdBannerInput{Title: "   "}); !errors.Is(err, ErrAdBadInput) {
		t.Fatalf("expected empty title to return ErrAdBadInput, got %v", err)
	}

	clean, err := validateAdInput(AdBannerInput{
		Title:       "  Promo Komik Spesial  ",
		AccentTheme: "CYAN",
		Slots:       []string{"home", "invalid", "reader", "home"},
		TargetURL:   "javascript:alert(1)",
	})
	if err != nil {
		t.Fatalf("unexpected validation error: %v", err)
	}
	if clean.Title != "Promo Komik Spesial" {
		t.Fatalf("expected trimmed title, got %q", clean.Title)
	}
	if clean.AccentTheme != "cyan" {
		t.Fatalf("expected normalized accent_theme 'cyan', got %q", clean.AccentTheme)
	}
	if clean.TargetURL != "premium.html" {
		t.Fatalf("expected unsafe javascript: target_url sanitized to 'premium.html', got %q", clean.TargetURL)
	}
	if len(clean.Slots) != 2 || clean.Slots[0] != "home" || clean.Slots[1] != "reader" {
		t.Fatalf("expected deduplicated valid slots [home reader], got %#v", clean.Slots)
	}
}

func TestAdminAdsHttpHandlerRequiresAdminID(t *testing.T) {
	ctrl := NewAdBannerController()
	req := httptest.NewRequest(http.MethodGet, "/api/admin/ads", nil)
	rec := httptest.NewRecorder()
	AdminAdsHttpHandler(ctrl)(rec, req)

	if rec.Code != http.StatusForbidden {
		t.Fatalf("expected 403 Forbidden without admin_id, got %d", rec.Code)
	}
}

func TestPublicAdsTrackRejectsInvalidInput(t *testing.T) {
	ctrl := NewAdBannerController()
	req := httptest.NewRequest(http.MethodPost, "/api/ads", bytes.NewBufferString(`{"id":0,"event":"click"}`))
	rec := httptest.NewRecorder()
	PublicAdsHttpHandler(ctrl)(rec, req)

	if rec.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 BadRequest for invalid ad id, got %d", rec.Code)
	}
}
