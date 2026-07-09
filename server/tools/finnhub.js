import axios from 'axios';
import { AAPL_FINNHUB_MOCK } from './mockFinnhubData.js';

const BASE_URL = 'https://finnhub.io/api/v1';
const TOKEN = process.env.FINNHUB_API_KEY;

const cache = new Map();

async function finnhubGet(endpoint, params = {}) {
  const cacheKey = `${endpoint}-${JSON.stringify(params)}`;
  if (cache.has(cacheKey)) {
    return cache.get(cacheKey);
  }

  try {
    const response = await axios.get(`${BASE_URL}${endpoint}`, {
      params: { ...params, token: TOKEN },
      timeout: 12000,
    });
    
    // Check for rate limit
    if (response.status === 429 || response.data?.error?.includes('API limit')) {
      throw new Error('Finnhub rate limit exceeded');
    }
    
    cache.set(cacheKey, response.data);
    return response.data;
  } catch (err) {
    console.warn(`[Finnhub] Error on ${endpoint}:`, err.message);
    throw err;
  }
}

/**
 * Search for a stock ticker by company name.
 * Returns the best-matching symbol, preferring US exchanges.
 */
export async function searchSymbol(query) {
  try {
    const data = await finnhubGet('/search', { q: query });
    if (!data?.result?.length) return null;

    // Prefer: exact match, US exchange, common stock
    const results = data.result;

    // Try US exchanges first
    const usMatch = results.find(
      r => (r.type === 'Common Stock' || r.type === '') &&
           (r.primaryExchange?.includes('NASDAQ') || r.primaryExchange?.includes('NEW YORK') || r.primaryExchange?.includes('NYSE'))
    );
    if (usMatch) return usMatch.symbol;

    // Try to find a match with the company name
    const nameMatch = results.find(
      r => r.description?.toLowerCase().includes(query.toLowerCase().split(' ')[0])
    );
    if (nameMatch) return nameMatch.symbol;

    return results[0]?.symbol || null;
  } catch (err) {
    if (process.env.USE_MOCK_DATA === 'true' && query.toLowerCase().includes('apple')) return 'AAPL';
    return null;
  }
}

/**
 * Get company profile (name, logo, sector, industry, IPO date, etc.)
 */
export async function getCompanyProfile(symbol) {
  try {
    return await finnhubGet('/stock/profile2', { symbol });
  } catch (err) {
    return null;
  }
}

/**
 * Get real-time stock quote.
 */
export async function getQuote(symbol) {
  try {
    const data = await finnhubGet('/quote', { symbol });
    if (!data || data.c === 0) return null;
    return {
      currentPrice: data.c,
      change: data.d,
      changePercent: data.dp,
      highToday: data.h,
      lowToday: data.l,
      openToday: data.o,
      previousClose: data.pc,
      timestamp: data.t,
    };
  } catch (err) {
    if (process.env.USE_MOCK_DATA === 'true' && symbol.toUpperCase() === 'AAPL') return { ...AAPL_FINNHUB_MOCK.quote, _isMock: true };
    return null;
  }
}

/**
 * Get company news for the last 14 days.
 */
export async function getCompanyNews(symbol) {
  const today = new Date();
  const from = new Date(today);
  from.setDate(from.getDate() - 14);

  const fmt = d => d.toISOString().split('T')[0];

  try {
    const data = await finnhubGet('/company-news', {
      symbol,
      from: fmt(from),
      to: fmt(today),
    });

    if (!Array.isArray(data)) return [];

    // Return top 12 news items (most recent first)
    return data.slice(0, 12).map(n => ({
      headline: n.headline,
      summary: n.summary?.slice(0, 200),
      source: n.source,
      date: new Date(n.datetime * 1000).toISOString().split('T')[0],
      url: n.url,
    }));
  } catch (err) {
    if (process.env.USE_MOCK_DATA === 'true' && symbol.toUpperCase() === 'AAPL') {
      const mockNews = [...AAPL_FINNHUB_MOCK.news];
      mockNews._isMock = true;
      return mockNews;
    }
    return [];
  }
}

/**
 * Get basic financial metrics from Finnhub (52wk high/low, beta, etc.)
 */
export async function getBasicFinancials(symbol) {
  try {
    const data = await finnhubGet('/stock/metric', { symbol, metric: 'all' });
    if (!data?.metric) return null;

    const m = data.metric;
    return {
      beta: m.beta,
      week52High: m['52WeekHigh'],
      week52Low: m['52WeekLow'],
      week52HighDate: m['52WeekHighDate'],
      week52LowDate: m['52WeekLowDate'],
      revenueGrowth3Y: m.revenueGrowth3Y,
      revenueGrowth5Y: m.revenueGrowth5Y,
      epsGrowth3Y: m.epsGrowth3Y,
      epsGrowthTTMYoy: m.epsGrowthTTMYoy,
      peInclExtra: m.peInclExtra,
      peTTM: m.peTTM,
      pbAnnual: m.pbAnnual,
      psAnnual: m.psAnnual,
      roeTTM: m.roeTTM,
      roaRfy: m.roaRfy,
      currentRatioAnnual: m.currentRatioAnnual,
      quickRatioAnnual: m.quickRatioAnnual,
      totalDebt: m.totalDebt,
      netMarginTTM: m.netMarginTTM,
      grossMarginTTM: m.grossMarginTTM,
      dividendYieldIndicatedAnnual: m.dividendYieldIndicatedAnnual,
    };
  } catch (err) {
    if (process.env.USE_MOCK_DATA === 'true' && symbol.toUpperCase() === 'AAPL') return { ...AAPL_FINNHUB_MOCK.financials, _isMock: true };
    return null;
  }
}
