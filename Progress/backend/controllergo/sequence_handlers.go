package main

import (
	"encoding/csv"
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"
)

// AnalysisHttpHandler implements the report/dashboard flow from the SRS.
// The current schema has no created_at column on pengguna or komik, so those
// totals are lifetime totals; transaction and review figures are period-scoped.
type AnalisisController struct{}

func NewAnalisisController() *AnalisisController { return &AnalisisController{} }

// KirimPeriode memvalidasi rentang tanggal laporan sesuai sequence diagram 3.2.3.8.
func (c *AnalisisController) KirimPeriode(start, end string) (string, string, time.Time, time.Time, error) {
	now := time.Now()
	if start == "" {
		start = now.AddDate(0, 0, -30).Format("2006-01-02")
	}
	if end == "" {
		end = now.Format("2006-01-02")
	}
	startDate, err1 := time.Parse("2006-01-02", start)
	endDate, err2 := time.Parse("2006-01-02", end)
	if err1 != nil || err2 != nil || endDate.Before(startDate) {
		LogStatus("AnalisisController", "KirimPeriode", "FAILED", "Rentang tanggal tidak valid: %s s/d %s", start, end)
		return "", "", time.Time{}, time.Time{}, fmt.Errorf("Rentang tanggal tidak valid. Gunakan YYYY-MM-DD dan pastikan tanggal akhir tidak sebelum tanggal awal.")
	}
	return start, end, startDate, endDate.AddDate(0, 0, 1), nil
}

// RequestDashboard mengambil ringkasan statistik analisis sesuai sequence diagram 3.2.3.8.
func (c *AnalisisController) RequestDashboard(startDate, endExclusive time.Time) (int, int, int, int, float64, error) {
	conn, err := GetConnection()
	if err != nil {
		LogStatus("AnalisisController", "RequestDashboard", "ERROR", "Koneksi database gagal: %v", err)
		return 0, 0, 0, 0, 0, fmt.Errorf("Koneksi database gagal.")
	}

	var totalUsers, totalComics, totalReviews, totalTransactions int
	var successfulRevenue float64
	err = conn.QueryRow(`SELECT COUNT(*) FROM pengguna`).Scan(&totalUsers)
	if err == nil {
		err = conn.QueryRow(`SELECT COUNT(*) FROM komik`).Scan(&totalComics)
	}
	if err == nil {
		err = conn.QueryRow(`SELECT COUNT(*) FROM komentar_rating WHERE tanggal_komentar >= ? AND tanggal_komentar < ?`, startDate, endExclusive).Scan(&totalReviews)
	}
	if err == nil {
		err = conn.QueryRow(`SELECT COUNT(*), COALESCE(SUM(CASE WHEN status_pembayaran = 'Berhasil' THEN jumlah_bayar ELSE 0 END), 0) FROM transaksi WHERE tanggal_transaksi >= ? AND tanggal_transaksi < ?`, startDate, endExclusive).Scan(&totalTransactions, &successfulRevenue)
	}
	if err != nil {
		LogStatus("AnalisisController", "RequestDashboard", "ERROR", "Gagal query data laporan: %v", err)
		return 0, 0, 0, 0, 0, err
	}
	return totalUsers, totalComics, totalReviews, totalTransactions, successfulRevenue, nil
}

// RequestEkspor mengekspor laporan analisis dalam format CSV sesuai sequence diagram 3.2.3.8.
func (c *AnalisisController) RequestEkspor(w http.ResponseWriter, start, end string, totalUsers, totalComics, totalReviews, totalTransactions int, successfulRevenue float64) {
	w.Header().Set("Content-Type", "text/csv; charset=utf-8")
	w.Header().Set("Content-Disposition", `attachment; filename="comicid-report.csv"`)
	writer := csv.NewWriter(w)
	_ = writer.Write([]string{"metric", "value", "period_start", "period_end"})
	period := []string{start, end}
	_ = writer.Write([]string{"total_users_lifetime", strconv.Itoa(totalUsers), period[0], period[1]})
	_ = writer.Write([]string{"total_comics_lifetime", strconv.Itoa(totalComics), period[0], period[1]})
	_ = writer.Write([]string{"reviews_in_period", strconv.Itoa(totalReviews), period[0], period[1]})
	_ = writer.Write([]string{"transactions_in_period", strconv.Itoa(totalTransactions), period[0], period[1]})
	_ = writer.Write([]string{"successful_revenue_in_period", fmt.Sprintf("%.2f", successfulRevenue), period[0], period[1]})
	writer.Flush()
	LogStatus("AnalisisController", "RequestEkspor", "SUCCESS", "Export CSV analisis berhasil untuk periode %s s/d %s", start, end)
}

func (c *AnalisisController) Handler() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		if r.Method != http.MethodGet {
			LogStatus("AnalisisController", "RequestDashboard", "FAILED", "Method tidak diizinkan: %s", r.Method)
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
			return
		}

		start, end, startDate, endExclusive, err := c.KirimPeriode(r.URL.Query().Get("start_date"), r.URL.Query().Get("end_date"))
		if err != nil {
			sendJSONError(w, http.StatusBadRequest, err.Error())
			return
		}

		totalUsers, totalComics, totalReviews, totalTransactions, successfulRevenue, err := c.RequestDashboard(startDate, endExclusive)
		if err != nil {
			if strings.Contains(err.Error(), "Koneksi database gagal") {
				sendJSONError(w, http.StatusServiceUnavailable, err.Error())
			} else {
				sendJSONError(w, http.StatusInternalServerError, "Gagal mengambil data laporan.")
			}
			return
		}

		if strings.EqualFold(r.URL.Query().Get("format"), "csv") {
			c.RequestEkspor(w, start, end, totalUsers, totalComics, totalReviews, totalTransactions, successfulRevenue)
			return
		}

		LogStatus("AnalisisController", "RequestDashboard", "SUCCESS", "Laporan analisis berhasil dibuat (Periode: %s s/d %s, Users: %d, Comics: %d, Reviews: %d, Trx: %d, Rev: Rp%.2f)", start, end, totalUsers, totalComics, totalReviews, totalTransactions, successfulRevenue)
		sendJSON(w, http.StatusOK, map[string]interface{}{
			"success": true,
			"period":  map[string]string{"start_date": start, "end_date": end},
			"data": map[string]interface{}{
				"total_users_lifetime":         totalUsers,
				"total_comics_lifetime":        totalComics,
				"reviews_in_period":            totalReviews,
				"transactions_in_period":       totalTransactions,
				"successful_revenue_in_period": successfulRevenue,
			},
		})
	}
}

// Handler returns comics sharing categories with the reader's reading history
// or bookmarks, or similar comics when comic_id is specified.
func (c *RekomendasiController) Handler() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		if r.Method != http.MethodGet {
			LogStatus("RekomendasiController", "GetRecommendations", "FAILED", "Method tidak diizinkan: %s", r.Method)
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
			return
		}

		query := r.URL.Query()
		parseID := func(key string) (int, bool) {
			if !query.Has(key) {
				return 0, true
			}
			v, err := strconv.Atoi(query.Get(key))
			return v, err == nil && v > 0
		}
		comicID, validComic := parseID("comic_id")
		userID, validUser := parseID("user_id")
		limit, validLimit := parseID("limit")
		if !validComic || !validUser || !validLimit || limit > 20 {
			sendJSONError(w, http.StatusBadRequest, "Parameter comic_id, user_id, atau limit tidak valid.")
			return
		}

		if comicID > 0 {
			items, err := c.AmbilKomikSerupa(comicID, limit)
			if err != nil {
				if errors.Is(err, ErrRecommendationNotFound) {
					sendJSONError(w, http.StatusNotFound, err.Error())
				} else {
					sendJSONError(w, http.StatusInternalServerError, err.Error())
				}
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{
				"success":         true,
				"mode":            "similar",
				"source_comic_id": comicID,
				"total":           len(items),
				"data":            items,
			})
			return
		}

		items, mode, err := c.RequestRecommendation(userID, limit)
		if err != nil {
			sendJSONError(w, http.StatusServiceUnavailable, "Gagal mengambil rekomendasi komik: "+err.Error())
			return
		}
		sendJSON(w, http.StatusOK, map[string]interface{}{
			"success": true,
			"mode":    mode,
			"total":   len(items),
			"data":    items,
		})
	}
}

func RecommendationsHttpHandler() http.HandlerFunc {
	return NewRekomendasiController().Handler()
}

// ProsesLogOut completes the API side of the current frontend's
// client-managed logout flow (Sequence Diagram 3.2.3.9).
func (c *UserController) ProsesLogOut() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		if r.Method != http.MethodPost {
			LogStatus("UserController", "ProsesLogOut", "FAILED", "Method tidak diizinkan: %s", r.Method)
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
			return
		}
		LogStatus("UserController", "ProsesLogOut", "SUCCESS", "Pengguna berhasil melakukan logout")
		sendJSON(w, http.StatusOK, map[string]interface{}{"success": true, "message": "Logout berhasil. Hapus status login pada browser."})
	}
}

// Compatibility wrappers for existing tests and integrations.
func AnalysisHttpHandler() http.HandlerFunc { return NewAnalisisController().Handler() }
func LogoutHttpHandler() http.HandlerFunc   { return NewUserController().ProsesLogOut() }
