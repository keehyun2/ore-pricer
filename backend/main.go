package main

import (
	"fmt"
	"log"
	"net/http"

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

	mux := http.NewServeMux()

	mux.HandleFunc("/api/input/files", inputHandler.ListFiles)
	mux.HandleFunc("/api/input/", inputHandler.HandleFile)
	mux.HandleFunc("/api/input/reset", inputHandler.ResetFiles)
	mux.HandleFunc("/api/run", runHandler.Run)
	mux.HandleFunc("/api/results", runHandler.GetResults)
	mux.HandleFunc("/api/config", configHandler.GetConfig)
	mux.HandleFunc("/api/example/switch", configHandler.SwitchExample)
	mux.HandleFunc("/api/fred/rates", fredHandler.GetRates)
	mux.HandleFunc("/api/fred/update", fredHandler.UpdateMarket)

	handler := middleware.CORS(mux)

	addr := ":" + cfg.ServerPort
	fmt.Printf("Server starting on %s\n", addr)
	fmt.Printf("ORE Path: %s\n", cfg.OREPath)
	fmt.Printf("Current Example: %s (%s)\n", cfg.CurrentExample, cfg.GetCurrentExampleDir())
	fmt.Printf("Work Dir: %s\n", cfg.WorkDir)
	log.Fatal(http.ListenAndServe(addr, handler))
}
