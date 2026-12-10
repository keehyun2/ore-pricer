package handlers

import (
	"encoding/json"
	"log"
	"net/http"

	"ore-web-app/models"
	"ore-web-app/services"
)

const maxV2RequestBytes = 10 << 20 // 10 MB

type V2Handler struct {
	state *models.AppState
}

func NewV2Handler(state *models.AppState) *V2Handler {
	return &V2Handler{state: state}
}

func (h *V2Handler) Health(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	mode := "binary"
	if h.state.Config.DockerImage != "" {
		mode = "docker"
	}

	resp := models.V2HealthResponse{
		Status:  "ok",
		Version: "2.0.0",
		Mode:    mode,
		OREPath: h.state.Config.OREPath,
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(resp)
}

func (h *V2Handler) Valuate(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, maxV2RequestBytes)
	var req models.V2ValuateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid JSON request: "+err.Error(), http.StatusBadRequest)
		return
	}

	if _, err := services.ValidateV2Files(req.Files, req.OREFile); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	log.Printf("V2 Valuate: executing stateless ORE run (%d input files)", len(req.Files))
	resp := services.RunOREStateless(r.Context(), h.state.Config, req.Files, req.OREFile)
	if resp.Success {
		log.Printf("V2 Valuate: completed in %dms", resp.DurationMs)
	} else {
		log.Printf("V2 Valuate: failed in %dms: %s", resp.DurationMs, resp.Error)
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(resp)
}
