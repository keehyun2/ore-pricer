package services

import (
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"time"

	"ore-web-app/models"
)

func FetchFREDRates(seriesIDs []string, apiKey string) ([]models.FREDRate, error) {
	var rates []models.FREDRate
	client := &http.Client{Timeout: 30 * time.Second}

	for _, seriesID := range seriesIDs {
		url := fmt.Sprintf("https://api.stlouisfed.org/fred/series/observations?series_id=%s&api_key=%s&file_type=json&limit=1&sort_order=desc",
			seriesID, apiKey)

		resp, err := client.Get(url)
		if err != nil {
			return nil, fmt.Errorf("failed to fetch %s: %w", seriesID, err)
		}
		defer resp.Body.Close()

		var data models.FREDSeriesResponse
		if err := json.NewDecoder(resp.Body).Decode(&data); err != nil {
			return nil, fmt.Errorf("failed to decode %s response: %w", seriesID, err)
		}

		if len(data.Observations) == 0 {
			continue
		}

		obs := data.Observations[0]
		if obs.Value == "." {
			continue
		}

		var value float64
		fmt.Sscanf(obs.Value, "%f", &value)

		rates = append(rates, models.FREDRate{
			SeriesID:   seriesID,
			SeriesName: GetSeriesName(seriesID),
			Value:      value,
			Date:       obs.Date,
		})
	}

	return rates, nil
}

func GetSeriesName(seriesID string) string {
	names := map[string]string{
		"DGS10":       "10-Year Treasury Constant Maturity Rate",
		"DGS2":        "2-Year Treasury Constant Maturity Rate",
		"DGS3MO":      "3-Month Treasury Constant Maturity Rate",
		"DGS1MO":      "1-Month Treasury Constant Maturity Rate",
		"DGS5":        "5-Year Treasury Constant Maturity Rate",
		"DGS7":        "7-Year Treasury Constant Maturity Rate",
		"DGS20":       "20-Year Treasury Constant Maturity Rate",
		"DGS30":       "30-Year Treasury Constant Maturity Rate",
		"FEDFUNDS":    "Federal Funds Effective Rate",
		"EURIBOR6M":   "6-Month EURIBOR Rate",
		"USD6MTD156N": "6-Month USD LIBOR",
		"SOFR":        "Secured Overnight Financing Rate",
	}
	if name, ok := names[seriesID]; ok {
		return name
	}
	return seriesID
}

func GetORETermMapping(seriesID string) models.ORETerm {
	mappings := map[string]models.ORETerm{
		"DGS1MO":   {Code: "1M", OISCode: "1M", SwapCode: ""},
		"DGS3MO":   {Code: "3M", OISCode: "3M", SwapCode: ""},
		"FEDFUNDS": {Code: "ON", OISCode: "1D", SwapCode: ""},
		"DGS2":     {Code: "2Y", OISCode: "2Y", SwapCode: "2Y"},
		"DGS5":     {Code: "5Y", OISCode: "5Y", SwapCode: "5Y"},
		"DGS7":     {Code: "7Y", OISCode: "7Y", SwapCode: "7Y"},
		"DGS10":    {Code: "10Y", OISCode: "10Y", SwapCode: "10Y"},
		"DGS20":    {Code: "20Y", OISCode: "20Y", SwapCode: "20Y"},
		"DGS30":    {Code: "30Y", OISCode: "30Y", SwapCode: "30Y"},
	}
	if mapping, ok := mappings[seriesID]; ok {
		return mapping
	}
	return models.ORETerm{Code: "", OISCode: "", SwapCode: ""}
}

func GetAsofDateFromORE(cfg *models.Config) (string, error) {
	oreXmlPath := filepath.Join(cfg.WorkDir, cfg.InputDir, "ore.xml")
	content, err := os.ReadFile(oreXmlPath)
	if err != nil {
		return "", err
	}

	re := regexp.MustCompile(`<Parameter name="asofDate">([^<]+)</Parameter>`)
	matches := re.FindStringSubmatch(string(content))
	if len(matches) < 2 {
		return "", fmt.Errorf("asofDate not found in ore.xml")
	}

	dateStr := matches[1]
	t, err := time.Parse("2006-01-02", dateStr)
	if err != nil {
		return "", fmt.Errorf("invalid asofDate format: %w", err)
	}

	return t.Format("20060102"), nil
}

func GenerateMarketFileFromRates(rates []models.FREDRate, asofDate string) (string, error) {
	var builder strings.Builder
	builder.WriteString("# Market data generated from FRED\n")
	builder.WriteString(fmt.Sprintf("# Generated: %s\n\n", time.Now().Format("2006-01-02 15:04:05")))

	today := asofDate

	oisMap := make(map[string]float64)
	swapMap := make(map[string]float64)

	for _, rate := range rates {
		mapping := GetORETermMapping(rate.SeriesID)
		if mapping.Code == "" {
			continue
		}
		rateValue := rate.Value / 100.0

		if mapping.OISCode != "" {
			oisMap[mapping.OISCode] = rateValue
		}

		if mapping.SwapCode != "" {
			swapMap[mapping.SwapCode] = rateValue
		}
	}

	builder.WriteString("#EUR1D\n")
	builder.WriteString("#DEPOSIT\n")
	if onRate, ok := oisMap["1D"]; ok {
		builder.WriteString(fmt.Sprintf("%s MM/RATE/EUR/0D/1D %.4f\n", today, onRate))
	}
	builder.WriteString("#OIS\n")

	oisTenors := []string{"1M", "3M", "2Y", "5Y", "7Y", "10Y", "20Y", "30Y"}
	for _, tenor := range oisTenors {
		if rate, ok := oisMap[tenor]; ok {
			builder.WriteString(fmt.Sprintf("%s IR_SWAP/RATE/EUR/2D/1D/%s %.4f\n", today, tenor, rate))
		}
	}
	builder.WriteString("\n")

	builder.WriteString("#EUR6M\n")
	builder.WriteString("#DEPOSIT\n")
	for _, tenor := range []string{"2Y", "5Y", "7Y", "10Y", "20Y", "30Y"} {
		if rate, ok := swapMap[tenor]; ok {
			builder.WriteString(fmt.Sprintf("%s MM/RATE/EUR/2D/6M %.4f\n", today, rate))
			break
		}
	}
	builder.WriteString("#SWAP\n")

	swapTenors := []string{"2Y", "5Y", "7Y", "10Y", "20Y", "30Y"}
	for _, tenor := range swapTenors {
		if rate, ok := swapMap[tenor]; ok {
			builder.WriteString(fmt.Sprintf("%s IR_SWAP/RATE/EUR/2D/6M/%s %.4f\n", today, tenor, rate))
		}
	}

	return builder.String(), nil
}

func UpdateCurveConfig(rates []models.FREDRate) (string, error) {
	var builder strings.Builder
	builder.WriteString(`<?xml version="1.0" encoding="utf-8"?>
<!-- CurveConfiguration generated from FRED data -->
`)
	builder.WriteString(fmt.Sprintf("<!-- Generated: %s -->\n", time.Now().Format("2006-01-02 15:04:05")))
	builder.WriteString(`
<CurveConfiguration>
  <YieldCurves>
`)

	var oisCodes []string
	var swapCodes []string

	for _, rate := range rates {
		mapping := GetORETermMapping(rate.SeriesID)
		if mapping.OISCode != "" {
			oisCodes = append(oisCodes, mapping.OISCode)
		}
		if mapping.SwapCode != "" {
			swapCodes = append(swapCodes, mapping.SwapCode)
		}
	}

	builder.WriteString(`    <!-- EUR1D: EUR discount curve -->
    <YieldCurve>
      <CurveId>EUR1D</CurveId>
      <CurveDescription>EUR discount curve from FRED data</CurveDescription>
      <Currency>EUR</Currency>
      <DiscountCurve>EUR1D</DiscountCurve>

      <Segments>
        <Simple>
          <Type>Deposit</Type>
          <Quotes>
`)
	for _, code := range oisCodes {
		if code == "1D" {
			builder.WriteString("            <Quote>MM/RATE/EUR/0D/1D</Quote>\n")
			break
		}
	}
	builder.WriteString(`          </Quotes>
          <Conventions>EUR-EONIA-CONVENTIONS</Conventions>
        </Simple>

        <Simple>
          <Type>OIS</Type>
          <Quotes>
`)
	oisOrder := []string{"1M", "3M", "2Y", "5Y", "7Y", "10Y", "20Y", "30Y"}
	for _, code := range oisOrder {
		for _, c := range oisCodes {
			if c == code {
				builder.WriteString(fmt.Sprintf("            <Quote>IR_SWAP/RATE/EUR/2D/1D/%s</Quote>\n", code))
				break
			}
		}
	}
	builder.WriteString(`          </Quotes>
          <Conventions>EUR-OIS-CONVENTIONS</Conventions>
        </Simple>
      </Segments>

      <InterpolationVariable>Discount</InterpolationVariable>
      <InterpolationMethod>LogLinear</InterpolationMethod>
      <YieldCurveDayCounter>A365</YieldCurveDayCounter>
      <Tolerance>0.000000000001</Tolerance>
    </YieldCurve>

`)

	builder.WriteString(`    <!-- EUR6M: EUR 6M LIBOR forwarding curve -->
    <YieldCurve>
      <CurveId>EUR6M</CurveId>
      <CurveDescription>EUR 6M forwarding curve from FRED data</CurveDescription>
      <Currency>EUR</Currency>
      <DiscountCurve>EUR1D</DiscountCurve>

      <Segments>
        <Simple>
          <Type>Deposit</Type>
          <Quotes>
            <Quote>MM/RATE/EUR/2D/6M</Quote>
          </Quotes>
          <Conventions>EUR-EURIBOR-CONVENTIONS</Conventions>
          <ProjectionCurve>EUR6M</ProjectionCurve>
        </Simple>

        <Simple>
          <Type>Swap</Type>
          <Quotes>
`)
	swapOrder := []string{"2Y", "5Y", "7Y", "10Y", "20Y", "30Y"}
	for _, code := range swapOrder {
		for _, c := range swapCodes {
			if c == code {
				builder.WriteString(fmt.Sprintf("            <Quote>IR_SWAP/RATE/EUR/2D/6M/%s</Quote>\n", code))
				break
			}
		}
	}
	builder.WriteString(`          </Quotes>
          <Conventions>EUR-6M-SWAP-CONVENTIONS</Conventions>
          <ProjectionCurve>EUR6M</ProjectionCurve>
        </Simple>
      </Segments>
    </YieldCurve>

  </YieldCurves>
</CurveConfiguration>
`)

	return builder.String(), nil
}

func UpdateMarketFromFRED(seriesIDs []string, cfg *models.Config) ([]models.FREDRate, string, string, string, error) {
	if len(seriesIDs) == 0 {
		seriesIDs = []string{"DGS10", "DGS2", "DGS3MO", "FEDFUNDS"}
	}

	asofDate, err := GetAsofDateFromORE(cfg)
	if err != nil {
		return nil, "", "", "", fmt.Errorf("failed to read ore.xml: %w", err)
	}

	rates, err := FetchFREDRates(seriesIDs, cfg.FREDAPIKey)
	if err != nil {
		return nil, "", "", "", err
	}

	marketContent, err := GenerateMarketFileFromRates(rates, asofDate)
	if err != nil {
		return nil, "", "", "", err
	}

	marketPath := filepath.Join(cfg.WorkDir, cfg.InputDir, "market.txt")
	if err := os.WriteFile(marketPath, []byte(marketContent), 0644); err != nil {
		return nil, "", "", "", err
	}

	curveConfigContent, err := UpdateCurveConfig(rates)
	if err != nil {
		return nil, "", "", "", fmt.Errorf("failed to update curveconfig.xml: %w", err)
	}

	curveConfigPath := filepath.Join(cfg.WorkDir, cfg.InputDir, "curveconfig.xml")
	if err := os.WriteFile(curveConfigPath, []byte(curveConfigContent), 0644); err != nil {
		return nil, "", "", "", err
	}

	return rates, asofDate, marketContent, curveConfigContent, nil
}
