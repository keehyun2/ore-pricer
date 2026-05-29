package services

import (
	"encoding/csv"
	"fmt"
	"os"
	"path/filepath"

	"ore-web-app/models"
)

func ParseResults(outputDir string) (*models.Results, error) {
	npv, err := ParseNPV(filepath.Join(outputDir, "npv.csv"))
	if err != nil {
		return nil, fmt.Errorf("failed to parse NPV: %w", err)
	}

	flows, err := ParseCashflows(filepath.Join(outputDir, "flows.csv"))
	if err != nil {
		return nil, fmt.Errorf("failed to parse cashflows: %w", err)
	}

	curves, err := ParseCurves(filepath.Join(outputDir, "curves.csv"))
	if err != nil {
		return nil, fmt.Errorf("failed to parse curves: %w", err)
	}

	return &models.Results{
		NPV:    npv,
		Flows:  flows,
		Curves: curves,
	}, nil
}

func ParseNPV(path string) (models.NPVResult, error) {
	file, err := os.Open(path)
	if err != nil {
		return models.NPVResult{}, err
	}
	defer file.Close()

	reader := csv.NewReader(file)
	records, err := reader.ReadAll()
	if err != nil {
		return models.NPVResult{}, err
	}

	if len(records) < 2 {
		return models.NPVResult{}, fmt.Errorf("not enough records in NPV file")
	}

	row := records[1]
	npvResult := models.NPVResult{
		TradeId:      row[0],
		TradeType:    row[1],
		Maturity:     row[2],
		NPV:          parseFloat(row[4]),
		Currency:     row[5],
		Notional:     parseFloat(row[8]),
		NettingSet:   row[11],
		CounterParty: row[12],
	}
	// Parse NPV(Base) and BaseCurrency if they exist
	if len(row) > 6 {
		npvResult.NPVBase = parseFloat(row[6])
	}
	if len(row) > 7 {
		npvResult.BaseCurrency = row[7]
	}
	return npvResult, nil
}

func ParseCashflows(path string) ([]models.Cashflow, error) {
	file, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer file.Close()

	reader := csv.NewReader(file)
	records, err := reader.ReadAll()
	if err != nil {
		return nil, err
	}

	var flows []models.Cashflow
	for i, row := range records {
		if i == 0 {
			continue
		}
		if len(row) < 18 {
			continue
		}

		legNo := row[3]
		legType := "Fixed"
		if legNo == "1" {
			legType = "Floating"
		}
		flows = append(flows, models.Cashflow{
			Date:     row[4],
			Amount:   parseFloat(row[6]),
			Leg:      legType,
			Currency: row[7],
			TradeId:  row[0],
		})
	}

	return flows, nil
}

func ParseCurves(path string) ([]models.CurvePoint, error) {
	file, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer file.Close()

	reader := csv.NewReader(file)
	records, err := reader.ReadAll()
	if err != nil {
		return nil, err
	}

	var curves []models.CurvePoint
	for i, row := range records {
		if i == 0 {
			continue
		}
		if len(row) < 5 {
			continue
		}
		curves = append(curves, models.CurvePoint{
			Date:  row[0],
			EUR1D: parseFloat(row[1]),
			EUR6M: parseFloat(row[4]),
		})
	}

	return curves, nil
}

func parseFloat(s string) float64 {
	var f float64
	fmt.Sscanf(s, "%f", &f)
	return f
}
