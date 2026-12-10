package models

type V2ValuateRequest struct {
	Files   map[string]string `json:"files"`
	OREFile string            `json:"oreFile,omitempty"`
}

type V2ValuateResponse struct {
	Success    bool              `json:"success"`
	DurationMs int64             `json:"durationMs"`
	Results    *V2Results        `json:"results,omitempty"`
	RawOutputs map[string]string `json:"rawOutputs,omitempty"`
	Logs       string            `json:"logs"`
	Error      string            `json:"error,omitempty"`
}

type V2Results struct {
	NPV    []V2NPVRow      `json:"npv"`
	Flows  []V2CashflowRow `json:"flows"`
	Curves V2CurvesData    `json:"curves"`
}

type V2NPVRow struct {
	TradeId          string  `json:"tradeId"`
	TradeType        string  `json:"tradeType"`
	Maturity         string  `json:"maturity"`
	MaturityTime     float64 `json:"maturityTime"`
	NPV              float64 `json:"npv"`
	NpvCurrency      string  `json:"npvCurrency"`
	NPVBase          float64 `json:"npvBase"`
	BaseCurrency     string  `json:"baseCurrency"`
	Notional         float64 `json:"notional"`
	NotionalCurrency string  `json:"notionalCurrency"`
	NotionalBase     float64 `json:"notionalBase"`
	NettingSet       string  `json:"nettingSet"`
	CounterParty     string  `json:"counterParty"`
}

type V2CashflowRow struct {
	TradeId          string   `json:"tradeId"`
	Type             string   `json:"type"`
	CashflowNo       int      `json:"cashflowNo"`
	LegNo            int      `json:"legNo"`
	PayDate          string   `json:"payDate"`
	FlowType         string   `json:"flowType"`
	Amount           float64  `json:"amount"`
	Currency         string   `json:"currency"`
	Coupon           *float64 `json:"coupon,omitempty"`
	Accrual          *float64 `json:"accrual,omitempty"`
	AccrualStartDate string   `json:"accrualStartDate"`
	AccrualEndDate   string   `json:"accrualEndDate"`
	AccruedAmount    *float64 `json:"accruedAmount,omitempty"`
	Notional         *float64 `json:"notional,omitempty"`
	DiscountFactor   *float64 `json:"discountFactor,omitempty"`
	PresentValue     *float64 `json:"presentValue,omitempty"`
	FXRate           *float64 `json:"fxRate,omitempty"`
	PresentValueBase *float64 `json:"presentValueBase,omitempty"`
	BaseCurrency     string   `json:"baseCurrency"`
}

type V2CurvesData struct {
	CurveNames []string       `json:"curveNames"`
	Points     []V2CurvePoint `json:"points"`
}

type V2CurvePoint struct {
	Tenor  string             `json:"tenor"`
	Date   string             `json:"date"`
	Values map[string]float64 `json:"values"`
}

type V2HealthResponse struct {
	Status  string `json:"status"`
	Version string `json:"version"`
	Mode    string `json:"mode"`
	OREPath string `json:"orePath"`
}
