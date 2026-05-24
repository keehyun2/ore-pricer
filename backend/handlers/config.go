package handlers

import (
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"strings"

	"ore-web-app/models"
)

type ConfigHandler struct {
	state *models.AppState
}

func NewConfigHandler(state *models.AppState) *ConfigHandler {
	return &ConfigHandler{state: state}
}

func (h *ConfigHandler) GetConfig(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	config := map[string]interface{}{
		"orePath":           h.state.Config.OREPath,
		"currentExample":    h.state.Config.CurrentExample,
		"workDir":           h.state.Config.WorkDir,
		"availableExamples": h.state.Config.GetAvailableExamples(),
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(config)
}

func (h *ConfigHandler) ListExamples(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	examples := h.state.Config.GetAvailableExamples()
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"examples": examples,
	})
}

func (h *ConfigHandler) SwitchExample(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	exampleName := strings.TrimPrefix(r.URL.Path, "/api/examples/")
	exampleName = strings.SplitN(exampleName, "/", 2)[0]

	if exampleName == "" {
		log.Printf("Example name required in path")
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(map[string]string{
			"error": "Example name required",
			"usage": "POST /api/examples/{exampleName}",
		})
		return
	}

	log.Printf("Switching example from '%s' to '%s'", h.state.Config.CurrentExample, exampleName)

	if _, ok := h.state.Config.GetExampleConfig(exampleName); !ok {
		log.Printf("Unknown example requested: %s", exampleName)
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(map[string]string{
			"error": fmt.Sprintf("Unknown example: %s", exampleName),
			"available": fmt.Sprintf("%v", h.state.Config.GetAvailableExamples()),
		})
		return
	}

	if err := h.state.Config.SwitchExample(exampleName); err != nil {
		log.Printf("Error switching example: %v", err)
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusInternalServerError)
		json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
		return
	}

	log.Printf("Successfully switched to example '%s'", h.state.Config.CurrentExample)
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"status":         "ok",
		"currentExample": h.state.Config.CurrentExample,
		"message":        fmt.Sprintf("Switched to %s example", h.state.Config.CurrentExample),
	})
}
