import axios from 'axios';
import { AAPL_MOCK } from './mockData.js';

const BASE_URL = 'https://www.alphavantage.co/query';
const API_KEY = process.env.ALPHA_VANTAGE_API_KEY;

const overviewCache = new Map();

/**
 * Fetch Company Overview from Alpha Vantage.
 * Returns: PE ratio, EPS, revenue, margins, ROE, beta, 52-week range, etc.
 * This is our single Alpha Vantage call to stay within the free tier (5 req/min).
 */
export async function getCompanyOverview(ticker) {
  if (overviewCache.has(ticker)) {
    console.log('[Alpha Vantage] Cache hit for ticker:', ticker);
    return overviewCache.get(ticker);
  }

  try {
    const response = await axios.get(BASE_URL, {
      params: {
        function: 'OVERVIEW',
        symbol: ticker,
        apikey: API_KEY,
      },
      timeout: 15000,
    });

    const data = response.data;

    // Rate limit or invalid response
    if (data?.Information?.includes('rate limit')) {
      console.warn('[Alpha Vantage] Rate limit hit for ticker:', ticker);
      if (process.env.USE_MOCK_DATA === 'true' && ticker.toUpperCase() === 'AAPL') return { ...AAPL_MOCK, _isMock: true };
      return null;
    }
    if (data?.['Error Message']) {
      console.warn('[Alpha Vantage] Error for ticker', ticker, ':', data['Error Message']);
      if (process.env.USE_MOCK_DATA === 'true' && ticker.toUpperCase() === 'AAPL') return { ...AAPL_MOCK, _isMock: true };
      return null;
    }
    if (!data?.Symbol) {
      console.warn('[Alpha Vantage] No data for ticker:', ticker);
      if (process.env.USE_MOCK_DATA === 'true' && ticker.toUpperCase() === 'AAPL') return { ...AAPL_MOCK, _isMock: true };
      return null;
    }

    // Return only what we need — avoids sending giant objects to LLM
    const result = {
      name: data.Name,
      symbol: data.Symbol,
      exchange: data.Exchange,
      currency: data.Currency,
      country: data.Country,
      sector: data.Sector,
      industry: data.Industry,
      description: data.Description?.slice(0, 800), // truncate for LLM context
      marketCap: data.MarketCapitalization,
      peRatio: data.PERatio,
      pegRatio: data.PEGRatio,
      forwardPE: data.ForwardPE,
      trailingPE: data.TrailingPE,
      eps: data.EPS,
      revenuePerShare: data.RevenuePerShareTTM,
      profitMargin: data.ProfitMargin,
      operatingMargin: data.OperatingMarginTTM,
      returnOnAssets: data.ReturnOnAssetsTTM,
      returnOnEquity: data.ReturnOnEquityTTM,
      revenue: data.RevenueTTM,
      grossProfit: data.GrossProfitTTM,
      ebitda: data.EBITDA,
      dilutedEPS: data.DilutedEPSTTM,
      qEarningsGrowth: data.QuarterlyEarningsGrowthYOY,
      qRevenueGrowth: data.QuarterlyRevenueGrowthYOY,
      analystTargetPrice: data.AnalystTargetPrice,
      beta: data.Beta,
      week52High: data['52WeekHigh'],
      week52Low: data['52WeekLow'],
      movingAvg50: data['50DayMovingAverage'],
      movingAvg200: data['200DayMovingAverage'],
      sharesOutstanding: data.SharesOutstanding,
      dividendYield: data.DividendYield,
      bookValue: data.BookValue,
    };

    overviewCache.set(ticker, result);
    return result;
  } catch (err) {
    console.error('[Alpha Vantage] Fetch error:', err.message);
    if (process.env.USE_MOCK_DATA === 'true' && ticker.toUpperCase() === 'AAPL') return { ...AAPL_MOCK, _isMock: true };
    return null;
  }
}
