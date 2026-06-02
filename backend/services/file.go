package services

import (
	"fmt"
	"io"
	"os"
	"path/filepath"
	"regexp"
	"strings"

	"ore-web-app/models"
)

func ListFiles(dir string) ([]string, error) {
	var files []string

	entries, err := os.ReadDir(dir)
	if err != nil {
		return nil, err
	}

	for _, entry := range entries {
		if !entry.IsDir() {
			files = append(files, entry.Name())
		}
	}

	return files, nil
}

func ReadFile(filePath string) (string, error) {
	content, err := os.ReadFile(filePath)
	if err != nil {
		return "", err
	}
	return string(content), nil
}

func WriteFile(filePath, content string) error {
	return os.WriteFile(filePath, []byte(content), 0644)
}

func CopyFile(src, dst string) error {
	srcFile, err := os.Open(src)
	if err != nil {
		return err
	}
	defer srcFile.Close()

	dstFile, err := os.OpenFile(dst, os.O_WRONLY|os.O_CREATE, 0644)
	if err != nil {
		return err
	}
	defer dstFile.Close()

	_, err = io.Copy(dstFile, srcFile)
	return err
}

func GetRequiredFilesFromXML(exampleDir, exampleName, oreFileName string) ([]models.FileReference, error) {
	oreXmlPath := filepath.Join(exampleDir, "Input", oreFileName)
	content, err := os.ReadFile(oreXmlPath)
	if err != nil {
		return nil, fmt.Errorf("failed to read ore.xml: %w", err)
	}

	var refs []models.FileReference
	re := regexp.MustCompile(`<Parameter name="([^"]*File)">(.*?)</Parameter>`)
	matches := re.FindAllStringSubmatch(string(content), -1)

	for _, match := range matches {
		if len(match) >= 3 {
			paramName := match[1]
			if paramName == "logFile" {
				continue
			}
			refs = append(refs, models.FileReference{
				ParamName: paramName,
				FilePath:  strings.TrimSpace(match[2]),
			})
		}
	}

	return refs, nil
}

func CopyReferencedFiles(exampleDir, workInputDir string, refs []models.FileReference) error {
	for _, ref := range refs {
		var srcPath string
		var dstName string

		if strings.HasPrefix(ref.FilePath, "../../") {
			baseDir := filepath.Dir(exampleDir)
			relativePath := strings.TrimPrefix(strings.TrimPrefix(ref.FilePath, "../"), "../")
			srcPath = filepath.Join(baseDir, relativePath)
			dstName = filepath.Base(ref.FilePath)
		} else {
			srcPath = filepath.Join(exampleDir, "Input", ref.FilePath)
			dstName = ref.FilePath
		}

		// Normalize portfolio filename (portfolio_fxforward.xml -> portfolio.xml)
		normalizedDstName := NormalizeFilename(dstName)
		dstPath := filepath.Join(workInputDir, normalizedDstName)

		if _, err := os.Stat(srcPath); err != nil {
			fmt.Printf("Warning: Source file not found, skipping: %s (error: %v)\n", srcPath, err)
			continue
		}

		if err := CopyFile(srcPath, dstPath); err != nil {
			fmt.Printf("Error copying file: %s -> %s (error: %v)\n", srcPath, dstPath, err)
			return fmt.Errorf("failed to copy %s: %w", ref.FilePath, err)
		}

		fmt.Printf("Copied: %s -> %s\n", ref.FilePath, normalizedDstName)
	}

	return nil
}

// Normalize filename converts portfolio_* to portfolio.xml for consistency
func NormalizeFilename(filename string) string {
	if strings.HasPrefix(filename, "portfolio_") && strings.HasSuffix(filename, ".xml") {
		return "portfolio.xml"
	}
	return filename
}

func CopyAndCleanOreXml(src, dst string) error {
	content, err := os.ReadFile(src)
	if err != nil {
		return err
	}

	cleaned := strings.ReplaceAll(string(content), "../../Input/", "")
	// Normalize portfolio file references
	cleaned = regexp.MustCompile(`portfolio_[^.]+\.xml`).ReplaceAllString(cleaned, "portfolio.xml")
	return os.WriteFile(dst, []byte(cleaned), 0644)
}

func InitWorkingDirForExample(exampleName, exampleDir, oreFileName string, cfg interface {
	GetWorkDir() string
	GetInputDir() string
}) error {
	exampleWorkDir := filepath.Join(cfg.GetWorkDir(), exampleName)
	workInputDir := filepath.Join(exampleWorkDir, cfg.GetInputDir())

	// Only remove Input directory, preserve Output directory
	if err := os.RemoveAll(workInputDir); err != nil {
		return fmt.Errorf("failed to remove existing input directory: %w", err)
	}

	if err := os.MkdirAll(exampleWorkDir, 0755); err != nil {
		return fmt.Errorf("failed to create working directory: %w", err)
	}

	if err := os.MkdirAll(workInputDir, 0755); err != nil {
		return fmt.Errorf("failed to create input directory: %w", err)
	}

	refs, err := GetRequiredFilesFromXML(exampleDir, exampleName, oreFileName)
	if err != nil {
		return fmt.Errorf("failed to parse required files: %w", err)
	}

	fmt.Printf("Found %d file references in %s\n", len(refs), oreFileName)

	oreSrcPath := filepath.Join(exampleDir, "Input", oreFileName)
	oreDstPath := filepath.Join(workInputDir, "ore.xml")
	if err := CopyAndCleanOreXml(oreSrcPath, oreDstPath); err != nil {
		return fmt.Errorf("failed to copy ore.xml: %w", err)
	}
	fmt.Printf("Copied: %s -> ore.xml (cleaned paths)\n", oreFileName)

	if err := CopyReferencedFiles(exampleDir, workInputDir, refs); err != nil {
		return fmt.Errorf("failed to copy input files: %w", err)
	}

	fmt.Printf("Working directory initialized for example '%s' at: %s\n", exampleName, exampleWorkDir)
	return nil
}

func InitAllWorkingDirectories(examples map[string]ExampleInfo, cfg interface {
	GetWorkDir() string
	GetInputDir() string
}) error {
	for name, ex := range examples {
		if err := InitWorkingDirForExample(name, ex.Dir, ex.OREFile, cfg); err != nil {
			return fmt.Errorf("failed to initialize working directory for example '%s': %w", name, err)
		}
	}
	return nil
}

type ExampleInfo struct {
	Dir     string
	OREFile string
}

func GetOutputFilePath(workDir, exampleName, filename string) string {
	return filepath.Join(workDir, exampleName, "output", filename)
}
