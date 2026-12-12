package main

import (
	"bytes"
	"log"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestRequestLoggerMiddlewareLogsHTTPStatusAndDuration(t *testing.T) {
	oldEnabled := LogEnabled
	oldOutput := log.Writer()
	oldFlags := log.Flags()
	t.Cleanup(func() {
		LogEnabled = oldEnabled
		log.SetOutput(oldOutput)
		log.SetFlags(oldFlags)
	})

	LogEnabled = true
	var output bytes.Buffer
	log.SetOutput(&output)
	log.SetFlags(0)

	handler := RequestLoggerMiddleware(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusCreated)
		_, _ = w.Write([]byte(`{"success":true}`))
	}))
	request := httptest.NewRequest(http.MethodPost, "/api/comics", nil)
	response := httptest.NewRecorder()
	handler.ServeHTTP(response, request)

	if response.Code != http.StatusCreated {
		t.Fatalf("expected status %d, got %d", http.StatusCreated, response.Code)
	}
	for _, expected := range []string{"POST /api/comics", "STATUS: 201 Created", "DURATION:", "RESULT: SUCCESS"} {
		if !strings.Contains(output.String(), expected) {
			t.Errorf("expected log to contain %q; got %q", expected, output.String())
		}
	}
}

func TestLogStatusKeepsDetailedStatusCategories(t *testing.T) {
	oldEnabled := LogEnabled
	oldOutput := log.Writer()
	oldFlags := log.Flags()
	t.Cleanup(func() {
		LogEnabled = oldEnabled
		log.SetOutput(oldOutput)
		log.SetFlags(oldFlags)
	})

	LogEnabled = true
	var output bytes.Buffer
	log.SetOutput(&output)
	log.SetFlags(0)

	for _, status := range []string{"SUCCESS", "FAILED", "ERROR", "NOT_FOUND", "NO_OP"} {
		LogStatus("TestController", "TestAction", status, "test detail")
		if !strings.Contains(output.String(), "STATUS: "+status) {
			t.Errorf("status %s was not preserved in log: %s", status, output.String())
		}
	}
}
