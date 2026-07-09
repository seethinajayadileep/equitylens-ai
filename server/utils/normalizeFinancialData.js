export function normalizePercentage(value, source) {
  if (value == null || value === '') return null;
  const number = Number(value);
  if (source === 'Alpha Vantage' && Math.abs(number) <= 5) {
    return number * 100;
  }
  return number;
}

export function normalizeFinancialData(ticker, companyFullName, rawData) {
  const { overview = {}, profile = {}, quote = {}, financials = {} } = rawData || {};

  const pickValue = (avValue, fhValue, formatFn = (v, src) => v) => {
    const isValid = (val) => val !== undefined && val !== null && val !== '-' && val !== 'None' && val !== '' && !Number.isNaN(val) && val !== Infinity && val !== -Infinity;
    
    if (isValid(avValue)) {
      const v = formatFn(avValue, 'Alpha Vantage');
      if (isValid(v)) return { value: v, source: 'Alpha Vantage' };
    }
    
    if (isValid(fhValue)) {
      const v = formatFn(fhValue, 'Finnhub');
      if (isValid(v)) return { value: v, source: 'Finnhub' };
    }
    return { value: null, source: null };
  };

  const toNumber = (val) => {
    const num = Number(val);
    return isNaN(num) ? null : num;
  };

  const hasData = overview?.name || profile?.name || quote?.currentPrice;
  const fallbackUsed = !hasData;

  const normalized = {
    companyName: companyFullName,
    ticker: ticker,
    dataAsOf: new Date().toISOString(),
    fallbackUsed,
    
    sector: pickValue(overview.sector, profile.finnhubIndustry),
    industry: pickValue(overview.industry, profile.finnhubIndustry),
    
    marketCap: pickValue(overview.marketCap, profile.marketCapitalization ? profile.marketCapitalization * 1_000_000 : null, toNumber),
    currentPrice: pickValue(quote.currentPrice, null, toNumber),
    changePercent: pickValue(quote.changePercent, null, toNumber),
    
    peRatio: pickValue(overview.peRatio, financials.peTTM, toNumber),
    pegRatio: pickValue(overview.pegRatio, null, toNumber),
    
    revenueGrowth: pickValue(overview.qRevenueGrowth, financials.revenueGrowth3Y, normalizePercentage),
    profitMargin: pickValue(overview.profitMargin, financials.netMarginTTM, normalizePercentage),
    grossMargin: pickValue(null, financials.grossMarginTTM, normalizePercentage),
    
    roe: pickValue(overview.returnOnEquity, financials.roeTTM, normalizePercentage),
    
    beta: pickValue(overview.beta, financials.beta, toNumber),
    
    week52High: pickValue(overview.week52High, financials.week52High, toNumber),
    week52Low: pickValue(overview.week52Low, financials.week52Low, toNumber),
    
    analystTarget: pickValue(overview.analystTargetPrice, null, toNumber),
    
    debt: pickValue(null, financials.totalDebt, toNumber)
  };

  return normalized;
}
