package services

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"

	"ore-web-app/models"
)

func RunORE(cfg *models.Config) *models.RunResult {
	exampleWorkDir := cfg.GetExampleWorkDir()
	workInputDir := filepath.Join(exampleWorkDir, cfg.InputDir)
	workOutputDir := filepath.Join(exampleWorkDir, cfg.OutputDir)

	if err := os.RemoveAll(workOutputDir); err != nil {
		return &models.RunResult{
			Success: false,
			Error:   fmt.Sprintf("Failed to clean output dir: %v", err),
		}
	}

	if err := os.MkdirAll(workOutputDir, 0755); err != nil {
		return &models.RunResult{
			Success: false,
			Error:   fmt.Sprintf("Failed to create output dir: %v", err),
		}
	}

	// Use forward slashes for ORE path argument (ORE expects Unix-style paths)
	oreXmlPath := filepath.Join(workInputDir, "ore.xml")
	oreXmlArg := strings.ReplaceAll(oreXmlPath, "\\", "/")

	var cmd *exec.Cmd
	if cfg.DockerImage != "" {
		relOreXml := filepath.Join(cfg.InputDir, "ore.xml")
		relOreXml = strings.ReplaceAll(relOreXml, "\\", "/")
		cmd = exec.Command("docker", "run", "--rm",
			"-v", exampleWorkDir+":/work",
			"-w", "/work",
			cfg.DockerImage,
			"/ore/App/ore", relOreXml,
		)
	} else {
		cmd = exec.Command(cfg.OREPath, oreXmlArg)
		cmd.Dir = exampleWorkDir
	}

	var stdout, stderr strings.Builder
	cmd.Stdout = &stdout
	cmd.Stderr = &stderr

	start := time.Now()
	runErr := cmd.Run()
	duration := time.Since(start)

	var oreLogs string
	logPath := filepath.Join(workOutputDir, "log.txt")
	if logContent, readErr := os.ReadFile(logPath); readErr == nil {
		oreLogs = string(logContent)
	} else {
		oreLogs = fmt.Sprintf("Execution time: %v\n\nSTDOUT:\n%s\n\nSTDERR:\n%s",
			duration, stdout.String(), stderr.String())
	}

	oreOutput := stdout.String()
	if !strings.Contains(oreOutput, "ORE done") && runErr != nil {
		return &models.RunResult{
			Success: false,
			Logs:    oreLogs,
			Error:   fmt.Sprintf("ORE execution failed: %v", runErr),
		}
	}

	npvPath := filepath.Join(workOutputDir, "npv.csv")
	if _, statErr := os.Stat(npvPath); os.IsNotExist(statErr) {
		return &models.RunResult{
			Success: true,
			Logs:    oreLogs,
			Results: nil,
		}
	}

	results, err := ParseResults(workOutputDir)
	if err != nil {
		return &models.RunResult{
			Success: false,
			Logs:    oreLogs,
			Error:   fmt.Sprintf("Failed to parse results: %v", err),
		}
	}

	return &models.RunResult{
		Success: true,
		Results: results,
		Logs:    oreLogs,
	}
}
