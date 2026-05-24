package handlers

import (
	"encoding/json"
	"net/http"

	"ore-web-app/models"
	"ore-web-app/services"
)

type FREDHandler struct {
	state *models.AppState
}

func NewFREDHandler(state *models.AppState) *FREDHandler {
	return &FREDHandler{state: state}
}

func (h *FREDHandler) GetRates(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	if h.state.Config.FREDAPIKey == "" {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusServiceUnavailable)
		json.NewEncoder(w).Encode(map[string]string{
			"error":        "FRED_API_KEY not configured. Please add FRED_API_KEY to your .env file.",
			"instructions": "Get your API key from https://fred.stlouisfed.org/docs/api/api_key.html",
		})
		return
	}

	seriesIDs := r.URL.Query()["series"]
	if len(seriesIDs) == 0 {
		seriesIDs = []string{"DGS10", "DGS2", "DGS3MO", "FEDFUNDS"}
	}

	rates, err := services.FetchFREDRates(seriesIDs, h.state.Config.FREDAPIKey)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusInternalServerError)
		json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(rates)
}

func (h *FREDHandler) UpdateMarket(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	if h.state.Config.FREDAPIKey == "" {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusServiceUnavailable)
		json.NewEncoder(w).Encode(map[string]string{
			"error":        "FRED_API_KEY not configured",
			"instructions": "Add FRED_API_KEY to your .env file",
		})
		return
	}

	var req models.FREDUpdateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	rates, asofDate, marketContent, curveConfigContent, err := services.UpdateMarketFromFRED(req.SeriesIDs, h.state.Config)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusInternalServerError)
		json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"status":             "ok",
		"message":            "market.txt and curveconfig.xml updated with FRED data",
		"rates":              rates,
		"asofDate":           asofDate,
		"marketContent":      marketContent,
		"curveConfigContent": curveConfigContent,
	})
}
