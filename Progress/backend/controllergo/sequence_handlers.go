package main

import (
	"encoding/csv"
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

func (c *AnalisisController) Handler() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		if r.Method != http.MethodGet {
			LogStatus("AnalisisController", "GenerateAnalysis", "FAILED", "Method tidak diizinkan: %s", r.Method)
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
			return
		}

		now := time.Now()
		start := r.URL.Query().Get("start_date")
		end := r.URL.Query().Get("end_date")
		if start == "" {
			start = now.AddDate(0, 0, -30).Format("2006-01-02")
		}
		if end == "" {
			end = now.Format("2006-01-02")
		}
		startDate, err1 := time.Parse("2006-01-02", start)
		endDate, err2 := time.Parse("2006-01-02", end)
		if err1 != nil || err2 != nil || endDate.Before(startDate) {
			LogStatus("AnalisisController", "GenerateAnalysis", "FAILED", "Rentang tanggal tidak valid: %s s/d %s", start, end)
			sendJSONError(w, http.StatusBadRequest, "Rentang tanggal tidak valid. Gunakan YYYY-MM-DD dan pastikan tanggal akhir tidak sebelum tanggal awal.")
			return
		}
		endExclusive := endDate.AddDate(0, 0, 1)

		conn, err := GetConnection()
		if err != nil {
			LogStatus("AnalisisController", "GenerateAnalysis", "ERROR", "Koneksi database gagal: %v", err)
			sendJSONError(w, http.StatusServiceUnavailable, "Koneksi database gagal.")
			return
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
			LogStatus("AnalisisController", "GenerateAnalysis", "ERROR", "Gagal query data laporan: %v", err)
			sendJSONError(w, http.StatusInternalServerError, "Gagal mengambil data laporan.")
			return
		}

		if strings.EqualFold(r.URL.Query().Get("format"), "csv") {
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
			LogStatus("AnalisisController", "GenerateAnalysis", "SUCCESS", "Export CSV analisis berhasil untuk periode %s s/d %s", start, end)
			return
		}

		LogStatus("AnalisisController", "GenerateAnalysis", "SUCCESS", "Laporan analisis berhasil dibuat (Periode: %s s/d %s, Users: %d, Comics: %d, Reviews: %d, Trx: %d, Rev: Rp%.2f)", start, end, totalUsers, totalComics, totalReviews, totalTransactions, successfulRevenue)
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

		comicID, _ := strconv.Atoi(r.URL.Query().Get("comic_id"))
		userID, _ := strconv.Atoi(r.URL.Query().Get("user_id"))
		limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))

		if comicID > 0 {
			items, err := c.GetSimilarComics(comicID, limit)
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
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

		items, mode, err := c.GetPersonalRecommendations(userID, limit)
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

// LogoutHttpHandler completes the API side of the current frontend's
// client-managed logout flow. The present application stores login state in
// browser localStorage and does not issue server-side sessions or tokens.
func (c *UserController) LogoutHandler() http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		if r.Method != http.MethodPost {
			LogStatus("UserController", "Logout", "FAILED", "Method tidak diizinkan: %s", r.Method)
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
			return
		}
		LogStatus("UserController", "Logout", "SUCCESS", "Pengguna berhasil melakukan logout")
		sendJSON(w, http.StatusOK, map[string]interface{}{"success": true, "message": "Logout berhasil. Hapus status login pada browser."})
	}
}

// Compatibility wrappers for existing tests and integrations.
func AnalysisHttpHandler() http.HandlerFunc { return NewAnalisisController().Handler() }
func LogoutHttpHandler() http.HandlerFunc   { return NewUserController().LogoutHandler() }
