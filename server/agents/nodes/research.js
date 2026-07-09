import { z } from 'zod';
import { getFastLLM, parseJSON } from '../../utils/llm.js';

// ── Shared analysis helper ─────────────────────────────────────────────────────
async function callAnalyst(schema, jsonTemplate, systemPrompt, userPrompt, signal) {
  const sysMsg = `${systemPrompt}\n\nIMPORTANT: You must respond ONLY with valid JSON (no markdown code blocks, no preamble, no thinking tags) that exactly matches this structure:\n${jsonTemplate}`;
  
  const response = await getFastLLM().invoke([
    { role: 'system', content: sysMsg },
    { role: 'user', content: userPrompt },
  ], { signal });

  const rawJson = parseJSON(response.content);
  if (!rawJson) {
    throw new Error('LLM did not return parseable JSON');
  }

  return schema.parse(rawJson);
}

// ── Fallback defaults ──────────────────────────────────────────────────────────
function fallback(agentName, score = 5) {
  return {
    score,
    summary: `${agentName} analysis could not be completed due to insufficient data.`,
    error: true,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// 1. FINANCIAL ANALYST
// ═══════════════════════════════════════════════════════════════════════════════
const financialSchema = z.object({
  score: z.number().int().min(0).max(10).describe("0-10, where 10 = excellent financial health"),
  verdict: z.enum(['Strong Buy', 'Buy', 'Neutral', 'Underperform', 'Sell']).describe("Strong Buy | Buy | Neutral | Underperform | Sell"),
  strengths: z.array(z.string().max(100)).max(4).describe("max 4 concrete strengths with data points"),
  weaknesses: z.array(z.string().max(100)).max(4).describe("max 3 specific weaknesses with data points"),
  keyMetrics: z.object({
    peRatio: z.string().max(20),
    revenueGrowth: z.string().max(20),
    profitMargin: z.string().max(20),
    roe: z.string().max(20),
    debtLevel: z.string().max(20),
    marketCap: z.string().max(20)
  }),
  summary: z.string().max(600).describe("2-3 sentences: overall financial assessment and what drives the score")
});

export async function runFinancialAnalysis(state, signal) {
  const { companyFullName, ticker, normalizedData } = state;

  const prompt = `Company: ${companyFullName} (${ticker})

NORMALIZED FINANCIAL DATA:
${JSON.stringify(normalizedData, null, 2)}

As a senior equity analyst, evaluate this company's financial health.
Your response MUST conform to the required JSON schema.`;

  const jsonTemplate = `{
  "score": <integer 0-10>,
  "verdict": "Strong Buy" | "Buy" | "Neutral" | "Underperform" | "Sell",
  "strengths": ["<strength 1>", "<strength 2>", ...], // max 4
  "weaknesses": ["<weakness 1>", "<weakness 2>", ...], // max 4
  "keyMetrics": {
    "peRatio": "<string>",
    "revenueGrowth": "<string>",
    "profitMargin": "<string>",
    "roe": "<string>",
    "debtLevel": "<string>",
    "marketCap": "<string>"
  },
  "summary": "<2-3 sentences summary>"
}`;

  try {
    const result = await callAnalyst(
      financialSchema,
      jsonTemplate,
      'You are a CFA-certified senior equity analyst. Respond accurately based on the provided data.',
      prompt,
      signal
    );
    return result || fallback('Financial Analyst');
  } catch (e) {
    console.error('Financial Analyst error:', e);
    return fallback('Financial Analyst');
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// 2. MARKET SENTINEL
// ═══════════════════════════════════════════════════════════════════════════════
const marketSchema = z.object({
  score: z.number().int().min(0).max(10).describe("0-10, where 10 = very bullish market position"),
  trend: z.enum(['Strong Uptrend', 'Uptrend', 'Sideways', 'Downtrend', 'Strong Downtrend']).describe("Strong Uptrend | Uptrend | Sideways | Downtrend | Strong Downtrend"),
  momentum: z.enum(['Bullish', 'Neutral', 'Bearish']).describe("Bullish | Neutral | Bearish"),
  observations: z.array(z.string().max(100)).max(4).describe("4 key market observations with specific price data"),
  priceVsTarget: z.string().max(200).describe("current price vs analyst target, upside/downside %"),
  volatility: z.enum(['Low', 'Medium', 'High']).describe("Low | Medium | High"),
  summary: z.string().max(600).describe("2-3 sentences: market positioning, momentum, and what price action signals")
});

export async function runMarketAnalysis(state, signal) {
  const { companyFullName, ticker, rawData, normalizedData } = state;
  const { quote, overview } = rawData;

  const prompt = `Company: ${companyFullName} (${ticker})

REAL-TIME QUOTE (Finnhub):
${JSON.stringify(quote, null, 2)}

NORMALIZED FINANCIAL DATA:
${JSON.stringify(normalizedData, null, 2)}

PRICE METRICS (Alpha Vantage):
50-Day MA: ${overview?.movingAvg50}
200-Day MA: ${overview?.movingAvg200}

As a technical analyst and market strategist, evaluate the price action and market dynamics.`;

  const jsonTemplate = `{
  "score": <integer 0-10>,
  "trend": "Strong Uptrend" | "Uptrend" | "Sideways" | "Downtrend" | "Strong Downtrend",
  "momentum": "Bullish" | "Neutral" | "Bearish",
  "observations": ["<obs 1>", "<obs 2>", ...], // max 4
  "priceVsTarget": "<string>",
  "volatility": "Low" | "Medium" | "High",
  "summary": "<2-3 sentences summary>"
}`;

  try {
    const result = await callAnalyst(
      marketSchema,
      jsonTemplate,
      'You are an expert technical analyst and market strategist.',
      prompt,
      signal
    );
    return result || fallback('Market Sentinel');
  } catch (e) {
    console.error('Market Sentinel error:', e);
    return fallback('Market Sentinel');
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// 3. NEWS & SENTIMENT ANALYST
// ═══════════════════════════════════════════════════════════════════════════════
const newsSchema = z.object({
  score: z.number().int().min(0).max(10).describe("0-10, where 10 = very positive news sentiment"),
  overallSentiment: z.enum(['Very Bullish', 'Bullish', 'Neutral', 'Bearish', 'Very Bearish']).describe("Very Bullish | Bullish | Neutral | Bearish | Very Bearish"),
  keyThemes: z.array(z.string().max(100)).max(4).describe("up to 4 main themes in recent news"),
  notableEvents: z.array(z.object({
    event: z.string().max(150),
    impact: z.enum(['Positive', 'Negative', 'Neutral']).describe("Positive | Negative | Neutral")
  })).max(5),
  mediaRisk: z.enum(['Low', 'Medium', 'High']).describe("Low | Medium | High"),
  narrativeStrength: z.string().max(200).describe("is the news narrative consistent or contradictory?"),
  summary: z.string().max(600).describe("2-3 sentences: what the news says about the company's near-term outlook")
});

export async function runNewsAnalysis(state, signal) {
  const { companyFullName, ticker, rawData } = state;
  const { news } = rawData;

  const headlinesText = news?.length
    ? news.map((n, i) => `${i + 1}. [${n.date}] ${n.headline}${n.summary ? '\n   Summary: ' + n.summary : ''}`).join('\n\n')
    : 'No recent news available.';

  const prompt = `Company: ${companyFullName} (${ticker})

RECENT NEWS (last 14 days):
${headlinesText}

As a media intelligence and sentiment analyst, evaluate the news flow and market narrative.`;

  const jsonTemplate = `{
  "score": <integer 0-10>,
  "overallSentiment": "Very Bullish" | "Bullish" | "Neutral" | "Bearish" | "Very Bearish",
  "keyThemes": ["<theme 1>", "<theme 2>", ...], // max 4
  "notableEvents": [
    { "event": "<string>", "impact": "Positive" | "Negative" | "Neutral" }
  ], // max 5
  "mediaRisk": "Low" | "Medium" | "High",
  "narrativeStrength": "<string>",
  "summary": "<2-3 sentences summary>"
}`;

  try {
    const result = await callAnalyst(
      newsSchema,
      jsonTemplate,
      'You are a media intelligence and NLP sentiment analyst.',
      prompt,
      signal
    );
    return result || fallback('News Analyst');
  } catch (e) {
    console.error('News Analyst error:', e);
    return fallback('News Analyst');
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// 4. COMPETITIVE MOAT ANALYST
// ═══════════════════════════════════════════════════════════════════════════════
const moatSchema = z.object({
  score: z.number().int().min(0).max(10).describe("0-10, where 10 = very wide and durable moat"),
  moatType: z.enum(['Wide Moat', 'Narrow Moat', 'No Moat']).describe("Wide Moat | Narrow Moat | No Moat"),
  moatSources: z.array(z.string().max(100)).max(4).describe("up to 4 sources of competitive advantage"),
  threats: z.array(z.string().max(100)).max(4).describe("up to 3 competitive threats or moat erosion risks"),
  industryPosition: z.string().max(200).describe("leader | strong player | average | weak player"),
  durability: z.enum(['High', 'Medium', 'Low']).describe("High | Medium | Low"),
  summary: z.string().max(600).describe("2-3 sentences: quality of the business model and how defensible the competitive position is")
});

export async function runMoatAnalysis(state, signal) {
  const { companyFullName, ticker, normalizedData, rawData } = state;
  const { overview } = rawData;

  const prompt = `Company: ${companyFullName} (${ticker})

COMPANY PROFILE:
Sector: ${normalizedData?.sector?.value}
Industry: ${normalizedData?.industry?.value}
Description: ${overview?.description || companyFullName + ' is a publicly listed company.'}
Market Cap: ${normalizedData?.marketCap?.value}

NORMALIZED FINANCIAL DATA:
${JSON.stringify(normalizedData, null, 2)}

As a competitive strategy analyst (Warren Buffett-style), evaluate this company's economic moat.`;

  const jsonTemplate = `{
  "score": <integer 0-10>,
  "moatType": "Wide Moat" | "Narrow Moat" | "No Moat",
  "moatSources": ["<source 1>", "<source 2>", ...], // max 4
  "threats": ["<threat 1>", "<threat 2>", ...], // max 4
  "industryPosition": "<string>",
  "durability": "High" | "Medium" | "Low",
  "summary": "<2-3 sentences summary>"
}`;

  try {
    const result = await callAnalyst(
      moatSchema,
      jsonTemplate,
      'You are a competitive strategy analyst specializing in economic moats.',
      prompt,
      signal
    );
    return result || fallback('Moat Analyst');
  } catch (e) {
    console.error('Moat Analyst error:', e);
    return fallback('Moat Analyst');
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// 5. RISK ASSESSOR
// ═══════════════════════════════════════════════════════════════════════════════
const riskSchema = z.object({
  score: z.number().int().min(0).max(10).describe("0-10, where 10 = very low risk, 0 = extremely high risk"),
  overallRisk: z.enum(['Very Low', 'Low', 'Medium', 'High', 'Very High']).describe("Very Low | Low | Medium | High | Very High"),
  riskFactors: z.array(z.object({
    risk: z.string().max(150),
    severity: z.enum(['High', 'Medium', 'Low']).describe("High | Medium | Low"),
    type: z.enum(['Market', 'Business', 'Financial', 'Regulatory', 'Macro']).describe("Market | Business | Financial | Regulatory | Macro")
  })).max(5),
  mitigants: z.array(z.string().max(150)).max(4).describe("up to 3 risk mitigating factors"),
  keyRiskDriver: z.string().max(100).describe("the single most important risk to watch"),
  summary: z.string().max(600).describe("2-3 sentences: overall risk profile and what investors should monitor")
});

export function normalizeRiskLevel(score) {
  if (score >= 8) return 'Very Low';
  if (score >= 6) return 'Low';
  if (score >= 4) return 'Medium';
  if (score >= 2) return 'High';
  return 'Very High';
}

export async function runRiskAnalysis(state, signal) {
  const { companyFullName, ticker, normalizedData, rawData } = state;
  const { overview } = rawData;

  const prompt = `Company: ${companyFullName} (${ticker})

NORMALIZED FINANCIAL DATA:
${JSON.stringify(normalizedData, null, 2)}

Description: ${overview?.description || companyFullName}

As a risk management specialist, identify and quantify the key investment risks.`;

  const jsonTemplate = `{
  "score": <integer 0-10>,
  "overallRisk": "Very Low" | "Low" | "Medium" | "High" | "Very High",
  "riskFactors": [
    { "risk": "<string>", "severity": "High" | "Medium" | "Low", "type": "Market" | "Business" | "Financial" | "Regulatory" | "Macro" }
  ], // max 5
  "mitigants": ["<mitigant 1>", "<mitigant 2>", ...], // max 4
  "keyRiskDriver": "<string>",
  "summary": "<2-3 sentences summary>"
}`;

  try {
    const result = await callAnalyst(
      riskSchema,
      jsonTemplate,
      'You are a professional risk management analyst.',
      prompt,
      signal
    );
    if (result) {
      result.overallRisk = normalizeRiskLevel(result.score);
      return result;
    }
    return fallback('Risk Assessor');
  } catch (e) {
    console.error('Risk Assessor error:', e);
    return fallback('Risk Assessor');
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// RESEARCH NODE (parallel orchestrator)
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * RESEARCH NODE
 * ─────────────────────────────────────────────────────────────────────────────
 * Runs all 5 specialist analysts concurrently using Promise.all.
 * Each analyst emits start/complete events for real-time UI updates via SSE.
 */
export async function researchNode(state, config) {
  const emitter = config?.configurable?.emitter;
  const signal = config?.signal;

  emitter?.emit('event', {
    type: 'stage',
    message: '🤖 Investment Committee convened — 5 analysts researching in parallel...',
  });

  async function executeAgent(key, name, task) {
    emitter?.emit('event', {
      type: 'agent_start',
      agent: key,
      agentName: name,
    });

    try {
      // Create a 60-second abort signal combined with the main signal
      const timeoutSignal = AbortSignal.timeout(60000);
      const combinedSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;

      const result = await task(combinedSignal);

      emitter?.emit('event', {
        type: 'agent_complete',
        agent: key,
        agentName: name,
        result,
      });

      return result;
    } catch (error) {
      console.warn(`[${name}] Fallback triggered due to error:`, error.message);
      const result = fallback(name);
      
      emitter?.emit('event', {
        type: 'agent_complete',
        agent: key,
        agentName: name,
        result,
      });

      return result;
    }
  }

  // Run analysts in batches of 2 to limit concurrency
  emitter?.emit('event', { type: 'stage', message: 'Running Batch 1 (Financial, Market)...' });
  const [financial, market] = await Promise.all([
    executeAgent('financial', 'Financial Analyst', (sig) => runFinancialAnalysis(state, sig)),
    executeAgent('market', 'Market Sentinel', (sig) => runMarketAnalysis(state, sig))
  ]);

  emitter?.emit('event', { type: 'stage', message: 'Running Batch 2 (News, Moat)...' });
  const [news, moat] = await Promise.all([
    executeAgent('news', 'News & Sentiment', (sig) => runNewsAnalysis(state, sig)),
    executeAgent('moat', 'Moat Analyst', (sig) => runMoatAnalysis(state, sig))
  ]);

  emitter?.emit('event', { type: 'stage', message: 'Running Batch 3 (Risk)...' });
  const [risk] = await Promise.all([
    executeAgent('risk', 'Risk Assessor', (sig) => runRiskAnalysis(state, sig))
  ]);

  const results = { financial, market, news, moat, risk };

  emitter?.emit('event', {
    type: 'stage',
    message: '📋 All analysts have submitted their reports. Chief Analyst deliberating...',
  });

  return { analyses: results };
}
