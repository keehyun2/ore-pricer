package handlers

import (
	"encoding/json"
	"net/http"

	"ore-web-app/models"
	"ore-web-app/services"
)

type RunHandler struct {
	state *models.AppState
}

func NewRunHandler(state *models.AppState) *RunHandler {
	return &RunHandler{state: state}
}

func (h *RunHandler) Run(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	result := services.RunORE(h.state.Config)
	h.state.LastRunResult = result

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(result)
}

func (h *RunHandler) GetResults(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	if h.state.LastRunResult == nil {
		http.Error(w, "No results available", http.StatusNotFound)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(h.state.LastRunResult)
}
