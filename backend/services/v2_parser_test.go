package services

import (
	"math"
	"os"
	"path/filepath"
	"testing"
)

func almostEqual(a, b, tol float64) bool {
	return math.Abs(a-b) <= tol
}

func TestParseV2ResultsBondFixture(t *testing.T) {
	fixtureDir := filepath.Join("..", "working", "Bond-VND", "Output")
	if _, err := os.Stat(fixtureDir); os.IsNotExist(err) {
		t.Skip("Bond-VND fixture output not found")
	}

	res, raw, err := ParseV2Results(fixtureDir)
	if err != nil {
		t.Fatalf("ParseV2Results failed: %v", err)
	}

	if len(res.NPV) != 1 {
		t.Fatalf("expected 1 NPV row, got %d", len(res.NPV))
	}
	bond := res.NPV[0]
	if bond.TradeId != "Bond_Fixed" || bond.TradeType != "Bond" || bond.NpvCurrency != "VND" {
		t.Fatalf("unexpected bond metadata: %+v", bond)
	}
	if !almostEqual(bond.NPV, 5203671.560320, 1e-4) {
		t.Fatalf("expected NPV 5203671.560320, got %f", bond.NPV)
	}

	if len(res.Flows) != 10 {
		t.Fatalf("expected 10 cashflows, got %d", len(res.Flows))
	}
	firstFlow := res.Flows[0]
	if firstFlow.AccruedAmount == nil || !almostEqual(*firstFlow.AccruedAmount, 156164.3836, 1e-3) {
		t.Fatalf("expected first flow AccruedAmount 156164.3836, got %v", firstFlow.AccruedAmount)
	}
	lastFlow := res.Flows[9]
	if lastFlow.FlowType != "Notional" || lastFlow.AccruedAmount != nil || lastFlow.Coupon != nil {
		t.Fatalf("expected Notional row with nil Coupon/AccruedAmount, got %+v", lastFlow)
	}

	if len(res.Curves.CurveNames) != 3 {
		t.Fatalf("expected 3 curve columns, got %v", res.Curves.CurveNames)
	}
	expectedCurves := []string{"USD", "VND", "VND-IN-USD"}
	for i, name := range expectedCurves {
		if res.Curves.CurveNames[i] != name {
			t.Fatalf("expected curve[%d]=%s, got %s", i, name, res.Curves.CurveNames[i])
		}
	}
	if len(res.Curves.Points) != 240 {
		t.Fatalf("expected 240 curve points, got %d", len(res.Curves.Points))
	}
	if _, ok := raw["npv.csv"]; !ok {
		t.Fatalf("expected rawOutputs to include npv.csv")
	}
}

func TestParseV2ResultsFxForwardFixture(t *testing.T) {
	fixtureDir := filepath.Join("..", "working", "FxForward-USD-VND", "Output")
	if _, err := os.Stat(fixtureDir); os.IsNotExist(err) {
		t.Skip("FxForward-USD-VND fixture output not found")
	}

	res, _, err := ParseV2Results(fixtureDir)
	if err != nil {
		t.Fatalf("ParseV2Results failed: %v", err)
	}

	if len(res.NPV) != 1 {
		t.Fatalf("expected 1 NPV row, got %d", len(res.NPV))
	}
	fxf := res.NPV[0]
	if fxf.TradeId != "FX_Forward_2D" || fxf.TradeType != "FxForward" {
		t.Fatalf("unexpected fx forward metadata: %+v", fxf)
	}
	if !almostEqual(fxf.NPV, -12180.531747, 1e-4) {
		t.Fatalf("expected NPV -12180.531747, got %f", fxf.NPV)
	}

	if len(res.Flows) != 2 {
		t.Fatalf("expected 2 cashflows, got %d", len(res.Flows))
	}
	if res.Flows[0].LegNo != 0 || res.Flows[0].Currency != "VND" || res.Flows[1].LegNo != 1 || res.Flows[1].Currency != "USD" {
		t.Fatalf("unexpected FX forward legs: %+v", res.Flows)
	}
}

func TestParseV2MultiTradeNPV(t *testing.T) {
	tmpDir := t.TempDir()
	csvContent := `#TradeId,TradeType,Maturity,MaturityTime,NPV,NpvCurrency,NPV(Base),BaseCurrency,Notional,NotionalCurrency,Notional(Base),NettingSet,CounterParty
FX_Forward_2D,FxForward,2026-06-02,0.013699,-12180.53,USD,-308167453.20,VND,1000000.00,USD,25300000000.00,CPTY_A,CPTY_A
Bond_Fixed,Bond,2035-02-05,8.693151,5203671.56,VND,5203671.56,VND,10000000.00,VND,10000000.00,,CPTY_A
`
	if err := os.WriteFile(filepath.Join(tmpDir, "npv.csv"), []byte(csvContent), 0644); err != nil {
		t.Fatal(err)
	}

	res, _, err := ParseV2Results(tmpDir)
	if err != nil {
		t.Fatalf("ParseV2Results failed: %v", err)
	}
	if len(res.NPV) != 2 {
		t.Fatalf("expected 2 NPV rows, got %d", len(res.NPV))
	}
	if res.NPV[0].TradeId != "FX_Forward_2D" || res.NPV[1].TradeId != "Bond_Fixed" {
		t.Fatalf("unexpected trade ordering: %+v", res.NPV)
	}
}

func TestValidateV2FilesRejectsTraversal(t *testing.T) {
	cases := []string{
		"../evil.xml",
		"sub/file.xml",
		`sub\file.xml`,
		"..",
		"",
		"bad file.xml",
	}
	for _, bad := range cases {
		files := map[string]string{
			"ore.xml": "<ORE/>",
			bad:       "x",
		}
		if _, err := ValidateV2Files(files, "ore.xml"); err == nil {
			t.Errorf("expected ValidateV2Files to reject %q", bad)
		}
	}

	valid := map[string]string{
		"ore.xml":       "<ORE/>",
		"portfolio.xml": "<Portfolio/>",
		"market.txt":    "",
	}
	entry, err := ValidateV2Files(valid, "")
	if err != nil {
		t.Fatalf("expected valid files to pass, got %v", err)
	}
	if entry != "ore.xml" {
		t.Fatalf("expected default entry ore.xml, got %q", entry)
	}
}
