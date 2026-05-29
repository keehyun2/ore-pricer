package models

import (
	"fmt"
	"path/filepath"
)

type Config struct {
	OREPath        string
	DockerImage    string
	InputDir       string
	OutputDir      string
	WorkDir        string
	ServerPort     string
	FREDAPIKey     string
	Examples       map[string]ExampleConfig
	CurrentExample string
}

func (c *Config) GetCurrentExampleDir() string {
	if ex, ok := c.Examples[c.CurrentExample]; ok {
		return ex.Dir
	}
	return c.Examples["IRSwap"].Dir
}

func (c *Config) GetExampleWorkDir() string {
	return filepath.Join(c.WorkDir, c.CurrentExample)
}

func (c *Config) GetAvailableExamples() []string {
	examples := make([]string, 0, len(c.Examples))
	for name := range c.Examples {
		examples = append(examples, name)
	}
	return examples
}

func (c *Config) GetExampleConfig(name string) (ExampleConfig, bool) {
	ex, ok := c.Examples[name]
	return ex, ok
}

func (c *Config) SwitchExample(name string) error {
	if _, ok := c.Examples[name]; !ok {
		return fmt.Errorf("unknown example: %s", name)
	}
	c.CurrentExample = name
	return nil
}

func (c *Config) GetWorkDir() string {
	return c.WorkDir
}

func (c *Config) GetInputDir() string {
	return c.InputDir
}

type RunResult struct {
	Success bool     `json:"success"`
	Results *Results `json:"results,omitempty"`
	Logs    string   `json:"logs"`
	Error   string   `json:"error,omitempty"`
}

type Results struct {
	NPV    NPVResult    `json:"npv"`
	Flows  []Cashflow   `json:"flows"`
	Curves []CurvePoint `json:"curves"`
}

type NPVResult struct {
	TradeId      string  `json:"tradeId"`
	TradeType    string  `json:"tradeType"`
	Maturity     string  `json:"maturity"`
	NPV          float64 `json:"npv"`
	Currency     string  `json:"currency"`
	NPVBase      float64 `json:"npvBase,omitempty"`
	BaseCurrency string  `json:"baseCurrency,omitempty"`
	Notional     float64 `json:"notional"`
	NettingSet   string  `json:"nettingSet"`
	CounterParty string  `json:"counterParty"`
}

type Cashflow struct {
	Date     string  `json:"date"`
	Amount   float64 `json:"amount"`
	Leg      string  `json:"leg"`
	Currency string  `json:"currency"`
	TradeId  string  `json:"tradeId"`
}

type CurvePoint struct {
	Date  string  `json:"date"`
	EUR1D float64 `json:"eur1d"`
	EUR6M float64 `json:"eur6m"`
}

type FileContent struct {
	Filename string `json:"filename"`
	Content  string `json:"content"`
}

type FileReference struct {
	ParamName string
	FilePath  string
}

// FRED API Types

type FREDObservation struct {
	Date     string `json:"date"`
	Value    string `json:"value"`
	Realtime string `json:"realtime_start,omitempty"`
}

type FREDSeriesResponse struct {
	SeriesID     string            `json:"series_id"`
	SeriesName   string            `json:"series_name,omitempty"`
	Observations []FREDObservation `json:"observations"`
}

type FREDRate struct {
	SeriesID   string  `json:"seriesId"`
	SeriesName string  `json:"seriesName"`
	Value      float64 `json:"value"`
	Date       string  `json:"date"`
}

type FREDUpdateRequest struct {
	SeriesIDs []string `json:"seriesIds"`
}

type ORETerm struct {
	Code     string
	OISCode  string
	SwapCode string
}

func NewORETerm(code, oisCode, swapCode string) ORETerm {
	return ORETerm{
		Code:     code,
		OISCode:  oisCode,
		SwapCode: swapCode,
	}
}

type ExampleConfig struct {
	Name    string
	Dir     string
	OREFile string
}

type AppState struct {
	Config      *Config
	RunResults   map[string]*RunResult
}

func NewAppState() *AppState {
	return &AppState{
		RunResults: make(map[string]*RunResult),
	}
}
