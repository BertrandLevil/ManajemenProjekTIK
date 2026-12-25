package main

import (
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"strconv"
	"strings"
)

var (
	ErrAdUnauthorized = errors.New("Hanya admin yang dapat mengelola banner iklan.")
	ErrAdBadInput     = errors.New("Data banner iklan tidak valid.")
	ErrAdNotFound     = errors.New("Banner iklan tidak ditemukan.")
)

type AdBannerDTO struct {
	ID          int64    `json:"id"`
	BadgeText   string   `json:"badge_text"`
	Title       string   `json:"title"`
	Description string   `json:"description"`
	CTAText     string   `json:"cta_text"`
	TargetURL   string   `json:"target_url"`
	ImageURL    string   `json:"image_url"`
	Slots       []string `json:"slots"`
	AccentTheme string   `json:"accent_theme"`
	IsActive    bool     `json:"is_active"`
	SortOrder   int      `json:"sort_order"`
	Clicks      int64    `json:"clicks"`
	Impressions int64    `json:"impressions"`
	CreatedBy   *int64   `json:"created_by,omitempty"`
	UpdatedAt   string   `json:"updated_at,omitempty"`
}

type AdBannerInput struct {
	BadgeText   string   `json:"badge_text"`
	Title       string   `json:"title"`
	Description string   `json:"description"`
	CTAText     string   `json:"cta_text"`
	TargetURL   string   `json:"target_url"`
	ImageURL    string   `json:"image_url"`
	Slots       []string `json:"slots"`
	AccentTheme string   `json:"accent_theme"`
	IsActive    bool     `json:"is_active"`
	SortOrder   int      `json:"sort_order"`
}

type AdBannerController struct{}

func NewAdBannerController() *AdBannerController {
	return &AdBannerController{}
}

func normalizeAdSlots(raw []string) []string {
	allowed := map[string]bool{"home": true, "detail": true, "reader": true}
	seen := make(map[string]bool)
	out := make([]string, 0, len(raw))
	for _, item := range raw {
		s := strings.ToLower(strings.TrimSpace(item))
		if allowed[s] && !seen[s] {
			seen[s] = true
			out = append(out, s)
		}
	}
	if len(out) == 0 {
		return []string{"home", "detail", "reader"}
	}
	return out
}

func parseAdSlotsCSV(raw string) []string {
	if strings.TrimSpace(raw) == "" {
		return []string{"home", "detail", "reader"}
	}
	return normalizeAdSlots(strings.Split(raw, ","))
}

func normalizeAdAccentTheme(raw string) string {
	switch strings.ToLower(strings.TrimSpace(raw)) {
	case "violet", "purple":
		return "violet"
	case "cyan", "teal":
		return "cyan"
	case "rose", "crimson":
		return "rose"
	default:
		return "gold"
	}
}

func sanitizeAdTargetURL(raw string) string {
	val := strings.TrimSpace(raw)
	if val == "" {
		return "premium.html"
	}
	lower := strings.ToLower(val)
	if strings.HasPrefix(lower, "javascript:") || strings.HasPrefix(lower, "data:") {
		return "premium.html"
	}
	return val
}

func scanAdBanner(scanner interface{ Scan(...any) error }) (AdBannerDTO, error) {
	var (
		b         AdBannerDTO
		slotsCSV  string
		isActive  int
		createdBy sql.NullInt64
	)
	err := scanner.Scan(
		&b.ID,
		&b.BadgeText,
		&b.Title,
		&b.Description,
		&b.CTAText,
		&b.TargetURL,
		&b.ImageURL,
		&slotsCSV,
		&b.AccentTheme,
		&isActive,
		&b.SortOrder,
		&b.Clicks,
		&b.Impressions,
		&createdBy,
		&b.UpdatedAt,
	)
	if err != nil {
		return b, err
	}
	b.Slots = parseAdSlotsCSV(slotsCSV)
	b.IsActive = isActive == 1
	b.AccentTheme = normalizeAdAccentTheme(b.AccentTheme)
	if createdBy.Valid {
		v := createdBy.Int64
		b.CreatedBy = &v
	}
	return b, nil
}

const adBannerSelectCols = `SELECT id, badge_text, title, description, cta_text, target_url,
	COALESCE(image_url, ''), slots, accent_theme, is_active, sort_order, clicks, impressions,
	created_by, COALESCE(DATE_FORMAT(updated_at, '%Y-%m-%d %H:%i:%s'), '')
	FROM iklan_banner `

func (c *AdBannerController) isAdmin(adminID int) (bool, error) {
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

func (c *AdBannerController) AmbilDaftarBanner(activeOnly bool, slot string) ([]AdBannerDTO, error) {
	conn, err := GetConnection()
	if err != nil {
		return nil, err
	}

	query := adBannerSelectCols + `WHERE 1=1 `
	var params []interface{}
	if activeOnly {
		query += `AND is_active = 1 `
	}
	cleanSlot := strings.ToLower(strings.TrimSpace(slot))
	if cleanSlot == "home" || cleanSlot == "detail" || cleanSlot == "reader" {
		query += `AND FIND_IN_SET(?, slots) > 0 `
		params = append(params, cleanSlot)
	}
	query += `ORDER BY sort_order ASC, id ASC`

	rows, err := conn.Query(query, params...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	list := make([]AdBannerDTO, 0)
	for rows.Next() {
		b, err := scanAdBanner(rows)
		if err != nil {
			return nil, err
		}
		list = append(list, b)
	}
	return list, rows.Err()
}

func validateAdInput(input AdBannerInput) (AdBannerInput, error) {
	input.Title = strings.TrimSpace(input.Title)
	if input.Title == "" {
		return input, fmt.Errorf("%w: judul banner wajib diisi.", ErrAdBadInput)
	}
	if runes := []rune(input.Title); len(runes) > 180 {
		input.Title = string(runes[:180])
	}

	input.BadgeText = strings.TrimSpace(input.BadgeText)
	if input.BadgeText == "" {
		input.BadgeText = "IKLAN COMICID"
	}
	if runes := []rune(input.BadgeText); len(runes) > 60 {
		input.BadgeText = string(runes[:60])
	}

	input.Description = strings.TrimSpace(input.Description)
	if runes := []rune(input.Description); len(runes) > 400 {
		input.Description = string(runes[:400])
	}

	input.CTAText = strings.TrimSpace(input.CTAText)
	if input.CTAText == "" {
		input.CTAText = "Aktifkan Premium"
	}
	if runes := []rune(input.CTAText); len(runes) > 60 {
		input.CTAText = string(runes[:60])
	}

	input.TargetURL = sanitizeAdTargetURL(input.TargetURL)
	input.Slots = normalizeAdSlots(input.Slots)
	input.AccentTheme = normalizeAdAccentTheme(input.AccentTheme)
	if input.SortOrder < 0 {
		input.SortOrder = 0
	}
	return input, nil
}

func (c *AdBannerController) TambahBanner(adminID int, input AdBannerInput) (AdBannerDTO, error) {
	okAdmin, err := c.isAdmin(adminID)
	if err != nil {
		return AdBannerDTO{}, err
	}
	if !okAdmin {
		return AdBannerDTO{}, ErrAdUnauthorized
	}

	clean, err := validateAdInput(input)
	if err != nil {
		return AdBannerDTO{}, err
	}
	clean.ImageURL = persistDataURLImage(clean.ImageURL, "ads", "ad", 500)

	conn, err := GetConnection()
	if err != nil {
		return AdBannerDTO{}, err
	}
	isActiveInt := 0
	if clean.IsActive {
		isActiveInt = 1
	}

	res, err := conn.Exec(
		`INSERT INTO iklan_banner
		 (badge_text, title, description, cta_text, target_url, image_url, slots, accent_theme, is_active, sort_order, created_by)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
		clean.BadgeText, clean.Title, clean.Description, clean.CTAText, clean.TargetURL,
		clean.ImageURL, strings.Join(clean.Slots, ","), clean.AccentTheme, isActiveInt, clean.SortOrder, adminID,
	)
	if err != nil {
		return AdBannerDTO{}, err
	}
	newID, err := res.LastInsertId()
	if err != nil {
		return AdBannerDTO{}, err
	}
	return scanAdBanner(conn.QueryRow(adBannerSelectCols+`WHERE id = ?`, newID))
}

func (c *AdBannerController) PerbaruiBanner(adminID int, id int64, input AdBannerInput) (AdBannerDTO, error) {
	okAdmin, err := c.isAdmin(adminID)
	if err != nil {
		return AdBannerDTO{}, err
	}
	if !okAdmin {
		return AdBannerDTO{}, ErrAdUnauthorized
	}
	if id <= 0 {
		return AdBannerDTO{}, fmt.Errorf("%w: id banner tidak valid.", ErrAdBadInput)
	}

	clean, err := validateAdInput(input)
	if err != nil {
		return AdBannerDTO{}, err
	}
	clean.ImageURL = persistDataURLImage(clean.ImageURL, "ads", "ad", 500)

	conn, err := GetConnection()
	if err != nil {
		return AdBannerDTO{}, err
	}
	isActiveInt := 0
	if clean.IsActive {
		isActiveInt = 1
	}

	res, err := conn.Exec(
		`UPDATE iklan_banner
		 SET badge_text = ?, title = ?, description = ?, cta_text = ?, target_url = ?,
		     image_url = ?, slots = ?, accent_theme = ?, is_active = ?, sort_order = ?
		 WHERE id = ?`,
		clean.BadgeText, clean.Title, clean.Description, clean.CTAText, clean.TargetURL,
		clean.ImageURL, strings.Join(clean.Slots, ","), clean.AccentTheme, isActiveInt, clean.SortOrder, id,
	)
	if err != nil {
		return AdBannerDTO{}, err
	}
	ra, _ := res.RowsAffected()
	updated, scanErr := scanAdBanner(conn.QueryRow(adBannerSelectCols+`WHERE id = ?`, id))
	if errors.Is(scanErr, sql.ErrNoRows) || (ra == 0 && scanErr != nil) {
		return AdBannerDTO{}, ErrAdNotFound
	}
	return updated, scanErr
}

func (c *AdBannerController) HapusBanner(adminID int, id int64) (bool, error) {
	okAdmin, err := c.isAdmin(adminID)
	if err != nil {
		return false, err
	}
	if !okAdmin {
		return false, ErrAdUnauthorized
	}
	if id <= 0 {
		return false, fmt.Errorf("%w: id banner tidak valid.", ErrAdBadInput)
	}

	conn, err := GetConnection()
	if err != nil {
		return false, err
	}
	res, err := conn.Exec(`DELETE FROM iklan_banner WHERE id = ?`, id)
	if err != nil {
		return false, err
	}
	ra, _ := res.RowsAffected()
	if ra == 0 {
		return false, ErrAdNotFound
	}
	return true, nil
}

func (c *AdBannerController) CatatEventBanner(id int64, eventType string) error {
	if id <= 0 {
		return ErrAdBadInput
	}
	col := ""
	switch strings.ToLower(strings.TrimSpace(eventType)) {
	case "click":
		col = "clicks"
	case "impression":
		col = "impressions"
	default:
		return ErrAdBadInput
	}

	conn, err := GetConnection()
	if err != nil {
		return err
	}
	_, err = conn.Exec(fmt.Sprintf(`UPDATE iklan_banner SET %s = %s + 1 WHERE id = ?`, col, col), id)
	return err
}

func PublicAdsHttpHandler(ctrl *AdBannerController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		if r.Method == http.MethodGet {
			slot := r.URL.Query().Get("slot")
			list, err := ctrl.AmbilDaftarBanner(true, slot)
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": true, "total": len(list), "data": list})
			return
		}

		if r.Method == http.MethodPost {
			body, _ := io.ReadAll(r.Body)
			defer r.Body.Close()
			var req struct {
				ID    int64  `json:"id"`
				Event string `json:"event"`
			}
			if err := json.Unmarshal(body, &req); err != nil {
				sendJSONError(w, http.StatusBadRequest, "Format JSON tidak valid.")
				return
			}
			if err := ctrl.CatatEventBanner(req.ID, req.Event); err != nil {
				sendJSONError(w, http.StatusBadRequest, err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": true})
			return
		}

		sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
	}
}

func AdminAdsHttpHandler(ctrl *AdBannerController) http.HandlerFunc {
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
				sendJSONError(w, http.StatusForbidden, ErrAdUnauthorized.Error())
				return
			}
			list, err := ctrl.AmbilDaftarBanner(false, "")
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": true, "total": len(list), "data": list})

		case http.MethodPost:
			body, _ := io.ReadAll(r.Body)
			defer r.Body.Close()
			var req struct {
				AdminID int `json:"admin_id"`
				AdBannerInput
			}
			if err := json.Unmarshal(body, &req); err != nil {
				sendJSONError(w, http.StatusBadRequest, "Format JSON tidak valid.")
				return
			}
			created, err := ctrl.TambahBanner(req.AdminID, req.AdBannerInput)
			if err != nil {
				sendAdError(w, err)
				return
			}
			sendJSON(w, http.StatusCreated, map[string]interface{}{
				"success": true,
				"message": "Banner iklan berhasil ditambahkan.",
				"data":    created,
			})

		case http.MethodPut:
			body, _ := io.ReadAll(r.Body)
			defer r.Body.Close()
			var req struct {
				ID      int64 `json:"id"`
				AdminID int   `json:"admin_id"`
				AdBannerInput
			}
			if err := json.Unmarshal(body, &req); err != nil {
				sendJSONError(w, http.StatusBadRequest, "Format JSON tidak valid.")
				return
			}
			if req.ID <= 0 {
				req.ID, _ = strconv.ParseInt(r.URL.Query().Get("id"), 10, 64)
			}
			updated, err := ctrl.PerbaruiBanner(req.AdminID, req.ID, req.AdBannerInput)
			if err != nil {
				sendAdError(w, err)
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{
				"success": true,
				"message": "Banner iklan berhasil diperbarui.",
				"data":    updated,
			})

		case http.MethodDelete:
			id, _ := strconv.ParseInt(r.URL.Query().Get("id"), 10, 64)
			adminID, _ := strconv.Atoi(r.URL.Query().Get("admin_id"))
			ok, err := ctrl.HapusBanner(adminID, id)
			if err != nil {
				sendAdError(w, err)
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{
				"success": ok,
				"message": "Banner iklan berhasil dihapus.",
			})

		default:
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
		}
	}
}

func sendAdError(w http.ResponseWriter, err error) {
	status := http.StatusInternalServerError
	if errors.Is(err, ErrAdUnauthorized) {
		status = http.StatusForbidden
	} else if errors.Is(err, ErrAdBadInput) {
		status = http.StatusBadRequest
	} else if errors.Is(err, ErrAdNotFound) {
		status = http.StatusNotFound
	}
	sendJSONError(w, status, err.Error())
}
