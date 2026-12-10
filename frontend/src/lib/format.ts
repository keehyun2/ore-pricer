export function formatCurrency(
  amount: number | null | undefined,
  currency?: string,
  decimals?: number
): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return '—'
  }
  const ccy = (currency || '').toUpperCase()
  const resolvedDecimals =
    decimals !== undefined ? decimals : ccy === 'VND' ? 0 : 2

  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: resolvedDecimals,
    maximumFractionDigits: resolvedDecimals,
  }).format(amount)

  return ccy ? `${formatted} ${ccy}` : formatted
}

export function formatNumber(
  value: number | null | undefined,
  decimals = 2
): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—'
  }
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)
}

export function formatPercent(
  valuePct: number | null | undefined,
  decimals = 2
): string {
  if (valuePct === null || valuePct === undefined || !Number.isFinite(valuePct)) {
    return '—'
  }
  return `${valuePct.toFixed(decimals)}%`
}

export function formatSignedCurrency(
  amount: number | null | undefined,
  currency?: string
): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return '—'
  }
  const sign = amount > 0 ? '+' : ''
  return `${sign}${formatCurrency(amount, currency)}`
}
