package main

import (
	"fmt"
	"log"
	"net/http"
	"strings"

	"ore-web-app/config"
	"ore-web-app/handlers"
	"ore-web-app/middleware"
	"ore-web-app/models"
	"ore-web-app/services"
)

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("Failed to load config: %v", err)
	}

	state := models.NewAppState()
	state.Config = cfg

	examples := make(map[string]services.ExampleInfo)
	for name, ex := range cfg.Examples {
		examples[name] = services.ExampleInfo{
			Dir:     ex.Dir,
			OREFile: ex.OREFile,
		}
	}
	if err := services.InitAllWorkingDirectories(examples, cfg); err != nil {
		log.Fatalf("Failed to initialize working directories: %v", err)
	}

	inputHandler := handlers.NewInputHandler(state)
	runHandler := handlers.NewRunHandler(state)
	configHandler := handlers.NewConfigHandler(state)
	fredHandler := handlers.NewFREDHandler(state)
	v2Handler := handlers.NewV2Handler(state)

	mux := http.NewServeMux()

	// Handle /api/examples (no trailing slash) for list examples
	mux.HandleFunc("/api/examples", func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodGet {
			configHandler.ListExamples(w, r)
			return
		}
		http.NotFound(w, r)
	})

	// Handle /api/examples/ (with trailing slash) for subpaths
	mux.HandleFunc("/api/examples/", func(w http.ResponseWriter, r *http.Request) {
		path := r.URL.Path

		if r.Method == http.MethodGet && path == "/api/examples/" {
			configHandler.ListExamples(w, r)
			return
		}

		if r.Method == http.MethodPost {
			suffix := strings.TrimPrefix(path, "/api/examples/")
			if !strings.Contains(suffix, "/") {
				configHandler.SwitchExample(w, r)
				return
			}
		}

		if strings.Contains(path, "/input/files") {
			inputHandler.ListFiles(w, r)
			return
		}

		if strings.Contains(path, "/input/") {
			inputHandler.HandleFile(w, r)
			return
		}

		if strings.Contains(path, "/reset") {
			inputHandler.ResetFiles(w, r)
			return
		}

		if strings.Contains(path, "/run") {
			runHandler.Run(w, r)
			return
		}

		if strings.Contains(path, "/results") {
			runHandler.GetResults(w, r)
			return
		}

		if strings.Contains(path, "/output/") {
			runHandler.GetOutputFile(w, r)
			return
		}

		if strings.Contains(path, "/fred/update") {
			fredHandler.UpdateMarket(w, r)
			return
		}

		http.NotFound(w, r)
	})

	mux.HandleFunc("/api/config", configHandler.GetConfig)
	mux.HandleFunc("/api/fred/rates", fredHandler.GetRates)
	mux.HandleFunc("/api/v2/health", v2Handler.Health)
	mux.HandleFunc("/api/v2/valuate", v2Handler.Valuate)

	handler := middleware.CORS(mux)

	addr := ":" + cfg.ServerPort
	fmt.Printf("Server starting on %s\n", addr)
	fmt.Printf("ORE Path: %s\n", cfg.OREPath)
	fmt.Printf("Current Example: %s (%s)\n", cfg.CurrentExample, cfg.GetCurrentExampleDir())
	fmt.Printf("Work Dir: %s\n", cfg.WorkDir)
	log.Fatal(http.ListenAndServe(addr, handler))
}
