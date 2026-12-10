package handlers

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"

	"ore-web-app/models"
)

func newTestV2Handler() *V2Handler {
	state := models.NewAppState()
	state.Config = &models.Config{
		OREPath: "/home/ore/build/App/ore",
	}
	return NewV2Handler(state)
}

func TestV2HealthEndpoint(t *testing.T) {
	h := newTestV2Handler()

	req := httptest.NewRequest(http.MethodGet, "/api/v2/health", nil)
	rec := httptest.NewRecorder()
	h.Health(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("expected status 200, got %d", rec.Code)
	}

	var body models.V2HealthResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("failed to decode response: %v", err)
	}
	if body.Status != "ok" || body.Version != "2.0.0" || body.Mode != "binary" {
		t.Fatalf("unexpected health response: %+v", body)
	}
}

func TestV2ValuateValidation(t *testing.T) {
	h := newTestV2Handler()

	// Method not allowed
	reqMethod := httptest.NewRequest(http.MethodGet, "/api/v2/valuate", nil)
	recMethod := httptest.NewRecorder()
	h.Valuate(recMethod, reqMethod)
	if recMethod.Code != http.StatusMethodNotAllowed {
		t.Fatalf("expected 405 for GET, got %d", recMethod.Code)
	}

	// Empty files
	reqEmpty := httptest.NewRequest(http.MethodPost, "/api/v2/valuate", bytes.NewBufferString(`{"files":{}}`))
	recEmpty := httptest.NewRecorder()
	h.Valuate(recEmpty, reqEmpty)
	if recEmpty.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for empty files, got %d", recEmpty.Code)
	}

	// Path traversal filename
	payload := `{"files":{"ore.xml":"<ORE/>","../secret.xml":"bad"}}`
	reqTraversal := httptest.NewRequest(http.MethodPost, "/api/v2/valuate", bytes.NewBufferString(payload))
	recTraversal := httptest.NewRecorder()
	h.Valuate(recTraversal, reqTraversal)
	if recTraversal.Code != http.StatusBadRequest {
		t.Fatalf("expected 400 for path traversal filename, got %d", recTraversal.Code)
	}
}
