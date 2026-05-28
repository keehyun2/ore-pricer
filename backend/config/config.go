package config

import (
	"bufio"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"ore-web-app/models"
)

func Load() (*models.Config, error) {
	loadEnvFile()

	orePath := getEnv("ORE_PATH", "/home/keehyun/dev/Engine/build/App/ore")
	inputDir := "Input"
	outputDir := "Output"

	workDirRaw := getEnv("WORK_DIR", "./working")
	var workDir string
	if absPath, err := filepath.Abs(workDirRaw); err == nil {
		workDir = absPath
	} else {
		workDir = workDirRaw
	}

	serverPort := getEnv("PORT", "8080")
	fredApiKey := getEnv("FRED_API_KEY", "")
	dockerImage := getEnv("DOCKER_IMAGE", "")
	defaultExample := getEnv("DEFAULT_EXAMPLE", "IRSwap")

	examples, err := loadExamples()
	if err != nil {
		return nil, fmt.Errorf("failed to load examples: %w", err)
	}

	if _, exists := examples[defaultExample]; !exists && len(examples) > 0 {
		for name := range examples {
			defaultExample = name
			break
		}
	}

	return &models.Config{
		OREPath:        orePath,
		DockerImage:    dockerImage,
		InputDir:       inputDir,
		OutputDir:      outputDir,
		WorkDir:        workDir,
		ServerPort:     serverPort,
		FREDAPIKey:     fredApiKey,
		Examples:       examples,
		CurrentExample: defaultExample,
	}, nil
}

type exampleConfigJSON struct {
	Name    string `json:"name"`
	Dir     string `json:"dir"`
	OREFile string `json:"oreFile"`
}

func loadExamples() (map[string]models.ExampleConfig, error) {
	examplesJSON := os.Getenv("EXAMPLES")

	if examplesJSON == "" {
		return getDefaultExamples(), nil
	}

	var exampleList []exampleConfigJSON
	if err := json.Unmarshal([]byte(examplesJSON), &exampleList); err != nil {
		return nil, fmt.Errorf("invalid EXAMPLES JSON: %w", err)
	}

	if len(exampleList) == 0 {
		return getDefaultExamples(), nil
	}

	examples := make(map[string]models.ExampleConfig)
	for _, ex := range exampleList {
		if ex.Name == "" || ex.Dir == "" {
			continue
		}
		if ex.OREFile == "" {
			ex.OREFile = "ore.xml"
		}
		examples[ex.Name] = models.ExampleConfig{
			Name:    ex.Name,
			Dir:     ex.Dir,
			OREFile: ex.OREFile,
		}
	}

	return examples, nil
}

func getDefaultExamples() map[string]models.ExampleConfig {
	return map[string]models.ExampleConfig{
		"IRSwap": {
			Name:    "IRSwap",
			Dir:     "/home/keehyun/dev/Engine/Examples/Academy/TA002_IR_Swap",
			OREFile: "ore.xml",
		},
		"OIS-consistency": {
			Name:    "OIS-consistency",
			Dir:     "/home/keehyun/dev/Engine/Examples/CurveBuilding",
			OREFile: "ore_consistency_ois.xml",
		},
		"FxForward_npv": {
			Name:    "FxForward_npv",
			Dir:     "/home/keehyun/dev/Engine/Examples/FxForward_npv",
			OREFile: "ore_fxforward.xml",
		},
	}
}

func loadEnvFile() {
	file, err := os.Open(".env")
	if err != nil {
		return
	}
	defer file.Close()

	scanner := bufio.NewScanner(file)
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}

		parts := strings.SplitN(line, "=", 2)
		if len(parts) == 2 {
			key := strings.TrimSpace(parts[0])
			value := strings.TrimSpace(parts[1])

			if strings.HasPrefix(value, "[") && !strings.HasSuffix(value, "]") {
				for scanner.Scan() {
					next := strings.TrimSpace(scanner.Text())
					value += next
					if strings.HasSuffix(next, "]") {
						break
					}
				}
			}

			os.Setenv(key, value)
		}
	}
}

func getEnv(key, defaultValue string) string {
	value := os.Getenv(key)
	if value == "" {
		return defaultValue
	}
	return value
}
