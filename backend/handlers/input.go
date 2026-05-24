package handlers

import (
	"encoding/json"
	"log"
	"net/http"
	"path/filepath"
	"strings"

	"ore-web-app/models"
	"ore-web-app/services"
)

type InputHandler struct {
	state *models.AppState
}

func NewInputHandler(state *models.AppState) *InputHandler {
	return &InputHandler{state: state}
}

func (h *InputHandler) extractExampleFromPath(path string) string {
	parts := strings.Split(strings.TrimPrefix(path, "/api/examples/"), "/")
	if len(parts) > 0 {
		return parts[0]
	}
	return ""
}

func (h *InputHandler) getExampleWorkDir(exampleName string) string {
	return filepath.Join(h.state.Config.WorkDir, exampleName)
}

func (h *InputHandler) ListFiles(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	exampleName := h.extractExampleFromPath(r.URL.Path)
	if exampleName == "" {
		http.Error(w, "Example name required", http.StatusBadRequest)
		return
	}

	workInputDir := filepath.Join(h.getExampleWorkDir(exampleName), h.state.Config.InputDir)

	files, err := services.ListFiles(workInputDir)
	if err != nil {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusInternalServerError)
		json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(files)
}

func (h *InputHandler) HandleFile(w http.ResponseWriter, r *http.Request) {
	exampleName := h.extractExampleFromPath(r.URL.Path)
	if exampleName == "" {
		http.Error(w, "Example name required", http.StatusBadRequest)
		return
	}

	pathSuffix := strings.TrimPrefix(r.URL.Path, "/api/examples/"+exampleName+"/input/")
	filename := strings.TrimSuffix(pathSuffix, "/")

	if filename == "" {
		http.Error(w, "Filename required", http.StatusBadRequest)
		return
	}

	filePath := filepath.Join(h.getExampleWorkDir(exampleName), h.state.Config.InputDir, filename)

	switch r.Method {
	case http.MethodGet:
		content, err := services.ReadFile(filePath)
		if err != nil {
			log.Printf("Error reading file '%s': %v (filePath: %s)", filename, err, filePath)
			http.Error(w, err.Error(), http.StatusNotFound)
			return
		}

		log.Printf("Serving file: %s for example: %s", filename, exampleName)
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(models.FileContent{
			Filename: filename,
			Content:  content,
		})

	case http.MethodPost:
		var fc models.FileContent
		if err := json.NewDecoder(r.Body).Decode(&fc); err != nil {
			log.Printf("Error decoding request for '%s': %v", filename, err)
			http.Error(w, err.Error(), http.StatusBadRequest)
			return
		}

		if err := services.WriteFile(filePath, fc.Content); err != nil {
			log.Printf("Error writing file '%s': %v", filename, err)
			http.Error(w, err.Error(), http.StatusInternalServerError)
			return
		}

		log.Printf("Updated file: %s for example: %s", filename, exampleName)
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]string{"status": "ok"})

	default:
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
	}
}

func (h *InputHandler) ResetFiles(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodPost {
		http.Error(w, "Method not allowed", http.StatusMethodNotAllowed)
		return
	}

	exampleName := h.extractExampleFromPath(r.URL.Path)
	if exampleName == "" {
		http.Error(w, "Example name required", http.StatusBadRequest)
		return
	}

	log.Printf("Resetting input files for example '%s'", exampleName)
	ex, ok := h.state.Config.GetExampleConfig(exampleName)
	if !ok {
		log.Printf("Unknown example: %s", exampleName)
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusBadRequest)
		json.NewEncoder(w).Encode(map[string]string{"error": "unknown example"})
		return
	}

	if err := services.InitWorkingDirForExample(exampleName, ex.Dir, ex.OREFile, h.state.Config); err != nil {
		log.Printf("Error resetting input files: %v", err)
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusInternalServerError)
		json.NewEncoder(w).Encode(map[string]string{"error": err.Error()})
		return
	}

	delete(h.state.RunResults, exampleName)

	log.Printf("Input files reset successfully for example '%s'", exampleName)
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]string{"status": "ok", "message": "Input files reset to original"})
}
