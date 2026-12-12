package main

import (
	"fmt"
	"log"
	"net/http"
	"strings"
	"time"
)

// LogEnabled mengatur apakah LogStatus aktif mencetak ke output console.
// Dapat dinonaktifkan saat menjalankan test suite agar output bersih.
var LogEnabled = true

// LogStatus mencatat status operasi controller secara terstandarisasi.
// Status yang didukung: SUCCESS, FAILED, ERROR, NOT_FOUND, dan NO_OP.
// Format: [LOG STATUS][Controller.Aksi] STATUS: <status> | <keterangan>
func LogStatus(controller, action, status, format string, args ...interface{}) {
	if !LogEnabled {
		return
	}

	statusUpper := strings.ToUpper(strings.TrimSpace(status))
	switch statusUpper {
	case "SUCCESS", "FAILED", "ERROR", "NOT_FOUND", "NO_OP":
	default:
		statusUpper = "ERROR"
	}

	detail := fmt.Sprintf(format, args...)
	log.Printf("[LOG STATUS][%s.%s] STATUS: %s | %s", controller, action, statusUpper, detail)
}

// statusResponseWriter menyimpan status HTTP yang benar-benar dikirim handler.
type statusResponseWriter struct {
	http.ResponseWriter
	status      int
	wroteHeader bool
}

func (w *statusResponseWriter) WriteHeader(statusCode int) {
	if w.wroteHeader {
		return
	}
	w.status = statusCode
	w.wroteHeader = true
	w.ResponseWriter.WriteHeader(statusCode)
}

func (w *statusResponseWriter) Write(data []byte) (int, error) {
	if !w.wroteHeader {
		w.WriteHeader(http.StatusOK)
	}
	return w.ResponseWriter.Write(data)
}

// Unwrap menjaga kompatibilitas dengan handler HTTP yang menggunakan ResponseController.
func (w *statusResponseWriter) Unwrap() http.ResponseWriter { return w.ResponseWriter }

// RequestLoggerMiddleware mencatat method, path, status HTTP, dan durasi setiap request.
// Log ini melengkapi LogStatus pada controller: middleware mencatat hasil request,
// sedangkan controller mencatat hasil operasi bisnis/database.
func RequestLoggerMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		started := time.Now()
		wrapped := &statusResponseWriter{ResponseWriter: w, status: http.StatusOK}
		next.ServeHTTP(wrapped, r)

		status := wrapped.status
		result := "SUCCESS"
		switch {
		case status == http.StatusNotFound:
			result = "NOT_FOUND"
		case status >= http.StatusInternalServerError:
			result = "ERROR"
		case status >= http.StatusBadRequest:
			result = "FAILED"
		case status == http.StatusNoContent:
			result = "NO_OP"
		}
		if LogEnabled {
			log.Printf("[HTTP REQUEST] %s %s | STATUS: %d %s | DURATION: %s | RESULT: %s",
				r.Method, r.URL.Path, status, http.StatusText(status), time.Since(started).Round(time.Millisecond), result)
		}
	})
}
