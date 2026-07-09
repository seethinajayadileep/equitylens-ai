import { ChatOpenAI } from '@langchain/openai';

const MOCK_FINANCIAL = {
  score: 8,
  verdict: "Buy",
  strengths: ["Strong revenue growth", "High profit margins"],
  weaknesses: ["High debt level"],
  keyMetrics: { peRatio: "15", revenueGrowth: "20%", profitMargin: "25%", roe: "18%", debtLevel: "High", marketCap: "$2T" },
  summary: "This is a mock financial summary indicating strong health."
};

const MOCK_MARKET = {
  score: 7,
  trend: "Uptrend",
  momentum: "Bullish",
  observations: ["Price above 50-day MA", "Strong volume"],
  priceVsTarget: "Currently 10% below target",
  volatility: "Medium",
  summary: "This is a mock market summary showing a solid uptrend."
};

const MOCK_NEWS = {
  score: 6,
  overallSentiment: "Bullish",
  keyThemes: ["Product launch", "Earnings beat"],
  notableEvents: [{ event: "New product announced", impact: "Positive" }],
  mediaRisk: "Low",
  narrativeStrength: "Consistent positive narrative",
  summary: "This is a mock news summary indicating bullish sentiment."
};

const MOCK_MOAT = {
  score: 9,
  moatType: "Wide Moat",
  moatSources: ["Brand value", "Network effect"],
  threats: ["Regulatory changes"],
  industryPosition: "Leader",
  durability: "High",
  summary: "This is a mock moat summary highlighting a durable competitive advantage."
};

const MOCK_RISK = {
  score: 8,
  overallRisk: "Low",
  riskFactors: [{ risk: "Market downturn", severity: "Medium", type: "Market" }],
  mitigants: ["Strong cash position"],
  keyRiskDriver: "Macro economy",
  summary: "This is a mock risk summary indicating low overall risk."
};

const MOCK_CHIEF = {
  verdict: "INVEST",
  overallScore: 85,
  conviction: "High",
  timeHorizon: "Long-term (3+ yr)",
  analystScores: { financial: 8, market: 7, news: 6, moat: 9, risk: 8 },
  topReasons: ["Strong moat", "Solid financials"],
  topRisks: ["Macroeconomic uncertainty"],
  committeeDivision: "Analysts are broadly aligned.",
  executiveSummary: "This is a mock executive summary recommending an investment.",
  priceTarget: "$250"
};

function getMockResponse(messages) {
  const content = messages.map(m => m.content).join(' ');
  let json = {};
  
  if (content.includes('What is the stock ticker symbol for')) {
    json = { ticker: "AAPL", exchange: "NASDAQ", fullName: "Apple Inc." };
  } else if (content.includes('Chief Investment Officer')) {
    json = MOCK_CHIEF;
  } else if (content.includes('financial health')) {
    json = MOCK_FINANCIAL;
  } else if (content.includes('market strategist')) {
    json = MOCK_MARKET;
  } else if (content.includes('media intelligence')) {
    json = MOCK_NEWS;
  } else if (content.includes('economic moat')) {
    json = MOCK_MOAT;
  } else if (content.includes('risk management specialist')) {
    json = MOCK_RISK;
  }

  return { content: JSON.stringify(json) };
}

let _fastLLM = null;
export function getFastLLM() {
  if (!_fastLLM) {
    if (process.env.USE_MOCK_DATA === 'true' && !process.env.QWENCLOUD_API_KEY) {
      _fastLLM = { invoke: async (messages) => getMockResponse(messages) };
      return _fastLLM;
    }
    _fastLLM = new ChatOpenAI({
      model: process.env.QWENCLOUD_FAST_MODEL,
      apiKey: process.env.QWENCLOUD_API_KEY,
      configuration: {
        baseURL: process.env.QWENCLOUD_BASE_URL,
      },
      temperature: 0.1,
      timeout: 60000,
      maxRetries: 1,
    });
  }
  return _fastLLM;
}

let _reasoningLLM = null;
export function getReasoningLLM() {
  if (!_reasoningLLM) {
    if (process.env.USE_MOCK_DATA === 'true' && !process.env.QWENCLOUD_API_KEY) {
      _reasoningLLM = { invoke: async (messages) => getMockResponse(messages) };
      return _reasoningLLM;
    }
    _reasoningLLM = new ChatOpenAI({
      model: process.env.QWENCLOUD_REASONING_MODEL,
      apiKey: process.env.QWENCLOUD_API_KEY,
      configuration: {
        baseURL: process.env.QWENCLOUD_BASE_URL,
      },
      temperature: 0.1,
      timeout: 120000,
      maxRetries: 1,
    });
  }
  return _reasoningLLM;
}

/**
 * Parse JSON from LLM response, handles markdown code blocks and thinking tags.
 */
export function parseJSON(content) {
  try {
    // Strip DeepSeek <think>...</think> blocks
    let cleaned = content.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();

    // Strip markdown code fences
    cleaned = cleaned.replace(/```(?:json)?\n?([\s\S]*?)\n?```/g, '$1').trim();

    // Try direct parse
    return JSON.parse(cleaned);
  } catch {
    // Fallback: extract first {...} block
    const match = content.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        return null;
      }
    }
    return null;
  }
}
