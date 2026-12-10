package services

import (
	"encoding/csv"
	"fmt"
	"os"
	"path/filepath"
	"strconv"
	"strings"

	"ore-web-app/models"
)

const maxRawOutputBytes = 5 * 1024 * 1024

// ParseV2Results parses ORE CSV outputs dynamically using header column names
// and collects raw CSV text (up to 5 MB per file) for debugging/inspection.
func ParseV2Results(outputDir string) (*models.V2Results, map[string]string, error) {
	rawOutputs := make(map[string]string)

	for _, name := range []string{"npv.csv", "flows.csv", "curves.csv"} {
		fullPath := filepath.Join(outputDir, name)
		info, err := os.Stat(fullPath)
		if err == nil && !info.IsDir() && info.Size() <= maxRawOutputBytes {
			if data, readErr := os.ReadFile(fullPath); readErr == nil {
				rawOutputs[name] = string(data)
			}
		}
	}

	npvPath := filepath.Join(outputDir, "npv.csv")
	var npvRows []models.V2NPVRow
	if _, err := os.Stat(npvPath); err == nil {
		npvRows, err = ParseV2NPV(npvPath)
		if err != nil {
			return nil, rawOutputs, fmt.Errorf("failed to parse npv.csv: %w", err)
		}
	} else {
		npvRows = []models.V2NPVRow{}
	}

	flowsPath := filepath.Join(outputDir, "flows.csv")
	var flowRows []models.V2CashflowRow
	if _, err := os.Stat(flowsPath); err == nil {
		flowRows, err = ParseV2Flows(flowsPath)
		if err != nil {
			return nil, rawOutputs, fmt.Errorf("failed to parse flows.csv: %w", err)
		}
	} else {
		flowRows = []models.V2CashflowRow{}
	}

	curvesPath := filepath.Join(outputDir, "curves.csv")
	var curvesData models.V2CurvesData
	if _, err := os.Stat(curvesPath); err == nil {
		curvesData, err = ParseV2Curves(curvesPath)
		if err != nil {
			return nil, rawOutputs, fmt.Errorf("failed to parse curves.csv: %w", err)
		}
	} else {
		curvesData = models.V2CurvesData{
			CurveNames: []string{},
			Points:     []models.V2CurvePoint{},
		}
	}

	return &models.V2Results{
		NPV:    npvRows,
		Flows:  flowRows,
		Curves: curvesData,
	}, rawOutputs, nil
}

// ParseV2NPV parses all trade rows from an ORE npv.csv file using header names.
func ParseV2NPV(path string) ([]models.V2NPVRow, error) {
	records, err := readCSVRecords(path)
	if err != nil {
		return nil, err
	}
	if len(records) == 0 {
		return []models.V2NPVRow{}, nil
	}

	idx := buildHeaderIndex(records[0])
	rows := make([]models.V2NPVRow, 0, len(records)-1)

	for _, rec := range records[1:] {
		if len(rec) == 0 || isBlankRow(rec) {
			continue
		}
		row := models.V2NPVRow{
			TradeId:          cellString(rec, idx, "TradeId"),
			TradeType:        cellString(rec, idx, "TradeType"),
			Maturity:         cellString(rec, idx, "Maturity"),
			MaturityTime:     cellFloat(rec, idx, "MaturityTime"),
			NPV:              cellFloat(rec, idx, "NPV"),
			NpvCurrency:      cellString(rec, idx, "NpvCurrency"),
			NPVBase:          cellFloat(rec, idx, "NPV(Base)"),
			BaseCurrency:     cellString(rec, idx, "BaseCurrency"),
			Notional:         cellFloat(rec, idx, "Notional"),
			NotionalCurrency: cellString(rec, idx, "NotionalCurrency"),
			NotionalBase:     cellFloat(rec, idx, "Notional(Base)"),
			NettingSet:       cellString(rec, idx, "NettingSet"),
			CounterParty:     cellString(rec, idx, "CounterParty"),
		}
		rows = append(rows, row)
	}

	return rows, nil
}

// ParseV2Flows parses all cashflow rows from an ORE flows.csv file using header names.
func ParseV2Flows(path string) ([]models.V2CashflowRow, error) {
	records, err := readCSVRecords(path)
	if err != nil {
		return nil, err
	}
	if len(records) == 0 {
		return []models.V2CashflowRow{}, nil
	}

	idx := buildHeaderIndex(records[0])
	rows := make([]models.V2CashflowRow, 0, len(records)-1)

	for _, rec := range records[1:] {
		if len(rec) == 0 || isBlankRow(rec) {
			continue
		}
		row := models.V2CashflowRow{
			TradeId:          cellString(rec, idx, "TradeId"),
			Type:             cellString(rec, idx, "Type"),
			CashflowNo:       cellInt(rec, idx, "CashflowNo"),
			LegNo:            cellInt(rec, idx, "LegNo"),
			PayDate:          cellString(rec, idx, "PayDate"),
			FlowType:         cellString(rec, idx, "FlowType"),
			Amount:           cellFloat(rec, idx, "Amount"),
			Currency:         cellString(rec, idx, "Currency"),
			Coupon:           cellFloatPtr(rec, idx, "Coupon"),
			Accrual:          cellFloatPtr(rec, idx, "Accrual"),
			AccrualStartDate: cellString(rec, idx, "AccrualStartDate"),
			AccrualEndDate:   cellString(rec, idx, "AccrualEndDate"),
			AccruedAmount:    cellFloatPtr(rec, idx, "AccruedAmount"),
			Notional:         cellFloatPtr(rec, idx, "Notional"),
			DiscountFactor:   cellFloatPtr(rec, idx, "DiscountFactor"),
			PresentValue:     cellFloatPtr(rec, idx, "PresentValue"),
			FXRate:           cellFloatPtr(rec, idx, "FXRate(Local-Base)"),
			PresentValueBase: cellFloatPtr(rec, idx, "PresentValue(Base)"),
			BaseCurrency:     cellString(rec, idx, "BaseCurrency"),
		}
		rows = append(rows, row)
	}

	return rows, nil
}

// ParseV2Curves parses ORE curves.csv (#Tenor,Date,<Curve1>,<Curve2>,...) dynamically.
func ParseV2Curves(path string) (models.V2CurvesData, error) {
	records, err := readCSVRecords(path)
	if err != nil {
		return models.V2CurvesData{}, err
	}
	if len(records) == 0 {
		return models.V2CurvesData{
			CurveNames: []string{},
			Points:     []models.V2CurvePoint{},
		}, nil
	}

	header := records[0]
	idx := buildHeaderIndex(header)
	tenorCol, hasTenor := idx["Tenor"]
	dateCol, hasDate := idx["Date"]

	curveCols := make([]int, 0)
	curveNames := make([]string, 0)
	for i, rawName := range header {
		name := normalizeHeader(rawName, i)
		if (hasTenor && i == tenorCol) || (hasDate && i == dateCol) || name == "" {
			continue
		}
		curveCols = append(curveCols, i)
		curveNames = append(curveNames, name)
	}

	points := make([]models.V2CurvePoint, 0, len(records)-1)
	for _, rec := range records[1:] {
		if len(rec) == 0 || isBlankRow(rec) {
			continue
		}
		values := make(map[string]float64, len(curveCols))
		for k, colIdx := range curveCols {
			if colIdx < len(rec) {
				if val, ok := parseOptionalFloat(rec[colIdx]); ok {
					values[curveNames[k]] = val
				}
			}
		}

		tenor := ""
		if hasTenor && tenorCol < len(rec) {
			tenor = cleanCellString(rec[tenorCol])
		}
		date := ""
		if hasDate && dateCol < len(rec) {
			date = cleanCellString(rec[dateCol])
		}

		points = append(points, models.V2CurvePoint{
			Tenor:  tenor,
			Date:   date,
			Values: values,
		})
	}

	return models.V2CurvesData{
		CurveNames: curveNames,
		Points:     points,
	}, nil
}

func readCSVRecords(path string) ([][]string, error) {
	f, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer f.Close()

	reader := csv.NewReader(f)
	reader.FieldsPerRecord = -1
	return reader.ReadAll()
}

func normalizeHeader(raw string, colIdx int) string {
	s := strings.TrimSpace(raw)
	s = strings.TrimPrefix(s, "\ufeff")
	if colIdx == 0 {
		s = strings.TrimPrefix(s, "#")
	}
	return strings.TrimSpace(s)
}

func buildHeaderIndex(header []string) map[string]int {
	idx := make(map[string]int, len(header))
	for i, raw := range header {
		name := normalizeHeader(raw, i)
		if name != "" {
			idx[name] = i
		}
	}
	return idx
}

func isBlankRow(rec []string) bool {
	for _, cell := range rec {
		if strings.TrimSpace(cell) != "" {
			return false
		}
	}
	return true
}

func cleanCellString(raw string) string {
	s := strings.TrimSpace(raw)
	if s == "#N/A" || s == "N/A" {
		return ""
	}
	return s
}

func cellString(rec []string, idx map[string]int, col string) string {
	pos, ok := idx[col]
	if !ok || pos >= len(rec) {
		return ""
	}
	return cleanCellString(rec[pos])
}

func cellInt(rec []string, idx map[string]int, col string) int {
	pos, ok := idx[col]
	if !ok || pos >= len(rec) {
		return 0
	}
	s := cleanCellString(rec[pos])
	if s == "" {
		return 0
	}
	v, err := strconv.Atoi(s)
	if err != nil {
		return 0
	}
	return v
}

func cellFloat(rec []string, idx map[string]int, col string) float64 {
	ptr := cellFloatPtr(rec, idx, col)
	if ptr == nil {
		return 0
	}
	return *ptr
}

func cellFloatPtr(rec []string, idx map[string]int, col string) *float64 {
	pos, ok := idx[col]
	if !ok || pos >= len(rec) {
		return nil
	}
	val, ok := parseOptionalFloat(rec[pos])
	if !ok {
		return nil
	}
	return &val
}

func parseOptionalFloat(raw string) (float64, bool) {
	s := cleanCellString(raw)
	if s == "" {
		return 0, false
	}
	v, err := strconv.ParseFloat(s, 64)
	if err != nil {
		return 0, false
	}
	return v, true
}
