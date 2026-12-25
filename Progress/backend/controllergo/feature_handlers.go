package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"path/filepath"
	"strconv"
	"strings"
)

func guardUserActive(w http.ResponseWriter, userId int) bool {
	if userId <= 0 {
		return true
	}
	active, reason, err := NewUserController().CekStatusAktifUser(userId)
	if err != nil {
		return true
	}
	if !active {
		suspErr := &AccountSuspendedError{Reason: reason}
		sendJSON(w, http.StatusForbidden, map[string]interface{}{
			"success":           false,
			"account_suspended": true,
			"reason":            strings.TrimSpace(reason),
			"message":           suspErr.Error(),
		})
		return false
	}
	return true
}

func CategoriesHttpHandler(ctrl *KategoriController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		if r.Method == http.MethodGet {
			typeFilter := r.URL.Query().Get("type")
			activeOnly := strings.EqualFold(r.URL.Query().Get("active_only"), "true") ||
				r.URL.Query().Get("active_only") == "1"
			list, err := ctrl.RequestKategori(typeFilter, activeOnly)
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": true, "total": len(list), "data": list})
		} else if r.Method == http.MethodPost {
			body, _ := io.ReadAll(r.Body)
			defer r.Body.Close()
			var req struct {
				Name        string `json:"name"`
				Type        string `json:"type"`
				Description string `json:"description"`
				IsActive    *bool  `json:"is_active"`
			}
			if err := json.Unmarshal(body, &req); err != nil {
				sendJSONError(w, http.StatusBadRequest, "Format JSON tidak valid.")
				return
			}
			isActive := true
			if req.IsActive != nil {
				isActive = *req.IsActive
			}
			ok, err := ctrl.SubmitData(req.Name, req.Type, req.Description, isActive)
			if err != nil {
				sendJSONError(w, http.StatusBadRequest, err.Error())
				return
			}
			sendJSON(w, http.StatusCreated, map[string]interface{}{"success": ok, "message": "Perubahan berhasil disimpan. Kategori baru ditambahkan."})
		} else {
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
		}
	}
}

func CategoriesDetailHttpHandler(ctrl *KategoriController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		idStr := r.URL.Query().Get("id")
		id, _ := strconv.Atoi(idStr)

		if r.Method == http.MethodGet {
			if id <= 0 {
				sendJSONError(w, http.StatusBadRequest, "Parameter id wajib diisi.")
				return
			}
			kat, err := ctrl.AmbilKategoriById(id)
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}
			if kat == nil {
				sendJSONError(w, http.StatusNotFound, "Kategori tidak ditemukan.")
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": true, "data": kat})
		} else if r.Method == http.MethodPut {
			body, _ := io.ReadAll(r.Body)
			defer r.Body.Close()
			var req struct {
				Id          int    `json:"id"`
				Name        string `json:"name"`
				Type        string `json:"type"`
				Description string `json:"description"`
				IsActive    *bool  `json:"is_active"`
			}
			if err := json.Unmarshal(body, &req); err != nil {
				sendJSONError(w, http.StatusBadRequest, "Format JSON tidak valid.")
				return
			}
			if req.Id <= 0 {
				req.Id = id
			}
			ok, err := ctrl.PerbaruiKategori(req.Id, req.Name, req.Type, req.Description, req.IsActive)
			if err != nil {
				sendJSONError(w, http.StatusBadRequest, err.Error())
				return
			}
			if !ok {
				sendJSONError(w, http.StatusNotFound, "Kategori tidak ditemukan.")
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": ok, "message": "Perubahan berhasil disimpan."})
		} else if r.Method == http.MethodDelete {
			force := strings.EqualFold(r.URL.Query().Get("force"), "true") ||
				r.URL.Query().Get("force") == "1"
			ok, err := ctrl.HapusKategori(id, force)
			if err != nil {
				statusCode := http.StatusInternalServerError
				if strings.Contains(err.Error(), "masih digunakan") {
					statusCode = http.StatusBadRequest
				}
				sendJSONError(w, statusCode, err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": ok, "message": "Kategori berhasil dihapus."})
		} else {
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
		}
	}
}

func ChaptersHttpHandler(ctrl *BabController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		if r.Method == http.MethodGet {
			comicIdStr := r.URL.Query().Get("comic_id")
			comicId, _ := strconv.Atoi(comicIdStr)
			if comicId <= 0 {
				sendJSONError(w, http.StatusBadRequest, "comic_id wajib diisi.")
				return
			}
			creatorId, _ := strconv.Atoi(r.URL.Query().Get("creator_id"))
			list, err := ctrl.AmbilBabByKomik(comicId, creatorId)
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": true, "total": len(list), "data": list})
		} else if r.Method == http.MethodPost {
			body, _ := io.ReadAll(r.Body)
			defer r.Body.Close()
			var req struct {
				ComicId       int    `json:"comic_id"`
				ChapterNumber int    `json:"chapter_number"`
				ReleaseDate   string `json:"release_date"`
			}
			_ = json.Unmarshal(body, &req)
			ok, err := ctrl.TambahBab(req.ComicId, req.ChapterNumber, req.ReleaseDate)
			if err != nil {
				sendJSONError(w, http.StatusBadRequest, err.Error())
				return
			}
			sendJSON(w, http.StatusCreated, map[string]interface{}{"success": ok, "message": "Bab berhasil ditambahkan."})
		} else {
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
		}
	}
}

func ChaptersDetailHttpHandler(ctrl *BabController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		idStr := r.URL.Query().Get("id")
		id, _ := strconv.Atoi(idStr)

		if r.Method == http.MethodGet {
			if id <= 0 {
				sendJSONError(w, http.StatusBadRequest, "Parameter id wajib diisi.")
				return
			}
			bab, err := ctrl.AmbilDetailBab(id)
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}
			if bab == nil {
				sendJSONError(w, http.StatusNotFound, "Bab tidak ditemukan.")
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": true, "data": bab})
		} else if r.Method == http.MethodPut {
			body, _ := io.ReadAll(r.Body)
			defer r.Body.Close()
			var req struct {
				Id            int    `json:"id"`
				ChapterNumber int    `json:"chapter_number"`
				ReleaseDate   string `json:"release_date"`
			}
			_ = json.Unmarshal(body, &req)
			if req.Id <= 0 {
				req.Id = id
			}
			ok, err := ctrl.PerbaruiBab(req.Id, req.ChapterNumber, req.ReleaseDate)
			if err != nil {
				sendJSONError(w, http.StatusBadRequest, err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": ok, "message": "Bab berhasil diperbarui."})
		} else if r.Method == http.MethodDelete {
			ok, err := ctrl.HapusBab(id)
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": ok, "message": "Bab berhasil dihapus."})
		} else {
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
		}
	}
}

func ComicsHttpHandler(ctrl *KomikController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		if r.Method == http.MethodGet {
			search := r.URL.Query().Get("search")
			if search == "" {
				search = r.URL.Query().Get("q")
			}
			kategori := r.URL.Query().Get("category")
			sortBy := r.URL.Query().Get("sort")
			verificationStatus := r.URL.Query().Get("verification_status")
			creatorId, _ := strconv.Atoi(r.URL.Query().Get("creator_id"))

			list, err := ctrl.RequestKomikListFiltered(search, kategori, sortBy, verificationStatus, creatorId)
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": true, "total": len(list), "data": list})
		} else if r.Method == http.MethodPost {
			body, _ := io.ReadAll(r.Body)
			defer r.Body.Close()
			var req struct {
				CreatorId    int    `json:"creator_id"`
				IdKreator    int    `json:"id_kreator"`
				Title        string `json:"title"`
				Author       string `json:"author"`
				Description  string `json:"description"`
				Studio       string `json:"studio"`
				Category     string `json:"category"`
				Genre        string `json:"genre"`
				Color        string `json:"color"`
				Status       string `json:"status"`
				Cover        string `json:"cover"`
				IsPremium    bool   `json:"is_premium"`
				FreeChapters int    `json:"free_chapters"`
				CategoryIds  []int  `json:"category_ids"`
			}
			_ = json.Unmarshal(body, &req)
			creatorId := req.CreatorId
			if creatorId <= 0 {
				creatorId = req.IdKreator
			}
			if !guardUserActive(w, creatorId) {
				return
			}
			newId, err := ctrl.SubmitDataKomikWithOptions(creatorId, req.Title, req.Author, req.Description, req.Studio, req.Category, req.Genre, req.Color, req.Status, req.Cover, req.CategoryIds, req.IsPremium, req.FreeChapters)
			if err != nil {
				sendJSONError(w, http.StatusBadRequest, err.Error())
				return
			}
			sendJSON(w, http.StatusCreated, map[string]interface{}{"success": true, "message": "Komik berhasil dibuat.", "id": newId})
		} else {
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
		}
	}
}

func ComicsDetailHttpHandler(ctrl *KomikController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		idStr := r.URL.Query().Get("id")
		id, _ := strconv.Atoi(idStr)

		if r.Method == http.MethodGet {
			if id <= 0 {
				sendJSONError(w, http.StatusBadRequest, "Parameter id wajib diisi.")
				return
			}
			komik, err := ctrl.Load(id)
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}
			if komik == nil {
				sendJSONError(w, http.StatusNotFound, "Komik tidak ditemukan.")
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": true, "data": komik})
		} else if r.Method == http.MethodPut {
			body, _ := io.ReadAll(r.Body)
			defer r.Body.Close()
			var req struct {
				Id           int    `json:"id"`
				CreatorId    int    `json:"creator_id"`
				IdKreator    int    `json:"id_kreator"`
				Title        string `json:"title"`
				Author       string `json:"author"`
				Description  string `json:"description"`
				Studio       string `json:"studio"`
				Category     string `json:"category"`
				Genre        string `json:"genre"`
				Color        string `json:"color"`
				Status       string `json:"status"`
				Cover        string `json:"cover"`
				IsPremium    *bool  `json:"is_premium"`
				FreeChapters *int   `json:"free_chapters"`
				CategoryIds  []int  `json:"category_ids"`
				Resubmit     bool   `json:"resubmit"`
			}
			_ = json.Unmarshal(body, &req)
			if req.Id <= 0 {
				req.Id = id
			}
			creatorId := req.CreatorId
			if creatorId <= 0 {
				creatorId = req.IdKreator
			}
			if !guardUserActive(w, creatorId) {
				return
			}
			updatePremium := req.IsPremium != nil || req.FreeChapters != nil
			isPrem := false
			if req.IsPremium != nil {
				isPrem = *req.IsPremium
			}
			freeCh := 0
			if req.FreeChapters != nil {
				freeCh = *req.FreeChapters
			}
			ok, err := ctrl.PerbaruiKomikDenganOpsi(req.Id, creatorId, req.Title, req.Author, req.Description, req.Studio, req.Category, req.Genre, req.Color, req.Status, req.Cover, req.CategoryIds, req.Resubmit, isPrem, freeCh, updatePremium)
			if err != nil {
				sendJSONError(w, http.StatusBadRequest, err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": ok, "message": "Komik berhasil diperbarui."})
		} else if r.Method == http.MethodDelete {
			sendJSONError(w, http.StatusMethodNotAllowed, "Penghapusan komik permanen tidak tersedia. Gunakan fitur nonaktifkan komik.")
		} else {
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
		}
	}
}

func ComicsStatusHttpHandler(ctrl *KomikController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		if r.Method != http.MethodPost {
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
			return
		}

		var req struct {
			Id        int   `json:"id"`
			CreatorId int   `json:"creator_id"`
			IsActive  *bool `json:"is_active"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			sendJSONError(w, http.StatusBadRequest, "Format JSON tidak valid.")
			return
		}
		if req.Id <= 0 || req.CreatorId <= 0 || req.IsActive == nil {
			sendJSONError(w, http.StatusBadRequest, "ID komik, ID kreator, dan status aktif wajib diisi.")
			return
		}
		if !guardUserActive(w, req.CreatorId) {
			return
		}

		ok, err := ctrl.UbahStatusAktifKomik(req.Id, req.CreatorId, *req.IsActive)
		if err != nil {
			sendJSONError(w, http.StatusInternalServerError, err.Error())
			return
		}
		if !ok {
			sendJSONError(w, http.StatusNotFound, "Komik tidak ditemukan atau bukan milik kreator ini.")
			return
		}

		message := "Komik berhasil dinonaktifkan."
		if *req.IsActive {
			message = "Komik berhasil diaktifkan."
		}
		sendJSON(w, http.StatusOK, map[string]interface{}{"success": true, "message": message})
	}
}

func ComicsVerifyHttpHandler(ctrl *KomikController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		if r.Method != http.MethodPost {
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
			return
		}

		body, _ := io.ReadAll(r.Body)
		defer r.Body.Close()
		var req struct {
			ComicId            int    `json:"comic_id"`
			AdminId            int    `json:"admin_id"`
			VerificationStatus string `json:"verification_status"`
			Status             string `json:"status"`
			Decision           string `json:"decision"`
			VerificationNote   string `json:"verification_note"`
			Note               string `json:"note"`
			Reason             string `json:"reason"`
		}
		_ = json.Unmarshal(body, &req)

		decision := req.VerificationStatus
		if decision == "" {
			decision = req.Status
		}
		if decision == "" {
			decision = req.Decision
		}
		if decision == "" {
			decision = "Approved"
		}

		note := req.VerificationNote
		if note == "" {
			note = req.Note
		}
		if note == "" {
			note = req.Reason
		}

		ok, err := ctrl.VerifikasiKomikDenganKeputusan(req.ComicId, req.AdminId, decision, note)
		if err != nil {
			status := http.StatusInternalServerError
			if errors.Is(err, ErrVerifyUnauthorized) {
				status = http.StatusForbidden
			} else if errors.Is(err, ErrVerifyNotFound) {
				status = http.StatusNotFound
			} else if errors.Is(err, ErrVerifyBadInput) {
				status = http.StatusBadRequest
			}
			sendJSONError(w, status, err.Error())
			return
		}

		normalized, _ := normalizeVerificationDecision(decision)
		msg := "Komik berhasil disetujui dan layak tayang."
		if normalized == "Rejected" {
			msg = "Komik ditolak dan dikembalikan ke kreator untuk revisi."
		} else if normalized == "Pending" {
			msg = "Status verifikasi komik dikembalikan ke Menunggu."
		}
		sendJSON(w, http.StatusOK, map[string]interface{}{
			"success":             ok,
			"message":             msg,
			"verification_status": normalized,
			"verification_note":   strings.TrimSpace(note),
		})
	}
}

func ComicsStatsHttpHandler(ctrl *KomikController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		comicIdStr := r.URL.Query().Get("id")
		if comicIdStr == "" {
			comicIdStr = r.URL.Query().Get("comic_id")
		}
		creatorIdStr := r.URL.Query().Get("creator_id")

		if comicIdStr != "" {
			cId, _ := strconv.Atoi(comicIdStr)
			stats, err := ctrl.AmbilStatistikKomik(cId)
			if err != nil {
				sendJSONError(w, http.StatusNotFound, "Komik tidak ditemukan.")
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": true, "data": stats})
			return
		} else if creatorIdStr != "" {
			crId, _ := strconv.Atoi(creatorIdStr)
			stats, err := ctrl.AmbilStatistikKreator(crId)
			if err != nil {
				sendJSONError(w, http.StatusNotFound, "Kreator tidak ditemukan.")
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": true, "data": stats})
			return
		}

		sendJSONError(w, http.StatusBadRequest, "Parameter id atau creator_id wajib disertakan.")
	}
}

func ReviewsHttpHandler(ctrl *KomentarController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		if r.Method == http.MethodGet {
			comicIdStr := r.URL.Query().Get("comic_id")
			comicId, _ := strconv.Atoi(comicIdStr)
			sort := r.URL.Query().Get("sort")
			list, err := ctrl.RequestForm(comicId, sort)
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": true, "total": len(list), "data": list})
		} else if r.Method == http.MethodPost {
			body, _ := io.ReadAll(r.Body)
			defer r.Body.Close()
			var req struct {
				UserId  int     `json:"user_id"`
				ComicId int     `json:"comic_id"`
				Comment string  `json:"comment"`
				Rating  float64 `json:"rating"`
			}
			_ = json.Unmarshal(body, &req)
			if !guardUserActive(w, req.UserId) {
				return
			}
			ok, err := ctrl.KirimData(req.UserId, req.ComicId, req.Comment, req.Rating)
			if err != nil {
				sendJSONError(w, http.StatusBadRequest, err.Error())
				return
			}
			sendJSON(w, http.StatusCreated, map[string]interface{}{"success": ok, "message": "Ulasan dan rating berhasil dikirim!"})
		} else {
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
		}
	}
}

func ReviewsDetailHttpHandler(ctrl *KomentarController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		if r.Method != http.MethodDelete {
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
			return
		}

		idStr := r.URL.Query().Get("id")
		id, _ := strconv.Atoi(idStr)
		userIdStr := r.URL.Query().Get("user_id")
		userId, _ := strconv.Atoi(userIdStr)
		role := r.URL.Query().Get("role")

		ok, err := ctrl.HapusKomentar(id, userId, role)
		if err != nil {
			sendJSONError(w, http.StatusBadRequest, err.Error())
			return
		}
		sendJSON(w, http.StatusOK, map[string]interface{}{"success": ok, "message": "Ulasan berhasil dihapus."})
	}
}

func AuthorReviewsHttpHandler(ctrl *KomentarController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		creatorIdStr := r.URL.Query().Get("creator_id")
		creatorId, _ := strconv.Atoi(creatorIdStr)
		if creatorId <= 0 {
			sendJSONError(w, http.StatusBadRequest, "creator_id wajib disertakan.")
			return
		}

		list, err := ctrl.AmbilKomentarKreator(creatorId)
		if err != nil {
			sendJSONError(w, http.StatusInternalServerError, err.Error())
			return
		}
		sendJSON(w, http.StatusOK, map[string]interface{}{"success": true, "total": len(list), "data": list})
	}
}

func BookmarksHttpHandler(ctrl *BookmarkHistoriController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		if r.Method == http.MethodGet {
			userIdStr := r.URL.Query().Get("user_id")
			userId, _ := strconv.Atoi(userIdStr)
			list, err := ctrl.AmbilBookmark(userId)
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": true, "total": len(list), "data": list})
		} else if r.Method == http.MethodPost {
			body, _ := io.ReadAll(r.Body)
			defer r.Body.Close()
			var req struct {
				UserId  int `json:"user_id"`
				ComicId int `json:"comic_id"`
			}
			_ = json.Unmarshal(body, &req)
			if !guardUserActive(w, req.UserId) {
				return
			}
			ok, err := ctrl.TambahBookmark(req.UserId, req.ComicId)
			if err != nil {
				sendJSONError(w, http.StatusBadRequest, err.Error())
				return
			}
			sendJSON(w, http.StatusCreated, map[string]interface{}{"success": ok, "message": "Komik berhasil ditambahkan ke bookmark."})
		} else if r.Method == http.MethodDelete {
			userIdStr := r.URL.Query().Get("user_id")
			comicIdStr := r.URL.Query().Get("comic_id")
			userId, _ := strconv.Atoi(userIdStr)
			comicId, _ := strconv.Atoi(comicIdStr)
			ok, err := ctrl.HapusBookmark(userId, comicId)
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": ok, "message": "Bookmark berhasil dihapus."})
		} else {
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
		}
	}
}

func HistoryHttpHandler(ctrl *BookmarkHistoriController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		if r.Method == http.MethodGet {
			userIdStr := r.URL.Query().Get("user_id")
			userId, _ := strconv.Atoi(userIdStr)
			list, err := ctrl.AmbilHistori(userId)
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": true, "total": len(list), "data": list})
		} else if r.Method == http.MethodPost {
			body, _ := io.ReadAll(r.Body)
			defer r.Body.Close()
			var req struct {
				UserId    int `json:"user_id"`
				ChapterId int `json:"chapter_id"`
			}
			_ = json.Unmarshal(body, &req)
			if !guardUserActive(w, req.UserId) {
				return
			}
			ok, err := ctrl.TambahHistori(req.UserId, req.ChapterId)
			if err != nil {
				sendJSONError(w, http.StatusBadRequest, err.Error())
				return
			}
			sendJSON(w, http.StatusCreated, map[string]interface{}{"success": ok, "message": "Riwayat membaca berhasil dicatat."})
		} else if r.Method == http.MethodDelete {
			idStr := r.URL.Query().Get("id")
			userIdStr := r.URL.Query().Get("user_id")
			id, _ := strconv.Atoi(idStr)
			userId, _ := strconv.Atoi(userIdStr)
			ok, err := ctrl.HapusHistori(id, userId)
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": ok, "message": "Riwayat berhasil dihapus."})
		} else {
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
		}
	}
}

func mapPaymentErrorStatus(err error) int {
	if errors.Is(err, ErrPaymentUnauthorized) {
		return http.StatusForbidden
	}
	if errors.Is(err, ErrPaymentNotFound) {
		return http.StatusNotFound
	}
	if errors.Is(err, ErrPaymentConflict) {
		return http.StatusConflict
	}
	if errors.Is(err, ErrPaymentBadInput) {
		return http.StatusBadRequest
	}
	return http.StatusInternalServerError
}

func PaymentCheckoutHttpHandler(ctrl *ProsesPembayaranController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		if r.Method != http.MethodPost {
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
			return
		}

		body, err := io.ReadAll(r.Body)
		defer r.Body.Close()
		if err != nil {
			sendJSONError(w, http.StatusBadRequest, "Gagal membaca body permintaan.")
			return
		}
		var req struct {
			UserId        int    `json:"user_id"`
			PaymentMethod string `json:"payment_method"`
		}
		if err := json.Unmarshal(body, &req); err != nil {
			sendJSONError(w, http.StatusBadRequest, "Format JSON tidak valid.")
			return
		}

		method, validMethod := normalizePaymentMethod(req.PaymentMethod)
		if !validMethod {
			sendJSONError(w, http.StatusBadRequest, "Metode pembayaran tidak didukung.")
			return
		}
		if !guardUserActive(w, req.UserId) {
			return
		}

		txId, err := ctrl.SubmitPayment(req.UserId, method)
		if err != nil {
			status := mapPaymentErrorStatus(err)
			sendJSONError(w, status, err.Error())
			return
		}

		sendJSON(w, http.StatusCreated, map[string]interface{}{
			"success":        true,
			"message":        "Tagihan demo berhasil dibuat dan menunggu verifikasi Admin.",
			"transaction_id": txId,
			"status":         "Menunggu",
			"amount":         premiumSubscriptionPrice,
			"method":         method,
		})
	}
}

func PaymentProcessHttpHandler(ctrl *ProsesPembayaranController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		if r.Method != http.MethodPost {
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
			return
		}

		sendJSONError(w, http.StatusNotImplemented, "Konfirmasi payment gateway belum tersedia. Dalam mode demo, transaksi hanya dapat diputuskan melalui panel Admin.")
	}
}

func UserTransactionsHttpHandler(ctrl *ProsesPembayaranController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		if r.Method == http.MethodGet {
			userIdStr := r.URL.Query().Get("user_id")
			userId, _ := strconv.Atoi(userIdStr)
			if userId <= 0 {
				sendJSONError(w, http.StatusBadRequest, "user_id wajib disertakan.")
				return
			}

			list, err := ctrl.AmbilRiwayatPembayaran(userId)
			if err != nil {
				sendJSONError(w, mapPaymentErrorStatus(err), err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": true, "total": len(list), "data": list})
			return
		}

		if r.Method == http.MethodDelete {
			txId, _ := strconv.Atoi(r.URL.Query().Get("transaction_id"))
			if txId <= 0 {
				txId, _ = strconv.Atoi(r.URL.Query().Get("id"))
			}
			userId, _ := strconv.Atoi(r.URL.Query().Get("user_id"))
			ok, err := ctrl.BatalkanTransaksiPengguna(txId, userId)
			if err != nil {
				sendJSONError(w, mapPaymentErrorStatus(err), err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": ok, "message": "Transaksi berhasil dibatalkan."})
			return
		}

		sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
	}
}

func AdminTransactionsHttpHandler(ctrl *ProsesPembayaranController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		if r.Method == http.MethodGet {
			statusFilter := r.URL.Query().Get("status")
			search := r.URL.Query().Get("search")
			list, err := ctrl.AmbilSemuaTransaksiTerfilter(statusFilter, search)
			if err != nil {
				sendJSONError(w, mapPaymentErrorStatus(err), err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": true, "total": len(list), "data": list})
		} else if r.Method == http.MethodPut {
			body, err := io.ReadAll(r.Body)
			defer r.Body.Close()
			if err != nil {
				sendJSONError(w, http.StatusBadRequest, "Gagal membaca body permintaan.")
				return
			}
			var req struct {
				TransactionId int    `json:"transaction_id"`
				AdminId       int    `json:"admin_id"`
				Status        string `json:"status"`
				AdminNote     string `json:"admin_note"`
				Note          string `json:"note"`
				Reason        string `json:"reason"`
			}
			if err := json.Unmarshal(body, &req); err != nil {
				sendJSONError(w, http.StatusBadRequest, "Format JSON tidak valid.")
				return
			}

			note := req.AdminNote
			if note == "" {
				note = req.Note
			}
			if note == "" {
				note = req.Reason
			}

			ok, err := ctrl.ProcessPaymentResult(req.TransactionId, req.AdminId, req.Status, note)
			if err != nil {
				sendJSONError(w, mapPaymentErrorStatus(err), err.Error())
				return
			}
			normalized, _ := normalizePaymentStatus(req.Status)
			msg := "Status transaksi berhasil diubah oleh Admin."
			if normalized == "Berhasil" {
				msg = "Transaksi disetujui dan status Premium pengguna telah diaktifkan."
			} else if normalized == "Gagal" {
				msg = "Transaksi ditolak dan status diperbarui menjadi Gagal."
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{
				"success":    ok,
				"status":     normalized,
				"admin_note": strings.TrimSpace(note),
				"message":    msg,
			})
		} else {
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
		}
	}
}

func UserProfileHttpHandler(ctrl *UserController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		if r.Method == http.MethodGet {
			email := r.URL.Query().Get("email")
			if email == "" {
				email = r.URL.Query().Get("username")
			}
			idStr := r.URL.Query().Get("id")

			var (
				user *UserDTO
				err  error
			)

			if idStr != "" {
				id, _ := strconv.Atoi(idStr)
				user, err = ctrl.AmbilUserById(id)
			} else if email != "" {
				user, err = ctrl.SearchUser(email)
			} else {
				sendJSONError(w, http.StatusBadRequest, "Parameter email atau id wajib disertakan.")
				return
			}

			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}
			if user == nil {
				sendJSONError(w, http.StatusNotFound, "Pengguna tidak ditemukan.")
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": true, "data": user})
		} else if r.Method == http.MethodPut {
			body, _ := io.ReadAll(r.Body)
			defer r.Body.Close()
			var req struct {
				Id       int    `json:"id"`
				UserId   int    `json:"user_id"`
				Username string `json:"username"`
				Email    string `json:"email"`
				Password string `json:"password"`
			}
			if err := json.Unmarshal(body, &req); err != nil {
				sendJSONError(w, http.StatusBadRequest, "Format JSON tidak valid.")
				return
			}
			if req.Id <= 0 {
				req.Id = req.UserId
			}
			if !guardUserActive(w, req.Id) {
				return
			}
			ok, err := ctrl.PerbaruiProfil(req.Id, req.Username, req.Email, req.Password)
			if err != nil {
				sendJSONError(w, http.StatusBadRequest, err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": ok, "message": "Profil berhasil diperbarui."})
		} else {
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
		}
	}
}

func UserStatusHttpHandler(ctrl *UserController) http.HandlerFunc {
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
		idStr := r.URL.Query().Get("user_id")
		if idStr == "" {
			idStr = r.URL.Query().Get("id")
		}
		userId, _ := strconv.Atoi(idStr)
		if userId <= 0 {
			sendJSONError(w, http.StatusBadRequest, "Parameter user_id wajib diisi.")
			return
		}
		active, reason, err := ctrl.CekStatusAktifUser(userId)
		if err != nil {
			sendJSONError(w, http.StatusInternalServerError, err.Error())
			return
		}
		sendJSON(w, http.StatusOK, map[string]interface{}{
			"success":           true,
			"is_active":         active,
			"account_suspended": !active,
			"reason":            strings.TrimSpace(reason),
		})
	}
}

func AdminUsersHttpHandler(ctrl *UserController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		if r.Method == http.MethodGet {
			users, err := ctrl.RequestDaftar()
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": true, "total": len(users), "data": users})
		} else if r.Method == http.MethodPost {
			body, _ := io.ReadAll(r.Body)
			defer r.Body.Close()
			var req struct {
				Username  string `json:"username"`
				Email     string `json:"email"`
				Password  string `json:"password"`
				Role      string `json:"role"`
				IsPremium bool   `json:"is_premium"`
			}
			_ = json.Unmarshal(body, &req)
			ok, err := ctrl.TambahUser(req.Username, req.Email, req.Password, req.Role, req.IsPremium)
			if err != nil {
				sendJSONError(w, http.StatusBadRequest, err.Error())
				return
			}
			sendJSON(w, http.StatusCreated, map[string]interface{}{"success": ok, "message": "Pengguna berhasil ditambahkan oleh Admin."})
		} else if r.Method == http.MethodPut {
			body, _ := io.ReadAll(r.Body)
			defer r.Body.Close()
			var req struct {
				Id        int    `json:"id"`
				Username  string `json:"username"`
				Email     string `json:"email"`
				Role      string `json:"role"`
				IsPremium *bool  `json:"is_premium"`
				Password  string `json:"password"`
			}
			_ = json.Unmarshal(body, &req)
			ok, err := ctrl.SubmitData(req.Id, req.Username, req.Email, req.Role, req.IsPremium, req.Password)
			if err != nil {
				sendJSONError(w, http.StatusBadRequest, err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{"success": ok, "message": "Data pengguna berhasil diperbarui."})
		} else if r.Method == http.MethodDelete {
			sendJSONError(w, http.StatusMethodNotAllowed, "Penghapusan akun permanen tidak tersedia. Gunakan fitur nonaktifkan (suspend) akun.")
		} else {
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
		}
	}
}

func AdminUsersStatusHttpHandler(ctrl *UserController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		if r.Method != http.MethodPost {
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
			return
		}

		var req struct {
			Id            int    `json:"id"`
			Ids           []int  `json:"ids"`
			AdminId       int    `json:"admin_id"`
			IsActive      *bool  `json:"is_active"`
			Reason        string `json:"reason"`
			SuspendComics bool   `json:"suspend_comics"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
			sendJSONError(w, http.StatusBadRequest, "Format JSON tidak valid.")
			return
		}
		if req.IsActive == nil {
			sendJSONError(w, http.StatusBadRequest, "Status aktif (is_active) wajib diisi.")
			return
		}

		targets := make([]int, 0, len(req.Ids)+1)
		if req.Id > 0 {
			targets = append(targets, req.Id)
		}
		for _, id := range req.Ids {
			if id > 0 {
				targets = append(targets, id)
			}
		}
		if len(targets) == 0 {
			sendJSONError(w, http.StatusBadRequest, "ID pengguna wajib diisi.")
			return
		}

		updated := 0
		skipped := 0
		totalComics := 0
		for _, tid := range targets {
			ok, comicsCount, err := ctrl.UbahStatusAktifUser(tid, req.AdminId, *req.IsActive, req.Reason, req.SuspendComics)
			if err != nil {
				if errors.Is(err, ErrSelfSuspend) {
					if len(targets) == 1 {
						sendJSONError(w, http.StatusBadRequest, err.Error())
						return
					}
					skipped++
					continue
				}
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}
			if ok {
				updated++
				totalComics += comicsCount
			} else {
				skipped++
			}
		}

		if len(targets) == 1 && updated == 0 {
			sendJSONError(w, http.StatusNotFound, "Pengguna tidak ditemukan.")
			return
		}

		msg := "Akun pengguna berhasil dinonaktifkan (suspended)."
		if *req.IsActive {
			msg = "Akun pengguna berhasil diaktifkan kembali."
		} else if totalComics > 0 {
			msg = fmt.Sprintf("%d akun dinonaktifkan (%d komik kreator ikut dinonaktifkan).", updated, totalComics)
		} else if len(targets) > 1 {
			msg = fmt.Sprintf("%d akun dinonaktifkan.", updated)
		}

		sendJSON(w, http.StatusOK, map[string]interface{}{
			"success":         true,
			"message":         msg,
			"updated":         updated,
			"skipped":         skipped,
			"affected_comics": totalComics,
		})
	}
}

func ProfileAvatarHttpHandler(ctrl *ProfilController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		const defaultAvatarPath = "/assets/coverComic/default-avatar.png"
		parseUserID := func() int {
			id, _ := strconv.Atoi(r.URL.Query().Get("user_id"))
			return id
		}

		switch r.Method {
		case http.MethodGet:
			userID := parseUserID()
			if userID <= 0 {
				sendJSONError(w, http.StatusBadRequest, "Parameter user_id wajib diisi.")
				return
			}

			profile, err := ctrl.AmbilFotoProfil(userID)
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}
			if profile == nil || strings.TrimSpace(profile.PathFile) == "" {
				sendJSON(w, http.StatusOK, map[string]interface{}{
					"success": true, "user_id": userID,
					"path_file": defaultAvatarPath, "is_custom": false,
				})
				return
			}

			sendJSON(w, http.StatusOK, map[string]interface{}{
				"success":   true,
				"user_id":   userID,
				"path_file": profile.PathFile,
				"is_custom": true,
			})

		case http.MethodPost:
			r.Body = http.MaxBytesReader(w, r.Body, (1<<20)+(64<<10))
			if err := r.ParseMultipartForm(1 << 20); err != nil {
				sendJSONError(w, http.StatusBadRequest, "Data foto tidak valid atau melebihi batas ukuran 1 MB.")
				return
			}
			if r.MultipartForm != nil {
				defer r.MultipartForm.RemoveAll()
			}

			userID, _ := strconv.Atoi(r.FormValue("user_id"))
			if userID <= 0 {
				sendJSONError(w, http.StatusBadRequest, "Parameter user_id wajib diisi.")
				return
			}

			file, fileHeaderInfo, err := r.FormFile("photo")
			if err != nil {
				sendJSONError(w, http.StatusBadRequest, "Pilih foto profil terlebih dahulu.")
				return
			}
			defer file.Close()

			if fileHeaderInfo.Size <= 0 || fileHeaderInfo.Size > 1<<20 {
				sendJSONError(w, http.StatusBadRequest, "Ukuran foto maksimal 1 MB.")
				return
			}

			ext := strings.ToLower(filepath.Ext(fileHeaderInfo.Filename))
			mimeType := ""
			switch ext {
			case ".jpg", ".jpeg":
				mimeType = "image/jpeg"
			case ".png":
				mimeType = "image/png"
			case ".webp":
				mimeType = "image/webp"
			default:
				sendJSONError(w, http.StatusBadRequest, "Format foto harus JPG, PNG, atau WEBP.")
				return
			}
			if !validImageFile(file, ext) {
				sendJSONError(w, http.StatusBadRequest, "Isi file tidak sesuai dengan format gambar.")
				return
			}

			photoData, err := io.ReadAll(io.LimitReader(file, (1<<20)+1))
			if err != nil || len(photoData) == 0 || len(photoData) > 1<<20 {
				sendJSONError(w, http.StatusBadRequest, "Foto profil gagal dibaca atau melebihi batas 1 MB.")
				return
			}

			webPath, err := ctrl.SimpanFotoProfil(userID, photoData, mimeType)
			if err != nil || strings.TrimSpace(webPath) == "" {
				if err != nil {
					sendJSONError(w, http.StatusInternalServerError, err.Error())
				} else {
					sendJSONError(w, http.StatusInternalServerError, "Foto profil gagal disimpan ke database.")
				}
				return
			}

			sendJSON(w, http.StatusOK, map[string]interface{}{
				"success":   true,
				"message":   "Foto profil berhasil disimpan ke database.",
				"user_id":   userID,
				"path_file": webPath,
				"is_custom": true,
			})

		case http.MethodDelete:
			userID := parseUserID()
			if userID <= 0 {
				var req struct {
					UserID int `json:"user_id"`
				}
				if err := json.NewDecoder(r.Body).Decode(&req); err == nil {
					userID = req.UserID
				}
			}
			if userID <= 0 {
				sendJSONError(w, http.StatusBadRequest, "Parameter user_id wajib diisi.")
				return
			}

			_, err := ctrl.HapusFotoProfil(userID)
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}

			sendJSON(w, http.StatusOK, map[string]interface{}{
				"success":   true,
				"message":   "Foto profil berhasil dihapus dan dikembalikan ke default.",
				"path_file": defaultAvatarPath,
				"is_custom": false,
			})

		default:
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
		}
	}
}

func ComicViewsHttpHandler(ctrl *ComicViewsController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		if r.Method == http.MethodGet {
			comicIdStr := r.URL.Query().Get("comic_id")
			comicId, _ := strconv.Atoi(comicIdStr)
			if comicId <= 0 {
				sendJSONError(w, http.StatusBadRequest, "Parameter comic_id wajib diisi.")
				return
			}

			views, err := ctrl.AmbilTotalViewKomik(comicId)
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}

			sendJSON(w, http.StatusOK, map[string]interface{}{
				"success":  true,
				"comic_id": comicId,
				"views":    views,
			})
		} else if r.Method == http.MethodPost {
			body, _ := io.ReadAll(r.Body)
			defer r.Body.Close()

			var req struct {
				ComicId int  `json:"comic_id"`
				UserId  *int `json:"user_id,omitempty"`
			}
			if err := json.Unmarshal(body, &req); err != nil {
				sendJSONError(w, http.StatusBadRequest, "Format JSON tidak valid.")
				return
			}

			if req.ComicId <= 0 {
				sendJSONError(w, http.StatusBadRequest, "Parameter comic_id wajib diisi.")
				return
			}

			ok, err := ctrl.CatatViewKomik(req.ComicId, req.UserId)
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}

			sendJSON(w, http.StatusCreated, map[string]interface{}{
				"success":  ok,
				"message":  "View komik berhasil dicatat.",
				"comic_id": req.ComicId,
			})
		} else {
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
		}
	}
}

func PengajuanKreatorHttpHandler(ctrl *PengajuanKreatorController) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		setCORSHeaders(w)
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		switch r.Method {
		case http.MethodGet:
			userIDStr := r.URL.Query().Get("user_id")
			if userIDStr != "" {
				userID, _ := strconv.Atoi(userIDStr)
				if userID <= 0 {
					sendJSONError(w, http.StatusBadRequest, "Parameter user_id tidak valid.")
					return
				}
				item, err := ctrl.AmbilPengajuanByUser(userID)
				if err != nil {
					sendJSONError(w, http.StatusInternalServerError, err.Error())
					return
				}
				sendJSON(w, http.StatusOK, map[string]interface{}{
					"success": true,
					"data":    item,
				})
				return
			}

			statusFilter := r.URL.Query().Get("status")
			list, err := ctrl.AmbilSemuaPengajuan(statusFilter)
			if err != nil {
				sendJSONError(w, http.StatusInternalServerError, err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{
				"success": true,
				"data":    list,
			})

		case http.MethodPost:
			body, _ := io.ReadAll(r.Body)
			defer r.Body.Close()

			var req struct {
				UserID     int    `json:"user_id"`
				Reason     string `json:"reason"`
				Alasan     string `json:"alasan"`
				Experience string `json:"experience"`
				Pengalaman string `json:"pengalaman"`
			}
			if err := json.Unmarshal(body, &req); err != nil {
				sendJSONError(w, http.StatusBadRequest, "Format JSON tidak valid.")
				return
			}

			alasan := req.Reason
			if strings.TrimSpace(alasan) == "" {
				alasan = req.Alasan
			}
			pengalaman := req.Experience
			if strings.TrimSpace(pengalaman) == "" {
				pengalaman = req.Pengalaman
			}

			created, err := ctrl.KirimPengajuan(req.UserID, alasan, pengalaman)
			if err != nil {
				sendJSONError(w, http.StatusBadRequest, err.Error())
				return
			}
			sendJSON(w, http.StatusCreated, map[string]interface{}{
				"success": true,
				"message": "Pengajuan kreator berhasil dikirim.",
				"data":    created,
			})

		case http.MethodPut:
			body, _ := io.ReadAll(r.Body)
			defer r.Body.Close()

			var req struct {
				ID          int    `json:"id"`
				IdPengajuan int    `json:"id_pengajuan"`
				Status      string `json:"status"`
			}
			if err := json.Unmarshal(body, &req); err != nil {
				sendJSONError(w, http.StatusBadRequest, "Format JSON tidak valid.")
				return
			}
			id := req.ID
			if id <= 0 {
				id = req.IdPengajuan
			}
			if id <= 0 {
				id, _ = strconv.Atoi(r.URL.Query().Get("id"))
			}

			ok, err := ctrl.ProsesPengajuan(id, req.Status)
			if err != nil {
				sendJSONError(w, http.StatusBadRequest, err.Error())
				return
			}
			sendJSON(w, http.StatusOK, map[string]interface{}{
				"success": ok,
				"message": "Status pengajuan kreator berhasil diperbarui.",
			})

		default:
			sendJSONError(w, http.StatusMethodNotAllowed, "Method tidak diizinkan.")
		}
	}
}

func UpgradeKreatorHttpHandler(ctrl *PengajuanKreatorController) http.HandlerFunc {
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

		list, err := ctrl.AmbilRiwayatUpgradeKreator()
		if err != nil {
			sendJSONError(w, http.StatusInternalServerError, err.Error())
			return
		}
		sendJSON(w, http.StatusOK, map[string]interface{}{
			"success": true,
			"data":    list,
		})
	}
}
