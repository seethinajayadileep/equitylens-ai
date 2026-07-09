import { getFastLLM, parseJSON } from '../../utils/llm.js';
import { searchSymbol, getCompanyProfile, getQuote, getCompanyNews, getBasicFinancials } from '../../tools/finnhub.js';
import { getCompanyOverview } from '../../tools/alphaVantage.js';
import { normalizeFinancialData } from '../../utils/normalizeFinancialData.js';

/**
 * RESOLVER NODE
 * ─────────────────────────────────────────────────────────────────
 * Responsibilities:
 *   1. Convert company name → stock ticker (via Finnhub search + LLM fallback)
 *   2. Fetch all raw data in parallel (Alpha Vantage overview + Finnhub data)
 *   3. Populate state.rawData for the 5 downstream parallel agents
 */
export async function resolverNode(state, config) {
  const emitter = config?.configurable?.emitter;
  const { companyName } = state;

  emitter?.emit('event', {
    type: 'stage',
    stage: 'resolving',
    message: `🔍 Resolving "${companyName}" to a stock ticker...`,
  });

  // ── Step 1: Resolve ticker ──────────────────────────────────────
  let ticker = null;
  let companyFullName = companyName;

  // Try Finnhub symbol search first
  ticker = await searchSymbol(companyName);

  if (!ticker) {
    // LLM fallback: ask the model to resolve the company name to a known ticker
    emitter?.emit('event', {
      type: 'stage',
      message: `⚡ Using AI to resolve "${companyName}" to a ticker...`,
    });

    const response = await getFastLLM().invoke([
      {
        role: 'system',
        content: 'You are a financial data expert. Respond ONLY with valid JSON, no extra text.',
      },
      {
        role: 'user',
        content: `What is the stock ticker symbol for "${companyName}"?
Respond ONLY with JSON:
{
  "ticker": "AAPL",
  "exchange": "NASDAQ",
  "fullName": "Apple Inc.",
  "notes": "If this is an Indian company listed on NSE/BSE, use the NSE symbol"
}

For Indian companies use NSE symbol format (e.g., RELIANCE, INFY, TCS, ZOMATO).
For US companies use NYSE/NASDAQ symbol (e.g., AAPL, MSFT, TSLA).
For unknown companies, make your best guess.`,
      },
    ]);

    const parsed = parseJSON(response.content);
    ticker = parsed?.ticker || companyName.toUpperCase().replace(/\s+/g, '');
    companyFullName = parsed?.fullName || companyName;
  }

  emitter?.emit('event', {
    type: 'ticker_resolved',
    ticker,
    companyFullName,
    message: `✅ Resolved to ticker: ${ticker}`,
  });

  // ── Step 2: Fetch all raw data in parallel ──────────────────────
  emitter?.emit('event', {
    type: 'stage',
    message: `📡 Fetching market data for ${ticker} from multiple sources...`,
  });

  const [overview, profile, quote, news, financials] = await Promise.all([
    getCompanyOverview(ticker),
    getCompanyProfile(ticker),
    getQuote(ticker),
    getCompanyNews(ticker),
    getBasicFinancials(ticker),
  ]);

  // Update company name from profile if available
  if (profile?.name) {
    companyFullName = profile.name;
  }

  // Check if we got meaningful data
  const hasData = overview?.name || profile?.name || quote?.currentPrice;
  const mockUsed = overview?._isMock || quote?._isMock || news?._isMock || financials?._isMock;
  const fallbackUsed = !hasData && !mockUsed;

  const rawData = {
    overview: overview || {},
    profile: profile || {},
    quote: quote || {},
    news: news || [],
    financials: financials || {},
    timestamp: new Date().toISOString(),
    fallbackUsed,
    dataMode: mockUsed ? 'mock' : 'live'
  };

  const normalizedData = normalizeFinancialData(ticker, companyFullName, rawData);

  if (fallbackUsed) {
    emitter?.emit('event', {
      type: 'warning',
      message: `⚠️ Limited market data found for "${ticker}". AI will use general knowledge.`,
    });
  } else {
    emitter?.emit('event', {
      type: 'data_ready',
      message: '📈 Data aggregated and normalized from Alpha Vantage & Finnhub.',
      rawData,
      normalizedData,
    });
  }

  return {
    ticker,
    companyFullName: companyFullName || overview?.name || profile?.name || companyName,
    rawData,
    normalizedData,
  };
}
