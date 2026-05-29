package handlers

import (
	"encoding/json"
	"net/http"
	"strings"

	"ore-web-app/models"
	"ore-web-app/services"
)

type RunHandler struct {
	state *models.AppState
}

func NewRunHandler(state *models.AppState) *RunHandler {
	return &RunHandler{state: state}
}

func (h *RunHandler) extractExampleFromPath(path string) string {
	parts := strings.Split(strings.TrimPrefix(path, "/api/examples/"), "/")
	if len(parts) > 0 {
		return parts[0]
	}
	return ""
}

func (h *RunHandler) Run(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	exampleName := h.extractExampleFromPath(r.URL.Path)
	if exampleName == "" {
		http.Error(w, "Example name required", http.StatusBadRequest)
		return
	}

	if _, ok := h.state.Config.GetExampleConfig(exampleName); !ok {
		http.Error(w, "Unknown example: "+exampleName, http.StatusBadRequest)
		return
	}

	prevExample := h.state.Config.CurrentExample
	h.state.Config.CurrentExample = exampleName

	result := services.RunORE(h.state.Config)

	h.state.Config.CurrentExample = prevExample

	h.state.RunResults[exampleName] = result

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(result)
}

func (h *RunHandler) GetResults(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	exampleName := h.extractExampleFromPath(r.URL.Path)
	if exampleName == "" {
		http.Error(w, "Example name required", http.StatusBadRequest)
		return
	}

	result, ok := h.state.RunResults[exampleName]
	if !ok || result == nil {
		http.Error(w, "No results available for example: "+exampleName, http.StatusNotFound)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(result)
}

func (h *RunHandler) extractFilenameFromPath(path string) string {
	parts := strings.Split(path, "/")
	if len(parts) > 0 {
		return parts[len(parts)-1]
	}
	return ""
}

func (h *RunHandler) GetOutputFile(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	exampleName := h.extractExampleFromPath(r.URL.Path)
	if exampleName == "" {
		http.Error(w, "Example name required", http.StatusBadRequest)
		return
	}

	filename := h.extractFilenameFromPath(r.URL.Path)
	if filename == "" {
		http.Error(w, "Filename required", http.StatusBadRequest)
		return
	}

	workDir := h.state.Config.GetWorkDir()
	outputFilePath := services.GetOutputFilePath(workDir, exampleName, filename)

	content, err := services.ReadFile(outputFilePath)
	if err != nil {
		http.Error(w, "File not found: "+filename, http.StatusNotFound)
		return
	}

	w.Header().Set("Content-Type", "text/plain")
	w.Write([]byte(content))
}
