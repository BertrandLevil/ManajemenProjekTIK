package main

import (
	"bytes"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestValidateRoyaltyConfig(t *testing.T) {
	today := time.Date(2030, time.January, 10, 12, 0, 0, 0, time.UTC)
	tests := []struct {
		name          string
		rpm           int64
		bookmarkBonus int64
		sharePct      int
		effectiveFrom string
		wantErr       bool
	}{
		{name: "valid", rpm: 12000, bookmarkBonus: 250, sharePct: 70, effectiveFrom: "2030-01-10"},
		{name: "zero incentives allowed", rpm: 0, bookmarkBonus: 0, sharePct: 1, effectiveFrom: "2030-01-11"},
		{name: "negative rpm", rpm: -1, bookmarkBonus: 250, sharePct: 70, effectiveFrom: "2030-01-10", wantErr: true},
		{name: "amount too high", rpm: maxRoyaltyAmount + 1, bookmarkBonus: 0, sharePct: 70, effectiveFrom: "2030-01-10", wantErr: true},
		{name: "share below minimum", rpm: 12000, bookmarkBonus: 250, sharePct: 0, effectiveFrom: "2030-01-10", wantErr: true},
		{name: "share above maximum", rpm: 12000, bookmarkBonus: 250, sharePct: 101, effectiveFrom: "2030-01-10", wantErr: true},
		{name: "invalid date", rpm: 12000, bookmarkBonus: 250, sharePct: 70, effectiveFrom: "2030-1-10", wantErr: true},
		{name: "past date", rpm: 12000, bookmarkBonus: 250, sharePct: 70, effectiveFrom: "2030-01-09", wantErr: true},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			_, err := validateRoyaltyConfig(tt.rpm, tt.bookmarkBonus, tt.sharePct, tt.effectiveFrom, today)
			if (err != nil) != tt.wantErr {
				t.Fatalf("validateRoyaltyConfig() error = %v, wantErr %v", err, tt.wantErr)
			}
		})
	}
}

func TestRoyaltyConfigHttpHandlerRejectsInvalidDate(t *testing.T) {
	handler := RoyaltyConfigHttpHandler(NewRoyaltyConfigController())
	req := httptest.NewRequest(http.MethodGet, "/api/royalty/config?date=not-a-date", nil)
	rec := httptest.NewRecorder()

	handler.ServeHTTP(rec, req)

	if rec.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want %d", rec.Code, http.StatusBadRequest)
	}
}

func TestAdminRoyaltyConfigHttpHandlerRejectsInvalidConfig(t *testing.T) {
	today := time.Now().Format("2006-01-02")
	body := []byte(`{"admin_id":1,"rpm":-1,"bookmark_bonus":250,"share_pct":70,"effective_from":"` + today + `"}`)
	handler := AdminRoyaltyConfigHttpHandler(NewRoyaltyConfigController())
	req := httptest.NewRequest(http.MethodPut, "/api/admin/royalty-config", bytes.NewReader(body))
	rec := httptest.NewRecorder()

	handler.ServeHTTP(rec, req)

	if rec.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want %d; body = %s", rec.Code, http.StatusBadRequest, rec.Body.String())
	}
}

func TestAdminRoyaltyConfigHttpHandlerRequiresAdminID(t *testing.T) {
	today := time.Now().Format("2006-01-02")
	body := []byte(`{"rpm":12000,"bookmark_bonus":250,"share_pct":70,"effective_from":"` + today + `"}`)
	handler := AdminRoyaltyConfigHttpHandler(NewRoyaltyConfigController())
	req := httptest.NewRequest(http.MethodPut, "/api/admin/royalty-config", bytes.NewReader(body))
	rec := httptest.NewRecorder()

	handler.ServeHTTP(rec, req)

	if rec.Code != http.StatusForbidden {
		t.Fatalf("status = %d, want %d; body = %s", rec.Code, http.StatusForbidden, rec.Body.String())
	}
}
