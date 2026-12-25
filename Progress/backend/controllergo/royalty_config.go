package main

import (
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"time"
)

const maxRoyaltyAmount int64 = 1000000000

var (
	ErrRoyaltyUnauthorized = errors.New("Hanya admin yang dapat mengatur royalti.")
	ErrRoyaltyBadInput     = errors.New("Konfigurasi royalti tidak valid.")
)

type RoyaltyConfigDTO struct {
	ID            int64  `json:"id"`
	RPM           int64  `json:"rpm"`
	BookmarkBonus int64  `json:"bookmark_bonus"`
	SharePct      int    `json:"share_pct"`
	EffectiveFrom string `json:"effective_from"`
	CreatedBy     *int64 `json:"created_by"`
	CreatedAt     string `json:"created_at"`
}

type RoyaltyConfigController struct{}

func NewRoyaltyConfigController() *RoyaltyConfigController {
	return &RoyaltyConfigController{}
}

func validateRoyaltyConfig(rpm, bookmarkBonus int64, sharePct int, effectiveFrom string, today time.Time) (time.Time, error) {
	if rpm < 0 || rpm > maxRoyaltyAmount {
		return time.Time{}, fmt.Errorf("%w: RPM harus antara Rp0 dan Rp1.000.000.000.", ErrRoyaltyBadInput)
	}
	if bookmarkBonus < 0 || bookmarkBonus > maxRoyaltyAmount {
		return time.Time{}, fmt.Errorf("%w: bonus bookmark harus antara Rp0 dan Rp1.000.000.000.", ErrRoyaltyBadInput)
	}
	if sharePct < 1 || sharePct > 100 {
		return time.Time{}, fmt.Errorf("%w: porsi bagi hasil harus antara 1 dan 100 persen.", ErrRoyaltyBadInput)
	}

	effectiveDate, err := time.Parse("2006-01-02", effectiveFrom)
	if err != nil || effectiveDate.Format("2006-01-02") != effectiveFrom {
		return time.Time{}, fmt.Errorf("%w: tanggal mulai berlaku harus berformat YYYY-MM-DD.", ErrRoyaltyBadInput)
	}
	today = time.Date(today.Year(), today.Month(), today.Day(), 0, 0, 0, 0, time.UTC)
	if effectiveDate.Before(today) {
		return time.Time{}, fmt.Errorf("%w: tanggal mulai berlaku tidak boleh sebelum hari ini.", ErrRoyaltyBadInput)
	}
	return effectiveDate, nil
}

func scanRoyaltyConfig(scanner interface{ Scan(...any) error }) (RoyaltyConfigDTO, error) {
	var config RoyaltyConfigDTO
	var effectiveFrom, createdAt time.Time
	var createdBy sql.NullInt64
	if err := scanner.Scan(
		&config.ID,
		&config.RPM,
		&config.BookmarkBonus,
		&config.SharePct,
		&effectiveFrom,
		&createdBy,
		&createdAt,
	); err != nil {
		return RoyaltyConfigDTO{}, err
	}
	config.EffectiveFrom = effectiveFrom.Format("2006-01-02")
	if createdBy.Valid {
		config.CreatedBy = &createdBy.Int64
	}
	config.CreatedAt = createdAt.UTC().Format(time.RFC3339)
	return config, nil
}

const royaltyConfigSelect = `
	SELECT id, rpm, bonus_bookmark, share_pct, effective_from, created_by, created_at
	FROM konfigurasi_royalti
`

func (c *RoyaltyConfigController) AmbilKonfigurasiAktif(asOf time.Time) (RoyaltyConfigDTO, error) {
	conn, err := GetConnection()
	if err != nil {
		return RoyaltyConfigDTO{}, err
	}
	row := conn.QueryRow(
		royaltyConfigSelect+` WHERE effective_from <= ? ORDER BY effective_from DESC, id DESC LIMIT 1`,
		asOf.Format("2006-01-02"),
	)
	config, err := scanRoyaltyConfig(row)
	if errors.Is(err, sql.ErrNoRows) {
		return RoyaltyConfigDTO{}, fmt.Errorf("Konfigurasi royalti belum tersedia.")
	}
	return config, err
}

func (c *RoyaltyConfigController) AmbilRiwayatKonfigurasi() ([]RoyaltyConfigDTO, error) {
	conn, err := GetConnection()
	if err != nil {
		return nil, err
	}
	rows, err := conn.Query(royaltyConfigSelect + ` ORDER BY effective_from DESC, id DESC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	history := make([]RoyaltyConfigDTO, 0)
	for rows.Next() {
		config, err := scanRoyaltyConfig(rows)
		if err != nil {
			return nil, err
		}
		history = append(history, config)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return history, nil
}

func (c *RoyaltyConfigController) isAdmin(adminID int) (bool, error) {
	if adminID <= 0 {
		return false, nil
	}
	conn, err := GetConnection()
	if err != nil {
		return false, err
	}
	var role string
	err = conn.QueryRow("SELECT role FROM pengguna WHERE id_pengguna = ?", adminID).Scan(&role)
	if errors.Is(err, sql.ErrNoRows) {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	return role == "Admin", nil
}

func (c *RoyaltyConfigController) SimpanKonfigurasi(adminID int, rpm, bookmarkBonus int64, sharePct int, effectiveFrom string) (RoyaltyConfigDTO, error) {
	effectiveDate, err := validateRoyaltyConfig(rpm, bookmarkBonus, sharePct, effectiveFrom, time.Now())
	if err != nil {
		return RoyaltyConfigDTO{}, err
	}
	if adminID <= 0 {
		return RoyaltyConfigDTO{}, ErrRoyaltyUnauthorized
	}

	conn, err := GetConnection()
	if err != nil {
		return RoyaltyConfigDTO{}, err
	}
	tx, err := conn.Begin()
	if err != nil {
		return RoyaltyConfigDTO{}, err
	}
	defer tx.Rollback()

	var role string
	err = tx.QueryRow("SELECT role FROM pengguna WHERE id_pengguna = ?", adminID).Scan(&role)
	if errors.Is(err, sql.ErrNoRows) || (err == nil && role != "Admin") {
		return RoyaltyConfigDTO{}, ErrRoyaltyUnauthorized
	}
	if err != nil {
		return RoyaltyConfigDTO{}, err
	}

	result, err := tx.Exec(`
		INSERT INTO konfigurasi_royalti (rpm, bonus_bookmark, share_pct, effective_from, created_by)
		VALUES (?, ?, ?, ?, ?)
	`, rpm, bookmarkBonus, sharePct, effectiveDate.Format("2006-01-02"), adminID)
	if err != nil {
		return RoyaltyConfigDTO{}, err
	}
	id, err := result.LastInsertId()
	if err != nil {
		return RoyaltyConfigDTO{}, err
	}

	config, err := scanRoyaltyConfig(tx.QueryRow(royaltyConfigSelect+` WHERE id = ?`, id))
	if err != nil {
		return RoyaltyConfigDTO{}, err
	}
	if err := tx.Commit(); err != nil {
		return RoyaltyConfigDTO{}, err
	}
	return config, nil
}

func RoyaltyConfigHttpHandler(ctrl *RoyaltyConfigController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		if r.Method != http.MethodGet {
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
			return
		}

		asOf := time.Now()
		if rawDate := r.URL.Query().Get("date"); rawDate != "" {
			parsed, err := time.Parse("2006-01-02", rawDate)
			if err != nil || parsed.Format("2006-01-02") != rawDate {
				sendJSONError(w, http.StatusBadRequest, "Parameter date harus berformat YYYY-MM-DD.")
				return
			}
			asOf = parsed
		}

		config, err := ctrl.AmbilKonfigurasiAktif(asOf)
		if err != nil {
			sendJSONError(w, http.StatusInternalServerError, err.Error())
			return
		}
		sendJSON(w, http.StatusOK, map[string]interface{}{"success": true, "data": config})
	}
}

func AdminRoyaltyConfigHttpHandler(ctrl *RoyaltyConfigController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		switch r.Method {
		case http.MethodGet:
			adminID, _ := strconv.Atoi(r.URL.Query().Get("admin_id"))
			isAdmin, err := ctrl.isAdmin(adminID)
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}
			if !isAdmin {
				sendJSONError(w, http.StatusForbidden, ErrRoyaltyUnauthorized.Error())
				return
			}

			history, err := ctrl.AmbilRiwayatKonfigurasi()
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}
			current, err := ctrl.AmbilKonfigurasiAktif(time.Now())
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}
			var latest *RoyaltyConfigDTO
			if len(history) > 0 {
				latest = &history[0]
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{
				"success": true,
				"current": current,
				"latest":  latest,
				"history": history,
			})

		case http.MethodPut:
			r.Body = http.MaxBytesReader(w, r.Body, 16*1024)
			decoder := json.NewDecoder(r.Body)
			decoder.DisallowUnknownFields()
			var req struct {
				AdminID       int    `json:"admin_id"`
				RPM           int64  `json:"rpm"`
				BookmarkBonus int64  `json:"bookmark_bonus"`
				SharePct      int    `json:"share_pct"`
				EffectiveFrom string `json:"effective_from"`
			}
			if err := decoder.Decode(&req); err != nil {
				sendJSONError(w, http.StatusBadRequest, "Format JSON tidak valid.")
				return
			}
			if err := decoder.Decode(&struct{}{}); !errors.Is(err, io.EOF) {
				sendJSONError(w, http.StatusBadRequest, "Body permintaan hanya boleh berisi satu objek JSON.")
				return
			}

			config, err := ctrl.SimpanKonfigurasi(req.AdminID, req.RPM, req.BookmarkBonus, req.SharePct, req.EffectiveFrom)
			if err != nil {
				status := http.StatusInternalServerError
				switch {
				case errors.Is(err, ErrRoyaltyUnauthorized):
					status = http.StatusForbidden
				case errors.Is(err, ErrRoyaltyBadInput):
					status = http.StatusBadRequest
				}
				sendJSONError(w, status, err.Error())
				return
			}
			sendJSON(w, http.StatusCreated, map[string]interface{}{
				"success": true,
				"message": "Pengaturan royalti berhasil disimpan dan dicatat dalam riwayat.",
				"data":    config,
			})

		default:
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
		}
	}
}
