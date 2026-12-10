package services

import (
	"context"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"time"

	"ore-web-app/models"
)

const oreExecutionTimeout = 60 * time.Second

var validV2FilenameRegex = regexp.MustCompile(`^[a-zA-Z0-9._-]+$`)

// ValidateV2Filename validates a single flat input filename for stateless execution.
func ValidateV2Filename(name string) error {
	if name == "" || name == "." || name == ".." {
		return fmt.Errorf("invalid filename %q", name)
	}
	if strings.ContainsAny(name, `/\`) || strings.Contains(name, "..") || strings.ContainsRune(name, '\x00') {
		return fmt.Errorf("invalid filename %q: path separators and traversal are not allowed", name)
	}
	if !validV2FilenameRegex.MatchString(name) {
		return fmt.Errorf("invalid filename %q: allowed characters are [a-zA-Z0-9._-]", name)
	}
	return nil
}

// ValidateV2Files validates all input filenames and ensures the entry oreFile exists in files.
func ValidateV2Files(files map[string]string, oreFile string) (string, error) {
	if len(files) == 0 {
		return "", fmt.Errorf("files map must not be empty")
	}
	targetORE := strings.TrimSpace(oreFile)
	if targetORE == "" {
		targetORE = "ore.xml"
	}
	if err := ValidateV2Filename(targetORE); err != nil {
		return "", err
	}
	for name := range files {
		if err := ValidateV2Filename(name); err != nil {
			return "", err
		}
	}
	if _, ok := files[targetORE]; !ok {
		return "", fmt.Errorf("missing entry file %q in files", targetORE)
	}
	return targetORE, nil
}

// RunOREStateless executes ORE inside an isolated temporary directory and cleans it up afterward.
func RunOREStateless(ctx context.Context, cfg *models.Config, files map[string]string, oreFile string) *models.V2ValuateResponse {
	targetORE, err := ValidateV2Files(files, oreFile)
	if err != nil {
		return &models.V2ValuateResponse{
			Success: false,
			Error:   err.Error(),
		}
	}

	tmpDir, err := os.MkdirTemp("", "ore-v2-*")
	if err != nil {
		return &models.V2ValuateResponse{
			Success: false,
			Error:   fmt.Sprintf("failed to create temp workspace: %v", err),
		}
	}
	defer os.RemoveAll(tmpDir)

	inputDir := filepath.Join(tmpDir, "Input")
	outputDir := filepath.Join(tmpDir, "Output")
	if err := os.MkdirAll(inputDir, 0755); err != nil {
		return &models.V2ValuateResponse{
			Success: false,
			Error:   fmt.Sprintf("failed to create temp Input dir: %v", err),
		}
	}
	if err := os.MkdirAll(outputDir, 0755); err != nil {
		return &models.V2ValuateResponse{
			Success: false,
			Error:   fmt.Sprintf("failed to create temp Output dir: %v", err),
		}
	}

	for name, content := range files {
		targetPath := filepath.Join(inputDir, name)
		if writeErr := os.WriteFile(targetPath, []byte(content), 0644); writeErr != nil {
			return &models.V2ValuateResponse{
				Success: false,
				Error:   fmt.Sprintf("failed to write input file %s: %v", name, writeErr),
			}
		}
	}

	runCtx, cancel := context.WithTimeout(ctx, oreExecutionTimeout)
	defer cancel()

	var cmd *exec.Cmd
	if cfg.DockerImage != "" {
		relOreXML := filepath.ToSlash(filepath.Join("Input", targetORE))
		cmd = exec.CommandContext(runCtx, "docker", "run", "--rm",
			"-v", tmpDir+":/work",
			"-w", "/work",
			cfg.DockerImage,
			"/ore/App/ore", relOreXML,
		)
	} else {
		oreXMLArg := filepath.ToSlash(filepath.Join(inputDir, targetORE))
		cmd = exec.CommandContext(runCtx, cfg.OREPath, oreXMLArg)
		cmd.Dir = tmpDir
	}

	var stdout, stderr strings.Builder
	cmd.Stdout = &stdout
	cmd.Stderr = &stderr

	start := time.Now()
	runErr := cmd.Run()
	durationMs := time.Since(start).Milliseconds()

	var oreLogs string
	logPath := filepath.Join(outputDir, "log.txt")
	if logContent, readErr := os.ReadFile(logPath); readErr == nil {
		oreLogs = string(logContent)
	} else {
		oreLogs = fmt.Sprintf("Execution time: %dms\n\nSTDOUT:\n%s\n\nSTDERR:\n%s",
			durationMs, stdout.String(), stderr.String())
	}

	if runCtx.Err() == context.DeadlineExceeded {
		return &models.V2ValuateResponse{
			Success:    false,
			DurationMs: durationMs,
			Logs:       oreLogs,
			Error:      fmt.Sprintf("ORE execution timed out after %v", oreExecutionTimeout),
		}
	}

	if !strings.Contains(stdout.String(), "ORE done") && runErr != nil {
		return &models.V2ValuateResponse{
			Success:    false,
			DurationMs: durationMs,
			Logs:       oreLogs,
			Error:      fmt.Sprintf("ORE execution failed: %v", runErr),
		}
	}

	results, rawOutputs, parseErr := ParseV2Results(outputDir)
	if parseErr != nil {
		return &models.V2ValuateResponse{
			Success:    false,
			DurationMs: durationMs,
			RawOutputs: rawOutputs,
			Logs:       oreLogs,
			Error:      fmt.Sprintf("failed to parse ORE outputs: %v", parseErr),
		}
	}

	return &models.V2ValuateResponse{
		Success:    true,
		DurationMs: durationMs,
		Results:    results,
		RawOutputs: rawOutputs,
		Logs:       oreLogs,
	}
}
